import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Mark } from '@/models/Exam';
import Student from '@/models/Student';
import { ROLES, requireAuth, resolveSchoolId, okResponse, errorResponse } from '@/lib/guard';

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER, ROLES.PARENT]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const examId = searchParams.get('examId');
        const studentId = searchParams.get('studentId');

        const schoolId = resolveSchoolId({ user, requestedSchoolId });
        if (!schoolId) return errorResponse('Invalid school access', 403);

        const query = { schoolId };
        if (examId) query.examId = examId;
        if (studentId) query.studentId = studentId;

        if (user.role === ROLES.PARENT) {
            const ownedStudentIds = await Student.find({
                schoolId,
                parentId: user.id,
            }).distinct('_id');

            if (!ownedStudentIds.length) {
                return NextResponse.json({ success: true, data: [] });
            }

            query.studentId = query.studentId
                ? { $in: ownedStudentIds.filter((id) => id.toString() === query.studentId.toString()) }
                : { $in: ownedStudentIds };
        }

        const marks = await Mark.find(query)
            .populate('studentId', 'name rollNo class section')
            .populate('examId', 'name class');

        return NextResponse.json({ success: true, data: marks });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}

export async function POST(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const body = await request.json();

        if (Array.isArray(body)) {
            const ops = [];
            for (const item of body) {
                const schoolId = resolveSchoolId({ user, payloadSchoolId: item.schoolId });
                if (!schoolId) return errorResponse('Invalid school assignment', 400);

                ops.push({
                    updateOne: {
                        filter: { examId: item.examId, studentId: item.studentId, subject: item.subject, schoolId },
                        update: {
                            $set: {
                                ...item,
                                schoolId,
                            },
                        },
                        upsert: true,
                    },
                });
            }

            if (ops.length) {
                await Mark.bulkWrite(ops, { ordered: false });
            }
            return okResponse({ message: 'Marks updated' });
        }

        const schoolId = resolveSchoolId({ user, payloadSchoolId: body.schoolId });
        if (!schoolId) return errorResponse('Invalid school assignment', 400);

        const mark = await Mark.create({
            ...body,
            schoolId,
        });

        return okResponse(mark, 201);
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
