import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { prisma } from '@/lib/db';
import { ProductCard } from '@/components/storefront/ProductCard';
import { NewsletterForm } from '@/components/storefront/NewsletterForm';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [featuredProducts, categories, collections, slots] = await Promise.all([
    prisma.product.findMany({
      where: { status: 'ACTIVE', featured: true },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { retailPriceCents: 'asc' } },
      },
      take: 8,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.collection.findMany({ where: { isFeatured: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.homepageSlot.findMany({ where: { active: true } }),
  ]);

  const slotMap = Object.fromEntries(slots.map((s) => [s.key, s]));
  const hero = slotMap.HERO_PRIMARY ?? {
    title: 'Monolith 01.',
    subtitle: 'African Heritage. Architectural Form.',
    ctaLabel: 'Explore the Collection',
    ctaHref: '/collections?collection=monolith-01',
    imageUrl: '/images/hero-campaign.jpg',
  };
  const banner = slotMap.EDITORIAL_BANNER ?? {
    title: 'Indigo Noire.',
    subtitle: 'Hand-dyed Adire linen, stripped to pure shadow and light.',
    ctaLabel: 'Shop Indigo Noire',
    ctaHref: '/collections?collection=indigo-noire',
    imageUrl: '/images/editorial-lookbook.jpg',
  };
  const story = slotMap.ARTISAN_STORY ?? {
    title: 'Woven in Kumasi. Tailored for Everywhere.',
    subtitle:
      'Each Kente jacquard and Bogolan panel begins at a family-owned loom across West Africa, preserving centuries of geometric language within stark contemporary proportions.',
    ctaLabel: 'Discover Our Craft',
    ctaHref: '/collections?category=textiles',
    imageUrl: '/images/artisan-story.jpg',
  };

  return (
    <div className="bg-white">
      {/* 1. Full-Bleed Campaign Hero */}
      <section className="relative min-h-[82vh] w-full overflow-hidden bg-[#F5F5F7]">
        <img
          src={hero.imageUrl || '/images/hero-campaign.jpg'}
          alt={hero.title}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/92 via-white/55 to-transparent" />
        <div className="editorial-container relative z-10 flex min-h-[82vh] flex-col justify-end pb-16 pt-28 sm:justify-center sm:pb-0 sm:pt-0">
          <div className="max-w-xl animate-fade-up">
            <p className="label-micro text-black/60">Autumn / Winter Capsule</p>
            <h1 className="mt-4 text-5xl font-medium leading-[1.03] tracking-editorial text-black sm:text-7xl">
              {hero.title}
            </h1>
            <p className="mt-5 text-[18px] font-normal leading-relaxed text-noir-ink/75 sm:text-[21px]">
              {hero.subtitle}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={hero.ctaHref || '/collections'} className="btn-primary px-7 py-3.5 text-[14px]">
                {hero.ctaLabel || 'Explore the Collection'}
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <Link href="/collections?category=bespoke" className="btn-secondary px-7 py-3.5 text-[14px]">
                Book Bespoke
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Strip */}
      <section className="editorial-container py-20 sm:py-24">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label-micro">Departments</p>
            <h2 className="mt-2 text-3xl font-medium tracking-editorial sm:text-4xl">The Wardrobe System.</h2>
          </div>
          <Link href="/collections" className="btn-ghost">
            View all <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/collections?category=${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl bg-noir-surface hairline transition-all duration-300 hover:border-black/25"
            >
              <div className="aspect-[4/5] w-full overflow-hidden">
                <img
                  src={cat.imageUrl || '/images/kente-blazer.jpg'}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-700 ease-editorial group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between p-4">
                <span className="text-[13px] font-medium text-noir-ink">{cat.name}</span>
                <ArrowRight className="h-3.5 w-3.5 text-noir-muted transition-transform group-hover:translate-x-0.5 group-hover:text-black" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Drops */}
      <section className="hairline-t bg-white py-20 sm:py-28">
        <div className="editorial-container">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="label-micro">Featured Drops</p>
              <h2 className="mt-2 text-3xl font-medium tracking-editorial sm:text-4xl">Precision-Cut Heritage.</h2>
            </div>
            <Link href="/collections" className="btn-ghost">
              Shop full archive <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Asymmetric Editorial Lookbook */}
      <section className="bg-noir-surface py-20 sm:py-28">
        <div className="editorial-container">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-3xl bg-white">
                <img
                  src={banner.imageUrl || '/images/editorial-lookbook.jpg'}
                  alt={banner.title}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
                />
              </div>
            </div>
            <div className="lg:col-span-5 lg:pl-8">
              <p className="label-micro">Editorial Monograph</p>
              <h2 className="mt-3 text-4xl font-medium tracking-editorial text-black sm:text-5xl">
                {banner.title}
              </h2>
              <p className="mt-5 text-[16px] leading-relaxed text-noir-muted">{banner.subtitle}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={banner.ctaHref || '/collections'} className="btn-primary">
                  {banner.ctaLabel || 'Explore'}
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-black/8 pt-6">
                {collections.map((c) => (
                  <Link key={c.id} href={`/collections?collection=${c.slug}`} className="group">
                    <p className="text-[12px] font-medium text-noir-ink group-hover:underline">{c.name}</p>
                    <p className="mt-0.5 text-[11px] text-noir-muted line-clamp-1">{c.subtitle}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Designer & Artisan Story */}
      <section className="editorial-container py-24 sm:py-32">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="order-2 lg:order-1 lg:pr-10">
            <p className="label-micro">Provenance & Craft</p>
            <h2 className="mt-3 text-3xl font-medium tracking-editorial text-black sm:text-5xl">
              {story.title}
            </h2>
            <p className="mt-6 text-[16px] leading-relaxed text-noir-muted">{story.subtitle}</p>
            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-black/8 pt-8">
              <div>
                <dt className="text-3xl font-medium tracking-editorial text-black">48h</dt>
                <dd className="mt-1 text-xs text-noir-muted">Per hand-loomed stole</dd>
              </div>
              <div>
                <dt className="text-3xl font-medium tracking-editorial text-black">6</dt>
                <dd className="mt-1 text-xs text-noir-muted">Artisan partner regions</dd>
              </div>
              <div>
                <dt className="text-3xl font-medium tracking-editorial text-black">100%</dt>
                <dd className="mt-1 text-xs text-noir-muted">Traceable origins</dd>
              </div>
            </dl>
            <Link href={story.ctaHref || '/collections?category=textiles'} className="btn-secondary mt-9">
              {story.ctaLabel || 'Discover Our Craft'}
            </Link>
          </div>
          <div className="order-1 lg:order-2">
            <div className="aspect-[4/5] w-full overflow-hidden rounded-3xl bg-noir-surface">
              <img
                src={story.imageUrl || '/images/artisan-story.jpg'}
                alt="Artisan craft"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Private Drops Newsletter (Matte Black Editorial Band) */}
      <section className="bg-black py-24 text-center text-white sm:py-28">
        <div className="editorial-container">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50">
            Private Dispatch
          </p>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-medium tracking-editorial sm:text-5xl">
            First access to numbered capsules and trunk shows.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14px] text-white/60">
            Occasional notes from our studios in Accra, Lagos, London, and Paris. Use code{' '}
            <span className="font-mono text-white">NOIR10</span> for your first acquisition.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
