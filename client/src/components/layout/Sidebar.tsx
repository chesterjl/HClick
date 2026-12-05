// client/src/components/layout/Sidebar.tsx

import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ChartBarIcon, CubeIcon, BuildingsIcon, SquaresFourIcon, PackageIcon, ReceiptIcon,
  ShoppingCartIcon, TagIcon, CaretDownIcon, XIcon, type Icon, TrademarkIcon, UsersIcon,
  ArrowUUpLeftIcon,
  ClipboardTextIcon
} from '@phosphor-icons/react';

import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../service/types';
import { cn } from '../../utils/cn';
import { useQuery } from '@tanstack/react-query';
import { productService } from '../../service/productService';

interface NavChild {
  to: string;
  label: string;
  icon: Icon;
  roles?: Role[];
}

interface NavItem {
  to?: string;
  label: string;
  icon: Icon;
  roles?: Role[];
  children?: NavChild[];
}

const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: SquaresFourIcon },
  {
    label: 'Catalog',
    icon: PackageIcon,
    children: [
      { to: '/products', label: 'Products', icon: CubeIcon },
      { to: '/categories', label: 'Categories', icon: TagIcon },
      { to: '/brands', label: 'Brands', icon: TrademarkIcon },
    ],
  },
  { to: '/sales', label: 'Sales', icon: ShoppingCartIcon },
  { to: '/purchases', label: 'Purchases', icon: ReceiptIcon }, // preorders are for staff too
  { to: '/suppliers', label: 'Suppliers', icon: BuildingsIcon, roles: ['owner', 'manager'] },
  {
    label: 'Reports',
    icon: ChartBarIcon,
    roles: ['owner', 'manager'],
    children: [
      { to: '/reports/staff', label: 'Staff Report', icon: UsersIcon, roles: ['owner'] },
      { to: '/reports/inventory', label: 'Inventory Report', icon: PackageIcon },
      { to: '/reports/returns', label: 'Returned Products', icon: ArrowUUpLeftIcon },
    ],
  },
  { to: '/audit-log', label: 'Audit log', icon: ClipboardTextIcon, roles: ['owner'] },
  { to: '/users', label: 'Users', icon: UsersIcon, roles: ['owner'] },
];

const Count = ({ n }: { n: number }) =>
  n > 0 ? (
    <span className="ml-auto rounded-full bg-warning px-2 py-0.5 text-xs font-semibold text-white" title={`${n} low-stock product(s)`}>
      {n > 99 ? '99+' : n}
    </span>
  ) : null;

interface Props {
  open: boolean; // mobile drawer state; always visible on lg+
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: Props) {
  const { hasRole } = useAuth();
  const { data: low } = useQuery({
    queryKey: ['products', 'low-stock-count'],
    queryFn: () => productService.list({ page: 1, limit: 1, lowStock: true }),
    select: (r) => r.total,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const lowCount = low ?? 0;

  const location = useLocation();

  // Auto-open the dropdown if the current route matches a child item
  const [openDropdown, setOpenDropdown] = useState<string | null>(() => {
    const activeParent = NAV.find((item) =>
      item.children?.some((child) => child.to === location.pathname)
    );
    return activeParent ? activeParent.label : null;
  });

  const toggleDropdown = (label: string) => {
    setOpenDropdown(openDropdown === label ? null : label);
  };

  // Filter items and their children based on roles
  const filteredNav = NAV.reduce<NavItem[]>((acc, item) => {
    if (item.children) {
      const visibleChildren = item.children.filter(
        (child) => !child.roles || hasRole(...child.roles)
      );
      // Only include parent if it has visible children and passes parent role check (if any)
      if (visibleChildren.length > 0 && (!item.roles || hasRole(...item.roles))) {
        acc.push({ ...item, children: visibleChildren });
      }
    } else {
      if (!item.roles || hasRole(...item.roles)) {
        acc.push(item);
      }
    }
    return acc;
  }, []);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={onClose} />}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar text-sidebar-text transition-transform lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2 text-xl font-semibold text-white">
            <PackageIcon className="h-6 w-6 text-primary" />
            HClick
          </div>
          <button onClick={onClose} aria-label="Close menu" className="lg:hidden">
            <XIcon className="h-5 w-5 shrink-0" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {filteredNav.map((item) => {
            // Render Dropdown Parent
            if (item.children) {
              const isOpen = openDropdown === item.label;
              const isChildActive = item.children.some((child) => location.pathname === child.to);

              return (
                <div key={item.label} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleDropdown(item.label)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isChildActive ? 'bg-sidebar-hover text-white' : 'hover:bg-sidebar-hover hover:text-white'
                    )}>
                    <div className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </div>
                    <div className="flex items-center gap-2">
                      {!isOpen && item.label === 'Inventory' && <Count n={lowCount} />}
                      <CaretDownIcon className={cn('h-4 w-4 transition-transform duration-200', isOpen ? 'rotate-180' : '')} />
                    </div>
                  </button>

                  {/* Dropdown Children */}
                  {isOpen && (
                    <div className="ml-4 space-y-1 border-l border-sidebar-hover pl-2">
                      {item.children.map((child) => (
                        <NavLink
                          key={child.to}
                          to={child.to}
                          end={child.to === '/'}
                          onClick={onClose}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                              isActive ? 'bg-primary text-white' : 'hover:bg-sidebar-hover hover:text-white'
                            )}>
                          <child.icon className="h-4 w-4" />
                          {child.label}
                          {child.to === '/products' && <Count n={lowCount} />}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            // Render Standard Flat Item
            return (
              <NavLink
                key={item.to}
                to={item.to!}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive ? 'bg-primary text-white' : 'hover:bg-sidebar-hover hover:text-white'
                  )
                }
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
