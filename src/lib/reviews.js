import { supabase } from './supabase';

/**
 * Fetch all reviews for a product, ordered by most recent first.
 * Includes author display name (snapshotted at insert time).
 *
 * @param {string} productId
 * @returns {Promise<Array>} List of review objects
 */
export async function getProductReviews(productId) {
  if (!productId) return [];
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, created_at, updated_at')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('[Reviews] Failed to fetch product reviews:', err.message || err);
    return [];
  }
}

/**
 * Fetch the current authenticated user's review for a product.
 * Returns null if not authenticated or no review exists.
 *
 * @param {string} productId
 * @returns {Promise<Object|null>}
 */
export async function getMyReview(productId) {
  if (!productId) return null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, created_at, updated_at')
      .eq('product_id', productId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) throw error;
    return data || null;
  } catch (err) {
    console.error('[Reviews] Failed to fetch user review:', err.message || err);
    return null;
  }
}

/**
 * Fetch all reviews written by the currently logged-in user across all products.
 *
 * @returns {Promise<Array>} List of user's review objects
 */
export async function getMyReviews() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, created_at, updated_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('[Reviews] Failed to fetch user reviews:', err.message || err);
    return [];
  }
}

/**
 * Check whether the current authenticated user has a delivered + paid order
 * containing this product, making them eligible to review.
 * Calls the SECURITY DEFINER `has_purchased_product` RPC function.
 *
 * @param {string} productId
 * @returns {Promise<boolean>}
 */
export async function checkPurchaseEligibility(productId) {
  if (!productId) return false;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase
      .rpc('has_purchased_product', { p_product_id: productId });

    if (error) throw error;
    return Boolean(data);
  } catch (err) {
    console.error('[Reviews] Eligibility check failed:', err.message || err);
    return false;
  }
}

/**
 * Submit a new review for a product.
 * RLS + trigger on the server validate eligibility and set is_verified_purchase.
 *
 * @param {{ productId: string, rating: number, body: string }} params
 * @returns {Promise<{ data: Object|null, error: string|null }>}
 */
export async function submitReview({ productId, rating, body }) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { data: null, error: 'You must be signed in to leave a review.' };

    const { data, error } = await supabase
      .from('product_reviews')
      .insert({
        product_id: productId,
        user_id: user.id,
        rating: Number(rating),
        body: (body || '').trim(),
        // is_verified_purchase is always set by the DB trigger; this field is ignored by it
      })
      .select('id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, created_at, updated_at')
      .single();

    if (error) {
      // RLS violation = user hasn't purchased the product
      if (error.code === '42501' || error.message?.includes('policy')) {
        return { data: null, error: 'You can only review products you have purchased and received.' };
      }
      // Unique violation = already reviewed
      if (error.code === '23505') {
        return { data: null, error: 'You have already reviewed this product.' };
      }
      return { data: null, error: error.message };
    }

    return { data, error: null };
  } catch (err) {
    console.error('[Reviews] submitReview error:', err);
    return { data: null, error: err.message || 'Failed to submit review.' };
  }
}

/**
 * Update the current user's existing review (rating and body only).
 *
 * @param {string} reviewId
 * @param {{ rating: number, body: string }} updates
 * @returns {Promise<{ data: Object|null, error: string|null }>}
 */
export async function updateReview(reviewId, { rating, body }) {
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .update({
        rating: Number(rating),
        body: (body || '').trim(),
      })
      .eq('id', reviewId)
      .select('id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, created_at, updated_at')
      .single();

    if (error) {
      if (error.code === '42501' || error.message?.includes('policy')) {
        return { data: null, error: 'You can only edit your own reviews.' };
      }
      return { data: null, error: error.message };
    }

    return { data, error: null };
  } catch (err) {
    console.error('[Reviews] updateReview error:', err);
    return { data: null, error: err.message || 'Failed to update review.' };
  }
}

/**
 * Delete the current user's review.
 *
 * @param {string} reviewId
 * @returns {Promise<{ error: string|null }>}
 */
export async function deleteReview(reviewId) {
  try {
    const { error } = await supabase
      .from('product_reviews')
      .delete()
      .eq('id', reviewId);

    if (error) {
      if (error.code === '42501' || error.message?.includes('policy')) {
        return { error: 'You can only delete your own reviews.' };
      }
      return { error: error.message };
    }

    return { error: null };
  } catch (err) {
    console.error('[Reviews] deleteReview error:', err);
    return { error: err.message || 'Failed to delete review.' };
  }
}

/**
 * Compute aggregate stats from a list of review objects.
 *
 * @param {Array} reviews
 * @returns {{ average: number, count: number, distribution: Object }}
 */
export function computeReviewStats(reviews) {
  if (!reviews || reviews.length === 0) {
    return { average: 0, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  }
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let total = 0;
  reviews.forEach((r) => {
    const s = Math.min(5, Math.max(1, r.rating));
    distribution[s] = (distribution[s] || 0) + 1;
    total += s;
  });
  return {
    average: Math.round((total / reviews.length) * 10) / 10,
    count: reviews.length,
    distribution,
  };
}

/**
 * Fetch customer reviews marked as featured, ordered by featured_order.
 * Authoritative selection; returns empty array if no reviews are featured by admin.
 *
 * @returns {Promise<Array>} List of featured review objects
 */
export async function getFeaturedReviews() {
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, product_id, user_id, rating, body, is_verified_purchase, author_display_name, is_featured, featured_order, created_at, updated_at')
      .eq('is_featured', true)
      .order('featured_order', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('[Reviews] Failed to fetch featured reviews:', err.message || err);
    return [];
  }
}

