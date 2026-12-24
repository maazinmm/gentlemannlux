import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id: params.id }, { slug: params.id }],
    },
    include: {
      category: true,
      collection: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { orderBy: { retailPriceCents: 'asc' } },
      reviews: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const existing = await prisma.product.findUnique({
      where: { id: params.id },
      include: { variants: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: params.id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.subtitle !== undefined ? { subtitle: body.subtitle } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.fabricOrigin !== undefined ? { fabricOrigin: body.fabricOrigin } : {}),
          ...(body.careInstructions !== undefined ? { careInstructions: body.careInstructions } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.featured !== undefined ? { featured: Boolean(body.featured) } : {}),
          ...(body.isBespokeAvailable !== undefined ? { isBespokeAvailable: Boolean(body.isBespokeAvailable) } : {}),
          ...(body.categoryId ? { categoryId: body.categoryId } : {}),
          ...(body.collectionId !== undefined ? { collectionId: body.collectionId || null } : {}),
        },
      });

      if (Array.isArray(body.images) && body.images.length > 0) {
        await tx.productImage.deleteMany({ where: { productId: params.id } });
        await tx.productImage.createMany({
          data: body.images.map((img: { url: string; alt: string }, i: number) => ({
            productId: params.id,
            url: img.url,
            alt: img.alt || prod.name,
            sortOrder: i,
          })),
        });
      }

      if (Array.isArray(body.variants)) {
        for (const v of body.variants) {
          if (v.id) {
            const prev = existing.variants.find((ev) => ev.id === v.id);
            const nextStock = Number(v.stockCount ?? prev?.stockCount ?? 0);
            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                sku: String(v.sku).toUpperCase(),
                size: v.size,
                color: v.color,
                colorHex: v.colorHex || '#000000',
                stockCount: nextStock,
                costPriceCents: Number(v.costPriceCents ?? 0),
                retailPriceCents: Number(v.retailPriceCents),
                compareAtPriceCents: v.compareAtPriceCents ? Number(v.compareAtPriceCents) : null,
              },
            });
            if (prev && prev.stockCount !== nextStock) {
              await tx.stockAuditLog.create({
                data: {
                  variantId: prev.id,
                  actorId: user.id,
                  actorEmail: user.email,
                  delta: nextStock - prev.stockCount,
                  previousStock: prev.stockCount,
                  newStock: nextStock,
                  reason: 'Catalog edit adjustment',
                },
              });
            }
          } else {
            const newVar = await tx.productVariant.create({
              data: {
                productId: params.id,
                sku: String(v.sku).toUpperCase(),
                size: v.size,
                color: v.color,
                colorHex: v.colorHex || '#000000',
                stockCount: Number(v.stockCount ?? 0),
                costPriceCents: Number(v.costPriceCents ?? 0),
                retailPriceCents: Number(v.retailPriceCents),
                compareAtPriceCents: v.compareAtPriceCents ? Number(v.compareAtPriceCents) : null,
              },
            });
            await tx.stockAuditLog.create({
              data: {
                variantId: newVar.id,
                actorId: user.id,
                actorEmail: user.email,
                delta: newVar.stockCount,
                previousStock: 0,
                newStock: newVar.stockCount,
                reason: 'New variant added',
              },
            });
          }
        }
      }

      return tx.product.findUnique({
        where: { id: params.id },
        include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true, category: true, collection: true },
      });
    });

    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error('[PATCH PRODUCT ERROR]', err);
    return NextResponse.json({ error: 'Failed to update product.' }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error || !user) return error!;

  const archived = await prisma.product.update({
    where: { id: params.id },
    data: { status: 'ARCHIVED' },
  });
  return NextResponse.json({ product: archived, message: 'Product archived.' });
}
