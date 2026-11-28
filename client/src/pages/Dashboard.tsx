// client/src/pages/Dashboard.tsx

import { CoinsIcon, CubeIcon, TrendUpIcon, WarningIcon, type Icon } from '@phosphor-icons/react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import Card from '../components/ui/Card';
import PageHeader from '../components/ui/PageHeader';
import Spinner from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../service/dashboardService';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';
import { useFetch } from '../utils/useFetch';
import { axisTick, ChartCard, COLOR, compact, money, PIE_COLORS, shortDate, Stat, tooltipStyle, truncate } from '../components/charts/ChartKit';

const PAYMENT_LABEL = { cash: 'Cash', card: 'Card', gcash: 'GCash', bank: 'Bank' } as const;

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch(dashboardService.get);

  const hasSales = data?.trend.some((d) => d.sales > 0) ?? false;
  const payments = data?.payments.map((p) => ({ ...p, method: PAYMENT_LABEL[p.method] ?? p.method })) ?? [];

  return (
    <>
      <PageHeader title={`Hello, ${user?.name.split(' ')[0]}`} description="Here is how your inventory looks today." />
      {loading && <Spinner className="mx-auto mt-12 size-7" />}
      {error && <p className="rounded-lg bg-danger-soft p-4 text-sm text-danger">{error}</p>}

      {data && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Today's revenue" value={formatCurrency(data.summary.todayRevenue)} hint={`${data.summary.todaySales} sales`} icon={CoinsIcon} tone="bg-primary-soft text-primary" />
            <Stat label="This month" value={formatCurrency(data.summary.monthRevenue)} hint={`${data.summary.monthSales} sales`} icon={TrendUpIcon} tone="bg-success-soft text-success" />
            <Stat label="Products" value={data.summary.products} icon={CubeIcon} tone="bg-info-soft text-info" />
            <Stat label="Low stock items" value={data.summary.lowStock} icon={WarningIcon} tone="bg-danger-soft text-danger" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard title="Revenue" subtitle="Last 30 days" className="lg:col-span-2" empty={hasSales ? undefined : 'No sales in the last 30 days.'}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLOR.primary} stopOpacity={0.25} />
                      <stop offset="100%" stopColor={COLOR.primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={COLOR.line} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={axisTick} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tickFormatter={compact} tick={axisTick} tickLine={false} axisLine={false} width={48} />
                  <Tooltip contentStyle={tooltipStyle} formatter={money} labelFormatter={(l) => shortDate(String(l))} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke={COLOR.primary} strokeWidth={2} fill="url(#revenueFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Payment methods" subtitle="Revenue, last 30 days" empty={payments.length ? undefined : 'No sales yet.'}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={payments} dataKey="revenue" nameKey="method" innerRadius={55} outerRadius={85} paddingAngle={2}>
                    {payments.map((p, i) => <Cell key={p.method} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={money} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Top selling products" subtitle="Units sold, last 30 days" empty={data.topProducts.length ? undefined : 'No sales yet.'}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topProducts} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={COLOR.line} strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={90} tickFormatter={(v: string) => truncate(v)} tick={axisTick} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--color-canvas)' }} />
                  <Bar dataKey="quantity" name="Units sold" fill={COLOR.info} radius={[0, 6, 6, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <Card>
              <h2 className="font-semibold">Needs restocking</h2>
              <p className="text-xs text-ink-muted">Stock at or below the reorder level</p>
              {data.lowStockItems.length === 0 ? (
                <p className="py-16 text-center text-sm text-ink-muted">All products are well stocked.</p>
              ) : (
                <ul className="mt-4 divide-y divide-line">
                  {data.lowStockItems.map((p) => (
                    <li key={p._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="text-xs text-ink-muted">{p.sku}</p>
                      </div>
                      <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', p.stock === 0 ? 'bg-danger-soft text-danger' : 'bg-warning/15 text-warning')}>
                        {p.stock === 0 ? 'Out of stock' : `${p.stock} left`} · min {p.reorderLevel}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {data.summary.lowStock > data.lowStockItems.length && (
                <p className="mt-2 text-xs text-ink-muted">Showing {data.lowStockItems.length} of {data.summary.lowStock}. See Products → "Low stock only".</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}