'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Heart, Ruler, ShieldCheck, Star, Truck, ZoomIn } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/AuthContext';
import { SizeGuideModal } from './SizeGuideModal';

interface Variant {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  stockCount: number;
  retailPriceCents: number;
  compareAtPriceCents: number | null;
}

interface Review {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string | Date;
}

interface ProductDetailProps {
  product: {
    id: string;
    name: string;
    slug: string;
    subtitle: string | null;
    description: string;
    fabricOrigin: string;
    careInstructions: string | null;
    isBespokeAvailable: boolean;
    leadTimeDays: number;
    sizingChartJson: string | null;
    category: { name: string; slug: string };
    collection: { name: string; slug: string } | null;
    images: Array<{ id: string; url: string; alt: string }>;
    variants: Variant[];
    reviews: Review[];
  };
  initialWishlisted: boolean;
}

export function ProductDetailClient({ product, initialWishlisted }: ProductDetailProps) {
  const { addItem } = useCart();
  const { format } = useCurrency();
  const { user } = useAuth();

  const colors = Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries());
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedColor, setSelectedColor] = useState(colors[0]?.[0] || '');
  const matchingSizes = product.variants.filter((v) => v.color === selectedColor);
  const [selectedVariantId, setSelectedVariantId] = useState(matchingSizes[0]?.id || product.variants[0]?.id || '');

  const [bespokeMode, setBespokeMode] = useState(false);
  const [measurements, setMeasurements] = useState({ chest: '', waist: '', shoulder: '', length: '' });
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [adding, setAdding] = useState(false);

  const [reviews, setReviews] = useState<Review[]>(product.reviews);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '', authorName: '' });
  const [reviewMsg, setReviewMsg] = useState('');

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const first = product.variants.find((v) => v.color === color);
    if (first) setSelectedVariantId(first.id);
  };

  const handleAddToBag = async () => {
    if (!activeVariant || activeVariant.stockCount <= 0) return;
    setAdding(true);
    try {
      await addItem({
        variantId: activeVariant.id,
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        sku: activeVariant.sku,
        size: bespokeMode ? `${activeVariant.size} (Bespoke)` : activeVariant.size,
        color: activeVariant.color,
        unitPriceCents: activeVariant.retailPriceCents,
        stockCount: activeVariant.stockCount,
        imageUrl: product.images[0]?.url ?? null,
        quantity: 1,
        customMeasurementsJson: bespokeMode ? JSON.stringify(measurements) : null,
      });
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      window.location.href = `/auth/login?next=/products/${product.slug}`;
      return;
    }
    const res = await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id }),
    });
    const data = await res.json();
    if (typeof data.wishlisted === 'boolean') setWishlisted(data.wishlisted);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg('');
    const res = await fetch(`/api/products/${product.id}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setReviewMsg(data.error || 'Could not submit review.');
      return;
    }
    setReviews((prev) => [data.review, ...prev]);
    setReviewForm({ rating: 5, title: '', body: '', authorName: '' });
    setReviewMsg('Thank you. Your review has been published.');
  };

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="mb-8 flex items-center gap-2 text-xs text-noir-muted">
        <Link href="/" className="hover:text-black">Home</Link>
        <span>/</span>
        <Link href={`/collections?category=${product.category.slug}`} className="hover:text-black">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-noir-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div
            onClick={() => setZoomed(!zoomed)}
            className="group relative aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-3xl bg-noir-surface"
          >
            <img
              src={product.images[activeImage]?.url || '/images/kente-blazer.jpg'}
              alt={product.images[activeImage]?.alt || product.name}
              className={`h-full w-full object-cover transition-transform duration-700 ease-editorial ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'group-hover:scale-[1.03]'
              }`}
            />
            <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-medium backdrop-blur-sm">
              <ZoomIn className="h-3.5 w-3.5" /> {zoomed ? 'Click to reset' : 'Click to zoom'}
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => {
                    setActiveImage(i);
                    setZoomed(false);
                  }}
                  className={`aspect-[3/4] overflow-hidden rounded-xl bg-noir-surface border transition-all ${
                    activeImage === i ? 'border-black' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.alt} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Details Column */}
        <div className="lg:col-span-5">
          <div className="sticky top-20">
            <div className="flex items-center justify-between gap-2">
              <p className="label-micro">{product.fabricOrigin}</p>
              {avgRating && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-noir-ink">
                  <Star className="h-3.5 w-3.5 fill-black text-black" />
                  {avgRating} ({reviews.length})
                </span>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-medium tracking-editorial text-black sm:text-4xl">
              {product.name}
            </h1>
            {product.subtitle && <p className="mt-2 text-[15px] text-noir-muted">{product.subtitle}</p>}

            <div className="mt-6 flex items-baseline gap-3">
              <span className="text-2xl font-medium tracking-tight text-black">
                {activeVariant ? format(activeVariant.retailPriceCents) : ''}
              </span>
              {activeVariant?.compareAtPriceCents && (
                <span className="text-sm text-noir-subtle line-through">
                  {format(activeVariant.compareAtPriceCents)}
                </span>
              )}
            </div>

            {/* Color Selector */}
            <div className="mt-8 border-t border-black/8 pt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="label-micro">Color</span>
                <span className="font-medium text-noir-ink">{selectedColor}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {colors.map(([color, hex]) => (
                  <button
                    key={color}
                    onClick={() => handleSelectColor(color)}
                    className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition-all ${
                      selectedColor === color ? 'border-black bg-noir-surface font-medium' : 'border-black/12 hover:border-black/40'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: hex }} />
                    {color}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <span className="label-micro">Size</span>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-noir-muted underline-offset-4 hover:text-black hover:underline"
                >
                  <Ruler className="h-3.5 w-3.5" /> Size guide
                </button>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                {matchingSizes.map((v) => {
                  const isSelected = v.id === activeVariant?.id;
                  const outOfStock = v.stockCount <= 0;
                  return (
                    <button
                      key={v.id}
                      disabled={outOfStock}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-xl border py-2.5 text-xs font-medium transition-all ${
                        isSelected
                          ? 'border-black bg-black text-white'
                          : outOfStock
                          ? 'border-black/6 bg-noir-surface text-noir-subtle line-through cursor-not-allowed'
                          : 'border-black/12 bg-white text-noir-ink hover:border-black'
                      }`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stock indicator */}
            {activeVariant && (
              <div className="mt-4 flex items-center gap-2 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeVariant.stockCount === 0
                      ? 'bg-neutral-300'
                      : activeVariant.stockCount <= 5
                      ? 'bg-neutral-600'
                      : 'bg-black'
                  }`}
                />
                <span className="text-noir-muted">
                  {activeVariant.stockCount === 0
                    ? 'Currently out of stock'
                    : activeVariant.stockCount <= 5
                    ? `Only ${activeVariant.stockCount} remaining in archive (${activeVariant.sku})`
                    : `In stock — ready to dispatch (${activeVariant.sku})`}
                </span>
              </div>
            )}

            {/* Bespoke custom measurements toggle */}
            {product.isBespokeAvailable && (
              <div className="mt-6 rounded-2xl bg-noir-surfaceAlt p-4 hairline">
                <label className="flex cursor-pointer items-center justify-between text-[13px]">
                  <span className="font-medium">Add bespoke measurements</span>
                  <input
                    type="checkbox"
                    checked={bespokeMode}
                    onChange={(e) => setBespokeMode(e.target.checked)}
                    className="h-4 w-4 accent-black"
                  />
                </label>
                {bespokeMode && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <input
                      placeholder="Chest (cm)"
                      value={measurements.chest}
                      onChange={(e) => setMeasurements((m) => ({ ...m, chest: e.target.value }))}
                      className="input-editorial py-2 text-xs"
                    />
                    <input
                      placeholder="Waist (cm)"
                      value={measurements.waist}
                      onChange={(e) => setMeasurements((m) => ({ ...m, waist: e.target.value }))}
                      className="input-editorial py-2 text-xs"
                    />
                    <input
                      placeholder="Shoulder (cm)"
                      value={measurements.shoulder}
                      onChange={(e) => setMeasurements((m) => ({ ...m, shoulder: e.target.value }))}
                      className="input-editorial py-2 text-xs"
                    />
                    <input
                      placeholder="Length (cm)"
                      value={measurements.length}
                      onChange={(e) => setMeasurements((m) => ({ ...m, length: e.target.value }))}
                      className="input-editorial py-2 text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="mt-8 flex items-center gap-3">
              <button
                onClick={handleAddToBag}
                disabled={adding || !activeVariant || activeVariant.stockCount <= 0}
                className="btn-primary flex-1 py-4 text-[14px]"
              >
                {activeVariant && activeVariant.stockCount > 0
                  ? adding
                    ? 'Adding...'
                    : 'Add to Bag'
                  : 'Sold Out'}
              </button>
              <button
                onClick={handleWishlist}
                className="flex h-[50px] w-[50px] items-center justify-center rounded-full border border-black/15 transition-colors hover:border-black"
                aria-label="Toggle wishlist"
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-black text-black' : 'text-noir-ink'}`} strokeWidth={1.5} />
              </button>
            </div>

            {/* Description & Meta */}
            <div className="mt-10 space-y-6 border-t border-black/8 pt-8 text-[14px] leading-relaxed text-noir-muted">
              <p>{product.description}</p>
              {product.careInstructions && (
                <div>
                  <p className="label-micro">Garment Care</p>
                  <p className="mt-2 text-[13px]">{product.careInstructions}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 pt-2 text-[12px]">
                <div className="flex items-start gap-2.5">
                  <Truck className="mt-0.5 h-4 w-4 text-black flex-shrink-0" strokeWidth={1.5} />
                  <span>Dispatches in {product.leadTimeDays} business days via insured courier.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-black flex-shrink-0" strokeWidth={1.5} />
                  <span>Authenticity & origin certificate included.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Verified Reviews */}
      <section className="mt-24 border-t border-black/8 pt-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="label-micro">Collector Feedback</p>
            <h2 className="mt-2 text-2xl font-medium tracking-editorial sm:text-3xl">Verified Reviews.</h2>
            <p className="mt-2 text-sm text-noir-muted">
              {reviews.length > 0 ? `${avgRating} out of 5 across ${reviews.length} reviews.` : 'Be the first to review this piece.'}
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-8 space-y-4 rounded-2xl bg-noir-surfaceAlt p-6 hairline">
              <p className="text-xs font-medium text-noir-ink">Write a review</p>
              {!user && (
                <input
                  required
                  placeholder="Your name"
                  value={reviewForm.authorName}
                  onChange={(e) => setReviewForm((f) => ({ ...f, authorName: e.target.value }))}
                  className="input-editorial py-2.5 text-xs"
                />
              )}
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                    aria-label={`${star} stars`}
                  >
                    <Star className={`h-4 w-4 ${star <= reviewForm.rating ? 'fill-black text-black' : 'text-black/20'}`} />
                  </button>
                ))}
              </div>
              <input
                required
                placeholder="Headline"
                value={reviewForm.title}
                onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                className="input-editorial py-2.5 text-xs"
              />
              <textarea
                required
                rows={3}
                placeholder="Share your impression of fit, drape, and textile craft..."
                value={reviewForm.body}
                onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                className="input-editorial py-2.5 text-xs"
              />
              <button type="submit" className="btn-primary w-full py-2.5 text-xs">
                Publish Review
              </button>
              {reviewMsg && <p className="text-xs text-noir-muted">{reviewMsg}</p>}
            </form>
          </div>

          <div className="lg:col-span-7 divide-y divide-black/8">
            {reviews.map((r) => (
              <article key={r.id} className="py-6 first:pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-noir-ink">{r.authorName}</span>
                    {r.verifiedPurchase && (
                      <span className="rounded-full bg-noir-surface px-2.5 py-0.5 text-[10px] font-medium text-noir-ink">
                        Verified Collector
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3 w-3 fill-black text-black" />
                    ))}
                  </div>
                </div>
                <h3 className="mt-2 text-sm font-medium text-noir-ink">{r.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-noir-muted">{r.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        sizingChartJson={product.sizingChartJson}
        title={product.name}
      />
    </div>
  );
}
