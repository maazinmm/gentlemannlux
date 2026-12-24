import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { reviewCreateSchema } from '@/lib/validation';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid review' }, { status: 400 });
    }

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: params.id }, { slug: params.id }] },
    });
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

    let verifiedPurchase = false;
    if (user) {
      const priorOrder = await prisma.orderItem.findFirst({
        where: {
          productId: product.id,
          order: { userId: user.id, paymentStatus: 'PAID' },
        },
      });
      verifiedPurchase = Boolean(priorOrder);
    }

    const review = await prisma.review.create({
      data: {
        productId: product.id,
        userId: user?.id ?? null,
        authorName: user?.name || parsed.data.authorName || 'Collector',
        rating: parsed.data.rating,
        title: parsed.data.title,
        body: parsed.data.body,
        verifiedPurchase,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error('[REVIEW ERROR]', err);
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}
