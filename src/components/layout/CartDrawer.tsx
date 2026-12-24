'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';

export function CartDrawer() {
  const { items, isOpen, closeDrawer, updateQuantity, removeItem, subtotalCents } = useCart();
  const { format } = useCurrency();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div className="fixed inset-0 bg-black/35 backdrop-blur-sm transition-opacity" onClick={closeDrawer} />

      <aside className="relative z-10 flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl animate-slide-in-right">
        <div className="flex items-center justify-between px-6 py-5 hairline-b">
          <div>
            <h2 className="text-[15px] font-medium tracking-tight text-noir-ink">Shopping Bag</h2>
            <p className="text-xs text-noir-muted">{items.reduce((s, i) => s + i.quantity, 0)} pieces</p>
          </div>
          <button
            onClick={closeDrawer}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-noir-surface"
            aria-label="Close bag"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-noir-surface">
              <ShoppingBag className="h-5 w-5 text-noir-muted" strokeWidth={1.5} />
            </div>
            <p className="mt-5 text-[15px] font-medium">Your bag is empty.</p>
            <p className="mt-2 text-xs text-noir-muted">Explore Kente tailoring, Adire linen, and limited textiles.</p>
            <Link href="/collections" onClick={closeDrawer} className="btn-primary mt-6">
              Explore Collection
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-black/6">
              {items.map((item) => (
                <div key={item.variantId} className="flex gap-4 py-4">
                  <Link
                    href={`/products/${item.productSlug}`}
                    onClick={closeDrawer}
                    className="h-24 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-noir-surface"
                  >
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="text-[13px] font-medium text-noir-ink line-clamp-1 hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-noir-muted">
                          {item.color} · {item.size}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(item.variantId)}
                        className="text-noir-subtle transition-colors hover:text-black"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-black/12">
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="px-2.5 py-1 text-noir-ink hover:opacity-60"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs font-medium">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          className="px-2.5 py-1 text-noir-ink hover:opacity-60"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-[13px] font-medium">
                        {format(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-black/8 bg-noir-surfaceAlt p-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-noir-muted">Subtotal</span>
                <span className="font-medium text-noir-ink">{format(subtotalCents)}</span>
              </div>
              <p className="mt-1.5 text-[11px] text-noir-muted">
                Complimentary standard shipping. Duties & promo codes calculated at checkout.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <Link href="/checkout" onClick={closeDrawer} className="btn-primary w-full">
                  Proceed to Checkout
                </Link>
                <Link href="/cart" onClick={closeDrawer} className="btn-secondary w-full">
                  View Full Bag
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
