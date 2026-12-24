'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function CartPage() {
  const { items, subtotalCents, updateQuantity, removeItem, promoCode, setPromoCode } = useCart();
  const { format, currency } = useCurrency();
  const [promoInput, setPromoInput] = useState(promoCode);
  const [discountCents, setDiscountCents] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoMessage('');
    const res = await fetch('/api/promos/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: promoInput,
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        currency,
      }),
    });
    const data = await res.json();
    if (data.quote?.appliedPromo) {
      setPromoCode(data.quote.appliedPromo.code);
      setDiscountCents(data.quote.discountCents);
      setPromoMessage(`Applied ${data.quote.appliedPromo.code} — ${data.quote.appliedPromo.description || 'Discount active'}`);
    } else {
      setDiscountCents(0);
      setPromoCode('');
      setPromoMessage(data.quote?.promoError || data.error || 'Promo code could not be applied.');
    }
  };

  if (items.length === 0) {
    return (
      <div className="editorial-container flex min-h-[65vh] flex-col items-center justify-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-noir-surface">
          <ShoppingBag className="h-6 w-6 text-noir-muted" strokeWidth={1.5} />
        </div>
        <h1 className="mt-6 text-3xl font-medium tracking-editorial">Your shopping bag is empty.</h1>
        <p className="mt-3 max-w-sm text-sm text-noir-muted">
          Discover sculptural Kente tailoring, Adire linen, and numbered Bogolan outerwear.
        </p>
        <Link href="/collections" className="btn-primary mt-8">
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="editorial-container py-12 sm:py-16">
      <p className="label-micro">Shopping Bag</p>
      <h1 className="mt-2 text-4xl font-medium tracking-editorial">Review your pieces.</h1>

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8 divide-y divide-black/8 border-t border-b border-black/8">
          {items.map((item) => (
            <div key={item.variantId} className="flex gap-6 py-7">
              <Link
                href={`/products/${item.productSlug}`}
                className="h-32 w-24 flex-shrink-0 overflow-hidden rounded-xl bg-noir-surface sm:h-40 sm:w-32"
              >
                {item.imageUrl && <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />}
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link href={`/products/${item.productSlug}`} className="text-base font-medium hover:underline">
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-xs text-noir-muted">
                      {item.color} · Size {item.size} · {item.sku}
                    </p>
                    {item.customMeasurementsJson && (
                      <span className="mt-2 inline-block rounded-full bg-noir-surface px-2.5 py-0.5 text-[10px] font-medium">
                        Bespoke measurements attached
                      </span>
                    )}
                  </div>
                  <p className="text-base font-medium">{format(item.unitPriceCents * item.quantity)}</p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-full border border-black/12">
                    <button onClick={() => updateQuantity(item.variantId, item.quantity - 1)} className="px-3 py-1.5 hover:opacity-60">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[28px] text-center text-xs font-medium">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.variantId, item.quantity + 1)} className="px-3 py-1.5 hover:opacity-60">
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.variantId)}
                    className="inline-flex items-center gap-1.5 text-xs text-noir-muted hover:text-black"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-20 rounded-3xl bg-noir-surfaceAlt p-7 hairline">
            <h2 className="text-lg font-medium tracking-tight">Order Summary</h2>

            <form onSubmit={handleApplyPromo} className="mt-5 flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Promo code (e.g. NOIR10)"
                className="input-editorial py-2 text-xs uppercase"
              />
              <button type="submit" className="btn-secondary px-4 py-2 text-xs">
                Apply
              </button>
            </form>
            {promoMessage && <p className="mt-2 text-xs text-noir-muted">{promoMessage}</p>}

            <dl className="mt-6 space-y-3 border-t border-black/8 pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-noir-muted">Subtotal</dt>
                <dd className="font-medium">{format(subtotalCents)}</dd>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-noir-muted">Privilege ({promoCode})</dt>
                  <dd className="font-medium">−{format(discountCents)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-noir-muted">Shipping</dt>
                <dd className="text-noir-muted">Calculated at checkout</dd>
              </div>
              <div className="flex justify-between border-t border-black/8 pt-4 text-base font-medium">
                <dt>Estimated Total</dt>
                <dd>{format(Math.max(0, subtotalCents - discountCents))}</dd>
              </div>
            </dl>

            <Link href="/checkout" className="btn-primary mt-7 w-full py-4 text-[14px]">
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <Link href="/collections" className="mt-4 block text-center text-xs text-noir-muted hover:text-black">
              Continue browsing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
