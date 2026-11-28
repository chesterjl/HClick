// client/src/components/ui/Badge.tsx

import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Tone = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-info-soft text-info',
  neutral: 'bg-canvas text-ink-muted',
};

export default function Badge({ tone = 'neutral', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={cn('inline-block rounded-full px-2 py-0.5 text-xs font-medium', tones[tone], className)}>{children}</span>;
}
