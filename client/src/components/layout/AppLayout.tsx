// client/src/components/layout/AppLayout.tsx

import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { Suspense, useState } from 'react';
import Spinner from '../ui/Spinner';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        <main className="p-4 sm:p-6">
          <Suspense fallback={<Spinner className="mx-auto mt-12 size-7" />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
}
