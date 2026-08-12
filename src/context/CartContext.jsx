import React, { createContext, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

// ---------------------------------------------------------------------------
// CartContext
//
// Manages cart items, quantities, and subtotal.
//
// FUTURE BACKEND MIGRATION:
//   Replace the useLocalStorage calls below with fetch('/api/cart') calls.
//   The context interface (add, remove, updateQty, clear, items, subtotal,
//   totalItems) remains identical.
// ---------------------------------------------------------------------------

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useLocalStorage('stark_cart', []);

  // ---- Derived values -------------------------------------------------------
  
  // Subtotal = sum(unitPrice × quantity)
  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  );

  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  // Non-authoritative placeholders for prototype:
  // Real shipping, discounts, and taxes will be calculated by backend/checkout.
  const shipping = null;
  const shippingLabel = 'Calculated at checkout';
  const taxLabel = 'Calculated at checkout';
  const discount = 0;

  // Until checkout calculates shipping & taxes, total reflects cart subtotal
  const total = subtotal;

  // ---- Actions --------------------------------------------------------------

  /**
   * Add a product to the cart.
   * Preserves unitPrice captured at add-to-cart time.
   * @param {object} product - must include { id, name, price, image }
   * @param {number} [qty=1] - quantity to add
   */
  const add = (product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [...prev, { ...product, quantity: qty }];
    });
  };

  /**
   * Remove an item from the cart entirely.
   * @param {string} id - product id
   */
  const remove = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  /**
   * Set the quantity of a cart item.
   * Removes the item if qty <= 0.
   * @param {string} id  - product id
   * @param {number} qty - new quantity
   */
  const updateQty = (id, qty) => {
    if (qty <= 0) {
      remove(id);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: qty } : item))
    );
  };

  /** Remove all items. */
  const clear = () => {
    setItems([]);
  };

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
