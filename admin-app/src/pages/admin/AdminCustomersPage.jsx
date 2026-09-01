import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

const PAGE_SIZE = 20;

function CustomerDetailDrawer({ customer, onClose }) {
  const [orders, setOrders]     = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [{ data: orderData }, { data: addrData }] = await Promise.all([
        supabase.from('orders').select('id, order_number, total_amount, status, created_at').eq('user_id', customer.id).order('created_at', { ascending: false }),
        supabase.from('addresses').select('*').eq('user_id', customer.id),
      ]);
      setOrders(orderData ?? []);
      setAddresses(addrData ?? []);
      setLoading(false);
    }
    load();
  }, [customer.id]);

  const STATUS_COLORS = {
    pending: 'text-amber-600', processing: 'text-blue-600',
    shipped: 'text-purple-600', delivered: 'text-emerald-600', cancelled: 'text-red-500',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative bg-white border-l border-[#E6E4DF] w-full max-w-xl overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E4DF]">
          <div>
            <h2 className="text-base font-semibold text-[#1F2933]">{customer.full_name ?? '(No name)'}</h2>
            <p className="text-xs text-[#667085]">{customer.email}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md text-[#667085] hover:text-[#1F2933] hover:bg-[#F3F1EC]">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Profile */}
          <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Profile</h3>
            <div className="flex justify-between text-sm"><span className="text-[#667085]">Name</span><span className="text-[#1F2933]">{customer.full_name ?? '—'}</span></div>
            <div className="flex justify-between text-sm"><span className="text-[#667085]">Email</span><span className="text-[#1F2933]">{customer.email ?? '—'}</span></div>
            <div className="flex justify-between text-sm"><span className="text-[#667085]">Phone</span><span className="text-[#1F2933]">{customer.phone ?? '—'}</span></div>
            <div className="flex justify-between text-sm"><span className="text-[#667085]">Member Since</span><span className="text-[#1F2933]">{new Date(customer.created_at).toLocaleDateString('en-IN')}</span></div>
          </div>

          {/* Addresses */}
          <div>
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Addresses ({addresses.length})</h3>
            {loading ? <div className="h-16 bg-[#F3F1EC] rounded animate-pulse" /> : addresses.length === 0 ? (
              <p className="text-sm text-[#667085]">No saved addresses.</p>
            ) : (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <div key={a.id} className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg p-3 text-sm">
                    <p className="text-[#1F2933] font-medium">{a.full_name} {a.is_default && <span className="ml-2 text-xs text-[#5E6F52]">Default</span>}</p>
                    <p className="text-[#667085]">{a.address_line_1}, {a.city}, {a.state} – {a.postal_code}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order history */}
          <div>
            <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wider mb-3">Order History ({orders.length})</h3>
            {loading ? <div className="space-y-2">{[1,2].map((i) => <div key={i} className="h-10 bg-[#F3F1EC] rounded animate-pulse" />)}</div> : orders.length === 0 ? (
              <p className="text-sm text-[#667085]">No orders yet.</p>
            ) : (
              <div className="space-y-2">
                {orders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg px-4 py-3">
                    <div>
                      <p className="text-xs text-[#5E6F52] font-mono">{o.order_number}</p>
                      <p className="text-xs text-[#667085]">{new Date(o.created_at).toLocaleDateString('en-IN')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-[#1F2933] font-medium">₹{Number(o.total_amount).toLocaleString('en-IN')}</p>
                      <p className={`text-xs capitalize ${STATUS_COLORS[o.status] ?? 'text-[#667085]'}`}>{o.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState('');
  const [search, setSearch]       = useState('');
  const [page, setPage]           = useState(0);
  const [total, setTotal]         = useState(0);
  const [selected, setSelected]   = useState(null);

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
    } catch (err) {
      setError('Failed to load customers.');
    } finally {
      setIsLoading(false);
    }
  }, [search, page]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {selected && <CustomerDetailDrawer customer={selected} onClose={() => setSelected(null)} />}

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#1F2933]">Customers</h1>
          <p className="text-sm text-[#667085] mt-1">{total} registered customers</p>
        </div>

        <div className="relative mb-6">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A8B0]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          <input type="search" placeholder="Search by name or email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="w-full max-w-md pl-10 pr-4 py-2.5 bg-white border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] transition-colors" />
        </div>

        {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

        <div className="bg-white border border-[#E6E4DF] rounded-xl overflow-hidden" style={{ boxShadow: '0 4px 16px -4px rgba(31,41,51,0.04)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#667085] text-xs uppercase tracking-wider border-b border-[#E6E4DF] bg-[#F8F7F4]">
                <th className="text-left px-4 py-3 font-medium">Customer</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Phone</th>
                <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Member Since</th>
                <th className="text-right px-4 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DF]">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 4 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[#F3F1EC] rounded animate-pulse" /></td>)}</tr>
                ))
              ) : customers.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-[#667085]">No customers found.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8F7F4] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {(c.full_name ?? c.email ?? '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[#1F2933] font-medium">{c.full_name ?? '(No name)'}</p>
                          <p className="text-[#667085] text-xs">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#667085] hidden md:table-cell">{c.phone ?? '—'}</td>
                    <td className="px-4 py-3 text-[#667085] text-xs hidden lg:table-cell">{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelected(c)} className="px-3 py-1.5 bg-[#F3F1EC] text-[#667085] hover:text-[#1F2933] text-xs font-medium rounded-lg border border-[#E6E4DF] transition-colors">View</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
