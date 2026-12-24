import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth';
import { addressSchema } from '@/lib/validation';

export async function GET() {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const body = await req.json();
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid address' }, { status: 400 });
  }

  const address = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    }
    return tx.address.create({
      data: { ...parsed.data, userId: user.id },
    });
  });

  return NextResponse.json({ address }, { status: 201 });
}
