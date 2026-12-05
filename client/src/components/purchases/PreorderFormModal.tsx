// client/src/components/purchases/PreorderFormModal.tsx

import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, TrashIcon } from '@phosphor-icons/react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Textarea from '../ui/Textarea';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { preorderService } from '../../service/preorderService';
import { productService } from '../../service/productService';
import type { Supplier } from '../../service/types';
import { formatCurrency } from '../../utils/format';
import Dropdown from '../ui/Dropdown';
import Select from '../ui/Select';

interface Props {
  open: boolean;
  onClose: () => void;
  suppliers: Supplier[]; // active suppliers only
  defaultSupplierId?: string;
}

interface Row { key: number; productId: string; quantity: string; unitCost: string }

let nextKey = 1;
const newRow = (): Row => ({ key: nextKey++, productId: '', quantity: '1', unitCost: '' });
const cell = 'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-info focus:outline-none';

export default function PreorderFormModal({ open, onClose, suppliers, defaultSupplierId = '' }: Props) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [supplierId, setSupplierId] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<Row[]>([newRow()]);
  const [errors, setErrors] = useState<{ supplierId?: string; items?: string }>({});

  useEffect(() => {
    if (!open) return;
    setSupplierId(defaultSupplierId); setExpectedDate(''); setNotes(''); setRows([newRow()]); setErrors({});
  }, [open, defaultSupplierId]);

  // Only the selected supplier's products (backend caps page size at 100)
  const productsQuery = useQuery({
    queryKey: ['products', 'by-supplier', supplierId],
    queryFn: async () => (await productService.list({ supplierId, limit: 100 })).data.filter((p) => p.isActive),
    enabled: open && Boolean(supplierId),
  });
  const products = productsQuery.data ?? [];

  const mutation = useMutation({
    mutationFn: preorderService.create,
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ['preorders'] });
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const pickProduct = (row: Row, productId: string) => {
    const p = products.find((x) => x._id === productId);
    updateRow(row.key, { 
      productId, 
      unitCost: row.unitCost === '' && p?.costPrice != null ? String(p.costPrice) : row.unitCost,
    });
  };
  
  const changeSupplier = (id: string) => { setSupplierId(id); setRows([newRow()]); }; // products belong to one supplier

  const total = rows.reduce((sum, r) => {
    const q = Number(r.quantity), c = Number(r.unitCost);
    return sum + (r.productId && q > 0 && c >= 0 ? q * c : 0);
  }, 0);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!supplierId) next.supplierId = 'Choose a supplier.';
    else {
      for (const [i, r] of rows.entries()) {
        const q = Number(r.quantity), c = Number(r.unitCost);
        if (!r.productId) next.items = `Item ${i + 1}: choose a product.`;
        else if (!Number.isInteger(q) || q < 1) next.items = `Item ${i + 1}: quantity must be a whole number, 1 or more.`;
        else if (r.unitCost.trim() === '' || !(c >= 0)) next.items = `Item ${i + 1}: enter a unit cost, 0 or more.`;
        if (next.items) break;
      }
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    mutation.mutate({
      supplierId,
      expectedDate: expectedDate || undefined,
      notes: notes.trim() || undefined,
      items: rows.map((r) => ({ productId: r.productId, quantity: Number(r.quantity), unitCost: Number(r.unitCost) })),
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="New preorder" wide>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Dropdown label="Supplier" placeholder="Select supplier" value={supplierId} error={errors.supplierId}
            onChange={changeSupplier} options={suppliers.map((s) => ({ value: s._id, label: s.name }))} />
          <Input label="Expected delivery (optional)" type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Items</p>
          {!supplierId && <p className="text-sm text-ink-muted">Select a supplier to see their products.</p>}
          {supplierId && productsQuery.isPending && <p className="text-sm text-ink-muted">Loading products…</p>}
          {productsQuery.isError && <p className="text-xs text-danger">{getErrorMessage(productsQuery.error)}</p>}
          {supplierId && productsQuery.isSuccess && products.length === 0 && (
            <p className="rounded-lg bg-canvas p-3 text-sm text-ink-muted">No active products are linked to this supplier. Assign the supplier on the product first.</p>
          )}

          {products.length > 0 && rows.map((r, i) => (
            <div key={r.key} className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1fr_6rem_8rem_auto] sm:border-0 sm:p-0">
              <Select aria-label={`Item ${i + 1} product`} className="col-span-2 sm:col-span-1" value={r.productId} onChange={(e) => pickProduct(r, e.target.value)}>
                <option value="">Select product</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id} disabled={rows.some((o) => o.key !== r.key && o.productId === p._id)}>
                    {p.name} ({p.sku}) · {p.stock} in stock
                  </option>
                ))}
              </Select>
              <input aria-label={`Item ${i + 1} quantity`} type="number" min="1" step="1" placeholder="Qty" className={cell}
                value={r.quantity} onChange={(e) => updateRow(r.key, { quantity: e.target.value })} />
              <input aria-label={`Item ${i + 1} unit cost`} type="number" min="0" step="0.01" placeholder="Unit cost" className={cell}
                value={r.unitCost} onChange={(e) => updateRow(r.key, { unitCost: e.target.value })} />
              <Button type="button" variant="ghost" className="size-10 px-0 hover:text-danger" aria-label={`Remove item ${i + 1}`}
                disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((o) => o.key !== r.key))}>
                <TrashIcon className="h-4 w-4 shrink-0" />
              </Button>
            </div>
          ))}
          {errors.items && <p className="text-xs text-danger">{errors.items}</p>}
          {products.length > 0 && (
            <Button type="button" variant="secondary" className="h-9" disabled={rows.length >= Math.min(products.length, 100)} onClick={() => setRows((rs) => [...rs, newRow()])}>
              <PlusIcon className="h-4 w-4 shrink-0" /> Add item
            </Button>
          )}
        </div>

        <Textarea label="Notes (optional)" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-lg font-semibold">Total: {formatCurrency(total)}</p>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={mutation.isPending} disabled={products.length === 0}>Create preorder</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
