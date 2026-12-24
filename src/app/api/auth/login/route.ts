import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { attachSessionCookie, getRoleRedirect, signSessionToken, UserRole, verifyPassword } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { loginSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, { keyPrefix: 'auth:login', limit: 20, windowMs: 60_000 });
  if (!rl.allowed) return rl.response!;

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid credentials format' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
    });

    const redirectTo = getRoleRedirect(user.role, body.next);
    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        marketingOptIn: user.marketingOptIn,
        defaultCurrency: user.defaultCurrency,
        phone: user.phone,
      },
      redirectTo,
    });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    console.error('[LOGIN ERROR]', err);
    return NextResponse.json({ error: 'Sign in failed. Please try again.' }, { status: 500 });
  }
}
