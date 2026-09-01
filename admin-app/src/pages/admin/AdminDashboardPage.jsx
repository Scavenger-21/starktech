import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ label, value, color = 'green', isLoading, icon }) {
  const colors = {
    green:  'from-[#5E6F52]/8 to-[#5E6F52]/4 border-[#5E6F52]/20 text-[#5E6F52]',
    amber:  'from-amber-500/8 to-amber-600/4 border-amber-400/20 text-amber-600',
    blue:   'from-blue-500/8 to-blue-600/4 border-blue-400/20 text-blue-600',
    purple: 'from-purple-500/8 to-purple-600/4 border-purple-400/20 text-purple-600',
    indigo: 'from-[#5E6F52]/8 to-[#5E6F52]/4 border-[#5E6F52]/20 text-[#5E6F52]',
    red:    'from-red-500/8 to-red-600/4 border-red-400/20 text-red-500',
    sky:    'from-sky-500/8 to-sky-600/4 border-sky-400/20 text-sky-600',
    rose:   'from-rose-500/8 to-rose-600/4 border-rose-400/20 text-rose-500',
    teal:   'from-teal-500/8 to-teal-600/4 border-teal-400/20 text-teal-600',
  };

  return (
    <div className={`relative bg-gradient-to-br ${colors[color]} border rounded-xl p-5 overflow-hidden bg-white`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-[#667085] uppercase tracking-widest mb-2">{label}</p>
          {isLoading ? (
            <div className="h-8 w-16 bg-[#F3F1EC] rounded animate-pulse" />
          ) : (
            <p className="text-3xl font-bold text-[#1F2933]">{value ?? '—'}</p>
          )}
        </div>
        <div className={`p-2.5 rounded-lg bg-white/60 ${colors[color].split(' ').at(-1)}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

// ─── Low-stock table ──────────────────────────────────────────────────────────
function LowStockTable({ products, isLoading }) {
  if (isLoading) {
    return (
      <div className="space-y-2 mt-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-10 bg-[#F3F1EC] rounded animate-pulse" />
        ))}
      </div>
    );
  }
  if (!products.length) {
    return (
      <p className="text-sm text-[#667085] mt-4">All products are well stocked.</p>
    );
  }
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[#667085] text-xs uppercase tracking-wider border-b border-[#E6E4DF]">
            <th className="text-left pb-3 font-medium">Product</th>
            <th className="text-right pb-3 font-medium">Stock</th>
            <th className="text-right pb-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E6E4DF]">
          {products.map((p) => (
            <tr key={p.id} className="py-2">
              <td className="py-2.5 text-[#1F2933] font-medium truncate max-w-[180px]">{p.name}</td>
              <td className="py-2.5 text-right text-amber-600 font-mono">{p.stock}</td>
              <td className="py-2.5 text-right">
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                  p.stock === 0 ? 'bg-red-50 text-red-500 border border-red-200' : 'bg-amber-50 text-amber-600 border border-amber-200'
                }`}>
                  {p.stock === 0 ? 'Out of stock' : 'Low'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Recent Orders table ──────────────────────────────────────────────────────
function RecentOrdersTable({ orders, isLoading }) {
  const statusColors = {
    pending:    'bg-amber-50 text-amber-600 border border-amber-200',
    processing: 'bg-blue-50 text-blue-600 border border-blue-200',
    shipped:    'bg-purple-50 text-purple-600 border border-purple-200',
    delivered:  'bg-emerald-50 text-emerald-600 border border-emerald-200',
    cancelled:  'bg-red-50 text-red-500 border border-red-200',
  };

  if (isLoading) {
    return (
      <div className="space-y-2 mt-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-10 bg-[#F3F1EC] rounded animate-pulse" />
        ))}
      </div>
    );
  }
  if (!orders.length) {
    return <p className="text-sm text-[#667085] mt-4">No orders yet.</p>;
  }
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[#667085] text-xs uppercase tracking-wider border-b border-[#E6E4DF]">
            <th className="text-left pb-3 font-medium">Order #</th>
            <th className="text-left pb-3 font-medium">Customer</th>
            <th className="text-right pb-3 font-medium">Total</th>
            <th className="text-right pb-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E6E4DF]">
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="py-2.5 text-[#5E6F52] font-mono text-xs">{o.order_number}</td>
              <td className="py-2.5 text-[#1F2933] truncate max-w-[140px]">{o.customer_name}</td>
              <td className="py-2.5 text-right text-[#1F2933] font-medium">
                ₹{Number(o.total_amount).toLocaleString('en-IN')}
              </td>
              <td className="py-2.5 text-right">
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[o.status] ?? 'bg-[#F3F1EC] text-[#667085]'}`}>
                  {o.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────
export default function AdminDashboardPage() {
  const [metrics, setMetrics]       = useState(null);
  const [lowStock, setLowStock]     = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [error, setError]           = useState('');

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const [
          { count: totalOrders },
          { count: pendingOrders },
          { count: processingOrders },
          { count: shippedOrders },
          { count: deliveredOrders },
          { count: totalProducts },
          { count: activeProducts },
          { count: pendingCustomizations },
          { data: lowStockData },
          { data: recentOrdersData },
        ] = await Promise.all([
          supabase.from('orders').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
          supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'processing'),
          supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'shipped'),
          supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'delivered'),
          supabase.from('products').select('*', { count: 'exact', head: true }),
          supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_active', true),
          supabase.from('customization_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
          supabase.from('products').select('id, name, stock, is_active').lte('stock', 5).order('stock', { ascending: true }).limit(6),
          supabase.from('orders').select('id, order_number, customer_name, total_amount, status').order('created_at', { ascending: false }).limit(5),
        ]);

        setMetrics({
          totalOrders,
          pendingOrders,
          processingOrders,
          shippedOrders,
          deliveredOrders,
          totalProducts,
          activeProducts,
          pendingCustomizations,
        });
        setLowStock(lowStockData ?? []);
        setRecentOrders(recentOrdersData ?? []);
      } catch (err) {
        setError('Failed to load dashboard data. Please refresh.');
        console.error('[AdminDashboard]', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#1F2933]">Dashboard</h1>
          <p className="text-sm text-[#667085] mt-1">Live overview of your Stark Tech store</p>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* ── Order stats ─────────────────────────────────────────────── */}
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-[#667085] uppercase tracking-widest mb-4">Orders</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatCard label="Total Orders"    value={metrics?.totalOrders}       color="indigo" isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>} />
            <StatCard label="Pending"         value={metrics?.pendingOrders}     color="amber"  isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>} />
            <StatCard label="Processing"      value={metrics?.processingOrders}  color="sky"    isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>} />
            <StatCard label="Shipped"         value={metrics?.shippedOrders}     color="purple" isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/></svg>} />
            <StatCard label="Delivered"       value={metrics?.deliveredOrders}   color="green"  isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>} />
          </div>
        </section>

        {/* ── Catalog stats ────────────────────────────────────────────── */}
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-[#667085] uppercase tracking-widest mb-4">Catalog &amp; Requests</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <StatCard label="Total Products"        value={metrics?.totalProducts}          color="teal"   isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>} />
            <StatCard label="Active Products"       value={metrics?.activeProducts}         color="green"  isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M5 13l4 4L19 7"/></svg>} />
            <StatCard label="Pending Customizations" value={metrics?.pendingCustomizations} color="rose"   isLoading={isLoading} icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/></svg>} />
          </div>
        </section>

        {/* ── Bottom panels ────────────────────────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <div className="bg-white border border-[#E6E4DF] rounded-xl p-6" style={{ boxShadow: '0 4px 16px -4px rgba(31,41,51,0.04)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1F2933]">Recent Orders</h2>
              <a href="/admin/orders" className="text-xs text-[#5E6F52] hover:text-[#4B5A41] transition-colors">View all →</a>
            </div>
            <RecentOrdersTable orders={recentOrders} isLoading={isLoading} />
          </div>

          {/* Low Stock Alert */}
          <div className="bg-white border border-[#E6E4DF] rounded-xl p-6" style={{ boxShadow: '0 4px 16px -4px rgba(31,41,51,0.04)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1F2933]">Low Stock Alerts</h2>
              <a href="/admin/products" className="text-xs text-[#5E6F52] hover:text-[#4B5A41] transition-colors">Manage →</a>
            </div>
            <LowStockTable products={lowStock} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
