import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

export async function GET() {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      phone: true,
      marketingOptIn: true,
      defaultCurrency: true,
      createdAt: true,
      orders: {
        select: { totalCents: true, paymentStatus: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const customers = users.map((u) => {
    const paid = u.orders.filter((o) => o.paymentStatus === 'PAID');
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      phone: u.phone,
      marketingOptIn: u.marketingOptIn,
      defaultCurrency: u.defaultCurrency,
      createdAt: u.createdAt,
      orderCount: u.orders.length,
      totalSpentCents: paid.reduce((s, o) => s + o.totalCents, 0),
    };
  });

  return NextResponse.json({ customers });
}
