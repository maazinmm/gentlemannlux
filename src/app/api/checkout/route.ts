import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { calculateServerQuote } from '@/lib/pricing';
import { checkoutSchema } from '@/lib/validation';
import { processPaymentIntent } from '@/lib/payments';
import { sendOrderReceiptEmail } from '@/lib/email';
import { formatMoneyFromCents, generateOrderNumber } from '@/lib/utils';
import { CurrencyCode, SHIPPING_METHODS } from '@/lib/brand';

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, { keyPrefix: 'checkout', limit: 10, windowMs: 60_000 });
  if (!rl.allowed) return rl.response!;

  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout information' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // 1. Authoritative server-side pricing calculation (never trust client totals)
    const quote = await calculateServerQuote({
      lines: data.items,
      shippingMethodId: data.shippingMethod,
      country: data.shippingAddress.country,
      promoCode: data.promoCode,
      currency: data.currency,
    });

    if (quote.items.length === 0) {
      return NextResponse.json({ error: 'Your bag is empty.' }, { status: 400 });
    }

    const orderNumber = generateOrderNumber();

    // 2. Payment intent orchestration (live Stripe/Paystack/Flutterwave or sandbox auth)
    const payment = await processPaymentIntent({
      provider: data.paymentProvider,
      amountCentsUSD: quote.totalCents,
      currency: quote.currency,
      email: data.email,
      orderNumber,
      exchangeRate: quote.exchangeRate,
    });

    const shippingMethodMeta = SHIPPING_METHODS.find((m) => m.id === data.shippingMethod) ?? SHIPPING_METHODS[0];

    // 3. Atomic inventory decrement + order creation inside Prisma transaction
    // Prevents overselling via conditional updateMany (`stockCount >= qty`)
    const order = await prisma.$transaction(async (tx) => {
      for (const item of quote.items) {
        const result = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            stockCount: { gte: item.quantity },
          },
          data: {
            stockCount: { decrement: item.quantity },
          },
        });
        if (result.count === 0) {
          throw new Error(`Insufficient stock for ${item.productName} (${item.color} / ${item.size}).`);
        }

        const updatedVariant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          select: { stockCount: true },
        });
        const newStock = updatedVariant?.stockCount ?? 0;

        await tx.stockAuditLog.create({
          data: {
            variantId: item.variantId,
            actorId: user?.id ?? null,
            actorEmail: user?.email ?? data.email,
            delta: -item.quantity,
            previousStock: newStock + item.quantity,
            newStock,
            reason: `Order checkout (${orderNumber})`,
            referenceId: orderNumber,
          },
        });
      }

      if (quote.appliedPromo) {
        await tx.promoCode.update({
          where: { code: quote.appliedPromo.code },
          data: { usedCount: { increment: 1 } },
        });
      }

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: user?.id ?? null,
          email: data.email,
          status: payment.status === 'PAID' ? 'PAID' : 'PENDING',
          paymentStatus: payment.status === 'PAID' ? 'PAID' : 'UNPAID',
          paymentProvider: data.paymentProvider,
          paymentIntentId: payment.reference,
          currency: quote.currency,
          exchangeRate: quote.exchangeRate,
          subtotalCents: quote.subtotalCents,
          discountCents: quote.discountCents,
          shippingCents: quote.shippingCents,
          taxDutyCents: quote.taxDutyCents,
          totalCents: quote.totalCents,
          promoCode: quote.appliedPromo?.code ?? null,
          shippingMethod: data.shippingMethod,
          carrier: shippingMethodMeta.carrier,
          shippingAddressJson: JSON.stringify(data.shippingAddress),
          orderNotes: data.orderNotes ?? null,
          items: {
            create: quote.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              productName: item.productName,
              sku: item.sku,
              size: item.size,
              color: item.color,
              unitPriceCents: item.unitPriceCents,
              quantity: item.quantity,
              imageUrl: item.imageUrl,
              customMeasurementsJson: item.customMeasurementsJson ?? null,
            })),
          },
          events: {
            create: {
              status: payment.status === 'PAID' ? 'PAID' : 'PENDING',
              message:
                payment.mode === 'sandbox'
                  ? `Order confirmed via ${data.paymentProvider} (sandbox test authorization)`
                  : `Order initialized via ${data.paymentProvider}`,
              actorEmail: data.email,
            },
          },
        },
        include: { items: true, events: true },
      });

      if (user) {
        await tx.cartItem.deleteMany({ where: { userId: user.id } });
      }

      return created;
    });

    // 4. Transactional email receipt (non-blocking best effort)
    await sendOrderReceiptEmail({
      to: data.email,
      orderNumber: order.orderNumber,
      totalDisplay: formatMoneyFromCents(order.totalCents, quote.currency as CurrencyCode),
      items: order.items.map((i) => ({
        productName: i.productName,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      })),
      shippingMethod: shippingMethodMeta.name,
    });

    return NextResponse.json(
      {
        order,
        payment,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout could not be completed.';
    const status = message.includes('Insufficient stock') ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
