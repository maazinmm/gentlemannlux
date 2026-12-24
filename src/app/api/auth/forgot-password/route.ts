import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/db';
import { checkRateLimit } from '@/lib/rate-limit';
import { forgotPasswordSchema } from '@/lib/validation';
import { sendPasswordResetEmail } from '@/lib/email';
import { BRAND_CONFIG } from '@/lib/brand';

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, { keyPrefix: 'auth:forgot', limit: 8, windowMs: 60_000 });
  if (!rl.allowed) return rl.response!;

  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    let devResetUrl: string | undefined;

    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const resetUrl = `${BRAND_CONFIG.siteUrl}/auth/forgot-password?token=${rawToken}`;
      await sendPasswordResetEmail(user.email, resetUrl);
      if (process.env.NODE_ENV !== 'production') {
        devResetUrl = resetUrl;
      }
    }

    return NextResponse.json({
      message: 'If an account matches that email, a password reset link has been sent.',
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (err) {
    console.error('[FORGOT PASSWORD ERROR]', err);
    return NextResponse.json({ error: 'Unable to process request.' }, { status: 500 });
  }
}
