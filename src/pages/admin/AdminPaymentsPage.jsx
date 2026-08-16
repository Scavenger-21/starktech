import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_COLORS = {
  created:   'bg-[#1e2235] text-[#8b92a5]',
  attempted: 'bg-amber-900/30 text-amber-400',
  captured:  'bg-emerald-900/30 text-emerald-400',
  failed:    'bg-red-900/30 text-red-400',
  refunded:  'bg-purple-900/30 text-purple-400',
};

export default function AdminPaymentsPage() {
  const [payments, setPayments]   = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage]           = useState(0);
  const [total, setTotal]         = useState(0);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase
        .from('payments')
        .select('id, order_id, provider, provider_order_id, provider_payment_id, amount, currency, status, created_at, updated_at, orders(order_number, customer_name)', { count: 'exact' });

      if (filterStatus !== 'all') query = query.eq('status', filterStatus);
      query = query.order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      const { data, count, error: err } = await query;
      if (err) throw err;
      setPayments(data ?? []);
      setTotal(count ?? 0);
    } catch (err) {
      setError('Failed to load payment records.');
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const STATUS_FILTER_OPTIONS = ['all', 'created', 'attempted', 'captured', 'failed', 'refunded'];

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Payments</h1>
          <p className="text-sm text-[#8b92a5] mt-1">
            {total} payment records · Read-only — controlled by Razorpay webhooks
          </p>
        </div>

        {/* Read-only notice */}
        <div className="mb-6 flex items-start gap-3 px-4 py-3 bg-amber-900/10 border border-amber-500/20 rounded-lg">
          <svg className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-xs text-amber-300">
            Payment records are read-only. Payment status is controlled exclusively by Razorpay webhooks and Edge Functions. Admins cannot insert, update, or delete payment records.
          </p>
        </div>

        {/* Status filter */}
        <div className="flex rounded-lg overflow-hidden border border-[#1e2235] w-fit mb-6">
          {STATUS_FILTER_OPTIONS.map((s) => (
            <button key={s} onClick={() => { setFilterStatus(s); setPage(0); }}
              className={`px-4 py-2.5 text-xs font-semibold capitalize transition-colors ${filterStatus === s ? 'bg-[#6366f1] text-white' : 'bg-[#13151f] text-[#8b92a5] hover:text-white'}`}>
              {s}
            </button>
          ))}
        </div>

        {error && <div className="mb-4 px-4 py-3 bg-red-900/20 border border-red-500/30 rounded-lg text-red-300 text-sm">{error}</div>}

        <div className="bg-[#13151f] border border-[#1e2235] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[#8b92a5] text-xs uppercase tracking-wider border-b border-[#1e2235]">
                  <th className="text-left px-4 py-3 font-medium">Order</th>
                  <th className="text-left px-4 py-3 font-medium">Provider Order ID</th>
                  <th className="text-left px-4 py-3 font-medium hidden xl:table-cell">Provider Payment ID</th>
                  <th className="text-right px-4 py-3 font-medium">Amount</th>
                  <th className="text-center px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2235]">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[#1e2235] rounded animate-pulse" /></td>)}</tr>
                  ))
                ) : payments.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[#8b92a5]">No payment records found.</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#1a1c28] transition-colors">
                      <td className="px-4 py-3">
                        <p className="text-[#6366f1] font-mono text-xs">{p.orders?.order_number ?? '—'}</p>
                        <p className="text-[#8b92a5] text-xs">{p.orders?.customer_name}</p>
                      </td>
                      <td className="px-4 py-3 text-white font-mono text-xs">{p.provider_order_id ?? '—'}</td>
                      <td className="px-4 py-3 text-white font-mono text-xs hidden xl:table-cell">{p.provider_payment_id ?? '—'}</td>
                      <td className="px-4 py-3 text-right text-white font-medium">
                        ₹{Number(p.amount).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[p.status] ?? 'bg-[#1e2235] text-[#8b92a5]'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#8b92a5] text-xs hidden lg:table-cell">
                        {new Date(p.created_at).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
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
