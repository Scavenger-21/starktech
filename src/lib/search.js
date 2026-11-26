/**
 * STARX LABS Product Search & Ranking Utility
 *
 * Supports exact, partial, keyword, and legitimate catalog-grounded
 * abbreviation/alias matching, ranking exact matches above partial/keyword matches.
 */

const SEARCH_ALIASES = {
  esp: ['esp32'],
  esp32: ['esp32-wroom-32d', 'wifi'],
  rpi: ['raspberry pi'],
  raspi: ['raspberry pi'],
  pi: ['raspberry pi'],
  litho: ['lithophane'],
  gt3: ['porsche 911 gt3'],
  '911': ['porsche 911 gt3'],
  uno: ['arduino uno'],
  rgb: ['ambient rgb', 'light strip'],
  psu: ['power supply'],
  '3v3': ['3.3v'],
  mcu: ['microcontroller', 'esp32', 'arduino'],
  iot: ['iot', 'esp32', 'raspberry pi', 'smart'],
  pcb: ['circuit', 'board', 'module'],
};

/**
 * Expand a single search token with any legitimate catalog aliases.
 * @param {string} token
 * @returns {{ literal: string, aliases: string[] }}
 */
function expandToken(token) {
  return {
    literal: token,
    aliases: SEARCH_ALIASES[token] || [],
  };
}

/**
 * Build searchable text fields for a product.
 * @param {object} product
 */
function getProductSearchFields(product) {
  const specsText = [
    ...(Array.isArray(product.specs) ? product.specs : []),
    ...(Array.isArray(product.specifications)
      ? product.specifications.map((s) => `${s.label || ''} ${s.value || ''}`)
      : []),
  ]
    .join(' ')
    .toLowerCase();

  return {
    name: (product.name || '').toLowerCase(),
    slug: (product.slug || '').toLowerCase(),
    category: `${product.category || ''} ${product.subCategory || ''}`.toLowerCase(),
    tag: (product.tag || '').toLowerCase(),
    description: (product.description || '').toLowerCase(),
    specs: specsText,
  };
}

/**
 * Score a single product against a normalized query and its expanded tokens.
 * Returns 0 if the product does not match.
 *
 * @param {object} product
 * @param {string} normalizedQuery
 * @param {Array<{ literal: string, aliases: string[] }>} expandedTokens
 * @returns {number}
 */
export function scoreProductMatch(product, normalizedQuery, expandedTokens) {
  if (!product || !normalizedQuery) return 0;

  const fields = getProductSearchFields(product);
  let score = 0;

  // 1. Full-query phrase boosts (highest priority for exact / prefix matches)
  if (fields.name === normalizedQuery) {
    score += 1000;
  } else if (fields.name.startsWith(normalizedQuery)) {
    score += 700;
  } else if (fields.name.includes(normalizedQuery)) {
    score += 500;
  }

  if (fields.slug === normalizedQuery) {
    score += 450;
  } else if (fields.slug.includes(normalizedQuery)) {
    score += 300;
  }

  // 2. Token-by-token matching (every token must match literally or via alias)
  const combinedText = `${fields.name} ${fields.slug} ${fields.category} ${fields.tag} ${fields.description} ${fields.specs}`;

  for (const { literal, aliases } of expandedTokens) {
    let tokenMatched = false;
    let tokenScore = 0;

    if (fields.name.includes(literal)) {
      tokenMatched = true;
      tokenScore += 120;
      // Bonus for matching at a word boundary
      if (new RegExp(`(^|[\\s\\-/])${escapeRegExp(literal)}`).test(fields.name)) {
        tokenScore += 40;
      }
    } else if (fields.category.includes(literal) || fields.tag.includes(literal)) {
      tokenMatched = true;
      tokenScore += 60;
    } else if (fields.description.includes(literal) || fields.specs.includes(literal)) {
      tokenMatched = true;
      tokenScore += 30;
    } else if (fields.slug.includes(literal)) {
      tokenMatched = true;
      tokenScore += 25;
    }

    if (!tokenMatched && aliases.length > 0) {
      for (const alias of aliases) {
        if (fields.name.includes(alias)) {
          tokenMatched = true;
          tokenScore += 85;
          break;
        }
        if (fields.category.includes(alias) || fields.tag.includes(alias)) {
          tokenMatched = true;
          tokenScore += 45;
          break;
        }
        if (combinedText.includes(alias)) {
          tokenMatched = true;
          tokenScore += 20;
          break;
        }
      }
    }

    if (!tokenMatched) {
      return 0;
    }

    score += tokenScore;
  }

  return score;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Search and rank products for a user query.
 * Preserves each product's own id, slug, and metadata.
 *
 * @param {Array<object>} productsList
 * @param {string} rawQuery
 * @returns {Array<object>}
 */
export function searchProducts(productsList, rawQuery) {
  const normalizedQuery = (rawQuery || '').trim().toLowerCase();
  if (!normalizedQuery || !Array.isArray(productsList)) return [];

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const expandedTokens = tokens.map(expandToken);

  return productsList
    .map((product) => ({
      product,
      score: scoreProductMatch(product, normalizedQuery, expandedTokens),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (a.product.name || '').localeCompare(b.product.name || '');
    })
    .map((entry) => entry.product);
}

/**
 * Build the canonical Product Detail Page route for a product.
 * @param {object} product
 * @returns {string}
 */
export function getProductDetailPath(product) {
  if (!product) return '/products';
  const identifier = product.slug || product.id;
  return identifier ? `/products/${encodeURIComponent(identifier)}` : '/products';
}
