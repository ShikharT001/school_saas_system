import connectDB from '@/lib/db';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        await connectDB();
        const body = await request.json();
        const setupKey = process.env.SUPERADMIN_SETUP_KEY;

        if (!setupKey) {
            return NextResponse.json(
                { success: false, error: 'SUPERADMIN_SETUP_KEY is not configured' },
                { status: 500 }
            );
        }

        if (!body.setupKey || body.setupKey !== setupKey) {
            return NextResponse.json({ success: false, error: 'Invalid setup key' }, { status: 403 });
        }

        const existingSuperadmin = await User.findOne({ role: 'SUPERADMIN' }).select('_id');
        if (existingSuperadmin) {
            return NextResponse.json(
                { success: false, error: 'Superadmin already exists. Use normal login.' },
                { status: 409 }
            );
        }

        const requiredFields = ['name', 'phone', 'password'];
        for (const field of requiredFields) {
            if (!body[field]) {
                return NextResponse.json(
                    { success: false, error: `${field} is required` },
                    { status: 400 }
                );
            }
        }

        const hashedPassword = await bcrypt.hash(body.password, 12);
        const user = await User.create({
            name: body.name,
            phone: body.phone,
            email: body.email || undefined,
            password: hashedPassword,
            role: 'SUPERADMIN',
            status: 'ACTIVE',
            mustChangePassword: false,
        });

        return NextResponse.json(
            {
                success: true,
                data: {
                    id: user._id.toString(),
                    name: user.name,
                    phone: user.phone,
                    email: user.email,
                    role: user.role,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        if (error?.code === 11000) {
            return NextResponse.json({ success: false, error: 'Phone or email already exists' }, { status: 409 });
        }
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
