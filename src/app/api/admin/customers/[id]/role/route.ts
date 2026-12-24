import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';

const roleSchema = z.object({
  role: z.enum(['CUSTOMER', 'STAFF', 'ADMIN']),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireApiRole(['ADMIN']);
  if (error || !user) return error!;

  const body = await req.json();
  const parsed = roleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid role' }, { status: 400 });

  // Strict enterprise safeguard: prevent accidental self-demotion
  if (params.id === user.id && parsed.data.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Safety guard: You cannot demote your own ADMIN account.' },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: params.id },
    data: { role: parsed.data.role },
    select: { id: true, email: true, name: true, role: true },
  });

  return NextResponse.json({ user: updated });
}
