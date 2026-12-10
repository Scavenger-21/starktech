import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';
import {
  slugifyCategory,
  validateCategoryInput,
  formatCategoryError,
  buildCategoryProductCounts,
  canDeleteCategoryDirectly,
  getReassignmentTargets,
  resolveReassignmentTargetId,
  canStartCascadeDelete,
  checkCascadeDeleteRpcAvailable,
  deleteCategoryWithProducts,
} from '../../lib/adminCategories';

// ── Category Form Modal ───────────────────────────────────────────────────────
function CategoryFormModal({ category, existingCategories, onClose, onSaved }) {
  const isEdit = Boolean(category);
  const [slugTouched, setSlugTouched] = useState(isEdit);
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
  const labelClass = 'block text-[10px] font-semibold text-[#6B7280] mb-1 uppercase tracking-wider';

  const handleNameChange = (value) => {
    setForm((f) => ({
      ...f,
      name: value,
      slug: !isEdit && !slugTouched ? slugifyCategory(value) : f.slug,
    }));
  };

  const handleSlugChange = (value) => {
    setSlugTouched(true);
    set('slug', slugifyCategory(value));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validated = validateCategoryInput(form, existingCategories, category?.id ?? null);
    if (validated.error) {
      setError(validated.error);
      return;
    }

    setSaving(true);
    try {
      const payload = { ...validated.payload, updated_at: new Date().toISOString() };
      let err;
      if (isEdit) {
        ({ error: err } = await supabase.from('categories').update(payload).eq('id', category.id));
      } else {
        ({ error: err } = await supabase.from('categories').insert(payload));
      }
      if (err) throw err;
      onSaved(isEdit ? 'Category updated successfully.' : 'Category created successfully.');
    } catch (err) {
      setError(formatCategoryError(err, 'Failed to save category.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
      <div className="bg-white border border-[#E8E6E0] rounded-lg w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E0]">
          <h2 className="text-sm font-semibold text-[#172330]">{isEdit ? 'Edit Category' : 'New Category'}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4 text-xs">
          {error && <div role="alert" className="px-3.5 py-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="cat-name">Name *</label>
              <input
                id="cat-name"
                required
                className="admin-input w-full"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Robotics Kits"
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="cat-slug">Slug *</label>
              <input
                id="cat-slug"
                required
                className="admin-input w-full font-mono"
                value={form.slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="e.g. robotics-kits"
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="cat-tagline">Tagline</label>
            <input
              id="cat-tagline"
              className="admin-input w-full"
              value={form.tagline}
              onChange={(e) => set('tagline', e.target.value)}
              placeholder="Short subtitle shown in catalog"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="cat-description">Description *</label>
            <textarea
              id="cat-description"
              required
              rows={3}
              className="admin-input w-full resize-none"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Describe what products belong in this category"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="cat-image">Image URL</label>
            <div className="flex items-center gap-2.5">
              <input
                id="cat-image"
                className="admin-input w-full"
                value={form.image_url}
                onChange={(e) => set('image_url', e.target.value)}
                placeholder="https://..."
              />
              {form.image_url && (
                <img
                  src={form.image_url}
                  alt=""
                  className="w-8 h-8 rounded object-cover border border-[#E8E6E0] bg-[#F7F7F4] shrink-0"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs text-[#172330]">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => set('is_active', e.target.checked)}
              className="rounded text-[#172330]"
            />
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

// ── Safe Delete / Reassign Dialog ─────────────────────────────────────────────
function AffectedProductsList({ products = [], maxHeightClass = 'max-h-32' }) {
  const nameCounts = useMemo(() => {
    const counts = {};
    for (const p of products) {
      counts[p.name] = (counts[p.name] || 0) + 1;
    }
    return counts;
  }, [products]);

  return (
    <div className="border border-[#E8E6E0] rounded-md overflow-hidden bg-white">
      <div className="px-3 py-1.5 bg-[#F7F7F4] border-b border-[#E8E6E0] text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
        Affected Products ({products.length})
      </div>
      <ul className={`${maxHeightClass} overflow-y-auto divide-y divide-[#E8E6E0]/60`}>
        {products.map((p) => {
          const disambiguator = nameCounts[p.name] > 1 ? (p.slug || p.id) : null;
          return (
            <li key={p.id} className="px-3 py-1.5 flex items-baseline justify-between gap-2 text-[#172330]">
              <span className="font-medium break-words min-w-0">{p.name}</span>
              {disambiguator && (
                <span className="font-mono text-[10px] text-[#6B7280] shrink-0 break-all">{disambiguator}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DeleteCategoryModal({
  category,
  productCount,
  affectedProducts = [],
  loadingProducts = false,
  productsLoaded = false,
  rpcAvailable = false,
  rpcMessage = '',
  reassignmentTargets,
  busy,
  error,
  onDeleteDirect,
  onReassignAndDelete,
  onDeleteWithProducts,
  onCancel,
}) {
  const [targetCategoryId, setTargetCategoryId] = useState('');
  const [confirmCascade, setConfirmCascade] = useState(false);
  const [cascadeAcknowledged, setCascadeAcknowledged] = useState(false);
  const effectiveTargetId = resolveReassignmentTargetId(reassignmentTargets, targetCategoryId);
  const canDelete = !loadingProducts && productsLoaded && canDeleteCategoryDirectly(productCount);
  const cascadeAllowed = canStartCascadeDelete({
    loading: loadingProducts,
    productsLoaded,
    rpcAvailable,
    productCount,
    affectedProducts,
  });

  const modalTitle = canDelete
    ? 'Delete Category'
    : confirmCascade
      ? 'Confirm Permanent Deletion'
      : 'Category In Use — Safe Action Required';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/30 backdrop-blur-xs">
      <div className="bg-white border border-[#E8E6E0] rounded-lg w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-xl text-xs">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E8E6E0] shrink-0">
          <h3 className={`text-sm font-semibold ${confirmCascade ? 'text-red-800' : 'text-[#172330]'}`}>
            {modalTitle}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close delete dialog"
            className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div role="alert" className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-800 rounded-md leading-relaxed break-words">
              {error}
            </div>
          )}

        {loadingProducts ? (
          <div className="space-y-3">
            <p className="text-[#4B5563] leading-relaxed">
              Loading assigned products for <strong className="text-[#172330]">"{category.name}"</strong>…
            </p>
            <button type="button" onClick={onCancel} className="admin-btn-secondary w-full justify-center">
              Cancel
            </button>
          </div>
        ) : !productsLoaded && Number(productCount || 0) === 0 ? (
          <div className="space-y-3">
            <p className="text-[#4B5563] leading-relaxed">
              Could not verify assigned products for <strong className="text-[#172330]">"{category.name}"</strong>.
              Deletion is disabled until product records can be retrieved.
            </p>
            <button type="button" onClick={onCancel} className="admin-btn-secondary w-full justify-center">
              Cancel
            </button>
          </div>
        ) : canDelete ? (
          <>
            <p className="text-[#4B5563] leading-relaxed">
              Delete category <strong className="text-[#172330]">"{category.name}"</strong>? It currently has{' '}
              <strong>0</strong> associated products and will be permanently removed.
            </p>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={onCancel} disabled={busy} className="admin-btn-secondary flex-1 justify-center">
                Cancel
              </button>
              <button
                type="button"
                onClick={onDeleteDirect}
                disabled={busy}
                className="admin-btn-primary flex-1 justify-center bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </>
        ) : confirmCascade ? (
          <>
            <div className="px-3.5 py-3 bg-red-50 border border-red-300 text-red-900 rounded-md leading-relaxed space-y-1.5">
              <p className="font-semibold text-red-950">Permanent Deletion Warning</p>
              <p>
                Deleting <strong className="break-words">"{category.name}"</strong> will permanently remove the
                category, all <strong>{productCount}</strong> assigned{' '}
                {productCount === 1 ? 'product' : 'products'}, and their associated{' '}
                <strong>product variants</strong> and <strong>product reviews</strong>. This cannot be undone.
              </p>
              <p className="text-[11px] text-red-800">
                Order history and customization requests are never deleted—products with protected historical references
                cannot be deleted.
              </p>
            </div>

            {affectedProducts.length > 0 && (
              <AffectedProductsList products={affectedProducts} maxHeightClass="max-h-36" />
            )}

            {!rpcAvailable && (
              <div role="status" className="px-3.5 py-2.5 bg-amber-50 border border-amber-300 text-amber-900 rounded-md leading-relaxed">
                {rpcMessage || 'Permanent deletion is disabled because database function availability could not be verified.'}
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-md border border-[#E8E6E0] bg-[#F7F7F4]/70 cursor-pointer text-[#172330] leading-snug">
              <input
                id="confirm-cascade-delete"
                type="checkbox"
                checked={cascadeAcknowledged}
                onChange={(e) => setCascadeAcknowledged(e.target.checked)}
                disabled={busy || !cascadeAllowed}
                className="mt-0.5 rounded text-red-600 shrink-0"
              />
              <span>
                I understand that <strong className="break-words">"{category.name}"</strong>,{' '}
                <strong>{productCount}</strong> assigned {productCount === 1 ? 'product' : 'products'}, and all
                associated <strong>product variants</strong> and <strong>product reviews</strong> will be permanently
                deleted.
              </span>
            </label>

            <div className="space-y-2.5 pt-2 border-t border-[#E8E6E0]">
              <button
                type="button"
                onClick={onDeleteWithProducts}
                disabled={busy || !cascadeAcknowledged || !cascadeAllowed}
                className="admin-btn-primary w-full justify-center py-2.5 bg-red-700 hover:bg-red-800 disabled:opacity-50"
              >
                {busy
                  ? 'Deleting Category & Products…'
                  : 'Permanently Delete Category, Products, Variants & Reviews'}
              </button>
              <div className="flex flex-col-reverse sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => { setConfirmCascade(false); setCascadeAcknowledged(false); }}
                  disabled={busy}
                  className="admin-btn-secondary flex-1 justify-center"
                >
                  Back
                </button>
                <button type="button" onClick={onCancel} disabled={busy} className="admin-btn-secondary flex-1 justify-center">
                  Cancel
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded leading-relaxed">
              Cannot delete <strong>"{category.name}"</strong> directly because{' '}
              <strong>{productCount}</strong> {productCount === 1 ? 'product is' : 'products are'} currently assigned to it.
              Products will never be cascade-deleted without explicit confirmation.
            </div>

            {reassignmentTargets.length > 0 && (
              <div className="space-y-2 pt-1">
                <label className="block text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider" htmlFor="reassign-target">
                  Reassign {productCount} {productCount === 1 ? 'Product' : 'Products'} &amp; Delete Category
                </label>
                <select
                  id="reassign-target"
                  value={effectiveTargetId}
                  onChange={(e) => setTargetCategoryId(e.target.value)}
                  disabled={busy}
                  className="admin-input w-full"
                >
                  {reassignmentTargets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.slug}){t.is_active ? '' : ' [Inactive]'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onReassignAndDelete(effectiveTargetId)}
                  disabled={busy || !effectiveTargetId}
                  className="admin-btn-primary w-full justify-center bg-[#172330] hover:bg-[#243447] disabled:opacity-50"
                >
                  {busy ? 'Reassigning & Deleting…' : `Reassign ${productCount} Product(s) & Delete Category`}
                </button>
              </div>
            )}

            <div className="border border-red-200 bg-red-50/50 rounded-md p-3.5 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-red-800">
                Permanent Deletion
              </p>
              <p className="text-red-900 leading-relaxed">
                Permanently delete <strong className="break-words">"{category.name}"</strong>, all{' '}
                <strong>{productCount}</strong> assigned {productCount === 1 ? 'product' : 'products'}, and their{' '}
                <strong>product variants</strong> and <strong>product reviews</strong>. Order history and customization
                requests are never deleted.
              </p>
              {affectedProducts.length > 0 ? (
                <AffectedProductsList products={affectedProducts} maxHeightClass="max-h-24" />
              ) : (
                <p className="text-[11px] text-red-800 bg-white border border-red-200 rounded px-2.5 py-2">
                  Affected product list could not be retrieved. Permanent deletion is disabled until products load.
                </p>
              )}
              {!rpcAvailable && (
                <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2.5 py-2">
                  {rpcMessage || 'Permanent deletion is disabled because database function availability could not be verified.'}
                </p>
              )}
              <button
                type="button"
                onClick={() => { setCascadeAcknowledged(false); setConfirmCascade(true); }}
                disabled={busy || !cascadeAllowed}
                className="admin-btn-primary w-full justify-center bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                Delete Category &amp; All Assigned Products
              </button>
            </div>

            <button type="button" onClick={onCancel} disabled={busy} className="admin-btn-secondary w-full justify-center">
              Cancel
            </button>
          </>
        )}
        </div>
      </div>
    </div>
  );
}

// ── Admin Categories Page ─────────────────────────────────────────────────────
export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [modal, setModal] = useState(null);
  const [deleteState, setDeleteState] = useState(null); // { category, count, products }
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const deleteInFlightRef = useRef(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [{ data: catData, error: catErr }, { data: prodData, error: prodErr }] = await Promise.all([
        supabase.from('categories').select('*').order('name'),
        supabase.from('products').select('id, category_id'),
      ]);
      if (catErr) throw catErr;
      if (prodErr) throw prodErr;

      setCategories(catData ?? []);
      setProductCounts(buildCategoryProductCounts(prodData ?? []));
    } catch (err) {
      setError(formatCategoryError(err, 'Failed to load categories.'));
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (statusFilter === 'active' && !c.is_active) return false;
      if (statusFilter === 'inactive' && c.is_active) return false;
      if (!q) return true;
      return (
        String(c.name ?? '').toLowerCase().includes(q) ||
        String(c.slug ?? '').toLowerCase().includes(q)
      );
    });
  }, [categories, search, statusFilter]);

  const handleToggleActive = async (category) => {
    const nextActive = !category.is_active;
    const { error: err } = await supabase
      .from('categories')
      .update({ is_active: nextActive, updated_at: new Date().toISOString() })
      .eq('id', category.id);
    if (err) {
      showToast(formatCategoryError(err, 'Failed to update category status.'));
      return;
    }
    setCategories((prev) => prev.map((c) => (c.id === category.id ? { ...c, is_active: nextActive } : c)));
    showToast(`Category "${category.name}" ${nextActive ? 'activated' : 'deactivated'}.`);
    loadCategories();
  };

  const openDeleteModal = async (category) => {
    setDeleteError('');
    setDeleteState({
      category,
      count: productCounts[category.id] || 0,
      products: [],
      loadingProducts: true,
      productsLoaded: false,
      rpcAvailable: false,
      rpcMessage: '',
    });
    const [{ data: prodData, error: prodErr }, rpcProbe] = await Promise.all([
      supabase
        .from('products')
        .select('id, name, slug')
        .eq('category_id', category.id)
        .order('name'),
      checkCascadeDeleteRpcAvailable(supabase),
    ]);
    if (prodErr || !Array.isArray(prodData)) {
      setDeleteError(formatCategoryError(prodErr, 'Failed to load assigned products.'));
      setDeleteState((prev) =>
        prev && prev.category.id === category.id
          ? {
              ...prev,
              loadingProducts: false,
              productsLoaded: false,
              rpcAvailable: rpcProbe.available,
              rpcMessage: rpcProbe.message,
            }
          : prev
      );
      return;
    }
    setDeleteState((prev) =>
      prev && prev.category.id === category.id
        ? {
            ...prev,
            count: prodData.length,
            products: prodData,
            loadingProducts: false,
            productsLoaded: true,
            rpcAvailable: rpcProbe.available,
            rpcMessage: rpcProbe.message,
          }
        : prev
    );
  };

  const handleDeleteDirect = async () => {
    if (!deleteState || deleteInFlightRef.current) return;
    deleteInFlightRef.current = true;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const { count, error: cntErr } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', deleteState.category.id);
      if (cntErr) throw cntErr;
      const liveCount =
        !cntErr && typeof count === 'number' ? count : (productCounts[deleteState.category.id] || 0);
      if (liveCount > 0) {
        setDeleteState((prev) => ({ ...prev, count: liveCount }));
        setDeleteError(`Cannot delete "${deleteState.category.name}" because ${liveCount} product(s) are assigned to it.`);
        return;
      }

      const { error: err } = await supabase.from('categories').delete().eq('id', deleteState.category.id);
      if (err) throw err;

      const deletedName = deleteState.category.name;
      setDeleteState(null);
      showToast(`Category "${deletedName}" deleted.`);
      loadCategories();
    } catch (err) {
      setDeleteError(formatCategoryError(err, 'Failed to delete category.'));
    } finally {
      deleteInFlightRef.current = false;
      setDeleteBusy(false);
    }
  };

  const handleReassignAndDelete = async (targetCategoryId) => {
    if (!deleteState || !targetCategoryId || deleteInFlightRef.current) return;
    deleteInFlightRef.current = true;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const { error: moveErr } = await supabase
        .from('products')
        .update({ category_id: targetCategoryId, updated_at: new Date().toISOString() })
        .eq('category_id', deleteState.category.id);
      if (moveErr) throw moveErr;

      const { error: delErr } = await supabase.from('categories').delete().eq('id', deleteState.category.id);
      if (delErr) throw delErr;

      const deletedName = deleteState.category.name;
      setDeleteState(null);
      showToast(`Reassigned products and deleted category "${deletedName}".`);
      loadCategories();
    } catch (err) {
      setDeleteError(formatCategoryError(err, 'Failed to reassign products and delete category.'));
      loadCategories();
    } finally {
      deleteInFlightRef.current = false;
      setDeleteBusy(false);
    }
  };

  const handleDeleteWithProducts = async () => {
    if (!deleteState || !deleteState.rpcAvailable || deleteInFlightRef.current) return;
    deleteInFlightRef.current = true;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const { data, error: rpcErr, rpcUnavailable } = await deleteCategoryWithProducts(
        supabase,
        deleteState.category.id
      );
      if (rpcErr) {
        if (rpcUnavailable) {
          setDeleteState((prev) =>
            prev
              ? {
                  ...prev,
                  rpcAvailable: false,
                  rpcMessage: 'Permanent deletion is disabled because the required database migration has not been applied yet.',
                }
              : prev
          );
        }
        setDeleteError(rpcErr);
        loadCategories();
        return;
      }
      const deletedName = data?.deletedCategoryName || deleteState.category.name;
      const deletedProducts = Number(data?.deletedProductCount ?? deleteState.count ?? 0);
      setDeleteState(null);
      showToast(
        `Permanently deleted "${deletedName}" and ${deletedProducts} assigned ${deletedProducts === 1 ? 'product' : 'products'}.`
      );
      loadCategories();
    } finally {
      deleteInFlightRef.current = false;
      setDeleteBusy(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {toast && (
          <div role="status" className="fixed bottom-5 right-5 z-50 px-3.5 py-2 bg-[#172330] text-white text-xs font-medium rounded-md shadow-lg">
            {toast}
          </div>
        )}

        {modal && (
          <CategoryFormModal
            category={modal === 'create' ? null : modal}
            existingCategories={categories}
            onClose={() => setModal(null)}
            onSaved={(msg) => { setModal(null); loadCategories(); showToast(msg); }}
          />
        )}

        {deleteState && (
          <DeleteCategoryModal
            category={deleteState.category}
            productCount={deleteState.count}
            affectedProducts={deleteState.products}
            loadingProducts={deleteState.loadingProducts}
            productsLoaded={deleteState.productsLoaded}
            rpcAvailable={deleteState.rpcAvailable}
            rpcMessage={deleteState.rpcMessage}
            reassignmentTargets={getReassignmentTargets(categories, deleteState.category.id)}
            busy={deleteBusy}
            error={deleteError}
            onDeleteDirect={handleDeleteDirect}
            onReassignAndDelete={handleReassignAndDelete}
            onDeleteWithProducts={handleDeleteWithProducts}
            onCancel={() => { setDeleteState(null); setDeleteError(''); }}
          />
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#172330] tracking-tight">Categories</h1>
            <p className="text-xs text-[#6B7280] mt-0.5">{categories.length} product categories defined</p>
          </div>
          <button onClick={() => setModal('create')} className="admin-btn-primary self-start sm:self-auto">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 4v16m8-8H4" />
            </svg>
            Add Category
          </button>
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative max-w-md w-full">
            <svg className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="search"
              placeholder="Search categories by name or slug…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input w-full pl-10 pr-3"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {['all', 'active', 'inactive'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md font-medium capitalize border transition-colors ${
                  statusFilter === st
                    ? 'bg-[#172330] text-white border-[#172330]'
                    : 'bg-white text-[#6B7280] border-[#E8E6E0] hover:text-[#172330]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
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
                  <th className="px-4 py-3 text-center font-semibold">Products</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E0]/60">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : filteredCategories.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#6B7280]">No categories found.</td></tr>
                ) : (
                  filteredCategories.map((c) => {
                    const count = productCounts[c.id] || 0;
                    return (
                      <tr key={c.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {c.image_url && (
                              <img
                                src={c.image_url}
                                alt=""
                                className="w-7 h-7 rounded object-cover bg-[#F7F7F4] border border-[#E8E6E0]"
                                onError={(e) => { e.target.style.display = 'none'; }}
                              />
                            )}
                            <div>
                              <p className="text-[#172330] font-semibold">{c.name}</p>
                              {c.tagline && <p className="text-[#6B7280] text-[11px] truncate max-w-[200px]">{c.tagline}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-[#6B7280] hidden md:table-cell">{c.slug}</td>
                        <td className="px-4 py-3 text-center text-[#4B5563] font-medium">
                          {count} {count === 1 ? 'product' : 'products'}
                        </td>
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
                            <button onClick={() => openDeleteModal(c)} className="admin-badge admin-badge-danger cursor-pointer">
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
