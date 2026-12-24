import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: { provider: string } }
) {
  const provider = params.provider.toLowerCase();
  if (provider === 'google' && !process.env.GOOGLE_CLIENT_ID) {
    return NextResponse.json(
      {
        error: 'Google OAuth is ready to activate. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env to enable live SSO.',
      },
      { status: 501 }
    );
  }
  if (provider === 'apple' && !process.env.APPLE_CLIENT_ID) {
    return NextResponse.json(
      {
        error: 'Apple Sign In is ready to activate. Add APPLE_CLIENT_ID and APPLE_CLIENT_SECRET in .env to enable live SSO.',
      },
      { status: 501 }
    );
  }
  return NextResponse.json({ provider, status: 'configured' });
}
