import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  slugifyCategory,
  validateCategoryInput,
  formatCategoryError,
  buildCategoryProductCounts,
  canDeleteCategoryDirectly,
  getReassignmentTargets,
  resolveReassignmentTargetId,
  canStartCascadeDelete,
  checkCascadeDeleteRpcAvailable,
  deleteCategoryWithProducts,
} from '../src/lib/adminCategories.js';

const EXISTING = [
  { id: 'c1', name: 'IoT Systems', slug: 'iot-systems', is_active: true },
  { id: 'c2', name: '3D Printing', slug: '3d-printing', is_active: true },
];

test('slugifyCategory normalizes arbitrary names to URL-safe slugs', () => {
  assert.equal(slugifyCategory('  Custom Robotics & AI!  '), 'custom-robotics-ai');
  assert.equal(slugifyCategory('3D   Printing'), '3d-printing');
});

test('validateCategoryInput rejects empty name, empty description, and duplicate slug', () => {
  assert.equal(
    validateCategoryInput({ name: '   ', slug: 'x', description: 'desc' }, EXISTING).error,
    'Category name is required.'
  );
  assert.equal(
    validateCategoryInput({ name: 'Drones', slug: 'drones', description: '   ' }, EXISTING).error,
    'Category description is required.'
  );
  assert.match(
    validateCategoryInput({ name: 'My IoT', slug: 'iot-systems', description: 'desc' }, EXISTING).error,
    /already exists/i
  );
});

test('validateCategoryInput allows creating custom category and editing same slug', () => {
  const created = validateCategoryInput(
    { name: 'QA Robotics', slug: '', description: 'Custom robotics', image_url: '', is_active: true },
    EXISTING
  );
  assert.equal(created.payload.slug, 'qa-robotics');
  assert.equal(created.payload.name, 'QA Robotics');

  const edited = validateCategoryInput(
    { name: 'IoT Systems Pro', slug: 'iot-systems', description: 'Updated', is_active: false },
    EXISTING,
    'c1'
  );
  assert.equal(edited.payload.slug, 'iot-systems');
  assert.equal(edited.payload.is_active, false);
});

test('formatCategoryError translates 23503, 23505, and 42501 into clear admin messages', () => {
  assert.match(formatCategoryError({ code: '23503' }), /products are still assigned/i);
  assert.match(formatCategoryError({ code: '23505' }), /slug already exists/i);
  assert.match(formatCategoryError({ code: '42501' }), /administrator privileges/i);
});

test('product association counts and deletion-safety guards protect in-use categories', () => {
  const counts = buildCategoryProductCounts([
    { id: 'p1', category_id: 'c1' },
    { id: 'p2', category_id: 'c1' },
    { id: 'p3', category_id: null },
  ]);
  assert.equal(counts.c1, 2);
  assert.equal(counts.c2, undefined);
  assert.equal(canDeleteCategoryDirectly(counts.c1), false);
  assert.equal(canDeleteCategoryDirectly(counts.c2 || 0), true);
  assert.deepEqual(
    getReassignmentTargets(EXISTING, 'c1').map((c) => c.id),
    ['c2']
  );
  assert.equal(resolveReassignmentTargetId(EXISTING, 'c2'), 'c2');
  assert.equal(resolveReassignmentTargetId(EXISTING, 'deleted-id'), 'c1');
  assert.equal(resolveReassignmentTargetId([], 'c1'), '');
});

test('deleteCategoryWithProducts deletes empty category or category with multiple products atomically', async () => {
  const calls = [];
  const mockSupabase = {
    async rpc(fnName, args) {
      calls.push({ fnName, args });
      const count = args.p_category_id === 'empty-cat' ? 0 : 3;
      return {
        data: {
          success: true,
          deletedCategoryId: args.p_category_id,
          deletedCategoryName: count === 0 ? 'Empty Cat' : 'Sensors',
          deletedProductCount: count,
        },
        error: null,
      };
    },
  };

  const emptyRes = await deleteCategoryWithProducts(mockSupabase, 'empty-cat');
  assert.equal(emptyRes.error, undefined);
  assert.equal(emptyRes.data.deletedProductCount, 0);

  const multiRes = await deleteCategoryWithProducts(mockSupabase, 'sensors-cat');
  assert.equal(multiRes.error, undefined);
  assert.equal(multiRes.data.deletedProductCount, 3);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].fnName, 'admin_delete_category_with_products');
  assert.deepEqual(calls[1].args, { p_category_id: 'sensors-cat' });
});

