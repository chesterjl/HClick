// client/src/components/users/ResetPasswordModal.tsx

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import CredentialsPanel from './CredentialsPanel';
import TempPasswordFields from './TempPasswordFields';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { userService } from '../../service/userService';
import type { User } from '../../service/types';
import { generatePassword } from '../../utils/password';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password is too long (max 72).')
  .regex(/[A-Za-z]/, 'Include at least one letter.').regex(/\d/, 'Include at least one number.'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match.', path: ['confirmPassword'] });

type FormValues = z.infer<typeof schema>;
const EMPTY: FormValues = { password: '', confirmPassword: '' };

export default function ResetPasswordModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [done, setDone] = useState<string | null>(null); // the temporary password, shown once

  const { register, handleSubmit, reset, setValue, setError, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (user) { reset(EMPTY); setDone(null); }
  }, [user, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => userService.resetPassword(user!._id, values),
    onSuccess: (res, vars) => {
      toast.success(res.message);
      setDone(vars.password);
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => setError('root', { message: getErrorMessage(err) }),
  });

  const generate = () => {
    const pw = generatePassword();
    setValue('password', pw, { shouldValidate: true });
    setValue('confirmPassword', pw, { shouldValidate: true });
  };

  return (
    <Modal open={Boolean(user)} onClose={onClose} title={done ? 'Password reset' : 'Reset password'}>
      {user && done ? (
        <CredentialsPanel name={user.name} email={user.email} password={done} onDone={onClose} />
      ) : (
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
          <p className="text-sm text-ink-muted">
            Set a new temporary password for <span className="font-medium text-ink">{user?.name}</span>. Their current sessions will be signed out and they must change it on next login.
          </p>
          <TempPasswordFields
            passwordProps={register('password')} confirmProps={register('confirmPassword')}
            passwordError={errors.password?.message} confirmError={errors.confirmPassword?.message} onGenerate={generate}
          />
          {errors.root?.message && <p className="rounded-lg bg-danger-soft p-3 text-sm text-danger">{errors.root.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={mutation.isPending}>Reset password</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
