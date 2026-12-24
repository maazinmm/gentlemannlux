'use client';

import Link from 'next/link';
import { BRAND_CONFIG, CURRENCY_LIST, CurrencyCode } from '@/lib/brand';
import { useCurrency } from '@/contexts/CurrencyContext';

export function Footer() {
  const { currency, setCurrency } = useCurrency();

  return (
    <footer className="hairline-t bg-noir-surface">
      <div className="editorial-container py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-[13px] font-semibold tracking-[0.22em] text-black">{BRAND_CONFIG.name}</p>
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-noir-muted">
              Architectural African luxury fashion uniting hand-loomed Kente, Adire linen, and Bogolan mudcloth with stark monochrome restraint.
            </p>
            <p className="mt-5 text-[11px] tracking-[0.14em] uppercase text-noir-subtle">
              {BRAND_CONFIG.studios.join('  ·  ')}
            </p>
          </div>

          <div>
            <p className="label-micro">Catalog</p>
            <ul className="mt-4 space-y-2.5 text-[13px] text-noir-muted">
              <li><Link href="/collections" className="hover:text-black">All Pieces</Link></li>
              <li><Link href="/collections?category=ready-to-wear" className="hover:text-black">Ready-to-Wear</Link></li>
              <li><Link href="/collections?category=bespoke" className="hover:text-black">Bespoke Tailoring</Link></li>
              <li><Link href="/collections?category=textiles" className="hover:text-black">Heritage Textiles</Link></li>
              <li><Link href="/collections?category=accessories" className="hover:text-black">Objects & Leather</Link></li>
            </ul>
          </div>

          <div>
            <p className="label-micro">Client Care</p>
            <ul className="mt-4 space-y-2.5 text-[13px] text-noir-muted">
              <li><Link href="/account" className="hover:text-black">My Account</Link></li>
              <li><Link href="/cart" className="hover:text-black">Shopping Bag</Link></li>
              <li><Link href="/auth/login" className="hover:text-black">Sign In</Link></li>
              <li><Link href="/auth/signup" className="hover:text-black">Create Account</Link></li>
              <li><Link href="/admin" className="hover:text-black">Atelier Console</Link></li>
            </ul>
          </div>

          <div>
            <p className="label-micro">Region & Currency</p>
            <select
              aria-label="Footer currency selector"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="mt-4 w-full rounded-lg border border-black/12 bg-white px-3 py-2 text-[13px] text-noir-ink focus:border-black focus:outline-none"
            >
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — {c.name}
                </option>
              ))}
            </select>
            <p className="mt-4 text-[11px] leading-relaxed text-noir-subtle">
              Worldwide DHL Express. Duties calculated transparently at checkout.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-black/8 pt-8 text-[11px] text-noir-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.</p>
          <p>{BRAND_CONFIG.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
}