test('deleteCategoryWithProducts surfaces historical-order blocks, unauthorized 42501, and transaction failures', async () => {
  const historicalErr = {
    code: '23503',
    message:
      'Cannot permanently delete "Sensors" because assigned product(s) (DHT22) are referenced by historical orders or customization requests.',
  };
  const historicalRes = await deleteCategoryWithProducts(
    { rpc: async () => ({ data: null, error: historicalErr }) },
    'sensors-cat'
  );
  assert.match(historicalRes.error, /historical orders/i);

  const unauthRes = await deleteCategoryWithProducts(
    { rpc: async () => ({ data: null, error: { code: '42501', message: 'permission denied' } }) },
    'sensors-cat'
  );
  assert.match(unauthRes.error, /administrator privileges/i);

  const txFailRes = await deleteCategoryWithProducts(
    { rpc: async () => { throw new Error('transaction rolled back'); } },
    'sensors-cat'
  );
  assert.match(txFailRes.error, /transaction rolled back/i);

  const missingIdRes = await deleteCategoryWithProducts({ rpc: async () => ({}) }, '');
  assert.match(missingIdRes.error, /required/i);
});

test('migration enforces admin auth, safe search_path, and historical reference protection', () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const sql = fs.readFileSync(
    path.resolve(testDir, '../../supabase/migrations/20261210000001_admin_delete_category_with_products.sql'),
    'utf8'
  );
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /SET search_path = public, pg_temp/);
  assert.match(sql, /IF NOT public\.is_admin\(\)/);
  assert.match(sql, /FROM public\.order_items/);
  assert.match(sql, /FROM public\.customization_requests/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_delete_category_with_products\(UUID\) FROM anon/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_delete_category_with_products\(UUID\) TO authenticated/);
});

test('canStartCascadeDelete fails closed on loading, failed fetch, or mismatched product list', () => {
  // Product query loading does not permit confirmation
  assert.equal(
    canStartCascadeDelete({
      loading: true,
      productsLoaded: false,
      productCount: 2,
      affectedProducts: [],
    }),
    false
  );

  // Product query failure blocks destructive deletion even when count > 0
  assert.equal(
    canStartCascadeDelete({
      loading: false,
      productsLoaded: false,
      productCount: 2,
      affectedProducts: [],
    }),
    false
  );

  // Empty or mismatched list blocks destructive deletion
  assert.equal(
    canStartCascadeDelete({
      loading: false,
      productsLoaded: true,
      productCount: 2,
      affectedProducts: [{ id: 'p1', name: 'Only One' }],
    }),
    false
  );

  // Missing RPC blocks destructive deletion
  assert.equal(
    canStartCascadeDelete({
      loading: false,
      productsLoaded: true,
      rpcAvailable: false,
      productCount: 2,
      affectedProducts: [
        { id: 'p1', name: 'Sensor A' },
        { id: 'p2', name: 'Sensor B' },
      ],
    }),
    false
  );

  // Successful retrieval with matching products and available RPC enables the flow
  assert.equal(
    canStartCascadeDelete({
      loading: false,
      productsLoaded: true,
      rpcAvailable: true,
      productCount: 2,
      affectedProducts: [
        { id: 'p1', name: 'Sensor A' },
        { id: 'p2', name: 'Sensor B' },
      ],
    }),
    true
  );
});

