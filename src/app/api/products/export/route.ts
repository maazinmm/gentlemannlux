import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireApiRole } from '@/lib/auth';
import { escapeCsvCell } from '@/lib/utils';

export async function GET() {
  const { error } = await requireApiRole(['ADMIN', 'STAFF']);
  if (error) return error;

  const variants = await prisma.productVariant.findMany({
    include: {
      product: { include: { category: true } },
    },
    orderBy: [{ product: { name: 'asc' } }, { sku: 'asc' }],
  });

  const headers = [
    'sku',
    'product_name',
    'category',
    'fabric_origin',
    'size',
    'color',
    'stock_count',
    'cost_price_usd',
    'retail_price_usd',
    'status',
  ];

  const rows = variants.map((v) =>
    [
      v.sku,
      v.product.name,
      v.product.category.name,
      v.product.fabricOrigin,
      v.size,
      v.color,
      v.stockCount,
      (v.costPriceCents / 100).toFixed(2),
      (v.retailPriceCents / 100).toFixed(2),
      v.product.status,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="atelier-noir-inventory.csv"',
    },
  });
}
