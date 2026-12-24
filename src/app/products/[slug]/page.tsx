import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { ProductDetailClient } from '@/components/storefront/ProductDetailClient';
import { ProductCard } from '@/components/storefront/ProductCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
  });
  if (!product) return { title: 'Piece Not Found' };
  return {
    title: product.name,
    description: product.subtitle || product.description.slice(0, 155),
    openGraph: {
      title: product.name,
      description: product.subtitle || product.description.slice(0, 155),
      images: product.images[0]?.url ? [{ url: product.images[0].url }] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const [product, user] = await Promise.all([
    prisma.product.findUnique({
      where: { slug: params.slug },
      include: {
        category: true,
        collection: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { retailPriceCents: 'asc' } },
        reviews: { orderBy: { createdAt: 'desc' } },
      },
    }),
    getCurrentUser(),
  ]);

  if (!product) notFound();

  const [wishlisted, related] = await Promise.all([
    user
      ? prisma.wishlistItem.findUnique({
          where: { userId_productId: { userId: user.id, productId: product.id } },
        })
      : null,
    prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { retailPriceCents: 'asc' } },
      },
      take: 4,
    }),
  ]);

  return (
    <div className="editorial-container py-10 sm:py-16">
      <ProductDetailClient product={product} initialWishlisted={Boolean(wishlisted)} />

      {related.length > 0 && (
        <section className="mt-24 border-t border-black/8 pt-16">
          <p className="label-micro">Complete the Silhouette</p>
          <h2 className="mt-2 text-2xl font-medium tracking-editorial sm:text-3xl">Related Pieces.</h2>
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
