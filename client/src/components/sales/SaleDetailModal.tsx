// client/src/components/sales/SaleDetailModal.tsx

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Spinner from '../ui/Spinner';
import Table from '../ui/Table';
import Textarea from '../ui/Textarea';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { saleService } from '../../service/saleService';
import type { SaleItem } from '../../service/types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

// Rendered only while a sale is selected, so it fetches once per open
export default function SaleDetailModal({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => saleService.get(id), [id]);
  const s = data?.data;

  const [returning, setReturning] = useState(false);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);

  const returnedOf = (productId: string) => s?.returnedQty?.[productId] ?? 0;
  const leftOf = (i: SaleItem) => i.quantity - returnedOf(i.productId);
  const canReturn = Boolean(s?.items.some((i) => leftOf(i) > 0));

  const mutation = useMutation({
    mutationFn: (items: { productId: string; quantity: number }[]) =>
      saleService.createReturn(id, { items, reason: reason.trim() || undefined, restock }),
    onSuccess: (res) => {
      toast.success(res.message);
      setReturning(false); setQty({}); setReason(''); setRestock(true);
      reload();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const submitReturn = () => {
    if (!s) return;
    const items: { productId: string; quantity: number }[] = [];
    for (const i of s.items) {
      const raw = qty[i.productId]?.trim();
      if (!raw) continue;
      const q = Number(raw);
      if (!Number.isInteger(q) || q < 1 || q > leftOf(i)) return toast.error(`"${i.name}": enter a whole number from 1 to ${leftOf(i)}.`);
      items.push({ productId: i.productId, quantity: q });
    }
    if (items.length === 0) return toast.error('Enter a quantity for at least one item.');
    mutation.mutate(items);
  };

  return (
    <Modal open onClose={onClose} title={s ? `Invoice ${s.invoiceNo}` : 'Sale details'} wide>
      {loading && <div className="flex justify-center py-8"><Spinner className="h-7 w-7" /></div>}
      {error && <p className="rounded-lg bg-danger-soft p-4 text-sm text-danger">{error}</p>}
      {s && (
        <div className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-ink-muted">Customer</dt><dd className="font-medium">{s.customerName || 'Walk-in'}</dd></div>
            <div><dt className="text-ink-muted">Date</dt><dd className="font-medium">{formatDateTime(s.createdAt)}</dd></div>
            <div><dt className="text-ink-muted">Payment</dt><dd className="font-medium capitalize">{s.paymentMethod}</dd></div>
            <div><dt className="text-ink-muted">Sold by</dt><dd className="font-medium">{s.soldBy?.name ?? '-'}</dd></div>
          </dl>
          <Table<SaleItem>
            data={s.items}
            rowKey={(i) => i.productId}
            columns={[
              { header: 'Product', cell: (i) => <span className="font-medium">{i.name}</span> },
              { header: 'Qty', cell: (i) => i.quantity },
              { header: 'Returned', cell: (i) => returnedOf(i.productId) || '-' },
              { header: 'Unit price', cell: (i) => formatCurrency(i.unitPrice), className: 'text-right' },
              { header: 'Subtotal', cell: (i) => formatCurrency(i.subtotal), className: 'text-right' },
            ]}
          />
          <p className="text-right text-lg font-semibold">Total: {formatCurrency(s.totalAmount)}</p>

          {canReturn && !returning && (
            <div className="flex justify-end"><Button variant="secondary" onClick={() => setReturning(true)}>Return items</Button></div>
          )}

          {returning && (
            <div className="space-y-3 rounded-lg border border-line p-4">
              <p className="text-sm font-medium">Return items</p>
              {s.items.filter((i) => leftOf(i) > 0).map((i) => (
                <div key={i.productId} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{i.name} <span className="text-ink-muted">(max {leftOf(i)})</span></span>
                  <input aria-label={`Return quantity for ${i.name}`} type="number" min="1" max={leftOf(i)} step="1" placeholder="0"
                    value={qty[i.productId] ?? ''} onChange={(e) => setQty({ ...qty, [i.productId]: e.target.value })}
                    className="h-10 w-24 rounded-lg border border-line bg-surface px-3 text-sm focus:border-info focus:outline-none" />
                </div>
              ))}
              <Textarea label="Reason (optional)" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="size-4 accent-primary" />
                Add returned units back to stock (uncheck for damaged items)
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setReturning(false)}>Cancel</Button>
                <Button loading={mutation.isPending} onClick={submitReturn}>Record return</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
