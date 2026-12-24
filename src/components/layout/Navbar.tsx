'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Search, ShoppingBag, User, X, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG, CURRENCY_LIST, CurrencyCode } from '@/lib/brand';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';

export function Navbar() {
  const router = useRouter();
  const { user } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const { currency, setCurrency } = useCurrency();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ id: string; slug: string; name: string; fabricOrigin: string }>>([]);

  useEffect(() => {
    if (!searchOpen || query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(query.trim())}&limit=5`);
        const data = await res.json();
        setSuggestions(data.items || []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    router.push(`/collections?q=${encodeURIComponent(query.trim())}`);
  };

  const navLinks = [
    { href: '/collections', label: 'All Pieces' },
    { href: '/collections?category=ready-to-wear', label: 'Ready-to-Wear' },
    { href: '/collections?category=bespoke', label: 'Bespoke' },
    { href: '/collections?category=textiles', label: 'Textiles' },
    { href: '/collections?category=footwear', label: 'Footwear' },
    { href: '/collections?category=accessories', label: 'Accessories' },
  ];

  return (
    <header className="sticky top-0 z-40 glass-nav hairline-b">
      <div className="editorial-container flex h-14 items-center justify-between gap-4">
        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-4 w-4" strokeWidth={1.5} /> : <Menu className="h-4 w-4" strokeWidth={1.5} />}
        </button>

        {/* Brand Wordmark */}
        <Link
          href="/"
          className="whitespace-nowrap text-[13px] font-semibold tracking-[0.22em] text-black transition-opacity hover:opacity-70"
        >
          {BRAND_CONFIG.name}
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[12px] font-normal tracking-[0.01em] text-noir-ink/80 transition-colors hover:text-black"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right Utilities */}
        <div className="flex items-center gap-2 sm:gap-3">
          <select
            aria-label="Display currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="hidden cursor-pointer bg-transparent text-[11px] font-medium tracking-[0.08em] text-noir-muted focus:outline-none sm:block"
          >
            {CURRENCY_LIST.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>

          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-noir-ink transition-colors hover:bg-black/5"
            aria-label="Search catalog"
          >
            <Search className="h-[16px] w-[16px]" strokeWidth={1.5} />
          </button>

          {(user?.role === 'ADMIN' || user?.role === 'STAFF') && (
            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-full border border-black/15 px-2.5 py-1 text-[11px] font-medium text-black transition-colors hover:bg-black hover:text-white sm:inline-flex"
              title="Enterprise Admin Dashboard"
            >
              <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
              Admin
            </Link>
          )}

          <Link
            href={user ? '/account' : '/auth/login'}
            className="flex h-8 w-8 items-center justify-center rounded-full text-noir-ink transition-colors hover:bg-black/5"
            aria-label={user ? 'Account' : 'Sign in'}
          >
            <User className="h-[16px] w-[16px]" strokeWidth={1.5} />
          </Link>

          <button
            onClick={openDrawer}
            className="relative flex h-8 w-8 items-center justify-center rounded-full text-noir-ink transition-colors hover:bg-black/5"
            aria-label="Open shopping bag"
          >
            <ShoppingBag className="h-[16px] w-[16px]" strokeWidth={1.5} />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-black px-1 text-[10px] font-medium text-white">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="hairline-t bg-white/95 backdrop-blur-xl animate-fade-in">
          <div className="editorial-container py-5">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="absolute left-0 h-4 w-4 text-noir-muted" strokeWidth={1.5} />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Kente, Adire, Bogolan, bespoke suits..."
                className="w-full bg-transparent py-2 pl-7 pr-10 text-[16px] font-normal text-noir-ink placeholder:text-noir-subtle focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="absolute right-0 text-xs text-noir-muted hover:text-black"
              >
                Close
              </button>
            </form>
            {suggestions.length > 0 && (
              <div className="mt-4 divide-y divide-black/5 border-t border-black/5">
                {suggestions.map((s) => (
                  <Link
                    key={s.id}
                    href={`/products/${s.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between py-3 text-sm transition-colors hover:text-noir-muted"
                  >
                    <span className="font-medium text-noir-ink">{s.name}</span>
                    <span className="text-xs text-noir-muted">{s.fabricOrigin}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="hairline-t bg-white lg:hidden">
          <nav className="editorial-container flex flex-col divide-y divide-black/5 py-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-3 text-[15px] font-medium text-noir-ink"
              >
                {link.label}
              </Link>
            ))}
            <div className="flex items-center justify-between pt-4">
              <span className="text-xs text-noir-muted">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="rounded-lg border border-black/15 px-2 py-1 text-xs"
              >
                {CURRENCY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.symbol}
                  </option>
                ))}
              </select>
            </div>
            {(user?.role === 'ADMIN' || user?.role === 'STAFF') && (
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="pt-4 text-sm font-medium">
                Admin Dashboard →
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
