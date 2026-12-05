// client/src/components/account/ChangePasswordModal.tsx

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import PasswordField from '../ui/PasswordField';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';

const schema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password is too long (max 72).')
    .regex(/[A-Za-z]/, 'Include at least one letter.').regex(/\d/, 'Include at least one number.'),
  confirmPassword: z.string(),
})
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match.', path: ['confirmPassword'] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: 'Choose a different password.', path: ['newPassword'] });

type FormValues = z.infer<typeof schema>;
const EMPTY: FormValues = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { changePassword } = useAuth();
  const toast = useToast();

  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  useEffect(() => { if (open) reset(EMPTY); }, [open, reset]);

  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (message) => { toast.success(message); onClose(); },
    onError: (err) => {
      const message = getErrorMessage(err);
      setError(/current/i.test(message) ? 'currentPassword' : 'root', { message });
    },
  });

  return (
    <Modal open={open} onClose={onClose} title="Change password">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
        <PasswordField label="Current password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <PasswordField label="New password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <PasswordField label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        {errors.root?.message && <p className="rounded-lg bg-danger-soft p-3 text-sm text-danger">{errors.root.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={mutation.isPending}>Update password</Button>
        </div>
      </form>
    </Modal>
  );
}