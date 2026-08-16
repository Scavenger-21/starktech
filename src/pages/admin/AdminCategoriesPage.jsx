import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

// ── Category Form Modal ───────────────────────────────────────────────────────
function CategoryFormModal({ category, onClose, onSaved }) {
  const isEdit = Boolean(category);
  const [form, setForm] = useState({
    slug: category?.slug ?? '',
    name: category?.name ?? '',
    tagline: category?.tagline ?? '',
    description: category?.description ?? '',
    image_url: category?.image_url ?? '',
    is_active: category?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const inputClass = "w-full px-3 py-2.5 bg-[#0F1117] border border-[#2d3348] rounded-lg text-white text-sm placeholder-[#4b5267] focus:outline-none focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1]/50 transition-colors";
  const labelClass = "block text-xs font-medium text-[#8b92a5] mb-1.5 uppercase tracking-wider";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, updated_at: new Date().toISOString() };
      let err;
      if (isEdit) {
        ({ error: err } = await supabase.from('categories').update(payload).eq('id', category.id));
      } else {
        ({ error: err } = await supabase.from('categories').insert(payload));
      }
      if (err) throw err;
      onSaved();
    } catch (err) {
      setError(err.message ?? 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-[#13151f] border border-[#1e2235] rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1e2235]">
          <h2 className="text-base font-semibold text-white">{isEdit ? 'Edit Category' : 'New Category'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-md text-[#8b92a5] hover:text-white hover:bg-[#1e2235]">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="px-4 py-3 bg-red-900/20 border border-red-500/30 rounded-lg text-red-300 text-sm">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Name</label>
              <input required className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Slug</label>
              <input required className={inputClass} value={form.slug} onChange={(e) => set('slug', e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Tagline</label>
            <input className={inputClass} value={form.tagline} onChange={(e) => set('tagline', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea rows={3} className={inputClass} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Image URL</label>
            <input className={inputClass} value={form.image_url} onChange={(e) => set('image_url', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="w-4 h-4 accent-indigo-500" />
            <span className="text-sm text-[#8b92a5]">Active (visible to customers)</span>
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-[#1e2235] text-[#8b92a5] text-sm font-medium rounded-lg border border-[#2d3348] hover:text-white transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white text-sm font-semibold rounded-lg disabled:opacity-60">
              {saving ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmDialog({ message, onConfirm, onCancel, busy }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-[#13151f] border border-[#1e2235] rounded-xl w-full max-w-sm p-6 shadow-2xl">
        <p className="text-sm text-white mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 bg-[#1e2235] text-[#8b92a5] text-sm font-medium rounded-lg border border-[#2d3348] hover:text-white transition-colors">Cancel</button>
          <button onClick={onConfirm} disabled={busy} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60">
            {busy ? 'Deleting…' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [error, setError]           = useState('');
  const [modal, setModal]           = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [toast, setToast]           = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError('');
    const { data, error: err } = await supabase.from('categories').select('*').order('name');
    if (err) { setError('Failed to load categories.'); } else { setCategories(data ?? []); }
    setIsLoading(false);
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const handleToggle = async (cat) => {
    const { error: err } = await supabase.from('categories').update({ is_active: !cat.is_active, updated_at: new Date().toISOString() }).eq('id', cat.id);
    if (err) { showToast('Failed to update category.'); return; }
    showToast(`Category ${cat.is_active ? 'deactivated' : 'activated'}.`);
    loadCategories();
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    const { error: err } = await supabase.from('categories').delete().eq('id', deleteTarget.id);
    setDeleteBusy(false);
    setDeleteTarget(null);
    if (err) { showToast('Failed to delete. Category may have associated products.'); return; }
    showToast('Category deleted.');
    loadCategories();
  };

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto">
        {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-emerald-700 text-white text-sm font-medium rounded-lg shadow-lg">{toast}</div>}
        {modal && <CategoryFormModal category={modal === 'create' ? null : modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); loadCategories(); showToast('Category saved.'); }} />}
        {deleteTarget && <ConfirmDialog message={`Delete category "${deleteTarget.name}"? All products in this category may be affected.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} busy={deleteBusy} />}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Categories</h1>
            <p className="text-sm text-[#8b92a5] mt-1">{categories.length} categories</p>
          </div>
          <button onClick={() => setModal('create')} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white text-sm font-semibold rounded-lg hover:from-[#5254cc] hover:to-[#7c3aed] transition-all shadow-lg shadow-indigo-500/25">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            New Category
          </button>
        </div>

        {error && <div className="mb-4 px-4 py-3 bg-red-900/20 border border-red-500/30 rounded-lg text-red-300 text-sm">{error}</div>}

        <div className="bg-[#13151f] border border-[#1e2235] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#8b92a5] text-xs uppercase tracking-wider border-b border-[#1e2235]">
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Slug</th>
                <th className="text-right px-4 py-3 font-medium">Items</th>
                <th className="text-center px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2235]">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-[#1e2235] rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : categories.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-[#8b92a5]">No categories found.</td></tr>
              ) : (
                categories.map((c) => (
                  <tr key={c.id} className="hover:bg-[#1a1c28] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {c.image_url && <img src={c.image_url} alt="" className="w-9 h-9 rounded-lg object-cover bg-[#1e2235]" onError={(e) => { e.target.style.display = 'none'; }} />}
                        <div>
                          <p className="text-white font-medium">{c.name}</p>
                          {c.tagline && <p className="text-[#4b5267] text-xs truncate max-w-[200px]">{c.tagline}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#8b92a5] font-mono text-xs hidden md:table-cell">{c.slug}</td>
                    <td className="px-4 py-3 text-right text-white">{c.item_count ?? 0}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${c.is_active ? 'bg-emerald-900/30 text-emerald-400 border-emerald-500/20' : 'bg-[#1e2235] text-[#8b92a5] border-[#2d3348]'}`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setModal(c)} className="px-3 py-1.5 bg-[#1e2235] text-[#8b92a5] hover:text-white text-xs font-medium rounded-lg border border-[#2d3348] transition-colors">Edit</button>
                        <button onClick={() => handleToggle(c)} className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${c.is_active ? 'bg-amber-900/20 text-amber-400 border-amber-500/20 hover:bg-amber-900/40' : 'bg-emerald-900/20 text-emerald-400 border-emerald-500/20 hover:bg-emerald-900/40'}`}>
                          {c.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => setDeleteTarget(c)} className="px-3 py-1.5 bg-red-900/20 text-red-400 border border-red-500/20 text-xs font-medium rounded-lg hover:bg-red-900/40 transition-colors">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
