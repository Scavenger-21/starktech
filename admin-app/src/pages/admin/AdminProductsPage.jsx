import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

// ── Product Form Modal ────────────────────────────────────────────────────────
function ProductFormModal({ product, categories, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState({
    id: product?.id ?? '',
    name: product?.name ?? '',
    slug: product?.slug ?? '',
    description: product?.description ?? '',
    price: product?.price ?? '',
    original_price: product?.original_price ?? '',
    stock: product?.stock ?? '',
    category_id: product?.category_id ?? '',
    is_active: product?.is_active ?? true,
    featured: product?.featured ?? false,
    image: product?.image ?? '',
    tag: product?.tag ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description,
        price: parseFloat(form.price) || 0,
        original_price: form.original_price ? parseFloat(form.original_price) : null,
        stock: parseInt(form.stock, 10) || 0,
        category_id: form.category_id || null,
        is_active: form.is_active,
        featured: form.featured,
        image: form.image,
        tag: form.tag || null,
        updated_at: new Date().toISOString(),
      };

      let err;
      if (isEdit) {
        ({ error: err } = await supabase.from('products').update(payload).eq('id', product.id));
      } else {
        ({ error: err } = await supabase.from('products').insert({ ...payload, id: form.id }));
      }
      if (err) throw err;
      onSaved();
    } catch (err) {
      setError(err.message ?? 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const labelClass = "block text-[10px] font-semibold text-[#6B7280] mb-1 uppercase tracking-wider";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
      <div className="bg-white border border-[#E8E6E0] rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E0]">
          <h2 className="text-sm font-semibold text-[#172330]">{isEdit ? 'Edit Product' : 'New Product'}</h2>
          <button onClick={onClose} className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {error && (
            <div className="px-3.5 py-2 bg-red-50 border border-red-200 rounded text-red-700 text-xs">{error}</div>
          )}
          {!isEdit && (
            <div>
              <label className={labelClass}>Product ID</label>
              <input required className="admin-input w-full" value={form.id} onChange={(e) => set('id', e.target.value)} placeholder="e.g. p-pcb-001" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Product Name</label>
              <input required className="admin-input w-full" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Product name" />
            </div>
            <div>
              <label className={labelClass}>Slug</label>
              <input required className="admin-input w-full" value={form.slug} onChange={(e) => set('slug', e.target.value)} placeholder="product-slug" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea rows={3} className="admin-input w-full resize-none" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Detailed description…" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Price (₹)</label>
              <input required type="number" min="0" step="0.01" className="admin-input w-full" value={form.price} onChange={(e) => set('price', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Original Price (₹)</label>
              <input type="number" min="0" step="0.01" className="admin-input w-full" value={form.original_price} onChange={(e) => set('original_price', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Stock Quantity</label>
              <input required type="number" min="0" className="admin-input w-full" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Category</label>
              <select className="admin-input w-full" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">— Select Category —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Tag</label>
              <input className="admin-input w-full" value={form.tag} onChange={(e) => set('tag', e.target.value)} placeholder="e.g. New, Sale" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Image URL</label>
            <input className="admin-input w-full" value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />
          </div>
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#172330]">
              <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="rounded text-[#172330]" />
              <span>Active in Store</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#172330]">
              <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="rounded text-[#172330]" />
              <span>Featured</span>
            </label>
          </div>

          <div className="flex gap-2.5 pt-3 border-t border-[#E8E6E0]">
            <button type="button" onClick={onClose} className="admin-btn-secondary flex-1 justify-center">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="admin-btn-primary flex-1 justify-center disabled:opacity-50">
              {saving ? 'Saving…' : isEdit ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Confirm Dialog ─────────────────────────────────────────────────────────────
function ConfirmDialog({ message, onConfirm, onCancel, busy }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
      <div className="bg-white border border-[#E8E6E0] rounded-lg w-full max-w-sm p-5 shadow-xl space-y-4">
        <p className="text-xs font-medium text-[#172330]">{message}</p>
        <div className="flex gap-2">
          <button onClick={onCancel} className="admin-btn-secondary flex-1 justify-center text-xs">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={busy} className="admin-btn-primary flex-1 justify-center text-xs bg-red-600 hover:bg-red-700 disabled:opacity-50">
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Admin Products Page ────────────────────────────────────────────────────────
export default function AdminProductsPage() {
  const [products, setProducts]       = useState([]);
  const [categories, setCategories]   = useState([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [error, setError]             = useState('');
  const [search, setSearch]           = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [page, setPage]               = useState(0);
  const [total, setTotal]             = useState(0);
  const [modal, setModal]             = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy]   = useState(false);
  const [toast, setToast]             = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadCategories = useCallback(async () => {
    const { data } = await supabase.from('categories').select('id, name').order('name');
    setCategories(data ?? []);
  }, []);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase
        .from('products')
        .select('id, name, slug, price, stock, is_active, featured, category_id, image, tag, created_at', { count: 'exact' });

      if (search) query = query.ilike('name', `%${search}%`);
      if (filterActive === 'active') query = query.eq('is_active', true);
      if (filterActive === 'inactive') query = query.eq('is_active', false);

      query = query.order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      const { data, count, error: err } = await query;
      if (err) throw err;
      setProducts(data ?? []);
      setTotal(count ?? 0);
    } catch (err) {
      setError('Failed to load products.');
      console.error('[AdminProducts]', err);
    } finally {
      setIsLoading(false);
    }
  }, [search, filterActive, page]);

  useEffect(() => { loadCategories(); }, [loadCategories]);
  useEffect(() => { loadProducts(); }, [loadProducts]);

  const handleToggleActive = async (product) => {
    const { error: err } = await supabase.from('products').update({ is_active: !product.is_active, updated_at: new Date().toISOString() }).eq('id', product.id);
    if (err) { showToast('Failed to update product status.'); return; }
    showToast(`Product ${product.is_active ? 'deactivated' : 'activated'}.`);
    loadProducts();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    const { error: err } = await supabase.from('products').delete().eq('id', deleteTarget.id);
    setDeleteBusy(false);
    setDeleteTarget(null);
    if (err) { showToast('Failed to delete product.'); return; }
    showToast('Product deleted.');
    loadProducts();
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-3.5 py-2 bg-[#172330] text-white text-xs font-medium rounded-md shadow-lg">
            {toast}
          </div>
        )}

        {modal && (
          <ProductFormModal
            product={modal === 'create' ? null : modal}
            categories={categories}
            onClose={() => setModal(null)}
            onSaved={() => { setModal(null); loadProducts(); showToast('Product saved successfully.'); }}
          />
        )}
        {deleteTarget && (
          <ConfirmDialog
            message={`Delete "${deleteTarget.name}"? This action cannot be undone.`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
            busy={deleteBusy}
          />
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#172330] tracking-tight">Products</h1>
            <p className="text-xs text-[#6B7280] mt-0.5">{total} catalog items recorded</p>
          </div>
          <button onClick={() => setModal('create')} className="admin-btn-primary self-start sm:self-auto">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 4v16m8-8H4"/></svg>
            Add Product
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              type="search"
              placeholder="Search products by name…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="admin-input w-full pl-9"
            />
          </div>

          <div className="flex bg-[#F4F4F0] p-0.5 rounded-md border border-[#E8E6E0]">
            {['all', 'active', 'inactive'].map((f) => (
              <button
                key={f}
                onClick={() => { setFilterActive(f); setPage(0); }}
                className={`px-3 py-1 text-xs font-medium rounded capitalize transition-all cursor-pointer ${
                  filterActive === f
                    ? 'bg-white text-[#172330] shadow-2xs font-semibold'
                    : 'text-[#6B7280] hover:text-[#172330]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>}

        {/* Table Container */}
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0] bg-[#F7F7F4]">
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 text-right font-semibold">Price</th>
                  <th className="px-4 py-3 text-right font-semibold">Stock</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E0]/60">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : products.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#6B7280]">No products found.</td></tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {p.image && <img src={p.image} alt="" className="w-7 h-7 rounded object-cover bg-[#F7F7F4] border border-[#E8E6E0]" onError={(e) => { e.target.style.display = 'none'; }} />}
                          <div>
                            <p className="text-[#172330] font-medium truncate max-w-[220px]">{p.name}</p>
                            <p className="text-[#6B7280] text-[11px] font-mono">{p.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-[#172330] font-semibold">
                        ₹{Number(p.price).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-mono font-medium ${p.stock === 0 ? 'text-red-600' : p.stock <= 5 ? 'text-amber-600' : 'text-[#172330]'}`}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`admin-badge ${p.is_active ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
                          {p.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => setModal(p)} className="admin-btn-secondary py-1 px-2.5 text-[11px]">
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggleActive(p)}
                            className={`admin-badge cursor-pointer ${p.is_active ? 'admin-badge-warning' : 'admin-badge-success'}`}
                          >
                            {p.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button onClick={() => setDeleteTarget(p)} className="admin-badge admin-badge-danger cursor-pointer">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#E8E6E0] bg-[#F7F7F4]/40">
              <span className="text-xs text-[#6B7280]">Page {page + 1} of {totalPages}</span>
              <div className="flex gap-1.5">
                <button disabled={page === 0} onClick={() => setPage(page - 1)} className="admin-btn-secondary py-1 px-2.5 text-xs disabled:opacity-40">← Prev</button>
                <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="admin-btn-secondary py-1 px-2.5 text-xs disabled:opacity-40">Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
