// client/src/pages/reports/ReturnsReport.tsx

import { useState } from 'react';
import { ArrowUUpLeftIcon, CoinsIcon, PackageIcon } from '@phosphor-icons/react';
import { Stat } from '../../components/charts/ChartKit';
import RangeFilter, { thisMonth } from '../../components/reports/RangeFilter';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Pagination from '../../components/ui/Pagination';
import Table from '../../components/ui/Table';
import { reportService } from '../../service/reportService';
import type { ReturnRow } from '../../service/types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

const LIMIT = 10;

export default function ReturnsReport() {
  const [range, setRange] = useState(thisMonth());
  const [page, setPage] = useState(1);
  const { data, loading, error } = useFetch(() => reportService.returns({ ...range, page, limit: LIMIT }), [range.from, range.to, page]);
  const s = data?.summary;

  return (
    <>
      <PageHeader title="Returned Products Report" description="Items customers returned. Record returns from a sale's detail view on the Sales page." />
      <RangeFilter range={range} onChange={(r) => { setRange(r); setPage(1); }} />

      {s && (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <Stat label="Returns" value={s.returns} icon={ArrowUUpLeftIcon} tone="bg-warning/15 text-warning" />
          <Stat label="Units returned" value={s.units} icon={PackageIcon} tone="bg-info-soft text-info" />
          <Stat label="Total refunded" value={formatCurrency(s.totalRefund)} icon={CoinsIcon} tone="bg-danger-soft text-danger" />
        </div>
      )}

      {data && data.topProducts.length > 0 && (
        <Card className="mb-4">
          <h2 className="font-semibold">Most returned products</h2>
          <p className="mb-3 text-xs text-ink-muted">Top 5 by units, in this period</p>
          <Table
            data={data.topProducts} rowKey={(p) => p.productId}
            columns={[
              { header: 'Product', cell: (p) => <span className="font-medium">{p.name}</span> },
              { header: 'Units', cell: (p) => p.quantity },
              { header: 'Refunded', cell: (p) => formatCurrency(p.refund), className: 'text-right' },
            ]}
          />
        </Card>
      )}

      <Card>
        <Table<ReturnRow>
          loading={loading && !data} error={error} data={data?.rows ?? []} rowKey={(r) => r._id}
          emptyMessage="No returns in this period."
          columns={[
            { header: 'Date', cell: (r) => formatDateTime(r.createdAt) },
            { header: 'Invoice', cell: (r) => <span className="font-medium">{r.invoiceNo}</span> },
            { header: 'Products', cell: (r) => r.items.map((i) => `${i.name} × ${i.quantity}`).join(', ') },
            { header: 'Reason', cell: (r) => r.reason || '-' },
            { header: 'Stock', cell: (r) => <Badge tone={r.restocked ? 'success' : 'neutral'}>{r.restocked ? 'Restocked' : 'Not restocked'}</Badge> },
            { header: 'Processed by', cell: (r) => r.processedBy?.name ?? '-' },
            { header: 'Refund', cell: (r) => formatCurrency(r.totalRefund), className: 'text-right' },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
    </>
  );
}
