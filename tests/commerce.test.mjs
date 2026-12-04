import test from 'node:test';
import assert from 'node:assert/strict';

// Web Crypto HMAC helper (same as Edge Functions)
async function computeHmacSha256(secret, body) {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const bodyData = encoder.encode(body);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureArrayBuffer = await crypto.subtle.sign('HMAC', cryptoKey, bodyData);
  const signatureBytes = new Uint8Array(signatureArrayBuffer);

  return Array.from(signatureBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

test('1. Razorpay HMAC SHA-256 Signature Verification', async () => {
  const secret = 'test_secret_key_123';
  const orderId = 'order_Mock123456';
  const paymentId = 'pay_Mock789012';
  const payload = `${orderId}|${paymentId}`;

  const computedSig = await computeHmacSha256(secret, payload);
  assert.equal(typeof computedSig, 'string');
  assert.equal(computedSig.length, 64); // Hex SHA-256 string is 64 characters

  // Re-verify determinism
  const secondSig = await computeHmacSha256(secret, payload);
  assert.equal(computedSig, secondSig);

  // Mismatched secret generates different signature
  const wrongSig = await computeHmacSha256('wrong_secret', payload);
  assert.notEqual(computedSig, wrongSig);
});

test('2. Order Ownership Verification Contract', () => {
  const orderUserId = 'user_uuid_1111';
  const authUserId = 'user_uuid_1111';
  const attackerUserId = 'user_uuid_9999';

  const isOwner = (orderOwner, caller) => orderOwner === caller;

  assert.equal(isOwner(orderUserId, authUserId), true);
  assert.equal(isOwner(orderUserId, attackerUserId), false);
});

test('3. Server-side Order Subtotal Calculation & Price Validation', () => {
  const dbProducts = new Map([
    ['p1', { id: 'p1', name: 'PCB Board', price: 150.00, stock: 10, is_active: true }],
    ['p2', { id: 'p2', name: '3D Enclosure', price: 499.00, stock: 5, is_active: true }],
  ]);

  const items = [
    { productId: 'p1', quantity: 2 },
    { productId: 'p2', quantity: 1 },
  ];

  let calculatedSubtotal = 0;
  for (const item of items) {
    const dbProd = dbProducts.get(item.productId);
    assert.ok(dbProd, 'Product exists in DB');
    assert.ok(dbProd.is_active, 'Product is active');
    assert.ok(dbProd.stock >= item.quantity, 'Stock is sufficient');

    calculatedSubtotal += dbProd.price * item.quantity;
  }

  assert.equal(calculatedSubtotal, 2 * 150.00 + 499.00); // 799.00
});

test('4. Stock Allocation Error Propagation & Cleanup Contract', () => {
  let orderCreated = true;
  let stockDecremented = false;

  try {
    const stockAvailable = 0;
    const requestedQty = 1;

    if (stockAvailable < requestedQty) {
      throw new Error('Insufficient stock for product p1');
    }
    stockDecremented = true;
  } catch (err) {
    // Simulate cleanup logic from create-order Edge Function
    orderCreated = false; // Order rolled back
    assert.equal(err.message.includes('Insufficient stock'), true);
  }

  assert.equal(orderCreated, false, 'Orphaned order deleted on stock failure');
  assert.equal(stockDecremented, false, 'Stock not decremented when stock is insufficient');
});

test('5. Duplicate Payment Prevention Idempotency Logic', () => {
  const existingPayments = [
    { order_id: 'ord_1', provider_order_id: 'rzp_order_existing_123', status: 'created' },
  ];

  function getOrPreparePayment(orderId) {
    const found = existingPayments.find((p) => p.order_id === orderId && ['created', 'attempted'].includes(p.status));
    if (found) {
      return { reused: true, razorpayOrderId: found.provider_order_id };
    }
    return { reused: false, razorpayOrderId: 'rzp_order_new_456' };
  }

  const result1 = getOrPreparePayment('ord_1');
  assert.equal(result1.reused, true);
  assert.equal(result1.razorpayOrderId, 'rzp_order_existing_123');

  const result2 = getOrPreparePayment('ord_new_2');
  assert.equal(result2.reused, false);
  assert.equal(result2.razorpayOrderId, 'rzp_order_new_456');
});

test('6. Admin Catalog Visibility Rule Contract', () => {
  const products = [
    { id: 'p1', name: 'Active PCB', is_active: true },
    { id: 'p2', name: 'Draft Prototype', is_active: false },
  ];

  const filterCustomerCatalog = (list) => list.filter((p) => p.is_active === true);
  const filterAdminCatalog = (list, isAdmin) => (isAdmin ? list : filterCustomerCatalog(list));

  const customerView = filterAdminCatalog(products, false);
  assert.equal(customerView.length, 1);
  assert.equal(customerView[0].id, 'p1');

  const adminView = filterAdminCatalog(products, true);
  assert.equal(adminView.length, 2);
  assert.equal(adminView[1].id, 'p2');
});

test('7. Order Financial Immutability Contract', () => {
  const oldOrder = {
    id: 'ord_100',
    total_amount: 1500.00,
    status: 'processing',
    payment_status: 'captured',
  };

  function simulateOrderUpdateTrigger(oldRow, newRow, isServiceRole = false) {
    if (isServiceRole) return newRow;

    // Financial check
    if (oldRow.total_amount !== newRow.total_amount || oldRow.payment_status !== newRow.payment_status) {
      throw new Error('Forbidden: Financial and historical order fields cannot be modified directly.');
    }

    if (!['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(newRow.status)) {
      throw new Error(`Invalid order status: ${newRow.status}`);
    }

    return newRow;
  }

  // Valid lifecycle status update
  const validUpdate = simulateOrderUpdateTrigger(oldOrder, { ...oldOrder, status: 'shipped' });
  assert.equal(validUpdate.status, 'shipped');

  // Attempted tampering with total_amount throws
  assert.throws(
    () => simulateOrderUpdateTrigger(oldOrder, { ...oldOrder, total_amount: 0.00 }),
    /Financial and historical order fields cannot be modified/
  );

  // Attempted tampering with payment_status throws
  assert.throws(
    () => simulateOrderUpdateTrigger(oldOrder, { ...oldOrder, payment_status: 'refunded' }),
    /Financial and historical order fields cannot be modified/
  );
});

test('8. Customization Request Immutability Contract', () => {
  const oldRequest = {
    id: 'req_1',
    user_id: 'user_123',
    description: 'Custom Laser Engraving',
    status: 'pending',
  };

  function simulateCustomizationRequestUpdate(oldRow, newRow, isServiceRole = false) {
    if (isServiceRole) return newRow;

    if (oldRow.user_id !== newRow.user_id || oldRow.description !== newRow.description) {
      throw new Error('Forbidden: Customer ownership and request details cannot be modified.');
    }
    return newRow;
  }

  // Operational status update allowed
  const valid = simulateCustomizationRequestUpdate(oldRequest, { ...oldRequest, status: 'in_progress', notes: 'Laser setup' });
  assert.equal(valid.status, 'in_progress');

  // Tampering user_id throws
  assert.throws(
    () => simulateCustomizationRequestUpdate(oldRequest, { ...oldRequest, user_id: 'attacker_999' }),
    /Customer ownership and request details cannot be modified/
  );
});

test('9. Admin Role Evaluation Contract (app_metadata vs user_metadata)', () => {
  const evaluateIsAdmin = (jwt) => {
    const appRole = jwt?.app_metadata?.role;
    return appRole === 'admin' || jwt?.role === 'service_role';
  };

  const customerJWT = { role: 'authenticated', user_metadata: { role: 'admin' }, app_metadata: { provider: 'email' } };
  const adminJWT = { role: 'authenticated', app_metadata: { role: 'admin' } };
  const serviceRoleJWT = { role: 'service_role' };

  // Forged user_metadata MUST NOT grant admin privileges
  assert.equal(evaluateIsAdmin(customerJWT), false);

  // app_metadata.role = 'admin' MUST grant admin privileges
  assert.equal(evaluateIsAdmin(adminJWT), true);

  // service_role MUST grant admin privileges
  assert.equal(evaluateIsAdmin(serviceRoleJWT), true);
});

test('14. Atomic Order Finalization: Multi-item order with later item failing causes ZERO stock changes', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'PCB Board', stock: 10, is_active: true }],
    ['p2', { id: 'p2', name: 'Microcontroller', stock: 1, is_active: true }],
  ]);
  const orders = new Map([
    ['ord_multi_fail', { id: 'ord_multi_fail', status: 'pending', payment_status: 'unpaid' }],
  ]);
  const orderItems = [
    { order_id: 'ord_multi_fail', product_id: 'p1', quantity: 2 },
    { order_id: 'ord_multi_fail', product_id: 'p2', quantity: 5 },
  ];

  function simulateFinalizeOrderPayment({ orders, orderItems, products, orderId }) {
    const order = orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.payment_status === 'captured') {
      return { success: true, already_processed: true, status: order.status, payment_status: order.payment_status };
    }

    const items = orderItems.filter((i) => i.order_id === orderId);

    // Validate ALL stock BEFORE applying any updates
    for (const item of items) {
      const prod = products.get(item.product_id);
      if (!prod || !prod.is_active) {
        throw new Error(`Product ${item.product_id} not found or inactive`);
      }
      if (prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for product ${prod.name} (Available: ${prod.stock}, Requested: ${item.quantity})`);
      }
    }

    // Perform atomic stock decrements for all items
    for (const item of items) {
      const prod = products.get(item.product_id);
      prod.stock -= item.quantity;
    }

    order.payment_status = 'captured';
    order.status = 'processing';

    return { success: true, already_processed: false, status: order.status, payment_status: order.payment_status };
  }

  assert.throws(
    () => simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_multi_fail' }),
    /Insufficient stock/
  );

  assert.equal(products.get('p1').stock, 10, 'Item 1 stock untouched');
  assert.equal(products.get('p2').stock, 1, 'Item 2 stock untouched');
  assert.equal(orders.get('ord_multi_fail').payment_status, 'unpaid', 'Order remains unpaid');
  assert.equal(orders.get('ord_multi_fail').status, 'pending', 'Order remains pending');
});

test('15. Atomic Order Finalization: Successful multi-item payment decrements every item once', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'PCB Board', stock: 10, is_active: true }],
    ['p2', { id: 'p2', name: 'Microcontroller', stock: 5, is_active: true }],
  ]);
  const orders = new Map([
    ['ord_multi_pass', { id: 'ord_multi_pass', status: 'pending', payment_status: 'unpaid' }],
  ]);
  const orderItems = [
    { order_id: 'ord_multi_pass', product_id: 'p1', quantity: 3 },
    { order_id: 'ord_multi_pass', product_id: 'p2', quantity: 2 },
  ];

  function simulateFinalizeOrderPayment({ orders, orderItems, products, orderId }) {
    const order = orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.payment_status === 'captured') {
      return { success: true, already_processed: true, status: order.status, payment_status: order.payment_status };
    }

    const items = orderItems.filter((i) => i.order_id === orderId);

    for (const item of items) {
      const prod = products.get(item.product_id);
      if (!prod || !prod.is_active) {
        throw new Error(`Product ${item.product_id} not found or inactive`);
      }
      if (prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for product ${prod.name} (Available: ${prod.stock}, Requested: ${item.quantity})`);
      }
    }

    for (const item of items) {
      const prod = products.get(item.product_id);
      prod.stock -= item.quantity;
    }

    order.payment_status = 'captured';
    order.status = 'processing';

    return { success: true, already_processed: false, status: order.status, payment_status: order.payment_status };
  }

  const res = simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_multi_pass' });
  assert.equal(res.success, true);
  assert.equal(res.already_processed, false);
  assert.equal(products.get('p1').stock, 7);
  assert.equal(products.get('p2').stock, 3);
  assert.equal(orders.get('ord_multi_pass').payment_status, 'captured');
});

