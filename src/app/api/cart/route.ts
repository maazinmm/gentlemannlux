import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth';
import { cartItemSchema } from '@/lib/validation';

async function loadUserCart(userId: string) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      variant: {
        include: {
          product: {
            include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return rows.map((r) => ({
    variantId: r.variantId,
    productId: r.variant.productId,
    productName: r.variant.product.name,
    productSlug: r.variant.product.slug,
    sku: r.variant.sku,
    size: r.variant.size,
    color: r.variant.color,
    unitPriceCents: r.variant.retailPriceCents,
    stockCount: r.variant.stockCount,
    imageUrl: r.variant.product.images[0]?.url ?? null,
    quantity: r.quantity,
    customMeasurementsJson: r.customMeasurementsJson,
  }));
}

export async function GET() {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;
  const items = await loadUserCart(user.id);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const body = await req.json();
  const parsed = cartItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid cart item' }, { status: 400 });

  const variant = await prisma.productVariant.findUnique({ where: { id: parsed.data.variantId } });
  if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });

  const existing = await prisma.cartItem.findUnique({
    where: { userId_variantId: { userId: user.id, variantId: variant.id } },
  });

  const nextQty = Math.min(variant.stockCount || 1, (existing?.quantity || 0) + parsed.data.quantity);
  await prisma.cartItem.upsert({
    where: { userId_variantId: { userId: user.id, variantId: variant.id } },
    update: {
      quantity: Math.max(1, nextQty),
      customMeasurementsJson: parsed.data.customMeasurementsJson ?? existing?.customMeasurementsJson ?? null,
    },
    create: {
      userId: user.id,
      variantId: variant.id,
      quantity: Math.max(1, Math.min(variant.stockCount || 1, parsed.data.quantity)),
      customMeasurementsJson: parsed.data.customMeasurementsJson ?? null,
    },
  });

  const items = await loadUserCart(user.id);
  return NextResponse.json({ items });
}

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const { variantId, quantity } = await req.json();
  if (!variantId) return NextResponse.json({ error: 'variantId required' }, { status: 400 });

  if (Number(quantity) <= 0) {
    await prisma.cartItem.deleteMany({ where: { userId: user.id, variantId } });
  } else {
    const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    const clamped = Math.max(1, Math.min(variant.stockCount || 1, Number(quantity)));
    await prisma.cartItem.updateMany({
      where: { userId: user.id, variantId },
      data: { quantity: clamped },
    });
  }
  const items = await loadUserCart(user.id);
  return NextResponse.json({ items });
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;
  const variantId = req.nextUrl.searchParams.get('variantId');
  if (variantId) {
    await prisma.cartItem.deleteMany({ where: { userId: user.id, variantId } });
  } else {
    await prisma.cartItem.deleteMany({ where: { userId: user.id } });
  }
  const items = await loadUserCart(user.id);
  return NextResponse.json({ items });
}
