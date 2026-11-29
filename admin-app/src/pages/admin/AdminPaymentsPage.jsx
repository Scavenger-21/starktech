import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_BADGES = {
  created:   'admin-badge-neutral',
  attempted: 'admin-badge-warning',
  captured:  'admin-badge-success',
  failed:    'admin-badge-danger',
  refunded:  'admin-badge-neutral',
};

const STATUS_FILTER_OPTIONS = ['all', 'created', 'attempted', 'captured', 'failed', 'refunded'];

export default function AdminPaymentsPage() {
  const [payments, setPayments]         = useState([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [error, setError]               = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage]                 = useState(0);
  const [total, setTotal]               = useState(0);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase
        .from('payments')
        .select(
          'id, order_id, provider, provider_order_id, provider_payment_id, amount, currency, status, created_at, updated_at, orders(order_number, customer_name)',
          { count: 'exact' }
        );
      if (filterStatus !== 'all') query = query.eq('status', filterStatus);
      query = query.order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      const { data, count, error: err } = await query;
      if (err) throw err;
      setPayments(data ?? []);
      setTotal(count ?? 0);
    } catch {
      setError('Failed to load payment records.');
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Page Header */}
        <div>
          <h1 className="text-xl font-bold text-[#172330] tracking-tight">Payments</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">{total} payment records · Read-only — recorded via order acceptance &amp; backend workflows</p>
        </div>

        {/* Read-only notice */}
        <div className="flex items-start gap-3 px-3.5 py-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md">
          <svg className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-xs text-amber-700">
            Payment records are read-only. Status is controlled exclusively by admin order acceptance (admin_accept_order) and backend payment records. Admins cannot directly insert, update, or delete payment rows.
          </p>
        </div>

        {/* Status filter */}
        <div className="flex bg-[#F4F4F0] p-0.5 rounded-md border border-[#E8E6E0] w-fit">
          {STATUS_FILTER_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => { setFilterStatus(s); setPage(0); }}
              className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-all cursor-pointer ${
                filterStatus === s
                  ? 'bg-white text-[#172330] shadow-2xs font-semibold'
                  : 'text-[#6B7280] hover:text-[#172330]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {error && <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>}

        {/* Table */}
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0] bg-[#F7F7F4]">
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Provider Order ID</th>
                  <th className="px-4 py-3 font-semibold hidden xl:table-cell">Provider Payment ID</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold hidden lg:table-cell">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E0]/60">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>)}</tr>
                  ))
                ) : payments.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[#6B7280]">No payment records found.</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="text-[#6F7658] font-mono">{p.orders?.order_number ?? '—'}</p>
                        <p className="text-[#6B7280] text-[11px]">{p.orders?.customer_name}</p>
                      </td>
                      <td className="px-4 py-3 text-[#172330] font-mono text-[11px]">{p.provider_order_id ?? '—'}</td>
                      <td className="px-4 py-3 text-[#172330] font-mono text-[11px] hidden xl:table-cell">{p.provider_payment_id ?? '—'}</td>
                      <td className="px-4 py-3 text-right text-[#172330] font-semibold">
                        ₹{Number(p.amount).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`admin-badge capitalize ${STATUS_BADGES[p.status] ?? 'admin-badge-neutral'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#6B7280] hidden lg:table-cell">
                        {new Date(p.created_at).toLocaleDateString('en-IN')}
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
