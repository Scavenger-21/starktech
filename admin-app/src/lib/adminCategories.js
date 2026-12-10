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

  if (code === '23505' || msg.toLowerCase().includes('duplicate key')) {
    return 'A category with this slug already exists. Please choose a unique slug.';
  }
  if (code === '23503' || msg.toLowerCase().includes('foreign key')) {
    return 'Cannot delete this category because products are still assigned to it. Reassign those products or deactivate the category instead.';
  }
  if (code === '42501' || msg.toLowerCase().includes('row-level security') || msg.toLowerCase().includes('permission denied')) {
    return 'Permission denied: administrator privileges are required for category management.';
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
