import { supabase } from './supabase';
import {
  CANONICAL_CATEGORIES,
  LEGACY_CATEGORY_MAP,
  PRODUCT_SLUG_CATEGORY_OVERRIDES,
  resolveCanonicalCategory,
  resolveProductCategory,
  normalizeCategory,
  normalizeCategories,
  countProductsByCategory,
  filterProductsByCategory,
} from './categoryTaxonomy';

export {
  CANONICAL_CATEGORIES,
  LEGACY_CATEGORY_MAP,
  PRODUCT_SLUG_CATEGORY_OVERRIDES,
  resolveCanonicalCategory,
  normalizeCategory,
  normalizeCategories,
  countProductsByCategory,
  filterProductsByCategory,
};

/**
 * Normalizes a database product row and its variants into the frontend-compatible product object shape.
 *
 * @param {Object} p - The database product row
 * @param {Array} [variants=[]] - The database variant rows for this product
 * @returns {Object|null} Normalized product object matching the original frontend shape
 */
export function normalizeProduct(p, variants = []) {
  if (!p) return null;

  const { name: rawCat, slug: rawSlug } = resolveProductCategory(p);

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: rawCat,
    subCategory: p.sub_category || '',
    categorySlug: rawSlug,
    isActive: p.is_active !== false,
    priceDisplay: p.price_display || `₹${Number(p.price).toLocaleString('en-IN')}`,
    price: Number(p.price),
    originalPrice: p.original_price ? Number(p.original_price) : null,
    rating: p.rating ? Number(p.rating) : 0,
    reviewsCount: p.reviews_count || 0,
    customizable: p.customizable || false,
    tag: p.tag || '',
    stock: p.stock ?? 0,
    featured: p.featured || false,
    image: p.image,
    images: Array.isArray(p.images) ? p.images : [],
    description: p.description || '',
    specs: Array.isArray(p.specs) ? p.specs : [],
    specifications: Array.isArray(p.specifications) ? p.specifications : [],
    customizationFields: Array.isArray(p.customization_fields) ? p.customization_fields : [],
    variants: variants.map((v) => ({
      name: v.variant_group,
      options: Array.isArray(v.options) ? v.options : []
    }))
  };
}

/**
 * Fetch all active categories from Supabase, normalized and deduplicated to the canonical taxonomy.
 * Surfaces errors to callers.
 *
 * @returns {Promise<Array>} List of normalized categories
 */
export async function getCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    console.error('[Catalog] Supabase category fetch failed:', error.message || error);
    throw error;
  }

  return normalizeCategories(data || []);
}

/**
 * Fetch all active products from Supabase.
 * Surfaces errors to callers and returns [] when no active products exist.
 *
 * @returns {Promise<Array>} List of normalized products
 */
export async function getProducts() {
  const { data: productsData, error: productsError } = await supabase
    .from('products')
    .select('*, categories(slug, name)')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (productsError) {
    console.error('[Catalog] Supabase products fetch failed:', productsError.message || productsError);
    throw productsError;
  }

  if (!productsData || productsData.length === 0) return [];

  const { data: variantsData } = await supabase
    .from('product_variants')
    .select('*');

  const variantsMap = {};
  if (variantsData) {
    variantsData.forEach((v) => {
      if (!variantsMap[v.product_id]) {
        variantsMap[v.product_id] = [];
      }
      variantsMap[v.product_id].push(v);
    });
  }

  return productsData.map((p) => normalizeProduct(p, variantsMap[p.id] || []));
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Fetch a single product by its slug or ID from Supabase.
 * Returns null if not found; surfaces query errors.
 *
 * @param {string} slugOrId
 * @returns {Promise<Object|null>} Normalized product object or null
 */
export async function getProductBySlug(slugOrId) {
  if (!slugOrId) return null;

  let query = supabase
    .from('products')
    .select('*, categories(slug, name)')
    .eq('is_active', true);

  if (UUID_REGEX.test(slugOrId)) {
    query = query.or(`slug.eq.${slugOrId},id.eq.${slugOrId}`);
  } else {
    query = query.eq('slug', slugOrId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error(`[Catalog] Supabase product lookup failed for (${slugOrId}):`, error.message || error);
    throw error;
  }

  if (!data) return null;

  const { data: variantsData } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', data.id);

  return normalizeProduct(data, variantsData || []);
}

/**
 * Fetch featured active products from Supabase ordered by featured_order.
 * Authoritative selection; returns empty array if no products are marked featured by admin.
 *
 * @returns {Promise<Array>} List of featured normalized products
 */
export async function getFeaturedProducts() {
  try {
    const { data: productsData, error: productsError } = await supabase
      .from('products')
      .select('*, categories(slug, name)')
      .eq('is_active', true)
      .eq('featured', true)
      .order('featured_order', { ascending: true });

    if (productsError) throw productsError;
    if (!productsData || productsData.length === 0) return [];

    // Fetch variants for all products
    const { data: variantsData } = await supabase
      .from('product_variants')
      .select('*');

    const variantsMap = {};
    if (variantsData) {
      variantsData.forEach((v) => {
        if (!variantsMap[v.product_id]) {
          variantsMap[v.product_id] = [];
        }
        variantsMap[v.product_id].push(v);
      });
    }

    return productsData.map((p) => normalizeProduct(p, variantsMap[p.id] || []));
  } catch (err) {
    console.warn('[Catalog] Supabase featured products fetch failed:', err.message || err);
    return [];
  }
}

/**
 * Determine whether a product requires mandatory customer customization input
 * before it can be added to the shopping bag.
 *
 * @param {Object|null|undefined} product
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

