import connectDB from '@/lib/db';
import Student from '@/models/Student';
import User from '@/models/User';
import Subject from '@/models/Subject';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import {
    ROLES,
    requireAuth,
    resolveSchoolId,
    parseClassSection,
    okResponse,
    errorResponse,
} from '@/lib/guard';

function isTeacherClassAllowed(user, classNum, section) {
    const assigned = parseClassSection(user.classTeacherOf);
    if (!assigned) return false;
    return assigned.class === classNum && assigned.section === section;
}

async function hydrateTeacherContext(user) {
    if (user.role !== ROLES.TEACHER) return user;
    if (user.classTeacherOf) return user;

    const teacher = await User.findById(user.id).select('classTeacherOf schoolId');
    if (!teacher) return user;

    return {
        ...user,
        classTeacherOf: teacher.classTeacherOf,
        schoolId: user.schoolId || teacher.schoolId,
    };
}

function buildPagination(searchParams) {
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    return { page, limit, skip: (page - 1) * limit };
}

export async function POST(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER]);
        if (auth.error) return auth.error;

        let { user } = auth;
        user = await hydrateTeacherContext(user);
        const body = await request.json();
        const schoolId = resolveSchoolId({ user, payloadSchoolId: body.schoolId });

        if (!schoolId) {
            return errorResponse('Invalid school assignment', 400);
        }

        if (user.role === ROLES.TEACHER && !isTeacherClassAllowed(user, body.class, body.section)) {
            return errorResponse('Teachers can only manage students in their assigned class', 403);
        }

        const studentData = {
            ...body,
            schoolId,
        };

        let parent = body.parent || null;
        delete studentData.parent;

        if (parent && parent.phone) {
            let parentUser = await User.findOne({ phone: parent.phone }).select('+password');

            if (parentUser) {
                if (parentUser.role !== ROLES.PARENT) {
                    return errorResponse(`Phone number is already used by ${parentUser.role}`, 409);
                }
                if (parentUser.schoolId !== schoolId) {
                    return errorResponse('Parent belongs to a different school', 403);
                }
            } else {
                const hashedPassword = await bcrypt.hash(parent.password || '123456', 12);
                parentUser = await User.create({
                    name: parent.name,
                    phone: parent.phone,
                    email: parent.email || undefined,
                    password: hashedPassword,
                    role: ROLES.PARENT,
                    schoolId,
                    status: 'ACTIVE',
                });
            }
            studentData.parentId = parentUser._id;
        }

        const student = await Student.create(studentData);
        const populated = await Student.findById(student._id).populate('parentId', 'name phone email');
        return okResponse(populated, 201);
    } catch (error) {
        if (error?.code === 11000) {
            if (error.keyPattern?.rollNo) {
                return errorResponse('A student with this roll number already exists in this class and section', 409);
            }
            if (error.keyPattern?.phone || error.keyPattern?.email) {
                return errorResponse('Parent phone or email already exists', 409);
            }
            return errorResponse('Duplicate data found', 409);
        }
        return errorResponse(error.message, 500);
    }
}

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER, ROLES.PARENT]);
        if (auth.error) return auth.error;

        let { user } = auth;
        user = await hydrateTeacherContext(user);
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const classNum = searchParams.get('class');
        const section = searchParams.get('section');
        const { page, limit, skip } = buildPagination(searchParams);

        const query = {};

        if (user.role === ROLES.PARENT) {
            query.parentId = user.id;
            if (user.schoolId) query.schoolId = user.schoolId;
        } else {
            const schoolId = resolveSchoolId({ user, requestedSchoolId });
            if (!schoolId) {
                return errorResponse('Invalid school access', 403);
            }
            query.schoolId = schoolId;
        }

        if (classNum) query.class = classNum;
        if (section) query.section = section;

        if (user.role === ROLES.TEACHER) {
            const assignedClass = parseClassSection(user.classTeacherOf);

            if (assignedClass) {
                if (
                    (query.class && query.class !== assignedClass.class) ||
                    (query.section && query.section !== assignedClass.section)
                ) {
                    return NextResponse.json({
                        success: true,
                        count: 0,
                        pagination: { total: 0, page, limit, totalPages: 0 },
                        data: [],
                    });
                }

                query.class = assignedClass.class;
                query.section = assignedClass.section;
            } else {
                const subjects = await Subject.find({
                    schoolId: query.schoolId,
                    teacherId: user.id,
                }).select('class section');

                if (!subjects.length) {
                    return NextResponse.json({
                        success: true,
                        count: 0,
                        pagination: { total: 0, page, limit, totalPages: 0 },
                        data: [],
                    });
                }

                query.$or = subjects.map((item) => ({ class: item.class, section: item.section }));
            }
        }

        const [students, total] = await Promise.all([
            Student.find(query)
                .sort({ class: 1, section: 1, rollNo: 1 })
                .skip(skip)
                .limit(limit)
                .populate('parentId', 'name phone email'),
            Student.countDocuments(query),
        ]);

        return NextResponse.json({
            success: true,
            count: students.length,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
            data: students,
        });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}

