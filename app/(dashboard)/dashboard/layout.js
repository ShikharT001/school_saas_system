import Sidebar from '@/components/Sidebar';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({ children }) {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
        redirect('/login');
    }

    const user = await verifyJWT(token);
    if (!user) {
        redirect('/login');
    }

    const role = user.role.toLowerCase();

    return (
        <div className="min-h-screen lg:flex">
            <Sidebar role={role} />
            <main className="flex-1 px-3 pb-6 pt-2 md:px-5 md:pb-8 lg:px-8 lg:py-8">
                <div className="mx-auto max-w-7xl">
                    {children}
                </div>
            </main>
        </div>
    );
}
