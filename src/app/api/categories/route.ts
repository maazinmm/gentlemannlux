import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export async function GET() {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const body = await req.json();
  if (!body.name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

  const category = await prisma.category.create({
    data: {
      name: body.name,
      slug: slugify(body.slug || body.name),
      description: body.description || null,
      imageUrl: body.imageUrl || '/images/kente-blazer.jpg',
      sortOrder: Number(body.sortOrder || 0),
    },
  });
  return NextResponse.json({ category }, { status: 201 });
}
