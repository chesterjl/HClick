// client/src/pages/reports/StaffReport.tsx

import { useState } from 'react';
import { CoinsIcon, ReceiptIcon, UsersIcon, TrendUpIcon } from '@phosphor-icons/react';
import { Stat } from '../../components/charts/ChartKit';
import RangeFilter, { thisMonth } from '../../components/reports/RangeFilter';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Table from '../../components/ui/Table';
import { reportService } from '../../service/reportService';
import type { StaffRow } from '../../service/types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

export default function StaffReport() {
  const [range, setRange] = useState(thisMonth());
  const { data, loading, error } = useFetch(() => reportService.staff(range), [range.from, range.to]);
  const s = data?.summary;

  return (
    <>
      <PageHeader title="Staff Report" description="Sales recorded by each team member in the selected period." />
      <RangeFilter range={range} onChange={setRange} />

      {s && (
        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Accounts" value={s.staffCount} hint={`${s.activeStaff} active`} icon={UsersIcon} tone="bg-info-soft text-info" />
          <Stat label="Sales recorded" value={s.totalSales} icon={ReceiptIcon} tone="bg-warning/15 text-warning" />
          <Stat label="Net revenue" value={formatCurrency(s.totalRevenue)} icon={CoinsIcon} tone="bg-primary-soft text-primary" />
          <Stat label="Net profit" value={formatCurrency(s.totalProfit)} hint="Sales made after profit tracking started" icon={TrendUpIcon} tone="bg-success-soft text-success"/>
        </div>
      )}

      <Card>
        <Table<StaffRow>
          loading={loading && !data} error={error} data={data?.rows ?? []} rowKey={(r) => r.userId}
          emptyMessage="No accounts found."
          columns={[
            { header: 'Name', cell: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-ink-muted">{r.email}</p></div> },
            { header: 'Role', cell: (r) => <span className="capitalize">{r.role}</span> },
            { header: 'Status', cell: (r) => <Badge tone={r.isActive ? 'success' : 'danger'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
            { header: 'Sales', cell: (r) => r.sales },
            { header: 'Items sold', cell: (r) => r.itemsSold },
            { header: 'Last sale', cell: (r) => (r.lastSaleAt ? formatDateTime(r.lastSaleAt) : '-') },
            { header: 'Avg sale', cell: (r) => formatCurrency(r.avgSale), className: 'text-right' },
            { header: 'Net revenue', cell: (r) => formatCurrency(r.revenue), className: 'text-right' },
            { header: 'Profit', cell: (r) => formatCurrency(r.profit), className: 'text-right' },
          ]}
        />
      </Card>
    </>
  );
}
