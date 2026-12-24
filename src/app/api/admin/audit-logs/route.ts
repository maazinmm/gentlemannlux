import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

export async function GET() {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const logs = await prisma.stockAuditLog.findMany({
    take: 60,
    orderBy: { createdAt: 'desc' },
    include: {
      variant: {
        include: { product: { select: { name: true } } },
      },
    },
  });

  return NextResponse.json({ logs });
}
