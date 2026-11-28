// client/src/components/purchases/PreorderDetailModal.tsx

import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import Table from '../ui/Table';
import type { Preorder, PreorderItem, PreorderStatus } from '../../service/types';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format';

const TONE = { pending: 'warning', received: 'success', cancelled: 'danger' } as const;
const LABEL: Record<PreorderStatus, string> = { pending: 'Pending', received: 'Received', cancelled: 'Cancelled' };

// Read-only. Uses the row already loaded by the list, so no extra API call.
export default function PreorderDetailModal({ preorder: p, onClose }: { preorder: Preorder | null; onClose: () => void }) {
  return (
    <Modal open={Boolean(p)} onClose={onClose} title={p ? `Preorder ${p.referenceNo}` : 'Preorder details'} wide>
      {p && (
        <div className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-ink-muted">Supplier</dt><dd className="font-medium">{p.supplierId?.name ?? '-'}</dd></div>
            <div><dt className="text-ink-muted">Status</dt><dd><Badge tone={TONE[p.status]}>{LABEL[p.status]}</Badge></dd></div>
            <div><dt className="text-ink-muted">Created</dt><dd className="font-medium">{formatDateTime(p.createdAt)}</dd></div>
            <div><dt className="text-ink-muted">Created by</dt><dd className="font-medium">{p.createdBy?.name ?? '-'}</dd></div>
            <div><dt className="text-ink-muted">Expected delivery</dt><dd className="font-medium">{p.expectedDate ? formatDate(p.expectedDate) : '-'}</dd></div>
            {p.status === 'received' && <div><dt className="text-ink-muted">Received</dt><dd className="font-medium">{p.receivedAt ? formatDateTime(p.receivedAt) : '-'}</dd></div>}
            {p.status === 'cancelled' && <div><dt className="text-ink-muted">Cancelled</dt><dd className="font-medium">{p.cancelledAt ? formatDateTime(p.cancelledAt) : '-'}</dd></div>}
          </dl>
          {p.notes && <p className="rounded-lg bg-canvas p-3 text-sm">{p.notes}</p>}
          <Table<PreorderItem>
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