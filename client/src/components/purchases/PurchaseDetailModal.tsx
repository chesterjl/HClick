// client/src/components/purchases/PurchaseDetailModal.tsx

import Modal from '../ui/Modal';
import Spinner from '../ui/Spinner';
import Table from '../ui/Table';
import { purchaseService } from '../../service/purchaseService';
import type { PurchaseItem } from '../../service/types';
import { formatCurrency, formatDate } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

// Rendered only while a purchase is selected, so it fetches once per open
export default function PurchaseDetailModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, loading, error } = useFetch(() => purchaseService.get(id), [id]);
  const p = data?.data;

  return (
    <Modal open onClose={onClose} title={p ? `Purchase ${p.referenceNo}` : 'Purchase details'} wide>
      {loading && <div className="flex justify-center py-8"><Spinner className="h-7 w-7" /></div>}
      {error && <p className="rounded-lg bg-danger-soft p-4 text-sm text-danger">{error}</p>}
      {p && (
        <div className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-ink-muted">Supplier</dt><dd className="font-medium">{p.supplierId?.name ?? '-'}</dd></div>
            <div><dt className="text-ink-muted">Date</dt><dd className="font-medium">{formatDate(p.purchaseDate)}</dd></div>
            <div><dt className="text-ink-muted">Contact</dt><dd className="font-medium">{[p.supplierId?.phone, p.supplierId?.email].filter(Boolean).join(' · ') || '-'}</dd></div>
            <div><dt className="text-ink-muted">Recorded by</dt><dd className="font-medium">{p.createdBy?.name ?? '-'}</dd></div>
          </dl>
          {p.notes && <p className="rounded-lg bg-canvas p-3 text-sm">{p.notes}</p>}
          <Table<PurchaseItem>
            data={p.items}
            rowKey={(i) => i.productId}
            columns={[
              { header: 'Product', cell: (i) => <span className="font-medium">{i.name}</span> },
              { header: 'Qty', cell: (i) => i.quantity },
              { header: 'Unit cost', cell: (i) => formatCurrency(i.unitCost), className: 'text-right' },
              { header: 'Subtotal', cell: (i) => formatCurrency(i.subtotal), className: 'text-right' },
            ]}
          />
          <p className="text-right text-lg font-semibold">Total: {formatCurrency(p.totalAmount)}</p>
        </div>
      )}
    </Modal>
  );
}
