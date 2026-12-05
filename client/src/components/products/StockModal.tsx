// client/src/components/products/StockModal.tsx

import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import Table from '../ui/Table';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { stockService } from '../../service/stockService';
import type { MovementType, Product, StockMovement, StockReason } from '../../service/types';
import { cn } from '../../utils/cn';
import { formatDateTime } from '../../utils/format';
import { MAX_STOCK } from '../../utils/validators';
import { useFetch } from '../../utils/useFetch';

const REASONS: Record<StockReason, string> = { damaged: 'Damaged', lost: 'Lost', found: 'Found', recount: 'Recount correction', other: 'Other' };
const TYPES: Record<MovementType, string> = { sale: 'Sale', return: 'Return', purchase: 'Purchase', preorder: 'Preorder received', adjustment: 'Adjustment' };

interface Props { product: Product | null; onClose: () => void; onChanged: () => void }

export default function StockModal({ product, onClose, onChanged }: Props) {
  const toast = useToast();
  const [stock, setStock] = useState(0);
  const [change, setChange] = useState('');
  const [reason, setReason] = useState<StockReason>('damaged');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!product) return;
    setStock(product.stock); setChange(''); setReason('damaged'); setNote(''); setError(''); setPage(1);
  }, [product]);

  const { data, loading, error: loadError, reload } = useFetch(
    () => (product ? stockService.movements(product._id, { page, limit: 5 }) : Promise.resolve(null)),
    [product?._id, page]
  );

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const q = Number(change);
    if (change.trim() === '' || !Number.isInteger(q) || q === 0 || Math.abs(q) > MAX_STOCK) return setError('Enter a whole number, not 0 (use - to remove stock).');
    if (q < 0 && -q > stock) return setError(`Only ${stock} in stock.`);
    if (reason === 'other' && !note.trim()) return setError('Add a note when the reason is "other".');
    setError('');

    setSaving(true);
    try {
      const res = await stockService.adjust(product._id, { change: q, reason, note: note.trim() || undefined });
      toast.success(res.message);
      setStock(res.data.stock); setChange(''); setNote(''); setPage(1);
      reload(); onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={Boolean(product)} onClose={onClose} title={product ? `Stock: ${product.name}` : 'Stock'} wide>
      {product && (
        <div className="space-y-5">
          <p className="text-sm">Current stock: <span className="text-lg font-semibold">{stock}</span></p>

          <form onSubmit={onSubmit} noValidate className="space-y-3 rounded-lg border border-line p-4">
            <p className="text-sm font-medium">Adjust stock</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Change (+ add, - remove)" type="number" step="1" placeholder="e.g. -2" value={change} onChange={(e) => setChange(e.target.value)} />
              <Select label="Reason" value={reason} onChange={(e) => setReason(e.target.value as StockReason)}>
                {(Object.keys(REASONS) as StockReason[]).map((r) => <option key={r} value={r}>{REASONS[r]}</option>)}
              </Select>
            </div>
            <Input label="Note (optional)" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            {error && <p className="text-xs text-danger">{error}</p>}
            <div className="flex justify-end"><Button type="submit" loading={saving}>Save adjustment</Button></div>
          </form>

          <div>
            <p className="mb-2 text-sm font-medium">History</p>
            <Table<StockMovement>
              loading={loading && !data} error={loadError} data={data?.data ?? []} rowKey={(m) => m._id}
              emptyMessage="No movements recorded yet."
              columns={[
                { header: 'Date', cell: (m) => formatDateTime(m.createdAt) },
                { header: 'Type', cell: (m) => <div><p className="font-medium">{TYPES[m.type]}</p>{(m.reason || m.note) && <p className="text-xs text-ink-muted">{[m.reason && REASONS[m.reason], m.note].filter(Boolean).join(' · ')}</p>}</div> },
                { header: 'Change', cell: (m) => <span className={cn('font-medium', m.change > 0 ? 'text-success' : 'text-danger')}>{m.change > 0 ? `+${m.change}` : m.change}</span> },
                { header: 'Reference', cell: (m) => m.refNo ?? '-' },
                { header: 'By', cell: (m) => m.createdBy?.name ?? '-' },
              ]}
            />
            {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
          </div>
        </div>
      )}
    </Modal>
  );
}