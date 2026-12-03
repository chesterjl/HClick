// client/src/pages/Suppliers.tsx

import { useState } from 'react';
import SupplierFormModal from '../components/suppliers/SupplierFormModal';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import PageHeader from '../components/ui/PageHeader';
import Table, { type Column } from '../components/ui/Table';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../service/api';
import { supplierService } from '../service/supplierService';
import type { Supplier } from '../service/types';
import { cn } from '../utils/cn';
import { useDebounce } from '../utils/useDebounce';
import { useFetch } from '../utils/useFetch';
import { MagnifyingGlassIcon, PencilIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import Badge from '../components/ui/Badge';

export default function Suppliers() {
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const { data, loading, error, reload } = useFetch(
    () => supplierService.list({ search: debouncedSearch.trim() || undefined }),
    [debouncedSearch]
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      toast.success((await supplierService.remove(deleting._id)).message);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. "...Set it inactive instead."
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: Column<Supplier>[] = [
    { header: 'Company', cell: (s) => <span className="font-medium">{s.name}</span> },
    { header: 'Contact', cell: (s) => s.contactPerson || '-' },
    { header: 'Email', cell: (s) => s.email || '-' },
    { header: 'Phone', cell: (s) => s.phone || '-' },
    {
      header: 'Status',
        cell: (s) => <Badge tone={s.isActive ? 'success' : 'danger'}>{s.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ];

  columns.push({
    header: 'Actions',
    className: 'text-right',
    cell: (s) => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" className="size-9 px-0" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setFormOpen(true); }}><PencilIcon className="h-4 w-4 shrink-0" /></Button>
        <Button variant="ghost" className="size-9 px-0 hover:text-danger"
          aria-label={`Delete ${s.name}`} onClick={() => setDeleting(s)}>
          <TrashIcon className="h-4 w-4 shrink-0" />
        </Button>
      </div>
    ),
  });

  return (
    <>
      <PageHeader
        title="Suppliers"
        description="Companies where you source computer parts."
        action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><PlusIcon className="h-4 w-4 shrink-0" /> Add supplier</Button>}
      />
      <Card>
        <div className="relative mb-4 max-w-sm">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search" placeholder="Search company name" aria-label="Search suppliers" value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-info focus:outline-none"
          />
        </div>
        <Table<Supplier>
          loading={loading} error={error} data={data?.data ?? []} rowKey={(s) => s._id} columns={columns}
          emptyMessage={search ? 'No suppliers match your search.' : 'No suppliers yet. Add your first one.'}
        />
      </Card>

      <SupplierFormModal open={formOpen} onClose={() => setFormOpen(false)} supplier={editing} onSaved={reload} />
      <ConfirmModal
        open={Boolean(deleting)} title="Delete supplier" loading={deleteLoading}
        message={<>Delete <span className="font-medium text-ink">{deleting?.name}</span>? This cannot be undone. If it has purchases or products, set it inactive instead.</>}
        onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
      />
    </>
  );
}
