// client/src/pages/reports/InventoryReport.tsx

import { useState } from 'react';
import { CoinsIcon, MagnifyingGlassIcon, PackageIcon, WarningIcon } from '@phosphor-icons/react';
import { Stat } from '../../components/charts/ChartKit';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import Table from '../../components/ui/Table';
import { brandService } from '../../service/brandService';
import { categoryService } from '../../service/categoryService';
import { reportService } from '../../service/reportService';
import type { InventoryRow, StockStatus } from '../../service/types';
import { formatCurrency } from '../../utils/format';
import { useDebounce } from '../../utils/useDebounce';
import { useFetch } from '../../utils/useFetch';

const LIMIT = 10;
const TONE = { in: 'success', low: 'warning', out: 'danger' } as const;
const LABEL: Record<StockStatus, string> = { in: 'In stock', low: 'Low stock', out: 'Out of stock' };

export default function InventoryReport() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, error } = useFetch(
    () => reportService.inventory({
      page, limit: LIMIT, search: debouncedSearch.trim() || undefined,
      categoryId: categoryId || undefined, brandId: brandId || undefined, status: status || undefined,
    }),
    [page, debouncedSearch, categoryId, brandId, status]
  );
  const refs = useFetch(async () => {
    const [c, b] = await Promise.all([categoryService.list(), brandService.list()]);
    return { categories: c.data, brands: b.data };
  });
  const s = data?.summary;
  const filtered = Boolean(search || categoryId || brandId || status);

  return (
    <>
      <PageHeader title="Inventory Report" description="Current stock levels and stock value (a snapshot of today)." />

      {s && (
        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Stock value (cost)" value={formatCurrency(s.costValue)} hint={`${s.units} units · ${s.products} products`} icon={PackageIcon} tone="bg-info-soft text-info" />
          <Stat label="Stock value (retail)" value={formatCurrency(s.retailValue)} hint={`Potential profit ${formatCurrency(s.retailValue - s.costValue)}`} icon={CoinsIcon} tone="bg-success-soft text-success" />
          <Stat label="Low stock" value={s.lowStock} icon={WarningIcon} tone="bg-warning/15 text-warning" />
          <Stat label="Out of stock" value={s.outOfStock} icon={WarningIcon} tone="bg-danger-soft text-danger" />
        </div>
      )}

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input type="search" placeholder="Search name or SKU" aria-label="Search inventory" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-info focus:outline-none" />
          </div>
          <Select aria-label="Filter by category" className="w-full sm:w-44" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
            <option value="">All categories</option>
            {(refs.data?.categories ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Select aria-label="Filter by brand" className="w-full sm:w-44" value={brandId} onChange={(e) => { setBrandId(e.target.value); setPage(1); }}>
            <option value="">All brands</option>
            {(refs.data?.brands ?? []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </Select>
          <Select aria-label="Filter by stock status" className="w-full sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All stock levels</option>
            {(Object.keys(LABEL) as StockStatus[]).map((k) => <option key={k} value={k}>{LABEL[k]}</option>)}
          </Select>
        </div>

        <Table<InventoryRow>
          loading={loading && !data} error={error} data={data?.rows ?? []} rowKey={(r) => r._id}
          emptyMessage={filtered ? 'No products match your filters.' : 'No products yet.'}
          columns={[
            { header: 'Product', cell: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-ink-muted">{r.sku}</p></div> },
            { header: 'Category', cell: (r) => r.category },
            { header: 'Brand', cell: (r) => r.brand },
            { header: 'Stock', cell: (r) => <span><span className="font-medium">{r.stock}</span> <span className="text-xs text-ink-muted">/ min {r.reorderLevel}</span></span> },
            { header: 'Status', cell: (r) => <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge> },
            { header: 'Cost', cell: (r) => formatCurrency(r.costPrice), className: 'text-right' },
            { header: 'Price', cell: (r) => formatCurrency(r.price), className: 'text-right' },
            { header: 'Stock value', cell: (r) => formatCurrency(r.stockValue), className: 'text-right' },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
    </>
  );
}
