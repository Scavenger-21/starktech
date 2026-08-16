import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = ['pending', 'reviewed', 'in_progress', 'completed', 'cancelled'];
const STATUS_COLORS = {
  pending:     'bg-amber-900/30 text-amber-400 border-amber-500/20',
  reviewed:    'bg-blue-900/30 text-blue-400 border-blue-500/20',
  in_progress: 'bg-purple-900/30 text-purple-400 border-purple-500/20',
  completed:   'bg-emerald-900/30 text-emerald-400 border-emerald-500/20',
  cancelled:   'bg-red-900/30 text-red-400 border-red-500/20',
};

function CustomizationDetailDrawer({ item, onClose, onUpdated }) {
  const [status, setStatus]  = useState(item.status);
  const [notes, setNotes]    = useState(item.notes ?? '');
  const [saving, setSaving]  = useState(false);
  const [error, setError]    = useState('');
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
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-[#13151f] border-l border-[#1e2235] w-full max-w-xl overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1e2235]">
          <h2 className="text-base font-semibold text-white">Customization Request</h2>
          <button onClick={onClose} className="p-1.5 rounded-md text-[#8b92a5] hover:text-white hover:bg-[#1e2235]">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-[#0F1117] border border-[#1e2235] rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#8b92a5] uppercase tracking-wider mb-3">Request Details (Read-only)</h3>
            <div className="flex justify-between text-sm"><span className="text-[#8b92a5]">ID</span><span className="text-white font-mono text-xs">{item.id}</span></div>
            <div className="flex justify-between text-sm"><span className="text-[#8b92a5]">Created</span><span className="text-white">{new Date(item.created_at).toLocaleString('en-IN')}</span></div>
            {item.whatsapp_reference && (
              <div className="flex justify-between text-sm"><span className="text-[#8b92a5]">WhatsApp Ref</span><span className="text-white font-mono text-xs">{item.whatsapp_reference}</span></div>
            )}
          </div>

          <div className="bg-[#0F1117] border border-[#1e2235] rounded-lg p-4">
            <h3 className="text-xs font-semibold text-[#8b92a5] uppercase tracking-wider mb-3">Customer Description (Read-only)</h3>
            <p className="text-sm text-white whitespace-pre-wrap">{item.description}</p>
          </div>

          <div className="bg-[#0F1117] border border-[#1e2235] rounded-lg p-4 space-y-4">
            <h3 className="text-xs font-semibold text-[#8b92a5] uppercase tracking-wider">Operational Update</h3>
            <p className="text-[10px] text-[#4b5267]">Only status and notes can be updated. Customer ownership and request details are immutable.</p>
            <div>
              <label className="block text-xs font-medium text-[#8b92a5] mb-1.5 uppercase tracking-wider">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#13151f] border border-[#2d3348] rounded-lg text-white text-sm focus:outline-none focus:border-[#6366f1]">
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#8b92a5] mb-1.5 uppercase tracking-wider">Admin Notes</label>
              <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Engineering notes, follow-up details…"
                className="w-full px-3 py-2.5 bg-[#13151f] border border-[#2d3348] rounded-lg text-white text-sm placeholder-[#4b5267] focus:outline-none focus:border-[#6366f1] resize-none" />
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
            {success && <p className="text-xs text-emerald-400">{success}</p>}
            <button onClick={handleSave} disabled={saving} className="w-full py-2.5 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white text-sm font-semibold rounded-lg disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminCustomizationsPage() {
  const [items, setItems]         = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage]           = useState(0);
  const [total, setTotal]         = useState(0);
  const [selected, setSelected]   = useState(null);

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
    } catch (err) {
      setError('Failed to load customization requests.');
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {selected && <CustomizationDetailDrawer item={selected} onClose={() => setSelected(null)} onUpdated={() => { load(); setSelected(null); }} />}

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Customization Requests</h1>
          <p className="text-sm text-[#8b92a5] mt-1">{total} requests</p>
        </div>

        <div className="flex rounded-lg overflow-hidden border border-[#1e2235] w-fit mb-6">
          {['all', ...STATUS_OPTIONS].map((s) => (
            <button key={s} onClick={() => { setFilterStatus(s); setPage(0); }}
              className={`px-4 py-2.5 text-xs font-semibold capitalize transition-colors ${filterStatus === s ? 'bg-[#6366f1] text-white' : 'bg-[#13151f] text-[#8b92a5] hover:text-white'}`}>
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {error && <div className="mb-4 px-4 py-3 bg-red-900/20 border border-red-500/30 rounded-lg text-red-300 text-sm">{error}</div>}

        <div className="bg-[#13151f] border border-[#1e2235] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#8b92a5] text-xs uppercase tracking-wider border-b border-[#1e2235]">
                <th className="text-left px-4 py-3 font-medium">Description</th>
                <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Created</th>
                <th className="text-center px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2235]">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 4 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[#1e2235] rounded animate-pulse" /></td>)}</tr>
                ))
              ) : items.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-[#8b92a5]">No customization requests found.</td></tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#1a1c28] transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-white font-medium truncate max-w-[300px]">{item.description}</p>
                      {item.notes && <p className="text-[#4b5267] text-xs truncate max-w-[300px] mt-0.5">{item.notes}</p>}
                    </td>
                    <td className="px-4 py-3 text-[#8b92a5] text-xs hidden lg:table-cell">{new Date(item.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${STATUS_COLORS[item.status] ?? 'bg-[#1e2235] text-[#8b92a5]'}`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelected(item)} className="px-3 py-1.5 bg-[#1e2235] text-[#8b92a5] hover:text-white text-xs font-medium rounded-lg border border-[#2d3348] transition-colors">View/Edit</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#1e2235]">
              <p className="text-xs text-[#8b92a5]">Page {page + 1} of {totalPages}</p>
              <div className="flex gap-2">
                <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1.5 bg-[#1e2235] text-[#8b92a5] hover:text-white text-xs rounded-lg disabled:opacity-40 border border-[#2d3348]">← Prev</button>
                <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 bg-[#1e2235] text-[#8b92a5] hover:text-white text-xs rounded-lg disabled:opacity-40 border border-[#2d3348]">Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
