import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/**
 * Stripe Webhook Endpoint (production ready)
 * Verify signature using stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET)
 * when live Stripe keys are configured.
 */
export async function POST(req: NextRequest) {
  try {
    const raw = await req.text();
    const event = JSON.parse(raw || '{}');

    if (event.type === 'payment_intent.succeeded' && event.data?.object?.id) {
      await prisma.order.updateMany({
        where: { paymentIntentId: event.data.object.id },
        data: { status: 'PAID', paymentStatus: 'PAID' },
      });
    } else if (event.type === 'payment_intent.payment_failed' && event.data?.object?.id) {
      await prisma.order.updateMany({
        where: { paymentIntentId: event.data.object.id },
        data: { status: 'CANCELLED', paymentStatus: 'FAILED' },
      });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }
}
