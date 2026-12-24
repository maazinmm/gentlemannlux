'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard, ProductCardProps } from './ProductCard';

interface SimpleEntity {
  id: string;
  name: string;
  slug: string;
}

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'ONE SIZE', '40', '41', '42', '43', '44'];
const FABRICS = ['Kente', 'Adire', 'Bogolan', 'Ankara', 'Aso-Oke', 'Linen', 'Leather'];

export function CatalogClient({
  categories,
  collections,
}: {
  categories: SimpleEntity[];
  collections: SimpleEntity[];
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const [q, setQ] = useState(sp.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(q);
  const [category, setCategory] = useState(sp.get('category') || '');
  const [collection, setCollection] = useState(sp.get('collection') || '');
  const [fabric, setFabric] = useState(sp.get('fabric') || '');
  const [size, setSize] = useState(sp.get('size') || '');
  const [inStock, setInStock] = useState(sp.get('inStock') === 'true');
  const [maxPrice, setMaxPrice] = useState(sp.get('maxPrice') || '');
  const [sort, setSort] = useState(sp.get('sort') || 'featured');
  const [page, setPage] = useState(Number(sp.get('page')) || 1);
  const [showFilters, setShowFilters] = useState(false);

  const [products, setProducts] = useState<Array<ProductCardProps['product']>>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQ) params.set('q', debouncedQ);
    if (category) params.set('category', category);
    if (collection) params.set('collection', collection);
    if (fabric) params.set('fabric', fabric);
    if (size) params.set('size', size);
    if (inStock) params.set('inStock', 'true');
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort && sort !== 'featured') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    const queryStr = params.toString();
    router.replace(queryStr ? `/collections?${queryStr}` : '/collections', { scroll: false });

    setLoading(true);
    fetch(`/api/products?${queryStr}&limit=12`)
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.items || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [debouncedQ, category, collection, fabric, size, inStock, maxPrice, sort, page, router]);

  const clearAll = () => {
    setQ('');
    setDebouncedQ('');
    setCategory('');
    setCollection('');
    setFabric('');
    setSize('');
    setInStock(false);
    setMaxPrice('');
    setSort('featured');
    setPage(1);
  };

  const hasFilters = Boolean(debouncedQ || category || collection || fabric || size || inStock || maxPrice);

  return (
    <div>
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-muted" strokeWidth={1.5} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pieces, textiles, cities..."
            className="input-editorial rounded-full py-2.5 pl-10 pr-4"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn-secondary px-4 py-2 text-xs lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <span className="hidden text-xs text-noir-muted sm:inline">{pagination.total} results</span>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-black/12 bg-white px-4 py-2 text-[13px] text-noir-ink focus:border-black focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Quick Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          onClick={() => {
            setCategory('');
            setPage(1);
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
            !category ? 'bg-black text-white' : 'bg-noir-surface text-noir-ink hover:bg-black/10'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setCategory(category === cat.slug ? '' : cat.slug);
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              category === cat.slug ? 'bg-black text-white' : 'bg-noir-surface text-noir-ink hover:bg-black/10'
            }`}
          >
            {cat.name}
          </button>
        ))}
        {hasFilters && (
          <button onClick={clearAll} className="ml-2 inline-flex items-center gap-1 text-xs text-noir-muted hover:text-black">
            <X className="h-3 w-3" /> Reset filters
          </button>
        )}
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Facet Sidebar */}
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block lg:col-span-3`}>
          <div className="sticky top-20 space-y-8 rounded-2xl bg-noir-surfaceAlt p-6 hairline">
            <div>
              <p className="label-micro">Collection</p>
              <div className="mt-3 space-y-2">
                {collections.map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                    <input
                      type="radio"
                      name="collection"
                      checked={collection === c.slug}
                      onChange={() => {
                        setCollection(collection === c.slug ? '' : c.slug);
                        setPage(1);
                      }}
                      className="accent-black"
                    />
                    <span className={collection === c.slug ? 'font-medium text-black' : 'text-noir-muted'}>{c.name}</span>
                  </label>
                ))}
                {collection && (
                  <button onClick={() => setCollection('')} className="text-[11px] text-noir-subtle underline">
                    All collections
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-black/8 pt-6">
              <p className="label-micro">Textile / Origin</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {FABRICS.map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFabric(fabric === f ? '' : f);
                      setPage(1);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                      fabric === f ? 'bg-black text-white' : 'border border-black/12 bg-white text-noir-ink hover:border-black'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-black/8 pt-6">
              <p className="label-micro">Size</p>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSize(size === s ? '' : s);
                      setPage(1);
                    }}
                    className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                      size === s ? 'bg-black text-white' : 'border border-black/12 bg-white text-noir-ink hover:border-black'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-black/8 pt-6">
              <p className="label-micro">Max Price (USD)</p>
              <input
                type="number"
                placeholder="e.g. 1000"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className="input-editorial mt-3 py-2 text-xs"
              />
            </div>

            <div className="border-t border-black/8 pt-6">
              <label className="flex cursor-pointer items-center justify-between text-[13px]">
                <span>In-stock only</span>
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => {
                    setInStock(e.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 accent-black"
                />
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse space-y-3">
                  <div className="aspect-[3/4] rounded-2xl bg-noir-surface" />
                  <div className="h-3 w-1/3 rounded bg-noir-surface" />
                  <div className="h-4 w-3/4 rounded bg-noir-surface" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-noir-surfaceAlt py-24 text-center hairline">
              <p className="text-lg font-medium">No matching pieces.</p>
              <p className="mt-2 text-sm text-noir-muted">Try adjusting your filters or clearing the search query.</p>
              <button onClick={clearAll} className="btn-secondary mt-6">
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-14 flex items-center justify-center gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary px-5 py-2 text-xs"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-noir-muted">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary px-5 py-2 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
