import { NextResponse } from 'next/server';
import { normalizeObjectIdValue } from '@/lib/object-id';

export const ROLES = {
    SUPERADMIN: 'SUPERADMIN',
    PRINCIPAL: 'PRINCIPAL',
    TEACHER: 'TEACHER',
    PARENT: 'PARENT',
};

export function errorResponse(message, status = 400) {
    return NextResponse.json({ success: false, error: message }, { status });
}

export function okResponse(data, status = 200) {
    return NextResponse.json({ success: true, data }, { status });
}

export function getAuthUser(request) {
    const raw = request.headers.get('x-user');
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function requireAuth(request, roles = []) {
    const user = getAuthUser(request);
    if (!user) {
        return { error: errorResponse('Unauthorized', 401) };
    }

    const normalizedUser = {
        ...user,
        id: normalizeObjectIdValue(user.id) || user.id,
    };

    if (roles.length > 0 && !roles.includes(normalizedUser.role)) {
        return { error: errorResponse('Forbidden', 403) };
    }

    return { user: normalizedUser };
}

export function resolveSchoolId({ user, requestedSchoolId = null, payloadSchoolId = null }) {
    if (user.role === ROLES.SUPERADMIN) {
        return payloadSchoolId || requestedSchoolId || null;
    }

    return user.schoolId || null;
}

export function enforceSchoolAccess({ user, schoolId }) {
    if (user.role === ROLES.SUPERADMIN) return true;
    return Boolean(user.schoolId && schoolId && user.schoolId === schoolId);
}

export function todayIsoDate() {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = String(now.getUTCMonth() + 1).padStart(2, '0');
    const d = String(now.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function parseClassSection(value) {
    if (!value || typeof value !== 'string') return null;
    const [className, section] = value.split('-').map((item) => item?.trim());
    if (!className || !section) return null;
    return { class: className, section };
}
