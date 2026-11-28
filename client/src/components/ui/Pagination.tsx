// client/src/components/ui/Pagination.tsx

import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import Button from './Button';

interface Props {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, total, onChange }: Props) {
  if (total === 0) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm text-ink-muted">
      <span>{total} items · Page {page} of {Math.max(totalPages, 1)}</span>
      <div className="flex gap-2">
        <Button variant="secondary" className="h-9 px-3" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
          <CaretLeftIcon className="h-4 w-4 shrink-0" />
        </Button>
        <Button variant="secondary" className="h-9 px-3" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
          <CaretRightIcon className="h-4 w-4 shrink-0" />
        </Button>
      </div>
    </div>
  );
}
