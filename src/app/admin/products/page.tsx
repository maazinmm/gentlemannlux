'use client';

import { useCallback, useEffect, useState } from 'react';
import { Archive, Download, History, Plus, Upload, X } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatDateShort } from '@/lib/utils';

interface Variant {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  stockCount: number;
  costPriceCents: number;
  retailPriceCents: number;
  compareAtPriceCents: number | null;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  description: string;
  fabricOrigin: string;
  status: string;
  featured: boolean;
  isBespokeAvailable: boolean;
  categoryId: string;
  collectionId: string | null;
  category: { name: string };
  images: Array<{ url: string; alt: string }>;
  variants: Variant[];
}

interface SimpleEntity {
  id: string;
  name: string;
}

interface AuditLog {
  id: string;
  actorEmail: string;
  delta: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdAt: string;
  variant: { sku: string; product: { name: string } };
}

export default function AdminProductsPage() {
  const { format } = useCurrency();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<SimpleEntity[]>([]);
  const [collections, setCollections] = useState<SimpleEntity[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [showAudit, setShowAudit] = useState(false);
  const [showCsv, setShowCsv] = useState(false);
  const [csvText, setCsvText] = useState('sku,stock_count,retail_price_usd\nAN-KBL-BLK-M,25,890');
  const [csvResult, setCsvResult] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    subtitle: '',
    description: '',
    fabricOrigin: 'Kente — Kumasi, Ghana',
    status: 'ACTIVE',
    featured: false,
    isBespokeAvailable: false,
    categoryId: '',
    collectionId: '',
    imageUrl: '/images/kente-blazer.jpg',
    sku: 'AN-NEW-BLK-M',
    size: 'M',
    color: 'Obsidian',
    colorHex: '#000000',
    stockCount: 10,
    costPriceDollars: 200,
    retailPriceDollars: 650,
  });
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    const [pRes, cRes, colRes] = await Promise.all([
      fetch('/api/products?includeAll=true&limit=48'),
      fetch('/api/categories'),
      fetch('/api/collections'),
    ]);
    const pData = await pRes.json();
    const cData = await cRes.json();
    const colData = await colRes.json();
    setProducts(pData.items || []);
    setCategories(cData.categories || []);
    setCollections(colData.collections || []);
    if (cData.categories?.[0] && !form.categoryId) {
      setForm((f) => ({ ...f, categoryId: cData.categories[0].id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadAuditLogs = async () => {
    const res = await fetch('/api/admin/audit-logs');
    const data = await res.json();
    setAuditLogs(data.logs || []);
    setShowAudit(true);
  };

  const adjustStock = async (variantId: string, delta: number) => {
    await fetch(`/api/admin/variants/${variantId}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta, reason: delta > 0 ? 'Quick restock' : 'Manual shrinkage / pull' }),
    });
    loadData();
  };

  const archiveProduct = async (id: string) => {
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    loadData();
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/uploads', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.url) setForm((f) => ({ ...f, imageUrl: data.url }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const payload = {
      name: form.name,
      subtitle: form.subtitle,
      description: form.description,
      fabricOrigin: form.fabricOrigin,
      status: form.status,
      featured: form.featured,
      isBespokeAvailable: form.isBespokeAvailable,
      categoryId: form.categoryId || categories[0]?.id,
      collectionId: form.collectionId || null,
      images: [{ url: form.imageUrl, alt: form.name }],
      variants: [
        {
          sku: form.sku,
          size: form.size,
          color: form.color,
          colorHex: form.colorHex,
          stockCount: Number(form.stockCount),
          costPriceCents: Math.round(Number(form.costPriceDollars) * 100),
          retailPriceCents: Math.round(Number(form.retailPriceDollars) * 100),
        },
      ],
    };

    const res = await fetch(editingId ? `/api/products/${editingId}` : '/api/products', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingId ? { ...payload, variants: undefined } : payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || 'Could not save product.');
      return;
    }
    setShowModal(false);
    setEditingId(null);
    loadData();
  };

  const handleCsvImport = async () => {
    setCsvResult('');
    const res = await fetch('/api/products/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: csvText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCsvResult(data.error || 'Import failed.');
      return;
    }
    setCsvResult(`Updated ${data.updated} SKU(s). Skipped: ${data.skipped?.length || 0}.`);
    loadData();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-micro">Inventory & Catalog</p>
          <h1 className="mt-1 text-3xl font-medium tracking-editorial">Catalog & Stock.</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={loadAuditLogs} className="btn-secondary py-2 px-4 text-xs">
            <History className="h-3.5 w-3.5" /> Audit Log
          </button>
          <button onClick={() => setShowCsv(true)} className="btn-secondary py-2 px-4 text-xs">
            <Upload className="h-3.5 w-3.5" /> Bulk CSV
          </button>
          <a href="/api/products/export" className="btn-secondary py-2 px-4 text-xs">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
          <button
            onClick={() => {
              setEditingId(null);
              setShowModal(true);
            }}
            className="btn-primary py-2 px-4 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> New Product
          </button>
        </div>
      </div>

      {/* Products & Inline Stock Table */}
      <div className="space-y-4">
        {products.map((p) => (
          <div key={p.id} className="rounded-2xl border border-black/8 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/6 pb-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-12 overflow-hidden rounded-lg bg-noir-surface flex-shrink-0">
                  <img src={p.images[0]?.url || '/images/kente-blazer.jpg'} alt={p.name} className="h-full w-full object-cover" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-medium text-noir-ink">{p.name}</h2>
                    <span className="rounded-full bg-noir-surface px-2 py-0.5 text-[10px] font-medium uppercase">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs text-noir-muted">{p.category.name} · {p.fabricOrigin}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setEditingId(p.id);
                    setForm({
                      ...form,
                      name: p.name,
                      subtitle: p.subtitle || '',
                      description: p.description,
                      fabricOrigin: p.fabricOrigin,
                      status: p.status,
                      featured: p.featured,
                      isBespokeAvailable: p.isBespokeAvailable,
                      categoryId: p.categoryId,
                      collectionId: p.collectionId || '',
                      imageUrl: p.images[0]?.url || '/images/kente-blazer.jpg',
                    });
                    setShowModal(true);
                  }}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Edit
                </button>
                {p.status !== 'ARCHIVED' && (
                  <button
                    onClick={() => archiveProduct(p.id)}
                    className="btn-ghost px-2 text-xs text-noir-muted hover:text-black"
                    title="Archive product"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-[0.1em] text-noir-muted">
                    <th className="py-2 font-medium">SKU</th>
                    <th className="py-2 font-medium">Color / Size</th>
                    <th className="py-2 font-medium">Cost</th>
                    <th className="py-2 font-medium">Retail</th>
                    <th className="py-2 font-medium text-right">Stock Adjustment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {p.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2 font-mono font-medium">{v.sku}</td>
                      <td className="py-2 text-noir-muted">{v.color} / {v.size}</td>
                      <td className="py-2 text-noir-muted">{format(v.costPriceCents)}</td>
                      <td className="py-2 font-medium">{format(v.retailPriceCents)}</td>
                      <td className="py-2">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => adjustStock(v.id, -1)}
                            className="h-6 w-6 rounded-full border border-black/15 hover:bg-black hover:text-white"
                          >
                            −
                          </button>
                          <span className={`min-w-[28px] text-center font-medium ${v.stockCount <= 3 ? 'underline' : ''}`}>
                            {v.stockCount}
                          </span>
                          <button
                            onClick={() => adjustStock(v.id, 1)}
                            className="h-6 w-6 rounded-full border border-black/15 hover:bg-black hover:text-white"
                          >
                            +
                          </button>
                          <button
                            onClick={() => adjustStock(v.id, 10)}
                            className="rounded-full bg-noir-surface px-2 py-0.5 text-[10px] font-medium hover:bg-black hover:text-white"
                          >
                            +10
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Product Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <form onSubmit={handleSaveProduct} className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-medium">{editingId ? 'Edit Product' : 'Create Product'}</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input required placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-editorial sm:col-span-2" />
              <input placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-editorial sm:col-span-2" />
              <textarea required rows={3} placeholder="Editorial description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-editorial sm:col-span-2" />
              <input required placeholder="Fabric origin" value={form.fabricOrigin} onChange={(e) => setForm({ ...form, fabricOrigin: e.target.value })} className="input-editorial" />
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input-editorial">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={form.collectionId} onChange={(e) => setForm({ ...form, collectionId: e.target.value })} className="input-editorial">
                <option value="">No collection</option>
                {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-editorial">
                <option value="ACTIVE">ACTIVE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-xs text-noir-muted">Image URL or upload file</label>
                <div className="flex gap-2">
                  <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-editorial flex-1" />
                  <label className="btn-secondary cursor-pointer whitespace-nowrap text-xs">
                    Upload
                    <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
                  </label>
                </div>
              </div>
              {!editingId && (
                <>
                  <input required placeholder="Initial SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input-editorial" />
                  <input required placeholder="Color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="input-editorial" />
                  <input required placeholder="Size" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="input-editorial" />
                  <input type="number" placeholder="Initial stock" value={form.stockCount} onChange={(e) => setForm({ ...form, stockCount: Number(e.target.value) })} className="input-editorial" />
                  <input type="number" placeholder="Cost (USD)" value={form.costPriceDollars} onChange={(e) => setForm({ ...form, costPriceDollars: Number(e.target.value) })} className="input-editorial" />
                  <input type="number" placeholder="Retail (USD)" value={form.retailPriceDollars} onChange={(e) => setForm({ ...form, retailPriceDollars: Number(e.target.value) })} className="input-editorial" />
                </>
              )}
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-black" />
                Featured on homepage
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={form.isBespokeAvailable} onChange={(e) => setForm({ ...form, isBespokeAvailable: e.target.checked })} className="accent-black" />
                Bespoke measurements eligible
              </label>
            </div>
            {msg && <p className="text-xs text-black">{msg}</p>}
            <button type="submit" className="btn-primary w-full py-3">Save Product</button>
          </form>
        </div>
      )}

      {/* Bulk CSV Modal */}
      {showCsv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCsv(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Bulk CSV Stock & Price Import</h3>
              <button onClick={() => setShowCsv(false)}><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs text-noir-muted">Paste CSV rows matching SKUs (`sku,stock_count,retail_price_usd`). Every stock delta writes to the audit log.</p>
            <textarea rows={7} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="input-editorial font-mono text-xs" />
            <button onClick={handleCsvImport} className="btn-primary w-full">Apply CSV Import</button>
            {csvResult && <p className="text-xs text-noir-ink">{csvResult}</p>}
          </div>
        </div>
      )}

      {/* Stock Audit Drawer */}
      {showAudit && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/35 backdrop-blur-sm" onClick={() => setShowAudit(false)} />
          <div className="relative z-10 h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/8 pb-4">
              <h3 className="text-base font-medium">Inventory Audit Log</h3>
              <button onClick={() => setShowAudit(false)}><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4 divide-y divide-black/6 text-xs">
              {auditLogs.map((l) => (
                <div key={l.id} className="py-3">
                  <div className="flex justify-between">
                    <span className="font-mono font-medium">{l.variant.sku}</span>
                    <span className="font-medium">{l.delta > 0 ? `+${l.delta}` : l.delta} ({l.previousStock} → {l.newStock})</span>
                  </div>
                  <p className="mt-0.5 text-noir-muted">{l.reason}</p>
                  <p className="mt-0.5 text-[10px] text-noir-subtle">{l.actorEmail} · {formatDateShort(l.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
