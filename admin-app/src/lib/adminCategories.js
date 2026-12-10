const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyCategory(value) {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validateCategoryInput(form, existingCategories = [], editingId = null) {
  const name = String(form?.name ?? '').trim();
  const slug = slugifyCategory(form?.slug || name);
  const tagline = String(form?.tagline ?? '').trim();
  const description = String(form?.description ?? '').trim();
  const image_url = String(form?.image_url ?? '').trim();
  const is_active = Boolean(form?.is_active ?? true);

  if (!name) {
    return { error: 'Category name is required.' };
  }
  if (!slug || !SLUG_REGEX.test(slug)) {
    return { error: 'Category slug must contain lowercase letters, numbers, and hyphens only.' };
  }
  if (!description) {
    return { error: 'Category description is required.' };
  }

  const duplicate = existingCategories.find(
    (c) => c.id !== editingId && String(c.slug ?? '').toLowerCase() === slug
  );
  if (duplicate) {
    return { error: `A category with slug "${slug}" already exists (${duplicate.name}).` };
  }

  return {
    payload: {
      name,
      slug,
      tagline: tagline || null,
      description,
      image_url: image_url || null,
      is_active,
    },
  };
}

export function formatCategoryError(err, fallback = 'Category operation failed.') {
  const code = err?.code || '';
  const msg = String(err?.message ?? '');
  const lower = msg.toLowerCase();

  if (code === '23505' || lower.includes('duplicate key')) {
    return 'A category with this slug already exists. Please choose a unique slug.';
  }
  if (lower.includes('historical orders') || lower.includes('customization requests')) {
    return msg;
  }
  if (code === '23503' || lower.includes('foreign key')) {
    return 'Cannot delete this category because products are still assigned to it. Reassign those products or deactivate the category instead.';
  }
  if (code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Permission denied: administrator privileges are required for category management.';
  }
  if (code === 'PGRST202' || code === '42883') {
    return 'Database function admin_delete_category_with_products is not available. Please apply the pending database migration.';
  }
  return msg || fallback;
}

export function buildCategoryProductCounts(products = []) {
  const counts = {};
  for (const p of products) {
    if (!p?.category_id) continue;
    counts[p.category_id] = (counts[p.category_id] || 0) + 1;
  }
  return counts;
}

export function canDeleteCategoryDirectly(productCount) {
  return Number(productCount || 0) === 0;
}

export function getReassignmentTargets(categories = [], deleteTargetId) {
  return categories.filter((c) => c.id !== deleteTargetId);
}

export function resolveReassignmentTargetId(targets = [], currentTargetId = '') {
  if (currentTargetId && targets.some((t) => t.id === currentTargetId)) {
    return currentTargetId;
  }
  return targets[0]?.id ?? '';
}

export function canStartCascadeDelete({
  loading = false,
  productsLoaded = false,
  rpcAvailable = true,
  productCount = 0,
  affectedProducts = [],
} = {}) {
  const count = Number(productCount || 0);
  if (loading || !productsLoaded || !rpcAvailable || count <= 0) return false;
  return Array.isArray(affectedProducts) && affectedProducts.length === count;
}

export function isMissingRpcError(err) {
  const code = err?.code || '';
  return code === 'PGRST202' || code === '42883';
}

export async function checkCascadeDeleteRpcAvailable(supabaseClient) {
  if (!supabaseClient?.rpc) {
    return {
      available: false,
      status: 'unverified',
      message: 'Permanent deletion is disabled because database function availability could not be verified.',
    };
  }
  try {
    const { error } = await supabaseClient.rpc('admin_delete_category_with_products', {
      p_category_id: null,
    });
    if (error?.code === '22023') {
      return { available: true, status: 'available', message: '' };
    }
    if (isMissingRpcError(error)) {
      return {
        available: false,
        status: 'missing_rpc',
        message: 'Permanent deletion is disabled because the required database migration has not been applied yet.',
      };
    }
    if (error?.code === '42501' || String(error?.message ?? '').toLowerCase().includes('permission denied')) {
      return {
        available: false,
        status: 'unauthorized',
        message: 'Permanent deletion is disabled: administrator privileges are required.',
      };
    }
    return {
      available: false,
      status: 'unverified',
      message: 'Permanent deletion is disabled because database function availability could not be verified.',
    };
  } catch {
    return {
      available: false,
      status: 'unverified',
      message: 'Permanent deletion is disabled because database function availability could not be verified.',
    };
  }
}

export async function deleteCategoryWithProducts(supabaseClient, categoryId) {
  if (!categoryId) {
    return { error: 'Category ID is required.' };
  }
  try {
    const { data, error } = await supabaseClient.rpc('admin_delete_category_with_products', {
      p_category_id: categoryId,
    });
    if (error) {
      return {
        error: formatCategoryError(error, 'Failed to delete category and assigned products.'),
        rpcUnavailable: isMissingRpcError(error),
      };
    }
    return { data };
  } catch (err) {
    return {
      error: formatCategoryError(err, 'Failed to delete category and assigned products.'),
      rpcUnavailable: isMissingRpcError(err),
    };
  }
}
