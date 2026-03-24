'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';

export default function TeachersPage() {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        id: '',
        name: '',
        phone: '',
        email: '',
        password: '',
        role: 'TEACHER',
        schoolId: 'SCH-001',
        status: 'ACTIVE',
        classTeacherOf: '',
    });
    const [showSubjectModal, setShowSubjectModal] = useState(false);
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [teacherSubjects, setTeacherSubjects] = useState([]);
    const [subjectForm, setSubjectForm] = useState({ name: '', code: '', class: '', section: '' });

    useEffect(() => {
        fetchTeachers();
    }, []);

    const fetchTeachers = async () => {
        try {
            const res = await fetch('/api/users?role=TEACHER&schoolId=SCH-001');
            const data = await res.json();
            if (data.success) {
                setTeachers(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch teachers:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this teacher?')) return;
        try {
            const res = await fetch(`/api/users?id=${id}`, { method: 'DELETE' });
            if (res.ok) fetchTeachers();
        } catch (error) {
            console.error('Error deleting:', error);
        }
    };

    const handleEdit = (teacher) => {
        setFormData({
            id: teacher._id,
            name: teacher.name,
            phone: teacher.phone,
            email: teacher.email || '',
            password: '',
            role: 'TEACHER',
            schoolId: teacher.schoolId,
            status: teacher.status,
            classTeacherOf: teacher.classTeacherOf || '',
        });
        setIsEditing(true);
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const method = isEditing ? 'PUT' : 'POST';
            const body = { ...formData };
            if (!body.password && isEditing) delete body.password;

            const res = await fetch('/api/users', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await res.json();
            if (data.success) {
                setShowForm(false);
                setIsEditing(false);
                setFormData({ name: '', phone: '', email: '', password: '', role: 'TEACHER', schoolId: 'SCH-001', status: 'ACTIVE', classTeacherOf: '' });
                fetchTeachers();
            } else {
                alert(data.error);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const openSubjectModal = async (teacher) => {
        setSelectedTeacher(teacher);
        setShowSubjectModal(true);
        setTeacherSubjects([]);
        try {
            const res = await fetch(`/api/subjects?schoolId=SCH-001&teacherId=${teacher._id}`);
            const data = await res.json();
            if (data.success) setTeacherSubjects(data.data);
        } catch (error) {
            console.error(error);
        }
    };

    const closeSubjectModal = () => {
        setShowSubjectModal(false);
        setSelectedTeacher(null);
        setSubjectForm({ name: '', code: '', class: '', section: '' });
    };

    const handleAddSubject = async (e) => {
        e.preventDefault();
        if (!selectedTeacher) return;

        try {
            const payload = {
                ...subjectForm,
                schoolId: 'SCH-001',
                teacherId: selectedTeacher._id,
            };
            const res = await fetch('/api/subjects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) {
                alert('Subject Assigned!');
                const subjectsRes = await fetch(`/api/subjects?schoolId=SCH-001&teacherId=${selectedTeacher._id}`);
                const subjectsData = await subjectsRes.json();
                if (subjectsData.success) setTeacherSubjects(subjectsData.data);
                setSubjectForm({ name: '', code: '', class: '', section: '' });
            } else {
                alert(data.error);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDeleteSubject = async (subjectId) => {
        if (!confirm('Remove this subject assignment?')) return;
        try {
            const res = await fetch(`/api/subjects?id=${subjectId}`, { method: 'DELETE' });
            if (res.ok) {
                const subjectsRes = await fetch(`/api/subjects?schoolId=SCH-001&teacherId=${selectedTeacher._id}`);
                const subjectsData = await subjectsRes.json();
                if (subjectsData.success) setTeacherSubjects(subjectsData.data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="page-shell relative">
            <PageHeader
                eyebrow="Faculty operations"
                title="Teachers"
                description="Manage teacher profiles, class assignments, and subject ownership inside one polished admin surface."
                action={<Button onClick={() => {
                    setShowForm(!showForm);
                    setIsEditing(false);
                    setFormData({ name: '', phone: '', email: '', password: '', role: 'TEACHER', schoolId: 'SCH-001', status: 'ACTIVE', classTeacherOf: '' });
                }}>{showForm ? 'Cancel' : 'Add Teacher'}</Button>}
            />

            {showForm && (
                <Card className="max-w-md">
                    <CardHeader>
                        <CardTitle className="font-[var(--font-display)] text-3xl">{isEditing ? 'Edit Teacher' : 'Add New Teacher'}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Input placeholder="Full Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                            <Input placeholder="Phone Number" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} required />
                            <Input placeholder="Email (Optional)" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            <Input type="password" placeholder={isEditing ? 'New Password (Optional)' : 'Password'} value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} required={!isEditing} />
                            <Input placeholder="Class Teacher Of (e.g. 10-A)" value={formData.classTeacherOf} onChange={e => setFormData({ ...formData, classTeacherOf: e.target.value })} />
                            <Button type="submit" className="w-full">{isEditing ? 'Update Teacher' : 'Create Teacher'}</Button>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {loading ? (
                    <div className="toolbar-card text-sm text-slate-500">Loading...</div>
                ) : teachers.length === 0 ? (
                    <div className="toolbar-card text-sm text-slate-500">No teachers found.</div>
                ) : (
                    teachers.map((teacher) => (
                        <Card key={teacher._id} className="metric-card">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-lg font-medium">{teacher.name}</CardTitle>
                                <div className={`status-pill ${teacher.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                    {teacher.status}
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="mb-4 space-y-1 text-sm text-slate-500">
                                    <p>Phone: {teacher.phone}</p>
                                    <p>Email: {teacher.email || 'N/A'}</p>
                                    {teacher.classTeacherOf && <p>Class Teacher: <span className="font-semibold">{teacher.classTeacherOf}</span></p>}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <Button variant="outline" size="sm" className="w-full" onClick={() => openSubjectModal(teacher)}>
                                        Manage Subjects
                                    </Button>
                                    <div className="flex gap-2">
                                        <Button variant="secondary" size="sm" className="w-full" onClick={() => handleEdit(teacher)}>Edit</Button>
                                        <Button variant="destructive" size="sm" className="w-full" onClick={() => handleDelete(teacher._id)}>Delete</Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {showSubjectModal && selectedTeacher && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
                    <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto">
                        <CardHeader className="flex flex-row justify-between">
                            <CardTitle className="font-[var(--font-display)] text-3xl">Manage Subjects for {selectedTeacher.name}</CardTitle>
                            <Button variant="ghost" size="sm" onClick={closeSubjectModal}>Close</Button>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="toolbar-card">
                                <h3 className="mb-3 font-semibold">Assign New Subject</h3>
                                <form onSubmit={handleAddSubject} className="grid gap-3 md:grid-cols-2">
                                    <Input placeholder="Subject Name (e.g. Math)" value={subjectForm.name} onChange={e => setSubjectForm({ ...subjectForm, name: e.target.value })} required />
                                    <Input placeholder="Subject Code (e.g. MATH101)" value={subjectForm.code} onChange={e => setSubjectForm({ ...subjectForm, code: e.target.value })} required />
                                    <Input placeholder="Class (e.g. 10)" value={subjectForm.class} onChange={e => setSubjectForm({ ...subjectForm, class: e.target.value })} required />
                                    <Input placeholder="Section (e.g. A)" value={subjectForm.section} onChange={e => setSubjectForm({ ...subjectForm, section: e.target.value })} required />
                                    <Button type="submit" className="md:col-span-2">Assign Subject</Button>
                                </form>
                            </div>

                            <div>
                                <h3 className="mb-3 font-semibold">Assigned Subjects</h3>
                                {teacherSubjects.length === 0 ? (
                                    <p className="text-slate-500 italic">No subjects assigned yet.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {teacherSubjects.map((sub) => (
                                            <div key={sub._id} className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/80 p-4">
                                                <div>
                                                    <p className="font-medium">{sub.name} <span className="text-xs text-slate-400">({sub.code})</span></p>
                                                    <p className="text-sm text-slate-500">Class {sub.class} - {sub.section}</p>
                                                </div>
                                                <Button variant="destructive" size="sm" onClick={() => handleDeleteSubject(sub._id)}>Remove</Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
