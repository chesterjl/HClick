// client/src/components/layout/Topbar.tsx

import { Link } from 'react-router-dom';
import { ListIcon, MagnifyingGlassIcon, SignOutIcon } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';

export default function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const initial = user?.name.charAt(0).toUpperCase() ?? '?';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
      <button onClick={onMenuClick} aria-label="Open menu" className="text-ink-muted lg:hidden">
        <ListIcon className="h-6 w-6 shrink-0" />
      </button>

      <div className="ml-auto flex items-center gap-3">
        <Link to="/account" className="flex items-center gap-2" aria-label="Account">
          <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
            {initial}
          </span>
          <span className="hidden text-sm leading-tight sm:block">
            <span className="block font-medium">{user?.name}</span>
            <span className="block text-xs capitalize text-ink-muted">{user?.role}</span>
          </span>
        </Link>
        <button onClick={logout} aria-label="Log out" title="Log out" className="text-ink-muted hover:text-primary">
          <SignOutIcon className="h-5 w-5 shrink-0" />
        </button>
      </div>
    </header>
  );
}
