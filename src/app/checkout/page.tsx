'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Lock, ShieldCheck, Truck } from 'lucide-react';
import { COUNTRIES, SHIPPING_METHODS } from '@/lib/brand';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, promoCode, setPromoCode, clearCart } = useCart();
  const { user } = useAuth();
  const { currency, format } = useCurrency();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState(user?.email || '');
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'Ghana',
  });
  const [shippingMethod, setShippingMethod] = useState<'STANDARD' | 'EXPRESS' | 'DHL_WORLDWIDE'>('STANDARD');
  const [paymentProvider, setPaymentProvider] = useState<'STRIPE' | 'PAYSTACK' | 'FLUTTERWAVE'>('STRIPE');
  const [orderNotes, setOrderNotes] = useState('');
  const [promoInput, setPromoInput] = useState(promoCode);

  const [quote, setQuote] = useState<{
    subtotalCents: number;
    discountCents: number;
    shippingCents: number;
    taxDutyCents: number;
    totalCents: number;
    promoError: string | null;
    appliedPromo: { code: string } | null;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setEmail((e) => e || user.email);
      setAddress((a) => ({ ...a, fullName: a.fullName || user.name, phone: a.phone || user.phone || '' }));
      // Preload default saved address if present
      fetch('/api/addresses')
        .then((r) => r.json())
        .then((data) => {
          const def = data.addresses?.[0];
          if (def) {
            setAddress((prev) =>
              prev.line1
                ? prev
                : {
                    fullName: def.fullName,
                    phone: def.phone,
                    line1: def.line1,
                    line2: def.line2 || '',
                    city: def.city,
                    state: def.state || '',
                    postalCode: def.postalCode || '',
                    country: def.country,
                  }
            );
          }
        })
        .catch(() => {});
    }
  }, [user]);

  // Live authoritative server quote
  useEffect(() => {
    if (!items.length) return;
    fetch('/api/promos/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: promoCode,
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        shippingMethod,
        country: address.country,
        currency,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.quote) setQuote(d.quote);
      })
      .catch(() => {});
  }, [items, promoCode, shippingMethod, address.country, currency]);

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
            customMeasurementsJson: i.customMeasurementsJson ?? null,
          })),
          shippingAddress: address,
          shippingMethod,
          paymentProvider,
          currency,
          promoCode: promoCode || null,
          orderNotes: orderNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed.');
      await clearCart();
      router.push(`/checkout/confirmation/${data.order.orderNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="editorial-container flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <h1 className="text-3xl font-medium tracking-editorial">No items ready for checkout.</h1>
        <Link href="/collections" className="btn-primary mt-6">
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="editorial-container py-12 sm:py-16">
      <div className="mb-10 flex flex-col justify-between gap-4 border-b border-black/8 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="label-micro">Secure Checkout</p>
          <h1 className="mt-2 text-3xl font-medium tracking-editorial sm:text-4xl">Complete your acquisition.</h1>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {[1, 2, 3].map((s) => (
            <button
              key={s}
              onClick={() => s < step && setStep(s as 1 | 2 | 3)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                step === s ? 'bg-black text-white' : step > s ? 'bg-noir-surface text-black' : 'text-noir-subtle'
              }`}
            >
              {step > s ? <Check className="h-3 w-3" /> : s}
              <span>{s === 1 ? 'Shipping' : s === 2 ? 'Delivery' : 'Payment'}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Shipping Address */}
          <div className={`rounded-3xl border p-7 ${step === 1 ? 'border-black bg-white' : 'border-black/8 bg-noir-surfaceAlt'}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">1. Contact & Shipping Address</h2>
              {step > 1 && (
                <button onClick={() => setStep(1)} className="text-xs underline">
                  Edit
                </button>
              )}
            </div>

            {step === 1 ? (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs text-noir-muted">Email for receipt & tracking</label>
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-editorial mt-1" />
                </div>
                <div>
                  <label className="text-xs text-noir-muted">Full Name</label>
                  <input required value={address.fullName} onChange={(e) => setAddress({ ...address, fullName: e.target.value })} className="input-editorial mt-1" />
                </div>
                <div>
                  <label className="text-xs text-noir-muted">Phone</label>
                  <input required value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className="input-editorial mt-1" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-noir-muted">Address Line 1</label>
                  <input required value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} className="input-editorial mt-1" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-noir-muted">Apartment / Studio (Optional)</label>
                  <input value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })} className="input-editorial mt-1" />
                </div>
                <div>
                  <label className="text-xs text-noir-muted">City</label>
                  <input required value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="input-editorial mt-1" />
                </div>
                <div>
                  <label className="text-xs text-noir-muted">Postal Code</label>
                  <input value={address.postalCode} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} className="input-editorial mt-1" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-noir-muted">Country / Region</label>
                  <select value={address.country} onChange={(e) => setAddress({ ...address, country: e.target.value })} className="input-editorial mt-1">
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 pt-2">
                  <button
                    type="button"
                    disabled={!email || !address.fullName || !address.phone || !address.line1 || !address.city}
                    onClick={() => setStep(2)}
                    className="btn-primary w-full py-3.5"
                  >
                    Continue to Delivery Method
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-noir-muted">
                {address.fullName} · {address.line1}, {address.city}, {address.country}
              </p>
            )}
          </div>

          {/* Step 2: Shipping Method */}
          <div className={`rounded-3xl border p-7 ${step === 2 ? 'border-black bg-white' : 'border-black/8 bg-noir-surfaceAlt'}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium flex items-center gap-2">
                <Truck className="h-4 w-4" strokeWidth={1.5} /> 2. Delivery Method
              </h2>
              {step > 2 && (
                <button onClick={() => setStep(2)} className="text-xs underline">
                  Edit
                </button>
              )}
            </div>

            {step === 2 && (
              <div className="mt-5 space-y-3">
                {SHIPPING_METHODS.map((m) => (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition-colors ${
                      shippingMethod === m.id ? 'border-black bg-noir-surfaceAlt' : 'border-black/10 hover:border-black/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        checked={shippingMethod === m.id}
                        onChange={() => setShippingMethod(m.id)}
                        className="mt-1 accent-black"
                      />
                      <div>
                        <p className="text-sm font-medium">{m.name}</p>
                        <p className="text-xs text-noir-muted">{m.carrier} · {m.eta}</p>
                        <p className="mt-0.5 text-[11px] text-noir-subtle">{m.description}</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium">
                      {m.baseCentsUSD === 0 ? 'Free' : format(m.baseCentsUSD)}
                    </span>
                  </label>
                ))}
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Optional tailoring notes or delivery instructions..."
                  className="input-editorial mt-3 text-xs"
                />
                <button onClick={() => setStep(3)} className="btn-primary w-full py-3.5">
                  Continue to Payment
                </button>
              </div>
            )}
          </div>

          {/* Step 3: Payment Provider */}
          <div className={`rounded-3xl border p-7 ${step === 3 ? 'border-black bg-white' : 'border-black/8 bg-noir-surfaceAlt'}`}>
            <h2 className="text-lg font-medium flex items-center gap-2">
              <Lock className="h-4 w-4" strokeWidth={1.5} /> 3. Payment Method
            </h2>

            {step === 3 && (
              <div className="mt-5 space-y-3">
                {[
                  { id: 'STRIPE', title: 'Stripe — Card / Apple Pay', desc: 'Visa, Mastercard, Amex & express wallets (International).' },
                  { id: 'PAYSTACK', title: 'Paystack — Regional Africa', desc: 'Ghana, Nigeria, Kenya & South Africa cards, MoMo, and bank transfer.' },
                  { id: 'FLUTTERWAVE', title: 'Flutterwave — Pan-African', desc: 'Mobile money, USSD, and African card rails.' },
                ].map((gw) => (
                  <label
                    key={gw.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
                      paymentProvider === gw.id ? 'border-black bg-noir-surfaceAlt' : 'border-black/10'
                    }`}
                  >
                    <input
                      type="radio"
                      checked={paymentProvider === gw.id}
                      onChange={() => setPaymentProvider(gw.id as 'STRIPE' | 'PAYSTACK' | 'FLUTTERWAVE')}
                      className="mt-1 accent-black"
                    />
                    <div>
                      <p className="text-sm font-medium">{gw.title}</p>
                      <p className="text-xs text-noir-muted">{gw.desc}</p>
                    </div>
                  </label>
                ))}

                <div className="rounded-xl bg-noir-surface p-3.5 text-[11px] leading-relaxed text-noir-muted">
                  <ShieldCheck className="mb-1 inline h-3.5 w-3.5 mr-1 text-black" />
                  Server-side pricing & atomic stock reservation are enforced. When live gateway keys are not set in `.env`, this checkout runs in verified sandbox authorization mode so your full order lifecycle completes cleanly.
                </div>

                {error && <p className="rounded-xl border border-black bg-white p-3 text-xs font-medium">{error}</p>}

                <button
                  onClick={handlePlaceOrder}
                  disabled={submitting}
                  className="btn-primary w-full py-4 text-[14px]"
                >
                  {submitting
                    ? 'Authorizing & Reserving Inventory...'
                    : `Place Order · ${quote ? format(quote.totalCents) : ''}`}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-5">
          <div className="sticky top-20 rounded-3xl bg-noir-surfaceAlt p-7 hairline">
            <p className="label-micro">Bag Summary</p>
            <div className="mt-5 divide-y divide-black/6 max-h-[320px] overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.variantId} className="flex items-center gap-3 py-3">
                  <div className="h-16 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-white">
                    {item.imageUrl && <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium line-clamp-1">{item.productName}</p>
                    <p className="text-[11px] text-noir-muted">{item.color} · {item.size} · ×{item.quantity}</p>
                  </div>
                  <span className="text-xs font-medium">{format(item.unitPriceCents * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex gap-2 border-t border-black/8 pt-5">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Promo code"
                className="input-editorial py-2 text-xs uppercase"
              />
              <button onClick={() => setPromoCode(promoInput)} className="btn-secondary px-4 py-2 text-xs">
                Apply
              </button>
            </div>
            {quote?.promoError && <p className="mt-2 text-[11px] text-noir-muted">{quote.promoError}</p>}

            {quote && (
              <dl className="mt-5 space-y-2.5 border-t border-black/8 pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-noir-muted">Subtotal</dt>
                  <dd>{format(quote.subtotalCents)}</dd>
                </div>
                {quote.discountCents > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-noir-muted">Discount ({quote.appliedPromo?.code})</dt>
                    <dd>−{format(quote.discountCents)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-noir-muted">Shipping</dt>
                  <dd>{quote.shippingCents === 0 ? 'Complimentary' : format(quote.shippingCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-noir-muted">Est. Tax & Duties ({address.country})</dt>
                  <dd>{format(quote.taxDutyCents)}</dd>
                </div>
                <div className="flex justify-between border-t border-black/8 pt-3 text-base font-medium">
                  <dt>Total ({currency})</dt>
                  <dd>{format(quote.totalCents)}</dd>
                </div>
              </dl>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
