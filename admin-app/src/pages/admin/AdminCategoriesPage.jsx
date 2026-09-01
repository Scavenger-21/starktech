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
  const inputClass = "w-full px-3 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] focus:ring-1 focus:ring-[#5E6F52]/40 transition-colors";
  const labelClass = "block text-xs font-medium text-[#667085] mb-1.5 uppercase tracking-wider";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20">
      <div className="bg-white border border-[#E6E4DF] rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E4DF]">
          <h2 className="text-base font-semibold text-[#1F2933]">{isEdit ? 'Edit Category' : 'New Category'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-md text-[#667085] hover:text-[#1F2933] hover:bg-[#F3F1EC]">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}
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
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="w-4 h-4 accent-[#5E6F52]" />
            <span className="text-sm text-[#667085]">Active (visible to customers)</span>
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-white text-[#667085] text-sm font-medium rounded-lg border border-[#E6E4DF] hover:bg-[#F3F1EC] transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-[#1F2933] hover:bg-[#5E6F52] text-white text-sm font-semibold rounded-lg disabled:opacity-60 transition-all">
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20">
      <div className="bg-white border border-[#E6E4DF] rounded-xl w-full max-w-sm p-6 shadow-2xl">
        <p className="text-sm text-[#1F2933] mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 bg-white text-[#667085] text-sm font-medium rounded-lg border border-[#E6E4DF] hover:bg-[#F3F1EC] transition-colors">Cancel</button>
          <button onClick={onConfirm} disabled={busy} className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg disabled:opacity-60">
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
        {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-[#5E6F52] text-white text-sm font-medium rounded-lg shadow-lg">{toast}</div>}
        {modal && <CategoryFormModal category={modal === 'create' ? null : modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); loadCategories(); showToast('Category saved.'); }} />}
        {deleteTarget && <ConfirmDialog message={`Delete category "${deleteTarget.name}"? All products in this category may be affected.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} busy={deleteBusy} />}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[#1F2933]">Categories</h1>
            <p className="text-sm text-[#667085] mt-1">{categories.length} categories</p>
          </div>
          <button onClick={() => setModal('create')} className="flex items-center gap-2 px-4 py-2.5 bg-[#1F2933] hover:bg-[#5E6F52] text-white text-sm font-semibold rounded-lg transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            New Category
          </button>
        </div>

        {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

        <div className="bg-white border border-[#E6E4DF] rounded-xl overflow-hidden" style={{ boxShadow: '0 4px 16px -4px rgba(31,41,51,0.04)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#667085] text-xs uppercase tracking-wider border-b border-[#E6E4DF] bg-[#F8F7F4]">
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Slug</th>
                <th className="text-right px-4 py-3 font-medium">Items</th>
                <th className="text-center px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DF]">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F3F1EC] rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : categories.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-[#667085]">No categories found.</td></tr>
              ) : (
                categories.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8F7F4] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {c.image_url && <img src={c.image_url} alt="" className="w-9 h-9 rounded-lg object-cover bg-[#F3F1EC]" onError={(e) => { e.target.style.display = 'none'; }} />}
                        <div>
                          <p className="text-[#1F2933] font-medium">{c.name}</p>
                          {c.tagline && <p className="text-[#A0A8B0] text-xs truncate max-w-[200px]">{c.tagline}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#667085] font-mono text-xs hidden md:table-cell">{c.slug}</td>
                    <td className="px-4 py-3 text-right text-[#1F2933]">{c.item_count ?? 0}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${c.is_active ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-[#F3F1EC] text-[#667085] border-[#E6E4DF]'}`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setModal(c)} className="px-3 py-1.5 bg-[#F3F1EC] text-[#667085] hover:text-[#1F2933] text-xs font-medium rounded-lg border border-[#E6E4DF] transition-colors">Edit</button>
                        <button onClick={() => handleToggle(c)} className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${c.is_active ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'}`}>
                          {c.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => setDeleteTarget(c)} className="px-3 py-1.5 bg-red-50 text-red-500 border border-red-200 text-xs font-medium rounded-lg hover:bg-red-100 transition-colors">Delete</button>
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
