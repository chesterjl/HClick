// client/src/components/purchases/PurchaseRecords.tsx

import { useState } from 'react';
import PurchaseDetailModal from './PurchaseDetailModal';
import PurchaseFormModal from './PurchaseFormModal';
import Button from '../ui/Button';
import Card from '../ui/Card';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import Table from '../ui/Table';
import { productService } from '../../service/productService';
import { purchaseService } from '../../service/purchaseService';
import { supplierService } from '../../service/supplierService';
import type { Purchase } from '../../service/types';
import { formatCurrency, formatDate } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';
import { EyeIcon, PlusIcon } from '@phosphor-icons/react';
import { listAllProducts } from '../../service/productService';

const LIMIT = 10;

// Owner-only (route guard in App.tsx + backend)
export default function PurchaseRecords() {
  const [supplierId, setSupplierId] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);

  const { data, loading, error, reload } = useFetch(
    () => purchaseService.list({ page, limit: LIMIT, supplierId: supplierId || undefined }),
    [page, supplierId]
  );

  // Dropdown data. The backend caps page size at 100 products.
  const refs = useFetch(async () => {
    const [suppliers, products] = await Promise.all([supplierService.list(), listAllProducts()]);
    return { suppliers: suppliers.data, products };
  });
  const suppliers = refs.data?.suppliers ?? [];

  return (
    <>
      <PageHeader
        title="Purchases"
        description="Stock bought from your suppliers. Recording a purchase adds to product stock."
        action={<Button onClick={() => setFormOpen(true)}><PlusIcon className="h-4 w-4 shrink-0" /> Record purchase</Button>}
      />

      <Card>
        <div className="mb-4">
          <Select aria-label="Filter by supplier" className="w-full sm:w-64" value={supplierId}
            onChange={(e) => { setSupplierId(e.target.value); setPage(1); }}>
            <option value="">All suppliers</option>
            {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
        </div>

        <Table<Purchase>
          loading={loading} error={error} data={data?.data ?? []} rowKey={(p) => p._id}
          emptyMessage={supplierId ? 'No purchases for this supplier.' : 'No purchases recorded yet.'}
          columns={[
            { header: 'Reference', cell: (p) => <span className="font-medium">{p.referenceNo}</span> },
            { header: 'Supplier', cell: (p) => p.supplierId?.name ?? '-' },
            { header: 'Date', cell: (p) => formatDate(p.purchaseDate) },
            { header: 'Recorded by', cell: (p) => p.createdBy?.name ?? '-' },
            { header: 'Total', cell: (p) => formatCurrency(p.totalAmount), className: 'text-right' },
            {
              header: 'Actions',
              className: 'text-right',
              cell: (p) => (
                <Button variant="ghost" className="size-9 px-0" aria-label={`View ${p.referenceNo}`} onClick={() => setViewId(p._id)}>
                  <EyeIcon className="h-4 w-4 shrink-0" />
                </Button>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>

      <PurchaseFormModal
        open={formOpen} onClose={() => setFormOpen(false)} onSaved={reload}
        suppliers={suppliers.filter((s) => s.isActive)} products={refs.data?.products ?? []}
      />
      {viewId && <PurchaseDetailModal id={viewId} onClose={() => setViewId(null)} />}
    </>
  );
}
