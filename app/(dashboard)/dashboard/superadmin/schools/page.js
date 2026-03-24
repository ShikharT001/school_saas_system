'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';

const PLAN_OPTIONS = ['TRIAL', 'BASIC', 'PREMIUM', 'ENTERPRISE'];
const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'];

const INITIAL_CREATE_FORM = {
    name: '',
    schoolId: '',
    email: '',
    phone: '',
    address: '',
    subscriptionPlan: 'TRIAL',
    principalName: '',
    principalPhone: '',
    principalEmail: '',
    principalPassword: '',
};

const INITIAL_EDIT_FORM = {
    id: '',
    schoolId: '',
    name: '',
    email: '',
    phone: '',
    address: '',
    subscriptionPlan: 'TRIAL',
    status: 'ACTIVE',
    maxStudents: '1000',
};

function buildEditForm(school) {
    return {
        id: school._id,
        schoolId: school.schoolId,
        name: school.name || '',
        email: school.email || '',
        phone: school.phone || '',
        address: school.address || '',
        subscriptionPlan: school.subscriptionPlan || 'TRIAL',
        status: school.status || 'ACTIVE',
        maxStudents: String(school.maxStudents || 1000),
    };
}

export default function SuperadminSchoolsPage() {
    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [deletingId, setDeletingId] = useState('');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [formData, setFormData] = useState(INITIAL_CREATE_FORM);
    const [editFormData, setEditFormData] = useState(INITIAL_EDIT_FORM);

    const fetchSchools = async () => {
        try {
            const res = await fetch('/api/schools');
            const data = await res.json();

            if (data.success) {
                setSchools(data.data);
                setError('');
            } else {
                setError(data.error || 'Failed to fetch schools');
            }
        } catch (fetchError) {
            setError(fetchError.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSchools();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        setSuccessMessage('');

        try {
            const payload = {
                name: formData.name,
                schoolId: formData.schoolId || undefined,
                email: formData.email || undefined,
                phone: formData.phone || undefined,
                address: formData.address || undefined,
                subscriptionPlan: formData.subscriptionPlan,
                principal: {
                    name: formData.principalName,
                    phone: formData.principalPhone,
                    email: formData.principalEmail || undefined,
                    password: formData.principalPassword,
                },
            };

            const res = await fetch('/api/schools', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Failed to create school');
            }

            setFormData(INITIAL_CREATE_FORM);
            setSuccessMessage('School created successfully.');
            await fetchSchools();
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEditStart = (school) => {
        setEditFormData(buildEditForm(school));
        setError('');
        setSuccessMessage('');
    };

    const handleEditCancel = () => {
        setEditFormData(INITIAL_EDIT_FORM);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setUpdating(true);
        setError('');
        setSuccessMessage('');

        try {
            const payload = {
                id: editFormData.id,
                name: editFormData.name,
                email: editFormData.email || undefined,
                phone: editFormData.phone || undefined,
                address: editFormData.address || undefined,
                subscriptionPlan: editFormData.subscriptionPlan,
                status: editFormData.status,
                maxStudents: Number(editFormData.maxStudents),
            };

            const res = await fetch('/api/schools', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Failed to update school');
            }

            setSuccessMessage(`Updated ${editFormData.schoolId} successfully.`);
            setEditFormData(INITIAL_EDIT_FORM);
            await fetchSchools();
        } catch (updateError) {
            setError(updateError.message);
        } finally {
            setUpdating(false);
        }
    };

    const handleDeleteSchool = async (school) => {
        const isConfirmed = window.confirm(
            `Delete ${school.name} (${school.schoolId})?\n\nThis will permanently remove the school and all linked users, students, subjects, fees, attendance, exams, and marks.`
        );

        if (!isConfirmed) return;

        setDeletingId(school._id);
        setError('');
        setSuccessMessage('');

        try {
            const res = await fetch('/api/schools', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: school._id }),
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Failed to delete school');
            }

            if (editFormData.id === school._id) {
                setEditFormData(INITIAL_EDIT_FORM);
            }

            setSuccessMessage(`Deleted ${school.schoolId} and its linked records.`);
            await fetchSchools();
        } catch (deleteError) {
            setError(deleteError.message);
        } finally {
            setDeletingId('');
        }
    };

    return (
        <div className="page-shell">
            <PageHeader
                eyebrow="Multi-school setup"
                title="School Management"
                description="Onboard schools, update school details, and remove inactive tenants when you need to reduce stored data."
            />

            {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {successMessage && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-700">
                    {successMessage}
                </div>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="font-[var(--font-display)] text-3xl">Onboard New School + Principal</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Input
                                required
                                placeholder="School Name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                            <Input
                                placeholder="School ID (optional)"
                                value={formData.schoolId}
                                onChange={(e) => setFormData({ ...formData, schoolId: e.target.value })}
                            />
                            <Input
                                placeholder="School Email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                            <Input
                                placeholder="School Phone"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            />
                            <Input
                                className="md:col-span-2"
                                placeholder="School Address"
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            />
                            <select
                                className="input"
                                value={formData.subscriptionPlan}
                                onChange={(e) => setFormData({ ...formData, subscriptionPlan: e.target.value })}
                            >
                                {PLAN_OPTIONS.map((plan) => (
                                    <option key={plan} value={plan}>
                                        {plan}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Input
                                required
                                placeholder="Principal Name"
                                value={formData.principalName}
                                onChange={(e) => setFormData({ ...formData, principalName: e.target.value })}
                            />
                            <Input
                                required
                                placeholder="Principal Phone"
                                value={formData.principalPhone}
                                onChange={(e) => setFormData({ ...formData, principalPhone: e.target.value })}
                            />
                            <Input
                                placeholder="Principal Email"
                                value={formData.principalEmail}
                                onChange={(e) => setFormData({ ...formData, principalEmail: e.target.value })}
                            />
                            <Input
                                required
                                type="password"
                                placeholder="Principal Password"
                                value={formData.principalPassword}
                                onChange={(e) => setFormData({ ...formData, principalPassword: e.target.value })}
                            />
                        </div>

                        <Button type="submit" disabled={saving}>
                            {saving ? 'Creating...' : 'Create School'}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {editFormData.id && (
                <Card>
                    <CardHeader>
                        <CardTitle className="font-[var(--font-display)] text-3xl">
                            Edit School Details
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <Input value={editFormData.schoolId} disabled />
                                <Input
                                    required
                                    placeholder="School Name"
                                    value={editFormData.name}
                                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                                />
                                <Input
                                    placeholder="School Email"
                                    value={editFormData.email}
                                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                                />
                                <Input
                                    placeholder="School Phone"
                                    value={editFormData.phone}
                                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                                />
                                <Input
                                    className="md:col-span-2"
                                    placeholder="School Address"
                                    value={editFormData.address}
                                    onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                                />
                                <select
                                    className="input"
                                    value={editFormData.subscriptionPlan}
                                    onChange={(e) => setEditFormData({ ...editFormData, subscriptionPlan: e.target.value })}
                                >
                                    {PLAN_OPTIONS.map((plan) => (
                                        <option key={plan} value={plan}>
                                            {plan}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    className="input"
                                    value={editFormData.status}
                                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                                >
                                    {STATUS_OPTIONS.map((status) => (
                                        <option key={status} value={status}>
                                            {status}
                                        </option>
                                    ))}
                                </select>
                                <Input
                                    type="number"
                                    min="1"
                                    placeholder="Max Students"
                                    value={editFormData.maxStudents}
                                    onChange={(e) => setEditFormData({ ...editFormData, maxStudents: e.target.value })}
                                />
                            </div>

                            <div className="flex flex-wrap gap-3">
                                <Button type="submit" disabled={updating}>
                                    {updating ? 'Saving...' : 'Save Changes'}
                                </Button>
                                <Button type="button" variant="secondary" onClick={handleEditCancel} disabled={updating}>
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <Card className="overflow-hidden">
                <CardHeader>
                    <CardTitle className="font-[var(--font-display)] text-3xl">Schools</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <p className="text-sm text-slate-500">Loading schools...</p>
                    ) : schools.length === 0 ? (
                        <p className="text-sm text-slate-500">No schools created yet.</p>
                    ) : (
                        <div className="table-shell">
                            <div className="table-scroll">
                                <table className="w-full text-sm">
                                    <thead className="table-head">
                                        <tr className="text-left">
                                            <th className="px-3 py-2">School</th>
                                            <th className="px-3 py-2">ID</th>
                                            <th className="px-3 py-2">Principal</th>
                                            <th className="px-3 py-2">Teachers</th>
                                            <th className="px-3 py-2">Students</th>
                                            <th className="px-3 py-2">Plan</th>
                                            <th className="px-3 py-2">Status</th>
                                            <th className="px-3 py-2">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {schools.map((school) => (
                                            <tr key={school._id} className="table-row">
                                                <td className="px-3 py-2">
                                                    <div className="font-medium">{school.name}</div>
                                                    <div className="text-xs text-slate-500">{school.email || '-'}</div>
                                                </td>
                                                <td className="px-3 py-2">{school.schoolId}</td>
                                                <td className="px-3 py-2">
                                                    {school.principal ? (
                                                        <div>
                                                            <div>{school.principal.name}</div>
                                                            <div className="text-xs text-slate-500">{school.principal.phone}</div>
                                                        </div>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">{school.teacherCount}</td>
                                                <td className="px-3 py-2">{school.studentCount}</td>
                                                <td className="px-3 py-2">{school.subscriptionPlan}</td>
                                                <td className="px-3 py-2">{school.status}</td>
                                                <td className="px-3 py-2">
                                                    <div className="flex flex-wrap gap-2">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="secondary"
                                                            onClick={() => handleEditStart(school)}
                                                            disabled={deletingId === school._id}
                                                        >
                                                            Edit
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="destructive"
                                                            onClick={() => handleDeleteSchool(school)}
                                                            disabled={deletingId === school._id}
                                                        >
                                                            {deletingId === school._id ? 'Deleting...' : 'Delete'}
                                                        </Button>
                                                    </div>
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
