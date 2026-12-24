import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export async function GET() {
  const collections = await prisma.collection.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ collections });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const body = await req.json();
  if (!body.name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

  const collection = await prisma.collection.create({
    data: {
      name: body.name,
      slug: slugify(body.slug || body.name),
      subtitle: body.subtitle || null,
      description: body.description || null,
      heroImage: body.heroImage || '/images/hero-campaign.jpg',
      isFeatured: Boolean(body.isFeatured),
      sortOrder: Number(body.sortOrder || 0),
    },
  });
  return NextResponse.json({ collection }, { status: 201 });
}
