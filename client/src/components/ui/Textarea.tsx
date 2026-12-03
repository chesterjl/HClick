// client/src/components/ui/Textarea.tsx
import { useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export default function Textarea({ label, error, className, id, ...rest }: Props) {
  const autoId = useId();
  const areaId = id ?? autoId;
  return (
    <div className="space-y-1.5">
      <label htmlFor={areaId} className="text-sm font-medium">{label}</label>
      <textarea
        id={areaId}
        rows={3}
        className={cn(
          'w-full rounded-lg border bg-surface px-3 py-2 text-sm focus:border-info focus:outline-none transition-colors focus:ring-2 focus:ring-info/20 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted resize-y',
          error ? 'border-danger' : 'border-line',
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}