'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Heart, User as UserIcon, RotateCcw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { COUNTRIES } from '@/lib/brand';
import { formatDateShort } from '@/lib/utils';

type Tab = 'orders' | 'wishlist' | 'addresses' | 'profile';

interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  totalCents: number;
  trackingNumber: string | null;
  carrier: string | null;
  createdAt: string;
  items: Array<{ id: string; productName: string; size: string; color: string; quantity: number; imageUrl: string | null }>;
  events: Array<{ id: string; status: string; message: string; createdAt: string }>;
  returnRequests: Array<{ id: string; type: string; status: string; reason: string }>;
}

interface AddressRecord {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  country: string;
  isDefault: boolean;
}

interface WishlistRecord {
  id: string;
  product: {
    id: string;
    name: string;
    slug: string;
    fabricOrigin: string;
    images: Array<{ url: string }>;
    variants: Array<{ retailPriceCents: number }>;
  };
}

export default function AccountPage() {
  const { user, logout, refresh } = useAuth();
  const { format } = useCurrency();
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [wishlist, setWishlist] = useState<WishlistRecord[]>([]);

  const [profileForm, setProfileForm] = useState({ name: '', phone: '', marketingOptIn: false });
  const [profileMsg, setProfileMsg] = useState('');

  const [addrForm, setAddrForm] = useState({ label: 'Home', fullName: '', phone: '', line1: '', city: '', country: 'Ghana', isDefault: true });
  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnForm, setReturnForm] = useState({ type: 'RETURN', reason: '' });

  const loadAll = useCallback(async () => {
    const [oRes, aRes, wRes] = await Promise.all([
      fetch('/api/orders'),
      fetch('/api/addresses'),
      fetch('/api/wishlist'),
    ]);
    const oData = await oRes.json();
    const aData = await aRes.json();
    const wData = await wRes.json();
    setOrders(oData.orders || []);
    setAddresses(aData.addresses || []);
    setWishlist(wData.items || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        marketingOptIn: Boolean(user.marketingOptIn),
      });
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profileForm),
    });
    if (res.ok) {
      await refresh();
      setProfileMsg('Profile saved.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addrForm),
    });
    if (res.ok) {
      setAddrForm({ label: 'Home', fullName: '', phone: '', line1: '', city: '', country: 'Ghana', isDefault: false });
      loadAll();
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/addresses/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleRemoveWishlist = async (productId: string) => {
    await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    loadAll();
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrderId) return;
    const res = await fetch(`/api/orders/${returnOrderId}/returns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(returnForm),
    });
    if (res.ok) {
      setReturnOrderId(null);
      setReturnForm({ type: 'RETURN', reason: '' });
      loadAll();
    }
  };

  return (
    <div className="editorial-container py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-black/8 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="label-micro">Private Client Account</p>
          <h1 className="mt-2 text-4xl font-medium tracking-editorial">
            {user?.name || 'Welcome.'}
          </h1>
          <p className="mt-1 text-sm text-noir-muted">{user?.email} · {user?.role}</p>
        </div>
        <div className="flex items-center gap-3">
          {(user?.role === 'ADMIN' || user?.role === 'STAFF') && (
            <Link href="/admin" className="btn-primary py-2.5 text-xs">
              Open Admin Console
            </Link>
          )}
          <button onClick={logout} className="btn-secondary py-2.5 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2">
        {[
          { id: 'orders', label: 'Orders', icon: Package },
          { id: 'wishlist', label: 'Wishlist', icon: Heart },
          { id: 'addresses', label: 'Addresses', icon: MapPin },
          { id: 'profile', label: 'Profile', icon: UserIcon },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as Tab)}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-medium transition-colors ${
              tab === t.id ? 'bg-black text-white' : 'bg-noir-surface text-noir-ink hover:bg-black/10'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" strokeWidth={1.5} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tab === 'orders' && (
          <div className="space-y-6">
            {orders.length === 0 ? (
              <div className="rounded-3xl bg-noir-surfaceAlt py-20 text-center hairline">
                <p className="text-base font-medium">No orders yet.</p>
                <Link href="/collections" className="btn-primary mt-5">Start Exploring</Link>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="rounded-3xl border border-black/8 bg-white p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/6 pb-4">
                    <div>
                      <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
                      <p className="text-xs text-noir-muted">{formatDateShort(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-noir-surface px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em]">
                        {order.status}
                      </span>
                      <span className="text-sm font-medium">{format(order.totalCents)}</span>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-4 text-sm">
                        <div className="h-14 w-11 overflow-hidden rounded-lg bg-noir-surface">
                          {item.imageUrl && <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-noir-ink">{item.productName}</p>
                          <p className="text-xs text-noir-muted">{item.color} · {item.size} · ×{item.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Status Timeline */}
                  {order.events.length > 0 && (
                    <div className="mt-6 border-t border-black/6 pt-5">
                      <p className="label-micro mb-3">Status Timeline</p>
                      <ol className="space-y-2 border-l border-black/15 pl-4 text-xs">
                        {order.events.map((ev) => (
                          <li key={ev.id} className="relative">
                            <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-black" />
                            <span className="font-medium">{ev.status}</span> — <span className="text-noir-muted">{ev.message}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
                    <a href={`/api/orders/${order.id}/invoice`} target="_blank" className="btn-secondary py-2 text-xs">
                      Download Invoice
                    </a>
                    {order.trackingNumber && (
                      <span className="text-xs text-noir-muted">
                        Tracking: <strong className="font-mono text-black">{order.trackingNumber}</strong>
                      </span>
                    )}
                    <button
                      onClick={() => setReturnOrderId(order.id)}
                      className="btn-ghost ml-auto text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Request Return / Exchange
                    </button>
                  </div>

                  {order.returnRequests.length > 0 && (
                    <div className="mt-4 rounded-xl bg-noir-surface p-3 text-xs">
                      {order.returnRequests.map((rr) => (
                        <p key={rr.id}>
                          <strong>{rr.type}</strong> ({rr.status}): {rr.reason}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {wishlist.length === 0 ? (
              <p className="text-sm text-noir-muted col-span-full">No saved pieces yet.</p>
            ) : (
              wishlist.map((w) => (
                <div key={w.id} className="group">
                  <Link href={`/products/${w.product.slug}`} className="block aspect-[3/4] overflow-hidden rounded-2xl bg-noir-surface">
                    <img src={w.product.images[0]?.url || '/images/kente-blazer.jpg'} alt={w.product.name} className="h-full w-full object-cover" />
                  </Link>
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/products/${w.product.slug}`} className="text-sm font-medium hover:underline">{w.product.name}</Link>
                      <p className="text-xs text-noir-muted">{format(w.product.variants[0]?.retailPriceCents || 0)}</p>
                    </div>
                    <button onClick={() => handleRemoveWishlist(w.product.id)} className="text-xs text-noir-muted hover:text-black">
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              {addresses.map((a) => (
                <div key={a.id} className="rounded-2xl border border-black/8 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-[0.1em]">{a.label} {a.isDefault ? '· Default' : ''}</p>
                    <button onClick={() => handleDeleteAddress(a.id)} className="text-xs text-noir-muted hover:text-black">Delete</button>
                  </div>
                  <p className="mt-2 text-sm font-medium">{a.fullName}</p>
                  <p className="text-xs text-noir-muted">{a.line1}, {a.city}, {a.country}</p>
                  <p className="text-xs text-noir-muted">{a.phone}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAddress} className="space-y-3 rounded-3xl bg-noir-surfaceAlt p-6 hairline">
              <p className="text-sm font-medium">Add New Address</p>
              <input placeholder="Label (e.g. Accra Studio)" required value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="input-editorial py-2 text-xs" />
              <input placeholder="Full name" required value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} className="input-editorial py-2 text-xs" />
              <input placeholder="Phone" required value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="input-editorial py-2 text-xs" />
              <input placeholder="Street address" required value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="input-editorial py-2 text-xs" />
              <input placeholder="City" required value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="input-editorial py-2 text-xs" />
              <select value={addrForm.country} onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })} className="input-editorial py-2 text-xs">
                {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <button type="submit" className="btn-primary w-full py-2.5 text-xs">Save Address</button>
            </form>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="max-w-lg space-y-4 rounded-3xl border border-black/8 p-8">
            <div>
              <label className="text-xs font-medium">Full Name</label>
              <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="input-editorial mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Phone</label>
              <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="input-editorial mt-1" />
            </div>
            <label className="flex items-center gap-2.5 text-xs text-noir-muted">
              <input type="checkbox" checked={profileForm.marketingOptIn} onChange={(e) => setProfileForm({ ...profileForm, marketingOptIn: e.target.checked })} className="accent-black" />
              Receive seasonal capsule dispatches
            </label>
            <button type="submit" className="btn-primary">Save Changes</button>
            {profileMsg && <p className="text-xs text-noir-muted">{profileMsg}</p>}
          </form>
        )}
      </div>

      {/* Return/Exchange Modal */}
      {returnOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setReturnOrderId(null)} />
          <form onSubmit={handleReturnSubmit} className="relative z-10 w-full max-w-md space-y-4 rounded-3xl bg-white p-8 shadow-2xl">
            <h3 className="text-xl font-medium">Return / Exchange Request</h3>
            <select
              value={returnForm.type}
              onChange={(e) => setReturnForm({ ...returnForm, type: e.target.value })}
              className="input-editorial"
            >
              <option value="RETURN">Return for Refund</option>
              <option value="EXCHANGE">Size / Color Exchange</option>
            </select>
            <textarea
              required
              rows={3}
              placeholder="Reason for request..."
              value={returnForm.reason}
              onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
              className="input-editorial"
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">Submit Request</button>
              <button type="button" onClick={() => setReturnOrderId(null)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
