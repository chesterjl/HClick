// client/src/components/users/CredentialsPanel.tsx

import { CopyIcon } from '@phosphor-icons/react';
import Button from '../ui/Button';
import { useToast } from '../../context/ToastContext';

// Shown once, right after creating an account or resetting a password. The parent drops the password from state on close.
export default function CredentialsPanel({ name, email, password, onDone }: { name: string; email: string; password: string; onDone: () => void }) {
  const toast = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Name: ${name}\nEmail: ${email}\nTemporary password: ${password}`);
      toast.success('Credentials copied.');
    } catch {
      toast.error('Could not copy. Select and copy the text manually.');
    }
  };

  return (
    <div className="space-y-4">
      <dl className="space-y-2 rounded-lg bg-canvas p-4 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-ink-muted">Email</dt><dd className="font-medium">{email}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-ink-muted">Temporary password</dt><dd className="select-all font-mono font-medium">{password}</dd></div>
      </dl>
      <p className="rounded-lg bg-warning/15 p-3 text-sm text-ink">
        This is the only time the password is shown. {name.split(' ')[0]} must change it on first login.
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={copy}><CopyIcon className="h-4 w-4 shrink-0" /> Copy credentials</Button>
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}
