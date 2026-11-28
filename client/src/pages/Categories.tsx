// client/src/pages/Categories.tsx

import { useState } from 'react';
import CategoryFormModal from '../components/categories/CategoryFormModal';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import PageHeader from '../components/ui/PageHeader';
import Table, { type Column } from '../components/ui/Table';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../service/api';
import { categoryService } from '../service/categoryService';
import type { Category } from '../service/types';
import { useFetch } from '../utils/useFetch';
import { PencilIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

export default function Categories() {

  const toast = useToast();
  const { hasRole } = useAuth();
  const isOwner = hasRole('owner');
  const { data, loading, error, reload } = useFetch(categoryService.list);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      toast.success((await categoryService.remove(deleting._id)).message);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. "Cannot delete: category still has products."
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: Column<Category>[] = [
    { header: 'Name', cell: (c) => <span className="font-medium">{c.name}</span> },
    { header: 'Products', cell: (b) => b.productCount ?? 0 },
  ];

  columns.push({
    header: 'Actions',
    className: 'text-right',
    cell: (b) => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" className="size-9 px-0" aria-label={`Edit ${b.name}`} onClick={() => { setEditing(b); setFormOpen(true); }}><PencilIcon className="h-4 w-4 shrink-0" /></Button>
        {isOwner && (
          <span title={b.productCount ? `Used by ${b.productCount} product(s)` : undefined}>
            <Button variant="ghost" className="inline-flex h-9 w-9 items-center justify-center p-0 hover:text-danger" 
              disabled={(b.productCount ?? 0) > 0} aria-label={`Delete ${b.name}`} onClick={() => setDeleting(b)}>
              <TrashIcon className="h-4 w-4 shrink-0" />
            </Button>
          </span>
        )}
      </div>
    ),
  });

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group your products."
        action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><PlusIcon className="h-4 w-4 shrink-0" /> Add category</Button>}
      />
      <Card>
        <Table<Category> loading={loading} error={error} data={data?.data ?? []} rowKey={(c) => c._id} columns={columns} emptyMessage="No categories yet. Add your first one." />
      </Card>

      <CategoryFormModal open={formOpen} onClose={() => setFormOpen(false)} category={editing} onSaved={reload} />
      <ConfirmModal
        open={Boolean(deleting)} title="Delete category" loading={deleteLoading}
        message={<>Delete <span className="font-medium text-ink">{deleting?.name}</span>? This cannot be undone.</>}
        onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
      />
    </>
  );
}
