import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/AdminLayout';

// ─── Metric Box ─────────────────────────────────────────────────────────────
function MetricBox({ label, value, isLoading, subtitle, bg = '#FFFFFF', border = '#E8E6E0' }) {
  return (
    <div
      className="rounded-lg p-4 flex flex-col justify-between"
      style={{ backgroundColor: bg, border: `1px solid ${border}` }}
    >
      <span className="text-[10px] font-semibold tracking-wider text-[#6B7280] uppercase">
        {label}
      </span>
      <div className="mt-2 flex items-baseline justify-between">
        {isLoading ? (
          <div className="h-7 w-14 rounded animate-pulse" style={{ backgroundColor: border }} />
        ) : (
          <span className="text-2xl font-bold text-[#172330] tracking-tight">
            {value ?? '0'}
          </span>
        )}
        {subtitle && (
          <span className="text-[11px] text-[#6B7280] font-medium">{subtitle}</span>
        )}
      </div>
    </div>
  );
}

// ─── Low-stock Table ──────────────────────────────────────────────────────────
function LowStockTable({ products = [], isLoading }) {
  if (isLoading) {
    return (
      <div className="space-y-2 mt-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-8 bg-[#F7F7F4] rounded animate-pulse" />
        ))}
      </div>
    );
  }
  const safeProducts = Array.isArray(products) ? products : [];
  if (!safeProducts.length) {
    return (
      <p className="text-xs text-[#6B7280] py-6 text-center">All inventory levels are healthy.</p>
    );
  }
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-xs text-left">
        <thead>
          <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0]">
            <th className="pb-2.5 font-semibold">Product Name</th>
            <th className="pb-2.5 text-right font-semibold">In Stock</th>
            <th className="pb-2.5 text-right font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E8E6E0]/60">
          {safeProducts.map((p) => (
            <tr key={p.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
              <td className="py-2.5 text-[#172330] font-medium truncate max-w-[180px]">{p.name}</td>
              <td className="py-2.5 text-right font-mono font-medium text-[#172330]">{p.stock}</td>
              <td className="py-2.5 text-right">
                <span className={`admin-badge ${
                  p.stock === 0 ? 'admin-badge-danger' : 'admin-badge-warning'
                }`}>
                  {p.stock === 0 ? 'Out of stock' : 'Low stock'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Recent Orders Table ──────────────────────────────────────────────────────
function RecentOrdersTable({ orders = [], isLoading }) {
  const statusBadges = {
    pending:    'admin-badge-warning',
    processing: 'admin-badge-neutral',
    shipped:    'admin-badge-neutral',
    delivered:  'admin-badge-success',
    cancelled:  'admin-badge-danger',
  };

  if (isLoading) {
    return (
      <div className="space-y-2 mt-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-8 bg-[#F7F7F4] rounded animate-pulse" />
        ))}
      </div>
    );
  }
  const safeOrders = Array.isArray(orders) ? orders : [];
  if (!safeOrders.length) {
    return <p className="text-xs text-[#6B7280] py-6 text-center">No recent orders recorded.</p>;
  }
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-xs text-left">
        <thead>
          <tr className="text-[#6B7280] text-[10px] uppercase tracking-wider border-b border-[#E8E6E0]">
            <th className="pb-2.5 font-semibold">Order ID</th>
            <th className="pb-2.5 font-semibold">Customer</th>
            <th className="pb-2.5 text-right font-semibold">Amount</th>
            <th className="pb-2.5 text-right font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E8E6E0]/60">
          {safeOrders.map((o) => (
            <tr key={o.id} className="hover:bg-[#F7F7F4]/50 transition-colors">
              <td className="py-2.5 text-[#172330] font-mono text-[11px] font-medium">{o.order_number}</td>
              <td className="py-2.5 text-[#6B7280] truncate max-w-[140px]">{o.customer_name}</td>
              <td className="py-2.5 text-right text-[#172330] font-medium">
                ₹{Number(o.total_amount).toLocaleString('en-IN')}
              </td>
              <td className="py-2.5 text-right">
                <span className={`admin-badge capitalize ${statusBadges[o.status] ?? 'admin-badge-neutral'}`}>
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

// ─── Dashboard Page Main Component ──────────────────────────────────────────
export default function AdminDashboardPage() {
  const [metrics, setMetrics]           = useState(null);
  const [lowStock, setLowStock]         = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [error, setError]               = useState('');

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const results = await Promise.allSettled([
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

        const getCount = (res) => (res?.status === 'fulfilled' && res.value?.count != null ? res.value.count : 0);
        const getData = (res) => (res?.status === 'fulfilled' && Array.isArray(res.value?.data) ? res.value.data : []);

        setMetrics({
          totalOrders: getCount(results[0]),
          pendingOrders: getCount(results[1]),
          processingOrders: getCount(results[2]),
          shippedOrders: getCount(results[3]),
          deliveredOrders: getCount(results[4]),
          totalProducts: getCount(results[5]),
          activeProducts: getCount(results[6]),
          pendingCustomizations: getCount(results[7]),
        });
        setLowStock(getData(results[8]));
        setRecentOrders(getData(results[9]));
      } catch (err) {
        setError('Failed to load operations dashboard data. Please try again.');
        console.error('[AdminDashboard]', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Page Title & Subtitle */}
        <div>
          <h1 className="text-xl font-bold text-[#172330] tracking-tight">Dashboard</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">Live overview of your STARX LABS store</p>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-md text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* SECTION 1: ORDERS METRIC STRIP */}
        <section className="space-y-3">
          <h2 className="text-[10px] font-semibold tracking-widest text-[#6B7280] uppercase">
            Orders Overview
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <MetricBox label="Total Orders"  value={metrics?.totalOrders}       isLoading={isLoading} bg="#EEF3F7" border="#DCE5EC" />
            <MetricBox label="Pending"       value={metrics?.pendingOrders}      isLoading={isLoading} bg="#F7F1E6" border="#EDE2CE" />
            <MetricBox label="Processing"    value={metrics?.processingOrders}   isLoading={isLoading} bg="#EAF2F4" border="#D9E6E9" />
            <MetricBox label="Shipped"       value={metrics?.shippedOrders}      isLoading={isLoading} bg="#F1EDF7" border="#E2DAEE" />
            <MetricBox label="Delivered"     value={metrics?.deliveredOrders}    isLoading={isLoading} bg="#EDF4EE" border="#D9E6DB" />
          </div>
        </section>

        {/* SECTION 2: CATALOG & REQUESTS */}
        <section className="space-y-3">
          <h2 className="text-[10px] font-semibold tracking-widest text-[#6B7280] uppercase">
            Catalog &amp; Custom Requests
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <MetricBox label="Total Products"         value={metrics?.totalProducts}          isLoading={isLoading} bg="#EEF3F2" border="#DCE7E4" />
            <MetricBox label="Active Products"        value={metrics?.activeProducts}         isLoading={isLoading} bg="#EDF4EE" border="#D9E6DB" />
            <MetricBox label="Pending Customizations" value={metrics?.pendingCustomizations}  isLoading={isLoading} bg="#F7F1E6" border="#EDE2CE" />
          </div>
        </section>

        {/* SECTION 3: OPERATIONS DATA PANELS */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Recent Orders Panel */}
          <div className="admin-card p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#E8E6E0] pb-3">
              <h3 className="text-xs font-semibold text-[#172330]">Recent Orders</h3>
              <a href="/admin/orders" className="text-xs font-medium text-[#6B7280] hover:text-[#172330] transition-colors">
                View all →
              </a>
            </div>
            <RecentOrdersTable orders={recentOrders} isLoading={isLoading} />
          </div>

          {/* Low Stock Alerts Panel */}
          <div className="admin-card p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#E8E6E0] pb-3">
              <h3 className="text-xs font-semibold text-[#172330]">Low Stock Alerts</h3>
              <a href="/admin/products" className="text-xs font-medium text-[#6B7280] hover:text-[#172330] transition-colors">
                Manage →
              </a>
            </div>
            <LowStockTable products={lowStock} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
