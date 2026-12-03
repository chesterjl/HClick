// client/src/components/ui/Dropdown.tsx
import { useEffect, useId, useRef, useState } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { cn } from '../../utils/cn';

export interface DropdownOption { value: string; label: string; disabled?: boolean }

interface Props {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  placeholder?: string;
  searchable?: boolean; // default: only when there are more than 8 options
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

// Custom select that always opens right below the field and scrolls inside itself.
// Uses `fixed` so a modal's overflow can't clip it. An option with value '' acts as a "none" choice.
export default function Dropdown({
  options, value, onChange, label, error, placeholder = 'Select', searchable, disabled, className, 'aria-label': ariaLabel,
}: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0, maxHeight: 280 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const showSearch = searchable ?? options.length > 8;
  const selected = options.find((o) => o.value === value);
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;

  const toggle = () => {
    if (open) return setOpen(false);
    const r = btnRef.current!.getBoundingClientRect();
    setPos({ top: r.bottom + 4, left: r.left, width: r.width, maxHeight: Math.max(160, Math.min(320, window.innerHeight - r.bottom - 16)) });
    setQuery('');
    setOpen(true);
  };

  // Close on outside click, resize, or scrolling anything except the list itself
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false);
    };
    const onScroll = (e: Event) => { if (!panelRef.current?.contains(e.target as Node)) setOpen(false); };
    const onResize = () => setOpen(false);
    document.addEventListener('mousedown', outside);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', outside);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <div
      className={cn('space-y-1.5', className)}
      // Escape closes only the dropdown, not the modal behind it
      onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); setOpen(false); btnRef.current?.focus(); } }}
    >
      {label && <label htmlFor={id} className="text-sm font-medium">{label}</label>}
      <button ref={btnRef} id={id} type="button" disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox"
        aria-expanded={open} aria-invalid={Boolean(error)} onClick={toggle}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-left text-sm transition-colors focus:border-info focus:outline-none focus:ring-2 focus:ring-info/20 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted',
          error ? 'border-danger' : open ? 'border-info' : 'border-line'
        )}>
        <span className={cn('truncate', (!selected || selected.value === '') && 'text-ink-muted')}>{selected?.label ?? placeholder}</span>
        <CaretDownIcon className="h-4 w-4 shrink-0 text-ink-muted" />
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}

      {open && (
        <div ref={panelRef} style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          className="fixed z-[60] flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          {showSearch && (
            <input autoFocus type="search" placeholder="Search" aria-label="Search options" value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 w-full shrink-0 border-b border-line bg-surface px-3 text-sm focus:outline-none" />
          )}
          <ul role="listbox" className="overflow-y-auto py-1">
            {shown.length === 0 && <li className="px-3 py-3 text-sm text-ink-muted">Nothing found.</li>}
            {shown.map((o) => (
              <li key={o.value} role="option" aria-selected={o.value === value} aria-disabled={o.disabled}
                onClick={() => { if (o.disabled) return; onChange(o.value); setOpen(false); }}
                className={cn('px-3 py-2 text-sm',
                  o.disabled ? 'cursor-not-allowed text-ink-muted/50' : 'cursor-pointer hover:bg-canvas',
                  o.value === value && 'bg-primary-soft font-medium')}>
                {o.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}