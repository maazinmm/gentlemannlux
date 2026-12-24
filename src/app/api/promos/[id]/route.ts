import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const body = await req.json();
  const promo = await prisma.promoCode.update({
    where: { id: params.id },
    data: { active: Boolean(body.active) },
  });
  return NextResponse.json({ promo });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  await prisma.promoCode.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
