import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { attachSessionCookie, getRoleRedirect, hashPassword, signSessionToken } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { signupSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, { keyPrefix: 'auth:signup', limit: 12, windowMs: 60_000 });
  if (!rl.allowed) return rl.response!;

  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data' },
        { status: 400 }
      );
    }

    const { name, email, password, marketingOptIn } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'CUSTOMER',
        marketingOptIn,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        marketingOptIn: true,
        defaultCurrency: true,
      },
    });

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: 'CUSTOMER',
    });

    const redirectTo = getRoleRedirect(user.role, body.next);
    const res = NextResponse.json({ user, redirectTo }, { status: 201 });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    console.error('[SIGNUP ERROR]', err);
    return NextResponse.json({ error: 'Unable to create account right now.' }, { status: 500 });
  }
}
