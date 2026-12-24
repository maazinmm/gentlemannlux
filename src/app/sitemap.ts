import { MetadataRoute } from 'next';
import { BRAND_CONFIG } from '@/lib/brand';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let productEntries: MetadataRoute.Sitemap = [];
  try {
    const products = await prisma.product.findMany({
      where: { status: 'ACTIVE' },
      select: { slug: true, updatedAt: true },
    });
    productEntries = products.map((p) => ({
      url: `${BRAND_CONFIG.siteUrl}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
  } catch {
    productEntries = [];
  }

  return [
    { url: BRAND_CONFIG.siteUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    { url: `${BRAND_CONFIG.siteUrl}/collections`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    ...productEntries,
  ];
}
