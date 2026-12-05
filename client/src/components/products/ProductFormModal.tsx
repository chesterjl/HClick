// client/src/components/products/ProductFormModal.tsx

import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Textarea from '../ui/Textarea';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { productService } from '../../service/productService';
import type { Brand, Category, Product, Supplier } from '../../service/types';
import { MAX_MONEY, MAX_STOCK, SKU_REGEX, type FormErrors } from '../../utils/validators';
import Dropdown from '../ui/Dropdown';

interface Props {
  open: boolean;
  onClose: () => void;
  product: Product | null; // null = create, otherwise edit
  categories: Category[];
  brands: Brand[]; 
  suppliers: Supplier[];
  onSaved: () => void;
}

interface FormState {
  categoryId: string; 
  brandId: string;
  supplierId: string; 
  name: string; 
  sku: string; 
  description: string;
  stock: string; 
  reorderLevel: string; 
  costPrice: string; 
  price: string; 
  isActive: boolean;
}

type Field = 'categoryId' | 'brandId' | 'name' | 'sku' | 'stock' | 'reorderLevel' | 'costPrice' | 'price' | 'image'; 
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const EMPTY: FormState = {
  categoryId: '', 
  brandId: '', 
  supplierId: '', 
  name: '', 
  sku: '', 
  description: '',
  stock: '0', 
  reorderLevel: '5', 
  costPrice: '', 
  price: '', 
  isActive: true,
};

const fromProduct = (p: Product): FormState => ({
  categoryId: typeof p.categoryId === 'string' ? p.categoryId : p.categoryId._id,
  brandId: typeof p.brandId === 'string' ? p.brandId : (p.brandId as any)._id, 
  supplierId: p.supplierId ?? '',
  name: p.name, 
  sku: p.sku, 
  description: p.description ?? '',
  stock: String(p.stock), 
  reorderLevel: String(p.reorderLevel),
  costPrice: String(p.costPrice), 
  price: String(p.price), 
  isActive: p.isActive,
});

const toNumber = (v: string) => (v.trim() === '' ? NaN : Number(v));
const MAX_IMAGE = 5 * 1024 * 1024; // same limit as the backend

