import { products, categories, businessCategories } from './products';

/**
 * Data Access Utilities for Products & Categories
 *
 * Provides a single abstraction layer for accessing catalog data.
 * When a real backend API is introduced, replace the helper implementations
 * below with API calls (e.g. fetch('/api/products')) without changing caller code.
 */

/**
 * Get all catalog products.
 * @returns {Array} List of all product objects
 */
export function getAllProducts() {
  return products;
}

/**
 * Get a single product by its unique ID.
 * @param {string} id
 * @returns {Object|null}
 */
export function getProductById(id) {
  if (!id) return null;
  return products.find((p) => p.id === id) || null;
}

/**
 * Get a single product by its URL-friendly slug or ID.
 * @param {string} slugOrId
 * @returns {Object|null}
 */
export function getProductBySlug(slugOrId) {
  if (!slugOrId) return null;
  return (
    products.find((p) => p.slug === slugOrId || p.id === slugOrId) || null
  );
}

/**
 * Get products filtered by a category slug, group name, or subcategory.
 * @param {string} categoryKey
 * @returns {Array}
 */
export function getProductsByCategory(categoryKey) {
  if (!categoryKey || categoryKey === 'All' || categoryKey === 'all') {
    return products;
  }
  const keyLower = categoryKey.toLowerCase();

  return products.filter((p) => {
    return (
      (p.categorySlug && p.categorySlug.toLowerCase() === keyLower) ||
      (p.category && p.category.toLowerCase().includes(keyLower)) ||
      (p.subCategory && p.subCategory.toLowerCase().includes(keyLower))
    );
  });
}

/**
 * Search, filter, and sort products for the catalog discovery view.
 *
 * @param {Object} options
 * @param {string} [options.category] - Category slug or name
 * @param {string} [options.search] - Search text query
 * @param {string} [options.sort] - Sort mode ('featured' | 'price-low' | 'price-high' | 'name-az')
 * @param {number} [options.priceMax] - Max price filter
 * @returns {Array} Filtered and sorted product list
 */
export function filterProducts({
  category = 'All',
  search = '',
  sort = 'featured',
  priceMax = null
} = {}) {
  let result = [...products];

  // 1. Category Filter
  if (category && category !== 'All' && category !== 'all') {
    const catLower = category.toLowerCase();
    result = result.filter(
      (p) =>
        (p.categorySlug && p.categorySlug.toLowerCase() === catLower) ||
        (p.category && p.category.toLowerCase().includes(catLower)) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(catLower))
    );
  }

  // 2. Search Query Filter
  if (search && search.trim() !== '') {
    const query = search.trim().toLowerCase();
    result = result.filter((p) => {
      const matchName = p.name.toLowerCase().includes(query);
      const matchCat = p.category.toLowerCase().includes(query);
      const matchSub = p.subCategory ? p.subCategory.toLowerCase().includes(query) : false;
      const matchDesc = p.description ? p.description.toLowerCase().includes(query) : false;
      const matchSpecs = p.specs ? p.specs.some((s) => s.toLowerCase().includes(query)) : false;
      return matchName || matchCat || matchSub || matchDesc || matchSpecs;
    });
  }

  // 3. Max Price Filter
  if (priceMax !== null && !isNaN(priceMax) && priceMax > 0) {
    result = result.filter((p) => p.price <= priceMax);
  }

  // 4. Sorting
  switch (sort) {
    case 'price-low':
      result.sort((a, b) => a.price - b.price);
      break;
    case 'price-high':
      result.sort((a, b) => b.price - a.price);
      break;
    case 'name-az':
      result.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'name-za':
      result.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case 'featured':
    default:
      result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
      break;
  }

  return result;
}

/**
 * Get all available category metadata objects.
 * @returns {Array}
 */
export function getAllCategories() {
  return categories;
}

/**
 * Get core business categories (5 main groupings).
 * @returns {Array}
 */
export function getBusinessCategories() {
  return businessCategories;
}

/**
 * Get a category by its slug or ID.
 * @param {string} slugOrId
 * @returns {Object|null}
 */
export function getCategoryBySlug(slugOrId) {
  if (!slugOrId) return null;
  return (
    categories.find((c) => c.slug === slugOrId || c.id === slugOrId) ||
    businessCategories.find((bc) => bc.slug === slugOrId || bc.id === slugOrId) ||
    null
  );
}
