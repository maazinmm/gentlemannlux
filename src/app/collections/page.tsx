import { prisma } from '@/lib/db';
import { CatalogClient } from '@/components/storefront/CatalogClient';

export const dynamic = 'force-dynamic';

export default async function CollectionsPage() {
  const [categories, collections] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.collection.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);

  return (
    <div className="editorial-container py-12 sm:py-16">
      <div className="mb-10 border-b border-black/8 pb-8">
        <p className="label-micro">Archive & Seasonal Catalog</p>
        <h1 className="mt-2 text-4xl font-medium tracking-editorial sm:text-5xl">All Pieces.</h1>
        <p className="mt-3 max-w-xl text-[14px] text-noir-muted">
          Filter by craft origin, silhouette, size, or availability. Every garment is stocked in limited runs and shipped worldwide.
        </p>
      </div>
      <CatalogClient categories={categories} collections={collections} />
    </div>
  );
}