export default function ProductFormModal({open,  onClose,  product,  categories,  brands,  suppliers, onSaved}: Props) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | undefined>();
  const [errors, setErrors] = useState<FormErrors<Field>>({});
  const [saving, setSaving] = useState(false);

  // Reset whenever the modal opens for a different product
  useEffect(() => {
    if (!open) return;
    setForm(product ? fromProduct(product) : EMPTY);
    setFile(null);
    setErrors({});
  }, [open, product]);

  // Preview the newly picked file, otherwise the current image
  useEffect(() => {
    if (!file) return setPreview(product?.imageUrl);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, product]);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (picked && !IMAGE_TYPES.includes(picked.type)) return setErrors({ ...errors, image: 'Use a JPG, PNG, WebP or GIF image.' });
    if (picked && picked.size > MAX_IMAGE) return setErrors({ ...errors, image: 'Image is too large (max 5MB).' });
    setErrors({ ...errors, image: undefined });
    setFile(picked ? await compressImage(picked) : null);
  };

  const validate = () => {
    const next: FormErrors<Field> = {};
    
    if (!form.brandId) next.brandId = 'Choose a brand.'; 
    if (!form.categoryId) next.categoryId = 'Choose a category.';
    if (!form.name.trim()) next.name = 'Enter a product name.';
    else if (!/\p{L}/u.test(form.name)) next.name = 'Product name must include at least one letter.';

    // SKU Validation (Replaced old logic)
    if (!form.sku.trim()) {
      next.sku = 'Enter a SKU.';
    } else if (!SKU_REGEX.test(form.sku.trim())) {
      next.sku = 'SKU can only contain letters, numbers and . _ - /';
    }

    // Stock Validation (Updated with MAX_STOCK limit)
    if (!product && !(Number.isInteger(toNumber(form.stock)) && toNumber(form.stock) >= 0 && toNumber(form.stock) <= MAX_STOCK)) {
      next.stock = 'Enter a whole number from 0 to 1,000,000.';
    }
    
    // Reorder Level Validation (Kept as is)
    if (form.reorderLevel !== '' && !(Number.isInteger(toNumber(form.reorderLevel)) && toNumber(form.reorderLevel) >= 0)) {
      next.reorderLevel = 'Enter a whole number, 0 or more.';
    }
        
    const price = toNumber(form.price), cost = toNumber(form.costPrice);
    const twoDecimals = (v: number) => Math.round(v * 100) / 100 === v;

    if (!(price > 0 && price <= MAX_MONEY)) next.price = 'Enter a price above 0, up to 10,000,000.';
    else if (!twoDecimals(price)) next.price = 'Use at most 2 decimal places.';

    if (!(cost >= 0 && cost <= MAX_MONEY)) next.costPrice = 'Enter a cost from 0 to 10,000,000.';
    else if (!twoDecimals(cost)) next.costPrice = 'Use at most 2 decimal places.';

    setErrors((prev) => ({ ...next, image: prev.image }));
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate() || errors.image) return;


    const fd = new FormData();
    fd.append('brandId', form.brandId);
    fd.append('categoryId', form.categoryId);
    fd.append('supplierId', form.supplierId);
    fd.append('name', form.name);
    fd.append('sku', form.sku);
    fd.append('description', form.description);
    if (!product) fd.append('stock', form.stock); 
    if (form.reorderLevel !== '') fd.append('reorderLevel', form.reorderLevel);
    fd.append('costPrice', form.costPrice);
    fd.append('price', form.price);
    fd.append('isActive', String(form.isActive));
    if (file) fd.append('image', file); 

    setSaving(true);
    try {
      const res = product ? await productService.update(product._id, fd) : await productService.create(fd);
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
    <Modal open={open} onClose={onClose} title={product ? 'Edit product' : 'Add product'}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Input label="Name" value={form.name} error={errors.name} onChange={set('name')} />
        
        <div className="grid gap-4 sm:grid-cols-2">
          <Dropdown label="Brand" placeholder="Select brand" value={form.brandId} error={errors.brandId}
            onChange={(v) => setForm({ ...form, brandId: v })}
            options={brands.map((b) => ({ value: b._id, label: b.name }))} />
          <Dropdown label="Category" placeholder="Select category" value={form.categoryId} error={errors.categoryId}
            onChange={(v) => setForm({ ...form, categoryId: v })}
            options={categories.map((c) => ({ value: c._id, label: c.name }))} />
        </div>
        <Input label="SKU" value={form.sku} error={errors.sku} onChange={set('sku')} />
        <Dropdown label="Supplier (optional)" value={form.supplierId}
          onChange={(v) => setForm({ ...form, supplierId: v })}
          options={[{ value: '', label: 'No supplier' }, ...suppliers.map((s) => ({ value: s._id, label: s.name }))]} />
        <Textarea label="Description (optional)" value={form.description} onChange={set('description')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Cost price" type="number" min="0" step="0.01" value={form.costPrice} error={errors.costPrice} onChange={set('costPrice')} />
          <Input label="Selling price" type="number" min="0" step="0.01" value={form.price} error={errors.price} onChange={set('price')} />
          <Input label={product ? 'Stock' : 'Starting stock'} type="number" min="0" step="1"
            value={form.stock} error={errors.stock} onChange={set('stock')} disabled={Boolean(product)} />
          <Input label="Reorder level" type="number" min="0" step="1" value={form.reorderLevel} error={errors.reorderLevel} onChange={set('reorderLevel')} />
        </div>
        {toNumber(form.price) < toNumber(form.costPrice) && (
          <p className="text-xs text-warning">Selling price is below cost price. You will lose money on each sale.</p>
        )}


        <div className="space-y-1.5">
          <label htmlFor="product-image" className="text-sm font-medium">Image (optional, max 5MB)</label>
          <div className="space-y-3">
            {preview && (
              <img src={preview}alt={form.name || 'Product preview'} className="h-56 w-full rounded-lg border border-line bg-canvas object-contain sm:h-64"/>
            )}
            <input id="product-image" type="file" accept={IMAGE_TYPES.join(',')} onChange={onFile} className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-canvas file:px-3 file:py-2 file:text-sm file:font-medium" />
          </div>
          {errors.image && <p className="text-xs text-danger">{errors.image}</p>}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="size-4 accent-primary" />
          Active (can be sold)
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{product ? 'Save changes' : 'Add product'}</Button>
        </div>
      </form>
    </Modal>
  );
}

async function compressImage(file: File, maxSize = 1600): Promise<File> {
  if (file.type === 'image/gif') return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '.webp'), { type: 'image/webp' });
}