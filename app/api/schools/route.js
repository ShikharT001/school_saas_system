import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import School from '@/models/School';
import User from '@/models/User';
import Student from '@/models/Student';
import Subject from '@/models/Subject';
import Fee from '@/models/Fee';
import Attendance from '@/models/Attendance';
import { Exam, Mark } from '@/models/Exam';
import bcrypt from 'bcryptjs';
import { ROLES, requireAuth, resolveSchoolId, okResponse, errorResponse } from '@/lib/guard';

function slug(value) {
    return value
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 20);
}

async function generateSchoolId(name) {
    const base = slug(name) || 'SCHOOL';
    for (let i = 1; i <= 9999; i += 1) {
        const candidate = `SCH-${base}-${String(i).padStart(3, '0')}`;
        const exists = await School.exists({ schoolId: candidate });
        if (!exists) return candidate;
    }
    return `SCH-${Date.now()}`;
}

async function createPrincipalForSchool({ schoolId, principal }) {
    const existingPhone = await User.findOne({ phone: principal.phone }).select('_id role');
    if (existingPhone) {
        throw new Error('Principal phone already exists');
    }

    const hashedPassword = await bcrypt.hash(principal.password, 12);
    const user = await User.create({
        name: principal.name,
        email: principal.email || undefined,
        phone: principal.phone,
        password: hashedPassword,
        role: ROLES.PRINCIPAL,
        schoolId,
        status: 'ACTIVE',
        mustChangePassword: true,
    });

    return user;
}

async function findSchool({ schoolId, id }) {
    if (schoolId) {
        return School.findOne({ schoolId: schoolId.toUpperCase() });
    }

    if (id) {
        return School.findById(id);
    }

    return null;
}

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const schoolId = resolveSchoolId({ user, requestedSchoolId });

        const query = {};
        if (schoolId) query.schoolId = schoolId;
        if (user.role === ROLES.PRINCIPAL) query.schoolId = user.schoolId;

        const schools = await School.find(query)
            .populate('principalId', 'name phone email status')
            .sort({ createdAt: -1 });

        const data = await Promise.all(
            schools.map(async (school) => {
                const [teacherCount, studentCount] = await Promise.all([
                    User.countDocuments({ schoolId: school.schoolId, role: ROLES.TEACHER }),
                    Student.countDocuments({ schoolId: school.schoolId }),
                ]);

                return {
                    _id: school._id,
                    schoolId: school.schoolId,
                    name: school.name,
                    email: school.email,
                    phone: school.phone,
                    address: school.address,
                    status: school.status,
                    subscriptionPlan: school.subscriptionPlan,
                    maxStudents: school.maxStudents,
                    principal: school.principalId
                        ? {
                            _id: school.principalId._id,
                            name: school.principalId.name,
                            phone: school.principalId.phone,
                            email: school.principalId.email,
                            status: school.principalId.status,
                        }
                        : null,
                    teacherCount,
                    studentCount,
                    createdAt: school.createdAt,
                };
            })
        );

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}

export async function POST(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const body = await request.json();

        if (!body.name) {
            return errorResponse('School name is required', 400);
        }

        const schoolId = (body.schoolId || (await generateSchoolId(body.name))).toUpperCase();
        const schoolExists = await School.findOne({ schoolId });
        if (schoolExists) {
            return errorResponse('School ID already exists', 409);
        }

        let principalUser = null;
        if (body.principal) {
            const requiredPrincipalFields = ['name', 'phone', 'password'];
            for (const field of requiredPrincipalFields) {
                if (!body.principal[field]) {
                    return errorResponse(`Principal ${field} is required`, 400);
                }
            }

            const schoolPrincipalExists = await User.findOne({ schoolId, role: ROLES.PRINCIPAL });
            if (schoolPrincipalExists) {
                return errorResponse('This school already has a principal', 409);
            }
        }

        const school = await School.create({
            schoolId,
            name: body.name,
            email: body.email || undefined,
            phone: body.phone || undefined,
            address: body.address || undefined,
            subscriptionPlan: body.subscriptionPlan || 'TRIAL',
            maxStudents: body.maxStudents || 1000,
            principalId: null,
            status: body.status || 'ACTIVE',
            createdBy: user.id,
        });

        try {
            if (body.principal) {
                principalUser = await createPrincipalForSchool({
                    schoolId,
                    principal: body.principal,
                });
                school.principalId = principalUser._id;
                await school.save();
            }
        } catch (principalError) {
            await School.findByIdAndDelete(school._id);
            throw principalError;
        }

        return okResponse(
            {
                school: {
                    _id: school._id,
                    schoolId: school.schoolId,
                    name: school.name,
                    status: school.status,
                    subscriptionPlan: school.subscriptionPlan,
                },
                principal: principalUser
                    ? {
                        _id: principalUser._id,
                        name: principalUser.name,
                        phone: principalUser.phone,
                        email: principalUser.email,
                    }
                    : null,
            },
            201
        );
    } catch (error) {
        if (error?.code === 11000) {
            return errorResponse('Duplicate school, phone, or email found', 409);
        }
        return errorResponse(error.message, 500);
    }
}

