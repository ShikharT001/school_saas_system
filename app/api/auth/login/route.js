import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { signJWT } from '@/lib/auth';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import School from '@/models/School';

export async function POST(request) {
    try {
        await connectDB();
        const { phone, password } = await request.json();

        // 1. Find User
        const user = await User.findOne({ phone }).select('+password');
        if (!user) {
            return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
        }

        // 2. Check Password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
        }

        if (user.status !== 'ACTIVE') {
            return NextResponse.json({ success: false, error: 'Account is not active' }, { status: 403 });
        }

        if (user.role !== 'SUPERADMIN') {
            if (!user.schoolId) {
                return NextResponse.json({ success: false, error: 'Account is not linked to any school' }, { status: 403 });
            }

            const school = await School.findOne({ schoolId: user.schoolId }).select('status');
            if (!school || school.status !== 'ACTIVE') {
                return NextResponse.json({ success: false, error: 'School is inactive' }, { status: 403 });
            }
        }

        // 3. Generate Token
        const payload = {
            id: user._id.toString(),
            role: user.role,
            schoolId: user.schoolId,
            classTeacherOf: user.classTeacherOf || null,
        };
        const token = await signJWT(payload);

        // 4. Set Cookie
        // 4. Set Cookie
        const cookieStore = await cookies();
        cookieStore.set('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24, // 1 day
            path: '/',
        });

        return NextResponse.json({
            success: true,
            data: {
                id: user._id.toString(),
                name: user.name,
                role: user.role,
                schoolId: user.schoolId,
                classTeacherOf: user.classTeacherOf || null,
                mustChangePassword: user.mustChangePassword || false,
            }
        });

    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