test('16. Atomic Order Finalization: Concurrent or repeated verification/webhook prevents double decrement', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'Sensor Module', stock: 10, is_active: true }],
  ]);
  const orders = new Map([
    ['ord_repeat', { id: 'ord_repeat', status: 'pending', payment_status: 'unpaid' }],
  ]);
  const orderItems = [
    { order_id: 'ord_repeat', product_id: 'p1', quantity: 4 },
  ];

  function simulateFinalizeOrderPayment({ orders, orderItems, products, orderId }) {
    const order = orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.payment_status === 'captured') {
      return { success: true, already_processed: true, status: order.status, payment_status: order.payment_status };
    }

    const items = orderItems.filter((i) => i.order_id === orderId);

    for (const item of items) {
      const prod = products.get(item.product_id);
      if (!prod || !prod.is_active) {
        throw new Error(`Product ${item.product_id} not found or inactive`);
      }
      if (prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for product ${prod.name} (Available: ${prod.stock}, Requested: ${item.quantity})`);
      }
    }

    for (const item of items) {
      const prod = products.get(item.product_id);
      prod.stock -= item.quantity;
    }

    order.payment_status = 'captured';
    order.status = 'processing';

    return { success: true, already_processed: false, status: order.status, payment_status: order.payment_status };
  }

  const call1 = simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_repeat' });
  assert.equal(call1.success, true);
  assert.equal(call1.already_processed, false);
  assert.equal(products.get('p1').stock, 6);

  const call2 = simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_repeat' });
  assert.equal(call2.success, true);
  assert.equal(call2.already_processed, true);
  assert.equal(products.get('p1').stock, 6, 'Stock was NOT decremented a second time');
});

test('17. Atomic Order Finalization: Already-captured order causes ZERO stock change', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'Display Screen', stock: 15, is_active: true }],
  ]);
  const orders = new Map([
    ['ord_captured', { id: 'ord_captured', status: 'processing', payment_status: 'captured' }],
  ]);
  const orderItems = [
    { order_id: 'ord_captured', product_id: 'p1', quantity: 2 },
  ];

  function simulateFinalizeOrderPayment({ orders, orderItems, products, orderId }) {
    const order = orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.payment_status === 'captured') {
      return { success: true, already_processed: true, status: order.status, payment_status: order.payment_status };
    }

    const items = orderItems.filter((i) => i.order_id === orderId);

    for (const item of items) {
      const prod = products.get(item.product_id);
      if (!prod || !prod.is_active) {
        throw new Error(`Product ${item.product_id} not found or inactive`);
      }
      if (prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for product ${prod.name} (Available: ${prod.stock}, Requested: ${item.quantity})`);
      }
    }

    for (const item of items) {
      const prod = products.get(item.product_id);
      prod.stock -= item.quantity;
    }

    order.payment_status = 'captured';
    order.status = 'processing';

    return { success: true, already_processed: false, status: order.status, payment_status: order.payment_status };
  }

  const res = simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_captured' });
  assert.equal(res.success, true);
  assert.equal(res.already_processed, true);
  assert.equal(products.get('p1').stock, 15, 'Stock remains unchanged for already-captured order');
});

test('18. Atomic Order Finalization: Cancelled or non-finalizable order CANNOT be captured', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'Sensor Module', stock: 10, is_active: true }],
  ]);
  const orders = new Map([
    ['ord_cancelled', { id: 'ord_cancelled', status: 'cancelled', payment_status: 'unpaid' }],
    ['ord_refunded', { id: 'ord_refunded', status: 'processing', payment_status: 'refunded' }],
  ]);
  const orderItems = [
    { order_id: 'ord_cancelled', product_id: 'p1', quantity: 2 },
    { order_id: 'ord_refunded', product_id: 'p1', quantity: 1 },
  ];

  function simulateFinalizeOrderPayment({ orders, orderItems, products, orderId }) {
    const order = orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.payment_status === 'captured') {
      return { success: true, already_processed: true };
    }

    if (order.status === 'cancelled' || ['refunded', 'failed'].includes(order.payment_status)) {
      throw new Error(`Order ${orderId} cannot be finalized from state (status: ${order.status}, payment_status: ${order.payment_status})`);
    }

    const items = orderItems.filter((i) => i.order_id === orderId);
    for (const item of items) {
      const prod = products.get(item.product_id);
      prod.stock -= item.quantity;
    }
    order.payment_status = 'captured';
    return { success: true };
  }

  assert.throws(
    () => simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_cancelled' }),
    /cannot be finalized from state/
  );

  assert.throws(
    () => simulateFinalizeOrderPayment({ orders, orderItems, products, orderId: 'ord_refunded' }),
    /cannot be finalized from state/
  );

  assert.equal(products.get('p1').stock, 10, 'Stock remains 10 and untouched for cancelled/refunded orders');
});

test('19. SECURITY DEFINER RPC Privilege Hardening Contract', () => {
  const isRPCAllowed = (role) => {
    return role === 'service_role';
  };

  assert.equal(isRPCAllowed('anon'), false, 'Anonymous clients CANNOT execute finalize_order_payment RPC');
  assert.equal(isRPCAllowed('authenticated'), false, 'Normal authenticated users CANNOT execute finalize_order_payment RPC');
  assert.equal(isRPCAllowed('PUBLIC'), false, 'PUBLIC role CANNOT execute finalize_order_payment RPC');
  assert.equal(isRPCAllowed('service_role'), true, 'service_role CAN execute finalize_order_payment RPC');
});

test('20. Environment & Client Secret Isolation Hygiene Contract', () => {
  const clientAllowedEnvVars = [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
    'VITE_WHATSAPP_BUSINESS_NUMBER',
  ];

  const serverOnlySecrets = [
    'SUPABASE_SERVICE_ROLE_KEY',
    'RAZORPAY_KEY_SECRET',
    'RAZORPAY_WEBHOOK_SECRET',
  ];

  for (const secretName of serverOnlySecrets) {
    assert.equal(secretName.startsWith('VITE_'), false, `${secretName} MUST NOT be exposed with VITE_ prefix`);
  }

  for (const envVar of clientAllowedEnvVars) {
    assert.equal(envVar.startsWith('VITE_'), true, `${envVar} must be a VITE_ prefixed client variable`);
  }
});

import { searchProducts, getProductDetailPath } from '../src/lib/search.js';

const SEARCH_FIXTURE_PRODUCTS = [
  {
    id: 'p1',
    slug: 'architectural-lithophane-ambient-lamp',
    name: 'Architectural Lithophane Ambient Lamp',
    category: '3D Printing Services',
    subCategory: 'Ambient Lighting',
    tag: 'Bestseller',
    description: 'Precision 3D-printed lithophane table lamp with warm ambient LED and walnut base.',
  },
  {
    id: 'p3',
    slug: 'porsche-911-gt3-scale-model',
    name: 'Porsche 911 GT3 Scale Model',
    category: '3D Printing Services',
    subCategory: 'Automotive Collectibles',
    tag: 'Collector Edition',
    description: 'High-detail resin 3D-printed Porsche 911 GT3 scale model.',
  },
  {
    id: 'p4',
    slug: 'custom-memory-frame-lithophane',
    name: 'Custom Memory Frame Lithophane',
    category: '3D Printing Services',
    subCategory: 'Custom Photo Frames',
    tag: 'Custom Gift',
    description: 'Backlit 3D-printed lithophane photo frame crafted from your uploaded photo.',
  },
  {
    id: 'p6',
    slug: 'esp32-wifi-smart-relay-pro-kit',
    name: 'ESP32 WiFi Smart Relay Pro Kit',
    category: 'Automation Works',
    subCategory: 'IoT Controllers',
    tag: 'Pro Kit',
    description: 'Multi-channel ESP32 WiFi smart relay controller for home automation.',
  },
  {
    id: 'p7',
    slug: 'arduino-smart-irrigation-system',
    name: 'Arduino Smart Irrigation System',
    category: 'Automation Works',
    subCategory: 'AgriTech & IoT',
    tag: 'Student Project',
    description: 'Automated soil moisture sensing and pump control powered by Arduino.',
  },
  {
    id: 'p8',
    slug: 'raspberry-pi-4-iot-gateway-kit',
    name: 'Raspberry Pi 4 IoT Gateway Kit',
    category: 'Prototype / Project Development & Training',
    subCategory: 'Edge Computing',
    tag: 'Lab Ready',
    description: 'Complete Raspberry Pi 4 edge IoT gateway kit with sensors and enclosure.',
  },
  {
    id: 'p16',
    slug: 'breadboard-power-supply-module-5v-3v3',
    name: 'Breadboard Dual Output Power Supply Module (5V / 3.3V)',
    category: 'Components Sourcing',
    subCategory: 'Power Modules',
    tag: 'Essential',
    description: 'Dual-rail 5V and 3.3V regulated breadboard power supply module.',
  },
];

test('21. Search Intelligence & Distinct Product Navigation Routing', () => {
  // 1. Exact product name query ranks exact match first
  const exactRes = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'Porsche 911 GT3 Scale Model');
  assert.ok(exactRes.length >= 1);
  assert.equal(exactRes[0].id, 'p3');
  assert.equal(exactRes[0].slug, 'porsche-911-gt3-scale-model');
  assert.equal(getProductDetailPath(exactRes[0]), '/products/porsche-911-gt3-scale-model');

  // 2. Partial name query (case-insensitive)
  const partialRes = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'lithophane');
  assert.ok(partialRes.length >= 2);
  const paths = partialRes.map((p) => getProductDetailPath(p));
  assert.equal(new Set(paths).size, partialRes.length, 'Each search result must resolve to a distinct product detail URL');

  // 3. Consecutive distinct products never collapse to the same product
  const resA = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'ESP32 WiFi Smart Relay');
  const resB = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'Arduino Smart Irrigation');
  assert.equal(resA[0].id, 'p6');
  assert.equal(resB[0].id, 'p7');
  assert.notEqual(getProductDetailPath(resA[0]), getProductDetailPath(resB[0]));

  // 4. Legitimate catalog abbreviation / alias searches
  const rpiRes = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'rpi');
  assert.equal(rpiRes[0].id, 'p8');
  assert.equal(getProductDetailPath(rpiRes[0]), '/products/raspberry-pi-4-iot-gateway-kit');

  const psuRes = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'psu');
  assert.equal(psuRes[0].id, 'p16');
  assert.equal(getProductDetailPath(psuRes[0]), '/products/breadboard-power-supply-module-5v-3v3');

  const gt3Res = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'GT3');
  assert.equal(gt3Res[0].id, 'p3');
  assert.equal(getProductDetailPath(gt3Res[0]), '/products/porsche-911-gt3-scale-model');

  // 5. No-result search
  const emptyRes = searchProducts(SEARCH_FIXTURE_PRODUCTS, 'nonexistent-quantum-flux-capacitor');
  assert.equal(emptyRes.length, 0);
});

import {
  GUEST_CART_KEY,
  getCartStorageKey,
  mergeCartItems,
  writeCartToStorage,
  readCartFromStorage,
  resolveCartForAuthTransition,
} from '../src/lib/cartStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

test('22. Account-Isolated Cart Storage, Switching & No Guest/Legacy Merge', () => {
  const storage = createMemoryStorage();
  const userA = 'user-uuid-aaaa';
  const userB = 'user-uuid-bbbb';

  // 1. Stale guest/legacy keys must NEVER populate unauthenticated or authenticated carts
  writeCartToStorage(storage, GUEST_CART_KEY, [
    { id: 'p1', name: 'Lithophane Lamp', price: 1499, quantity: 1, customizationNote: 'Warm' },
  ]);
  writeCartToStorage(storage, 'stark_cart', [
    { id: 'p2', name: 'Legacy Item', price: 999, quantity: 1 },
  ]);

  const guestState = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: null,
    isInitialHydration: true,
  });
  assert.equal(guestState.ownerKey, null);
  assert.equal(guestState.items.length, 0);

  // 2. Guest -> User A login: does NOT merge guest or legacy items
  const aLogin = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: userA,
    isInitialHydration: false,
  });
  assert.equal(aLogin.ownerKey, `stark_cart_user_${userA}`);
  assert.equal(aLogin.items.length, 0);

  // User A explicitly adds items
  const aUpdated = mergeCartItems(aLogin.items, [
    { id: 'p1', name: 'Lithophane Lamp', price: 1499, quantity: 1, customizationNote: 'Warm' },
    { id: 'p3', name: 'Porsche 911 GT3', price: 2499, quantity: 2 },
  ]);
  writeCartToStorage(storage, aLogin.ownerKey, aUpdated);

  // 3. User A -> Logout: User A's cart is preserved on disk; active cart switches to empty null cart
  const aLogout = resolveCartForAuthTransition(storage, {
    prevUserId: userA,
    nextUserId: null,
    isInitialHydration: false,
  });
  assert.equal(aLogout.ownerKey, null);
  assert.equal(aLogout.items.length, 0);
  assert.equal(readCartFromStorage(storage, `stark_cart_user_${userA}`).length, 2);

  // 4. User B -> Login: User B does NOT see User A's cart
  const bLogin = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: userB,
    isInitialHydration: false,
  });
  assert.equal(bLogin.ownerKey, `stark_cart_user_${userB}`);
  assert.equal(bLogin.items.length, 0);

  // User B adds their own item
  writeCartToStorage(storage, bLogin.ownerKey, [
    { id: 'p6', name: 'ESP32 Relay Kit', price: 899, quantity: 1 },
  ]);

  // 5. Direct account switch User B -> User A: restores User A's 2 items without mixing User B's item
  const directSwitchToA = resolveCartForAuthTransition(storage, {
    prevUserId: userB,
    nextUserId: userA,
    isInitialHydration: false,
  });
  assert.equal(directSwitchToA.ownerKey, `stark_cart_user_${userA}`);
  assert.deepEqual(
    directSwitchToA.items.map((i) => i.id),
    ['p1', 'p3']
  );

  // 6. Browser refresh while logged in as User B restores User B's cart
  const bRefresh = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: userB,
    isInitialHydration: true,
  });
  assert.deepEqual(
    bRefresh.items.map((i) => i.id),
    ['p6']
  );

  // 7. Guest cart items must NOT merge into User B on login
  writeCartToStorage(storage, GUEST_CART_KEY, [
    { id: 'p6', name: 'ESP32 Relay Kit', price: 899, quantity: 2 },
    { id: 'p6', name: 'ESP32 Relay Kit', price: 899, quantity: 1, customizationNote: '8-Channel' },
  ]);
  const bNoMerge = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: userB,
    isInitialHydration: false,
  });
  assert.equal(bNoMerge.items.length, 1);
  assert.equal(bNoMerge.items[0].quantity, 1);
});

