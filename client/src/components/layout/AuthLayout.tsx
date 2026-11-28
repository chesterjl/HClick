// client/src/components/layout/AuthLayout.tsx

import type { ReactNode } from 'react';
import { CheckCircleIcon, PackageIcon } from '@phosphor-icons/react';
import { asset } from '../../assets/asset';

const FEATURES = [
  'Track computer parts and stock levels',
  'Manage suppliers and purchases',
  'Record sales and view reports',
];

export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: branding + image */}
      <div className="relative hidden flex-col overflow-hidden bg-sidebar p-10 text-sidebar-text lg:flex">
        {/* soft glow for depth */}
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-info/20 blur-3xl" />

        <div className="relative flex items-center gap-2 text-2xl font-semibold text-white">
          <PackageIcon className="h-7 w-7 text-primary" weight="fill" />
          HClick
        </div>

        {/* Real image from assets — box hugs the image, no cropping, no letterbox */}
        <div className="relative my-auto w-full overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
          <img src={asset.page} alt="HClick Inventory Management" className="block h-auto w-full" />
        </div>

        <div className="relative">
          <p className="max-w-sm text-xl font-semibold text-white">Your computer parts inventory, in one place.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <CheckCircleIcon className="size-5 shrink-0 text-primary" weight="fill" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right: form card */}
      <div className="flex items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-sm">
          {/* logo only on mobile, where the left panel is hidden */}
          <div className="mb-6 flex items-center justify-center gap-2 text-2xl font-semibold lg:hidden">
            <PackageIcon className="h-7 w-7 text-primary" weight="fill" />
            HClick
          </div>
          <div className="rounded-2xl border border-line bg-surface p-8 shadow-card">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mb-6 mt-1 text-sm text-ink-muted">{subtitle}</p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}