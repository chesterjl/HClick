// client/src/pages/ChangePassword.tsx
// Forced on first login (and after an owner reset). ProtectedRoute blocks every other page until this succeeds.

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import AuthLayout from '../components/layout/AuthLayout';
import Button from '../components/ui/Button';
import PasswordField from '../components/ui/PasswordField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../service/api';

const schema = z.object({
  currentPassword: z.string().min(1, 'Enter your temporary password.'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password is too long (max 72).')
  .regex(/[A-Za-z]/, 'Include at least one letter.').regex(/\d/, 'Include at least one number.'),
  confirmPassword: z.string(),
})
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match.', path: ['confirmPassword'] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: 'Choose a different password.', path: ['newPassword'] });

type FormValues = z.infer<typeof schema>;

export default function ChangePassword() {
  const { changePassword, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (message) => { toast.success(message); navigate('/', { replace: true }); },
    onError: (err) => {
      const message = getErrorMessage(err);
      setError(/current/i.test(message) ? 'currentPassword' : 'root', { message });
    },
  });

  return (
    <AuthLayout title="Change your password" subtitle="Your account uses a temporary password. Set a new one to continue.">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
        <PasswordField label="Temporary password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <PasswordField label="New password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <PasswordField label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        {errors.root?.message && <p className="rounded-lg bg-danger-soft p-3 text-sm text-danger">{errors.root.message}</p>}
        <Button type="submit" loading={mutation.isPending} className="w-full">Update password</Button>
      </form>
      <button type="button" onClick={logout} className="mt-5 w-full text-center text-sm text-ink-muted hover:text-ink">Log out</button>
    </AuthLayout>
  );
}
