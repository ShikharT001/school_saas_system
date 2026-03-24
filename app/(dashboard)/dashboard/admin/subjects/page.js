'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';

export default function SubjectManagement() {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '', code: '', class: '', section: '', teacherId: ''
    });

    useEffect(() => {
        fetchSubjects();
    }, []);

    const fetchSubjects = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/subjects?schoolId=SCH-001');
            const data = await res.json();
            if (data.success) setSubjects(data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/subjects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, schoolId: 'SCH-001' })
            });
            const data = await res.json();
            if (data.success) {
                setFormData({ name: '', code: '', class: '', section: '', teacherId: '' });
                fetchSubjects();
                alert('Subject Created');
            } else {
                alert(data.error);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this subject?')) return;
        try {
            const res = await fetch(`/api/subjects?id=${id}`, { method: 'DELETE' });
            if (res.ok) fetchSubjects();
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Curriculum setup"
                title="Subject Management"
                description="Organize subjects by class, section, and teaching ownership in one premium academic workflow."
            />

            <Card>
                <CardHeader><CardTitle className="font-[var(--font-display)] text-3xl">Add New Subject</CardTitle></CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
                        <div className="xl:col-span-2">
                            <label className="mb-2 block text-sm font-medium">Subject Name</label>
                            <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Mathematics" required />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-medium">Code</label>
                            <Input value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value })} placeholder="MATH101" required />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-medium">Class</label>
                            <Input value={formData.class} onChange={e => setFormData({ ...formData, class: e.target.value })} placeholder="10" required />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-medium">Section</label>
                            <Input value={formData.section} onChange={e => setFormData({ ...formData, section: e.target.value })} placeholder="A" required />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-medium">Teacher ID</label>
                            <Input value={formData.teacherId} onChange={e => setFormData({ ...formData, teacherId: e.target.value })} placeholder="Optional" />
                        </div>
                        <div className="flex items-end">
                            <Button type="submit" className="w-full">Add Subject</Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card className="overflow-hidden">
                <CardHeader><CardTitle className="font-[var(--font-display)] text-3xl">Existing Subjects</CardTitle></CardHeader>
                <CardContent>
                    {loading ? (
                        <p className="text-sm text-slate-500">Loading subjects...</p>
                    ) : (
                        <div className="table-shell">
                            <div className="table-scroll">
                                <table className="w-full text-sm text-left">
                                    <thead className="table-head">
                                        <tr>
                                            <th className="px-4 py-3">Code</th>
                                            <th className="px-4 py-3">Name</th>
                                            <th className="px-4 py-3">Class</th>
                                            <th className="px-4 py-3">Section</th>
                                            <th className="px-4 py-3">Teacher</th>
                                            <th className="px-4 py-3">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {subjects.map((sub) => (
                                            <tr key={sub._id} className="table-row">
                                                <td className="px-4 py-3 font-medium">{sub.code}</td>
                                                <td className="px-4 py-3">{sub.name}</td>
                                                <td className="px-4 py-3">{sub.class}</td>
                                                <td className="px-4 py-3">{sub.section}</td>
                                                <td className="px-4 py-3">{sub.teacherId?.name || sub.teacherId || '-'}</td>
                                                <td className="px-4 py-3">
                                                    <Button variant="destructive" size="sm" onClick={() => handleDelete(sub._id)}>Delete</Button>
                                                </td>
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
