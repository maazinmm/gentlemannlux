import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, requireApiAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  marketingOptIn: z.boolean().optional(),
  defaultCurrency: z.enum(['USD', 'EUR', 'GBP', 'GHS', 'NGN', 'ZAR', 'KES']).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return error!;

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile update payload' }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: parsed.data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      phone: true,
      marketingOptIn: true,
      defaultCurrency: true,
    },
  });

  return NextResponse.json({ user: updated });
}
