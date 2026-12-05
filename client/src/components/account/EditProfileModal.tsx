// client/src/components/account/EditProfileModal.tsx

import { useEffect, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import PhoneField from '../ui/PhoneField';
import { isPersonName, isPhone, toPhoneApi, toPhoneInput, PHONE_ERROR, NAME_ERROR, type FormErrors } from '../../utils/validators';

export default function EditProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', phone: '' });
  const [errors, setErrors] = useState<FormErrors<'name' | 'phone'>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ name: user?.name ?? '', phone: toPhoneInput(user?.phone ?? '') });
    setErrors({});
  }, [open, user]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!isPersonName(form.name)) next.name = NAME_ERROR;
    if (form.phone && !isPhone(form.phone)) next.phone = PHONE_ERROR;
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      toast.success(await updateProfile({ name: form.name.trim(), phone: toPhoneApi(form.phone) }));
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Input label="Full name" maxLength={100} value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <PhoneField label="Phone (optional)" value={form.phone} error={errors.phone} onChange={(v) => setForm({ ...form, phone: v })} />
        <p className="text-xs text-ink-muted">Email and role can only be changed by the owner.</p>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save changes</Button>
        </div>
      </form>
    </Modal>
  );
}