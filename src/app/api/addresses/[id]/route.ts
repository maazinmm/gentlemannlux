import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const body = await req.json();
  const existing = await prisma.address.findFirst({ where: { id: params.id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: 'Address not found' }, { status: 404 });

  if (body.isDefault) {
    await prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
  }

  const address = await prisma.address.update({
    where: { id: params.id },
    data: { isDefault: Boolean(body.isDefault) },
  });
  return NextResponse.json({ address });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;
  await prisma.address.deleteMany({ where: { id: params.id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
