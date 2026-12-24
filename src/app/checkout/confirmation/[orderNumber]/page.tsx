import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, FileText } from 'lucide-react';
import { prisma } from '@/lib/db';
import { CurrencyCode } from '@/lib/brand';
import { formatDateShort, formatMoneyFromCents } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function OrderConfirmationPage({ params }: { params: { orderNumber: string } }) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: { items: true },
  });

  if (!order) notFound();
  const addr = JSON.parse(order.shippingAddressJson || '{}');
  const currency = (order.currency || 'USD') as CurrencyCode;

  return (
    <div className="editorial-container py-16 sm:py-24">
      <div className="mx-auto max-w-2xl rounded-3xl border border-black/8 bg-white p-8 sm:p-12">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
        </div>
        <p className="label-micro mt-6">Order Confirmed</p>
        <h1 className="mt-2 text-3xl font-medium tracking-editorial sm:text-4xl">Thank you for your order.</h1>
        <p className="mt-3 text-sm text-noir-muted">
          Reference <span className="font-mono font-medium text-black">{order.orderNumber}</span> · {formatDateShort(order.createdAt)}. A receipt has been prepared for {order.email}.
        </p>

        <div className="mt-8 rounded-2xl bg-noir-surfaceAlt p-5 text-xs leading-relaxed">
          <p className="label-micro">Delivering To</p>
          <p className="mt-2 font-medium text-noir-ink">{addr.fullName}</p>
          <p className="text-noir-muted">{addr.line1} {addr.line2 || ''}</p>
          <p className="text-noir-muted">{addr.city}, {addr.country}</p>
          <p className="mt-2 text-noir-muted">Carrier: {order.carrier} ({order.shippingMethod})</p>
        </div>

        <div className="mt-8 divide-y divide-black/6 border-t border-b border-black/6">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-4 text-sm">
              <div>
                <p className="font-medium text-noir-ink">{item.productName}</p>
                <p className="text-xs text-noir-muted">{item.color} · {item.size} · ×{item.quantity}</p>
              </div>
              <span className="font-medium">{formatMoneyFromCents(item.unitPriceCents * item.quantity, currency)}</span>
            </div>
          ))}
        </div>

        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-noir-muted">Subtotal</dt>
            <dd>{formatMoneyFromCents(order.subtotalCents, currency)}</dd>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between">
              <dt className="text-noir-muted">Discount</dt>
              <dd>−{formatMoneyFromCents(order.discountCents, currency)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-noir-muted">Shipping</dt>
            <dd>{order.shippingCents === 0 ? 'Complimentary' : formatMoneyFromCents(order.shippingCents, currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-noir-muted">Tax & Duties</dt>
            <dd>{formatMoneyFromCents(order.taxDutyCents, currency)}</dd>
          </div>
          <div className="flex justify-between border-t border-black/8 pt-3 text-base font-medium">
            <dt>Total Paid ({currency})</dt>
            <dd>{formatMoneyFromCents(order.totalCents, currency)}</dd>
          </div>
        </dl>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <a href={`/api/orders/${order.id}/invoice`} target="_blank" className="btn-primary">
            <FileText className="h-4 w-4" strokeWidth={1.5} />
            View / Print Invoice
          </a>
          <Link href="/account" className="btn-secondary">
            View Order History
          </Link>
          <Link href="/collections" className="btn-ghost ml-auto">
            Continue Shopping →
          </Link>
        </div>
      </div>
    </div>
  );
}
