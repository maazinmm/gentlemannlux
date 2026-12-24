import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { BRAND_CONFIG, CurrencyCode } from '@/lib/brand';
import { formatDateShort, formatMoneyFromCents } from '@/lib/utils';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const order = await prisma.order.findFirst({
    where: { OR: [{ id: params.id }, { orderNumber: params.id }] },
    include: { items: true },
  });
  if (!order) return new NextResponse('Order not found', { status: 404 });

  const addr = JSON.parse(order.shippingAddressJson || '{}');
  const currency = (order.currency || 'USD') as CurrencyCode;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${order.orderNumber} — ${BRAND_CONFIG.name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, Inter, sans-serif; color: #1D1D1F; margin: 0; padding: 48px; background: #fff; }
    .container { max-width: 720px; margin: 0 auto; }
    .brand { letter-spacing: 0.2em; font-size: 12px; font-weight: 600; }
    h1 { font-size: 32px; font-weight: 500; letter-spacing: -0.03em; margin: 12px 0 4px; }
    .meta { color: #6E6E73; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 36px 0; }
    th { text-align: left; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #6E6E73; padding-bottom: 12px; border-bottom: 1px solid #000; }
    td { padding: 14px 0; border-bottom: 1px solid #E5E5E7; font-size: 14px; }
    .right { text-align: right; }
    .totals { max-width: 300px; margin-left: auto; }
    .totals div { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
    .totals .grand { border-top: 1px solid #000; margin-top: 8px; padding-top: 12px; font-weight: 600; font-size: 16px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;">
      <div>
        <div class="brand">${BRAND_CONFIG.name}</div>
        <h1>Tax Invoice</h1>
        <p class="meta">Order ${order.orderNumber} · ${formatDateShort(order.createdAt)}</p>
      </div>
      <button class="no-print" onclick="window.print()" style="background:#000;color:#fff;border:none;padding:10px 20px;border-radius:999px;font-size:13px;cursor:pointer;">Print / Save PDF</button>
    </div>
    <div style="margin-top:32px;padding:20px;background:#F5F5F7;font-size:13px;line-height:1.6;">
      <strong style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;">Deliver To</strong><br/>
      ${addr.fullName || order.email}<br/>
      ${addr.line1 || ''} ${addr.line2 || ''}<br/>
      ${addr.city || ''}${addr.postalCode ? ', ' + addr.postalCode : ''}, ${addr.country || ''}<br/>
      ${order.email}
    </div>
    <table>
      <thead><tr><th>Item</th><th>SKU</th><th>Qty</th><th class="right">Unit</th><th class="right">Total</th></tr></thead>
      <tbody>
        ${order.items
          .map(
            (i) => `<tr>
              <td>${i.productName}<br/><span class="meta">${i.color} · ${i.size}</span></td>
              <td class="meta">${i.sku}</td>
              <td>${i.quantity}</td>
              <td class="right">${formatMoneyFromCents(i.unitPriceCents, currency)}</td>
              <td class="right">${formatMoneyFromCents(i.unitPriceCents * i.quantity, currency)}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>
    <div class="totals">
      <div><span class="meta">Subtotal</span><span>${formatMoneyFromCents(order.subtotalCents, currency)}</span></div>
      ${order.discountCents > 0 ? `<div><span class="meta">Discount</span><span>−${formatMoneyFromCents(order.discountCents, currency)}</span></div>` : ''}
      <div><span class="meta">Shipping</span><span>${order.shippingCents === 0 ? 'Complimentary' : formatMoneyFromCents(order.shippingCents, currency)}</span></div>
      <div><span class="meta">Est. Tax & Duties</span><span>${formatMoneyFromCents(order.taxDutyCents, currency)}</span></div>
      <div class="grand"><span>Total (${currency})</span><span>${formatMoneyFromCents(order.totalCents, currency)}</span></div>
    </div>
    <p class="meta" style="margin-top:48px;border-top:1px solid #E5E5E7;padding-top:16px;">${BRAND_CONFIG.name} · Accra · Lagos · London · Paris · ${BRAND_CONFIG.supportEmail}</p>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
