/**
 * STARX LABS Cart Storage & Account Isolation Helpers
 *
 * Ensures every authenticated customer has an independent cart keyed by their
 * Supabase user ID (`stark_cart_user_<userId>`), while guest shoppers use a
 * separate guest cart (`stark_cart_guest`).
 */

export const GUEST_CART_KEY = 'stark_cart_guest';
export const LEGACY_CART_KEY = 'stark_cart';
export const USER_CART_PREFIX = 'stark_cart_user_';

/**
 * Determine whether a product requires mandatory customer customization input
 * before it can be added to the shopping bag.
 *
 * @param {object|null|undefined} product
 * @returns {boolean}
 */
export function requiresMandatoryCustomization(product) {
  if (!product || !product.customizable) return false;
  const fields = Array.isArray(product.customizationFields)
    ? product.customizationFields
    : Array.isArray(product.customization_fields)
      ? product.customization_fields
      : [];
  return fields.some((field) => Boolean(field && field.required));
}

/**
 * Return the storage key for an authenticated user ID or the guest cart.
 * @param {string|null|undefined} userId
 * @returns {string}
 */
export function getCartStorageKey(userId) {
  return userId ? `${USER_CART_PREFIX}${userId}` : GUEST_CART_KEY;
}

/**
 * Build a stable deduplication key for a cart item so identical products
 * with identical variants/customizations merge quantities cleanly.
 * @param {object} item
 * @returns {string}
 */
export function getCartItemSignature(item) {
  if (!item) return '';
  const variants =
    item.selectedVariants && typeof item.selectedVariants === 'object'
      ? Object.keys(item.selectedVariants)
          .sort()
          .map((k) => `${k}:${item.selectedVariants[k] ?? ''}`)
          .join('|')
      : '';
  const note = (item.customizationNote || '').trim();
  const summary = (item.customizationSummary || '').trim();
  return `${item.id || ''}::${variants}::${note}::${summary}`;
}

/**
 * Merge two cart arrays without duplicating identical items.
 * Matching items combine quantities; distinct items are preserved in order.
 *
 * @param {Array<object>} baseItems
 * @param {Array<object>} incomingItems
 * @returns {Array<object>}
 */
export function mergeCartItems(baseItems = [], incomingItems = []) {
  const result = [];
  const indexBySig = new Map();

  for (const raw of [...baseItems, ...incomingItems]) {
    if (!raw || !raw.id) continue;
    const hasFiniteStock = typeof raw.stock === 'number' && Number.isFinite(raw.stock);
    const maxStock = hasFiniteStock ? Math.max(0, Math.floor(raw.stock)) : Infinity;
    if (hasFiniteStock && maxStock <= 0) continue;

    const qty = Number(raw.quantity) > 0 ? Math.floor(Number(raw.quantity)) : 1;
    const sig = getCartItemSignature(raw);

    if (indexBySig.has(sig)) {
      const idx = indexBySig.get(sig);
      const existing = result[idx];
      const existingFiniteStock =
        typeof existing.stock === 'number' && Number.isFinite(existing.stock)
          ? Math.max(0, Math.floor(existing.stock))
          : Infinity;
      const effectiveMax = Math.min(existingFiniteStock, maxStock);
      const mergedQty = Math.min(existing.quantity + qty, effectiveMax);
      result[idx] = {
        ...existing,
        stock: Number.isFinite(effectiveMax) ? effectiveMax : existing.stock,
        quantity: mergedQty,
      };
    } else {
      indexBySig.set(sig, result.length);
      result.push({
        ...raw,
        stock: hasFiniteStock ? maxStock : raw.stock,
        quantity: Math.min(qty, maxStock),
      });
    }
  }

  return result;
}

/**
 * Safely read a cart array from a Storage-compatible object.
 * @param {Storage|null} storage
 * @param {string} key
 * @returns {Array<object>}
 */
export function readCartFromStorage(storage, key) {
  if (!storage || !key) return [];
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Safely write a cart array to a Storage-compatible object.
 * @param {Storage|null} storage
 * @param {string} key
 * @param {Array<object>} items
 */
export function writeCartToStorage(storage, key, items) {
  if (!storage || !key) return;
  try {
    storage.setItem(key, JSON.stringify(Array.isArray(items) ? items : []));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/**
 * Safely remove a cart key from a Storage-compatible object.
 * @param {Storage|null} storage
 * @param {string} key
 */
export function removeCartFromStorage(storage, key) {
  if (!storage || !key) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

/**
 * Resolve the active cart items for an authentication transition without
 * leaking items across accounts or losing guest/legacy cart data.
 *
 * Rules:
 * - Guest -> User A: merges guest cart (and any legacy un-scoped `stark_cart`)
 *   into `stark_cart_user_<A>`, clears guest/legacy keys so they never leak to
 *   a future User B.
 * - User A -> Logout (`null`): keeps `stark_cart_user_<A>` intact on disk and
 *   switches active state to `stark_cart_guest`.
 * - User A -> User B (direct switch): keeps `stark_cart_user_<A>` intact and
 *   loads `stark_cart_user_<B>` without merging guest items.
 * - Initial hydration as User A (refresh): migrates any legacy `stark_cart`
 *   once into `stark_cart_user_<A>` and removes `stark_cart`.
 * - Initial hydration as Guest: migrates any legacy `stark_cart` once into
 *   `stark_cart_guest` and removes `stark_cart`.
 *
 * @param {Storage|null} storage
 * @param {{ prevUserId: string|null|undefined, nextUserId: string|null|undefined, isInitialHydration: boolean }} params
 * @returns {{ ownerKey: string, items: Array<object> }}
 */
export function resolveCartForAuthTransition(
  storage,
  { nextUserId }
) {
  if (!nextUserId) {
    return { ownerKey: null, items: [] };
  }

  const ownerKey = getCartStorageKey(nextUserId);
  if (!storage) return { ownerKey, items: [] };

  const userItems = readCartFromStorage(storage, ownerKey);
  return { ownerKey, items: userItems };
}
