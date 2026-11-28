// client/src/components/reports/RangeFilter.tsx

import Button from '../ui/Button';
import Card from '../ui/Card';
import Input from '../ui/Input';
import type { ReportRange } from '../../service/types';

// Dates are 'YYYY-MM-DD' strings in Manila time (same format the backend expects)
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
const shift = (d: string, days: number) => new Date(Date.parse(`${d}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

const PRESETS: { label: string; range: () => ReportRange }[] = [
  { label: 'This month', range: () => ({ from: `${today().slice(0, 8)}01`, to: today() }) },
  { label: 'Last 30 days', range: () => ({ from: shift(today(), -29), to: today() }) },
  { label: 'This year', range: () => ({ from: `${today().slice(0, 4)}-01-01`, to: today() }) },
];

export const thisMonth = () => PRESETS[0].range();

interface Props {
  range: ReportRange;
  onChange: (range: ReportRange) => void;
  children?: React.ReactNode; // extra filters (search, selects...)
}

export default function RangeFilter({ range: { from, to }, onChange, children }: Props) {
  return (
    <Card className="mb-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="From" type="date" value={from} max={to} onChange={(e) => e.target.value && onChange({ from: e.target.value, to })} />
          <Input label="To" type="date" value={to} min={from} onChange={(e) => e.target.value && onChange({ from, to: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const r = p.range();
            return <Button key={p.label} variant={r.from === from && r.to === to ? 'primary' : 'secondary'} onClick={() => onChange(r)}>{p.label}</Button>;
          })}
        </div>
        {children}
      </div>
    </Card>
  );
}
