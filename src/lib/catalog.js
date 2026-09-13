import { supabase } from './supabase';
import { products as mockProducts } from '../data/products';
import { businessCategories as mockBusinessCategories } from '../data/categories';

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
 * Fetch all active categories from Supabase with fallback to local mock data.
 *
 * @returns {Promise<Array>} List of normalized categories
 */
export async function getCategories() {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) return mockBusinessCategories;
    return data.map(normalizeCategory);
  } catch (err) {
    console.warn('[Catalog] Supabase category fetch failed, using local catalog fallback:', err.message || err);
    return mockBusinessCategories;
  }
}

/**
 * Fetch all active products from Supabase with fallback to local mock data.
 *
 * @returns {Promise<Array>} List of normalized products
 */
export async function getProducts() {
  try {
    const { data: productsData, error: productsError } = await supabase
      .from('products')
      .select('*, categories(slug, name)')
      .eq('is_active', true);

    if (productsError) throw productsError;
    if (!productsData || productsData.length === 0) return mockProducts;

    // Fetch variants for all products to attach them during normalization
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
    console.warn('[Catalog] Supabase products fetch failed, using local catalog fallback:', err.message || err);
    return mockProducts;
  }
}

/**
 * Fetch a single product by its slug or ID from Supabase with fallback to local mock data.
 *
 * @param {string} slugOrId
 * @returns {Promise<Object|null>} Normalized product object or null
 */
export async function getProductBySlug(slugOrId) {
  if (!slugOrId) return null;

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(slug, name)')
      .or(`slug.eq.${slugOrId},id.eq.${slugOrId}`)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const foundMock = mockProducts.find((p) => p.slug === slugOrId || p.id === slugOrId);
      return foundMock || null;
    }

    // Fetch variants for this product
    const { data: variantsData } = await supabase
      .from('product_variants')
      .select('*')
      .eq('product_id', data.id);

    return normalizeProduct(data, variantsData || []);
  } catch (err) {
    console.warn(`[Catalog] Supabase product lookup failed for (${slugOrId}), using local catalog fallback:`, err.message || err);
    const foundMock = mockProducts.find((p) => p.slug === slugOrId || p.id === slugOrId);
    return foundMock || null;
  }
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

