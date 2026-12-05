// client/src/components/suppliers/SupplierFormModal.tsx
import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { supplierService } from '../../service/supplierService';
import type { Supplier } from '../../service/types';
import PhoneField from '../ui/PhoneField';
import { isEmail, isPersonName, isPhone, toPhoneApi, toPhoneInput, PHONE_ERROR, NAME_ERROR, catalogNameError, type FormErrors } from '../../utils/validators';

interface Props {
  open: boolean;
  onClose: () => void;
  supplier: Supplier | null; // null = create, otherwise edit
  onSaved: () => void;
}

const fromSupplier = (s: Supplier | null) => ({
  name: s?.name ?? '',
  contactPerson: s?.contactPerson ?? '',
  email: s?.email ?? '',
  phone: toPhoneInput(s?.phone ?? ''),
  address: s?.address ?? '',
  isActive: s?.isActive ?? true,
});

export default function SupplierFormModal({ open, onClose, supplier, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState(fromSupplier(null));
  const [errors, setErrors] = useState<FormErrors<'name' | 'email' | 'contactPerson' | 'phone'>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(fromSupplier(supplier));
    setErrors({});
  }, [open, supplier]);

  const set = (key: 'name' | 'contactPerson' | 'email' | 'phone' | 'address') => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const nameErr = catalogNameError(form.name, 'company');
    if (nameErr) next.name = nameErr;
    if (form.email.trim() && !isEmail(form.email.trim())) next.email = 'Enter a valid email address.';

    if (form.contactPerson.trim() && !isPersonName(form.contactPerson)) next.contactPerson = NAME_ERROR;
    if (form.phone && !isPhone(form.phone)) next.phone = PHONE_ERROR;
    setErrors(next);
    if (Object.keys(next).length) return;

    // Empty strings are accepted by the backend (and let you clear a field on edit)
    const body = {
      name: form.name.trim(), 
      contactPerson: form.contactPerson.trim(), 
      email: form.email.trim(),
      phone: toPhoneApi(form.phone),
      address: form.address.trim(), 
      isActive: form.isActive,
    };
    setSaving(true);
    try {
      const res = supplier ? await supplierService.update(supplier._id, body) : await supplierService.create(body);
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
    <Modal open={open} onClose={onClose} title={supplier ? 'Edit supplier' : 'Add supplier'}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Input label="Company name" maxLength={120} value={form.name} error={errors.name} onChange={set('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Contact person" maxLength={100} value={form.contactPerson} error={errors.contactPerson} onChange={set('contactPerson')} />
          <PhoneField label="Phone" value={form.phone} error={errors.phone} onChange={(v) => setForm({ ...form, phone: v })} />
        </div>
        <Input label="Email" type="email" value={form.email} error={errors.email} onChange={set('email')} />
        <Input label="Address" maxLength={200} value={form.address} onChange={set('address')} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="size-4 accent-primary" />
          Active (can be used in purchases)
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{supplier ? 'Save changes' : 'Add supplier'}</Button>
        </div>
      </form>
    </Modal>
  );
}