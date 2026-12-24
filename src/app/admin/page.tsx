'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpRight, DollarSign, PackageCheck, ShoppingBag, TrendingUp } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatDateShort } from '@/lib/utils';

interface OverviewData {
  kpis: {
    totalRevenueCents: number;
    totalOrders: number;
    avgOrderValueCents: number;
    fulfillmentRate: number;
    lowStockCount: number;
    customersCount: number;
    subscribersCount: number;
    conversionRate: number;
  };
  lowStockVariants: Array<{
    id: string;
    sku: string;
    size: string;
    color: string;
    stockCount: number;
    product: { name: string; slug: string };
  }>;
  revenueSeries: Array<{ label: string; value: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    email: string;
    status: string;
    totalCents: number;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const { format } = useCurrency();
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch('/api/admin/overview')
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-56 rounded-xl bg-white" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 rounded-2xl bg-white" />)}
        </div>
        <div className="h-72 rounded-2xl bg-white" />
      </div>
    );
  }

  const maxRev = Math.max(1, ...data.revenueSeries.map((p) => p.value));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-micro">Executive Snapshot</p>
          <h1 className="mt-1 text-3xl font-medium tracking-editorial">Overview.</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/products" className="btn-primary py-2.5 text-xs">
            Manage Catalog
          </Link>
          <Link href="/admin/orders" className="btn-secondary py-2.5 text-xs">
            Fulfillment Ops
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Gross Revenue', value: format(data.kpis.totalRevenueCents), sub: `${data.kpis.totalOrders} total orders`, icon: DollarSign },
          { label: 'Avg. Order Value', value: format(data.kpis.avgOrderValueCents), sub: `${data.kpis.conversionRate}% est. conversion`, icon: TrendingUp },
          { label: 'Fulfillment Rate', value: `${data.kpis.fulfillmentRate}%`, sub: `${data.kpis.customersCount} collectors · ${data.kpis.subscribersCount} subscribers`, icon: PackageCheck },
          { label: 'Low-Stock Alerts', value: String(data.kpis.lowStockCount), sub: 'SKUs at or below threshold', icon: AlertTriangle },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-black/8 bg-white p-6">
            <div className="flex items-center justify-between">
              <p className="label-micro">{card.label}</p>
              <card.icon className="h-4 w-4 text-noir-muted" strokeWidth={1.5} />
            </div>
            <p className="mt-4 text-3xl font-medium tracking-editorial text-black">{card.value}</p>
            <p className="mt-1.5 text-xs text-noir-muted">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Monochrome Revenue Bar Chart */}
        <div className="rounded-2xl border border-black/8 bg-white p-6 xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="label-micro">Revenue Trajectory</p>
              <h2 className="mt-1 text-lg font-medium">Paid Orders by Day (USD)</h2>
            </div>
            <ShoppingBag className="h-4 w-4 text-noir-muted" strokeWidth={1.5} />
          </div>

          <div className="mt-8 flex h-56 items-end justify-between gap-3 border-b border-black/8 pb-2">
            {data.revenueSeries.length === 0 ? (
              <p className="m-auto text-xs text-noir-muted">No revenue data yet.</p>
            ) : (
              data.revenueSeries.map((pt) => {
                const heightPct = Math.max(8, Math.round((pt.value / maxRev) * 100));
                return (
                  <div key={pt.label} className="group flex flex-1 flex-col items-center justify-end gap-2 h-full">
                    <span className="text-[11px] font-medium text-noir-muted opacity-0 transition-opacity group-hover:opacity-100">
                      ${pt.value}
                    </span>
                    <div
                      className="w-full max-w-[54px] rounded-t-lg bg-black transition-all duration-300 group-hover:bg-noir-soft"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[10px] text-noir-muted whitespace-nowrap">{pt.label}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Low Stock Alert Queue */}
        <div className="rounded-2xl border border-black/8 bg-white p-6 xl:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="label-micro">Inventory Watch</p>
              <h2 className="mt-1 text-lg font-medium">Low-Stock SKUs</h2>
            </div>
            <Link href="/admin/products" className="text-xs text-noir-muted hover:text-black inline-flex items-center gap-1">
              Restock <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-5 divide-y divide-black/6 max-h-60 overflow-y-auto">
            {data.lowStockVariants.map((v) => (
              <div key={v.id} className="flex items-center justify-between py-3 text-xs">
                <div className="min-w-0 pr-3">
                  <p className="font-medium text-noir-ink line-clamp-1">{v.product.name}</p>
                  <p className="text-noir-muted font-mono text-[11px]">{v.sku} · {v.color} / {v.size}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${v.stockCount <= 2 ? 'bg-black text-white' : 'bg-noir-surface text-black'}`}>
                  {v.stockCount} left
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-black/8 bg-white p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="label-micro">Latest Activity</p>
            <h2 className="mt-1 text-lg font-medium">Recent Orders</h2>
          </div>
          <Link href="/admin/orders" className="text-xs text-noir-muted hover:text-black">
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="hairline-b text-[10px] uppercase tracking-[0.12em] text-noir-muted">
                <th className="py-3 font-medium">Order</th>
                <th className="py-3 font-medium">Collector</th>
                <th className="py-3 font-medium">Date</th>
                <th className="py-3 font-medium">Status</th>
                <th className="py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6">
              {data.recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-noir-surfaceAlt">
                  <td className="py-3 font-mono text-xs font-medium">{o.orderNumber}</td>
                  <td className="py-3 text-noir-muted">{o.email}</td>
                  <td className="py-3 text-noir-muted">{formatDateShort(o.createdAt)}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-noir-surface px-2.5 py-0.5 text-[10px] font-medium uppercase">
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 text-right font-medium">{format(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
