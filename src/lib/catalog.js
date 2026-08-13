import { supabase } from './supabase';

/**
 * Normalizes a database product row and its variants into the frontend-compatible product object shape.
 *
 * @param {Object} p - The database product row
 * @param {Array} [variants=[]] - The database variant rows for this product
 * @returns {Object|null} Normalized product object matching the original frontend shape
 */
export function normalizeProduct(p, variants = []) {
  if (!p) return null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.source_category_label || (p.categories ? p.categories.name : ''),
    subCategory: p.sub_category || '',
    categorySlug: p.categories?.slug || null,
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
    console.error('Error fetching categories:', error);
    throw error;
  }

  return (data || []).map(normalizeCategory);
}

/**
 * Fetch all active products from Supabase along with their category information.
 *
 * @returns {Promise<Array>} List of normalized products
 */
export async function getProducts() {
  const { data: productsData, error: productsError } = await supabase
    .from('products')
    .select('*, categories(slug, name)')
    .eq('is_active', true);

  if (productsError) {
    console.error('Error fetching products:', productsError);
    throw productsError;
  }

  if (!productsData || productsData.length === 0) {
    return [];
  }

  // Fetch variants for all products to attach them during normalization
  const { data: variantsData, error: variantsError } = await supabase
    .from('product_variants')
    .select('*');

  if (variantsError) {
    console.error('Error fetching product variants:', variantsError);
    // Continue without variants if variants fetch fails rather than crashing whole list
  }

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

/**
 * Fetch a single product by its slug or ID from Supabase.
 *
 * @param {string} slugOrId
 * @returns {Promise<Object|null>} Normalized product object or null
 */
export async function getProductBySlug(slugOrId) {
  if (!slugOrId) return null;

  // Attempt lookup by slug first, then fallback to id
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(slug, name)')
    .or(`slug.eq.${slugOrId},id.eq.${slugOrId}`)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    console.error(`Error fetching product by slug/id (${slugOrId}):`, error);
    throw error;
  }

  if (!data) return null;

  // Fetch variants for this product
  const { data: variantsData, error: variantsError } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', data.id);

  if (variantsError) {
    console.error(`Error fetching variants for product ${data.id}:`, variantsError);
  }

  return normalizeProduct(data, variantsData || []);
}
