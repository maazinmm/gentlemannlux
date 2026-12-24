'use client';

import Link from 'next/link';
import { useCurrency } from '@/contexts/CurrencyContext';

export interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    subtitle?: string | null;
    fabricOrigin: string;
    featured?: boolean;
    images: Array<{ url: string; alt: string }>;
    variants: Array<{ retailPriceCents: number; compareAtPriceCents?: number | null; stockCount: number }>;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const { format } = useCurrency();
  const primaryImage = product.images[0]?.url || '/images/kente-blazer.jpg';
  const minPrice = product.variants.length
    ? Math.min(...product.variants.map((v) => v.retailPriceCents))
    : 0;
  const compareAt = product.variants.find((v) => v.compareAtPriceCents)?.compareAtPriceCents;
  const totalStock = product.variants.reduce((s, v) => s + v.stockCount, 0);

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-noir-surface">
        <img
          src={primaryImage}
          alt={product.images[0]?.alt || product.name}
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-editorial group-hover:scale-[1.035]"
        />
        {totalStock === 0 && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-white/90 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-black backdrop-blur-sm">
            Waitlist
          </span>
        )}
        {totalStock > 0 && totalStock <= 5 && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-black/85 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-white backdrop-blur-sm">
            Limited ({totalStock})
          </span>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.06em] uppercase text-noir-muted line-clamp-1">
            {product.fabricOrigin.split('—')[0].trim()}
          </p>
          <h3 className="mt-1 text-[14px] font-medium tracking-[-0.01em] text-noir-ink line-clamp-1 transition-opacity group-hover:opacity-70">
            {product.name}
          </h3>
        </div>
        <div className="flex flex-col items-end flex-shrink-0">
          <span className="text-[14px] font-medium text-noir-ink">{format(minPrice)}</span>
          {compareAt && compareAt > minPrice && (
            <span className="text-[11px] text-noir-subtle line-through">{format(compareAt)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