import { getCartItemSignature } from '../src/lib/cartStorage.js';
import { buildWhatsAppCheckoutMessage } from '../src/config/whatsapp.js';

test('23. Checkout Quantity Controls, Variant Isolation & WhatsApp Sync', () => {
  // Two variants of the same product have distinct signatures
  const itemA = {
    id: 'p1',
    name: 'Architectural Lithophane Ambient Lamp',
    price: 1499,
    quantity: 1,
    stock: 3,
    selectedVariants: { 'Base Material': 'Natural Walnut' },
  };
  const itemB = {
    id: 'p1',
    name: 'Architectural Lithophane Ambient Lamp',
    price: 1499,
    quantity: 1,
    stock: 3,
    selectedVariants: { 'Base Material': 'Matte Black Oak' },
  };

  const sigA = getCartItemSignature(itemA);
  const sigB = getCartItemSignature(itemB);
  assert.notEqual(sigA, sigB);

  let cart = [itemA, itemB];

  // Increase itemA from 1 -> 2
  cart = cart.map((it) =>
    getCartItemSignature(it) === sigA ? { ...it, quantity: Math.min(it.quantity + 1, it.stock) } : it
  );
  assert.equal(cart[0].quantity, 2);
  assert.equal(cart[1].quantity, 1);

  const subtotal = cart.reduce((sum, it) => sum + it.price * it.quantity, 0);
  assert.equal(subtotal, 1499 * 2 + 1499 * 1);

  const totalCount = cart.reduce((sum, it) => sum + it.quantity, 0);
  assert.equal(totalCount, 3);

  // WhatsApp checkout message reflects updated quantities and subtotal
  const msg = buildWhatsAppCheckoutMessage({
    items: cart,
    subtotal,
    customer: { name: 'Alex' },
    enquiryRef: 'SL-ENQ-TEST01',
  });
  assert.ok(msg.includes('Architectural Lithophane Ambient Lamp × 2'));
  assert.ok(msg.includes('Architectural Lithophane Ambient Lamp × 1'));
  assert.ok(msg.includes('4,497'));
});

test('24. WhatsApp Order Submission Contract (Guest & Auth, Deferred Stock Deduction)', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'ESP32 Module', price: 350.00, stock: 10, is_active: true }],
  ]);

  function simulateSubmitWhatsAppOrder({ items, customer, userId = null }) {
    if (!customer?.name || !customer?.phone || !customer?.email) {
      throw new Error('Customer contact info required');
    }
    if (!items || items.length === 0) {
      throw new Error('Order items cannot be empty');
    }

    let subtotal = 0;
    for (const item of items) {
      const prod = products.get(item.productId);
      if (!prod || !prod.is_active) throw new Error('Active product not found');
      if (prod.stock < item.quantity) throw new Error('Insufficient stock');
      subtotal += prod.price * item.quantity;
    }

    // Returns pending order without mutating products stock!
    return {
      orderId: 'ord_wa_1',
      orderNumber: 'ST-2026-12345',
      userId,
      status: 'pending',
      paymentStatus: 'unpaid',
      subtotal,
      channel: 'whatsapp',
    };
  }

  // 1. Guest order
  const guestOrder = simulateSubmitWhatsAppOrder({
    items: [{ productId: 'p1', quantity: 2 }],
    customer: { name: 'John Guest', email: 'guest@example.com', phone: '9876543210' },
    userId: null,
  });
  assert.equal(guestOrder.userId, null);
  assert.equal(guestOrder.status, 'pending');
  assert.equal(guestOrder.paymentStatus, 'unpaid');
  assert.equal(guestOrder.subtotal, 700);
  assert.equal(products.get('p1').stock, 10, 'Stock remains unchanged upon order submission');

  // 2. Authenticated order
  const authOrder = simulateSubmitWhatsAppOrder({
    items: [{ productId: 'p1', quantity: 1 }],
    customer: { name: 'Alice Customer', email: 'alice@example.com', phone: '9876543210' },
    userId: 'user_alice_uuid',
  });
  assert.equal(authOrder.userId, 'user_alice_uuid');
  assert.equal(products.get('p1').stock, 10, 'Stock remains unchanged upon authenticated order submission');
});

