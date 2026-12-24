import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  source: z.string().optional().default('footer'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid email' }, { status: 400 });
    }

    await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      update: {},
      create: { email: parsed.data.email, source: parsed.data.source },
    });
    return NextResponse.json({ message: 'You are on the private Atelier Noir list.' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Subscription failed.' }, { status: 500 });
  }
}
