'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { MetricCard } from '@/components/ui/MetricCard';

export default function SuperadminDashboard() {
    const [stats, setStats] = useState({
        totalSchools: 0,
        totalActiveSchools: 0,
        totalPrincipals: 0,
        totalTeachers: 0,
        totalStudents: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await fetch('/api/dashboard/stats');
                const data = await res.json();
                if (data.success) {
                    setStats(data.data);
                }
            } catch (error) {
                console.error('Failed to fetch superadmin stats', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Executive overview"
                title="Superadmin Control Center"
                description="Manage multi-school onboarding, account health, and SaaS growth from one premium command view."
                action={<Link href="/dashboard/superadmin/schools"><Button size="lg">Open School Manager</Button></Link>}
            />

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
                <MetricCard label="Total Schools" value={loading ? '...' : stats.totalSchools} detail="Registered in the platform" tone="gold" />
                <MetricCard label="Active Schools" value={loading ? '...' : stats.totalActiveSchools} detail="Live and operational" tone="emerald" />
                <MetricCard label="Principals" value={loading ? '...' : stats.totalPrincipals} detail="Leadership accounts" tone="blue" />
                <MetricCard label="Teachers" value={loading ? '...' : stats.totalTeachers} detail="Across all campuses" tone="default" />
                <MetricCard label="Students" value={loading ? '...' : stats.totalStudents} detail="Tracked in the system" tone="rose" />
            </div>

            <Card className="overflow-hidden">
                <CardHeader>
                    <CardTitle className="font-[var(--font-display)] text-3xl">School Onboarding</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                    <p className="text-sm text-slate-600">Create new schools, issue principal credentials, and keep growth operations aligned with the premium brand.</p>
                    <Link href="/dashboard/superadmin/schools">
                        <Button variant="secondary">Open School Manager</Button>
                    </Link>
                </CardContent>
            </Card>
        </div>
    );
}
