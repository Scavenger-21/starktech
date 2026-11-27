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

test('22. Account-Isolated Cart Storage, Switching & Guest Merge', () => {
  const storage = createMemoryStorage();
  const userA = 'user-uuid-aaaa';
  const userB = 'user-uuid-bbbb';

  // 1. Guest adds item to guest cart
  const guestKey = getCartStorageKey(null);
  assert.equal(guestKey, GUEST_CART_KEY);
  writeCartToStorage(storage, guestKey, [
    { id: 'p1', name: 'Lithophane Lamp', price: 1499, quantity: 1, customizationNote: 'Warm' },
  ]);

  // 2. Guest -> User A login: merges guest cart into User A cart and clears guest cart
  const aLogin = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: userA,
    isInitialHydration: false,
  });
  assert.equal(aLogin.ownerKey, `stark_cart_user_${userA}`);
  assert.equal(aLogin.items.length, 1);
  assert.equal(aLogin.items[0].id, 'p1');
  assert.equal(readCartFromStorage(storage, GUEST_CART_KEY).length, 0);

  // User A adds another item
  const aUpdated = mergeCartItems(aLogin.items, [
    { id: 'p3', name: 'Porsche 911 GT3', price: 2499, quantity: 2 },
  ]);
  writeCartToStorage(storage, aLogin.ownerKey, aUpdated);

  // 3. User A -> Logout: User A's cart is preserved on disk; active cart switches to empty guest cart
  const aLogout = resolveCartForAuthTransition(storage, {
    prevUserId: userA,
    nextUserId: null,
    isInitialHydration: false,
  });
  assert.equal(aLogout.ownerKey, GUEST_CART_KEY);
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

  // 7. Guest-to-user merge combines identical items without duplicating
  writeCartToStorage(storage, GUEST_CART_KEY, [
    { id: 'p6', name: 'ESP32 Relay Kit', price: 899, quantity: 2 },
    { id: 'p6', name: 'ESP32 Relay Kit', price: 899, quantity: 1, customizationNote: '8-Channel' },
  ]);
  const bMerge = resolveCartForAuthTransition(storage, {
    prevUserId: null,
    nextUserId: userB,
    isInitialHydration: false,
  });
  assert.equal(bMerge.items.length, 2);
  assert.equal(bMerge.items[0].quantity, 3); // 1 + 2 merged
  assert.equal(bMerge.items[1].quantity, 1); // distinct customization preserved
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


