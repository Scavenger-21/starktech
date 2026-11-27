import { supabase } from './supabase';

const LEGACY_CATEGORY_MAP = {
  'engineering-projects': { name: 'Automation Works', slug: 'automation-works' },
  'home-automation': { name: 'Automation Works', slug: 'automation-works' },
  '3d-printed-products': { name: '3D Printing Services', slug: '3d-printing-services' },
  'customized-products': { name: 'Laser Engraving Services', slug: 'laser-engraving-services' },
  'sensors-electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
  'other-electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
  'Engineering Projects': { name: 'Automation Works', slug: 'automation-works' },
  'Home Automation Systems': { name: 'Automation Works', slug: 'automation-works' },
  '3D Printed Products': { name: '3D Printing Services', slug: '3d-printing-services' },
  'Customized Products': { name: 'Laser Engraving Services', slug: 'laser-engraving-services' },
  'Sensors, Circuit Boards & Electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
  'Other Electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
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

  let rawCat = p.source_category_label || (p.categories ? p.categories.name : '');
  let rawSlug = p.categories?.slug || null;

  if (LEGACY_CATEGORY_MAP[rawSlug]) {
    rawCat = LEGACY_CATEGORY_MAP[rawSlug].name;
    rawSlug = LEGACY_CATEGORY_MAP[rawSlug].slug;
  } else if (LEGACY_CATEGORY_MAP[rawCat]) {
    rawSlug = LEGACY_CATEGORY_MAP[rawCat].slug;
    rawCat = LEGACY_CATEGORY_MAP[rawCat].name;
  }

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: rawCat,
    subCategory: p.sub_category || '',
    categorySlug: rawSlug,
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
 * Normalizes a database category row.
 *
 * @param {Object} c - The database category row
 * @returns {Object|null} Normalized category object
 */
export function normalizeCategory(c) {
  if (!c) return null;
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline || '',
    description: c.description || '',
    image: c.image_url || '',
    itemCount: c.item_count || 0
  };
}

/**
 * Fetch all active categories from Supabase.
 * Surfaces errors to callers and returns [] when no categories exist.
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

  if (!data || data.length === 0) return [];
  return data.map(normalizeCategory);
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

