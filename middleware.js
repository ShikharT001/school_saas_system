import { NextResponse } from 'next/server';
import { verifyJWT } from './lib/auth';

const PUBLIC_API_ROUTES = ['/api/auth/login', '/api/auth/bootstrap-superadmin'];
const ROLE_DASHBOARD_MAP = {
    SUPERADMIN: '/dashboard/superadmin',
    PRINCIPAL: '/dashboard/principal',
    TEACHER: '/dashboard/teacher',
    PARENT: '/dashboard/parent',
};

function getDefaultDashboard(role) {
    return ROLE_DASHBOARD_MAP[role] || '/login';
}

export async function middleware(request) {
    const { pathname } = request.nextUrl;

    const isDashboardRoute = pathname.startsWith('/dashboard');
    const isApiRoute = pathname.startsWith('/api');

    const isPublicApiRoute = PUBLIC_API_ROUTES.some((route) => pathname.startsWith(route));
    if (isPublicApiRoute) {
        return NextResponse.next();
    }

    // Non-dashboard, non-API routes are public by default
    if (!isDashboardRoute && !isApiRoute) {
        return NextResponse.next();
    }

    const token = request.cookies.get('token')?.value;

    if (!token) {
        if (isApiRoute) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.redirect(new URL('/login', request.url));
    }

    const payload = await verifyJWT(token);

    if (!payload) {
        if (isApiRoute) {
            return NextResponse.json({ success: false, error: 'Invalid Token' }, { status: 401 });
        }
        return NextResponse.redirect(new URL('/login', request.url));
    }

    const defaultDashboard = getDefaultDashboard(payload.role);

    if (isDashboardRoute) {
        // Legacy compatibility: keep /dashboard/admin routed to principal dashboard
        if (pathname.startsWith('/dashboard/admin')) {
            return NextResponse.redirect(new URL('/dashboard/principal', request.url));
        }

        if (pathname === '/dashboard') {
            return NextResponse.redirect(new URL(defaultDashboard, request.url));
        }

        const routeRoleChecks = [
            { prefix: '/dashboard/superadmin', role: 'SUPERADMIN' },
            { prefix: '/dashboard/principal', role: 'PRINCIPAL' },
            { prefix: '/dashboard/teacher', role: 'TEACHER' },
            { prefix: '/dashboard/parent', role: 'PARENT' },
        ];

        for (const check of routeRoleChecks) {
            if (pathname.startsWith(check.prefix) && payload.role !== check.role) {
                return NextResponse.redirect(new URL(defaultDashboard, request.url));
            }
        }
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user', JSON.stringify({
        id: payload.id,
        role: payload.role,
        schoolId: payload.schoolId,
        classTeacherOf: payload.classTeacherOf || null,
    }));

    return NextResponse.next({
        request: {
            headers: requestHeaders,
        },
    });
}

export const config = {
    matcher: ['/dashboard/:path*', '/api/:path*'],
};
