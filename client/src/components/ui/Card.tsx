// client/src/components/ui/Card.tsx

import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export default function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-xl border border-line bg-surface p-5 shadow-card', className)} {...rest} />;
}
