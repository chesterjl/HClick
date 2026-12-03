// client/src/components/users/CreateAccountModal.tsx

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import CredentialsPanel from './CredentialsPanel';
import TempPasswordFields from './TempPasswordFields';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../service/api';
import { userService } from '../../service/userService';
import { generatePassword } from '../../utils/password';
import { NAME_ERROR, NAME_REGEX } from '../../utils/validators';

// Same rules as the backend zod schema (the server stays the source of truth)
const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100).regex(NAME_REGEX, NAME_ERROR),
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password is too long (max 72).')
  .regex(/[A-Za-z]/, 'Include at least one letter.').regex(/\d/, 'Include at least one number.'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match.', path: ['confirmPassword'] });

type FormValues = z.infer<typeof schema>;
const EMPTY: FormValues = { name: '', email: '', password: '', confirmPassword: '' };

export default function CreateAccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [created, setCreated] = useState<{ name: string; email: string; password: string } | null>(null);

  const { register, handleSubmit, reset, setValue, setError, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (open) { reset(EMPTY); setCreated(null); }
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: userService.create,
    onSuccess: (res, vars) => {
      toast.success(res.message);
      setCreated({ name: vars.name, email: vars.email, password: vars.password });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => {
      const message = getErrorMessage(err);
      if (/email/i.test(message)) setError('email', { message });
      else setError('root', { message });
    },
  });

  const generate = () => {
    const pw = generatePassword();
    setValue('password', pw, { shouldValidate: true });
    setValue('confirmPassword', pw, { shouldValidate: true });
  };

  return (
    <Modal open={open} onClose={onClose} title={created ? 'Account created' : 'Create staff account'}>
      {created ? (
        <CredentialsPanel {...created} onDone={onClose} />
      ) : (
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
          <Input label="Full name" autoComplete="off" error={errors.name?.message} {...register('name')} />
          <Input label="Email" type="email" autoComplete="off" error={errors.email?.message} {...register('email')} />
          <TempPasswordFields
            passwordProps={register('password')} confirmProps={register('confirmPassword')}
            passwordError={errors.password?.message} confirmError={errors.confirmPassword?.message} onGenerate={generate}
          />
          <p className="text-xs text-ink-muted">Staff must change this password on first login.</p>
          {errors.root?.message && <p className="rounded-lg bg-danger-soft p-3 text-sm text-danger">{errors.root.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={mutation.isPending}>Create account</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
