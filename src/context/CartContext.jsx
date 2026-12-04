import React, { createContext, useContext, useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getCartStorageKey,
  getCartItemSignature,
  mergeCartItems,
  readCartFromStorage,
  writeCartToStorage,
  resolveCartForAuthTransition,
} from '../lib/cartStorage';

// ---------------------------------------------------------------------------
// CartContext
//
// Manages cart items, quantities, and subtotal with strict per-user isolation.
// - Authenticated users persist to `stark_cart_user_<userId>`.
// - Guests persist to `stark_cart_guest`.
// - Logging out preserves the user's cart on disk and resets active state.
// - Logging in from guest merges the guest cart once without duplicates.
// ---------------------------------------------------------------------------

const CartContext = createContext(null);

function getBrowserStorage() {
  return typeof window !== 'undefined' ? window.localStorage : null;
}

export function CartProvider({ children }) {
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id || null;
  const activeKey = userId ? getCartStorageKey(userId) : null;

  const prevUserIdRef = useRef(undefined);

  const [cartState, setCartState] = useState(() => {
    if (authLoading) {
      return { ownerKey: null, items: [] };
    }
    const storage = getBrowserStorage();
    return resolveCartForAuthTransition(storage, {
      prevUserId: null,
      nextUserId: userId,
      isInitialHydration: true,
    });
  });

  // Rehydrate & isolate cart whenever authentication state transitions
  useEffect(() => {
    if (authLoading) {
      return;
    }

    const storage = getBrowserStorage();
    const isInitialHydration = prevUserIdRef.current === undefined;
    const prevUserId = isInitialHydration ? null : prevUserIdRef.current;

    const resolved = resolveCartForAuthTransition(storage, {
      prevUserId,
      nextUserId: userId,
      isInitialHydration,
    });

    prevUserIdRef.current = userId;
    setCartState(resolved);
  }, [userId, authLoading]);

  // Keep current active cart key synchronized across browser tabs
  useEffect(() => {
    if (authLoading || typeof window === 'undefined') return;

    const handleStorageChange = (e) => {
      if (e.key === activeKey) {
        const storage = getBrowserStorage();
        setCartState({
          ownerKey: activeKey,
          items: readCartFromStorage(storage, activeKey),
        });
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [activeKey, authLoading]);

  // Never expose stale items from a previous ownerKey while transitioning
  const items = useMemo(
    () => (cartState.ownerKey === activeKey ? cartState.items : []),
    [cartState, activeKey]
  );

  const updateCartItems = useCallback(
    (updater) => {
      if (!userId || !activeKey) {
        setCartState({ ownerKey: null, items: [] });
        return;
      }
      const storage = getBrowserStorage();
      setCartState((prev) => {
        const baseItems =
          prev.ownerKey === activeKey
            ? prev.items
            : readCartFromStorage(storage, activeKey);
        const nextItems =
          typeof updater === 'function' ? updater(baseItems) : updater;
        writeCartToStorage(storage, activeKey, nextItems);
        return { ownerKey: activeKey, items: nextItems };
      });
    },
    [activeKey, userId]
  );

  // ---- Derived values -------------------------------------------------------

  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  );

  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const shipping = null;
  const shippingLabel = 'Calculated at checkout';
  const taxLabel = 'Calculated at checkout';
  const discount = 0;
  const total = subtotal;

  // ---- Actions --------------------------------------------------------------

  const add = useCallback(
    (product, qty = 1) => {
      if (!userId) return;
      updateCartItems((prev) => mergeCartItems(prev, [{ ...product, quantity: qty }]));
    },
    [updateCartItems, userId]
  );

  const remove = useCallback(
    (idOrSignature) => {
      updateCartItems((prev) =>
        prev.filter(
          (item) => getCartItemSignature(item) !== idOrSignature && item.id !== idOrSignature
        )
      );
    },
    [updateCartItems]
  );

  const updateQty = useCallback(
    (idOrSignature, qty) => {
      if (qty <= 0) {
        remove(idOrSignature);
        return;
      }
      updateCartItems((prev) =>
        prev.map((item) => {
          const matches =
            getCartItemSignature(item) === idOrSignature || item.id === idOrSignature;
          if (!matches) return item;
          const maxStock =
            typeof item.stock === 'number' && item.stock > 0 ? item.stock : Infinity;
          const nextQty = Math.min(Math.max(1, qty), maxStock);
          return { ...item, quantity: nextQty };
        })
      );
    },
    [remove, updateCartItems]
  );

  const clear = useCallback(() => {
    updateCartItems([]);
  }, [updateCartItems]);

  // ---- Context value -------------------------------------------------------
  const value = {
    items,
    subtotal,
    totalItems,
    discount,
    shipping,
    shippingLabel,
    taxLabel,
    total,
    add,
    remove,
    updateQty,
    clear,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/**
 * useCart — consume CartContext.
 * Must be used inside a <CartProvider>.
 */
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
