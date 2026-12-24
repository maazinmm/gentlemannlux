import { NextRequest, NextResponse } from 'next/server';
import { calculateServerQuote } from '@/lib/pricing';

export async function POST(req: NextRequest) {
  try {
    const { code, items, shippingMethod, country, currency } = await req.json();
    const quote = await calculateServerQuote({
      lines: Array.isArray(items) ? items : [],
      promoCode: code,
      shippingMethodId: shippingMethod,
      country,
      currency,
    });
    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unable to calculate quote' }, { status: 400 });
  }
}
