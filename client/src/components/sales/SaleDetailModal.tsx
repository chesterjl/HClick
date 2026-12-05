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
import { PrinterIcon } from '@phosphor-icons/react';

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

          {!returning && (
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => window.print()}><PrinterIcon className="h-4 w-4 shrink-0" /> Print receipt</Button>
              {canReturn && <Button variant="secondary" onClick={() => setReturning(true)}>Return items</Button>}
            </div>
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
          <div id="receipt" className="hidden text-[13px] text-black print:block">
            <h1 className="text-5xl font-bold tracking-tight text-[#2d5a8a]">RECEIPT</h1>
            <p className="mt-3 font-semibold">HClick</p>

            <div className="mt-8 flex justify-between gap-8">
              <div>
                <p className="font-bold uppercase text-[#2d5a8a]">Bill to</p>
                <p>{s.customerName || 'Walk-in'}</p>
              </div>
              <dl className="grid grid-cols-[auto_auto] gap-x-8 gap-y-1">
                <dt className="font-bold uppercase text-[#2d5a8a]">Receipt #</dt><dd className="text-right">{s.invoiceNo}</dd>
                <dt className="font-bold uppercase text-[#2d5a8a]">Date</dt><dd className="text-right">{formatDateTime(s.createdAt)}</dd>
                <dt className="font-bold uppercase text-[#2d5a8a]">Payment</dt><dd className="text-right capitalize">{s.paymentMethod}</dd>
                <dt className="font-bold uppercase text-[#2d5a8a]">Sold by</dt><dd className="text-right">{s.soldBy?.name ?? '-'}</dd>
              </dl>
            </div>

            <table className="mt-8 w-full border-collapse">
              <thead>
                <tr className="border-y border-[#2d5a8a] font-bold uppercase text-[#2d5a8a]">
                  <th className="w-12 py-2 text-left">Qty</th>
                  <th className="py-2 text-left">Description</th>
                  <th className="py-2 text-right">Unit price</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {s.items.map((i) => (
                  <tr key={i.productId}>
                    <td className="py-2">{i.quantity}</td>
                    <td className="py-2">{i.name}</td>
                    <td className="py-2 text-right">{formatCurrency(i.unitPrice)}</td>
                    <td className="py-2 text-right">{formatCurrency(i.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 flex justify-end gap-10 border-t border-[#2d5a8a] pt-3 text-lg font-bold text-[#2d5a8a]">
              <span>TOTAL</span><span>{formatCurrency(s.totalAmount)}</span>
            </div>

            <p className="mt-16 font-bold uppercase text-[#2d5a8a]">Terms &amp; conditions</p>
            <p>Thank you for your purchase. Please keep this receipt for returns.</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
