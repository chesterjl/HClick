// client/src/pages/Products.tsx

import { useState } from 'react';
import { ImageBrokenIcon, PencilIcon, PlusIcon, MagnifyingGlassIcon, TrashIcon, ClockCounterClockwiseIcon } from '@phosphor-icons/react';
import ProductFormModal from '../components/products/ProductFormModal';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import StockModal from '../components/products/StockModal';
import Select from '../components/ui/Select';
import Table, { type Column } from '../components/ui/Table';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../service/api';
import { categoryService } from '../service/categoryService';
import { brandService } from '../service/brandService';
import { productService } from '../service/productService';
import { supplierService } from '../service/supplierService';
import type { Product } from '../service/types';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';
import { useDebounce } from '../utils/useDebounce';
import { useFetch } from '../utils/useFetch';
import Badge from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';

const LIMIT = 10;

export default function Products() {
  const canManage = useAuth().hasRole('owner', 'manager');
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [stockFor, setStockFor] = useState<Product | null>(null);

  const { data, loading, error, reload } = useFetch(
    () => productService.list({
      page, limit: LIMIT,
      search: debouncedSearch.trim() || undefined,
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      lowStock: lowStock || undefined,
    }),
    [page, debouncedSearch, categoryId, brandId, lowStock]
  );

  // Dropdown data for the filter and the form
  const refs = useFetch(async () => {
    const [categories, brands, suppliers] = await Promise.all([
      categoryService.list(),
      brandService.list(),
      supplierService.list(),
    ]);
    return { categories: categories.data, brands: brands.data, suppliers: suppliers.data.filter((s) => s.isActive) };
  });
  const categories = refs.data?.categories ?? [];

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (p: Product) => { setEditing(p); setFormOpen(true); };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      const res = await productService.remove(deleting._id);
      toast.success(res.message);
      setDeleting(null);
      // Deleted the last row of a later page: step back instead of showing an empty page
      if (data?.data.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: Column<Product>[] = [
    {
      header: 'Image',
      cell: (p) =>
        p.imageUrl ? (
          <img src={p.imageUrl} alt="" className="size-14 rounded-lg border border-line object-cover" />
        ) : (
          <span className="grid size-10 place-items-center rounded-lg bg-canvas text-ink-muted"><ImageBrokenIcon className="h-4 w-4" /></span>
        ),
    },
    { header: 'Name', cell: (p) => <span className="font-medium">{p.name}</span> },
    { header: 'Brand', cell: (p) => (typeof p.brandId === 'string' ? '-' : p.brandId?.name ?? '-') },
    { header: 'SKU', cell: (p) => p.sku },
    { header: 'Category', cell: (p) => (typeof p.categoryId === 'string' ? '-' : p.categoryId?.name ?? '-') },
    {
      header: 'Stock',
      cell: (p) => <span className={cn('font-medium', p.stock <= p.reorderLevel ? 'text-danger' : 'text-success')}>{p.stock}</span>,
    },
    { header: 'Price', cell: (p) => formatCurrency(p.price), className: 'text-right' },
    {
      header: 'Status',
        cell: (p) => <Badge tone={p.isActive ? 'success' : 'danger'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ];

  if (canManage) {
    columns.push({
      header: 'Actions',
      className: 'text-right',
      cell: (p) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" className="size-9 px-0" aria-label={`Stock history for ${p.name}`} title="Adjust stock / history" onClick={() => setStockFor(p)}>
            <ClockCounterClockwiseIcon className="h-4 w-4 shrink-0" />
          </Button>
          <Button variant="ghost" className="size-9 px-0" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><PencilIcon className="h-4 w-4 shrink-0" /></Button>
          <Button variant="ghost" className="size-9 px-0 hover:text-danger" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}><TrashIcon className="h-4 w-4 shrink-0" /></Button>
        </div>
      ),
    });
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="Computer parts and their stock levels."
        action={canManage && <Button onClick={openCreate}><PlusIcon className="h-4 w-4" /> Add product</Button>}
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search" placeholder="Search name or SKU" aria-label="Search products" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-info focus:outline-none"
            />
          </div>

          <Select aria-label="Filter by brand" className="w-full sm:w-48" value={brandId}
            onChange={(e) => { setBrandId(e.target.value); setPage(1); }}>
            <option value="">All brands</option>
            {(refs.data?.brands ?? []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </Select>
          <Select aria-label="Filter by category" className="w-full sm:w-48" value={categoryId}
            onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={lowStock} onChange={(e) => { setLowStock(e.target.checked); setPage(1); }} className="size-4 accent-primary" />
            Low stock only
          </label>
        </div>

        <Table<Product>
          loading={loading} error={error} data={data?.data ?? []} rowKey={(p) => p._id} columns={columns}
          emptyMessage={search || categoryId || brandId || lowStock ? 'No products match your filters.' : 'No products yet. Add your first one.'}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>

      <ProductFormModal
        open={formOpen} onClose={() => setFormOpen(false)} product={editing}  brands={refs.data?.brands ?? []}
        categories={categories} suppliers={refs.data?.suppliers ?? []} onSaved={reload}
      />

      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete product">
        <p className="text-sm text-ink-muted">
          Delete <span className="font-medium text-ink">{deleting?.name}</span>? This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="danger" loading={deleteLoading} onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>

      <StockModal product={stockFor} onClose={() => setStockFor(null)} onChanged={reload} />
    </>
  );
}