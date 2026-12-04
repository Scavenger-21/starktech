export const DEFAULT_CATEGORY_IMAGE = '/images/tree_lamp.png';

export const CANONICAL_CATEGORIES = [
  {
    id: 'c1000000-0000-0000-0000-000000000001',
    slug: 'custom-drones-building-and-training',
    name: 'Custom Drones Building and Training',
    tagline: 'Custom UAV & Drone Engineering',
    description: 'Drone assembly, custom UAV builds, flight controller configuration, and pilot training workshops.',
    image: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?q=80&w=1000&auto=format&fit=crop',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000002',
    slug: 'satellite-ground-station-setup',
    name: 'Satellite Ground Station Setup',
    tagline: 'SDR & Telemetry Systems',
    description: 'SDR antennas, satellite tracking rotators, weather satellite telemetry & ground station builds.',
    image: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?q=80&w=1000&auto=format&fit=crop',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000003',
    slug: 'laser-engraving-services',
    name: 'Laser Engraving Services',
    tagline: 'Precision Marking & Cut Services',
    description: 'High-precision CO2 and fiber laser engraving on wood, acrylic, anodized aluminum, and metal.',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1000&auto=format&fit=crop',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000004',
    slug: 'automation-works',
    name: 'Automation Works',
    tagline: 'Smart Control & Industrial Systems',
    description: 'Smart home controllers, industrial IoT automation, PLC relays, and sensor-driven hardware systems.',
    image: 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000005',
    slug: 'components-sourcing',
    name: 'Components Sourcing',
    tagline: 'Sensors, Boards & Hard-to-Find ICs',
    description: 'Microcontrollers, sensors, ICs, PCBs, electronic modules, and hard-to-find hardware sourcing.',
    image: 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=1000&auto=format&fit=crop',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000006',
    slug: '3d-printing-services',
    name: '3D Printing Services',
    tagline: 'Rapid Prototyping & SLA/FDM Prints',
    description: 'High-resolution FDM and SLA resin 3D printing, custom enclosures, lithophanes, and prototypes.',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000007',
    slug: 'prototype-project-development-and-training',
    name: 'Prototype / Project Development & Training',
    tagline: 'Academic & Industry Prototypes',
    description: 'Custom prototype engineering, R&D build services, final-year academic projects, and hands-on technical training.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1000&auto=format&fit=crop',
  },
];

export const CANONICAL_BY_SLUG = new Map(
  CANONICAL_CATEGORIES.map((c) => [c.slug.toLowerCase(), c])
);
export const CANONICAL_BY_NAME = new Map(
  CANONICAL_CATEGORIES.map((c) => [c.name.toLowerCase(), c])
);

export const LEGACY_CATEGORY_MAP = {
  'engineering-projects': { name: 'Automation Works', slug: 'automation-works' },
  'home-automation': { name: 'Automation Works', slug: 'automation-works' },
  '3d-printed-products': { name: '3D Printing Services', slug: '3d-printing-services' },
  'customized-products': { name: 'Laser Engraving Services', slug: 'laser-engraving-services' },
  'sensors-electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
  'other-electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
  'engineering projects': { name: 'Automation Works', slug: 'automation-works' },
  'home automation systems': { name: 'Automation Works', slug: 'automation-works' },
  '3d printed products': { name: '3D Printing Services', slug: '3d-printing-services' },
  'customized products': { name: 'Laser Engraving Services', slug: 'laser-engraving-services' },
  'sensors, circuit boards & electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
  'other electronics': { name: 'Components Sourcing', slug: 'components-sourcing' },
};

// Explicit product-level reassignments matching supabase/migrations/20260913000009_update_categories.sql
// Applied when a product in the database is still linked to a legacy (non-canonical) category.
export const PRODUCT_SLUG_CATEGORY_OVERRIDES = {
  'architectural-lithophane-ambient-lamp': '3d-printing-services',
  'porsche-911-gt3-scale-model': '3d-printing-services',
  'custom-memory-frame-lithophane': '3d-printing-services',
  'parametric-desk-sculpture': '3d-printing-services',
  'custom-precision-acrylic-nameplate': 'laser-engraving-services',
  'minimalist-custom-monogram-keychains': 'laser-engraving-services',
  'custom-engraved-desk-organizer-station': 'laser-engraving-services',
  'esp32-wifi-smart-relay-pro-kit': 'automation-works',
  'arduino-smart-irrigation-system': 'automation-works',
  'smart-touch-wifi-wall-switch-node': 'automation-works',
  'smart-ambient-rgb-lighting-controller': 'automation-works',
  'raspberry-pi-4-iot-gateway-kit': 'prototype-project-development-and-training',
  'esp32-wroom-32d-board-pack-of-2': 'components-sourcing',
  'precision-multi-sensor-kit-16-modules': 'components-sourcing',
  'arduino-uno-r4-wifi-microcontroller': 'components-sourcing',
  'breadboard-power-supply-module-5v-3v3': 'components-sourcing',
};

/**
 * Resolve any canonical or legacy category slug/name to its canonical { slug, name } entry.
 * Returns null if the value does not belong to the canonical/legacy taxonomy.
 *
 * @param {string|null|undefined} slugOrName
 * @returns {{ slug: string, name: string, tagline?: string, description?: string, image?: string }|null}
 */
