'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { PageHeader } from '@/components/ui/PageHeader';

export default function AdminStudentManagement() {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState(null);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [classNum, setClassNum] = useState('');
    const [section, setSection] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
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

    const handleClassClick = (cls) => {
        setSelectedClass(cls);
        setClassNum(cls.class);
        setSection(cls.section);
        setCurrentPage(1);
        fetchStudents(1, cls.class, cls.section);
    };

    const fetchStudents = useCallback(async (page = 1, cls = classNum, sec = section) => {
        if (!cls || !sec) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/students?schoolId=SCH-001&class=${cls}&section=${sec}&page=${page}&limit=20`);
            const data = await res.json();
            if (data.success) {
                setStudents(data.data);
                if (data.pagination) {
                    setTotalPages(data.pagination.totalPages);
                    setCurrentPage(data.pagination.page);
                }
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [classNum, section]);

    useEffect(() => {
        if (classNum && section) {
            fetchStudents(currentPage);
        }
    }, [classNum, section, currentPage, fetchStudents]);

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this student? usage data will be lost.')) return;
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
                eyebrow="Academic operations"
                title="Student Management"
                description="Manage class rosters, parent access, and student records with a cleaner premium workspace."
            />

            {!selectedClass && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {classes.map((cls) => (
                        <Card key={`${cls.class}-${cls.section}`} className="metric-card cursor-pointer hover:-translate-y-0.5" onClick={() => handleClassClick(cls)}>
                            <CardHeader>
                                <CardTitle className="font-[var(--font-display)] text-3xl text-slate-950">Class {cls.class} - {cls.section}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-slate-600">{cls.count} Students</p>
                                <Button className="mt-3 w-full">View Students</Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {selectedClass && (
                <>
                    <div className="toolbar-card flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <Button variant="ghost" onClick={() => { setSelectedClass(null); setStudents([]); }}>
                            Back to Classes
                        </Button>
                        <div className="flex flex-col gap-3 md:flex-row md:items-center">
                            <span className="text-lg font-semibold text-slate-900">Class {selectedClass.class}-{selectedClass.section}</span>
                            <Button variant="secondary" onClick={() => {
                                setShowForm(true);
                                setIsEditing(false);
                                setShowAdvanced(true);
                                setFormData({
                                    ...formData,
                                    class: classNum,
                                    section,
                                    parentName: '',
                                    parentPhone: '',
                                    parentEmail: '',
                                    parentPassword: '',
                                });
                            }}>
                                Add Student
                            </Button>
                        </div>
                    </div>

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

                            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
