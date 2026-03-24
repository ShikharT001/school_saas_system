'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { MetricCard } from '@/components/ui/MetricCard';

export default function PrincipalDashboard() {
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalTeachers: 0,
        feesCollected: 0,
        attendancePercentage: 0,
        feesCollectionPercentage: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('/api/dashboard/stats');
                const data = await res.json();
                if (data.success) {
                    setStats(data.data);
                }
            } catch (error) {
                console.error('Failed to fetch stats', error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="School overview"
                title="Principal Dashboard"
                description="Track academic operations, fee performance, and live attendance from a single refined overview."
            />

            <div className="data-grid">
                <MetricCard label="Total Students" value={loading ? '...' : stats.totalStudents} detail="Current enrolled strength" tone="gold" />
                <MetricCard label="Total Teachers" value={loading ? '...' : stats.totalTeachers} detail="Active faculty footprint" tone="blue" />
                <Card className="metric-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">Today&apos;s Attendance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-semibold">{loading ? '...' : `${stats.attendancePercentage}%`}</div>
                        <div className="lux-progress mt-3">
                            <div className="lux-progress-bar" style={{ width: `${stats.attendancePercentage || 0}%` }} />
                        </div>
                    </CardContent>
                </Card>
                <Card className="metric-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">Fee Collection</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-semibold">
                            {loading ? '...' : `${stats.feesCollectionPercentage || 0}%`}
                        </div>
                        <div className="lux-progress mt-3">
                            <div className="lux-progress-bar" style={{ width: `${stats.feesCollectionPercentage || 0}%` }} />
                        </div>
                        <p className="mt-2 text-sm text-slate-500">
                            INR {loading ? '...' : stats.feesCollected} collected
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
