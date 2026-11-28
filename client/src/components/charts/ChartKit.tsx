// client/src/components/charts/ChartKit.tsx
import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import Card from '../ui/Card';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/format';

export const COLOR = {
  primary: 'var(--color-primary)',
  info: 'var(--color-info)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  line: 'var(--color-line)',
  muted: 'var(--color-ink-muted)',
};
export const PIE_COLORS = [COLOR.primary, COLOR.info, COLOR.success, COLOR.warning];
export const axisTick = { fontSize: 12, fill: COLOR.muted };
export const tooltipStyle = { borderRadius: 8, border: '1px solid var(--color-line)', fontSize: 12 };

export const money = (v: unknown) => formatCurrency(Number(v));
export const compact = (n: number) => new Intl.NumberFormat('en-PH', { notation: 'compact' }).format(n);
export const truncate = (s: string, n = 18) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// 'YYYY-MM-DD' -> 'Nov 26' (UTC so the day never shifts)
export const shortDate = (d: string) =>
  new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

export function Stat({ label, value, hint, icon: Icon, tone }: { label: string; value: string | number; hint?: string; icon: Icon; tone: string }) {
  return (
    <Card className="flex items-center gap-4">
      <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl', tone)}>
        <Icon className="h-6 w-6" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-2xl font-semibold">{value}</p>
        <p className="text-sm text-ink-muted">{label}</p>
        {hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
    </Card>
  );
}

// Fixed height is required by Recharts' ResponsiveContainer
export function ChartCard({ title, subtitle, empty, className, children }: {
  title: string; subtitle?: string; empty?: string; className?: string; children: ReactNode;
}) {
  return (
    <Card className={className}>
      <h2 className="font-semibold">{title}</h2>
      {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
      <div className="mt-4 h-72">
        {empty ? <p className="grid h-full place-items-center text-sm text-ink-muted">{empty}</p> : children}
      </div>
    </Card>
  );
}