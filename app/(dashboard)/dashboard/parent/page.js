'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { MetricCard } from '@/components/ui/MetricCard';

function statusClass(status) {
    if (status === 'PRESENT') return 'bg-green-100 text-green-700';
    if (status === 'ABSENT') return 'bg-red-100 text-red-700';
    if (status === 'LATE') return 'bg-amber-100 text-amber-700';
    return 'bg-blue-100 text-blue-700';
}

export default function ParentDashboard() {
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
    const [students, setStudents] = useState([]);
    const [records, setRecords] = useState([]);
    const [summary, setSummary] = useState({ present: 0, absent: 0, late: 0, halfDay: 0 });
    const [selectedStudent, setSelectedStudent] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchAttendance = useCallback(async (studentId = '') => {
        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams({ month });
            if (studentId) params.append('studentId', studentId);

            const res = await fetch(`/api/attendance?${params.toString()}`);
            const data = await res.json();
            if (!data.success) {
                throw new Error(data.error || 'Unable to fetch attendance');
            }

            const payload = data.data || {};
            setStudents(payload.students || []);
            setRecords(payload.records || []);
            setSummary(payload.summary || { present: 0, absent: 0, late: 0, halfDay: 0 });
        } catch (fetchError) {
            setError(fetchError.message);
        } finally {
            setLoading(false);
        }
    }, [month]);

    useEffect(() => {
        fetchAttendance(selectedStudent);
    }, [selectedStudent, fetchAttendance]);

    const displayRecords = useMemo(() => {
        if (!selectedStudent) return records;
        return records.filter((item) => item.studentId === selectedStudent);
    }, [records, selectedStudent]);

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Family view"
                title="Parent Attendance Portal"
                description="Read-only attendance insights for your child with a clearer premium reporting experience."
            />

            {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <Card>
                <CardContent className="pt-6 flex flex-wrap items-end gap-4">
                    <div className="w-52">
                        <label className="text-sm font-medium">Month</label>
                        <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
                    </div>
                    <div className="w-72">
                        <label className="text-sm font-medium">Student</label>
                        <select
                            value={selectedStudent}
                            onChange={(e) => setSelectedStudent(e.target.value)}
                            className="input"
                        >
                            <option value="">All My Children</option>
                            {students.map((student) => (
                                <option key={student._id} value={student._id}>
                                    {student.name} ({student.class}-{student.section})
                                </option>
                            ))}
                        </select>
                    </div>
                    <Button onClick={() => fetchAttendance(selectedStudent)} disabled={loading}>
                        {loading ? 'Refreshing...' : 'Refresh'}
                    </Button>
                </CardContent>
            </Card>

            <div className="data-grid">
                <MetricCard label="Present" value={summary.present} detail="On-time attendance count" tone="emerald" />
                <MetricCard label="Absent" value={summary.absent} detail="Missed school days" tone="rose" />
                <MetricCard label="Late" value={summary.late} detail="Late arrivals this month" tone="gold" />
                <MetricCard label="Half Day" value={summary.halfDay} detail="Partial attendance records" tone="blue" />
            </div>

            <Card className="overflow-hidden">
                <CardHeader>
                    <CardTitle className="font-[var(--font-display)] text-3xl">Attendance Records</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <p className="text-sm text-slate-500">Loading attendance...</p>
                    ) : displayRecords.length === 0 ? (
                        <p className="text-sm text-slate-500">No attendance records available for the selected month.</p>
                    ) : (
                        <div className="table-shell">
                            <div className="table-scroll">
                                <table className="w-full text-sm">
                                    <thead className="table-head">
                                    <tr>
                                        <th className="px-3 py-2 text-left">Date</th>
                                        <th className="px-3 py-2 text-left">Subject</th>
                                        <th className="px-3 py-2 text-left">Status</th>
                                        <th className="px-3 py-2 text-left">Remarks</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {displayRecords.map((record) => (
                                        <tr key={record.id} className="table-row">
                                            <td className="px-3 py-2">{record.date}</td>
                                            <td className="px-3 py-2">
                                                {record.subject ? `${record.subject.name} (${record.subject.code})` : '-'}
                                            </td>
                                            <td className="px-3 py-2">
                                                <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${statusClass(record.status)}`}>
                                                    {record.status}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2">{record.remarks || '-'}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
