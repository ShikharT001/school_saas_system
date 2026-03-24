'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';

export default function AdminAttendance() {
    const [classNum, setClassNum] = useState('');
    const [section, setSection] = useState('');
    const [subjects, setSubjects] = useState([]);
    const [selectedSubject, setSelectedSubject] = useState('');
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
    const [students, setStudents] = useState([]);
    const [attendanceMap, setAttendanceMap] = useState({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [daysInMonth, setDaysInMonth] = useState([]);

    const fetchSubjects = useCallback(async () => {
        try {
            const res = await fetch(`/api/subjects?schoolId=SCH-001&class=${classNum}&section=${section}`);
            const data = await res.json();
            if (data.success) setSubjects(data.data);
        } catch (error) {
            console.error(error);
        }
    }, [classNum, section]);

    useEffect(() => {
        if (classNum && section) {
            fetchSubjects();
        } else {
            setSubjects([]);
            setSelectedSubject('');
        }
    }, [classNum, section, fetchSubjects]);

    useEffect(() => {
        if (month) {
            const [y, m] = month.split('-');
            const year = parseInt(y, 10);
            const monthIndex = parseInt(m, 10) - 1;
            const days = new Date(year, parseInt(m, 10), 0).getDate();
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            setDaysInMonth(Array.from({ length: days }, (_, index) => {
                const day = index + 1;
                const dayDate = new Date(year, monthIndex, day);
                return {
                    day,
                    dateString: `${y}-${m}-${String(day).padStart(2, '0')}`,
                    isWeekend: dayDate.getDay() === 0 || dayDate.getDay() === 6,
                    isFuture: dayDate > today,
                };
            }));
        }
    }, [month]);

    const fetchAttendance = async () => {
        if (!classNum || !section || !month || !selectedSubject) {
            if (!selectedSubject && classNum && section) alert('Please select a subject');
            return;
        }
        setLoading(true);
        try {
            const res = await fetch(`/api/attendance?schoolId=SCH-001&class=${classNum}&section=${section}&month=${month}&subjectId=${selectedSubject}`);
            const data = await res.json();
            if (data.success) {
                setStudents(data.data.students);
                setAttendanceMap(data.data.attendance);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleCellClick = (studentId, dayObj) => {
        const dateKey = dayObj.dateString;
        const currentStatus = attendanceMap[studentId]?.[dateKey]?.status;
        let newStatus = 'PRESENT';
        if (currentStatus === 'PRESENT') newStatus = 'ABSENT';
        else if (currentStatus === 'ABSENT') newStatus = 'LATE';
        else if (currentStatus === 'LATE') newStatus = 'HALF_DAY';
        else if (currentStatus === 'HALF_DAY') newStatus = null;

        const newMap = { ...attendanceMap };
        if (!newMap[studentId]) newMap[studentId] = {};
        if (newStatus) {
            newMap[studentId][dateKey] = { ...newMap[studentId][dateKey], status: newStatus };
        } else {
            delete newMap[studentId][dateKey];
        }
        setAttendanceMap(newMap);
    };

    const handleSave = async () => {
        if (!selectedSubject) return alert('No subject selected');
        setSaving(true);
        try {
            const recordsByDate = {};
            Object.keys(attendanceMap).forEach((studentId) => {
                Object.keys(attendanceMap[studentId]).forEach((dateKey) => {
                    if (!recordsByDate[dateKey]) recordsByDate[dateKey] = [];
                    const record = attendanceMap[studentId][dateKey];
                    if (record.status) {
                        recordsByDate[dateKey].push({
                            studentId,
                            status: record.status,
                            remarks: record.remarks,
                        });
                    }
                });
            });

            await Promise.all(Object.keys(recordsByDate).map((dateKey) => {
                const payload = {
                    schoolId: 'SCH-001',
                    class: classNum,
                    section,
                    subjectId: selectedSubject,
                    date: dateKey,
                    attendanceData: recordsByDate[dateKey],
                };
                return fetch('/api/attendance', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
            }));

            alert('Attendance Saved Successfully');
            fetchAttendance();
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
                eyebrow="Attendance operations"
                title="Attendance Register"
                description="Review and correct attendance across any date with a premium bulk-edit register."
            />

            <Card>
                <CardContent className="grid gap-4 pt-6 md:grid-cols-2 xl:grid-cols-6">
                    <div>
                        <label className="mb-2 block text-sm font-medium">Class</label>
                        <Input value={classNum} onChange={e => setClassNum(e.target.value)} placeholder="10" />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium">Section</label>
                        <Input value={section} onChange={e => setSection(e.target.value)} placeholder="A" />
                    </div>
                    <div className="xl:col-span-2">
                        <label className="mb-2 block text-sm font-medium">Subject</label>
                        <select className="input" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
                            <option value="">Select Subject</option>
                            {subjects.map((sub) => (
                                <option key={sub._id} value={sub._id}>{sub.name} ({sub.code})</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium">Month</label>
                        <Input type="month" value={month} onChange={e => setMonth(e.target.value)} />
                    </div>
                    <div className="flex items-end gap-3">
                        <Button onClick={fetchAttendance} disabled={loading} className="w-full">
                            {loading ? 'Loading...' : 'Fetch Register'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {students.length > 0 && (
                <Card className="overflow-hidden">
                    <CardContent className="space-y-4 pt-6">
                        <div className="flex justify-end">
                            <Button onClick={handleSave} disabled={saving}>
                                {saving ? 'Saving...' : 'Save All Changes'}
                            </Button>
                        </div>
                        <div className="overflow-x-auto rounded-[24px] border border-slate-200/70">
                            <table className="w-full border-collapse text-xs text-left">
                                <thead className="bg-slate-100 text-slate-700">
                                    <tr>
                                        <th className="border px-2 py-2 text-center">#</th>
                                        <th className="border px-2 py-2">Student Name</th>
                                        {daysInMonth.map((d) => (
                                            <th key={d.day} className={`border px-1 py-2 text-center ${d.isWeekend ? 'bg-slate-200' : ''}`}>{d.day}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="bg-white">
                                    {students.map((student, idx) => (
                                        <tr key={student._id} className="hover:bg-slate-50">
                                            <td className="border px-2 py-1 text-center text-slate-500">{idx + 1}</td>
                                            <td className="border px-2 py-1 font-medium">
                                                {student.name}
                                                <div className="text-[10px] text-slate-400">{student.rollNo}</div>
                                            </td>
                                            {daysInMonth.map((d) => {
                                                const status = attendanceMap[student._id]?.[d.dateString]?.status;
                                                return (
                                                    <td
                                                        key={d.day}
                                                        className={`border text-center transition-colors ${d.isWeekend ? 'bg-slate-50' : ''} ${d.isFuture ? 'bg-slate-50/70 opacity-60' : 'cursor-pointer hover:bg-slate-100'}`}
                                                        onClick={() => handleCellClick(student._id, d)}
                                                        title={status || 'Not Marked'}
                                                    >
                                                        {status ? (
                                                            <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${status === 'PRESENT' ? 'bg-green-100 text-green-700' : status === 'ABSENT' ? 'bg-red-100 text-red-700' : status === 'LATE' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                                                                {status[0]}
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-300">-</span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
