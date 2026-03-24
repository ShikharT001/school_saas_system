'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLockup } from '@/components/BrandLockup';
import { Button } from '@/components/ui/Button';

export default function Sidebar({ role }) {
    const pathname = usePathname();

    const links = {
        superadmin: [
            { href: '/dashboard/superadmin', label: 'Overview' },
            { href: '/dashboard/superadmin/schools', label: 'Schools' },
        ],
        principal: [
            { href: '/dashboard/principal', label: 'Overview' },
            { href: '/dashboard/principal/students', label: 'Students' },
            { href: '/dashboard/principal/teachers', label: 'Teachers' },
            { href: '/dashboard/principal/subjects', label: 'Subjects' },
            { href: '/dashboard/principal/attendance', label: 'Attendance' },
            { href: '/dashboard/principal/fees', label: 'Fees' },
        ],
        teacher: [
            { href: '/dashboard/teacher', label: 'Overview' },
            { href: '/dashboard/teacher/students', label: 'My Students' },
            { href: '/dashboard/teacher/attendance', label: 'Attendance' },
        ],
        admin: [
            { href: '/dashboard/admin', label: 'Overview' },
            { href: '/dashboard/admin/students', label: 'Students' },
            { href: '/dashboard/admin/teachers', label: 'Teachers' },
            { href: '/dashboard/admin/subjects', label: 'Subjects' },
            { href: '/dashboard/admin/attendance', label: 'Attendance' },
            { href: '/dashboard/admin/fees', label: 'Fees' },
        ],
        parent: [
            { href: '/dashboard/parent', label: 'My Child Attendance' },
        ]
    };

    const navLinks = links[role] || [];
    const roleLabel = role ? role[0].toUpperCase() + role.slice(1) : 'User';

    const logout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    };

    return (
        <>
            <aside className="relative hidden min-h-screen w-80 shrink-0 border-r border-white/40 bg-slate-950 text-white shadow-[30px_0_80px_rgba(15,23,42,0.16)] lg:block">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(212,162,74,0.22),_transparent_34%),linear-gradient(180deg,_rgba(31,75,153,0.16),_transparent_28%)]" />
                <div className="relative flex min-h-screen flex-col px-6 py-7">
                    <div className="space-y-3">
                        <BrandLockup theme="dark" />
                        <p className="text-sm text-slate-300">Workspace for {roleLabel.toLowerCase()} operations.</p>
                    </div>

                    <nav className="mt-10 space-y-2">
                        {navLinks.map((link) => {
                            const isActive = pathname === link.href;
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`group flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium ${isActive
                                        ? 'bg-white text-slate-950 shadow-[0_16px_40px_rgba(15,23,42,0.18)]'
                                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                                        }`}
                                >
                                    <span>{link.label}</span>
                                    <span className={`glass-dot ${isActive ? 'bg-amber-400' : 'bg-slate-700 group-hover:bg-slate-500'}`} />
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="mt-auto rounded-[28px] border border-white/10 bg-white/6 p-5 backdrop-blur">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Session</p>
                        <p className="mt-2 text-lg font-semibold text-white">{roleLabel}</p>
                        <p className="mt-1 text-sm text-slate-300">Secure access for Edupulse operations and reporting.</p>
                        <Button onClick={logout} variant="secondary" className="mt-5 w-full justify-center">
                            Logout
                        </Button>
                    </div>
                </div>
            </aside>

            <div className="lg:hidden">
                <div className="sticky top-0 z-30 m-3 flex flex-col gap-4 rounded-[28px] bg-slate-950 px-4 py-4 text-white shadow-[0_20px_50px_rgba(15,23,42,0.28)]">
                    <div className="flex items-center justify-between gap-4">
                        <BrandLockup theme="dark" size="sm" showSlogan={false} />
                        <Button onClick={logout} variant="secondary" size="sm">
                            Logout
                        </Button>
                    </div>
                    <nav className="flex gap-2 overflow-x-auto pb-1">
                        {navLinks.map((link) => {
                            const isActive = pathname === link.href;
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${isActive
                                        ? 'bg-white text-slate-950'
                                        : 'bg-white/8 text-slate-200'
                                        }`}
                                >
                                    {link.label}
                                </Link>
                            );
                        })}
                    </nav>
                </div>
            </div>
        </>
    );
}
