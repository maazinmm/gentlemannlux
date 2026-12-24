import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { promoCreateSchema } from '@/lib/validation';

export async function GET() {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;
  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ promos });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const body = await req.json();
  const parsed = promoCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid promo code' }, { status: 400 });
  }

  try {
    const promo = await prisma.promoCode.create({ data: parsed.data });
    return NextResponse.json({ promo }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Promo code already exists.' }, { status: 409 });
  }
}
