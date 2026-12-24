import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { productCreateSchema } from '@/lib/validation';
import { slugify } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get('q')?.trim() || '';
    const category = sp.get('category')?.trim() || '';
    const collection = sp.get('collection')?.trim() || '';
    const fabric = sp.get('fabric')?.trim() || '';
    const size = sp.get('size')?.trim() || '';
    const inStock = sp.get('inStock') === 'true';
    const featured = sp.get('featured') === 'true';
    const includeAll = sp.get('includeAll') === 'true';
    const minPrice = sp.get('minPrice') ? Number(sp.get('minPrice')) * 100 : null;
    const maxPrice = sp.get('maxPrice') ? Number(sp.get('maxPrice')) * 100 : null;
    const sort = sp.get('sort') || 'featured';
    const page = Math.max(1, Number(sp.get('page')) || 1);
    const limit = Math.min(48, Math.max(1, Number(sp.get('limit')) || 12));

    const where: Record<string, unknown> = {};
    if (!includeAll) {
      where.status = 'ACTIVE';
    }
    if (featured) where.featured = true;
    if (category) where.category = { slug: category };
    if (collection) where.collection = { slug: collection };
    if (fabric) where.fabricOrigin = { contains: fabric };
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { subtitle: { contains: q } },
        { description: { contains: q } },
        { fabricOrigin: { contains: q } },
      ];
    }

    const variantFilter: Record<string, unknown> = {};
    if (size) variantFilter.size = size;
    if (inStock) variantFilter.stockCount = { gt: 0 };
    if (minPrice !== null || maxPrice !== null) {
      variantFilter.retailPriceCents = {
        ...(minPrice !== null && !Number.isNaN(minPrice) ? { gte: minPrice } : {}),
        ...(maxPrice !== null && !Number.isNaN(maxPrice) ? { lte: maxPrice } : {}),
      };
    }
    if (Object.keys(variantFilter).length > 0) {
      where.variants = { some: variantFilter };
    }

    const allMatches = await prisma.product.findMany({
      where,
      include: {
        category: true,
        collection: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { retailPriceCents: 'asc' } },
        reviews: { select: { rating: true } },
      },
      orderBy: sort === 'newest' ? { createdAt: 'desc' } : [{ featured: 'desc' }, { createdAt: 'desc' }],
    });

    const enriched = allMatches.map((p) => {
      const prices = p.variants.map((v) => v.retailPriceCents);
      const minP = prices.length ? Math.min(...prices) : 0;
      const maxP = prices.length ? Math.max(...prices) : 0;
      const totalStock = p.variants.reduce((s, v) => s + v.stockCount, 0);
      const avgRating = p.reviews.length
        ? Number((p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length).toFixed(1))
        : 0;
      return {
        ...p,
        minPriceCents: minP,
        maxPriceCents: maxP,
        totalStock,
        avgRating,
        reviewCount: p.reviews.length,
      };
    });

    if (sort === 'price_asc') {
      enriched.sort((a, b) => a.minPriceCents - b.minPriceCents);
    } else if (sort === 'price_desc') {
      enriched.sort((a, b) => b.minPriceCents - a.minPriceCents);
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = enriched.slice(start, start + limit);

    return NextResponse.json({
      items,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    console.error('[GET PRODUCTS ERROR]', err);
    return NextResponse.json({ error: 'Failed to load catalog.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = productCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const existingSlug = await prisma.product.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: data.name,
          slug,
          subtitle: data.subtitle ?? null,
          description: data.description,
          fabricOrigin: data.fabricOrigin,
          careInstructions: data.careInstructions ?? null,
          status: data.status,
          featured: data.featured,
          isBespokeAvailable: data.isBespokeAvailable,
          leadTimeDays: data.leadTimeDays,
          categoryId: data.categoryId,
          collectionId: data.collectionId || null,
          images: {
            create: data.images.map((img, i) => ({
              url: img.url,
              alt: img.alt,
              sortOrder: i,
            })),
          },
          variants: {
            create: data.variants.map((v) => ({
              sku: v.sku.toUpperCase(),
              size: v.size,
              color: v.color,
              colorHex: v.colorHex,
              stockCount: v.stockCount,
              lowStockThreshold: v.lowStockThreshold,
              costPriceCents: v.costPriceCents,
              retailPriceCents: v.retailPriceCents,
              compareAtPriceCents: v.compareAtPriceCents ?? null,
            })),
          },
        },
        include: { images: true, variants: true, category: true, collection: true },
      });

      for (const v of product.variants) {
        if (v.stockCount > 0) {
          await tx.stockAuditLog.create({
            data: {
              variantId: v.id,
              actorId: user.id,
              actorEmail: user.email,
              delta: v.stockCount,
              previousStock: 0,
              newStock: v.stockCount,
              reason: 'Initial product creation stock',
            },
          });
        }
      }
      return product;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err: unknown) {
    console.error('[CREATE PRODUCT ERROR]', err);
    const message = err instanceof Error && err.message.includes('Unique') ? 'SKU already exists.' : 'Failed to create product.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
