// client/src/components/ui/PageHeader.tsx

import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  action?: ReactNode; // e.g. an "Add product" button
}

export default function PageHeader({ title, description, action }: Props) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
