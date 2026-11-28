// client/src/components/users/TempPasswordFields.tsx

import type { UseFormRegisterReturn } from 'react-hook-form';
import Button from '../ui/Button';
import PasswordField from '../ui/PasswordField';

interface Props {
  passwordProps: UseFormRegisterReturn;
  confirmProps: UseFormRegisterReturn;
  passwordError?: string;
  confirmError?: string;
  onGenerate: () => void;
}

// Password + confirm + "Generate" shared by the create-account and reset-password forms
export default function TempPasswordFields({ passwordProps, confirmProps, passwordError, confirmError, onGenerate }: Props) {
  return (
    <div className="space-y-4">
      <PasswordField label="Temporary password" autoComplete="new-password" error={passwordError} {...passwordProps} />
      <PasswordField label="Confirm password" autoComplete="new-password" error={confirmError} {...confirmProps} />
      <Button type="button" variant="secondary" className="h-9" onClick={onGenerate}>Generate secure password</Button>
    </div>
  );
}
