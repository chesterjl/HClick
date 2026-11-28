// client/src/pages/Sales.tsx

import { useState } from 'react';
import SaleDetailModal from '../components/sales/SaleDetailModal';
import SaleFormModal from '../components/sales/SaleFormModal';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Table from '../components/ui/Table';
import { productService } from '../service/productService';
import { saleService } from '../service/saleService';
import type { Sale } from '../service/types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { useFetch } from '../utils/useFetch';
import { EyeIcon, PlusIcon } from '@phosphor-icons/react';
import { listAllProducts } from '../service/productService';

const LIMIT = 10;

// Available to both owner and staff
export default function Sales() {
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);

  const { data, loading, error, reload } = useFetch(() => saleService.list({ page, limit: LIMIT }), [page]);

  const products = useFetch(async () => (await listAllProducts()).filter((p) => p.isActive));

  return (
    <>
      <PageHeader
        title="Sales"
        description="Invoices from customer sales. Recording a sale reduces product stock."
        action={<Button onClick={() => setFormOpen(true)}><PlusIcon className="h-4 w-4 shrink-0" /> Record sale</Button>}
      />

      <Card>
        <Table<Sale>
          loading={loading} error={error} data={data?.data ?? []} rowKey={(s) => s._id}
          emptyMessage="No sales recorded yet."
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
