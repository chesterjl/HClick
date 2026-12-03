// client/src/components/brands/BrandFormModal.tsx
import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { brandService } from '../../service/brandService';
import type { Brand } from '../../service/types';
import { catalogNameError } from '../../utils/validators';

interface Props {
  open: boolean;
  onClose: () => void;
  brand: Brand | null; // null = create, otherwise edit
  onSaved: () => void;
}

export default function BrandFormModal({ open, onClose, brand, onSaved }: Props) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(brand?.name ?? '');
    setNameError('');
  }, [open, brand]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nameErr = catalogNameError(name, 'brand');
    if (nameErr) return setNameError(nameErr);

    setNameError('');

    setSaving(true);
    try {
      const body = { name: name.trim() };
      const res = brand ? await brandService.update(brand._id, body) : await brandService.create(body);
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
    <Modal open={open} onClose={onClose} title={brand ? 'Edit brand' : 'Add brand'}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Input label="Name" maxLength={80} placeholder="e.g. Asus" value={name} error={nameError} onChange={(e) => setName(e.target.value)} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{brand ? 'Save changes' : 'Add brand'}</Button>
        </div>
      </form>
    </Modal>
  );
}