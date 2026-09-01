import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_COLORS = {
  pending:    'bg-amber-50 text-amber-600 border-amber-200',
  processing: 'bg-blue-50 text-blue-600 border-blue-200',
  shipped:    'bg-purple-50 text-purple-600 border-purple-200',
  delivered:  'bg-emerald-50 text-emerald-600 border-emerald-200',
  cancelled:  'bg-red-50 text-red-500 border-red-200',
};

const PAYMENT_STATUS_COLORS = {
  unpaid:     'bg-[#F3F1EC] text-[#667085]',
  authorized: 'bg-blue-50 text-blue-600',
  captured:   'bg-emerald-50 text-emerald-600',
  failed:     'bg-red-50 text-red-500',
  refunded:   'bg-purple-50 text-purple-600',
};

const ALLOWED_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

// ── Order Detail Drawer ────────────────────────────────────────────────────────
function OrderDetailDrawer({ order, onClose, onStatusUpdated }) {
  const [orderItems, setOrderItems] = useState([]);
  const [payment, setPayment]       = useState(null);
  const [loading, setLoading]       = useState(true);
  const [newStatus, setNewStatus]   = useState(order.status);
  const [notes, setNotes]           = useState(order.notes ?? '');
  const [updating, setUpdating]     = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');

  useEffect(() => {
    async function loadDetails() {
      setLoading(true);
      const [{ data: items }, { data: payments }] = await Promise.all([
        supabase.from('order_items').select('*').eq('order_id', order.id),
        supabase.from('payments').select('*').eq('order_id', order.id).limit(1).single(),
      ]);
      setOrderItems(items ?? []);
      setPayment(payments ?? null);
      setLoading(false);
    }
    loadDetails();
  }, [order.id]);

  const handleStatusUpdate = async () => {
    setUpdating(true);
    setUpdateError('');
    setUpdateSuccess('');

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token || !supabaseUrl) {
        throw new Error('Not authenticated');
      }

      const res = await fetch(`${supabaseUrl}/functions/v1/update-order-status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId: order.id, status: newStatus, notes }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update status');
      setUpdateSuccess(`Status updated to "${newStatus}".`);
      onStatusUpdated();
    } catch (err) {
      setUpdateError(err.message ?? 'Failed to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  const addr = order.shipping_address_snapshot ?? {};

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative bg-white border-l border-[#E6E4DF] w-full max-w-xl overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E4DF] flex-shrink-0">
          <div>
            <p className="text-xs text-[#5E6F52] font-mono mb-1">{order.order_number}</p>
            <h2 className="text-base font-semibold text-[#1F2933]">{order.customer_name}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md text-[#667085] hover:text-[#1F2933] hover:bg-[#F3F1EC]">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Status badges */}
          <div className="flex gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${STATUS_COLORS[order.status] ?? 'bg-[#F3F1EC] text-[#667085]'}`}>
              {order.status}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${PAYMENT_STATUS_COLORS[order.payment_status] ?? 'bg-[#F3F1EC] text-[#667085]'}`}>
              Payment: {order.payment_status}
            </span>
          </div>

          {/* Customer info */}
          <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Customer</h3>
            <p className="text-sm text-[#1F2933]">{order.customer_name}</p>
            <p className="text-sm text-[#667085]">{order.customer_email}</p>
            <p className="text-sm text-[#667085]">{order.customer_phone}</p>
          </div>

          {/* Shipping address */}
          <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-4">
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Shipping Address</h3>
            <p className="text-sm text-[#1F2933]">{addr.full_name ?? addr.address1 ?? '—'}</p>
            <p className="text-sm text-[#667085]">{addr.address_line_1 ?? addr.address1}</p>
            {addr.address_line_2 && <p className="text-sm text-[#667085]">{addr.address_line_2}</p>}
            <p className="text-sm text-[#667085]">{[addr.city, addr.state, addr.postal_code ?? addr.pin].filter(Boolean).join(', ')}</p>
            <p className="text-sm text-[#667085]">{addr.country ?? 'India'}</p>
          </div>

          {/* Order items */}
          <div>
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Items</h3>
            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-12 bg-[#F3F1EC] rounded animate-pulse" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {orderItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg px-4 py-3">
                    <div>
                      <p className="text-sm text-[#1F2933] font-medium">{item.product_name}</p>
                      <p className="text-xs text-[#667085]">Qty: {item.quantity} · ₹{Number(item.unit_price).toLocaleString('en-IN')} each</p>
                    </div>
                    <p className="text-sm text-[#1F2933] font-medium">₹{Number(item.subtotal).toLocaleString('en-IN')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order totals (read-only) */}
          <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Order Totals (Immutable)</h3>
            {[
              ['Subtotal', order.subtotal],
              ['Shipping', order.shipping_amount],
              ['Tax', order.tax_amount],
              ['Discount', order.discount_amount],
            ].map(([l, v]) => (
              <div key={l} className="flex justify-between text-sm">
                <span className="text-[#667085]">{l}</span>
                <span className="text-[#1F2933]">₹{Number(v ?? 0).toLocaleString('en-IN')}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm font-bold border-t border-[#E6E4DF] pt-2 mt-2">
              <span className="text-[#1F2933]">Total</span>
              <span className="text-[#1F2933]">₹{Number(order.total_amount).toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Payment record (read-only) */}
          {payment && (
            <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-4">
              <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Payment Record (Read-only)</h3>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-[#667085]">Provider</span><span className="text-[#1F2933] capitalize">{payment.provider}</span></div>
                <div className="flex justify-between"><span className="text-[#667085]">Provider Order ID</span><span className="text-[#1F2933] font-mono text-xs">{payment.provider_order_id ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-[#667085]">Provider Payment ID</span><span className="text-[#1F2933] font-mono text-xs">{payment.provider_payment_id ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-[#667085]">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${PAYMENT_STATUS_COLORS[payment.status] ?? 'text-[#1F2933]'}`}>{payment.status}</span>
                </div>
              </div>
              <p className="text-[10px] text-[#A0A8B0] mt-3">Payment records are controlled by Razorpay webhooks only. Admin cannot modify payment status.</p>
            </div>
          )}

          {/* Status update — via Edge Function */}
          <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-4">
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Update Order Status</h3>
            <p className="text-[10px] text-[#A0A8B0] mb-3">Status changes are routed through the update-order-status Edge Function. Financial fields cannot be modified.</p>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm mb-3 focus:outline-none focus:border-[#5E6F52] focus:ring-1 focus:ring-[#5E6F52]/40"
            >
              {ALLOWED_STATUSES.map((s) => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
            <textarea
              rows={2}
              placeholder="Optional notes for this order…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm mb-3 placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] resize-none"
            />
            {updateError && <p className="text-xs text-red-500 mb-2">{updateError}</p>}
            {updateSuccess && <p className="text-xs text-emerald-600 mb-2">{updateSuccess}</p>}
            <button
              onClick={handleStatusUpdate}
              disabled={updating || newStatus === order.status}
              className="w-full py-2.5 bg-[#1F2933] hover:bg-[#5E6F52] text-white text-sm font-semibold rounded-lg disabled:opacity-50 transition-all"
            >
              {updating ? 'Updating…' : 'Update Status'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Admin Orders Page ─────────────────────────────────────────────────────────
export default function AdminOrdersPage() {
  const [orders, setOrders]         = useState([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [error, setError]           = useState('');
  const [search, setSearch]         = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage]             = useState(0);
  const [total, setTotal]           = useState(0);
  const [selected, setSelected]     = useState(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase
        .from('orders')
        .select('id, order_number, customer_name, customer_email, customer_phone, total_amount, status, payment_status, created_at, shipping_address_snapshot, subtotal, shipping_amount, tax_amount, discount_amount, notes', { count: 'exact' });

      if (search) query = query.or(`order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_email.ilike.%${search}%`);
      if (filterStatus !== 'all') query = query.eq('status', filterStatus);
      query = query.order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      const { data, count, error: err } = await query;
      if (err) throw err;
      setOrders(data ?? []);
      setTotal(count ?? 0);
    } catch (err) {
      setError('Failed to load orders.');
    } finally {
      setIsLoading(false);
    }
  }, [search, filterStatus, page]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {selected && (
          <OrderDetailDrawer
            order={selected}
            onClose={() => setSelected(null)}
            onStatusUpdated={() => { loadOrders(); setSelected(null); }}
          />
        )}

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#1F2933]">Orders</h1>
          <p className="text-sm text-[#667085] mt-1">{total} orders total</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A8B0]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            <input type="search" placeholder="Search by order #, name, email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] transition-colors" />
          </div>
          <div className="flex rounded-lg overflow-hidden border border-[#E6E4DF]">
            {['all', ...ALLOWED_STATUSES].map((s) => (
              <button key={s} onClick={() => { setFilterStatus(s); setPage(0); }}
                className={`px-3 py-2.5 text-xs font-semibold capitalize transition-colors ${filterStatus === s ? 'bg-[#1F2933] text-white' : 'bg-white text-[#667085] hover:text-[#1F2933] hover:bg-[#F3F1EC]'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

        <div className="bg-white border border-[#E6E4DF] rounded-xl overflow-hidden" style={{ boxShadow: '0 4px 16px -4px rgba(31,41,51,0.04)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[#667085] text-xs uppercase tracking-wider border-b border-[#E6E4DF] bg-[#F8F7F4]">
                  <th className="text-left px-4 py-3 font-medium">Order</th>
                  <th className="text-left px-4 py-3 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Date</th>
                  <th className="text-right px-4 py-3 font-medium">Total</th>
                  <th className="text-center px-4 py-3 font-medium">Payment</th>
                  <th className="text-center px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F3F1EC] rounded animate-pulse" /></td>
                    ))}</tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-[#667085]">No orders found.</td></tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F8F7F4] transition-colors">
                      <td className="px-4 py-3 text-[#5E6F52] font-mono text-xs">{o.order_number}</td>
                      <td className="px-4 py-3">
                        <p className="text-[#1F2933] font-medium truncate max-w-[140px]">{o.customer_name}</p>
                        <p className="text-[#A0A8B0] text-xs truncate max-w-[140px]">{o.customer_email}</p>
                      </td>
                      <td className="px-4 py-3 text-[#667085] text-xs hidden lg:table-cell">{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 text-right text-[#1F2933] font-medium">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${PAYMENT_STATUS_COLORS[o.payment_status] ?? 'text-[#1F2933]'}`}>{o.payment_status}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${STATUS_COLORS[o.status] ?? 'bg-[#F3F1EC] text-[#667085]'}`}>{o.status}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => setSelected(o)} className="px-3 py-1.5 bg-[#F3F1EC] text-[#667085] hover:text-[#1F2933] text-xs font-medium rounded-lg border border-[#E6E4DF] transition-colors">View</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#E6E4DF]">
              <p className="text-xs text-[#667085]">Page {page + 1} of {totalPages}</p>
              <div className="flex gap-2">
                <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1.5 bg-white text-[#667085] hover:text-[#1F2933] text-xs rounded-lg disabled:opacity-40 border border-[#E6E4DF]">← Prev</button>
                <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 bg-white text-[#667085] hover:text-[#1F2933] text-xs rounded-lg disabled:opacity-40 border border-[#E6E4DF]">Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
