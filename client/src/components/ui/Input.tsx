// client/src/components/ui/Input.tsx

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  adornment?: ReactNode; // e.g. a show/hide button inside the field
}

const Input = forwardRef<HTMLInputElement, Props>(({ label, error, adornment, className, id, ...rest }, ref) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-10 w-full rounded-lg border bg-surface px-3 text-sm placeholder:text-ink-muted/70 focus:border-info focus:outline-none transition-colors focus:ring-2 focus:ring-info/20 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted',
            error ? 'border-danger' : 'border-line',
            adornment ? 'pr-10' : false,
            className
          )}
          {...rest}
        />
        {adornment && <div className="absolute inset-y-0 right-0 flex items-center pr-2">{adornment}</div>}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
});
Input.displayName = 'Input';

export default Input;