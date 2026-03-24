import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Fee from '@/models/Fee';
import Student from '@/models/Student';
import { ROLES, requireAuth, resolveSchoolId, okResponse, errorResponse } from '@/lib/guard';

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const classNum = searchParams.get('class');
        const section = searchParams.get('section');
        const year = searchParams.get('year') || new Date().getFullYear().toString();

        const schoolId = resolveSchoolId({ user, requestedSchoolId });
        if (!schoolId) {
            return errorResponse('School ID required', 400);
        }

        if (classNum && section) {
            const students = await Student.find({ schoolId, class: classNum, section })
                .sort({ rollNo: 1 })
                .select('name rollNo _id');

            const studentIds = students.map((item) => item._id);

            const feeRecords = await Fee.find({
                schoolId,
                studentId: { $in: studentIds },
                academicYear: year,
            });

            const feeMap = {};
            feeRecords.forEach((record) => {
                const key = record.studentId.toString();
                if (!feeMap[key]) feeMap[key] = {};
                feeMap[key][record.month] = {
                    status: record.status,
                    amount: record.amount,
                    paidDate: record.paidDate,
                };
            });

            return NextResponse.json({
                success: true,
                data: { students, fees: feeMap },
            });
        }

        const classes = await Student.aggregate([
            { $match: { schoolId } },
            {
                $group: {
                    _id: { class: '$class', section: '$section' },
                    count: { $sum: 1 },
                },
            },
            { $sort: { '_id.class': 1, '_id.section': 1 } },
        ]);

        return NextResponse.json({
            success: true,
            data: classes.map((item) => ({
                class: item._id.class,
                section: item._id.section,
                count: item.count,
            })),
        });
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
        const { studentId, academicYear, month, status, amount, yearly } = body;
        const schoolId = resolveSchoolId({ user, payloadSchoolId: body.schoolId });

        if (!schoolId) {
            return errorResponse('Invalid school assignment', 400);
        }

        if (!studentId || !academicYear) {
            return errorResponse('Student ID and academic year are required', 400);
        }

        const student = await Student.findOne({ _id: studentId, schoolId }).select('_id');
        if (!student) {
            return errorResponse('Student not found in this school', 404);
        }

        if (yearly) {
            const months = ['04', '05', '06', '07', '08', '09', '10', '11', '12', '01', '02', '03'];
            const bulkOps = months.map((m) => ({
                updateOne: {
                    filter: { schoolId, studentId, academicYear, month: m },
                    update: {
                        $set: {
                            status: 'PAID',
                            amount: amount || 0,
                            paidDate: new Date(),
                        },
                    },
                    upsert: true,
                },
            }));

            await Fee.bulkWrite(bulkOps, { ordered: false });
            return okResponse({ message: 'Yearly fees updated' });
        }

        if (!month) {
            return errorResponse('Month required', 400);
        }

        const feeData = {
            schoolId,
            studentId,
            academicYear,
            month,
            status: status || 'PAID',
            amount: amount || 0,
            ...(status === 'PAID' ? { paidDate: new Date() } : {}),
        };

        await Fee.findOneAndUpdate(
            { schoolId, studentId, academicYear, month },
            { $set: feeData },
            { upsert: true, new: true }
        );

        return okResponse({ message: 'Fee updated' });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
