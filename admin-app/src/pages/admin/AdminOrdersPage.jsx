import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

const STATUS_BADGES = {
  pending:    'admin-badge-warning',
  processing: 'admin-badge-neutral',
  shipped:    'admin-badge-neutral',
  delivered:  'admin-badge-success',
  cancelled:  'admin-badge-danger',
};

const ALLOWED_STATUSES = Object.keys(STATUS_BADGES);

const PAYMENT_STATUS_BADGES = {
  unpaid:     'admin-badge-neutral',
  authorized: 'admin-badge-neutral',
  captured:   'admin-badge-success',
  failed:     'admin-badge-danger',
  refunded:   'admin-badge-neutral',
};

// Strictly forward fulfillment transitions; confirmation & cancellation use dedicated RPCs
const FULFILLMENT_NEXT_STATUSES = {
  processing: ['shipped'],
  shipped: ['delivered'],
};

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

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payProvider, setPayProvider]         = useState('upi');
  const [payRef, setPayRef]                   = useState('');
  const [payAmount, setPayAmount]             = useState(order.total_amount || '');
  const [payNotes, setPayNotes]               = useState('');
  const [codCollected, setCodCollected]       = useState(false);

  // Confirm Order & Deduct Stock
  const handleConfirmOrder = async () => {
    setUpdating(true);
    setUpdateError('');
    setUpdateSuccess('');
    try {
      const { data, error } = await supabase.rpc('admin_confirm_order', {
        p_order_id: order.id,
      });
      if (error) throw error;
      setUpdateSuccess('Order confirmed! Stock has been atomically deducted.');
      setNewStatus('processing');
      onStatusUpdated();
    } catch (err) {
      setUpdateError(err.message || 'Failed to confirm order.');
    } finally {
      setUpdating(false);
    }
  };

  // Record Payment
  const handleRecordPayment = async (e) => {
    if (e) e.preventDefault();
    setUpdating(true);
    setUpdateError('');
    setUpdateSuccess('');
    try {
      const isCodCollected = payProvider === 'cod' ? codCollected : true;
      const { data, error } = await supabase.rpc('admin_record_order_payment', {
        p_order_id: order.id,
        p_provider: payProvider,
        p_provider_payment_id: payRef.trim() || (payProvider === 'cod' && !isCodCollected ? 'COD_PENDING' : 'MANUAL_VERIFIED'),
        p_amount: Number(payAmount) || Number(order.total_amount),
        p_notes: payNotes.trim() || null,
        p_cod_collected: isCodCollected,
      });
      if (error) throw error;
      setUpdateSuccess(
        data?.paymentStatus === 'captured'
          ? 'Payment recorded and marked CAPTURED.'
          : 'COD payment preference recorded. Order remains UNPAID until collected.'
      );
      setShowPaymentForm(false);
      onStatusUpdated();
    } catch (err) {
      setUpdateError(err.message || 'Failed to record payment.');
    } finally {
      setUpdating(false);
    }
  };

  // Cancel Order & Restore Stock
  const handleCancelOrder = async () => {
    const reason = window.prompt('Please enter the cancellation reason:', 'Customer requested cancellation on WhatsApp');
    if (reason === null) return;

    setUpdating(true);
    setUpdateError('');
    setUpdateSuccess('');
    try {
      const { data, error } = await supabase.rpc('admin_cancel_order', {
        p_order_id: order.id,
        p_reason: reason || 'Cancelled by Admin',
      });
      if (error) throw error;
      setUpdateSuccess('Order cancelled. Stock has been restored if previously deducted.');
      setNewStatus('cancelled');
      onStatusUpdated();
    } catch (err) {
      setUpdateError(err.message || 'Failed to cancel order.');
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    async function loadDetails() {
      setLoading(true);
      const [{ data: items }, { data: payments }] = await Promise.all([
        supabase.from('order_items').select('*').eq('order_id', order.id),
        supabase.from('payments').select('*').eq('order_id', order.id).limit(1).maybeSingle(),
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
      <div className="absolute inset-0 bg-black/30 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white border-l border-[#E8E6E0] w-full max-w-lg overflow-y-auto shadow-xl flex flex-col z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E0] flex-shrink-0">
          <div>
            <span className="text-[10px] text-[#6B7280] font-mono tracking-wider uppercase block">{order.order_number}</span>
            <h2 className="text-sm font-semibold text-[#172330] mt-0.5">{order.customer_name}</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Status badges */}
          <div className="flex gap-2 flex-wrap items-center">
            <span className={`admin-badge capitalize ${STATUS_BADGES[order.status] ?? 'admin-badge-neutral'}`}>
              Order: {order.status}
            </span>
            <span className={`admin-badge capitalize ${PAYMENT_STATUS_BADGES[order.payment_status] ?? 'admin-badge-neutral'}`}>
              Payment: {order.payment_status}
            </span>
          </div>

          {/* Customer info */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-1">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-1">Customer Info</span>
            <p className="text-xs font-medium text-[#172330]">{order.customer_name}</p>
            <p className="text-xs text-[#6B7280]">{order.customer_email}</p>
            <p className="text-xs text-[#6B7280]">{order.customer_phone}</p>
          </div>

          {/* Shipping address */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-1">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-1">Shipping Destination</span>
            <p className="text-xs font-medium text-[#172330]">{addr.full_name ?? addr.address1 ?? '—'}</p>
            <p className="text-xs text-[#6B7280]">{addr.address_line_1 ?? addr.address1}</p>
            {addr.address_line_2 && <p className="text-xs text-[#6B7280]">{addr.address_line_2}</p>}
            <p className="text-xs text-[#6B7280]">{[addr.city, addr.state, addr.postal_code ?? addr.pin].filter(Boolean).join(', ')}</p>
            <p className="text-xs text-[#6B7280]">{addr.country ?? 'India'}</p>
          </div>

          {/* Order items */}
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block">Line Items</span>
            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-10 bg-[#F7F7F4] rounded animate-pulse" />)}
              </div>
            ) : (
              <div className="space-y-1.5">
                {orderItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between bg-[#F7F7F4] border border-[#E8E6E0] rounded-md px-3.5 py-2.5">
                    <div>
                      <p className="text-xs text-[#172330] font-medium">{item.product_name}</p>
                      <p className="text-[11px] text-[#6B7280]">Qty: {item.quantity} · ₹{Number(item.unit_price).toLocaleString('en-IN')}</p>
                    </div>
                    <p className="text-xs text-[#172330] font-semibold">₹{Number(item.subtotal).toLocaleString('en-IN')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order totals */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-1.5">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-1">Financial Summary</span>
            {[
              ['Subtotal', order.subtotal],
              ['Shipping', order.shipping_amount],
              ['Tax', order.tax_amount],
              ['Discount', order.discount_amount],
            ].map(([l, v]) => (
              <div key={l} className="flex justify-between text-xs text-[#6B7280]">
                <span>{l}</span>
                <span className="text-[#172330]">₹{Number(v ?? 0).toLocaleString('en-IN')}</span>
              </div>
            ))}
            <div className="flex justify-between text-xs font-bold text-[#172330] border-t border-[#E8E6E0] pt-2 mt-2">
              <span>Grand Total</span>
              <span>₹{Number(order.total_amount).toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Payment record */}
          {payment && (
            <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-1.5">
              <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-1">Payment Reference</span>
              <div className="flex justify-between text-xs"><span className="text-[#6B7280]">Provider</span><span className="text-[#172330] capitalize">{payment.provider}</span></div>
              <div className="flex justify-between text-xs"><span className="text-[#6B7280]">Order ID</span><span className="text-[#172330] font-mono text-[11px]">{payment.provider_order_id ?? '—'}</span></div>
              <div className="flex justify-between text-xs"><span className="text-[#6B7280]">Payment ID</span><span className="text-[#172330] font-mono text-[11px]">{payment.provider_payment_id ?? '—'}</span></div>
            </div>
          )}

          {/* WhatsApp Commerce Actions */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-3">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block">
              WhatsApp Commerce Actions
            </span>

            {/* Confirm & Deduct Stock action (for pending orders) */}
            {order.status === 'pending' && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs space-y-1.5">
                <p className="font-semibold text-emerald-800">Order Request Pending</p>
                <p className="text-[11px] text-emerald-700">
                  After agreeing on items & shipping with customer on WhatsApp, click below to confirm and atomically deduct stock.
                </p>
                <button
                  type="button"
                  onClick={handleConfirmOrder}
                  disabled={updating}
                  className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {updating ? 'Processing…' : '✓ Confirm Order & Deduct Stock'}
                </button>
              </div>
            )}

            {/* Record Payment action */}
            {order.payment_status !== 'captured' && (
              <div className="space-y-2">
                {!showPaymentForm ? (
                  <button
                    type="button"
                    onClick={() => setShowPaymentForm(true)}
                    className="w-full py-2 px-3 border border-[#6F7658] text-[#6F7658] hover:bg-[#6F7658]/5 rounded font-medium text-xs transition-colors cursor-pointer text-center"
                  >
                    + Record Verified Payment (UPI / Bank / COD)
                  </button>
                ) : (
                  <form onSubmit={handleRecordPayment} className="p-3 bg-white border border-[#E8E6E0] rounded space-y-2 text-xs">
                    <span className="font-semibold text-[#172330] block">Record Customer Payment</span>
                    <div>
                      <label className="text-[10px] text-[#6B7280] block mb-0.5">Payment Method</label>
                      <select
                        value={payProvider}
                        onChange={(e) => setPayProvider(e.target.value)}
                        className="admin-input w-full text-xs"
                      >
                        <option value="upi">UPI (GPay / PhonePe / QR)</option>
                        <option value="bank_transfer">Direct Bank Transfer (NEFT/IMPS)</option>
                        <option value="cod">Cash on Delivery (COD)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-[#6B7280] block mb-0.5">Transaction UTR / Reference ID</label>
                      <input
                        type="text"
                        placeholder="e.g. UPI-UTR-432810982312 or Receipt #"
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        className="admin-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[#6B7280] block mb-0.5">Amount (₹)</label>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="admin-input w-full text-xs"
                      />
                    </div>
                    {payProvider === 'cod' && (
                      order.status === 'delivered' ? (
                        <label className="flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-200 rounded text-[11px] text-emerald-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={codCollected}
                            onChange={(e) => setCodCollected(e.target.checked)}
                            className="rounded border-emerald-300"
                          />
                          <span>Confirm cash collected on delivery</span>
                        </label>
                      ) : (
                        <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800">
                          Order is not yet delivered. Recording COD logs the payment method while keeping status <strong>UNPAID</strong> until delivered & collected.
                        </div>
                      )
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={updating}
                        className="flex-1 py-1.5 bg-[#6F7658] text-white rounded text-xs font-medium hover:bg-[#5C6249] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {updating
                          ? 'Saving…'
                          : payProvider === 'cod' && !codCollected
                            ? 'Save COD (Unpaid)'
                            : 'Save as Captured'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPaymentForm(false)}
                        className="px-3 py-1.5 border border-[#E8E6E0] text-[#6B7280] rounded text-xs hover:bg-[#F7F7F4] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Cancel order action */}
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={updating}
                className="w-full py-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 rounded border border-red-200 transition-colors cursor-pointer"
              >
                Cancel Order {order.status === 'processing' ? '(Restores Stock)' : ''}
              </button>
            )}
          </div>

          {/* Fulfillment Status & Notes */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-2.5">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block">
              Fulfillment & Notes
            </span>
            {(FULFILLMENT_NEXT_STATUSES[order.status]?.length ?? 0) > 0 ? (
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="admin-input w-full text-xs"
              >
                {[order.status, ...(FULFILLMENT_NEXT_STATUSES[order.status] ?? [])].map((s) => (
                  <option key={s} value={s}>
                    {s === order.status ? `${s.charAt(0).toUpperCase() + s.slice(1)} (Current)` : `Mark as ${s.charAt(0).toUpperCase() + s.slice(1)}`}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[11px] text-[#6B7280] bg-white border border-[#E8E6E0] rounded px-2.5 py-2">
                {order.status === 'pending'
                  ? 'Pending orders must be confirmed via "Confirm Order & Deduct Stock" or rejected via "Cancel Order" above.'
                  : `Order is ${order.status}. No further status transitions are permitted.`}
              </p>
            )}
            <textarea
              rows={2}
              placeholder="Optional fulfillment / tracking notes…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="admin-input w-full text-xs resize-none"
            />
            {updateError && <p className="text-xs text-red-600 font-medium">{updateError}</p>}
            {updateSuccess && <p className="text-xs text-emerald-600 font-medium">{updateSuccess}</p>}
            <button
              onClick={handleStatusUpdate}
              disabled={updating || (newStatus === order.status && notes === (order.notes ?? ''))}
              className="admin-btn-primary w-full justify-center disabled:opacity-50"
            >
              {updating ? 'Updating…' : newStatus !== order.status ? `Save Status (${newStatus})` : 'Save Notes'}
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
      <div className="space-y-6">
        {selected && (
          <OrderDetailDrawer
            order={selected}
            onClose={() => setSelected(null)}
            onStatusUpdated={() => { loadOrders(); setSelected(null); }}
          />
        )}

        {/* Page Header */}
        <div>
          <h1 className="text-xl font-bold text-[#172330] tracking-tight">Orders</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">{total} total orders recorded</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              type="search"
              placeholder="Search by order #, customer name, email…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="admin-input w-full pl-9"
            />
          </div>

          <div className="flex bg-[#F4F4F0] p-0.5 rounded-md border border-[#E8E6E0]">
            {['all', ...ALLOWED_STATUSES].map((s) => (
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
        </div>

        {error && <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>}

        {/* Table Container */}
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0] bg-[#F7F7F4]">
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold hidden lg:table-cell">Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-center font-semibold">Payment</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E0]/60">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-[#6B7280]">No matching orders found.</td></tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-medium text-[#172330]">{o.order_number}</td>
                      <td className="px-4 py-3">
                        <p className="text-[#172330] font-medium truncate max-w-[150px]">{o.customer_name}</p>
                        <p className="text-[#6B7280] text-[11px] truncate max-w-[150px]">{o.customer_email}</p>
                      </td>
                      <td className="px-4 py-3 text-[#6B7280] hidden lg:table-cell">{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 text-right text-[#172330] font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`admin-badge capitalize ${PAYMENT_STATUS_BADGES[o.payment_status] ?? 'admin-badge-neutral'}`}>
                          {o.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`admin-badge capitalize ${STATUS_BADGES[o.status] ?? 'admin-badge-neutral'}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelected(o)}
                          className="admin-btn-secondary py-1 px-2.5 text-[11px]"
                        >
                          View
                        </button>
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
                <button
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                  className="admin-btn-secondary py-1 px-2.5 text-xs disabled:opacity-40"
                >
                  ← Prev
                </button>
                <button
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="admin-btn-secondary py-1 px-2.5 text-xs disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
