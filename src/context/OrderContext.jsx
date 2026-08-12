import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';

// ---------------------------------------------------------------------------
// OrderContext
//
// Manages completed customer orders scoped by user.id.
// Orders contain frozen snapshots of purchased items and shipping addresses.
// ---------------------------------------------------------------------------

const OrderContext = createContext(null);

export function OrderProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [orders, setOrders] = useState(() => {
    if (!userId) return [];
    try {
      const userKey = `stark_orders_${userId}`;
      const saved = window.localStorage.getItem(userKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Re-sync orders when authenticated user changes
  useEffect(() => {
    if (!userId) {
      setOrders([]);
      return;
    }
    const userKey = `stark_orders_${userId}`;
    try {
      const saved = window.localStorage.getItem(userKey);
      setOrders(saved ? JSON.parse(saved) : []);
    } catch {
      setOrders([]);
    }
  }, [userId]);

  /**
   * Pure order creation boundary.
   * Expects snapshot data passed from payment success step.
   * @param {object} param0
   * @param {Array} param0.items - Snapshot of cart items
   * @param {object} param0.shippingAddress - Snapshot of delivery address
   * @param {number} param0.total - Final order total
   * @param {object} [param0.paymentDetails] - Optional payment metadata
   * @returns {object|null} The created order
   */
  const createOrder = ({ items, shippingAddress, total, paymentDetails = {} }) => {
    if (!userId || !items || items.length === 0) return null;

    const newOrder = {
      id: `ST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      userId,
      userEmail: user.email || '',
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      total,
      // Deep freeze snapshots
      items: JSON.parse(JSON.stringify(items)),
      shippingAddress: JSON.parse(JSON.stringify(shippingAddress)),
      paymentMethod: paymentDetails.method || 'Demo Payment',
      paymentStatus: paymentDetails.status || 'Paid',
    };

    setOrders((prev) => {
      const updated = [newOrder, ...prev];
      if (userId) {
        try {
          window.localStorage.setItem(`stark_orders_${userId}`, JSON.stringify(updated));
        } catch {
          // ignore
        }
      }
      return updated;
    });

    return newOrder;
  };

  const getOrderById = (orderId) => {
    return orders.find((o) => o.id === orderId) || null;
  };

  const recentOrder = useMemo(() => orders[0] || null, [orders]);

  const value = {
    orders,
    recentOrder,
    createOrder,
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
