import Image from 'next/image';
import Link from 'next/link';

export function BrandLockup({
    href = '/',
    theme = 'light',
    size = 'md',
    showSlogan = true,
    className = '',
}) {
    const isDark = theme === 'dark';
    const logoSizes = {
        sm: 40,
        md: 52,
        lg: 64,
    };

    const textTone = isDark ? 'text-white' : 'text-slate-950';
    const mutedTone = isDark ? 'text-slate-300' : 'text-slate-600';
    const badgeTone = isDark ? 'text-amber-200/80' : 'text-slate-500';
    const nameSize = size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-2xl' : 'text-3xl';

    return (
        <Link href={href} className={`inline-flex items-center gap-3 ${className}`.trim()}>
            <div className="relative overflow-hidden rounded-2xl border border-white/40 bg-white/80 p-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.12)]">
                <Image
                    src="/logo.png"
                    alt="Edupulse logo"
                    width={logoSizes[size]}
                    height={logoSizes[size]}
                    className="h-auto w-auto rounded-[14px]"
                    priority
                />
            </div>
            <div>
                <p className={`text-[11px] font-semibold uppercase tracking-[0.32em] ${badgeTone}`}>
                    Edupulse
                </p>
                <p className={`font-[var(--font-display)] leading-none ${nameSize} ${textTone}`}>
                    Edupulse
                </p>
                {showSlogan ? (
                    <p className={`mt-1 text-sm ${mutedTone}`}>Empowering Education, Simplified</p>
                ) : null}
            </div>
        </Link>
    );
}
