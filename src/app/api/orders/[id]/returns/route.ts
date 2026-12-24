import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth';
import { returnRequestSchema } from '@/lib/validation';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const body = await req.json();
  const parsed = returnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid request' }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const request = await prisma.returnRequest.create({
    data: {
      orderId: order.id,
      userId: user.id,
      type: parsed.data.type,
      reason: parsed.data.reason,
      notes: parsed.data.notes ?? null,
    },
  });

  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      status: order.status,
      message: `${parsed.data.type} request submitted: ${parsed.data.reason}`,
      actorEmail: user.email,
    },
  });

  return NextResponse.json({ returnRequest: request }, { status: 201 });
}
