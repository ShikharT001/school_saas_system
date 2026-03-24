import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const toneStyles = {
    default: 'from-white/90 to-white/70',
    gold: 'from-amber-50/90 to-white/70',
    blue: 'from-blue-50/90 to-white/70',
    emerald: 'from-emerald-50/90 to-white/70',
    rose: 'from-rose-50/90 to-white/70',
};

export function MetricCard({ label, value, detail, tone = 'default', className = '' }) {
    return (
        <Card className={`metric-card bg-gradient-to-br ${toneStyles[tone] || toneStyles.default} ${className}`.trim()}>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">
                    {label}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                <div className="text-3xl font-semibold text-slate-950">{value}</div>
                {detail ? <p className="text-sm text-slate-500">{detail}</p> : null}
            </CardContent>
        </Card>
    );
}
