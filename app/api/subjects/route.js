import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Subject from '@/models/Subject';
import User from '@/models/User';
import {
    ROLES,
    requireAuth,
    resolveSchoolId,
    okResponse,
    errorResponse,
} from '@/lib/guard';

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const classNum = searchParams.get('class');
        const section = searchParams.get('section');
        const teacherIdParam = searchParams.get('teacherId');

        const schoolId = resolveSchoolId({ user, requestedSchoolId });
        if (!schoolId) {
            return errorResponse('Invalid school access', 403);
        }

        const query = { schoolId };

        if (classNum) query.class = classNum;
        if (section) query.section = section;

        if (user.role === ROLES.TEACHER) {
            query.teacherId = user.id;
        } else if (teacherIdParam) {
            query.teacherId = teacherIdParam;
        }

        const subjects = await Subject.find(query)
            .populate('teacherId', 'name phone email classTeacherOf')
            .sort({ class: 1, section: 1, name: 1 });

        return NextResponse.json({ success: true, data: subjects });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}

export async function POST(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const body = await request.json();

        const schoolId = resolveSchoolId({ user, payloadSchoolId: body.schoolId });
        if (!schoolId) {
            return errorResponse('Invalid school assignment', 400);
        }

        if (body.teacherId) {
            const teacher = await User.findById(body.teacherId).select('role schoolId');
            if (!teacher || teacher.role !== ROLES.TEACHER) {
                return errorResponse('Invalid teacher assignment', 400);
            }
            if (teacher.schoolId !== schoolId) {
                return errorResponse('Teacher belongs to a different school', 403);
            }
        }

        const existing = await Subject.findOne({
            schoolId,
            class: body.class,
            section: body.section,
            code: body.code,
        });
        if (existing) {
            return errorResponse('Subject code already exists for this class and section', 409);
        }

        const subject = await Subject.create({
            schoolId,
            name: body.name,
            code: body.code,
            class: body.class,
            section: body.section,
            teacherId: body.teacherId || null,
        });

        const populated = await Subject.findById(subject._id).populate('teacherId', 'name phone email');
        return okResponse(populated, 201);
    } catch (error) {
        if (error?.code === 11000) {
            return errorResponse('Subject code already exists for this class and section', 409);
        }
        return errorResponse(error.message, 500);
    }
}

export async function PUT(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const body = await request.json();
        const { id, ...updateData } = body;

        if (!id) {
            return errorResponse('Subject ID required', 400);
        }

        const subject = await Subject.findById(id);
        if (!subject) {
            return errorResponse('Subject not found', 404);
        }

        if (user.role !== ROLES.SUPERADMIN && subject.schoolId !== user.schoolId) {
            return errorResponse('Forbidden', 403);
        }

        if (updateData.teacherId) {
            const teacher = await User.findById(updateData.teacherId).select('role schoolId');
            if (!teacher || teacher.role !== ROLES.TEACHER) {
                return errorResponse('Invalid teacher assignment', 400);
            }
            if (teacher.schoolId !== subject.schoolId) {
                return errorResponse('Teacher belongs to a different school', 403);
            }
        }

        delete updateData.schoolId;
        const updated = await Subject.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true,
        }).populate('teacherId', 'name phone email');

        return okResponse(updated);
    } catch (error) {
        if (error?.code === 11000) {
            return errorResponse('Subject code already exists for this class and section', 409);
        }
        return errorResponse(error.message, 500);
    }
}

export async function DELETE(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) return errorResponse('ID required', 400);

        const subject = await Subject.findById(id);
        if (!subject) return errorResponse('Subject not found', 404);

        if (user.role !== ROLES.SUPERADMIN && subject.schoolId !== user.schoolId) {
            return errorResponse('Forbidden', 403);
        }

        await Subject.findByIdAndDelete(id);
        return okResponse({ message: 'Deleted' });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
