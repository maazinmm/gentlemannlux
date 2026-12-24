'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  LayoutDashboard,
  Layers,
  LogOut,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { BRAND_CONFIG } from '@/lib/brand';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Catalog & Stock', icon: Package },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/collections', label: 'Merchandising', icon: Layers },
  { href: '/admin/customers', label: 'Customers & Roles', icon: Users },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-noir-surfaceAlt text-noir-ink">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-shrink-0 flex-col border-r border-black/8 bg-white lg:flex">
        <div className="px-6 py-6 hairline-b">
          <Link href="/admin" className="text-[12px] font-semibold tracking-[0.22em] text-black">
            {BRAND_CONFIG.name}
          </Link>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-noir-muted">Enterprise Console</p>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                  active ? 'bg-black text-white' : 'text-noir-muted hover:bg-noir-surface hover:text-black'
                }`}
              >
                <item.icon className="h-4 w-4" strokeWidth={1.5} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-black/8 p-4 space-y-2">
          <div className="px-3 py-2">
            <p className="text-xs font-medium text-noir-ink line-clamp-1">{user?.name || 'Operator'}</p>
            <p className="text-[10px] uppercase tracking-[0.12em] text-noir-muted">{user?.role || 'STAFF'}</p>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-noir-muted hover:bg-noir-surface hover:text-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> View Storefront
          </Link>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-noir-muted hover:bg-noir-surface hover:text-black"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Admin Topbar */}
        <header className="flex items-center justify-between gap-2 overflow-x-auto border-b border-black/8 bg-white px-4 py-3 lg:hidden">
          <span className="text-[11px] font-semibold tracking-[0.18em] whitespace-nowrap">{BRAND_CONFIG.name}</span>
          <div className="flex items-center gap-1.5">
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium ${
                  pathname === item.href ? 'bg-black text-white' : 'bg-noir-surface text-noir-ink'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
