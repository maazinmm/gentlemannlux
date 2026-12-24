import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const scope = req.nextUrl.searchParams.get('scope');
  const status = req.nextUrl.searchParams.get('status') || '';
  const isPrivileged = user.role === 'ADMIN' || user.role === 'STAFF';

  const where: Record<string, unknown> = {};
  if (scope === 'all' && isPrivileged) {
    if (status && status !== 'ALL') where.status = status;
  } else {
    where.userId = user.id;
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      items: true,
      events: { orderBy: { createdAt: 'desc' } },
      returnRequests: { orderBy: { createdAt: 'desc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ orders });
}
