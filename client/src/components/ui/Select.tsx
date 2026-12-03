// client/src/components/ui/Select.tsx
import { useId, type SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export default function Select({ label, error, className, id, children, ...rest }: Props) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={selectId} className="text-sm font-medium">{label}</label>}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        className={cn(
          'h-10 w-full rounded-lg border bg-surface px-3 text-sm focus:border-info focus:outline-none transition-colors focus:ring-2 focus:ring-info/20 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted',
          error ? 'border-danger' : 'border-line',
          className
        )}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}