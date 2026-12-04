import React, { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdmin } from '../../context/AdminContext';
import AdminLayout from '../../components/AdminLayout';
import {
  exportCustomersToCSV,
  exportCustomersToExcel,
  exportCustomersToPDF,
} from '../../lib/customerExport';

const PAGE_SIZE = 20;

const ORDER_STATUS_BADGES = {
  pending:    'admin-badge-warning',
  processing: 'admin-badge-neutral',
  shipped:    'admin-badge-neutral',
  delivered:  'admin-badge-success',
  cancelled:  'admin-badge-danger',
};

function CustomerDetailDrawer({ customer, onClose }) {
  const [orders, setOrders]       = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [{ data: orderData }, { data: addrData }] = await Promise.all([
        supabase
          .from('orders')
          .select('id, order_number, total_amount, status, created_at')
          .eq('user_id', customer.id)
          .order('created_at', { ascending: false }),
        supabase.from('addresses').select('*').eq('user_id', customer.id),
      ]);
      setOrders(orderData ?? []);
      setAddresses(addrData ?? []);
      setLoading(false);
    }
    load();
  }, [customer.id]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white border-l border-[#E8E6E0] w-full max-w-xl overflow-y-auto shadow-xl flex flex-col z-10">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E0] flex-shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[#172330]">{customer.full_name ?? '(No name)'}</h2>
            <p className="text-[11px] text-[#6B7280] mt-0.5">{customer.email}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">

          {/* Profile */}
          <div className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5 space-y-1.5">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block mb-1">Profile</span>
            {[
              ['Name',         customer.full_name ?? '—'],
              ['Email',        customer.email ?? '—'],
              ['Phone',        customer.phone ?? '—'],
              ['Member Since', new Date(customer.created_at).toLocaleDateString('en-IN')],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between text-xs">
                <span className="text-[#6B7280]">{label}</span>
                <span className="text-[#172330]">{value}</span>
              </div>
            ))}
          </div>

          {/* Addresses */}
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block">
              Addresses ({addresses.length})
            </span>
            {loading ? (
              <div className="h-16 bg-[#F7F7F4] rounded animate-pulse" />
            ) : addresses.length === 0 ? (
              <p className="text-[#6B7280]">No saved addresses.</p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="bg-[#F7F7F4] border border-[#E8E6E0] rounded-md p-3.5">
                  <p className="text-[#172330] font-medium">
                    {a.full_name}
                    {a.is_default && <span className="ml-2 text-[10px] text-[#6F7658] font-semibold">Default</span>}
                  </p>
                  <p className="text-[#6B7280] mt-0.5">{a.address_line_1}, {a.city}, {a.state} – {a.postal_code}</p>
                </div>
              ))
            )}
          </div>

          {/* Order history */}
          <div className="space-y-2">
            <span className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wider block">
              Order History ({orders.length})
            </span>
            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-10 bg-[#F7F7F4] rounded animate-pulse" />)}
              </div>
            ) : orders.length === 0 ? (
              <p className="text-[#6B7280]">No orders yet.</p>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="flex items-center justify-between bg-[#F7F7F4] border border-[#E8E6E0] rounded-md px-3.5 py-2.5">
                  <div>
                    <p className="text-[#6F7658] font-mono">{o.order_number}</p>
                    <p className="text-[#6B7280] text-[11px]">{new Date(o.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#172330] font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</p>
                    <span className={`admin-badge capitalize ${ORDER_STATUS_BADGES[o.status] ?? 'admin-badge-neutral'}`}>{o.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

export default function AdminCustomersPage() {
  const { isAdmin } = useAdmin();
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState('');
  const [search, setSearch]       = useState('');
  const [page, setPage]           = useState(0);
  const [total, setTotal]         = useState(0);
  const [selected, setSelected]   = useState(null);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState(null); // 'csv' | 'excel' | 'pdf' | null
  const [toast, setToast] = useState('');
  const exportMenuRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Close export dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let query = supabase.from('profiles').select('*', { count: 'exact' });
      if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
      query = query.order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      const { data, count, error: err } = await query;
      if (err) throw err;
      setCustomers(data ?? []);
      setTotal(count ?? 0);
    } catch {
      setError('Failed to load customers.');
    } finally {
      setIsLoading(false);
    }
  }, [search, page]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  /**
   * Fetches full customer profile dataset (matching current search) with order aggregates
   * and triggers requested export format (CSV, Excel, PDF).
   */
  const handleExport = async (format) => {
    if (!isAdmin) {
      showToast('Unauthorized: Export is restricted to administrators.');
      return;
    }

    setIsExportOpen(false);
    setExportingFormat(format);

    try {
      // 1. Fetch matching profiles
      let query = supabase.from('profiles').select('*');
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
      }
      query = query.order('created_at', { ascending: false });

      const { data: profilesData, error: profilesErr } = await query;
      if (profilesErr) throw profilesErr;

      if (!profilesData || profilesData.length === 0) {
        showToast('No customer records found to export.');
        setExportingFormat(null);
        return;
      }

      // 2. Fetch full orders + line items for each customer
      const userIds = profilesData.map((p) => p.id);
      const { data: ordersData, error: ordersErr } = await supabase
        .from('orders')
        .select(
          'id, user_id, order_number, created_at, subtotal, total_amount, payment_status, status, order_items (product_name, quantity, selected_variants, customization_summary)'
        )
        .in('user_id', userIds)
        .order('created_at', { ascending: false });

      if (ordersErr) throw ordersErr;

      const orderStats = {};
      const ordersByUserId = {};
      if (ordersData) {
        ordersData.forEach((o) => {
          if (!ordersByUserId[o.user_id]) {
            ordersByUserId[o.user_id] = [];
          }
          ordersByUserId[o.user_id].push(o);

          if (!orderStats[o.user_id]) {
            orderStats[o.user_id] = { count: 0, totalSpent: 0 };
          }
          if (o.status !== 'cancelled') {
            orderStats[o.user_id].count += 1;
            orderStats[o.user_id].totalSpent += Number(o.total_amount || 0);
          }
        });
      }

      // 3. Merge profiles with order stats
      const enrichedCustomers = profilesData.map((p) => ({
        ...p,
        order_count: orderStats[p.id]?.count ?? 0,
        total_spent: orderStats[p.id]?.totalSpent ?? 0,
      }));

      // 4. Trigger format-specific download
      if (format === 'csv') {
        exportCustomersToCSV(enrichedCustomers, ordersByUserId);
        showToast('✅ Customer & order export downloaded as CSV');
      } else if (format === 'excel') {
        exportCustomersToExcel(enrichedCustomers);
        showToast('✅ Customer list exported as Excel (.xlsx)');
      } else if (format === 'pdf') {
        exportCustomersToPDF(enrichedCustomers);
        showToast('✅ Customer list exported as PDF (.pdf)');
      }
    } catch (err) {
      console.error('[CustomerExport Error]', err);
      showToast(`Export failed: ${err.message || 'An unexpected error occurred.'}`);
    } finally {
      setExportingFormat(null);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-3.5 py-2.5 bg-[#172330] text-white text-xs font-medium rounded-lg shadow-xl border border-white/10">
            {toast}
          </div>
        )}

        {selected && <CustomerDetailDrawer customer={selected} onClose={() => setSelected(null)} />}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#172330] tracking-tight">Customers</h1>
            <p className="text-xs text-[#6B7280] mt-0.5">{total} registered customers</p>
          </div>

          {/* Compact Export Menu */}
          <div className="relative self-start sm:self-auto" ref={exportMenuRef}>
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => setIsExportOpen(!isExportOpen)}
              className="admin-btn-secondary py-2 px-3.5 text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {exportingFormat ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#172330] border-t-transparent rounded-full animate-spin" />
                  <span className="capitalize">Exporting {exportingFormat}…</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Export</span>
                  <svg className="w-3.5 h-3.5 text-[#6B7280] ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </>
              )}
            </button>

            {isExportOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#E8E6E0] rounded-lg shadow-lg py-1 z-30 animate-in fade-in zoom-in-95 duration-100">
                <button
                  type="button"
                  onClick={() => handleExport('csv')}
                  className="w-full text-left px-4 py-2.5 text-xs font-medium text-[#172330] hover:bg-[#F7F7F4] flex items-center justify-between cursor-pointer"
                >
                  <span>Export CSV</span>
                  <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-mono">.csv</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('excel')}
                  className="w-full text-left px-4 py-2.5 text-xs font-medium text-[#172330] hover:bg-[#F7F7F4] flex items-center justify-between cursor-pointer border-t border-[#E8E6E0]/60"
                >
                  <span>Export Excel</span>
                  <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider font-mono">.xlsx</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('pdf')}
                  className="w-full text-left px-4 py-2.5 text-xs font-medium text-[#172330] hover:bg-[#F7F7F4] flex items-center justify-between cursor-pointer border-t border-[#E8E6E0]/60"
                >
                  <span>Export PDF</span>
                  <span className="text-[10px] text-red-600 font-bold uppercase tracking-wider font-mono">.pdf</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <svg className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input
            type="search"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="admin-input w-full pl-10 pr-3"
          />
        </div>

        {error && <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>}

        {/* Table */}
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0] bg-[#F7F7F4]">
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold hidden md:table-cell">Phone</th>
                <th className="px-4 py-3 font-semibold hidden lg:table-cell">Member Since</th>
                <th className="px-4 py-3 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E6E0]/60">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 4 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F7F7F4] rounded animate-pulse" /></td>)}</tr>
                ))
              ) : customers.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-[#6B7280]">No customers found.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#F4F4F0] border border-[#E8E6E0] text-[#172330] flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
                          {(c.full_name ?? c.email ?? '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[#172330] font-medium">{c.full_name ?? '(No name)'}</p>
                          <p className="text-[#6B7280] text-[11px]">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#6B7280] hidden md:table-cell">{c.phone ?? '—'}</td>
                    <td className="px-4 py-3 text-[#6B7280] hidden lg:table-cell">{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelected(c)} className="admin-btn-secondary py-1 px-2.5 text-[11px]">View</button>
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
