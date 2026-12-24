'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

interface Slot {
  id: string;
  key: string;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageUrl: string | null;
}

interface Promo {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  usedCount: number;
  active: boolean;
}

export default function AdminCollectionsPage() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [newPromo, setNewPromo] = useState({ code: '', description: '', discountType: 'PERCENTAGE', discountValue: 10 });
  const [slotMsg, setSlotMsg] = useState('');

  const load = async () => {
    const [sRes, pRes] = await Promise.all([
      fetch('/api/admin/homepage-slots'),
      fetch('/api/promos'),
    ]);
    const sData = await sRes.json();
    const pData = await pRes.json();
    setSlots(sData.slots || []);
    setPromos(pData.promos || []);
  };

  useEffect(() => {
    load();
  }, []);

  const saveSlot = async (slot: Slot) => {
    setSlotMsg('');
    const res = await fetch('/api/admin/homepage-slots', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slot),
    });
    if (res.ok) setSlotMsg(`Saved "${slot.key}" — live on storefront.`);
  };

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/promos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newPromo,
        discountValue: Number(newPromo.discountValue),
      }),
    });
    if (res.ok) {
      setNewPromo({ code: '', description: '', discountType: 'PERCENTAGE', discountValue: 10 });
      load();
    }
  };

  const togglePromo = async (p: Promo) => {
    await fetch(`/api/promos/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !p.active }),
    });
    load();
  };

  const deletePromo = async (id: string) => {
    await fetch(`/api/promos/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-10">
      <div>
        <p className="label-micro">Storefront Control</p>
        <h1 className="mt-1 text-3xl font-medium tracking-editorial">Merchandising & Promos.</h1>
      </div>

      {/* Homepage Editorial Slots */}
      <section className="space-y-4">
        <h2 className="text-lg font-medium">Featured Homepage Slots</h2>
        {slotMsg && <p className="text-xs font-medium text-black">{slotMsg}</p>}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {slots.map((slot, idx) => (
            <div key={slot.id} className="rounded-2xl border border-black/8 bg-white p-5 space-y-3">
              <p className="label-micro">{slot.key}</p>
              <input
                value={slot.title}
                onChange={(e) => {
                  const next = [...slots];
                  next[idx] = { ...slot, title: e.target.value };
                  setSlots(next);
                }}
                className="input-editorial py-2 text-xs font-medium"
              />
              <textarea
                rows={3}
                value={slot.subtitle || ''}
                onChange={(e) => {
                  const next = [...slots];
                  next[idx] = { ...slot, subtitle: e.target.value };
                  setSlots(next);
                }}
                className="input-editorial py-2 text-xs"
              />
              <input
                value={slot.ctaLabel || ''}
                placeholder="CTA label"
                onChange={(e) => {
                  const next = [...slots];
                  next[idx] = { ...slot, ctaLabel: e.target.value };
                  setSlots(next);
                }}
                className="input-editorial py-2 text-xs"
              />
              <button onClick={() => saveSlot(slot)} className="btn-primary w-full py-2 text-xs">
                Publish Slot
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Promo Codes */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-black/8 bg-white p-6">
          <h2 className="text-lg font-medium mb-4">Active Promo Codes</h2>
          <div className="divide-y divide-black/6">
            {promos.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-mono font-semibold text-sm">{p.code}</p>
                  <p className="text-noir-muted">{p.description || 'Discount privilege'} · {p.usedCount} redemptions</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-noir-surface px-2.5 py-1 font-medium">
                    {p.discountType === 'PERCENTAGE' ? `${p.discountValue}%` : `$${(p.discountValue / 100).toFixed(0)}`}
                  </span>
                  <button onClick={() => togglePromo(p)} className="btn-secondary py-1 px-3 text-[11px]">
                    {p.active ? 'Disable' : 'Enable'}
                  </button>
                  <button onClick={() => deletePromo(p.id)} className="text-noir-muted hover:text-black">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={createPromo} className="lg:col-span-4 rounded-2xl border border-black/8 bg-white p-6 space-y-3">
          <h3 className="text-sm font-medium">Create Promo Code</h3>
          <input required placeholder="CODE (e.g. LAGOS20)" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })} className="input-editorial py-2 text-xs uppercase" />
          <input placeholder="Description" value={newPromo.description} onChange={(e) => setNewPromo({ ...newPromo, description: e.target.value })} className="input-editorial py-2 text-xs" />
          <select value={newPromo.discountType} onChange={(e) => setNewPromo({ ...newPromo, discountType: e.target.value })} className="input-editorial py-2 text-xs">
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FIXED_CENTS">Fixed Amount (cents USD)</option>
          </select>
          <input type="number" required value={newPromo.discountValue} onChange={(e) => setNewPromo({ ...newPromo, discountValue: Number(e.target.value) })} className="input-editorial py-2 text-xs" />
          <button type="submit" className="btn-primary w-full py-2.5 text-xs">Create Code</button>
        </form>
      </section>
    </div>
  );
}
