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
    const qty = Number(raw.quantity) > 0 ? Number(raw.quantity) : 1;
    const sig = getCartItemSignature(raw);

    if (indexBySig.has(sig)) {
      const idx = indexBySig.get(sig);
      result[idx] = {
        ...result[idx],
        quantity: result[idx].quantity + qty,
      };
    } else {
      indexBySig.set(sig, result.length);
      result.push({ ...raw, quantity: qty });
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
  { prevUserId, nextUserId, isInitialHydration }
) {
  const ownerKey = getCartStorageKey(nextUserId);
  if (!storage) return { ownerKey, items: [] };

  const legacyItems = readCartFromStorage(storage, LEGACY_CART_KEY);
  const hasLegacy = storage.getItem(LEGACY_CART_KEY) !== null;

  if (!nextUserId) {
    // Guest session (initial or after logout)
    let guestItems = readCartFromStorage(storage, GUEST_CART_KEY);
    if (hasLegacy) {
      guestItems = mergeCartItems(guestItems, legacyItems);
      writeCartToStorage(storage, GUEST_CART_KEY, guestItems);
      removeCartFromStorage(storage, LEGACY_CART_KEY);
    }
    return { ownerKey, items: guestItems };
  }

  // Authenticated user session
  let userItems = readCartFromStorage(storage, ownerKey);
  const shouldMergeGuest = !prevUserId && !isInitialHydration;
  const guestItems = shouldMergeGuest ? readCartFromStorage(storage, GUEST_CART_KEY) : [];

  let changed = false;

  if (shouldMergeGuest && guestItems.length > 0) {
    userItems = mergeCartItems(userItems, guestItems);
    changed = true;
  }
  if (shouldMergeGuest && storage.getItem(GUEST_CART_KEY) !== null) {
    removeCartFromStorage(storage, GUEST_CART_KEY);
  }

  if (hasLegacy) {
    if (legacyItems.length > 0) {
      userItems = mergeCartItems(userItems, legacyItems);
      changed = true;
    }
    removeCartFromStorage(storage, LEGACY_CART_KEY);
  }

  if (changed) {
    writeCartToStorage(storage, ownerKey, userItems);
  }

  return { ownerKey, items: userItems };
}
