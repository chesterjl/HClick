// client/src/components/purchases/Preorders.tsx
// Preorders from suppliers. Owner and staff can create them and update the status.

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckIcon, EyeIcon, PlusIcon, XIcon } from '@phosphor-icons/react';
import PreorderFormModal from './PreorderFormModal';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Card from '../ui/Card';
import ConfirmModal from '../ui/ConfirmModal';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import Select from '../ui/Select';
import Table from '../ui/Table';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { preorderService } from '../../service/preorderService';
import { supplierService } from '../../service/supplierService';
import type { Preorder, PreorderStatus } from '../../service/types';
import { formatCurrency, formatDate } from '../../utils/format';
import PreorderDetailModal from './PreorderDetailModal';

const LIMIT = 10;
const TONE = { pending: 'warning', received: 'success', cancelled: 'danger' } as const;
const LABEL: Record<PreorderStatus, string> = { pending: 'Pending', received: 'Received', cancelled: 'Cancelled' };

export default function Preorders() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [supplierId, setSupplierId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [change, setChange] = useState<{ preorder: Preorder; status: 'received' | 'cancelled' } | null>(null);
  const [viewing, setViewing] = useState<Preorder | null>(null);

  const suppliersQuery = useQuery({ queryKey: ['suppliers', 'all'], queryFn: async () => (await supplierService.list()).data });
  const suppliers = suppliersQuery.data ?? [];

  const { data, isLoading, error } = useQuery({
    queryKey: ['preorders', { page, supplierId, status }],
    queryFn: () => preorderService.list({ page, limit: LIMIT, supplierId: supplierId || undefined, status: status || undefined }),
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: ({ preorder, status: next }: { preorder: Preorder; status: 'received' | 'cancelled' }) => preorderService.setStatus(preorder._id, next),
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ['preorders'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setChange(null),
  });

  return (
    <>
      <PageHeader
        title="Purchases"
        description="Preorder stock from your suppliers. Marking a preorder as received adds its quantities to product stock."
        action={<Button onClick={() => setFormOpen(true)}><PlusIcon className="h-4 w-4 shrink-0" /> New preorder</Button>}
      />

      <Card>
        <div className="mb-4 flex flex-wrap gap-3">
          <Select aria-label="Filter by supplier" className="w-full sm:w-64" value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setPage(1); }}>
            <option value="">All suppliers</option>
            {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
          <Select aria-label="Filter by status" className="w-full sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {(Object.keys(LABEL) as PreorderStatus[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
          </Select>
        </div>

        <Table<Preorder>
          loading={isLoading} error={error ? getErrorMessage(error) : ''} data={data?.data ?? []} rowKey={(p) => p._id}
          emptyMessage={supplierId || status ? 'No preorders match your filters.' : 'No preorders yet.'}
          columns={[
            { header: 'Reference', cell: (p) => <span className="font-medium">{p.referenceNo}</span> },
            { header: 'Supplier', cell: (p) => p.supplierId?.name ?? '-' },
            {
              header: 'Items',
              cell: (p) => <span title={p.items.map((i) => `${i.name} × ${i.quantity}`).join('\n')}>{p.items.length} product{p.items.length === 1 ? '' : 's'} · {p.items.reduce((n, i) => n + i.quantity, 0)} units</span>,
            },
            { header: 'Expected', cell: (p) => (p.expectedDate ? formatDate(p.expectedDate) : '-') },
            { header: 'Status', cell: (p) => <Badge tone={TONE[p.status]}>{LABEL[p.status]}</Badge> },
            { header: 'Total', cell: (p) => formatCurrency(p.totalAmount), className: 'text-right' },
            {
              header: 'Actions',
              className: 'text-right',
              cell: (p) => (
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" className="size-9 px-0" aria-label={`View ${p.referenceNo}`} onClick={() => setViewing(p)}>
                    <EyeIcon className="h-4 w-4 shrink-0" />
                  </Button>
                  {p.status === 'pending' && (
                    <>
                      <Button variant="secondary" className="h-9" onClick={() => setChange({ preorder: p, status: 'received' })}><CheckIcon className="h-4 w-4 shrink-0" /> Received</Button>
                      <Button variant="ghost" className="h-9 hover:text-danger" onClick={() => setChange({ preorder: p, status: 'cancelled' })}><XIcon className="h-4 w-4 shrink-0" /> Cancel</Button>
                    </>
                  )}
                </div>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>

      <PreorderFormModal open={formOpen} onClose={() => setFormOpen(false)} suppliers={suppliers.filter((s) => s.isActive)} defaultSupplierId={supplierId} />
      <PreorderDetailModal preorder={viewing} onClose={() => setViewing(null)} />
        
      <ConfirmModal
        open={Boolean(change)} loading={statusMutation.isPending}
        title={change?.status === 'received' ? 'Mark as received' : 'Cancel preorder'}
        confirmLabel={change?.status === 'received' ? 'Mark received' : 'Cancel preorder'}
        message={change?.status === 'received'
          ? <>Mark <span className="font-medium text-ink">{change.preorder.referenceNo}</span> as received? Product stock will increase by the ordered quantities. This cannot be undone.</>
          : <>Cancel <span className="font-medium text-ink">{change?.preorder.referenceNo}</span>? Stock will not change. This cannot be undone.</>}
        onConfirm={() => change && statusMutation.mutate(change)} onCancel={() => setChange(null)}
      />
    </>
  );
}
