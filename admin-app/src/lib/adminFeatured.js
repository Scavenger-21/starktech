import { supabase } from './supabase';

/**
 * Fetch all products for admin management, sorted by featured status and order.
 *
 * @returns {Promise<Array>} List of product rows
 */
export async function getAdminProducts() {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('id, name, slug, image, category_id, price, price_display, tag, is_active, featured, featured_order')
      .order('featured', { ascending: false })
      .order('featured_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('[AdminFeatured] getAdminProducts error:', err.message || err);
    return [];
  }
}

/**
 * Update a product's featured status and order.
 *
 * @param {string} productId
 * @param {boolean} featured
 * @param {number} [featuredOrder=0]
 * @returns {Promise<{ error: string|null }>}
 */
export async function setProductFeatured(productId, featured, featuredOrder = 0) {
  try {
    const { error } = await supabase
      .from('products')
      .update({
        featured: Boolean(featured),
        featured_order: Number(featuredOrder),
        updated_at: new Date().toISOString()
      })
      .eq('id', productId);

    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('[AdminFeatured] setProductFeatured error:', err.message || err);
    return { error: err.message || 'Failed to update product featured status.' };
  }
}

/**
 * Save ordered list of featured product IDs.
 *
 * @param {Array<{ id: string, featured_order: number }>} updates
 * @returns {Promise<{ error: string|null }>}
 */
export async function updateProductsFeaturedOrder(updates) {
  try {
    for (const item of updates) {
      const { error } = await supabase
        .from('products')
        .update({ featured_order: item.featured_order, updated_at: new Date().toISOString() })
        .eq('id', item.id);

      if (error) throw error;
    }
    return { error: null };
  } catch (err) {
    console.error('[AdminFeatured] updateProductsFeaturedOrder error:', err.message || err);
    return { error: err.message || 'Failed to update product ordering.' };
  }
}

/**
 * Fetch all customer reviews for admin management.
 *
 * @returns {Promise<Array>} List of review rows
 */
export async function getAdminReviews() {
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, product_id, products(name), user_id, rating, body, is_verified_purchase, author_display_name, is_featured, featured_order, created_at, updated_at')
      .order('is_featured', { ascending: false })
      .order('featured_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('[AdminFeatured] getAdminReviews error:', err.message || err);
    return [];
  }
}

/**
 * Update a review's featured status and order.
 * Triggers enforce that admins cannot modify rating or body.
 *
 * @param {string} reviewId
 * @param {boolean} isFeatured
 * @param {number} [featuredOrder=0]
 * @returns {Promise<{ error: string|null }>}
 */
export async function setReviewFeatured(reviewId, isFeatured, featuredOrder = 0) {
  try {
    const { error } = await supabase
      .from('product_reviews')
      .update({
        is_featured: Boolean(isFeatured),
        featured_order: Number(featuredOrder),
        updated_at: new Date().toISOString()
      })
      .eq('id', reviewId);

    if (error) throw error;
    return { error: null };
  } catch (err) {
    console.error('[AdminFeatured] setReviewFeatured error:', err.message || err);
    return { error: err.message || 'Failed to update review featured status.' };
  }
}

/**
 * Save ordered list of featured review IDs.
 *
 * @param {Array<{ id: string, featured_order: number }>} updates
 * @returns {Promise<{ error: string|null }>}
 */
export async function updateReviewsFeaturedOrder(updates) {
  try {
    for (const item of updates) {
      const { error } = await supabase
        .from('product_reviews')
        .update({ featured_order: item.featured_order, updated_at: new Date().toISOString() })
        .eq('id', item.id);

      if (error) throw error;
    }
    return { error: null };
  } catch (err) {
    console.error('[AdminFeatured] updateReviewsFeaturedOrder error:', err.message || err);
    return { error: err.message || 'Failed to update review ordering.' };
  }
}
