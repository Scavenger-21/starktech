import React, { createContext, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { products as allProducts } from '../data/products';

// ---------------------------------------------------------------------------
// WishlistContext
//
// Stores a set of wishlisted product IDs and persists them through
// useLocalStorage.
//
// FUTURE BACKEND MIGRATION:
//   Replace the useLocalStorage call with GET /api/wishlist and
//   POST/DELETE /api/wishlist/:productId.
//   The interface (ids, toggle, isWishlisted, items) stays the same.
// ---------------------------------------------------------------------------

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  // Stored as an array of product ID strings for JSON compatibility
  const [ids, setIds] = useLocalStorage('stark_wishlist', []);

  // ---- Derived values -------------------------------------------------------

  /**
   * Full product objects for wishlisted IDs.
   * Derived from the existing product catalog so there is a single data source.
   */
  const items = useMemo(
    () => allProducts.filter((p) => ids.includes(p.id)),
    [ids]
  );

  // ---- Actions --------------------------------------------------------------

  /**
   * Returns true if the product is currently in the wishlist.
   * @param {string} productId
   * @returns {boolean}
   */
  const isWishlisted = (productId) => ids.includes(productId);

  /**
   * Add or remove a product from the wishlist.
   * @param {string} productId
   */
  const toggle = (productId) => {
    setIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  /**
   * Explicitly add a product to the wishlist (no-op if already present).
   * @param {string} productId
   */
  const add = (productId) => {
    setIds((prev) =>
      prev.includes(productId) ? prev : [...prev, productId]
    );
  };

  /**
   * Explicitly remove a product from the wishlist (no-op if not present).
   * @param {string} productId
   */
  const remove = (productId) => {
    setIds((prev) => prev.filter((id) => id !== productId));
  };

  /** Clear the entire wishlist. */
  const clear = () => setIds([]);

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
