import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const { items } = await req.json();
  if (Array.isArray(items)) {
    for (const item of items) {
      if (!item?.variantId) continue;
      const variant = await prisma.productVariant.findUnique({ where: { id: item.variantId } });
      if (!variant || variant.stockCount <= 0) continue;
      const qty = Math.max(1, Math.min(variant.stockCount, Number(item.quantity) || 1));
      await prisma.cartItem.upsert({
        where: { userId_variantId: { userId: user.id, variantId: variant.id } },
        update: { quantity: qty },
        create: {
          userId: user.id,
          variantId: variant.id,
          quantity: qty,
          customMeasurementsJson: item.customMeasurementsJson ?? null,
        },
      });
    }
  }

  const rows = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: {
      variant: {
        include: {
          product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
        },
      },
    },
  });

  return NextResponse.json({
    items: rows.map((r) => ({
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
    })),
  });
}
