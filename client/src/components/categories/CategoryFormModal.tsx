// client/src/components/categories/CategoryFormModal.tsx
import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { categoryService } from '../../service/categoryService';
import type { Category } from '../../service/types';
import { catalogNameError } from '../../utils/validators';

interface Props {
  open: boolean;
  onClose: () => void;
  category: Category | null; // null = create, otherwise edit
  onSaved: () => void;
}

export default function CategoryFormModal({ open, onClose, category, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '' });
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ name: category?.name ?? '' });
    setNameError('');
  }, [open, category]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nameErr = catalogNameError(form.name, 'category');
    if (nameErr) return setNameError(nameErr);
    setNameError('');

    const body = { name: form.name.trim() };
    setSaving(true);
    try {
      const res = category ? await categoryService.update(category._id, body) : await categoryService.create(body);
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. "Duplicate value: name already exists."
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={category ? 'Edit category' : 'Add category'}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Input label="Name" maxLength={50} value={form.name} error={nameError} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{category ? 'Save changes' : 'Add category'}</Button>
        </div>
      </form>
    </Modal>
  );
}
