// client/src/components/ui/Button.tsx

import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import Spinner from './Spinner';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover shadow-sm',
  secondary: 'border border-line bg-surface text-ink hover:bg-canvas shadow-sm',
  ghost: 'text-ink-muted hover:bg-canvas hover:text-ink',
  danger: 'bg-danger text-white hover:opacity-90',
};

export default function Button({ variant = 'primary', loading, disabled, className, children, ...rest }: Props) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        className
      )}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4 shrink-0 text-current" />}
      {children}
    </button>
  );
}