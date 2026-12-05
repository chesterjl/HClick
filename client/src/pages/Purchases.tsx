// client/src/pages/Purchases.tsx
// Preorders and Purchases: owner + staff. 

import { useState } from 'react';
import Preorders from '../components/purchases/Preorders';
import PurchaseRecords from '../components/purchases/PurchaseRecords';
import { cn } from '../utils/cn';
import { useAuth } from '../context/AuthContext';

type Tab = 'preorders' | 'records';

export default function Purchases() {
  const { hasRole } = useAuth();
  const [tab, setTab] = useState<Tab>('preorders');

  const tabs: { id: Tab; label: string }[] = [
    { id: 'preorders', label: 'Preorders' },
    ...(hasRole('owner', 'manager') ? [{ id: 'records' as Tab, label: 'Purchase records' }] : []),
  ];
  
  return (
    <>
      {tabs.length > 1 && (
        <div role="tablist" className="mb-4 inline-flex rounded-lg border border-line bg-surface p-1">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cn('rounded-md px-4 py-1.5 text-sm font-medium transition-colors', tab === t.id ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink')}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {tab === 'preorders' ? <Preorders /> : <PurchaseRecords />}
    </>
  );
}