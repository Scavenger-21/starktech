import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = ['pending', 'reviewed', 'in_progress', 'completed', 'cancelled'];

const STATUS_BADGES = {
  pending:     'admin-badge-warning',
  reviewed:    'admin-badge-neutral',
  in_progress: 'admin-badge-neutral',
  completed:   'admin-badge-success',
  cancelled:   'admin-badge-danger',
};

// ── Detail Drawer ─────────────────────────────────────────────────────────────
function CustomizationDetailDrawer({ item, onClose, onUpdated }) {
  const [status, setStatus]   = useState(item.status);
  const [notes, setNotes]     = useState(item.notes ?? '');
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    const { error: err } = await supabase
      .from('customization_requests')
      .update({ status, notes, updated_at: new Date().toISOString() })
      .eq('id', item.id);

    setSaving(false);
    if (err) {
      setError(err.message ?? 'Failed to update.');
    } else {
      setSuccess('Updated successfully.');
      onUpdated();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white border-l border-[#E8E6E0] w-full max-w-xl overflow-y-auto shadow-xl flex flex-col z-10">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E0] flex-shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[#172330]">Customization Request</h2>
            <p className="text-[11px] text-[#6B7280] mt-0.5 font-mono">{item.id}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">

          {/* Request details */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-1.5">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-1">Request Details</span>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Created</span>
              <span className="text-[#172330]">{new Date(item.created_at).toLocaleString('en-IN')}</span>
            </div>
            {item.whatsapp_reference && (
              <div className="flex justify-between">
                <span className="text-[#6B7280]">WhatsApp Ref</span>
                <span className="text-[#172330] font-mono text-[11px]">{item.whatsapp_reference}</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-2">Customer Description</span>
            <p className="text-[#172330] whitespace-pre-wrap leading-relaxed">{item.description}</p>
          </div>

          {/* Operational update */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-3">
            <div>
              <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block">Update Request</span>
              <p className="text-[10px] text-[#6B7280] mt-0.5">Only status and notes are editable. Request details are immutable.</p>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="admin-input w-full"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider mb-1.5">Admin Notes</label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Engineering notes, follow-up details…"
                className="admin-input w-full resize-none"
              />
            </div>
            {error   && <p className="text-[11px] text-red-600 font-medium">{error}</p>}
            {success && <p className="text-[11px] text-emerald-600 font-medium">{success}</p>}
            <button
              onClick={handleSave}
              disabled={saving}
              className="admin-btn-primary w-full justify-center disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function AdminCustomizationsPage() {
  const [items, setItems]               = useState([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [error, setError]               = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage]                 = useState(0);
  const [total, setTotal]               = useState(0);
  const [selected, setSelected]         = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase
        .from('customization_requests')
        .select('*', { count: 'exact' });
      if (filterStatus !== 'all') query = query.eq('status', filterStatus);
      query = query.order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      const { data, count, error: err } = await query;
      if (err) throw err;
      setItems(data ?? []);
      setTotal(count ?? 0);
    } catch {
      setError('Failed to load customization requests.');
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {selected && (
          <CustomizationDetailDrawer
            item={selected}
            onClose={() => setSelected(null)}
            onUpdated={() => { load(); setSelected(null); }}
          />
        )}

        {/* Page Header */}
        <div>
          <h1 className="text-xl font-bold text-[#172330] tracking-tight">Customization Requests</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">{total} requests</p>
        </div>

        {/* Status filter */}
        <div className="flex bg-[#F4F4F0] p-0.5 rounded-md border border-[#E8E6E0] w-fit">
          {['all', ...STATUS_OPTIONS].map((s) => (
            <button
              key={s}
              onClick={() => { setFilterStatus(s); setPage(0); }}
              className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-all cursor-pointer ${
                filterStatus === s
                  ? 'bg-white text-[#172330] shadow-2xs font-semibold'
                  : 'text-[#6B7280] hover:text-[#172330]'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {error && <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>}

        {/* Table */}
        <div className="admin-card overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0] bg-[#F7F7F4]">
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold hidden lg:table-cell">Created</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E6E0]/60">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 4 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>)}</tr>
                ))
              ) : items.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-[#6B7280]">No customization requests found.</td></tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-[#172330] font-medium truncate max-w-[300px]">{item.description}</p>
                      {item.notes && <p className="text-[#6B7280] text-[11px] truncate max-w-[300px] mt-0.5">{item.notes}</p>}
                    </td>
                    <td className="px-4 py-3 text-[#6B7280] hidden lg:table-cell">{new Date(item.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`admin-badge capitalize ${STATUS_BADGES[item.status] ?? 'admin-badge-neutral'}`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelected(item)} className="admin-btn-secondary py-1 px-2.5 text-[11px]">View / Edit</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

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
