import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Exam } from '@/models/Exam';
import { ROLES, requireAuth, resolveSchoolId, okResponse, errorResponse } from '@/lib/guard';

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const classNum = searchParams.get('class');

        const schoolId = resolveSchoolId({ user, requestedSchoolId });
        if (!schoolId) return errorResponse('Invalid school access', 403);

        const query = { schoolId };
        if (classNum) query.class = classNum;

        const exams = await Exam.find(query).sort({ startDate: -1 });
        return NextResponse.json({ success: true, data: exams });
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

        if (!schoolId) return errorResponse('Invalid school assignment', 400);

        const exam = await Exam.create({
            ...body,
            schoolId,
        });

        return okResponse(exam, 201);
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
