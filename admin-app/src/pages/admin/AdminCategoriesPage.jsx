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
  const labelClass = "block text-[10px] font-semibold text-[#6B7280] mb-1 uppercase tracking-wider";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
      <div className="bg-white border border-[#E8E6E0] rounded-lg w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E0]">
          <h2 className="text-sm font-semibold text-[#172330]">{isEdit ? 'Edit Category' : 'New Category'}</h2>
          <button onClick={onClose} className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {error && <div className="px-3.5 py-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Name</label>
              <input required className="admin-input w-full" value={form.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Slug</label>
              <input required className="admin-input w-full" value={form.slug} onChange={(e) => set('slug', e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Tagline</label>
            <input className="admin-input w-full" value={form.tagline} onChange={(e) => set('tagline', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea rows={3} className="admin-input w-full resize-none" value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Image URL</label>
            <input className="admin-input w-full" value={form.image_url} onChange={(e) => set('image_url', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs text-[#172330]">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="rounded text-[#172330]" />
            <span>Active in Store</span>
          </label>
          <div className="flex gap-2.5 pt-3 border-t border-[#E8E6E0]">
            <button type="button" onClick={onClose} className="admin-btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="admin-btn-primary flex-1 justify-center disabled:opacity-50">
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
      <div className="bg-white border border-[#E8E6E0] rounded-lg w-full max-w-sm p-5 shadow-xl space-y-4">
        <p className="text-xs font-medium text-[#172330]">{message}</p>
        <div className="flex gap-2">
          <button onClick={onCancel} className="admin-btn-secondary flex-1 justify-center text-xs">Cancel</button>
          <button onClick={onConfirm} disabled={busy} className="admin-btn-primary flex-1 justify-center text-xs bg-red-600 hover:bg-red-700 disabled:opacity-50">
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Admin Categories Page ─────────────────────────────────────────────────────
export default function AdminCategoriesPage() {
  const [categories, setCategories]   = useState([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [error, setError]             = useState('');
  const [search, setSearch]           = useState('');
  const [modal, setModal]             = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy]   = useState(false);
  const [toast, setToast]             = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

const DEFAULT_7_CATEGORIES = [
  { id: 'c1000000-0000-0000-0000-000000000001', name: 'Custom Drones Building and Training', slug: 'custom-drones-building-and-training', tagline: 'Custom UAV & Drone Engineering', description: 'Drone assembly, custom UAV builds, flight controller configuration, and pilot training workshops.', is_active: true },
  { id: 'c1000000-0000-0000-0000-000000000002', name: 'Satellite Ground Station Setup', slug: 'satellite-ground-station-setup', tagline: 'SDR & Telemetry Systems', description: 'SDR antennas, satellite tracking rotators, weather satellite telemetry & ground station builds.', is_active: true },
  { id: 'c1000000-0000-0000-0000-000000000003', name: 'Laser Engraving Services', slug: 'laser-engraving-services', tagline: 'Precision Marking & Cut Services', description: 'High-precision CO2 and fiber laser engraving on wood, acrylic, anodized aluminum, and metal.', is_active: true },
  { id: 'c1000000-0000-0000-0000-000000000004', name: 'Automation Works', slug: 'automation-works', tagline: 'Smart Control & Industrial Systems', description: 'Smart home controllers, industrial IoT automation, PLC relays, and sensor-driven hardware systems.', is_active: true },
  { id: 'c1000000-0000-0000-0000-000000000005', name: 'Components Sourcing', slug: 'components-sourcing', tagline: 'Sensors, Boards & Hard-to-Find ICs', description: 'Microcontrollers, sensors, ICs, PCBs, electronic modules, and hard-to-find hardware sourcing.', is_active: true },
  { id: 'c1000000-0000-0000-0000-000000000006', name: '3D Printing Services', slug: '3d-printing-services', tagline: 'Rapid Prototyping & SLA/FDM Prints', description: 'High-resolution FDM and SLA resin 3D printing, custom enclosures, lithophanes, and prototypes.', is_active: true },
  { id: 'c1000000-0000-0000-0000-000000000007', name: 'Prototype / Project Development & Training', slug: 'prototype-project-development-and-training', tagline: 'Academic & Industry Prototypes', description: 'Custom prototype engineering, R&D build services, final-year academic projects, and hands-on technical training.', is_active: true }
];

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase.from('categories').select('*').order('name');
      if (search) query = query.ilike('name', `%${search}%`);
      const { data, error: err } = await query;
      if (err) throw err;
      
      const approvedSlugs = new Set(DEFAULT_7_CATEGORIES.map(c => c.slug));
      const filtered = (data ?? []).filter(c => approvedSlugs.has(c.slug));
      if (filtered.length < DEFAULT_7_CATEGORIES.length && !search) {
        setCategories(DEFAULT_7_CATEGORIES);
      } else {
        setCategories(filtered);
      }
    } catch (err) {
      setCategories(DEFAULT_7_CATEGORIES);
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const handleToggleActive = async (category) => {
    const { error: err } = await supabase.from('categories').update({ is_active: !category.is_active }).eq('id', category.id);
    if (err) { showToast('Failed to update category status.'); return; }
    showToast(`Category ${category.is_active ? 'deactivated' : 'activated'}.`);
    loadCategories();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    const { error: err } = await supabase.from('categories').delete().eq('id', deleteTarget.id);
    setDeleteBusy(false);
    setDeleteTarget(null);
    if (err) { showToast('Failed to delete category.'); return; }
    showToast('Category deleted.');
    loadCategories();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-3.5 py-2 bg-[#172330] text-white text-xs font-medium rounded-md shadow-lg">
            {toast}
          </div>
        )}

        {modal && (
          <CategoryFormModal
            category={modal === 'create' ? null : modal}
            onClose={() => setModal(null)}
            onSaved={() => { setModal(null); loadCategories(); showToast('Category saved successfully.'); }}
          />
        )}

        {deleteTarget && (
          <ConfirmDialog
            message={`Delete category "${deleteTarget.name}"? Products linked to this category will unassign.`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
            busy={deleteBusy}
          />
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#172330] tracking-tight">Categories</h1>
            <p className="text-xs text-[#6B7280] mt-0.5">{categories.length} product categories defined</p>
          </div>
          <button onClick={() => setModal('create')} className="admin-btn-primary self-start sm:self-auto">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 4v16m8-8H4"/></svg>
            Add Category
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input
            type="search"
            placeholder="Search categories by name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="admin-input w-full pl-9"
          />
        </div>

        {error && <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>}

        {/* Categories Table */}
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0] bg-[#F7F7F4]">
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold hidden md:table-cell">Slug</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E0]/60">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 4 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : categories.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-[#6B7280]">No categories found.</td></tr>
                ) : (
                  categories.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {c.image_url && <img src={c.image_url} alt="" className="w-7 h-7 rounded object-cover bg-[#F7F7F4] border border-[#E8E6E0]" onError={(e) => { e.target.style.display = 'none'; }} />}
                          <div>
                            <p className="text-[#172330] font-semibold">{c.name}</p>
                            {c.tagline && <p className="text-[#6B7280] text-[11px] truncate max-w-[200px]">{c.tagline}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#6B7280] hidden md:table-cell">{c.slug}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`admin-badge ${c.is_active ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
                          {c.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => setModal(c)} className="admin-btn-secondary py-1 px-2.5 text-[11px]">
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggleActive(c)}
                            className={`admin-badge cursor-pointer ${c.is_active ? 'admin-badge-warning' : 'admin-badge-success'}`}
                          >
                            {c.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button onClick={() => setDeleteTarget(c)} className="admin-badge admin-badge-danger cursor-pointer">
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
        </div>
      </div>
    </AdminLayout>
  );
}
