'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';

export default function StudentManagement() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [classNum, setClassNum] = useState('');
    const [section, setSection] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [formData, setFormData] = useState({
        id: '',
        name: '',
        rollNo: '',
        class: '',
        section: '',
        parentId: '',
        schoolId: 'SCH-001',
        parentName: '',
        parentPhone: '',
        parentEmail: '',
        parentPassword: '',
    });
    const [schoolId, setSchoolId] = useState('SCH-001');

    const fetchStudents = async () => {
        setLoading(true);
        try {
            const teacherRes = await fetch('/api/auth/me');
            const teacherData = await teacherRes.json();

            if (teacherData.success) {
                const sId = teacherData.data.schoolId || 'SCH-001';
                setSchoolId(sId);

                if (teacherData.data.classTeacherOf) {
                    const [nextClassNum, nextSection] = teacherData.data.classTeacherOf.split('-');
                    setClassNum(nextClassNum);
                    setSection(nextSection);

                    const res = await fetch(`/api/students?schoolId=${sId}&class=${nextClassNum}&section=${nextSection}&limit=1000`);
                    const data = await res.json();

                    if (data.success) {
                        setStudents(data.data);
                    }
                }
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStudents();
    }, []);

    const handleDelete = async (id) => {
        if (!confirm('Delete this student?')) return;
        try {
            const res = await fetch(`/api/students?id=${id}`, { method: 'DELETE' });
            if (res.ok) fetchStudents();
        } catch (error) {
            console.error(error);
        }
    };

    const handleEdit = (student) => {
        setFormData({
            id: student._id,
            name: student.name,
            rollNo: student.rollNo,
            class: student.class,
            section: student.section,
            parentId: student.parentId?._id || '',
            schoolId: student.schoolId,
            parentName: student.parentId?.name || '',
            parentPhone: student.parentId?.phone || '',
            parentEmail: student.parentId?.email || '',
            parentPassword: '',
        });
        setIsEditing(true);
        setShowAdvanced(false);
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const method = isEditing ? 'PUT' : 'POST';
            const payload = {
                id: formData.id,
                name: formData.name,
                rollNo: formData.rollNo,
                class: formData.class,
                section: formData.section,
                schoolId: formData.schoolId,
            };

            if (formData.parentName || formData.parentPhone) {
                payload.parent = {
                    name: formData.parentName,
                    phone: formData.parentPhone,
                    email: formData.parentEmail,
                    password: formData.parentPassword,
                };
            }

            const res = await fetch('/api/students', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (data.success) {
                setShowForm(false);
                setIsEditing(false);
                setFormData({ ...formData, name: '', rollNo: '', parentName: '', parentPhone: '', parentEmail: '', parentPassword: '' });
                if (formData.class === classNum && formData.section === section) {
                    fetchStudents();
                }
            } else {
                alert(data.error || 'Operation failed');
            }
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Classroom roster"
                title="My Students"
                description="Review, add, and update students in your class with a cleaner premium teaching interface."
                action={<Button onClick={() => {
                    setShowForm(true);
                    setIsEditing(false);
                    setShowAdvanced(true);
                    setFormData({ id: '', name: '', rollNo: '', class: '', section: '', parentId: '', schoolId, parentName: '', parentPhone: '', parentEmail: '', parentPassword: '' });
                }}>Add Student</Button>}
            />

            {showForm && (
                <Card className="border-white/60 bg-white/80">
                    <CardHeader>
                        <CardTitle className="font-[var(--font-display)] text-3xl">{isEditing ? 'Edit Student' : 'Add New Student'}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <Input placeholder="Student Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                                <Input placeholder="Roll Number" value={formData.rollNo} onChange={e => setFormData({ ...formData, rollNo: e.target.value })} required />
                                <Input placeholder="Class" value={formData.class} onChange={e => setFormData({ ...formData, class: e.target.value })} required />
                                <Input placeholder="Section" value={formData.section} onChange={e => setFormData({ ...formData, section: e.target.value })} required />
                            </div>

                            {isEditing && (
                                <div className="flex justify-end">
                                    <Button type="button" variant="outline" size="sm" onClick={() => setShowAdvanced(!showAdvanced)}>
                                        {showAdvanced ? 'Hide Advanced' : 'Advanced (Edit Parent)'}
                                    </Button>
                                </div>
                            )}

                            {(showAdvanced || !isEditing) && (
                                <div className="border-t border-slate-200/70 pt-4">
                                    <h4 className="mb-3 text-sm font-medium text-slate-700">Parent Details</h4>
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <Input placeholder="Parent Name" value={formData.parentName} onChange={e => setFormData({ ...formData, parentName: e.target.value })} />
                                        <Input placeholder="Parent Phone" value={formData.parentPhone} onChange={e => setFormData({ ...formData, parentPhone: e.target.value })} />
                                        <Input placeholder="Parent Email" value={formData.parentEmail} onChange={e => setFormData({ ...formData, parentEmail: e.target.value })} />
                                        <Input
                                            type="password"
                                            placeholder={isEditing ? 'New Password (Leave blank to keep current)' : 'Parent Password (Default: 123456)'}
                                            value={formData.parentPassword}
                                            onChange={e => setFormData({ ...formData, parentPassword: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                                <Button type="submit">{isEditing ? 'Update' : 'Create'}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardContent className="pt-6">
                    {loading ? (
                        <p className="text-center text-slate-500">Loading students...</p>
                    ) : students.length === 0 ? (
                        <p className="text-center text-slate-500">No students found in your class. Make sure you have a class assigned in your profile.</p>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-3">
                            {students.map((student) => (
                                <Card key={student._id} className="metric-card">
                                    <CardContent className="pt-6">
                                        <div className="mb-4 flex items-start justify-between">
                                            <div>
                                                <h3 className="text-lg font-bold">{student.name}</h3>
                                                <p className="text-sm text-slate-500">Roll No: {student.rollNo}</p>
                                            </div>
                                            <div className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium">
                                                {student.class}-{student.section}
                                            </div>
                                        </div>
                                        <div className="mb-4 text-xs text-slate-400">
                                            Parent: {student.parentId?.name || 'Not Linked'}
                                        </div>
                                        <div className="flex gap-2">
                                            <Button size="sm" variant="secondary" className="w-full" onClick={() => handleEdit(student)}>Edit</Button>
                                            <Button size="sm" variant="destructive" className="w-full" onClick={() => handleDelete(student._id)}>Delete</Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