export function resolveCanonicalCategory(slugOrName) {
  if (!slugOrName || typeof slugOrName !== 'string') return null;
  const key = slugOrName.trim().toLowerCase();
  if (!key) return null;

  if (CANONICAL_BY_SLUG.has(key)) return CANONICAL_BY_SLUG.get(key);
  if (CANONICAL_BY_NAME.has(key)) return CANONICAL_BY_NAME.get(key);

  const legacy = LEGACY_CATEGORY_MAP[key];
  if (legacy) {
    return CANONICAL_BY_SLUG.get(legacy.slug) || legacy;
  }

  return null;
}

/**
 * Resolve a database product row's canonical category { name, slug }.
 *
 * @param {Object} p - Raw database product row
 * @returns {{ name: string, slug: string|null }}
 */
export function resolveProductCategory(p) {
  const dbSlug = p?.categories?.slug || null;
  const dbName = p?.categories?.name || '';
  const isDbCanonical = Boolean(dbSlug && CANONICAL_BY_SLUG.has(dbSlug.toLowerCase()));

  let resolved = null;
  if (isDbCanonical) {
    resolved = CANONICAL_BY_SLUG.get(dbSlug.toLowerCase());
  } else if (p?.slug && PRODUCT_SLUG_CATEGORY_OVERRIDES[p.slug]) {
    resolved = CANONICAL_BY_SLUG.get(PRODUCT_SLUG_CATEGORY_OVERRIDES[p.slug]) || null;
  } else {
    resolved =
      resolveCanonicalCategory(dbSlug) ||
      resolveCanonicalCategory(dbName) ||
      resolveCanonicalCategory(p?.source_category_label);
  }

  return {
    name: resolved ? resolved.name : (p?.source_category_label || dbName || ''),
    slug: resolved ? resolved.slug : dbSlug,
  };
}

/**
 * Normalizes a database category row onto the canonical 7-category taxonomy when applicable.
 *
 * @param {Object} c - The database category row
 * @returns {Object|null} Normalized category object
 */
export function normalizeCategory(c) {
  if (!c) return null;
  const canonical = resolveCanonicalCategory(c.slug) || resolveCanonicalCategory(c.name);
  if (canonical) {
    const isLegacyRow = canonical.slug !== c.slug;
    return {
      id: canonical.id || c.id,
      slug: canonical.slug,
      name: canonical.name,
      tagline: isLegacyRow ? canonical.tagline : (c.tagline || canonical.tagline || ''),
      description: isLegacyRow ? canonical.description : (c.description || canonical.description || ''),
      image: (isLegacyRow ? canonical.image : (c.image_url || canonical.image)) || DEFAULT_CATEGORY_IMAGE,
    };
  }

  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline || '',
    description: c.description || '',
    image: c.image_url || c.image || DEFAULT_CATEGORY_IMAGE,
  };
}

/**
 * Normalize and deduplicate a list of category rows, guaranteeing all 7 canonical categories exist.
 *
 * @param {Array} rows - Raw database category rows
 * @returns {Array} Deduplicated canonical categories + any custom active categories
 */
export function normalizeCategories(rows = []) {
  const bySlug = new Map();

  for (const canonical of CANONICAL_CATEGORIES) {
    bySlug.set(canonical.slug, { ...canonical });
  }

  for (const row of rows) {
    if (row && row.is_active === false) continue;
    const norm = normalizeCategory(row);
    if (!norm || !norm.slug) continue;
    if (!bySlug.has(norm.slug)) {
      bySlug.set(norm.slug, norm);
    } else if (CANONICAL_BY_SLUG.has(row.slug?.toLowerCase())) {
      bySlug.set(norm.slug, norm);
    }
  }

  return Array.from(bySlug.values());
}

/**
 * Count active products per canonical category slug.
 *
 * @param {Array} products - Normalized products list
 * @returns {Record<string, number>} Map of categorySlug -> active product count
 */
export function countProductsByCategory(products = []) {
  const counts = {};
  for (const p of products) {
    if (!p || p.isActive === false || !p.categorySlug) continue;
    counts[p.categorySlug] = (counts[p.categorySlug] || 0) + 1;
  }
  return counts;
}

/**
 * Filter normalized products by a category query param (canonical slug, legacy slug, or name).
 *
 * @param {Array} products - Normalized products list
 * @param {string} categoryParam - URL category query param
 * @returns {Array} Filtered products
 */
export function filterProductsByCategory(products = [], categoryParam = 'All') {
  if (!categoryParam || categoryParam === 'All' || categoryParam === 'all') {
    return products;
  }

  const resolved = resolveCanonicalCategory(categoryParam);
  if (resolved) {
    const slugLower = resolved.slug.toLowerCase();
    const nameLower = resolved.name.toLowerCase();
    return products.filter(
      (p) =>
        (p.categorySlug && p.categorySlug.toLowerCase() === slugLower) ||
        (p.category && p.category.toLowerCase() === nameLower)
    );
  }

  const catLower = categoryParam.toLowerCase();
  return products.filter(
    (p) =>
      (p.categorySlug && p.categorySlug.toLowerCase() === catLower) ||
      (p.category && p.category.toLowerCase().includes(catLower)) ||
      (p.subCategory && p.subCategory.toLowerCase().includes(catLower))
  );
}