test('checkCascadeDeleteRpcAvailable classifies all four probe outcomes and fails closed', async () => {
  // 1. Missing RPC (PGRST202 / 42883)
  const pgrst202 = await checkCascadeDeleteRpcAvailable({
    rpc: async () => ({ error: { code: 'PGRST202', message: 'not found' } }),
  });
  assert.equal(pgrst202.available, false);
  assert.equal(pgrst202.status, 'missing_rpc');
  assert.match(pgrst202.message, /migration has not been applied/i);

  const sql42883 = await checkCascadeDeleteRpcAvailable({
    rpc: async () => ({ error: { code: '42883', message: 'undefined_function' } }),
  });
  assert.equal(sql42883.available, false);
  assert.equal(sql42883.status, 'missing_rpc');

  // 2. Unauthorized (42501) — must NOT be misclassified as missing migration
  const unauth = await checkCascadeDeleteRpcAvailable({
    rpc: async () => ({ error: { code: '42501', message: 'permission denied' } }),
  });
  assert.equal(unauth.available, false);
  assert.equal(unauth.status, 'unauthorized');
  assert.match(unauth.message, /administrator privileges/i);
  assert.doesNotMatch(unauth.message, /migration/i);

  // 3. Unverified (missing client, null error, unexpected error, or thrown exception)
  for (const probe of [
    await checkCascadeDeleteRpcAvailable(null),
    await checkCascadeDeleteRpcAvailable({ rpc: async () => ({ error: null }) }),
    await checkCascadeDeleteRpcAvailable({ rpc: async () => ({ error: { code: '500', message: 'gateway error' } }) }),
    await checkCascadeDeleteRpcAvailable({ rpc: async () => { throw new Error('network timeout'); } }),
  ]) {
    assert.equal(probe.available, false);
    assert.equal(probe.status, 'unverified');
    assert.match(probe.message, /could not be verified/i);
  }

  // 4. Available (expected 22023 null-argument validation)
  const ok = await checkCascadeDeleteRpcAvailable({
    rpc: async () => ({ error: { code: '22023', message: 'Category ID is required.' } }),
  });
  assert.equal(ok.available, true);
  assert.equal(ok.status, 'available');
  assert.equal(ok.message, '');

  const missingRes = await deleteCategoryWithProducts(
    { rpc: async () => ({ data: null, error: { code: 'PGRST202', message: 'not found' } }) },
    'cat-1'
  );
  assert.equal(missingRes.rpcUnavailable, true);
  assert.match(missingRes.error, /migration/i);
});

test('AdminCategoriesPage discloses variants/reviews cascade, preserves reassignment/deactivation, and guards duplicate submits', () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const pageSrc = fs.readFileSync(
    path.resolve(testDir, '../src/pages/admin/AdminCategoriesPage.jsx'),
    'utf8'
  );

  // Finding 1: variants & reviews explicitly disclosed; order history & customization requests never deleted
  assert.match(pageSrc, /product variants[\s\S]*product reviews/i);
  assert.match(pageSrc, /Order history and customization\s+requests are never deleted/i);
  assert.match(pageSrc, /Permanently Delete Category, Products, Variants & Reviews/);

  // Finding 2: fail-closed loading & error handling in openDeleteModal
  assert.match(pageSrc, /loadingProducts:\s*true,\s*productsLoaded:\s*false/);
  assert.match(pageSrc, /Failed to load assigned products\./);

  // Modal has exactly two substantive deletion options (Reassign & Delete, Permanent Delete) and no Deactivate option
  const modalSection = pageSrc.slice(
    pageSrc.indexOf('function DeleteCategoryModal('),
    pageSrc.indexOf('// ── Admin Categories Page')
  );
  assert.match(modalSection, /Reassign \{productCount\} \{productCount === 1 \? 'Product' : 'Products'\} &amp; Delete Category/);
  assert.match(modalSection, /Delete Category &amp; All Assigned Products/);
  assert.doesNotMatch(modalSection, /Deactivate Category Instead|onDeactivateInstead|Option [123]:/);

  // Table-level Activate/Deactivate toggle and duplicate-submit protection preserved
  assert.match(pageSrc, /handleToggleActive/);
  assert.match(pageSrc, /deleteInFlightRef\.current/);

  // Duplicate product name disambiguation, RPC unavailable notice, and fresh acknowledgement reset
  assert.match(pageSrc, /AffectedProductsList/);
  assert.match(pageSrc, /p\.slug \|\| p\.id/);
  assert.match(pageSrc, /rpcMessage \|\| 'Permanent deletion is disabled because database function availability could not be verified\.'/);
  assert.match(pageSrc, /setCascadeAcknowledged\(false\)/);
});