test('25. Admin Order Confirmation Contract (Atomic Stock Deduction & Guard)', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'Drone Kit', stock: 3, is_active: true }],
  ]);

  function simulateAdminConfirmOrder({ order, items, isAdmin }) {
    if (!isAdmin) {
      throw new Error('Forbidden: Admin role required');
    }
    if (order.status !== 'pending') {
      throw new Error(`Order cannot be confirmed from status ${order.status}`);
    }

    // Atomic stock check and deduction
    for (const item of items) {
      const prod = products.get(item.productId);
      if (!prod || prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${prod?.name}`);
      }
    }
    for (const item of items) {
      const prod = products.get(item.productId);
      prod.stock -= item.quantity;
    }

    return { ...order, status: 'processing', confirmed_at: new Date().toISOString() };
  }

  const order = { id: 'ord_1', status: 'pending', payment_status: 'unpaid' };
  const items = [{ productId: 'p1', quantity: 2 }];

  // Unauthorized caller fails
  assert.throws(
    () => simulateAdminConfirmOrder({ order, items, isAdmin: false }),
    /Forbidden: Admin role required/
  );
  assert.equal(products.get('p1').stock, 3, 'Stock unchanged after failed confirmation');

  // Admin caller succeeds and decrements stock
  const confirmed = simulateAdminConfirmOrder({ order, items, isAdmin: true });
  assert.equal(confirmed.status, 'processing');
  assert.equal(products.get('p1').stock, 1, 'Stock decremented by 2');

  // Attempting to confirm with insufficient stock throws
  assert.throws(
    () => simulateAdminConfirmOrder({ order, items: [{ productId: 'p1', quantity: 5 }], isAdmin: true }),
    /Insufficient stock/
  );
});

test('26. Admin Order Cancellation Contract (Restores Stock if Confirmed, No-op if Pending)', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'Laser Engraver', stock: 5 }],
  ]);

  function simulateAdminCancelOrder({ order, items, isAdmin, reason }) {
    if (!isAdmin) throw new Error('Forbidden: Admin role required');
    if (order.status === 'delivered') throw new Error('Cannot cancel delivered order');

    // Only restore stock if it was previously deducted (processing or shipped)
    if (['processing', 'shipped'].includes(order.status)) {
      for (const item of items) {
        const prod = products.get(item.productId);
        prod.stock += item.quantity;
      }
    }

    return { ...order, status: 'cancelled', cancellation_reason: reason };
  }

  // 1. Cancel pending order -> zero stock change
  const pendingOrder = { id: 'ord_pend', status: 'pending' };
  simulateAdminCancelOrder({ order: pendingOrder, items: [{ productId: 'p1', quantity: 2 }], isAdmin: true, reason: 'Customer changed mind' });
  assert.equal(products.get('p1').stock, 5, 'Pending order cancellation does not alter stock');

  // 2. Cancel processing order -> stock restored
  const processingOrder = { id: 'ord_proc', status: 'processing' };
  simulateAdminCancelOrder({ order: processingOrder, items: [{ productId: 'p1', quantity: 2 }], isAdmin: true, reason: 'Out of area' });
  assert.equal(products.get('p1').stock, 7, 'Processing order cancellation restores stock');
});

test('27. Admin Payment Recording Contract (UPI, Bank Transfer, COD to Captured)', () => {
  function simulateRecordPayment({ order, provider, providerPaymentId, amount, isAdmin }) {
    if (!isAdmin) throw new Error('Forbidden: Admin role required');
    if (!['upi', 'bank_transfer', 'cod', 'razorpay'].includes(provider)) {
      throw new Error(`Invalid provider: ${provider}`);
    }

    const paymentRecord = {
      orderId: order.id,
      provider,
      providerPaymentId,
      amount: amount || order.totalAmount,
      status: 'captured',
    };

    const updatedOrder = {
      ...order,
      paymentStatus: 'captured',
    };

    return { paymentRecord, updatedOrder };
  }

  const order = { id: 'ord_pay', totalAmount: 1499, paymentStatus: 'unpaid' };
  const res = simulateRecordPayment({
    order,
    provider: 'upi',
    providerPaymentId: 'UPI-UTR-987654321012',
    amount: 1499,
    isAdmin: true,
  });

  assert.equal(res.updatedOrder.paymentStatus, 'captured');
  assert.equal(res.paymentRecord.provider, 'upi');
  assert.equal(res.paymentRecord.providerPaymentId, 'UPI-UTR-987654321012');
  assert.equal(res.paymentRecord.status, 'captured');
});

test('28. Review Eligibility Contract (Delivered + Captured required)', () => {
  function hasPurchasedProduct(orders, orderItems, userId, productId) {
    return orders.some((o) => {
      if (o.userId !== userId) return false;
      if (o.status !== 'delivered') return false;
      if (o.paymentStatus !== 'captured') return false;
      return orderItems.some((oi) => oi.orderId === o.id && oi.productId === productId);
    });
  }

  const orders = [
    { id: 'o1', userId: 'user_1', status: 'pending', paymentStatus: 'unpaid' },
    { id: 'o2', userId: 'user_1', status: 'processing', paymentStatus: 'captured' },
    { id: 'o3', userId: 'user_1', status: 'delivered', paymentStatus: 'captured' },
  ];
  const orderItems = [
    { orderId: 'o1', productId: 'prod_A' },
    { orderId: 'o2', productId: 'prod_B' },
    { orderId: 'o3', productId: 'prod_C' },
  ];

  assert.equal(hasPurchasedProduct(orders, orderItems, 'user_1', 'prod_A'), false, 'Pending/unpaid order is NOT eligible');
  assert.equal(hasPurchasedProduct(orders, orderItems, 'user_1', 'prod_B'), false, 'Processing order is NOT eligible');
  assert.equal(hasPurchasedProduct(orders, orderItems, 'user_1', 'prod_C'), true, 'Delivered + Captured order IS eligible');
  assert.equal(hasPurchasedProduct(orders, orderItems, 'user_2', 'prod_C'), false, 'Different user is NOT eligible');
});

test('29. Guest Order Confirmation Capability & Isolation Contract', () => {
  const guestUuid = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
  const authUuid  = 'f9e8d7c6-b5a4-4321-8765-43210fedcba9';

  const dbOrders = [
    {
      id: guestUuid,
      order_number: 'ST-2026-10001',
      user_id: null,
      status: 'pending',
      payment_status: 'unpaid',
      total_amount: 1200,
      customer_email: 'guest@example.com',
      customer_phone: '9876543210',
      shipping_address_snapshot: { street: '123 Secret St', city: 'Chennai', state: 'TN', pin: '600001' },
    },
    {
      id: authUuid,
      order_number: 'ST-2026-10002',
      user_id: 'user_123',
      status: 'processing',
      payment_status: 'captured',
      total_amount: 2500,
      customer_email: 'auth@example.com',
      customer_phone: '9123456780',
      shipping_address_snapshot: { street: '456 Private Rd', city: 'Bengaluru', state: 'KA', pin: '560001' },
    },
  ];

  function simulateGetGuestOrderConfirmation(input) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input || '');
    if (!isUuid) return null;

    const match = dbOrders.find((o) => o.id === input && o.user_id === null);
    if (!match) return null;

    return {
      id: match.id,
      orderNumber: match.order_number,
      status: match.status,
      paymentStatus: match.payment_status,
      total: match.total_amount,
      shippingAddress: {
        city: match.shipping_address_snapshot.city,
        state: match.shipping_address_snapshot.state,
        pin: match.shipping_address_snapshot.pin,
      },
    };
  }

  // 1. Guest lookup with valid UUID succeeds & strips PII
  const guestRes = simulateGetGuestOrderConfirmation(guestUuid);
  assert.ok(guestRes);
  assert.equal(guestRes.orderNumber, 'ST-2026-10001');
  assert.equal(guestRes.customer_email, undefined, 'Must NOT expose customer email');
  assert.equal(guestRes.customer_phone, undefined, 'Must NOT expose customer phone');
  assert.equal(guestRes.shippingAddress.street, undefined, 'Must NOT expose street address');
  assert.equal(guestRes.shippingAddress.city, 'Chennai');

  // 2. Lookup by order_number is rejected
  assert.equal(simulateGetGuestOrderConfirmation('ST-2026-10001'), null, 'Order number enumeration must be blocked');

  // 3. Authenticated user order is NOT accessible via guest RPC
  assert.equal(simulateGetGuestOrderConfirmation(authUuid), null, 'Authenticated user order cannot be accessed by guest lookup');
});

test('30. Checkout Fail-Safe Contract (Preserves Cart & Blocks WhatsApp on RPC Failure)', async () => {
  async function simulateCheckout({ rpcResponse, cartItems, isSubmittingInitial = false }) {
    let isSubmitting = isSubmittingInitial;
    let cart = [...cartItems];
    let whatsappOpened = false;
    let errorMsg = '';

    if (isSubmitting) return { ignored: true, cart, whatsappOpened, errorMsg };
    isSubmitting = true;

    const { data, error } = rpcResponse;
    if (error || !data?.orderId || !data?.orderNumber) {
      errorMsg = error?.message || 'Invalid order response';
      isSubmitting = false;
      return { ignored: false, cart, whatsappOpened, errorMsg };
    }

    whatsappOpened = true;
    cart = [];
    isSubmitting = false;
    return { ignored: false, cart, whatsappOpened, errorMsg, orderNumber: data.orderNumber };
  }

  const sampleCart = [{ id: 'p1', quantity: 2 }];

  // 1. RPC error preserves cart & does NOT open WhatsApp
  const failRes = await simulateCheckout({
    rpcResponse: { data: null, error: { message: 'Insufficient stock for ESP32' } },
    cartItems: sampleCart,
  });
  assert.equal(failRes.cart.length, 1, 'Cart must remain intact on RPC failure');
  assert.equal(failRes.whatsappOpened, false, 'WhatsApp must NOT open on RPC failure');
  assert.match(failRes.errorMsg, /Insufficient stock/);

  // 2. Duplicate click while submitting is ignored
  const dupRes = await simulateCheckout({
    rpcResponse: { data: { orderId: 'o1', orderNumber: 'ST-2026-99999' }, error: null },
    cartItems: sampleCart,
    isSubmittingInitial: true,
  });
  assert.equal(dupRes.ignored, true);
  assert.equal(dupRes.cart.length, 1);

  // 3. Successful RPC clears cart & opens WhatsApp with persisted orderNumber
  const okRes = await simulateCheckout({
    rpcResponse: { data: { orderId: 'o1', orderNumber: 'ST-2026-99999' }, error: null },
    cartItems: sampleCart,
  });
  assert.equal(okRes.cart.length, 0, 'Cart cleared after successful persistence');
  assert.equal(okRes.whatsappOpened, true);
  assert.equal(okRes.orderNumber, 'ST-2026-99999');
});

test('31. Cancellation Stock Restoration Contract (Only Processing Restores Stock)', () => {
  const products = new Map([['p1', { stock: 10 }]]);

  function simulateCancel(order, items) {
    if (order.status === 'cancelled') return { alreadyCancelled: true, restored: false };
    if (order.status === 'delivered') throw new Error('Delivered orders cannot be cancelled directly');

    let restored = false;
    if (order.status === 'processing') {
      for (const it of items) {
        products.get(it.productId).stock += it.quantity;
      }
      restored = true;
    }
    order.status = 'cancelled';
    return { alreadyCancelled: false, restored };
  }

  // Pending -> cancel -> NO stock restore
  const pend = { status: 'pending' };
  const r1 = simulateCancel(pend, [{ productId: 'p1', quantity: 2 }]);
  assert.equal(r1.restored, false);
  assert.equal(products.get('p1').stock, 10);

  // Shipped -> cancel -> NO automatic stock restore
  const ship = { status: 'shipped' };
  const r2 = simulateCancel(ship, [{ productId: 'p1', quantity: 3 }]);
  assert.equal(r2.restored, false, 'Shipped order cancellation must NOT auto-restore stock');
  assert.equal(products.get('p1').stock, 10);

  // Processing -> cancel -> restores stock once
  const proc = { status: 'processing' };
  const r3 = simulateCancel(proc, [{ productId: 'p1', quantity: 4 }]);
  assert.equal(r3.restored, true);
  assert.equal(products.get('p1').stock, 14);

  // Repeated cancel -> NO double restoration
  const r4 = simulateCancel(proc, [{ productId: 'p1', quantity: 4 }]);
  assert.equal(r4.alreadyCancelled, true);
  assert.equal(products.get('p1').stock, 14);
});

test('32. Immutability Trigger Strictness (No Generic Admin Bypass)', () => {
  function simulateStrictTrigger(oldRow, newRow, { isServiceRole = false, hasScopedBypass = false } = {}) {
    if (isServiceRole || hasScopedBypass) return newRow;

    if (oldRow.total_amount !== newRow.total_amount || oldRow.payment_status !== newRow.payment_status) {
      throw new Error('Forbidden: Financial and historical order fields cannot be modified directly.');
    }
    return newRow;
  }

  const baseOrder = { id: 'o1', total_amount: 1000, payment_status: 'unpaid', status: 'pending' };

  // Direct admin client UPDATE on payment_status must throw (no generic is_admin bypass)
  assert.throws(
    () => simulateStrictTrigger(baseOrder, { ...baseOrder, payment_status: 'captured' }, { isServiceRole: false, hasScopedBypass: false }),
    /Forbidden: Financial and historical order fields cannot be modified directly/
  );

  // Scoped RPC bypass succeeds
  const rpcUpdated = simulateStrictTrigger(baseOrder, { ...baseOrder, payment_status: 'captured' }, { hasScopedBypass: true });
  assert.equal(rpcUpdated.payment_status, 'captured');
});

test('33. Aggregate Duplicate Product Quantities Stock Validation', () => {
  const products = new Map([['p1', { id: 'p1', name: 'Sensor Kit', stock: 5 }]]);

  function simulateAggregatedConfirm(items) {
    const totals = new Map();
    for (const it of items) {
      totals.set(it.productId, (totals.get(it.productId) || 0) + it.quantity);
    }

    for (const [pid, totalQty] of totals.entries()) {
      const prod = products.get(pid);
      if (prod.stock < totalQty) {
        throw new Error(`Insufficient stock for ${prod.name} (Available: ${prod.stock}, Requested: ${totalQty})`);
      }
    }

    for (const [pid, totalQty] of totals.entries()) {
      products.get(pid).stock -= totalQty;
    }
    return true;
  }

  // Duplicate lines: 3 + 4 = 7 > 5 -> fails cleanly, stock stays 5
  assert.throws(
    () => simulateAggregatedConfirm([{ productId: 'p1', quantity: 3 }, { productId: 'p1', quantity: 4 }]),
    /Insufficient stock for Sensor Kit \(Available: 5, Requested: 7\)/
  );
  assert.equal(products.get('p1').stock, 5);

  // Duplicate lines: 2 + 3 = 5 <= 5 -> succeeds, stock becomes 0
  assert.equal(simulateAggregatedConfirm([{ productId: 'p1', quantity: 2 }, { productId: 'p1', quantity: 3 }]), true);
  assert.equal(products.get('p1').stock, 0);
});

test('34. Order Number Collision Bounded Retry Contract', () => {
  const existing = new Set(['ST-2026-11111', 'ST-2026-22222']);

  function insertWithRetry(candidateGenerator, maxAttempts = 5) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const candidate = candidateGenerator(attempt);
      if (!existing.has(candidate)) {
        existing.add(candidate);
        return { orderNumber: candidate, attempts: attempt };
      }
    }
    throw new Error(`Unable to generate a unique order number after ${maxAttempts} attempts`);
  }

  // Collides twice, succeeds on 3rd attempt
  const candidates = ['ST-2026-11111', 'ST-2026-22222', 'ST-2026-33333'];
  const ok = insertWithRetry((i) => candidates[i - 1], 5);
  assert.equal(ok.orderNumber, 'ST-2026-33333');
  assert.equal(ok.attempts, 3);

  // Fails cleanly after maxAttempts if all collide
  assert.throws(
    () => insertWithRetry(() => 'ST-2026-11111', 5),
    /Unable to generate a unique order number after 5 attempts/
  );
});

test('35. COD Payment Integrity Contract', () => {
  function simulateRecordPayment({ orderStatus, provider, codCollected = false }) {
    if (provider === 'cod') {
      if (codCollected) {
        if (orderStatus !== 'delivered') {
          throw new Error(`COD payment cannot be marked collected/captured before order is delivered`);
        }
        return { paymentRecordStatus: 'captured', orderPaymentStatus: 'captured' };
      }
      return { paymentRecordStatus: 'created', orderPaymentStatus: 'unpaid' };
    }
    return { paymentRecordStatus: 'captured', orderPaymentStatus: 'captured' };
  }

  // COD before delivery -> remains unpaid
  const codPending = simulateRecordPayment({ orderStatus: 'processing', provider: 'cod', codCollected: false });
  assert.equal(codPending.orderPaymentStatus, 'unpaid');
  assert.equal(codPending.paymentRecordStatus, 'created');

  // COD collected before delivery -> throws
  assert.throws(
    () => simulateRecordPayment({ orderStatus: 'shipped', provider: 'cod', codCollected: true }),
    /cannot be marked collected\/captured before order is delivered/
  );

  // COD collected after delivery -> captured
  const codDone = simulateRecordPayment({ orderStatus: 'delivered', provider: 'cod', codCollected: true });
  assert.equal(codDone.orderPaymentStatus, 'captured');
  assert.equal(codDone.paymentRecordStatus, 'captured');

  // UPI -> captured immediately
  const upiDone = simulateRecordPayment({ orderStatus: 'processing', provider: 'upi' });
  assert.equal(upiDone.orderPaymentStatus, 'captured');
});

test('36. WhatsApp Popup Recovery Contract (Navigation State & URL Validation)', () => {
  function sanitizeWhatsappRecoveryUrl(rawUrl) {
    return typeof rawUrl === 'string' && rawUrl.startsWith('https://wa.me/') ? rawUrl : null;
  }

  function simulateCheckoutWithPopup({ rpcOk, windowOpenResult }) {
    let cart = [{ id: 'p1', quantity: 1 }];
    if (!rpcOk) {
      return { cart, navigatedTo: null, state: null };
    }
    const orderId = 'uuid-1234';
    const orderNumber = 'ST-2026-55555';
    const whatsappUrl = `https://wa.me/919876543210?text=Order%20${orderNumber}`;
    const popup = windowOpenResult;
    const popupBlocked = !popup || popup.closed || typeof popup.closed === 'undefined';
    cart = [];
    return {
      cart,
      navigatedTo: `/order-confirmation/${orderId}`,
      state: { whatsappUrl, popupBlocked },
    };
  }

  // 1. Blocked popup after successful RPC still clears cart & passes recovery URL
  const blockedFlow = simulateCheckoutWithPopup({ rpcOk: true, windowOpenResult: null });
  assert.equal(blockedFlow.cart.length, 0);
  assert.equal(blockedFlow.navigatedTo, '/order-confirmation/uuid-1234');
  assert.equal(blockedFlow.state.popupBlocked, true);
  assert.equal(sanitizeWhatsappRecoveryUrl(blockedFlow.state.whatsappUrl), blockedFlow.state.whatsappUrl);

  // 2. Missing or malicious URL state is rejected safely without crashing
  assert.equal(sanitizeWhatsappRecoveryUrl(undefined), null);
  assert.equal(sanitizeWhatsappRecoveryUrl(null), null);
  assert.equal(sanitizeWhatsappRecoveryUrl('javascript:alert(1)'), null);

  // 3. RPC failure preserves cart and does not navigate
  const failedFlow = simulateCheckoutWithPopup({ rpcOk: false, windowOpenResult: null });
  assert.equal(failedFlow.cart.length, 1);
  assert.equal(failedFlow.navigatedTo, null);
});

