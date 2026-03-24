import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Attendance from '@/models/Attendance';
import Student from '@/models/Student';
import Subject from '@/models/Subject';
import {
    ROLES,
    requireAuth,
    resolveSchoolId,
    todayIsoDate,
    okResponse,
    errorResponse,
} from '@/lib/guard';

function getDateRange(monthParam, dateParam) {
    if (monthParam) {
        const [year, month] = monthParam.split('-');
        const y = parseInt(year, 10);
        const m = parseInt(month, 10);
        if (!y || !m) return null;

        const startDate = new Date(Date.UTC(y, m - 1, 1));
        const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
        return { startDate, endDate };
    }

    if (dateParam) {
        const startDate = new Date(dateParam);
        if (Number.isNaN(startDate.getTime())) return null;
        const endDate = new Date(startDate);
        endDate.setUTCDate(endDate.getUTCDate() + 1);
        return { startDate, endDate };
    }

    return null;
}

function toIsoDate(dateValue) {
    const d = new Date(dateValue);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

async function getParentAttendance({ user, schoolId, studentId, monthParam, dateParam }) {
    const students = await Student.find({
        schoolId,
        parentId: user.id,
        ...(studentId ? { _id: studentId } : {}),
    })
        .select('_id name rollNo class section')
        .sort({ class: 1, section: 1, rollNo: 1 });

    if (!students.length) {
        return NextResponse.json({
            success: true,
            data: { students: [], records: [], summary: { present: 0, absent: 0, late: 0, halfDay: 0 } },
        });
    }

    const range = getDateRange(monthParam, dateParam) || getDateRange(new Date().toISOString().slice(0, 7), null);
    const studentIds = students.map((s) => s._id);

    const records = await Attendance.find({
        schoolId,
        studentId: { $in: studentIds },
        date: { $gte: range.startDate, $lte: range.endDate },
    })
        .populate('subjectId', 'name code')
        .sort({ date: -1 });

    const summary = records.reduce(
        (acc, item) => {
            if (item.status === 'PRESENT') acc.present += 1;
            if (item.status === 'ABSENT') acc.absent += 1;
            if (item.status === 'LATE') acc.late += 1;
            if (item.status === 'HALF_DAY') acc.halfDay += 1;
            return acc;
        },
        { present: 0, absent: 0, late: 0, halfDay: 0 }
    );

    return NextResponse.json({
        success: true,
        data: {
            students,
            records: records.map((record) => ({
                id: record._id,
                studentId: record.studentId.toString(),
                date: toIsoDate(record.date),
                status: record.status,
                remarks: record.remarks || '',
                subject: record.subjectId
                    ? { id: record.subjectId._id, name: record.subjectId.name, code: record.subjectId.code }
                    : null,
            })),
            summary,
        },
    });
}

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL, ROLES.TEACHER, ROLES.PARENT]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const requestedSchoolId = searchParams.get('schoolId');
        const classNum = searchParams.get('class');
        const section = searchParams.get('section');
        const subjectId = searchParams.get('subjectId');
        const monthParam = searchParams.get('month');
        const dateParam = searchParams.get('date');
        const studentId = searchParams.get('studentId');

        const schoolId = resolveSchoolId({ user, requestedSchoolId });
        if (!schoolId) {
            return errorResponse('Invalid school access', 403);
        }

        if (user.role === ROLES.PARENT) {
            return getParentAttendance({ user, schoolId, studentId, monthParam, dateParam });
        }

        if (!classNum || !section || (!dateParam && !monthParam)) {
            return errorResponse('Class, section and date/month are required', 400);
        }

        if (!subjectId) {
            return errorResponse('Subject ID is required', 400);
        }

        const subject = await Subject.findOne({ _id: subjectId, schoolId });
        if (!subject) {
            return errorResponse('Subject not found', 404);
        }

        if (user.role === ROLES.TEACHER && subject.teacherId?.toString() !== user.id) {
            return errorResponse('Teachers can only access their assigned subjects', 403);
        }

        const range = getDateRange(monthParam, dateParam);
        if (!range) {
            return errorResponse('Invalid date or month format', 400);
        }

        const students = await Student.find({ schoolId, class: classNum, section })
            .sort({ rollNo: 1 })
            .select('name rollNo _id');

        const attendanceRecords = await Attendance.find({
            schoolId,
            class: classNum,
            section,
            subjectId,
            date: { $gte: range.startDate, $lte: range.endDate },
        });

        if (dateParam) {
            const attendanceMap = {};
            attendanceRecords.forEach((record) => {
                attendanceMap[record.studentId.toString()] = record;
            });

            const data = students.map((student) => ({
                _id: student._id,
                name: student.name,
                rollNo: student.rollNo,
                status: attendanceMap[student._id.toString()]?.status || 'PENDING',
                attendanceId: attendanceMap[student._id.toString()]?._id || null,
                remarks: attendanceMap[student._id.toString()]?.remarks || '',
            }));

            return NextResponse.json({ success: true, data });
        }

        const attendanceMap = {};
        attendanceRecords.forEach((record) => {
            const studentKey = record.studentId.toString();
            if (!attendanceMap[studentKey]) attendanceMap[studentKey] = {};
            const dateKey = toIsoDate(record.date);
            attendanceMap[studentKey][dateKey] = {
                status: record.status,
                id: record._id,
                remarks: record.remarks,
            };
        });

        return NextResponse.json({
            success: true,
            data: {
                students,
                attendance: attendanceMap,
            },
        });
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

        const { class: classNum, section, subjectId, date: dateParam, attendanceData } = body;
        const schoolId = resolveSchoolId({ user, payloadSchoolId: body.schoolId });

        if (!schoolId) {
            return errorResponse('Invalid school assignment', 400);
        }

        if (!classNum || !section || !subjectId || !dateParam) {
            return errorResponse('Class, section, subject and date are required', 400);
        }

        if (!attendanceData || !Array.isArray(attendanceData)) {
            return errorResponse('Invalid attendance data', 400);
        }

        const subject = await Subject.findOne({ _id: subjectId, schoolId, class: classNum, section });
        if (!subject) {
            return errorResponse('Subject not found for this class and section', 404);
        }

        if (user.role === ROLES.TEACHER) {
            if (subject.teacherId?.toString() !== user.id) {
                return errorResponse('Teachers can only mark attendance for their assigned subjects', 403);
            }
            if (dateParam !== todayIsoDate()) {
                return errorResponse('Teachers can only mark attendance for today', 403);
            }
        }

        const studentIds = attendanceData.map((item) => item.studentId);
        const allowedStudents = await Student.countDocuments({
            schoolId,
            class: classNum,
            section,
            _id: { $in: studentIds },
        });

        if (allowedStudents !== studentIds.length) {
            return errorResponse('Invalid students in attendance payload', 400);
        }

        const date = new Date(dateParam);
        if (Number.isNaN(date.getTime())) {
            return errorResponse('Invalid date format', 400);
        }

        const operations = attendanceData.map((record) => ({
            updateOne: {
                filter: {
                    schoolId,
                    studentId: record.studentId,
                    date,
                    subjectId,
                },
                update: {
                    $set: {
                        schoolId,
                        class: classNum,
                        section,
                        subjectId,
                        status: record.status,
                        remarks: record.remarks || '',
                        markedBy: user.id,
                    },
                },
                upsert: true,
            },
        }));

        if (operations.length) {
            await Attendance.bulkWrite(operations, { ordered: false });
        }

        return okResponse({ message: 'Attendance updated successfully' });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
