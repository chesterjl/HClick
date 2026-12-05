// client/src/components/ui/PhoneField.tsx
import { useId } from 'react';
import { cn } from '../../utils/cn';
import { toPhoneInput } from '../../utils/validators';

interface Props { label: string; value: string; onChange: (digits: string) => void; error?: string }

export default function PhoneField({ label, value, onChange, error }: Props) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div className={cn(
        'flex h-10 overflow-hidden rounded-lg border bg-surface text-sm transition-colors focus-within:border-info focus-within:ring-2 focus-within:ring-info/20',
        error ? 'border-danger' : 'border-line'
      )}>
        <span className="flex select-none items-center border-r border-line bg-canvas px-3 text-ink-muted">+63</span>
        <input id={id} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="9XX XXX XXXX"
          aria-invalid={Boolean(error)} value={value} onChange={(e) => onChange(toPhoneInput(e.target.value))}
          className="w-full bg-transparent px-3 placeholder:text-ink-muted/70 focus:outline-none" />
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}