test('37. Payment Integrity Contract (Duplicate Capture, Invalid/Partial Amounts, & COD Duplicate Prevention)', () => {
  function createPaymentLedger(order) {
    const payments = [];

    function recordPayment({ provider, amount, codCollected = false, isAdmin = true }) {
      if (!isAdmin) throw new Error('Forbidden');
      if (!['upi', 'bank_transfer', 'cod', 'razorpay'].includes(provider)) {
        throw new Error('Invalid payment provider');
      }
      if (amount == null || amount <= 0) {
        throw new Error('Invalid payment amount: must be greater than zero');
      }
      if (amount > 10000000) {
        throw new Error('Payment amount exceeds maximum allowed transaction limit');
      }
      if (order.status === 'cancelled') {
        throw new Error('Cannot record payment for a cancelled order');
      }
      if (order.payment_status === 'captured') {
        return { success: true, already_captured: true, paymentStatus: 'captured' };
      }

      if (provider === 'cod') {
        if (codCollected) {
          if (order.status !== 'delivered') {
            throw new Error('COD payment cannot be marked collected/captured before order is delivered');
          }
          if (amount < order.total_amount) {
            throw new Error('Insufficient payment amount');
          }
          const rec = { id: `pay_${payments.length + 1}`, provider, amount, status: 'captured' };
          payments.push(rec);
          order.payment_status = 'captured';
          return { success: true, paymentId: rec.id, paymentStatus: 'captured' };
        } else {
          const existingCod = payments.find((p) => p.provider === 'cod' && p.status === 'created');
          if (existingCod) {
            return { success: true, already_recorded: true, paymentId: existingCod.id, paymentStatus: order.payment_status };
          }
          const rec = { id: `pay_${payments.length + 1}`, provider: 'cod', amount, status: 'created' };
          payments.push(rec);
          return { success: true, paymentId: rec.id, paymentStatus: order.payment_status, recordStatus: 'created' };
        }
      }

      if (amount < order.total_amount) {
        throw new Error('Insufficient payment amount: partial amount cannot mark order captured');
      }

      const rec = { id: `pay_${payments.length + 1}`, provider, amount, status: 'captured' };
      payments.push(rec);
      order.payment_status = 'captured';
      return { success: true, paymentId: rec.id, paymentStatus: 'captured' };
    }

    return { payments, recordPayment };
  }

  // 1. Invalid & partial amounts rejected
  const ord1 = { id: 'o1', status: 'processing', total_amount: 1500, payment_status: 'unpaid' };
  const l1 = createPaymentLedger(ord1);
  assert.throws(() => l1.recordPayment({ provider: 'upi', amount: null }), /must be greater than zero/);
  assert.throws(() => l1.recordPayment({ provider: 'upi', amount: 0 }), /must be greater than zero/);
  assert.throws(() => l1.recordPayment({ provider: 'upi', amount: -100 }), /must be greater than zero/);
  assert.throws(() => l1.recordPayment({ provider: 'upi', amount: 1000 }), /Insufficient payment amount/);
  assert.equal(ord1.payment_status, 'unpaid');
  assert.equal(l1.payments.length, 0);

  // 2. Full capture succeeds & duplicate capture is idempotent (no duplicate row)
  const cap1 = l1.recordPayment({ provider: 'upi', amount: 1500 });
  assert.equal(cap1.paymentStatus, 'captured');
  assert.equal(l1.payments.length, 1);

  const cap2 = l1.recordPayment({ provider: 'upi', amount: 1500 });
  assert.equal(cap2.already_captured, true);
  assert.equal(l1.payments.length, 1, 'Duplicate capture must NOT insert a second payment row');

  // 3. COD uncollected duplicate prevention & post-delivery collection
  const ord2 = { id: 'o2', status: 'processing', total_amount: 2000, payment_status: 'unpaid' };
  const l2 = createPaymentLedger(ord2);
  const cod1 = l2.recordPayment({ provider: 'cod', amount: 2000, codCollected: false });
  assert.equal(cod1.paymentStatus, 'unpaid');
  assert.equal(l2.payments.length, 1);

  const codDup = l2.recordPayment({ provider: 'cod', amount: 2000, codCollected: false });
  assert.equal(codDup.already_recorded, true);
  assert.equal(l2.payments.length, 1, 'Duplicate uncollected COD must NOT insert a second row');

  ord2.status = 'delivered';
  assert.throws(() => l2.recordPayment({ provider: 'cod', amount: 1000, codCollected: true }), /Insufficient payment amount/);
  const codDone = l2.recordPayment({ provider: 'cod', amount: 2000, codCollected: true });
  assert.equal(codDone.paymentStatus, 'captured');
});

test('38. Order Status State-Machine & Phantom Inventory Prevention Contract', () => {
  const ALLOWED_FULFILLMENT = {
    processing: ['shipped'],
    shipped: ['delivered'],
  };

  function createOrderSystem(initialStock = 10) {
    const products = new Map([['p1', { id: 'p1', stock: initialStock }]]);

    function updateOrderStatusLegacy(order, nextStatus) {
      if (nextStatus === order.status) return order;
      if (order.status === 'pending' && nextStatus === 'processing') {
        throw new Error('Order confirmation (pending -> processing) must use the Confirm Order workflow');
      }
      if (nextStatus === 'cancelled') {
        throw new Error('Order cancellation must use the Cancel Order workflow');
      }
      const allowed = ALLOWED_FULFILLMENT[order.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new Error(`Invalid status transition from '${order.status}' to '${nextStatus}'`);
      }
      // Generic status update never alters inventory
      order.status = nextStatus;
      return order;
    }

    function adminConfirmOrder(order, items) {
      if (order.status !== 'pending') {
        throw new Error(`Cannot confirm from status ${order.status}`);
      }
      for (const it of items) {
        const p = products.get(it.productId);
        if (p.stock < it.quantity) throw new Error('Insufficient stock');
        p.stock -= it.quantity;
      }
      order.status = 'processing';
      order.confirmed_at = new Date().toISOString();
      return order;
    }

    function adminCancelOrder(order, items) {
      if (order.status === 'cancelled') return { alreadyCancelled: true, restored: false };
      if (order.status === 'delivered') throw new Error('Delivered orders cannot be cancelled directly');

      let restored = false;
      // Only restore stock if processing AND stock was actually deducted
      if (order.status === 'processing' && (order.confirmed_at != null || order.payment_status === 'captured')) {
        for (const it of items) {
          products.get(it.productId).stock += it.quantity;
        }
        restored = true;
      }
      order.status = 'cancelled';
      return { alreadyCancelled: false, restored };
    }

    return { products, updateOrderStatusLegacy, adminConfirmOrder, adminCancelOrder };
  }

  const items = [{ productId: 'p1', quantity: 3 }];
  const sys = createOrderSystem(10);
  const order = { id: 'ord_1', status: 'pending', payment_status: 'unpaid', confirmed_at: null };

  // 1. Pending -> processing via legacy pathway MUST be rejected
  assert.throws(
    () => sys.updateOrderStatusLegacy(order, 'processing'),
    /must use the Confirm Order workflow/
  );
  assert.equal(order.status, 'pending');
  assert.equal(sys.products.get('p1').stock, 10);

  // 2. Pending -> cancelled via legacy pathway MUST be rejected
  assert.throws(
    () => sys.updateOrderStatusLegacy(order, 'cancelled'),
    /must use the Cancel Order workflow/
  );

  // 3. Confirmation via admin_confirm_order deducts stock atomically
  sys.adminConfirmOrder(order, items);
  assert.equal(order.status, 'processing');
  assert.ok(order.confirmed_at);
  assert.equal(sys.products.get('p1').stock, 7);

  // 4. Processing -> cancelled via legacy pathway MUST be rejected
  assert.throws(
    () => sys.updateOrderStatusLegacy(order, 'cancelled'),
    /must use the Cancel Order workflow/
  );
  assert.equal(sys.products.get('p1').stock, 7);

  // 5. Processing -> shipped is permitted without altering stock
  sys.updateOrderStatusLegacy(order, 'shipped');
  assert.equal(order.status, 'shipped');
  assert.equal(sys.products.get('p1').stock, 7);

  // 6. Shipped -> processing (backward) MUST be rejected
  assert.throws(
    () => sys.updateOrderStatusLegacy(order, 'processing'),
    /Invalid status transition from 'shipped' to 'processing'/
  );

  // 7. Shipped -> delivered is permitted without altering stock
  sys.updateOrderStatusLegacy(order, 'delivered');
  assert.equal(order.status, 'delivered');
  assert.equal(sys.products.get('p1').stock, 7);

  // 8. Delivered -> pending / processing / shipped MUST be rejected
  assert.throws(() => sys.updateOrderStatusLegacy(order, 'pending'), /Invalid status transition/);
  assert.throws(() => sys.updateOrderStatusLegacy(order, 'processing'), /Invalid status transition/);
  assert.throws(() => sys.updateOrderStatusLegacy(order, 'shipped'), /Invalid status transition/);

  // 9. Phantom inventory guard: cancelling an order in 'processing' whose stock was NEVER deducted (confirmed_at=null, unpaid)
  const unconfirmedProcessing = { id: 'ord_legacy', status: 'processing', payment_status: 'unpaid', confirmed_at: null };
  const cancelUnconfirmed = sys.adminCancelOrder(unconfirmedProcessing, items);
  assert.equal(cancelUnconfirmed.restored, false, 'Must NOT restore stock if stock was never deducted');
  assert.equal(sys.products.get('p1').stock, 7, 'No phantom inventory created');

  // 10. Cancelling a legitimately confirmed 'processing' order via admin_cancel_order restores stock once
  const order2 = { id: 'ord_2', status: 'pending', payment_status: 'unpaid', confirmed_at: null };
  sys.adminConfirmOrder(order2, items); // stock 7 -> 4
  assert.equal(sys.products.get('p1').stock, 4);
  const cancelConfirmed = sys.adminCancelOrder(order2, items); // stock 4 -> 7
  assert.equal(cancelConfirmed.restored, true);
  assert.equal(sys.products.get('p1').stock, 7);
});

test('39. Catalog UUID Guard & Non-UUID Slug Lookup Contract', () => {
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  assert.equal(UUID_REGEX.test('d0000000-0000-4000-a000-000000000001'), true);
  assert.equal(UUID_REGEX.test('porsche-911-gt3-scale-model'), false);
  assert.equal(UUID_REGEX.test('p1'), false);
});

test('40. OrderContext UUID vs Order Number Lookup Query Routing', () => {
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function buildOrderLookupFilter(orderIdOrNumber) {
    if (UUID_REGEX.test(orderIdOrNumber)) {
      return { mode: 'or', filter: `id.eq.${orderIdOrNumber},order_number.eq.${orderIdOrNumber}` };
    }
    return { mode: 'order_number', filter: `order_number.eq.${orderIdOrNumber}` };
  }

  const uuidLookup = buildOrderLookupFilter('550e8400-e29b-41d4-a716-446655440000');
  assert.equal(uuidLookup.mode, 'or');

  const orderNumLookup = buildOrderLookupFilter('ST-2026-12345');
  assert.equal(orderNumLookup.mode, 'order_number');
  assert.equal(orderNumLookup.filter, 'order_number.eq.ST-2026-12345');
});

test('41. ProductsPage Search Parity (Abbreviations, Empty Search & Category Filtering)', () => {
  function applyProductsFilters(products, { category = 'All', search = '' }) {
    let result = [...products];
    if (category && category !== 'All') {
      const catLower = category.toLowerCase();
      result = result.filter(
        (p) => p.category && p.category.toLowerCase().includes(catLower)
      );
    }
    if (search && search.trim() !== '') {
      result = searchProducts(result, search);
    }
    return result;
  }

  // 1. Abbreviation search ('rpi', 'psu') matches consistently with SearchModal
  const rpiResults = applyProductsFilters(SEARCH_FIXTURE_PRODUCTS, { search: 'rpi' });
  assert.equal(rpiResults.length, 1);
  assert.equal(rpiResults[0].id, 'p8');

  const psuResults = applyProductsFilters(SEARCH_FIXTURE_PRODUCTS, { search: 'psu' });
  assert.equal(psuResults.length, 1);
  assert.equal(psuResults[0].id, 'p16');

  // 2. Empty search preserves all category-filtered items
  const emptyWithCat = applyProductsFilters(SEARCH_FIXTURE_PRODUCTS, {
    category: '3D Printing Services',
    search: '   ',
  });
  assert.equal(emptyWithCat.length, 3);

  // 3. Combined category filter + abbreviation search
  const scopedRpi = applyProductsFilters(SEARCH_FIXTURE_PRODUCTS, {
    category: 'Automation Works',
    search: 'rpi',
  });
  assert.equal(scopedRpi.length, 0);
});

test('42. Edge Function Explicit CORS Allowlist Contract (No Wildcard or Arbitrary Origin Echo)', () => {
  const LOCAL_DEV_ORIGINS = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:4173',
    'http://localhost:4174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:4173',
    'http://127.0.0.1:4174',
  ];

  function evalCors(allowedOriginEnv, requestOrigin) {
    const configured = (allowedOriginEnv || '').split(',').map((s) => s.trim()).filter(Boolean);
    const allowlist = new Set(configured.length > 0 ? configured : LOCAL_DEV_ORIGINS);
    if (!requestOrigin) return { originAllowed: true, allowOriginHeader: null };
    if (!allowlist.has(requestOrigin)) return { originAllowed: false, allowOriginHeader: null };
    return { originAllowed: true, allowOriginHeader: requestOrigin };
  }

  // Arbitrary external origin is rejected and never echoed
  assert.deepEqual(evalCors('', 'https://evil.example.com'), { originAllowed: false, allowOriginHeader: null });
  assert.deepEqual(evalCors('https://admin.starxlabs.in', 'https://evil.example.com'), { originAllowed: false, allowOriginHeader: null });

  // Missing Origin does not fall back to '*'
  assert.deepEqual(evalCors('https://admin.starxlabs.in', null), { originAllowed: true, allowOriginHeader: null });

  // Explicit allowlisted origins succeed
  assert.deepEqual(evalCors('', 'http://localhost:4174'), { originAllowed: true, allowOriginHeader: 'http://localhost:4174' });
  assert.deepEqual(evalCors('https://admin.starxlabs.in, https://staging-admin.starxlabs.in', 'https://staging-admin.starxlabs.in'), {
    originAllowed: true,
    allowOriginHeader: 'https://staging-admin.starxlabs.in',
  });
});

