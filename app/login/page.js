'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLockup } from '@/components/BrandLockup';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const ROLE_ROUTE_MAP = {
    SUPERADMIN: 'superadmin',
    PRINCIPAL: 'principal',
    TEACHER: 'teacher',
    PARENT: 'parent',
    ADMIN: 'principal',
};

export default function LoginPage() {
    const [formData, setFormData] = useState({ phone: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Login failed');
            }

            const route = ROLE_ROUTE_MAP[data.data.role] || 'principal';
            router.push(`/dashboard/${route}`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen px-4 py-4 md:px-6">
            <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-[36px] border border-white/60 bg-white/50 shadow-[0_30px_120px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:grid-cols-[1.05fr_0.95fr]">
                <section className="hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col">
                    <div>
                        <BrandLockup theme="dark" size="lg" />
                        <h1 className="mt-6 font-[var(--font-display)] text-6xl leading-none">Sign in to Edupulse.</h1>
                        <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
                            Empowering Education, Simplified for school leadership, administration, teachers, and parents in one consistent workspace.
                        </p>
                    </div>
                    <div className="mt-auto space-y-4">
                        {[
                            'Elegant dashboards across every module',
                            'Fast role-based access and clear workflows',
                            'Refined visual hierarchy for daily operations',
                        ].map((item) => (
                            <div key={item} className="rounded-[24px] border border-white/10 bg-white/6 px-4 py-4 text-sm text-slate-200">
                                {item}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="flex items-center justify-center px-5 py-10 md:px-8">
                    <Card className="w-full max-w-md">
                        <CardHeader className="text-center">
                            <p className="page-eyebrow text-slate-500">Secure access</p>
                            <CardTitle className="font-[var(--font-display)] text-4xl text-slate-950">Welcome back</CardTitle>
                            <p className="mt-2 text-sm text-slate-500">Sign in to continue to Edupulse.</p>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                {error && (
                                    <div className="rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Phone Number</label>
                                    <Input
                                        type="text"
                                        required
                                        placeholder="Enter your registered phone"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Password</label>
                                    <Input
                                        type="password"
                                        required
                                        placeholder="Enter your password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={loading}>
                                    {loading ? 'Signing in...' : 'Sign In'}
                                </Button>
                                <div className="pt-2 text-center text-sm text-slate-500">
                                    <Link href="/" className="font-medium text-slate-700 hover:text-slate-950">
                                        Back to landing page
                                    </Link>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </section>
            </div>
        </div>
    );
}
