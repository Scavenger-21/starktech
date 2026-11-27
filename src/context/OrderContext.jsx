import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { UUID_REGEX } from '../lib/catalog';
import { useAuth } from './AuthContext';

// ---------------------------------------------------------------------------
// OrderContext — Real Supabase Orders Integration
//
// Replaces prototype localStorage orders with real Supabase queries.
// Orders are read-only for clients — order creation happens exclusively
// via backend Edge Functions (create-order) per RLS security policy.
// ---------------------------------------------------------------------------

const OrderContext = createContext(null);

/**
 * Normalize Supabase order row + order_items into the UI order shape.
 * @param {object} rawOrder
 * @param {object[]} rawItems
 * @returns {object}
 */
export function normalizeOrder(rawOrder, rawItems = []) {
  if (!rawOrder) return null;

  const items = (rawItems || rawOrder.order_items || []).map((item) => ({
    id: item.id,
    productId: item.product_id,
    name: item.product_name,
    quantity: item.quantity,
    price: Number(item.unit_price || 0),
    subtotal: Number(item.subtotal || 0),
    selectedVariants: item.selected_variants || {},
    customizationSummary: item.customization_summary || '',
    // Fallback placeholder image if product image isn't joined
    image: item.image || item.product?.image || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=600&auto=format&fit=crop',
  }));

  return {
    id: rawOrder.id,
    orderNumber: rawOrder.order_number,
    status: rawOrder.status || 'pending',
    paymentStatus: rawOrder.payment_status || 'unpaid',
    currency: rawOrder.currency || 'INR',
    subtotal: Number(rawOrder.subtotal || 0),
    shippingAmount: Number(rawOrder.shipping_amount || 0),
    taxAmount: Number(rawOrder.tax_amount || 0),
    discountAmount: Number(rawOrder.discount_amount || 0),
    total: Number(rawOrder.total_amount || 0),
    shippingAddress: rawOrder.shipping_address_snapshot || {},
    customerName: rawOrder.customer_name,
    customerEmail: rawOrder.customer_email,
    customerPhone: rawOrder.customer_phone,
    notes: rawOrder.notes || '',
    createdAt: rawOrder.created_at,
    updatedAt: rawOrder.updated_at,
    items,
  };
}

export function OrderProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch orders for current authenticated user
  const fetchOrders = useCallback(async () => {
    if (!userId) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Query orders table with nested order_items join
      const { data, error: fetchErr } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (fetchErr) {
        console.error('[OrderContext] Error fetching orders:', fetchErr);
        setError(fetchErr);
        setOrders([]);
      } else {
        const normalized = (data || []).map((o) => normalizeOrder(o, o.order_items));
        setOrders(normalized);
      }
    } catch (err) {
      console.error('[OrderContext] Unexpected error:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  /**
   * Get a single order by ID or order_number (either from state or direct query)
   * @param {string} orderIdOrNumber
   * @returns {Promise<object|null>}
   */
  const getOrderById = useCallback(
    async (orderIdOrNumber) => {
      if (!orderIdOrNumber) return null;

      // 1. Check local state first (authenticated user's orders)
      const local = orders.find((o) => o.id === orderIdOrNumber || o.orderNumber === orderIdOrNumber);
      if (local) return local;

      // 2. If unauthenticated guest: allow scoped UUID-only guest lookup
      const isUuid = UUID_REGEX.test(orderIdOrNumber);
      if (!userId) {
        if (!isUuid) return null;

        try {
          const { data, error: rpcErr } = await supabase.rpc('get_guest_order_confirmation', {
            p_order_id: orderIdOrNumber,
          });
          if (rpcErr || !data) return null;
          return data;
        } catch {
          return null;
        }
      }

      // 3. Authenticated user direct query (enforced by RLS auth.uid() = user_id)
      try {
        let query = supabase
          .from('orders')
          .select(`
            *,
            order_items (*)
          `);

        if (isUuid) {
          query = query.or(`id.eq.${orderIdOrNumber},order_number.eq.${orderIdOrNumber}`);
        } else {
          query = query.eq('order_number', orderIdOrNumber);
        }

        const { data, error: err } = await query.maybeSingle();

        if (err || !data) {
          return null;
        }

        return normalizeOrder(data, data.order_items);
      } catch {
        return null;
      }
    },
    [orders, userId]
  );

  const recentOrder = useMemo(() => orders[0] || null, [orders]);

  const value = {
    orders,
    recentOrder,
    loading,
    error,
    fetchOrders,
    getOrderById,
  };

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return ctx;
}