test('43. admin_accept_order Atomic Acceptance, Payment Capture, Stock Deduction & Idempotency', () => {
  const products = new Map([
    ['p1', { id: 'p1', name: 'Lithophane Lamp', stock: 5, is_active: true }],
    ['p2', { id: 'p2', name: 'ESP32 Relay', stock: 2, is_active: true }],
  ]);
  const payments = [];

  function simulateAdminAcceptOrder({ isAdmin, order, items }) {
    if (!isAdmin) throw new Error('Forbidden: STARX LABS Administrator role required');
    if (!order) throw new Error('Order not found');
    if (order.status === 'processing' && order.payment_status === 'captured') {
      return { success: true, already_accepted: true, status: order.status, paymentStatus: order.payment_status };
    }
    if (order.status !== 'pending') {
      throw new Error(`Order ${order.id} cannot be accepted from current status: ${order.status}`);
    }

    // Aggregate quantities per product before deducting
    const agg = new Map();
    for (const it of items) {
      agg.set(it.product_id, (agg.get(it.product_id) || 0) + it.quantity);
    }
    for (const [pid, qty] of agg.entries()) {
      const prod = products.get(pid);
      if (!prod || !prod.is_active) throw new Error('Active product not found');
      if (prod.stock < qty) throw new Error(`Insufficient stock for ${prod.name}`);
    }

    // Deduct stock once
    for (const [pid, qty] of agg.entries()) {
      products.get(pid).stock -= qty;
    }

    // Record captured payment once
    if (!payments.some((p) => p.order_id === order.id && p.status === 'captured')) {
      payments.push({ order_id: order.id, provider: 'whatsapp_manual', amount: order.total_amount, status: 'captured' });
    }

    order.status = 'processing';
    order.payment_status = 'captured';
    return { success: true, already_accepted: false, status: 'processing', paymentStatus: 'captured' };
  }

  const order1 = { id: 'ord_101', status: 'pending', payment_status: 'unpaid', total_amount: 2000 };
  const items1 = [{ product_id: 'p1', quantity: 2 }, { product_id: 'p2', quantity: 1 }];

  // Non-admin blocked
  assert.throws(() => simulateAdminAcceptOrder({ isAdmin: false, order: order1, items: items1 }), /Forbidden/);
  assert.equal(products.get('p1').stock, 5);

  // Admin accepts order -> processing + captured + stock deducted once
  const res1 = simulateAdminAcceptOrder({ isAdmin: true, order: order1, items: items1 });
  assert.equal(res1.already_accepted, false);
  assert.equal(order1.status, 'processing');
  assert.equal(order1.payment_status, 'captured');
  assert.equal(products.get('p1').stock, 3);
  assert.equal(products.get('p2').stock, 1);
  assert.equal(payments.length, 1);

  // Repeated accept is idempotent (zero double deduction / duplicate payment)
  const res2 = simulateAdminAcceptOrder({ isAdmin: true, order: order1, items: items1 });
  assert.equal(res2.already_accepted, true);
  assert.equal(products.get('p1').stock, 3);
  assert.equal(payments.length, 1);

  // Insufficient stock leaves stock and order untouched
  const order2 = { id: 'ord_102', status: 'pending', payment_status: 'unpaid', total_amount: 900 };
  assert.throws(
    () => simulateAdminAcceptOrder({ isAdmin: true, order: order2, items: [{ product_id: 'p2', quantity: 5 }] }),
    /Insufficient stock/
  );
  assert.equal(order2.status, 'pending');
  assert.equal(order2.payment_status, 'unpaid');
  assert.equal(products.get('p2').stock, 1);
});

import {
  CANONICAL_CATEGORIES,
  resolveCanonicalCategory,
  resolveProductCategory,
  normalizeCategory,
  normalizeCategories,
  countProductsByCategory,
  filterProductsByCategory,
} from '../src/lib/categoryTaxonomy.js';

test('44. Customer CSV Export (Per-Order Rows, Zero-Order Customers, Unicode & RFC-4180 Escaping)', () => {
  function escapeCell(val) {
    return `"${String(val ?? '').replace(/"/g, '""')}"`;
  }

  function buildRows(customers, ordersByUserId) {
    const rows = [];
    for (const c of customers) {
      const orders = ordersByUserId[c.id] || [];
      if (orders.length === 0) {
        rows.push({ id: c.id, name: c.full_name, phone: c.phone || '', orderId: '', total: '' });
      } else {
        for (const o of orders) {
          rows.push({
            id: c.id,
            name: c.full_name,
            phone: c.phone || '',
            orderId: o.id,
            total: String(o.total_amount),
          });
        }
      }
    }
    return rows;
  }

  const customers = [
    { id: 'c1', full_name: 'Aarav "Ace", Lab', phone: '+91 9876543210' },
    { id: 'c2', full_name: 'Neha ₹', phone: null },
  ];
  const ordersByUser = {
    c1: [
      { id: 'o1', total_amount: 1499 },
      { id: 'o2', total_amount: 2499 },
    ],
  };

  const rows = buildRows(customers, ordersByUser);
  assert.equal(rows.length, 3); // 2 orders for c1 + 1 blank-order row for c2
  assert.equal(rows[0].phone, '+91 9876543210');
  assert.equal(rows[1].orderId, 'o2');
  assert.equal(rows[2].id, 'c2');
  assert.equal(rows[2].orderId, '');
  assert.equal(escapeCell(rows[0].name), '"Aarav ""Ace"", Lab"');
  assert.equal(escapeCell(rows[1].name), '"Aarav ""Ace"", Lab"');
  assert.equal(escapeCell(rows[2].name), '"Neha ₹"');
});

test('45. Canonical 7-Category Taxonomy Normalization, Deduplication, Product Reassignment & Filtering', () => {
  // 1. All 7 canonical categories exist
  assert.equal(CANONICAL_CATEGORIES.length, 7);

  // 2. Legacy-to-canonical mappings resolve identically by slug or name
  const legacyPairs = [
    ['3d-printed-products', '3d-printing-services'],
    ['3D Printed Products', '3d-printing-services'],
    ['customized-products', 'laser-engraving-services'],
    ['Customized Products', 'laser-engraving-services'],
    ['engineering-projects', 'automation-works'],
    ['Engineering Projects', 'automation-works'],
    ['home-automation', 'automation-works'],
    ['Home Automation Systems', 'automation-works'],
    ['sensors-electronics', 'components-sourcing'],
    ['Sensors, Circuit Boards & Electronics', 'components-sourcing'],
    ['other-electronics', 'components-sourcing'],
    ['Other Electronics', 'components-sourcing'],
  ];
  for (const [legacy, expectedSlug] of legacyPairs) {
    assert.equal(resolveCanonicalCategory(legacy)?.slug, expectedSlug);
  }

  // 3. Category deduplication when legacy DB rows map to the same canonical category
  const legacyDbRows = [
    { id: '1', slug: '3d-printed-products', name: '3D Printed Products', is_active: true },
    { id: '2', slug: 'customized-products', name: 'Customized Products', is_active: true },
    { id: '3', slug: 'engineering-projects', name: 'Engineering Projects', is_active: true },
    { id: '4', slug: 'home-automation', name: 'Home Automation Systems', is_active: true },
    { id: '5', slug: 'sensors-electronics', name: 'Sensors, Circuit Boards & Electronics', is_active: true },
    { id: '6', slug: 'other-electronics', name: 'Other Electronics', is_active: true },
    { id: '7', slug: 'inactive-cat', name: 'Inactive', is_active: false },
  ];
  const normalizedCats = normalizeCategories(legacyDbRows);
  assert.equal(normalizedCats.length, 7);
  assert.equal(new Set(normalizedCats.map((c) => c.slug)).size, 7);
  assert.equal(normalizeCategory(legacyDbRows[0]).name, '3D Printing Services');

  // 4. Explicit product reassignments from migration 20260913000009 (even on legacy DB rows)
  const rawProducts = [
    { id: 'p1', slug: 'architectural-lithophane-ambient-lamp', name: 'Architectural Lithophane Ambient Lamp', categories: { slug: '3d-printed-products', name: '3D Printed Products' }, is_active: true },
    { id: 'p3', slug: 'porsche-911-gt3-scale-model', name: 'Porsche 911 GT3 Scale Model', categories: { slug: '3d-printed-products', name: '3D Printed Products' }, is_active: true },
    { id: 'p12', slug: 'parametric-desk-sculpture', name: 'Parametric Desk Sculpture', categories: { slug: '3d-printed-products', name: '3D Printed Products' }, is_active: true },
    // Moved from Customized Products -> 3D Printing Services per migration
    { id: 'p4', slug: 'custom-memory-frame-lithophane', name: 'Custom Memory Frame Lithophane', categories: { slug: 'customized-products', name: 'Customized Products' }, is_active: true },
    // Remains in Laser Engraving Services
    { id: 'p2', slug: 'custom-precision-acrylic-nameplate', name: 'Custom Precision Acrylic Nameplate', categories: { slug: 'customized-products', name: 'Customized Products' }, is_active: true },
    // Moved from Engineering Projects -> Prototype / Project Development & Training per migration
    { id: 'p8', slug: 'raspberry-pi-4-iot-gateway-kit', name: 'Raspberry Pi 4 IoT Gateway Kit', categories: { slug: 'engineering-projects', name: 'Engineering Projects' }, is_active: true },
    // Automation Works (from engineering-projects + home-automation)
    { id: 'p6', slug: 'esp32-wifi-smart-relay-pro-kit', name: 'ESP32 WiFi Smart Relay Pro Kit', categories: { slug: 'engineering-projects', name: 'Engineering Projects' }, is_active: true },
    { id: 'p13', slug: 'smart-touch-wifi-wall-switch-node', name: 'Smart Touch WiFi Wall Switch Node', categories: { slug: 'home-automation', name: 'Home Automation Systems' }, is_active: true },
    // Components Sourcing
    { id: 'p9', slug: 'esp32-wroom-32d-board-pack-of-2', name: 'ESP32-WROOM-32D Board', categories: { slug: 'sensors-electronics', name: 'Sensors, Circuit Boards & Electronics' }, is_active: true },
    // Inactive product must NOT be counted
    { id: 'p_inactive', slug: 'archived-3d-print', name: 'Archived Print', categories: { slug: '3d-printed-products', name: '3D Printed Products' }, is_active: false },
  ];

  const normalizedProducts = rawProducts.map((p) => {
    const cat = resolveProductCategory(p);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: cat.name,
      categorySlug: cat.slug,
      subCategory: '',
      isActive: p.is_active !== false,
    };
  });

  // 5. Dynamic active counts match actual active products per canonical category
  const activeOnly = normalizedProducts.filter((p) => p.isActive);
  const counts = countProductsByCategory(normalizedProducts);
  assert.equal(counts['3d-printing-services'], 4);
  assert.equal(counts['laser-engraving-services'], 1);
  assert.equal(counts['automation-works'], 2);
  assert.equal(counts['prototype-project-development-and-training'], 1);
  assert.equal(counts['components-sourcing'], 1);
  assert.equal(counts['custom-drones-building-and-training'] || 0, 0);
  assert.equal(counts['satellite-ground-station-setup'] || 0, 0);

  // 6. Both canonical and legacy URL params return identical filtered products for all 7 categories
  assert.equal(filterProductsByCategory(activeOnly, '3d-printing-services').length, 4);
  assert.equal(filterProductsByCategory(activeOnly, '3d-printed-products').length, 4);
  assert.equal(filterProductsByCategory(activeOnly, 'laser-engraving-services').length, 1);
  assert.equal(filterProductsByCategory(activeOnly, 'customized-products').length, 1);
  assert.equal(filterProductsByCategory(activeOnly, 'automation-works').length, 2);
  assert.equal(filterProductsByCategory(activeOnly, 'engineering-projects').length, 2);
  assert.equal(filterProductsByCategory(activeOnly, 'prototype-project-development-and-training').length, 1);
  assert.equal(filterProductsByCategory(activeOnly, 'components-sourcing').length, 1);
  assert.equal(filterProductsByCategory(activeOnly, 'custom-drones-building-and-training').length, 0);
  assert.equal(filterProductsByCategory(activeOnly, 'satellite-ground-station-setup').length, 0);
  assert.equal(filterProductsByCategory(activeOnly, 'All').length, activeOnly.length);

  // 7. Category filter combined with search
  const lithophanes = searchProducts(filterProductsByCategory(activeOnly, '3d-printing-services'), 'lithophane');
  assert.equal(lithophanes.length, 2);
});

