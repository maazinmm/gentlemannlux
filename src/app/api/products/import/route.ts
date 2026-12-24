import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { parseCsvLine } from '@/lib/utils';

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error || !user) return error!;

  try {
    const { csv } = await req.json();
    if (typeof csv !== 'string' || !csv.trim()) {
      return NextResponse.json({ error: 'CSV content is required.' }, { status: 400 });
    }

    const lines = csv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return NextResponse.json({ error: 'CSV must include a header row and at least one data row.' }, { status: 400 });
    }

    const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const skuIdx = header.indexOf('sku');
    const stockIdx = header.indexOf('stock_count');
    const priceIdx = header.indexOf('retail_price_usd');

    if (skuIdx === -1) {
      return NextResponse.json({ error: 'CSV header must contain a "sku" column.' }, { status: 400 });
    }

    let updated = 0;
    const skipped: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const sku = (cols[skuIdx] || '').toUpperCase();
      if (!sku) continue;

      const variant = await prisma.productVariant.findUnique({ where: { sku } });
      if (!variant) {
        skipped.push(sku);
        continue;
      }

      const nextStock = stockIdx !== -1 && cols[stockIdx] !== '' ? Math.max(0, Math.floor(Number(cols[stockIdx]))) : variant.stockCount;
      const nextPrice =
        priceIdx !== -1 && cols[priceIdx] !== '' && !Number.isNaN(Number(cols[priceIdx]))
          ? Math.max(100, Math.round(Number(cols[priceIdx]) * 100))
          : variant.retailPriceCents;

      await prisma.$transaction(async (tx) => {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stockCount: nextStock, retailPriceCents: nextPrice },
        });
        if (nextStock !== variant.stockCount) {
          await tx.stockAuditLog.create({
            data: {
              variantId: variant.id,
              actorId: user.id,
              actorEmail: user.email,
              delta: nextStock - variant.stockCount,
              previousStock: variant.stockCount,
              newStock: nextStock,
              reason: 'Bulk CSV import update',
            },
          });
        }
      });
      updated++;
    }

    return NextResponse.json({ updated, skipped });
  } catch (err) {
    console.error('[CSV IMPORT ERROR]', err);
    return NextResponse.json({ error: 'Failed to process CSV import.' }, { status: 500 });
  }
}
