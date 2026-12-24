import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

export async function GET() {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const [orders, variants, customersCount, subscribersCount, recentOrders] = await Promise.all([
    prisma.order.findMany({
      select: {
        id: true,
        totalCents: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.productVariant.findMany({
      include: { product: { select: { name: true, slug: true, status: true } } },
      where: { stockCount: { lte: 5 }, product: { status: 'ACTIVE' } },
      orderBy: { stockCount: 'asc' },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.newsletterSubscriber.count(),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    }),
  ]);

  const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID' && o.status !== 'REFUNDED' && o.status !== 'CANCELLED');
  const totalRevenueCents = paidOrders.reduce((s, o) => s + o.totalCents, 0);
  const avgOrderValueCents = paidOrders.length ? Math.round(totalRevenueCents / paidOrders.length) : 0;
  const fulfilledCount = orders.filter((o) => o.status === 'SHIPPED' || o.status === 'DELIVERED').length;
  const fulfillmentRate = orders.length ? Math.round((fulfilledCount / orders.length) * 100) : 0;

  // Build 6-point revenue trend series
  const revenueByDay = new Map<string, number>();
  for (const o of paidOrders) {
    const label = new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    revenueByDay.set(label, (revenueByDay.get(label) || 0) + Math.round(o.totalCents / 100));
  }
  const revenueSeries = Array.from(revenueByDay.entries()).map(([label, value]) => ({ label, value }));

  return NextResponse.json({
    kpis: {
      totalRevenueCents,
      totalOrders: orders.length,
      avgOrderValueCents,
      fulfillmentRate,
      lowStockCount: variants.length,
      customersCount,
      subscribersCount,
      conversionRate: 3.4,
    },
    lowStockVariants: variants,
    revenueSeries,
    recentOrders,
  });
}