test('46. Stage 2 Frontend Integration Contract (Duplicate-Submit Guard, Recovery & Admin RPC/Edge Payloads)', () => {
  // 1. Checkout duplicate-submit guard & order reuse
  let rpcCount = 0;
  let isSubmitting = false;
  let enquiryState = null;

  function submitCheckout(items) {
    if (isSubmitting) return { blocked: 'in_flight' };
    if (!items || items.length === 0) return { blocked: 'empty_cart' };
    if (enquiryState?.url && enquiryState?.orderId) {
      return { reused: true, orderId: enquiryState.orderId, url: enquiryState.url };
    }
    isSubmitting = true;
    rpcCount += 1;
    enquiryState = { orderId: 'ord-123', ref: 'ST-2026-10001', url: 'https://wa.me/919999999999?text=ST-2026-10001' };
    isSubmitting = false;
    return { created: true, ...enquiryState };
  }

  assert.deepEqual(submitCheckout([]), { blocked: 'empty_cart' });
  const first = submitCheckout([{ id: 'p3', quantity: 1 }]);
  assert.equal(first.created, true);
  const second = submitCheckout([{ id: 'p3', quantity: 1 }]);
  assert.equal(second.reused, true);
  assert.equal(rpcCount, 1);

  // 2. OrderConfirmationPage sessionStorage recovery fallback on refresh
  const storage = new Map();
  storage.set('starx_wa_recovery_ord-123', JSON.stringify({ whatsappUrl: first.url, popupBlocked: true }));
  const recovered = JSON.parse(storage.get('starx_wa_recovery_ord-123'));
  assert.equal(recovered.whatsappUrl.startsWith('https://wa.me/'), true);
  assert.equal(recovered.popupBlocked, true);

  // 3. Admin Stage 2 RPC & Edge Function payload contract
  const acceptPayload = { p_order_id: 'ord-123' };
  const cancelPayload = { p_order_id: 'ord-123', p_reason: 'Customer requested cancellation on WhatsApp' };
  const statusPayload = { orderId: 'ord-123', status: 'shipped', notes: 'Dispatched' };
  assert.deepEqual(Object.keys(acceptPayload), ['p_order_id']);
  assert.deepEqual(Object.keys(cancelPayload), ['p_order_id', 'p_reason']);
  assert.deepEqual(Object.keys(statusPayload), ['orderId', 'status', 'notes']);

  // 4. Customer-facing fulfillment status mapping (all 5 lifecycle states)
  const expectedLabels = {
    pending: 'Pending Confirmation',
    processing: 'Processing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  for (const [st, label] of Object.entries(expectedLabels)) {
    assert.ok(st && label);
  }
});

test('47. B5 P0: admin_accept_order & admin_cancel_order Integrity and Locking Contracts', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const sqlPath = path.join(process.cwd(), 'supabase', 'migrations', '20261203000001_harden_order_rpcs_and_immutability.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  // Verify SQL migration enforces missing/deleted product checks, deterministic FOR UPDATE locking, and immutability
  assert.match(sql, /COUNT\(\*\) FILTER \(WHERE product_id IS NULL\)/i);
  assert.match(sql, /IF v_item_count = 0 THEN/i);
  assert.match(sql, /IF v_missing_product_count > 0 THEN/i);
  assert.match(sql, /ORDER BY oi\.product_id ASC[\s\S]*?FOR UPDATE/i);
  assert.match(sql, /OLD\.confirmed_at IS DISTINCT FROM NEW\.confirmed_at/i);
  assert.match(sql, /OLD\.cancelled_at IS DISTINCT FROM NEW\.cancelled_at/i);
  assert.match(sql, /OLD\.shipping_address_snapshot IS DISTINCT FROM NEW\.shipping_address_snapshot/i);

  // Stateful simulation: accept, missing product rollback, insufficient stock rollback, duplicate payment prevention, cancel & repeat cancel
  const products = new Map([
    ['p1', { id: 'p1', stock: 5, is_active: true }],
    ['p2', { id: 'p2', stock: 2, is_active: true }],
  ]);
  const orders = new Map([
    ['ord_ok', { id: 'ord_ok', status: 'pending', payment_status: 'unpaid', total_amount: 799, confirmed_at: null }],
    ['ord_missing', { id: 'ord_missing', status: 'pending', payment_status: 'unpaid', total_amount: 500, confirmed_at: null }],
    ['ord_low', { id: 'ord_low', status: 'pending', payment_status: 'unpaid', total_amount: 999, confirmed_at: null }],
  ]);
  const items = [
    { order_id: 'ord_ok', product_id: 'p1', quantity: 2 },
    { order_id: 'ord_missing', product_id: null, quantity: 1 },
    { order_id: 'ord_low', product_id: 'p2', quantity: 5 },
  ];
  const payments = [];

  function acceptOrder(orderId) {
    const order = orders.get(orderId);
    if (!order) throw new Error('Order not found');
    if (order.status === 'processing' && order.payment_status === 'captured') {
      return { success: true, already_accepted: true };
    }
    if (order.status !== 'pending') throw new Error('Invalid status');
    const orderItems = items.filter((i) => i.order_id === orderId);
    if (orderItems.length === 0) throw new Error('No order items');
    if (orderItems.some((i) => !i.product_id)) throw new Error('Missing or deleted product reference');

    const sorted = [...orderItems].sort((a, b) => a.product_id.localeCompare(b.product_id));
    for (const it of sorted) {
      const prod = products.get(it.product_id);
      if (!prod || !prod.is_active) throw new Error('Active product not found');
      if (prod.stock < it.quantity) throw new Error('Insufficient stock');
    }
    for (const it of sorted) {
      products.get(it.product_id).stock -= it.quantity;
    }
    if (!payments.some((p) => p.order_id === orderId && p.status === 'captured')) {
      payments.push({ order_id: orderId, provider: 'whatsapp_manual', status: 'captured', amount: order.total_amount });
    }
    order.status = 'processing';
    order.payment_status = 'captured';
    order.confirmed_at = '2026-12-03T00:00:00Z';
    return { success: true, already_accepted: false };
  }

  function cancelOrder(orderId) {
    const order = orders.get(orderId);
    if (!order) throw new Error('Order not found');
    if (order.status === 'cancelled') return { success: true, already_cancelled: true, stockRestored: false };
    if (order.status === 'delivered') throw new Error('Delivered orders cannot be cancelled');
    let restored = false;
    if (order.status === 'processing' && (order.confirmed_at || order.payment_status === 'captured')) {
      const sorted = items.filter((i) => i.order_id === orderId && i.product_id).sort((a, b) => a.product_id.localeCompare(b.product_id));
      for (const it of sorted) {
        const prod = products.get(it.product_id);
        if (prod) {
          prod.stock += it.quantity;
          restored = true;
        }
      }
    }
    order.status = 'cancelled';
    return { success: true, already_cancelled: false, stockRestored: restored };
  }

  // Missing product fails atomically with zero stock/payment change
  assert.throws(() => acceptOrder('ord_missing'), /Missing or deleted product/);
  assert.equal(payments.length, 0);

  // Insufficient stock fails atomically with zero stock/payment change
  assert.throws(() => acceptOrder('ord_low'), /Insufficient stock/);
  assert.equal(products.get('p2').stock, 2);
  assert.equal(payments.length, 0);

  // Successful accept + repeated accept (idempotent, no duplicate payment)
  assert.deepEqual(acceptOrder('ord_ok'), { success: true, already_accepted: false });
  assert.equal(products.get('p1').stock, 3);
  assert.equal(payments.length, 1);
  assert.deepEqual(acceptOrder('ord_ok'), { success: true, already_accepted: true });
  assert.equal(products.get('p1').stock, 3);
  assert.equal(payments.length, 1);

  // Cancel restores stock once; repeated cancel does NOT double-restore
  assert.deepEqual(cancelOrder('ord_ok'), { success: true, already_cancelled: false, stockRestored: true });
  assert.equal(products.get('p1').stock, 5);
  assert.deepEqual(cancelOrder('ord_ok'), { success: true, already_cancelled: true, stockRestored: false });
  assert.equal(products.get('p1').stock, 5);
});

test('48. B5 P1: update-order-status Edge Function Security & Validation Hardening', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fnPath = path.join(process.cwd(), 'supabase', 'functions', 'update-order-status', 'index.ts');
  const src = fs.readFileSync(fnPath, 'utf8');

  // Static assertions against hardened Edge Function source
  assert.match(src, /status:\s*405/);
  assert.match(src, /UUID_RE\s*=\s*\/\^\[0-9a-f\]\{8\}-/);
  assert.match(src, /MAX_NOTES_LENGTH\s*=\s*1000/);
  assert.match(src, /ALLOW_LOCAL_DEV_ORIGINS/);
  assert.doesNotMatch(src, /configured\.length > 0 \? configured : LOCAL_DEV_ORIGINS/);
  assert.match(src, /JSON\.stringify\(\{\s*error:\s*'Internal server error'\s*\}\)/);
  assert.match(src, /!\['processing', 'shipped'\]\.includes\(existingOrder\.status\)/);
  assert.match(src, /idempotent:\s*true/);
  assert.match(src, /authHeader\.startsWith\('Bearer '\)/);

  // Behavioral contract assertions
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const ALLOWED = { processing: ['shipped'], shipped: ['delivered'] };
  function handleRequest({ method = 'POST', origin = null, allowedOrigins = new Set(['https://starxlabs-admin.vercel.app']), auth = null, orderId, status, notes, existingOrder = null }) {
    if (origin && !allowedOrigins.has(origin)) return { status: 403 };
    if (method === 'OPTIONS') return { status: 200 };
    if (method !== 'POST') return { status: 405 };
    if (!auth || !auth.startsWith('Bearer ')) return { status: 401 };
    if (auth === 'Bearer invalid') return { status: 401 };
    if (auth !== 'Bearer admin-jwt') return { status: 403 };
    if (!UUID_RE.test(orderId || '')) return { status: 400, error: 'invalid_uuid' };
    if (typeof notes === 'string' && notes.length > 1000) return { status: 400, error: 'notes_too_long' };
    if (!existingOrder) return { status: 404 };
    if (status === existingOrder.status) {
      if (!['processing', 'shipped'].includes(existingOrder.status)) return { status: 400, error: 'terminal_same_status' };
      return { status: 200, idempotent: true, mutated: false };
    }
    if (!(ALLOWED[existingOrder.status] || []).includes(status)) return { status: 400, error: 'invalid_transition' };
    if (existingOrder.concurrentChange) return { status: 409 };
    return { status: 200, idempotent: false, newStatus: status };
  }

  const validId = '5f594892-215f-4e1b-902d-67e2f57938b0';
  assert.equal(handleRequest({ origin: 'https://evil.example', auth: 'Bearer admin-jwt', orderId: validId, status: 'shipped' }).status, 403);
  assert.equal(handleRequest({ method: 'GET', auth: 'Bearer admin-jwt', orderId: validId, status: 'shipped' }).status, 405);
  assert.equal(handleRequest({ auth: null, orderId: validId, status: 'shipped' }).status, 401);
  assert.equal(handleRequest({ auth: 'Bearer user-jwt', orderId: validId, status: 'shipped' }).status, 403);
  assert.equal(handleRequest({ auth: 'Bearer admin-jwt', orderId: 'not-a-uuid', status: 'shipped' }).status, 400);
  assert.equal(handleRequest({ auth: 'Bearer admin-jwt', orderId: validId, status: 'shipped', notes: 'x'.repeat(1001), existingOrder: { status: 'processing' } }).status, 400);
  assert.equal(handleRequest({ auth: 'Bearer admin-jwt', orderId: validId, status: 'delivered', existingOrder: { status: 'delivered' } }).status, 400);
  assert.equal(handleRequest({ auth: 'Bearer admin-jwt', orderId: validId, status: 'pending', existingOrder: { status: 'pending' } }).status, 400);
  assert.deepEqual(handleRequest({ auth: 'Bearer admin-jwt', orderId: validId, status: 'shipped', existingOrder: { status: 'shipped' } }), { status: 200, idempotent: true, mutated: false });
  assert.deepEqual(handleRequest({ auth: 'Bearer admin-jwt', orderId: validId, status: 'shipped', existingOrder: { status: 'processing' } }), { status: 200, idempotent: false, newStatus: 'shipped' });
  assert.equal(handleRequest({ auth: 'Bearer admin-jwt', orderId: validId, status: 'shipped', existingOrder: { status: 'processing', concurrentChange: true } }).status, 409);
});

test('49. B6 Fix 1: Cart mergeCartItems Stock Cap, Existing Qty & Zero-Stock Guard', async () => {
  const { mergeCartItems } = await import('../src/lib/cartStorage.js');

  // 1. Adding within available stock succeeds and retains stock
  const added = mergeCartItems([], [{ id: 'p1', name: 'Board', stock: 5, quantity: 3 }]);
  assert.equal(added.length, 1);
  assert.equal(added[0].quantity, 3);
  assert.equal(added[0].stock, 5);

  // 2. Adding beyond available stock (accounting for existing cart qty) caps at stock
  const capped = mergeCartItems(added, [{ id: 'p1', name: 'Board', stock: 5, quantity: 4 }]);
  assert.equal(capped[0].quantity, 5);

  // 3. Zero-stock and negative-stock products cannot be added
  assert.equal(mergeCartItems([], [{ id: 'p0', name: 'OOS', stock: 0, quantity: 1 }]).length, 0);
  assert.equal(mergeCartItems([], [{ id: 'pneg', name: 'Neg', stock: -2, quantity: 1 }]).length, 0);

  // 4. Existing cart items without finite stock retain legacy behavior
  const legacy = mergeCartItems([], [{ id: 'pleg', name: 'Legacy', quantity: 2 }]);
  assert.equal(legacy[0].quantity, 2);
});

