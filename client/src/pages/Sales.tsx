// client/src/pages/Sales.tsx

import { useState } from 'react';
import SaleDetailModal from '../components/sales/SaleDetailModal';
import SaleFormModal from '../components/sales/SaleFormModal';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Table from '../components/ui/Table';
import { saleService } from '../service/saleService';
import type { Sale } from '../service/types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { useFetch } from '../utils/useFetch';
import { EyeIcon, MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react';
import { listAllProducts } from '../service/productService';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { useDebounce } from '../utils/useDebounce';

const LIMIT = 10;

// Available to both owner and staff
export default function Sales() {
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [method, setMethod] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const filtered = Boolean(search || method || from || to);

  const { data, loading, error, reload } = useFetch(
    () => saleService.list({
      page, limit: LIMIT,
      search: debouncedSearch.trim() || undefined,
      paymentMethod: method || undefined,
      from: from || undefined, to: to || undefined,
    }),
    [page, debouncedSearch, method, from, to]
  );
    
  const products = useFetch(async () => (await listAllProducts()).filter((p) => p.isActive));

  return (
    <>
      <PageHeader
        title="Sales"
        description="Invoices from customer sales. Recording a sale reduces product stock."
        action={<Button onClick={() => setFormOpen(true)}><PlusIcon className="h-4 w-4 shrink-0" /> Record sale</Button>}
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="relative min-w-52 flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input type="search" placeholder="Search invoice or customer" aria-label="Search sales" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-info focus:outline-none" />
          </div>
          <Select aria-label="Filter by payment method" className="w-full sm:w-40" value={method}
            onChange={(e) => { setMethod(e.target.value); setPage(1); }}>
            <option value="">All payments</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="gcash">GCash</option>
            <option value="bank">Bank</option>
          </Select>
          <Input label="From" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          <Input label="To" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          {filtered && (
            <Button variant="ghost" onClick={() => { setSearch(''); setMethod(''); setFrom(''); setTo(''); setPage(1); }}>Clear</Button>
          )}
        </div>
        <Table<Sale>
          loading={loading} error={error} data={data?.data ?? []} rowKey={(s) => s._id}
          emptyMessage={filtered ? 'No sales match your filters.' : 'No sales recorded yet.'}
          columns={[
            { header: 'Invoice', cell: (s) => <span className="font-medium">{s.invoiceNo}</span> },
            { header: 'Customer', cell: (s) => s.customerName || 'Walk-in' },
            { header: 'Payment', cell: (s) => <span className="capitalize">{s.paymentMethod}</span> },
            { header: 'Sold by', cell: (s) => s.soldBy?.name ?? '-' },
            { header: 'Date', cell: (s) => formatDateTime(s.createdAt) },
            { header: 'Total', cell: (s) => formatCurrency(s.totalAmount), className: 'text-right' },
            {
              header: 'Actions',
              className: 'text-right',
              cell: (s) => (
                <Button variant="ghost" className="size-9 px-0" aria-label={`View ${s.invoiceNo}`} onClick={() => setViewId(s._id)}>
                  <EyeIcon className="h-4 w-4 shrink-0" />
                </Button>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>

      <SaleFormModal
        open={formOpen} onClose={() => setFormOpen(false)} products={products.data ?? []}
        onSaved={() => { setPage(1); reload(); products.reload(); }}
      />
      {viewId && <SaleDetailModal id={viewId} onClose={() => setViewId(null)} />}
    </>
  );
}
