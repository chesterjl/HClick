// client/src/components/ui/Table.tsx

import type { ReactNode } from 'react';
import Spinner from './Spinner';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

interface Props<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
}

// Handles loading / error / empty states so every page behaves the same
export default function Table<T>({ 
  columns, 
  data, 
  rowKey, 
  loading, 
  error, 
  emptyMessage = 'Nothing here yet.' 
}: Props<T>) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner className="h-7 w-7" />
      </div>
    );
  }
  if (error) return <p className="rounded-lg bg-danger-soft p-4 text-sm text-danger">{error}</p>;
  if (data.length === 0) return <p className="py-12 text-center text-sm text-ink-muted">{emptyMessage}</p>;

  return (
    <>
      {/* Mobile: one card per row */}
      <div className="space-y-3 md:hidden print:hidden">
        {data.map((row) => (
          <div key={rowKey(row)} className="rounded-lg border border-line p-3">
            <dl className="space-y-2 text-sm">
              {columns.map((c) => (
                <div key={c.header} className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-ink-muted">{c.header}</dt>
                  <dd className="min-w-0 text-right">{c.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {/* Tablet/desktop: existing table */}
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[560px] text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-ink-muted">
              {columns.map((c) => (
                <th key={c.header} className={`px-3 py-2.5 font-semibold ${c.className ?? ''}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={rowKey(row)} className="border-b border-line/60 last:border-0 hover:bg-canvas/60">
                {columns.map((c) => (
                  <td key={c.header} className={`px-3 py-3 ${c.className ?? ''}`}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}