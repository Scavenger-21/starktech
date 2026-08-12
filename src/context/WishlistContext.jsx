import React, { createContext, useContext, useMemo, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { products as allProducts } from '../data/products';

// ---------------------------------------------------------------------------
// WishlistContext
//
// Stores a set of wishlisted product IDs per authenticated user.
// Safe client-side isolation keyed by user.id with legacy key migration.
// ---------------------------------------------------------------------------

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [ids, setIds] = useState(() => {
    if (!userId) return [];
    try {
      const userKey = `stark_wishlist_${userId}`;
      const savedUserWishlist = window.localStorage.getItem(userKey);

      // Legacy migration check: if un-scoped wishlist exists, merge & clean up
      const legacyWishlistRaw = window.localStorage.getItem('stark_wishlist');
      let legacyIds = [];
      if (legacyWishlistRaw) {
        try {
          legacyIds = JSON.parse(legacyWishlistRaw) || [];
          window.localStorage.removeItem('stark_wishlist'); // remove legacy after reading
        } catch {
          // ignore parsing error
        }
      }

      if (savedUserWishlist) {
        const parsed = JSON.parse(savedUserWishlist);
        const combined = Array.from(new Set([...parsed, ...legacyIds]));
        window.localStorage.setItem(userKey, JSON.stringify(combined));
        return combined;
      } else if (legacyIds.length > 0) {
        window.localStorage.setItem(userKey, JSON.stringify(legacyIds));
        return legacyIds;
      }
      return [];
    } catch {
      return [];
    }
  });

  // Re-sync ids when user changes (e.g. login/logout)
  useEffect(() => {
    if (!userId) {
      setIds([]);
      return;
    }
    const userKey = `stark_wishlist_${userId}`;
    try {
      const saved = window.localStorage.getItem(userKey);
      if (saved) {
        setIds(JSON.parse(saved));
      } else {
        setIds([]);
      }
    } catch {
      setIds([]);
    }
  }, [userId]);

  // Persist ids back to user-scoped key whenever ids change
  const updateIds = (newIdsOrFn) => {
    setIds((prev) => {
      const next = typeof newIdsOrFn === 'function' ? newIdsOrFn(prev) : newIdsOrFn;
      if (userId) {
        try {
          window.localStorage.setItem(`stark_wishlist_${userId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // ---- Derived values -------------------------------------------------------

  const items = useMemo(
    () => allProducts.filter((p) => ids.includes(p.id)),
    [ids]
  );

  // ---- Actions --------------------------------------------------------------

  const isWishlisted = (productId) => ids.includes(productId);

  const toggle = (productId) => {
    if (!userId) return;
    updateIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const add = (productId) => {
    if (!userId) return;
    updateIds((prev) =>
      prev.includes(productId) ? prev : [...prev, productId]
    );
  };

  const remove = (productId) => {
    if (!userId) return;
    updateIds((prev) => prev.filter((id) => id !== productId));
  };

  const clear = () => {
    if (!userId) return;
    updateIds([]);
  };

  // ---- Context value -------------------------------------------------------
  const value = {
    ids,          // string[] — raw product IDs
    items,        // Product[] — full product objects (derived)
    isWishlisted,
    toggle,
    add,
    remove,
    clear,
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

/**
 * useWishlist — consume WishlistContext.
 * Must be used inside a <WishlistProvider>.
 */
export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}

