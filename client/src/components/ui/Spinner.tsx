// client/src/components/ui/Spinner.tsx

import { SpinnerIcon } from '@phosphor-icons/react';
import { cn } from '../../utils/cn';

export default function Spinner({ className }: { className?: string }) {
  return (
    <SpinnerIcon 
      className={cn('h-5 w-5 animate-spin', className)} 
      aria-label="Loading" 
    />
  );
}