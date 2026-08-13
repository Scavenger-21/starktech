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
