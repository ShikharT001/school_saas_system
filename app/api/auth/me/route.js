import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { verifyJWT } from '@/lib/auth';
import School from '@/models/School';
import { normalizeObjectIdValue } from '@/lib/object-id';

export async function GET(request) {
    try {
        await connectDB();

        const token = request.cookies.get('token')?.value;
        if (!token) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyJWT(token);
        if (!payload) {
            return NextResponse.json({ success: false, error: 'Invalid Token' }, { status: 401 });
        }

        const userId = normalizeObjectIdValue(payload.id);
        if (!userId) {
            return NextResponse.json({ success: false, error: 'Invalid Token Payload' }, { status: 401 });
        }

        const user = await User.findById(userId).select('-password');
        if (!user) {
            return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
        }

        let school = null;
        if (user.schoolId) {
            school = await School.findOne({ schoolId: user.schoolId }).select('schoolId name status subscriptionPlan');
        }

        return NextResponse.json({
            success: true,
            data: {
                ...user.toObject(),
                school,
            }
        });
    } catch (error) {
        console.error('Auth Me Error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