export async function PUT(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN]);
        if (auth.error) return auth.error;

        const body = await request.json();
        const school = await findSchool({ schoolId: body.schoolId, id: body.id || body._id });

        if (!school) {
            return errorResponse('School not found', 404);
        }

        if (!body.name?.trim()) {
            return errorResponse('School name is required', 400);
        }

        const nextMaxStudents = Number(body.maxStudents);
        if (!Number.isFinite(nextMaxStudents) || nextMaxStudents < 1) {
            return errorResponse('Max students must be at least 1', 400);
        }

        const nextStatus = body.status || 'ACTIVE';
        const nextPlan = body.subscriptionPlan || 'TRIAL';

        if (!['ACTIVE', 'INACTIVE'].includes(nextStatus)) {
            return errorResponse('Invalid school status', 400);
        }

        if (!['TRIAL', 'BASIC', 'PREMIUM', 'ENTERPRISE'].includes(nextPlan)) {
            return errorResponse('Invalid subscription plan', 400);
        }

        school.name = body.name.trim();
        school.email = body.email?.trim() || undefined;
        school.phone = body.phone?.trim() || undefined;
        school.address = body.address?.trim() || undefined;
        school.status = nextStatus;
        school.subscriptionPlan = nextPlan;
        school.maxStudents = nextMaxStudents;

        await school.save();

        return okResponse({
            _id: school._id,
            schoolId: school.schoolId,
            name: school.name,
            email: school.email,
            phone: school.phone,
            address: school.address,
            status: school.status,
            subscriptionPlan: school.subscriptionPlan,
            maxStudents: school.maxStudents,
        });
    } catch (error) {
        if (error?.code === 11000) {
            return errorResponse('Duplicate school phone or email found', 409);
        }
        return errorResponse(error.message, 500);
    }
}

export async function DELETE(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN]);
        if (auth.error) return auth.error;

        const body = await request.json();
        const school = await findSchool({ schoolId: body.schoolId, id: body.id || body._id });

        if (!school) {
            return errorResponse('School not found', 404);
        }

        const targetSchoolId = school.schoolId;

        const [
            usersResult,
            studentsResult,
            subjectsResult,
            feesResult,
            attendanceResult,
            examsResult,
            marksResult,
        ] = await Promise.all([
            User.deleteMany({ schoolId: targetSchoolId }),
            Student.deleteMany({ schoolId: targetSchoolId }),
            Subject.deleteMany({ schoolId: targetSchoolId }),
            Fee.deleteMany({ schoolId: targetSchoolId }),
            Attendance.deleteMany({ schoolId: targetSchoolId }),
            Exam.deleteMany({ schoolId: targetSchoolId }),
            Mark.deleteMany({ schoolId: targetSchoolId }),
        ]);

        await School.deleteOne({ _id: school._id });

        return okResponse({
            deletedSchoolId: targetSchoolId,
            removed: {
                schools: 1,
                users: usersResult.deletedCount || 0,
                students: studentsResult.deletedCount || 0,
                subjects: subjectsResult.deletedCount || 0,
                fees: feesResult.deletedCount || 0,
                attendance: attendanceResult.deletedCount || 0,
                exams: examsResult.deletedCount || 0,
                marks: marksResult.deletedCount || 0,
            },
        });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
