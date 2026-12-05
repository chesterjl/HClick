// client/src/components/purchases/PurchaseFormModal.tsx
import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Textarea from '../ui/Textarea';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { purchaseService } from '../../service/purchaseService';
import type { Product, Supplier } from '../../service/types';
import { formatCurrency } from '../../utils/format';
import { PlusIcon, TrashIcon } from '@phosphor-icons/react';
import Dropdown from '../ui/Dropdown';

interface Props {
  open: boolean;
  onClose: () => void;
  suppliers: Supplier[]; // active suppliers only
  products: Product[];
  onSaved: () => void;
}

interface Row { key: number; productId: string; quantity: string; unitCost: string }

let nextKey = 1;
const newRow = (): Row => ({ key: nextKey++, productId: '', quantity: '1', unitCost: '' });

// YYYY-MM-DD in Manila time
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
const cell = 'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-info focus:outline-none';

export default function PurchaseFormModal({ open, onClose, suppliers, products, onSaved }: Props) {
  const toast = useToast();
  const [supplierId, setSupplierId] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(today());
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<Row[]>([newRow()]);
  const [errors, setErrors] = useState<{ supplierId?: string; items?: string }>({});
  const [saving, setSaving] = useState(false);

  // Only show active products assigned to the selected supplier
  const supplierProducts = products.filter(
    (p) => p.isActive && p.supplierId === supplierId
  );

  useEffect(() => {
    if (!open) return;
    setSupplierId('');
    setReferenceNo('');
    setPurchaseDate(today());
    setNotes('');
    setRows([newRow()]);
    setErrors({});
  }, [open]);

  const updateRow = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  // Picking a product pre-fills its cost price (still editable)
  const pickProduct = (row: Row, productId: string) => {
    const product = products.find((p) => p._id === productId);
    updateRow(row.key, {
      productId,
      unitCost: row.unitCost === '' && product ? String(product.costPrice) : row.unitCost,
    });
  };

  const total = rows.reduce((sum, r) => {
    const q = Number(r.quantity), c = Number(r.unitCost);
    return sum + (r.productId && q > 0 && c >= 0 ? q * c : 0);
  }, 0);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!supplierId) next.supplierId = 'Choose a supplier.';

    for (const [i, r] of rows.entries()) {
      const q = Number(r.quantity), c = Number(r.unitCost);
      if (!r.productId) next.items = `Item ${i + 1}: choose a product.`;
      else if (!Number.isInteger(q) || q < 1) next.items = `Item ${i + 1}: quantity must be a whole number, 1 or more.`;
      else if (r.unitCost.trim() === '' || !(c >= 0)) next.items = `Item ${i + 1}: enter a unit cost, 0 or more.`;
      if (next.items) break;
    }

    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await purchaseService.create({
        supplierId,
        referenceNo: referenceNo.trim() || undefined,
        purchaseDate: purchaseDate || undefined,
        notes: notes.trim() || undefined,
        items: rows.map((r) => ({
          productId: r.productId,
          quantity: Number(r.quantity),
          unitCost: Number(r.unitCost),
        })),
      });
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record purchase" wide>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Dropdown label="Supplier" placeholder="Select supplier" value={supplierId} error={errors.supplierId}
            onChange={(id) => {
              setSupplierId(id);
              setRows([newRow()]);
            }}
            options={suppliers.map((s) => ({ value: s._id, label: s.name }))}/>
          <Input label="Purchase date" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
        </div>

        <Input label="Reference no. (optional)" maxLength={50} placeholder="Auto-generated if empty" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)}/>
        <div className="space-y-2">
          <p className="text-sm font-medium">Items</p>

          {rows.map((r, i) => (
            <div key={r.key} className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1fr_6rem_8rem_auto] sm:border-0 sm:p-0">
              <Dropdown aria-label={`Item ${i + 1} product`} className="col-span-2 sm:col-span-1"
                placeholder={supplierId ? 'Select product' : 'Select supplier first'}
                value={r.productId} disabled={!supplierId} onChange={(id) => pickProduct(r, id)}
                // A product can only appear once per purchase
                options={supplierProducts.map((p) => ({
                  value: p._id,
                  label: `${p.name} (${p.sku})`,
                  disabled: rows.some((o) => o.key !== r.key && o.productId === p._id),
                }))}
              />

              <input aria-label={`Item ${i + 1} quantity`} type="number" min="1" step="1"
                placeholder="Qty" className={cell} value={r.quantity} onChange={(e) => updateRow(r.key, { quantity: e.target.value })}/>
              <input aria-label={`Item ${i + 1} unit cost`} type="number" min="0" step="0.01"
                placeholder="Unit cost" className={cell} value={r.unitCost} onChange={(e) => updateRow(r.key, { unitCost: e.target.value })} />

              <Button type="button" variant="ghost" className="size-10 px-0 hover:text-danger"
                aria-label={`Remove item ${i + 1}`} disabled={rows.length === 1}
                onClick={() => setRows((rs) => rs.filter((o) => o.key !== r.key))}>
                <TrashIcon className="h-4 w-4 shrink-0" />
              </Button>
            </div>
          ))}

          {supplierId && supplierProducts.length === 0 && (
            <p className="rounded-lg bg-canvas p-3 text-sm text-ink-muted">
              No active products are linked to this supplier. Assign the supplier on the product first.
            </p>
          )}

          {errors.items && <p className="text-xs text-danger">{errors.items}</p>}

          <Button type="button" variant="secondary" className="h-9" disabled={rows.length >= 100} onClick={() => setRows((rs) => [...rs, newRow()])}>
            <PlusIcon className="h-4 w-4 shrink-0" /> Add item
          </Button>
        </div>

        <Textarea label="Notes (optional)" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)}/>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-lg font-semibold">Total: {formatCurrency(total)}</p>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Record purchase
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}