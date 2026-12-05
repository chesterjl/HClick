// client/src/components/sales/SaleFormModal.tsx

import { useEffect, useState, type FormEvent } from 'react';
import { PlusIcon, TrashIcon } from '@phosphor-icons/react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { saleService } from '../../service/saleService';
import type { Product, Sale } from '../../service/types';
import { formatCurrency } from '../../utils/format';
import Dropdown from '../ui/Dropdown';
import { catalogNameError } from '../../utils/validators';

interface Props {
  open: boolean;
  onClose: () => void;
  products: Product[]; // active products only
  onSaved: () => void;
}

interface Row { key: number; productId: string; quantity: string }

const PAYMENT_METHODS: Sale['paymentMethod'][] = ['cash', 'card', 'gcash', 'bank'];
const PAYMENT_OPTIONS = PAYMENT_METHODS.map((m) => ({ value: m, label: m === 'gcash' ? 'GCash' : m.charAt(0).toUpperCase() + m.slice(1) }));

let nextKey = 1;
const newRow = (): Row => ({ key: nextKey++, productId: '', quantity: '1' });
const qtyInput = 'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-info focus:outline-none';

export default function SaleFormModal({ open, onClose, products, onSaved }: Props) {
  const toast = useToast();
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod']>('cash');
  const [rows, setRows] = useState<Row[]>([newRow()]);
  const [itemsError, setItemsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [customerError, setCustomerError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCustomerName(''); setPaymentMethod('cash'); setRows([newRow()]); setItemsError(''); setCustomerError('');
  }, [open]);

  const productOf = (id: string) => products.find((p) => p._id === id);
  const updateRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const lineTotal = (r: Row) => {
    const p = productOf(r.productId), q = Number(r.quantity);
    return p && q > 0 ? p.price * q : 0;
  };
  const total = rows.reduce((sum, r) => sum + lineTotal(r), 0);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const name = customerName.trim();
    const customerErr = name ? catalogNameError(name, 'customer') : '';
    if (customerErr) return setCustomerError(customerErr);
    setCustomerError('');

    let message = '';
    for (const [i, r] of rows.entries()) {
      const p = productOf(r.productId), q = Number(r.quantity);
      if (!p) message = `Item ${i + 1}: choose a product.`;
      else if (!Number.isInteger(q) || q < 1) message = `Item ${i + 1}: quantity must be a whole number, 1 or more.`;
      else if (q > p.stock) message = `Item ${i + 1}: only ${p.stock} of "${p.name}" in stock.`; // the backend re-checks this atomically
      if (message) break;
    }
    setItemsError(message);
    if (message) return;

    setSaving(true);
    try {
      const res = await saleService.create({
        customerName: name || undefined,
        paymentMethod,
        items: rows.map((r) => ({ productId: r.productId, quantity: Number(r.quantity) })),
      });
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. 'Insufficient stock for "..."'
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record sale" wide>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Customer name (optional)" maxLength={100} placeholder="Walk-in" value={customerName} error={customerError} onChange={(e) => setCustomerName(e.target.value)} />
          <Dropdown label="Payment method" value={paymentMethod} options={PAYMENT_OPTIONS} onChange={(v) => setPaymentMethod(v as Sale['paymentMethod'])} />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Items</p>
          {rows.map((r, i) => {
            const p = productOf(r.productId);
            return (
              <div key={r.key} className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1fr_6rem_8rem_auto] sm:border-0 sm:p-0">
                <Dropdown aria-label={`Item ${i + 1} product`} className="col-span-2 sm:col-span-1" placeholder="Select product"
                  value={r.productId} onChange={(id) => updateRow(r.key, { productId: id })}
                  options={products.map((o) => ({
                    value: o._id,
                    label: `${o.name} (${o.sku}) · ${formatCurrency(o.price)} · ${o.stock} in stock`,
                    // out-of-stock items can't be sold; a product can only appear once per sale
                    disabled: o.stock < 1 || rows.some((x) => x.key !== r.key && x.productId === o._id),
                }))} />
                <input aria-label={`Item ${i + 1} quantity`} type="number" min="1" max={p?.stock} step="1" placeholder="Qty" className={qtyInput}
                  value={r.quantity} onChange={(e) => updateRow(r.key, { quantity: e.target.value })} />
                <span className="flex h-10 items-center justify-end text-sm font-medium">{p ? formatCurrency(lineTotal(r)) : '-'}</span>
                <Button type="button" variant="ghost" className="size-10 px-0 hover:text-danger" aria-label={`Remove item ${i + 1}`}
                  disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                  <TrashIcon className="h-4 w-4 shrink-0" />
                </Button>
              </div>
            );
          })}
          {itemsError && <p className="text-xs text-danger">{itemsError}</p>}
          <Button type="button" variant="secondary" className="h-9" disabled={rows.length >= 100} onClick={() => setRows((rs) => [...rs, newRow()])}>
            <PlusIcon className="h-4 w-4 shrink-0" /> Add item
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-lg font-semibold">Total: {formatCurrency(total)}</p>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Record sale</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
