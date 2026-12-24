import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { issueRefund, PaymentProvider } from '@/lib/payments';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id: params.id }, { orderNumber: params.id }],
    },
    include: {
      items: true,
      events: { orderBy: { createdAt: 'asc' } },
      returnRequests: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json({ order });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error || !user) return error!;

  const body = await req.json();
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  if (body.action === 'REFUND') {
    await issueRefund(order.paymentProvider as PaymentProvider, order.paymentIntentId);
    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id: order.id },
        data: { status: 'REFUNDED', paymentStatus: 'REFUNDED' },
      });
      // Restock items if requested
      if (body.restock !== false) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const v = await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockCount: { increment: item.quantity } },
          });
          await tx.stockAuditLog.create({
            data: {
              variantId: v.id,
              actorId: user.id,
              actorEmail: user.email,
              delta: item.quantity,
              previousStock: v.stockCount - item.quantity,
              newStock: v.stockCount,
              reason: `Refund restock (${order.orderNumber})`,
              referenceId: order.orderNumber,
            },
          });
        }
      }
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          status: 'REFUNDED',
          message: body.note || `Refund issued by ${user.name}`,
          actorEmail: user.email,
        },
      });
      return o;
    });
    return NextResponse.json({ order: updated });
  }

  const nextStatus = body.status || order.status;
  const trackingNumber = body.trackingNumber !== undefined ? body.trackingNumber : order.trackingNumber;
  const carrier = body.carrier !== undefined ? body.carrier : order.carrier;

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: { status: nextStatus, trackingNumber, carrier },
      include: { items: true, events: { orderBy: { createdAt: 'desc' } } },
    });
    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        status: nextStatus,
        message:
          body.note ||
          (trackingNumber
            ? `Status updated to ${nextStatus} · Tracking: ${trackingNumber} (${carrier || 'Courier'})`
            : `Order status updated to ${nextStatus}`),
        actorEmail: user.email,
      },
    });
    return o;
  });

  return NextResponse.json({ order: updated });
}
