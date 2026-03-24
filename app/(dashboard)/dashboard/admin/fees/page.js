'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';

const MONTHS = [
    { name: 'April', value: '04' },
    { name: 'May', value: '05' },
    { name: 'June', value: '06' },
    { name: 'July', value: '07' },
    { name: 'August', value: '08' },
    { name: 'September', value: '09' },
    { name: 'October', value: '10' },
    { name: 'November', value: '11' },
    { name: 'December', value: '12' },
    { name: 'January', value: '01' },
    { name: 'February', value: '02' },
    { name: 'March', value: '03' }
];

export default function AdminFees() {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState(null);
    const [students, setStudents] = useState([]);
    const [feeMap, setFeeMap] = useState({});
    const [year, setYear] = useState(new Date().getFullYear().toString());
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const res = await fetch('/api/fees?schoolId=SCH-001');
            const data = await res.json();
            if (data.success) setClasses(data.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleClassClick = async (cls) => {
        setSelectedClass(cls);
        setLoading(true);
        try {
            const res = await fetch(`/api/fees?schoolId=SCH-001&class=${cls.class}&section=${cls.section}&year=${year}`);
            const data = await res.json();
            if (data.success) {
                setStudents(data.data.students);
                setFeeMap(data.data.fees);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const toggleFee = (studentId, month) => {
        const newMap = { ...feeMap };
        if (!newMap[studentId]) newMap[studentId] = {};
        const currentStatus = newMap[studentId][month]?.status;
        const newStatus = currentStatus === 'PAID' ? 'UNPAID' : 'PAID';
        newMap[studentId][month] = { status: newStatus, amount: 0 };
        setFeeMap(newMap);
    };

    const handlePayYearly = async (studentId) => {
        if (!confirm('Mark all 12 months as PAID?')) return;
        setSaving(true);
        try {
            await fetch('/api/fees', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    schoolId: 'SCH-001',
                    studentId,
                    academicYear: year,
                    yearly: true,
                    amount: 0
                })
            });
            alert('Yearly fees marked as paid!');
            handleClassClick(selectedClass);
        } catch (error) {
            console.error(error);
            alert('Failed to update');
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const promises = [];
            Object.keys(feeMap).forEach(studentId => {
                Object.keys(feeMap[studentId]).forEach(month => {
                    const fee = feeMap[studentId][month];
                    promises.push(fetch('/api/fees', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            schoolId: 'SCH-001',
                            studentId,
                            academicYear: year,
                            month,
                            status: fee.status,
                            amount: fee.amount || 0
                        })
                    }));
                });
            });

            await Promise.all(promises);
            alert('Fees saved successfully!');
            handleClassClick(selectedClass);
        } catch (error) {
            console.error(error);
            alert('Failed to save');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Finance operations"
                title="Fee Management"
                description="Review collection status by class and update monthly or yearly payments through a premium finance register."
            />

            {!selectedClass && (
                <div className="space-y-5">
                    <div className="toolbar-card flex flex-wrap items-end gap-4">
                        <div>
                            <label className="mb-2 block text-sm font-medium">Academic Year</label>
                            <Input type="number" value={year} onChange={e => setYear(e.target.value)} className="w-40" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                        {classes.map((cls) => (
                            <Card key={`${cls.class}-${cls.section}`} className="metric-card cursor-pointer hover:-translate-y-0.5" onClick={() => handleClassClick(cls)}>
                                <CardHeader>
                                    <CardTitle className="font-[var(--font-display)] text-3xl">Class {cls.class} - {cls.section}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-slate-600">{cls.count} Students</p>
                                    <Button className="mt-3 w-full">View Fees</Button>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            )}

            {selectedClass && (
                <Card>
                    <CardContent className="space-y-4 pt-6">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <Button variant="ghost" onClick={() => setSelectedClass(null)}>Back to Classes</Button>
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                                <span className="text-lg font-semibold">Class {selectedClass.class}-{selectedClass.section} | Year {year}</span>
                                <Button onClick={handleSave} disabled={saving}>
                                    {saving ? 'Saving...' : 'Save All Changes'}
                                </Button>
                            </div>
                        </div>

                        {loading ? (
                            <p className="text-sm text-slate-500">Loading fee register...</p>
                        ) : (
                            <div className="overflow-x-auto rounded-[24px] border border-slate-200/70">
                                <table className="w-full border-collapse text-xs">
                                    <thead className="bg-slate-100">
                                        <tr>
                                            <th className="border px-2 py-2">#</th>
                                            <th className="border px-2 py-2">Student</th>
                                            {MONTHS.map((m) => (
                                                <th key={m.value} className="border px-1 py-2 text-center">{m.name.slice(0, 3)}</th>
                                            ))}
                                            <th className="border px-2 py-2">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {students.map((student, idx) => (
                                            <tr key={student._id} className="hover:bg-slate-50">
                                                <td className="border px-2 py-1 text-center">{idx + 1}</td>
                                                <td className="border px-2 py-1 font-medium">
                                                    {student.name}
                                                    <div className="text-[10px] text-slate-400">{student.rollNo}</div>
                                                </td>
                                                {MONTHS.map((m) => {
                                                    const status = feeMap[student._id]?.[m.value]?.status || 'UNPAID';
                                                    const isPaid = status === 'PAID';
                                                    return (
                                                        <td
                                                            key={m.value}
                                                            className={`border cursor-pointer text-center ${isPaid ? 'bg-green-100' : 'bg-red-100'}`}
                                                            onClick={() => toggleFee(student._id, m.value)}
                                                        >
                                                            <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${isPaid ? 'text-green-700' : 'text-red-700'}`}>
                                                                {isPaid ? 'P' : 'U'}
                                                            </span>
                                                        </td>
                                                    );
                                                })}
                                                <td className="border px-2 py-1 text-center">
                                                    <Button size="sm" variant="outline" onClick={() => handlePayYearly(student._id)} disabled={saving}>
                                                        Pay Yearly
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
