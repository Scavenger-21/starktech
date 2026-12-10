import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugifyCategory,
  validateCategoryInput,
  formatCategoryError,
  buildCategoryProductCounts,
  canDeleteCategoryDirectly,
  getReassignmentTargets,
  resolveReassignmentTargetId,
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
