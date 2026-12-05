// client/src/pages/Brands.tsx
import { useState } from 'react';
import BrandFormModal from '../components/brands/BrandFormModal';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import PageHeader from '../components/ui/PageHeader';
import Table, { type Column } from '../components/ui/Table';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../service/api';
import { brandService } from '../service/brandService';
import type { Brand } from '../service/types';
import { useFetch } from '../utils/useFetch';
import { PencilIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

export default function Brands() {
  const canManage = useAuth().hasRole('owner', 'manager');
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(brandService.list);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [deleting, setDeleting] = useState<Brand | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      toast.success((await brandService.remove(deleting._id)).message);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. "Cannot delete: brand still has products."
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: Column<Brand>[] = [
    { header: 'Name', cell: (b) => <span className="font-medium">{b.name}</span> },
    { header: 'Products', cell: (c) => c.productCount ?? 0 },
  ];

  if (canManage) {
    columns.push({
      header: 'Actions',
      className: 'text-right',
      cell: (c) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" className="inline-flex h-9 w-9 items-center justify-center p-0" aria-label={`Edit ${c.name}`} onClick={() => { setEditing(c); setFormOpen(true); }}>
            <PencilIcon className="h-4 w-4 shrink-0" />
          </Button>
            <span title={c.productCount ? `Used by ${c.productCount} product(s)` : undefined}>
              <Button variant="ghost" className="size-9 px-0 hover:text-danger" 
                disabled={(c.productCount ?? 0) > 0} aria-label={`Delete ${c.name}`} onClick={() => setDeleting(c)}>
                <TrashIcon className="h-4 w-4 shrink-0" />
              </Button>
            </span>
        </div>
      ),
    });
  }

  return (
    <>
      <PageHeader
        title="Brands"
        description="Manufacturers of your products (Asus, Nvidia, Logitech...)."
        action={canManage && <Button onClick={() => { setEditing(null); setFormOpen(true); }}><PlusIcon className="h-4 w-4 shrink-0" /> Add brand</Button>}
      />
      <Card>
        <Table<Brand> loading={loading} error={error} data={data?.data ?? []} rowKey={(b) => b._id} columns={columns} emptyMessage="No brands yet. Add your first one." />
      </Card>

      <BrandFormModal open={formOpen} onClose={() => setFormOpen(false)} brand={editing} onSaved={reload} />
      <ConfirmModal
        open={Boolean(deleting)} title="Delete brand" loading={deleteLoading}
        message={<>Delete <span className="font-medium text-ink">{deleting?.name}</span>? This cannot be undone.</>}
        onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
      />
    </>
  );
}