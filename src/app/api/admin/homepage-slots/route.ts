import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

export async function GET() {
  const slots = await prisma.homepageSlot.findMany({ orderBy: { sortOrder: 'asc' } });
  return NextResponse.json({ slots });
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'Slot id required' }, { status: 400 });

  const slot = await prisma.homepageSlot.update({
    where: { id: body.id },
    data: {
      title: body.title,
      subtitle: body.subtitle,
      ctaLabel: body.ctaLabel,
      ctaHref: body.ctaHref,
      imageUrl: body.imageUrl,
      active: body.active !== undefined ? Boolean(body.active) : undefined,
    },
  });
  return NextResponse.json({ slot });
}
