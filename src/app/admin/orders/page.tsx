'use client';

import { useCallback, useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatDateShort } from '@/lib/utils';

interface OrderRow {
  id: string;
  orderNumber: string;
  email: string;
  status: string;
  paymentProvider: string;
  totalCents: number;
  carrier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: Array<{ id: string; productName: string; quantity: number }>;
}

const STATUSES = ['ALL', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];

export default function AdminOrdersPage() {
  const { format } = useCurrency();
  const [filter, setFilter] = useState('ALL');
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    const res = await fetch(`/api/orders?scope=all&status=${filter}`);
    const data = await res.json();
    setOrders(data.orders || []);
  }, [filter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrder = async (id: string, status: string, trackingNumber?: string) => {
    await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, trackingNumber, carrier: 'DHL Express' }),
    });
    loadOrders();
  };

  const refundOrder = async (id: string) => {
    if (!confirm('Issue refund and restock items?')) return;
    await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'REFUND', restock: true }),
    });
    loadOrders();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="label-micro">Fulfillment Operations</p>
        <h1 className="mt-1 text-3xl font-medium tracking-editorial">Orders.</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              filter === s ? 'bg-black text-white' : 'bg-white border border-black/10 text-noir-ink hover:border-black'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl border border-black/8 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/6 pb-4">
              <div>
                <p className="font-mono text-sm font-medium">{o.orderNumber}</p>
                <p className="text-xs text-noir-muted">
                  {o.email} · {formatDateShort(o.createdAt)} · {o.paymentProvider}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-noir-surface px-3 py-1 text-[11px] font-medium uppercase">{o.status}</span>
                <span className="text-sm font-medium">{format(o.totalCents)}</span>
              </div>
            </div>

            <div className="mt-4 text-xs text-noir-muted">
              {o.items.map((i) => `${i.productName} ×${i.quantity}`).join(' · ')}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <input
                placeholder="Tracking # (e.g. DHL9048...)"
                value={trackingDrafts[o.id] ?? o.trackingNumber ?? ''}
                onChange={(e) => setTrackingDrafts({ ...trackingDrafts, [o.id]: e.target.value })}
                className="input-editorial max-w-[240px] py-1.5 text-xs"
              />
              <button
                onClick={() => updateOrder(o.id, 'SHIPPED', trackingDrafts[o.id] ?? o.trackingNumber ?? '')}
                className="btn-primary py-1.5 px-3 text-xs"
              >
                Mark Shipped
              </button>
              <button onClick={() => updateOrder(o.id, 'DELIVERED')} className="btn-secondary py-1.5 px-3 text-xs">
                Delivered
              </button>
              {o.status !== 'REFUNDED' && (
                <button onClick={() => refundOrder(o.id)} className="btn-secondary py-1.5 px-3 text-xs">
                  Refund & Restock
                </button>
              )}
              <a href={`/api/orders/${o.id}/invoice`} target="_blank" className="btn-ghost ml-auto text-xs">
                <FileText className="h-3.5 w-3.5" /> Invoice
              </a>
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="rounded-2xl border border-black/8 bg-white py-16 text-center text-sm text-noir-muted">
            No orders match this status filter.
          </div>
        )}
      </div>
    </div>
  );
}
