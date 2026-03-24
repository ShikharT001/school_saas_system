import connectDB from '@/lib/db';
import User from '@/models/User';
import School from '@/models/School';
import bcrypt from 'bcryptjs';
import { ROLES, requireAuth, resolveSchoolId, okResponse, errorResponse } from '@/lib/guard';
import { NextResponse } from 'next/server';

function canPrincipalManageTarget(actor, target) {
    if (actor.role !== ROLES.PRINCIPAL) return false;
    if (!actor.schoolId || actor.schoolId !== target.schoolId) return false;
    return [ROLES.TEACHER, ROLES.PARENT].includes(target.role) || target._id.toString() === actor.id;
}

function normalizeRole(role) {
    return typeof role === 'string' ? role.trim().toUpperCase() : null;
}

function getAllowedCreateRoles(actorRole) {
    if (actorRole === ROLES.SUPERADMIN) return [ROLES.PRINCIPAL, ROLES.TEACHER, ROLES.PARENT];
    if (actorRole === ROLES.PRINCIPAL) return [ROLES.TEACHER, ROLES.PARENT];
    return [];
}

export async function GET(request) {
    try {
        await connectDB();
        const auth = requireAuth(request, [ROLES.SUPERADMIN, ROLES.PRINCIPAL]);
        if (auth.error) return auth.error;

        const { user } = auth;
        const { searchParams } = new URL(request.url);
        const role = normalizeRole(searchParams.get('role'));
        const status = searchParams.get('status');
        const requestedSchoolId = searchParams.get('schoolId');

        const query = {};

        if (status) {
            query.status = status;
        }

        if (role) {
            query.role = role;
        }

        if (user.role === ROLES.SUPERADMIN) {
            const schoolId = resolveSchoolId({ user, requestedSchoolId });
            if (schoolId) {
                query.schoolId = schoolId;
            }
        } else {
            query.schoolId = user.schoolId;
            if (!query.role) {
                query.role = { $in: [ROLES.PRINCIPAL, ROLES.TEACHER, ROLES.PARENT] };
            } else if (query.role === ROLES.SUPERADMIN) {
                return errorResponse('Forbidden', 403);
            }
        }

        const users = await User.find(query)
            .select('-password')
            .sort({ createdAt: -1 });

        return NextResponse.json({ success: true, count: users.length, data: users });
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

        const role = normalizeRole(body.role);
        const allowedRoles = getAllowedCreateRoles(user.role);

        if (!allowedRoles.includes(role)) {
            return errorResponse('Role is not allowed for this account', 403);
        }

        const schoolId = resolveSchoolId({
            user,
            payloadSchoolId: body.schoolId,
        });

        if (role !== ROLES.SUPERADMIN && !schoolId) {
            return errorResponse('Invalid school assignment', 400);
        }

        if (role === ROLES.PRINCIPAL) {
            const school = await School.findOne({ schoolId });
            if (!school) {
                return errorResponse('School not found', 404);
            }

            const existingPrincipal = await User.findOne({
                schoolId,
                role: ROLES.PRINCIPAL,
                status: { $ne: 'INACTIVE' },
            });
            if (existingPrincipal) {
                return errorResponse('School already has an active principal', 409);
            }
        }

        const hashedPassword = await bcrypt.hash(body.password, 12);
        const userData = {
            name: body.name,
            email: body.email || undefined,
            phone: body.phone,
            password: hashedPassword,
            role,
            schoolId: schoolId || undefined,
            status: body.status || 'ACTIVE',
            classTeacherOf: body.classTeacherOf || undefined,
            subjects: Array.isArray(body.subjects) ? body.subjects : undefined,
            mustChangePassword: role === ROLES.PRINCIPAL,
        };

        const created = await User.create(userData);

        if (role === ROLES.PRINCIPAL && schoolId) {
            await School.findOneAndUpdate({ schoolId }, { principalId: created._id });
        }

        const safeUser = await User.findById(created._id).select('-password');
        return okResponse(safeUser, 201);
    } catch (error) {
        if (error?.code === 11000) {
            return errorResponse('Phone or email already exists', 409);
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
            return errorResponse('User ID required', 400);
        }

        const target = await User.findById(id).select('+password');
        if (!target) {
            return errorResponse('User not found', 404);
        }

        if (user.role === ROLES.PRINCIPAL && !canPrincipalManageTarget(user, target)) {
            return errorResponse('Forbidden', 403);
        }

        if (user.role === ROLES.PRINCIPAL) {
            delete updateData.role;
            delete updateData.schoolId;
            if (target.role === ROLES.PRINCIPAL && target._id.toString() !== user.id) {
                return errorResponse('Forbidden', 403);
            }
        }

        if (updateData.password) {
            updateData.password = await bcrypt.hash(updateData.password, 12);
        } else {
            delete updateData.password;
        }

        if (updateData.role) {
            updateData.role = normalizeRole(updateData.role);
        }

        if (updateData.schoolId && user.role !== ROLES.SUPERADMIN) {
            return errorResponse('School update is not allowed', 403);
        }

        const updated = await User.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true,
        }).select('-password');

        return okResponse(updated);
    } catch (error) {
        if (error?.code === 11000) {
            return errorResponse('Phone or email already exists', 409);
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

        if (!id) {
            return errorResponse('User ID required', 400);
        }

        const target = await User.findById(id);
        if (!target) {
            return errorResponse('User not found', 404);
        }

        if (target._id.toString() === user.id) {
            return errorResponse('You cannot delete your own account', 400);
        }

        if (user.role === ROLES.PRINCIPAL && !canPrincipalManageTarget(user, target)) {
            return errorResponse('Forbidden', 403);
        }

        if (target.role === ROLES.SUPERADMIN && user.role !== ROLES.SUPERADMIN) {
            return errorResponse('Forbidden', 403);
        }

        await User.findByIdAndDelete(target._id);

        if (target.role === ROLES.PRINCIPAL && target.schoolId) {
            await School.findOneAndUpdate({ schoolId: target.schoolId }, { principalId: null });
        }

        return okResponse({ message: 'User deleted' });
    } catch (error) {
        return errorResponse(error.message, 500);
    }
}
