import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { stockAdjustSchema } from '@/lib/validation';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error || !user) return error!;

  const body = await req.json();
  const parsed = stockAdjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid stock adjustment' }, { status: 400 });
  }

  const existing = await prisma.productVariant.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });

  const newStock =
    parsed.data.newStock !== undefined
      ? Math.max(0, parsed.data.newStock)
      : Math.max(0, existing.stockCount + (parsed.data.delta ?? 0));
  const delta = newStock - existing.stockCount;

  const result = await prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.update({
      where: { id: existing.id },
      data: { stockCount: newStock },
    });
    const log = await tx.stockAuditLog.create({
      data: {
        variantId: existing.id,
        actorId: user.id,
        actorEmail: user.email,
        delta,
        previousStock: existing.stockCount,
        newStock,
        reason: parsed.data.reason,
      },
    });
    return { variant, log };
  });

  return NextResponse.json(result);
}
