import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Student from '@/models/Student';
import User from '@/models/User';
import Attendance from '@/models/Attendance';
import School from '@/models/School';
import Fee from '@/models/Fee';
import { ROLES, requireAuth, resolveSchoolId, errorResponse } from '@/lib/guard';

function startOfTodayUtc() {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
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

        if (user.role === ROLES.SUPERADMIN && !schoolId) {
            const [totalSchools, totalActiveSchools, totalStudents, totalTeachers, totalPrincipals] = await Promise.all([
                School.countDocuments({}),
                School.countDocuments({ status: 'ACTIVE' }),
                Student.countDocuments({}),
                User.countDocuments({ role: ROLES.TEACHER }),
                User.countDocuments({ role: ROLES.PRINCIPAL }),
            ]);

            return NextResponse.json({
                success: true,
                data: {
                    totalSchools,
                    totalActiveSchools,
                    totalPrincipals,
                    totalStudents,
                    totalTeachers,
                    attendancePercentage: 0,
                    feesCollected: 0,
                    feesCollectionPercentage: 0,
                },
            });
        }

        if (!schoolId) {
            return errorResponse('Invalid school access', 403);
        }

        const [totalStudents, totalTeachers] = await Promise.all([
            Student.countDocuments({ schoolId }),
            User.countDocuments({ schoolId, role: ROLES.TEACHER }),
        ]);

        const today = startOfTodayUtc();
        const attendanceCount = await Attendance.countDocuments({
            schoolId,
            date: today,
            status: { $in: ['PRESENT', 'LATE', 'HALF_DAY'] },
        });

        const attendancePercentage = totalStudents > 0 ? Math.round((attendanceCount / totalStudents) * 100) : 0;

        const currentYear = new Date().getFullYear().toString();
        const [totalFeeRecords, paidFeeRecords, paidFees] = await Promise.all([
            Fee.countDocuments({ schoolId, academicYear: currentYear }),
            Fee.countDocuments({ schoolId, academicYear: currentYear, status: 'PAID' }),
            Fee.find({ schoolId, academicYear: currentYear, status: 'PAID' }).select('amount'),
        ]);

        const feesCollectionPercentage = totalFeeRecords > 0 ? Math.round((paidFeeRecords / totalFeeRecords) * 100) : 0;
        const feesCollected = paidFees.reduce((sum, item) => sum + (item.amount || 0), 0);

        return NextResponse.json({
            success: true,
            data: {
                totalStudents,
                totalTeachers,
                attendancePercentage,
                feesCollected,
                feesCollectionPercentage,
            },
        });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
