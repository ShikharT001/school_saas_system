import Link from 'next/link';
import { BrandLockup } from '@/components/BrandLockup';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen px-4 py-4 md:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-7xl overflow-hidden rounded-[36px] border border-white/60 bg-white/45 shadow-[0_30px_120px_rgba(15,23,42,0.12)] backdrop-blur-xl">
        <div className="grid flex-1 gap-0 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="relative flex flex-col justify-between overflow-hidden bg-slate-950 px-6 py-8 text-white md:px-10 md:py-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(212,162,74,0.28),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.18),transparent_30%)]" />
            <div className="relative z-10">
              <BrandLockup theme="dark" size="sm" />
              <div className="mt-8 inline-flex rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-slate-200">
                Error 404
              </div>
              <h1 className="mt-6 max-w-xl font-[var(--font-display)] text-5xl leading-none md:text-7xl">
                This page stepped out of the campus map.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-300">
                The link may be outdated, the page may have moved, or the route
                was never published in this workspace.
              </p>
            </div>

            <div className="relative z-10 mt-10 grid gap-4 md:grid-cols-3">
              {[
                ['Fast recovery', 'Jump back to the landing page or sign in again.'],
                ['Clear routing', 'Use the dashboard entry point instead of manual URLs.'],
                ['Consistent UI', 'The fallback experience matches the premium product shell.'],
              ].map(([title, copy]) => (
                <div
                  key={title}
                  className="rounded-[24px] border border-white/10 bg-white/6 p-4"
                >
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{copy}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="flex items-center justify-center px-6 py-10 md:px-10">
            <div className="card w-full max-w-xl p-8 md:p-10">
              <p className="page-eyebrow text-slate-500">Page not found</p>
              <h2 className="mt-3 font-[var(--font-display)] text-4xl text-slate-950 md:text-5xl">
                The destination is unavailable.
              </h2>
              <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
                Return to a known entry point and continue from there. If this
                route should exist, add it to the App Router or update the link
                that sent you here.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/">
                  <Button size="lg">Go Home</Button>
                </Link>
                <Link href="/login">
                  <Button variant="secondary" size="lg">
                    Open Login
                  </Button>
                </Link>
              </div>

              <div className="mt-8 rounded-[28px] border border-slate-200/70 bg-slate-50/70 p-5">
                <p className="font-medium text-slate-900">Suggested next step</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Start from the Edupulse landing page, then navigate through the role-based
                  flow so middleware and dashboard redirects resolve correctly.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