export async function PUT(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER]);
        if (auth.error) return auth.error;

        let { user } = auth;
        user = await hydrateTeacherContext(user);
        const body = await request.json();
        const { id, parent, ...updateData } = body;

        if (!id) return errorResponse('Student ID required', 400);

        const existingStudent = await Student.findById(id);
        if (!existingStudent) return errorResponse('Student not found', 404);

        if (user.role !== ROLES.SUPERADMIN && existingStudent.schoolId !== user.schoolId) {
            return errorResponse('Forbidden', 403);
        }

        if (
            user.role === ROLES.TEACHER &&
            !isTeacherClassAllowed(user, existingStudent.class, existingStudent.section)
        ) {
            return errorResponse('Teachers can only update students in their assigned class', 403);
        }

        const schoolId = resolveSchoolId({
            user,
            payloadSchoolId: updateData.schoolId || existingStudent.schoolId,
        });

        if (!schoolId) {
            return errorResponse('Invalid school assignment', 400);
        }

        updateData.schoolId = schoolId;

        if (user.role === ROLES.TEACHER) {
            const targetClass = updateData.class || existingStudent.class;
            const targetSection = updateData.section || existingStudent.section;
            if (!isTeacherClassAllowed(user, targetClass, targetSection)) {
                return errorResponse('Teachers can only manage their assigned class', 403);
            }
        }

        let finalParentId = existingStudent.parentId;

        if (parent && parent.phone) {
            const existingUser = await User.findOne({ phone: parent.phone }).select('+password');

            if (existingUser) {
                if (existingUser.role !== ROLES.PARENT) {
                    return errorResponse(`Phone number belongs to ${existingUser.role}`, 409);
                }
                if (existingUser.schoolId !== schoolId) {
                    return errorResponse('Parent belongs to a different school', 403);
                }

                finalParentId = existingUser._id;
                const parentUpdates = {};
                if (parent.name) parentUpdates.name = parent.name;
                if (parent.email) parentUpdates.email = parent.email;
                if (parent.password && parent.password.trim()) {
                    parentUpdates.password = await bcrypt.hash(parent.password, 12);
                }
                if (Object.keys(parentUpdates).length) {
                    await User.findByIdAndUpdate(finalParentId, parentUpdates);
                }
            } else {
                const hashedPassword = await bcrypt.hash(parent.password || '123456', 12);
                const newParent = await User.create({
                    name: parent.name,
                    phone: parent.phone,
                    email: parent.email || undefined,
                    password: hashedPassword,
                    role: ROLES.PARENT,
                    schoolId,
                    status: 'ACTIVE',
                });
                finalParentId = newParent._id;
            }
        }

        updateData.parentId = finalParentId || undefined;

        const student = await Student.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true,
        }).populate('parentId', 'name phone email');

        return okResponse(student);
    } catch (error) {
        if (error?.code === 11000) {
            if (error.keyPattern?.rollNo) {
                return errorResponse('A student with this roll number already exists in this class and section', 409);
            }
            if (error.keyPattern?.phone || error.keyPattern?.email) {
                return errorResponse('Parent phone or email already exists', 409);
            }
            return errorResponse('Duplicate data found', 409);
        }
        return errorResponse(error.message, 500);
    }
}

export async function DELETE(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER]);
        if (auth.error) return auth.error;

        let { user } = auth;
        user = await hydrateTeacherContext(user);
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) return errorResponse('Student ID required', 400);

        const student = await Student.findById(id);
        if (!student) return errorResponse('Student not found', 404);

        if (user.role !== ROLES.SUPERADMIN && student.schoolId !== user.schoolId) {
            return errorResponse('Forbidden', 403);
        }

        if (user.role === ROLES.TEACHER && !isTeacherClassAllowed(user, student.class, student.section)) {
            return errorResponse('Teachers can only delete students from their assigned class', 403);
        }

        await Student.findByIdAndDelete(id);
        return okResponse({ message: 'Student deleted' });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