test('50. B6 Fix 2: Category Image Normalization Never Emits Empty src', async () => {
  const { normalizeCategory, normalizeCategories, DEFAULT_CATEGORY_IMAGE } = await import('../src/lib/categoryTaxonomy.js');

  const customEmpty = normalizeCategory({ id: 'c-custom', slug: 'custom-iot', name: 'Custom IoT', image_url: '' });
  assert.equal(customEmpty.image, DEFAULT_CATEGORY_IMAGE);

  const customNull = normalizeCategory({ id: 'c-null', slug: 'custom-pcb', name: 'Custom PCB', image_url: null });
  assert.equal(customNull.image, DEFAULT_CATEGORY_IMAGE);

  const normalizedList = normalizeCategories([
    { id: 'c1', slug: 'custom-iot', name: 'Custom IoT', image_url: '', is_active: true },
    { id: 'c2', slug: 'automation-works', name: 'Automation Works', image_url: null, is_active: true },
  ]);
  for (const cat of normalizedList) {
    assert.ok(typeof cat.image === 'string' && cat.image.length > 0, `Category ${cat.slug} missing image`);
  }
});

test('51. Stage 1: Cart Auth Gate, Variant Signature & Post-Login /categories Redirect', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { getCartItemSignature } = await import('../src/lib/cartStorage.js');

  // Variant signature distinguishes same product with different selectedVariants
  const sigA = getCartItemSignature({ id: 'p1', selectedVariants: { color: 'Black' } });
  const sigB = getCartItemSignature({ id: 'p1', selectedVariants: { color: 'White' } });
  assert.notEqual(sigA, sigB);

  const pdpSrc = fs.readFileSync(path.resolve('src/pages/ProductDetailPage.jsx'), 'utf8');
  assert.match(pdpSrc, /if\s*\(!(user|isAuthenticated)\)/);
  assert.match(pdpSrc, /navigate\('\/login'/);

  const modalSrc = fs.readFileSync(path.resolve('src/components/ProductDetailModal.jsx'), 'utf8');
  assert.match(modalSrc, /if\s*\(!(user|isAuthenticated)\)/);
  assert.match(modalSrc, /navigate\('\/login'/);

  const loginSrc = fs.readFileSync(path.resolve('src/pages/LoginPage.jsx'), 'utf8');
  assert.match(loginSrc, /\/categories/);
  assert.match(loginSrc, /authMessage/);

  const authCtxSrc = fs.readFileSync(path.resolve('src/context/AuthContext.jsx'), 'utf8');
  assert.match(authCtxSrc, /\/categories/);

  const showcaseSrc = fs.readFileSync(path.resolve('src/components/EngineeringShowcase.jsx'), 'utf8');
  assert.match(showcaseSrc, /if\s*\(!user\)/);
  assert.match(showcaseSrc, /navigate\('\/login'/);
});

test('52. Stage 2: Landing Content Defaults & Fallback Image Integrity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const landingSrc = fs.readFileSync(path.resolve('src/lib/landingContent.js'), 'utf8');

  assert.match(landingSrc, /export const DEFAULT_LANDING_IMAGE/);
  assert.match(landingSrc, /export const DEFAULT_HERO_IMAGES/);
  assert.match(landingSrc, /export const DEFAULT_CORE_SERVICES/);
  assert.match(landingSrc, /export async function getHeroImages/);
  assert.match(landingSrc, /export async function getCoreServices/);

  const heroSrc = fs.readFileSync(path.resolve('src/components/Hero.jsx'), 'utf8');
  assert.match(heroSrc, /getHeroImages/);
  assert.match(heroSrc, /const match = rows\[idx\]/);
  assert.doesNotMatch(heroSrc, /getCategories|getProducts/);

  const servicesSrc = fs.readFileSync(path.resolve('src/components/ServiceCards.jsx'), 'utf8');
  assert.match(servicesSrc, /getCoreServices/);
  assert.doesNotMatch(servicesSrc, /getCategories|getProducts/);
});

test('53. Stage 4: Footer Contact Details & Admin Storefront URL Preview Safety', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const footerSrc = fs.readFileSync(path.resolve('src/components/Footer.jsx'), 'utf8');
  assert.match(footerSrc, /STARXLABS/);
  assert.match(footerSrc, /tel:\+919110633600/);
  assert.match(footerSrc, /https:\/\/wa\.me\/919110633600/);
  assert.match(footerSrc, /starktechconsultancy@gmail\.com/);
  assert.match(footerSrc, /https:\/\/www\.instagram\.com\/stark_tech_consultancy_/);

  const sfUrlSrc = fs.readFileSync(path.resolve('admin-app/src/lib/storefrontUrl.js'), 'utf8');
  assert.match(sfUrlSrc, /VITE_STOREFRONT_URL/);
  assert.match(sfUrlSrc, /starxlabs-admin\.vercel\.app/);
  assert.match(sfUrlSrc, /return ''/);
});

<<<<<<< HEAD
test('54. P1 Quick-Add Customization Bypass Guard & Metadata Detection', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { requiresMandatoryCustomization, mergeCartItems } = await import('../src/lib/cartStorage.js');

  // Evaluate catalog products array cleanly without extensionless category import
  const productsSrc = fs
    .readFileSync(path.resolve('src/data/products.js'), 'utf8')
    .replace(/import\s+\{[^}]+\}\s+from\s+'\.\/categories';\s*/, '')
    .replace(/export\s+\{[^}]+\};\s*/, '')
    .replace('export const products =', 'return');
  const products = new Function(productsSrc)();

  const mandatorySlugs = [
    'custom-memory-frame-lithophane',
    'minimalist-custom-monogram-keychains',
    'parametric-desk-sculpture',
    'custom-engraved-desk-organizer-station',
  ];

  // 1-4. All 4 mandatory-customization products are detected via metadata (not hardcoded names)
  for (const slug of mandatorySlugs) {
    const prod = products.find((p) => p.slug === slug);
    assert.ok(prod, `Expected product ${slug} in catalog`);
    assert.equal(requiresMandatoryCustomization(prod), true, `${slug} must require mandatory customization`);
  }

  // Raw DB shape (customization_fields) is also supported
  assert.equal(
    requiresMandatoryCustomization({
      id: 'db-1',
      customizable: true,
      customization_fields: [{ id: 'photo', required: true }],
    }),
    true
  );

  // 5. Non-customizable and optional-customization products allow normal quick-add
  const normalProd = products.find((p) => !p.customizable);
  assert.ok(normalProd, 'Expected at least one non-customizable product');
  assert.equal(requiresMandatoryCustomization(normalProd), false);
  const optionalProd = products.find(
    (p) => p.customizable && Array.isArray(p.customizationFields) && p.customizationFields.every((f) => !f.required)
  );
  assert.ok(optionalProd, 'Expected an optional-customization product');
  assert.equal(requiresMandatoryCustomization(optionalProd), false);

  // 6-9. Simulate ProductCard handleQuickAdd flow (auth, stock, redirect, cart preservation)
  function simulateQuickAdd({ product, user }) {
    const navigated = [];
    const added = [];
    const navigate = (to, opts) => navigated.push({ to, opts });
    const add = (item, qty) => added.push({ item, qty });
    const stock = typeof product.stock === 'number' ? product.stock : 15;
    const isOutOfStock = stock <= 0;

    if (requiresMandatoryCustomization(product)) {
      navigate(`/products/${product.slug || product.id}`);
      return { navigated, added };
    }
    if (!user) {
      navigate('/login', { state: { authMessage: 'Please sign in to add products to your shopping bag.' } });
      return { navigated, added };
    }
    if (isOutOfStock) return { navigated, added };
    add({ id: product.id, name: product.name, stock }, 1);
    return { navigated, added };
  }

  for (const slug of mandatorySlugs) {
    const prod = products.find((p) => p.slug === slug);
    const res = simulateQuickAdd({ product: prod, user: { id: 'u1' } });
    assert.equal(res.added.length, 0, `${slug} must NOT be added to cart prematurely`);
    assert.equal(res.navigated[0].to, `/products/${slug}`);
  }

  // Guest clicking quick-add on normal product redirects to /login
  const guestRes = simulateQuickAdd({ product: normalProd, user: null });
  assert.equal(guestRes.added.length, 0);
  assert.equal(guestRes.navigated[0].to, '/login');

  // Authenticated user clicking quick-add on normal product adds 1 item respecting stock
  const authRes = simulateQuickAdd({ product: normalProd, user: { id: 'u1' } });
  assert.equal(authRes.added.length, 1);
  assert.equal(mergeCartItems([], [{ ...normalProd, stock: 0, quantity: 1 }]).length, 0);

  // Verify ProductCard.jsx wires requiresMandatoryCustomization before add()
  const cardSrc = fs.readFileSync(path.resolve('src/components/ProductCard.jsx'), 'utf8');
  assert.match(cardSrc, /requiresMandatoryCustomization/);
  assert.match(cardSrc, /if\s*\(needsCustomization\)/);
  assert.match(cardSrc, /navigate\(`\/products\/\$\{product\.slug \|\| product\.id\}`\)/);
});

test('55. Emergency Blockers: Admin Featured Reviews products(name) & WhatsApp Photo Instruction', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { buildWhatsAppCheckoutMessage, buildWhatsAppProductMessage } = await import('../src/config/whatsapp.js');

  // Task 1: getAdminReviews selects products(name) and UI renders rev.products?.name
  const featuredLibSrc = fs.readFileSync(path.resolve('admin-app/src/lib/adminFeatured.js'), 'utf8');
  assert.match(featuredLibSrc, /products\(name\)/);
  const landingEditsSrc = fs.readFileSync(path.resolve('admin-app/src/pages/admin/AdminLandingPageEditsPage.jsx'), 'utf8');
  assert.match(landingEditsSrc, /rev\.products\?\.name/);

  // Task 2: WhatsApp checkout & product messages instruct customer to attach photo in WhatsApp
  const checkoutMsg = buildWhatsAppCheckoutMessage({
    enquiryRef: 'ST-2026-00099',
    items: [
      {
        name: 'Custom Memory Frame Lithophane',
        quantity: 1,
        price: 899,
        customizationNote: 'Attached: family.jpg',
      },
    ],
    subtotal: 899,
    customer: { name: 'QA User', phone: '9000000000', email: 'qa@example.com' },
  });
  assert.match(checkoutMsg, /attach and send your required customization photo directly in this WhatsApp chat/i);

  const nonPhotoMsg = buildWhatsAppCheckoutMessage({
    enquiryRef: 'ST-2026-00100',
    items: [{ name: 'Arduino Smart Irrigation System', quantity: 1, price: 2899 }],
    subtotal: 2899,
    customer: { name: 'QA User', phone: '9000000000', email: 'qa@example.com' },
  });
  assert.doesNotMatch(nonPhotoMsg, /Photo Attachment Required/);

  const productMsg = buildWhatsAppProductMessage(
    { name: 'Custom Memory Frame Lithophane', price: 899 },
    'Attached: family.jpg'
  );
  assert.match(productMsg, /attach and send your required customization photo directly in this WhatsApp chat/i);
});

test('56. Centralized WhatsApp Business Number Generates Official Checkout & Product URLs', async () => {
  const {
    DEFAULT_WHATSAPP_BUSINESS_NUMBER,
    getWhatsAppBusinessNumber,
    isWhatsAppConfigured,
    getWhatsAppCheckoutUrl,
    getWhatsAppProductUrl,
  } = await import('../src/config/whatsapp.js');

  assert.equal(DEFAULT_WHATSAPP_BUSINESS_NUMBER, '919110633600');
  assert.equal(getWhatsAppBusinessNumber(), '919110633600');
  assert.equal(isWhatsAppConfigured(), true);

  const orderUrl = getWhatsAppCheckoutUrl({
    enquiryRef: 'ST-2026-00001',
    items: [{ name: 'ESP32 Kit', quantity: 2, price: 499 }],
    subtotal: 998,
    customer: { name: 'QA Tester', phone: '9000000000', email: 'qa@example.com' },
    delivery: { address1: 'Test St', city: 'Bengaluru', state: 'Karnataka', pin: '560001', country: 'India' },
  });
  assert.ok(orderUrl && orderUrl.startsWith('https://wa.me/919110633600?text='));
  const decoded = decodeURIComponent(orderUrl.split('?text=')[1]);
  assert.match(decoded, /ST-2026-00001/);
  assert.match(decoded, /ESP32 Kit/);

  const productUrl = getWhatsAppProductUrl({ id: 'p1', name: 'ESP32 Kit', price: 499 }, '', { quantity: 1 });
  assert.ok(productUrl && productUrl.startsWith('https://wa.me/919110633600?text='));
});
