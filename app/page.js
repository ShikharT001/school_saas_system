import Link from 'next/link';
import { BrandLockup } from '@/components/BrandLockup';
import { Button } from '@/components/ui/Button';
import { MetricCard } from '@/components/ui/MetricCard';

export default function LandingPage() {
    return (
        <div className="min-h-screen px-4 py-4 md:px-6 lg:px-8">
            <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-7xl flex-col overflow-hidden rounded-[36px] border border-white/60 bg-white/40 shadow-[0_30px_120px_rgba(15,23,42,0.12)] backdrop-blur-xl">
                <header className="flex items-center justify-between border-b border-white/50 px-5 py-5 md:px-8">
                    <BrandLockup />
                    <Link href="/login">
                        <Button variant="secondary">Login</Button>
                    </Link>
                </header>

                <main className="flex-1 px-5 py-10 md:px-8 md:py-14">
                    <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
                        <div className="space-y-7">
                            <p className="page-eyebrow text-slate-600">Empowering Education, Simplified</p>
                            <h1 className="font-[var(--font-display)] text-5xl leading-none text-slate-950 md:text-7xl">
                                One Edupulse workspace for every role in your school.
                            </h1>
                            <p className="max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
                                Edupulse unifies superadmins, principals, teachers, admins, and parents in a single refined system built for clarity, trust, and daily control.
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <Link href="/login">
                                    <Button size="lg">Open Dashboard</Button>
                                </Link>
                                <a href="#highlights">
                                    <Button variant="secondary" size="lg">Explore Experience</Button>
                                </a>
                            </div>
                        </div>

                        <div className="rounded-[32px] border border-slate-900/8 bg-slate-950 p-6 text-white shadow-[0_30px_90px_rgba(15,23,42,0.25)]">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.28em] text-amber-200/80">Live overview</p>
                                    <h2 className="mt-2 font-[var(--font-display)] text-3xl">Operational pulse</h2>
                                </div>
                                <span className="status-pill bg-emerald-400/15 text-emerald-200">All systems active</span>
                            </div>
                            <div className="mt-8 space-y-5">
                                {[
                                    ['Attendance captured', '96.4%', 'Across all active classrooms'],
                                    ['Fee collection rate', '82%', 'Current academic cycle'],
                                    ['Onboarding velocity', '14 schools', 'Edupulse rollout workflow'],
                                ].map(([label, value, note]) => (
                                    <div key={label} className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                                        <div className="flex items-center justify-between gap-4">
                                            <p className="text-sm text-slate-300">{label}</p>
                                            <p className="text-2xl font-semibold text-white">{value}</p>
                                        </div>
                                        <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-400">{note}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section id="highlights" className="mt-14 hero-grid">
                        <MetricCard label="Superadmin" value="Multi-school visibility" detail="Edupulse control for onboarding, subscriptions, and governance." tone="gold" />
                        <MetricCard label="Principal" value="Academic intelligence" detail="Attendance, fees, teachers, and student operations in one view." tone="blue" />
                        <MetricCard label="Teacher" value="Focused classroom tools" detail="Fast attendance workflows and student context without clutter." tone="emerald" />
                        <MetricCard label="Parent" value="Clear trust layer" detail="Read-only updates with polished, understandable reporting." tone="rose" />
                    </section>
                </main>

                <footer className="border-t border-white/50 px-5 py-5 text-sm text-slate-500 md:px-8">
                    © 2026 Edupulse. Empowering Education, Simplified.
                </footer>
            </div>
        </div>
    );
}
