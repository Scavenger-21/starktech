import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_COLORS = {
  active:   'bg-emerald-50 text-emerald-600 border-emerald-200',
  inactive: 'bg-[#F3F1EC] text-[#667085] border-[#E6E4DF]',
};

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

  const inputClass = "w-full px-3 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] focus:ring-1 focus:ring-[#5E6F52]/40 transition-colors";
  const labelClass = "block text-xs font-medium text-[#667085] mb-1.5 uppercase tracking-wider";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20">
      <div className="bg-white border border-[#E6E4DF] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E4DF]">
          <h2 className="text-base font-semibold text-[#1F2933]">{isEdit ? 'Edit Product' : 'New Product'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-md text-[#667085] hover:text-[#1F2933] hover:bg-[#F3F1EC] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>
          )}
          {!isEdit && (
            <div>
              <label className={labelClass}>Product ID</label>
              <input required className={inputClass} value={form.id} onChange={(e) => set('id', e.target.value)} placeholder="e.g. p-pcb-001" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Name</label>
              <input required className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Product name" />
            </div>
            <div>
              <label className={labelClass}>Slug</label>
              <input required className={inputClass} value={form.slug} onChange={(e) => set('slug', e.target.value)} placeholder="product-slug" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea rows={3} className={inputClass} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Product description…" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Price (₹)</label>
              <input required type="number" min="0" step="0.01" className={inputClass} value={form.price} onChange={(e) => set('price', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Original Price (₹)</label>
              <input type="number" min="0" step="0.01" className={inputClass} value={form.original_price} onChange={(e) => set('original_price', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Stock</label>
              <input required type="number" min="0" className={inputClass} value={form.stock} onChange={(e) => set('stock', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Category</label>
              <select className={inputClass} value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">— None —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Tag</label>
              <input className={inputClass} value={form.tag} onChange={(e) => set('tag', e.target.value)} placeholder="e.g. New, Sale…" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Image URL</label>
            <input className={inputClass} value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="w-4 h-4 accent-[#5E6F52]" />
              <span className="text-sm text-[#667085]">Active (visible to customers)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="w-4 h-4 accent-[#5E6F52]" />
              <span className="text-sm text-[#667085]">Featured</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-white hover:bg-[#F3F1EC] text-[#667085] text-sm font-medium rounded-lg transition-colors border border-[#E6E4DF]">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-[#1F2933] hover:bg-[#5E6F52] text-white text-sm font-semibold rounded-lg transition-all disabled:opacity-60">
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20">
      <div className="bg-white border border-[#E6E4DF] rounded-xl w-full max-w-sm p-6 shadow-2xl">
        <p className="text-sm text-[#1F2933] mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 bg-white text-[#667085] text-sm font-medium rounded-lg border border-[#E6E4DF] hover:bg-[#F3F1EC] transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={busy} className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60">
            {busy ? 'Deleting…' : 'Confirm Delete'}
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
      <div className="max-w-7xl mx-auto">
        {/* Toast */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-[#5E6F52] text-white text-sm font-medium rounded-lg shadow-lg">
            {toast}
          </div>
        )}

        {/* Modals */}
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

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[#1F2933]">Products</h1>
            <p className="text-sm text-[#667085] mt-1">{total} product{total !== 1 ? 's' : ''} total</p>
          </div>
          <button
            onClick={() => setModal('create')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#1F2933] hover:bg-[#5E6F52] text-white text-sm font-semibold rounded-lg transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            New Product
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A8B0]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            <input
              type="search"
              placeholder="Search products…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] transition-colors"
            />
          </div>
          <div className="flex rounded-lg overflow-hidden border border-[#E6E4DF]">
            {['all', 'active', 'inactive'].map((f) => (
              <button
                key={f}
                onClick={() => { setFilterActive(f); setPage(0); }}
                className={`px-4 py-2.5 text-xs font-semibold capitalize transition-colors ${filterActive === f ? 'bg-[#1F2933] text-white' : 'bg-white text-[#667085] hover:text-[#1F2933] hover:bg-[#F3F1EC]'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

        {/* Table */}
        <div className="bg-white border border-[#E6E4DF] rounded-xl overflow-hidden" style={{ boxShadow: '0 4px 16px -4px rgba(31,41,51,0.04)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[#667085] text-xs uppercase tracking-wider border-b border-[#E6E4DF] bg-[#F8F7F4]">
                  <th className="text-left px-4 py-3 font-medium">Product</th>
                  <th className="text-right px-4 py-3 font-medium">Price</th>
                  <th className="text-right px-4 py-3 font-medium">Stock</th>
                  <th className="text-center px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-[#F3F1EC] rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#667085]">No products found.</td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8F7F4] transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.image && <img src={p.image} alt="" className="w-9 h-9 rounded-lg object-cover bg-[#F3F1EC]" onError={(e) => { e.target.style.display = 'none'; }} />}
                          <div>
                            <p className="text-[#1F2933] font-medium truncate max-w-[200px]">{p.name}</p>
                            <p className="text-[#A0A8B0] text-xs font-mono">{p.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-[#1F2933] font-medium">
                        ₹{Number(p.price).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-mono ${p.stock === 0 ? 'text-red-500' : p.stock <= 5 ? 'text-amber-600' : 'text-[#1F2933]'}`}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[p.is_active ? 'active' : 'inactive']}`}>
                          {p.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => setModal(p)} className="px-3 py-1.5 bg-[#F3F1EC] hover:bg-[#E6E4DF] text-[#667085] hover:text-[#1F2933] text-xs font-medium rounded-lg transition-colors border border-[#E6E4DF]">
                            Edit
                          </button>
                          <button onClick={() => handleToggleActive(p)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors border ${p.is_active ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'}`}>
                            {p.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button onClick={() => setDeleteTarget(p)} className="px-3 py-1.5 bg-red-50 text-red-500 border border-red-200 text-xs font-medium rounded-lg hover:bg-red-100 transition-colors">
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#E6E4DF]">
              <p className="text-xs text-[#667085]">
                Page {page + 1} of {totalPages} · {total} results
              </p>
              <div className="flex gap-2">
                <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1.5 bg-white text-[#667085] hover:text-[#1F2933] text-xs rounded-lg disabled:opacity-40 transition-colors border border-[#E6E4DF]">← Prev</button>
                <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 bg-white text-[#667085] hover:text-[#1F2933] text-xs rounded-lg disabled:opacity-40 transition-colors border border-[#E6E4DF]">Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
