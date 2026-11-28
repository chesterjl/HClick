// client/src/components/ui/PasswordField.tsx

import { forwardRef, useState, type ComponentProps } from 'react';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import Input from './Input';

type Props = Omit<ComponentProps<typeof Input>, 'type' | 'adornment'>;

// Input with a show/hide toggle. Works with react-hook-form's register() (forwards the ref).
const PasswordField = forwardRef<HTMLInputElement, Props>((props, ref) => {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      ref={ref}
      {...props}
      type={visible ? 'text' : 'password'}
      adornment={
        <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'}
          className="grid size-7 place-items-center rounded text-ink-muted hover:text-ink">
          {visible ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
        </button>
      }
    />
  );
});
PasswordField.displayName = 'PasswordField';

export default PasswordField;
