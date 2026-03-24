'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { MetricCard } from '@/components/ui/MetricCard';

export default function TeacherDashboard() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const res = await fetch('/api/auth/me');
                const data = await res.json();
                if (data.success) {
                    setUser(data.data);
                }
            } catch (error) {
                console.error('Failed to fetch user data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchUserData();
    }, []);

    if (loading) return <div className="toolbar-card text-sm text-slate-500">Loading dashboard...</div>;

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Teacher workspace"
                title={`Welcome, ${user?.name || 'Teacher'}`}
                description="Stay focused on classroom execution with a premium view of your daily teaching responsibilities."
            />

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                <MetricCard
                    label="My Class"
                    value={user?.classTeacherOf ? `Class ${user.classTeacherOf}` : 'Unassigned'}
                    detail="Class teacher responsibility"
                    tone="gold"
                />
                <Card className="metric-card">
                    <CardHeader>
                        <CardTitle>Attendance Today</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold">Pending</div>
                        <Button className="mt-4 w-full">Mark Attendance</Button>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="font-[var(--font-display)] text-3xl">Upcoming Exams</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-sm text-slate-500">
                        No exams scheduled this week.
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
