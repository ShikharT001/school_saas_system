'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';

export default function TeacherAttendance() {
    const [subjects, setSubjects] = useState([]);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
    const [students, setStudents] = useState([]);
    const [attendanceMap, setAttendanceMap] = useState({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [daysInMonth, setDaysInMonth] = useState([]);

    useEffect(() => {
        fetchAssignedSubjects();
    }, []);

    const fetchAssignedSubjects = async () => {
        try {
            const res = await fetch('/api/subjects?schoolId=SCH-001');
            const data = await res.json();
            if (data.success) setSubjects(data.data);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        if (!month) return;
        const [y, m] = month.split('-');
        const year = parseInt(y, 10);
        const monthIndex = parseInt(m, 10) - 1;
        const days = new Date(year, parseInt(m, 10), 0).getDate();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        setDaysInMonth(Array.from({ length: days }, (_, index) => {
            const day = index + 1;
            const dayDate = new Date(year, monthIndex, day);
            const dateString = `${y}-${m}-${String(day).padStart(2, '0')}`;
            return {
                day,
                dateString,
                isWeekend: dayDate.getDay() === 0 || dayDate.getDay() === 6,
                isFuture: dayDate > today,
                isToday: dateString === todayStr,
            };
        }));
    }, [month]);

    const fetchAttendance = async (subj) => {
        if (!subj) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/attendance?schoolId=SCH-001&class=${subj.class}&section=${subj.section}&month=${month}&subjectId=${subj._id}`);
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

    const handleSubjectClick = (subj) => {
        setSelectedSubject(subj);
        fetchAttendance(subj);
    };

    const handleCellClick = (studentId, dayObj) => {
        if (!dayObj.isToday) return;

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
        if (!selectedSubject) return;
        setSaving(true);
        try {
            const todayDate = new Date();
            const today = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
            const recordsToSave = [];

            Object.keys(attendanceMap).forEach((studentId) => {
                const record = attendanceMap[studentId][today];
                if (record && record.status) {
                    recordsToSave.push({
                        studentId,
                        status: record.status,
                        remarks: record.remarks,
                    });
                }
            });

            if (recordsToSave.length === 0) {
                alert('No attendance marked for today to save.');
                setSaving(false);
                return;
            }

            const payload = {
                schoolId: 'SCH-001',
                class: selectedSubject.class,
                section: selectedSubject.section,
                subjectId: selectedSubject._id,
                date: today,
                attendanceData: recordsToSave,
            };

            await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            alert('Attendance Saved Successfully');
            fetchAttendance(selectedSubject);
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
                eyebrow="Teaching operations"
                title="Attendance"
                description="Take attendance for your assigned subjects using a focused premium classroom workflow."
            />

            {!selectedSubject && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {subjects.length === 0 ? (
                        <div className="toolbar-card text-center">
                            <p className="text-lg text-slate-500">No subjects assigned.</p>
                            <p className="text-sm text-slate-400">Contact admin to assign subjects.</p>
                        </div>
                    ) : (
                        subjects.map((sub) => (
                            <Card key={sub._id} className="metric-card cursor-pointer hover:-translate-y-0.5" onClick={() => handleSubjectClick(sub)}>
                                <CardHeader>
                                    <CardTitle className="flex items-start justify-between gap-3">
                                        <span className="font-[var(--font-display)] text-3xl text-slate-950">{sub.name}</span>
                                        <span className="status-pill bg-slate-100 text-slate-600">{sub.code}</span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between"><span className="text-slate-500">Class</span><span className="font-semibold">{sub.class}</span></div>
                                        <div className="flex justify-between"><span className="text-slate-500">Section</span><span className="font-semibold">{sub.section}</span></div>
                                        <Button className="mt-4 w-full">Take Attendance</Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            )}

            {selectedSubject && (
                <Card>
                    <CardHeader className="flex flex-col gap-4 border-b border-slate-200/70 pb-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <Button variant="ghost" className="mb-4" onClick={() => setSelectedSubject(null)}>Back to Subjects</Button>
                            <CardTitle className="font-[var(--font-display)] text-4xl">{selectedSubject.name}</CardTitle>
                            <p className="mt-2 text-sm text-slate-500">Class {selectedSubject.class} - {selectedSubject.section} | {month}</p>
                        </div>
                        <Button onClick={handleSave} disabled={saving}>
                            {saving ? 'Saving...' : 'Save Today\'s Attendance'}
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-5 pt-6">
                        <div className="toolbar-card flex items-center gap-4">
                            <label className="text-sm font-medium">Select Month</label>
                            <Input type="month" value={month} onChange={e => setMonth(e.target.value)} className="w-52" />
                        </div>

                        {loading ? (
                            <p className="text-sm text-slate-500">Loading attendance...</p>
                        ) : (
                            <div className="overflow-x-auto rounded-[24px] border border-slate-200/70">
                                <table className="w-full border-collapse text-xs text-left">
                                    <thead className="bg-slate-100 text-slate-700">
                                        <tr>
                                            <th className="border px-2 py-2 text-center">#</th>
                                            <th className="border px-2 py-2">Student Name</th>
                                            {daysInMonth.map((d) => (
                                                <th key={d.day} className={`border px-1 py-2 text-center ${d.isWeekend ? 'bg-slate-200' : ''} ${d.isToday ? 'bg-blue-100 text-blue-800' : ''}`}>{d.day}</th>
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
                                                    const editable = d.isToday;
                                                    return (
                                                        <td
                                                            key={d.day}
                                                            className={`border text-center ${editable ? 'cursor-pointer hover:bg-slate-100' : 'cursor-not-allowed opacity-70'} ${d.isWeekend ? 'bg-slate-50' : ''}`}
                                                            onClick={() => handleCellClick(student._id, d)}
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
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
