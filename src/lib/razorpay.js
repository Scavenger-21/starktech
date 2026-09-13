// ---------------------------------------------------------------------------
// razorpay.js — Razorpay Checkout Helper (Frontend)
//
// SECURITY NOTE:
//   Only the Razorpay Key ID (VITE_RAZORPAY_KEY_ID) is used here.
//   The Razorpay Key Secret MUST NEVER appear in this file or any
//   frontend code. It lives exclusively in the Edge Function environment.
// ---------------------------------------------------------------------------

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

/**
 * Dynamically load the Razorpay checkout script.
 * Safe to call multiple times — resolves immediately if already loaded.
 *
 * @returns {Promise<void>}
 */
export function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }

    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', () => reject(new Error('Razorpay script failed to load')));
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Razorpay script failed to load. Check your network connection.'));
    document.head.appendChild(script);
  });
}

/**
 * Open the Razorpay Checkout widget.
 *
 * This function MUST only be called after:
 *   1. Server-side order created in Supabase (via create-order Edge Function)
 *   2. Razorpay order created server-side (via create-razorpay-order Edge Function)
 *   3. Razorpay script loaded
 *
 * @param {object} options
 * @param {string} options.razorpayOrderId   — from create-razorpay-order Edge Function
 * @param {number} options.amount            — in paise (from Edge Function)
 * @param {string} options.currency          — 'INR'
 * @param {string} options.orderId           — Supabase order UUID
 * @param {string} options.customerName
 * @param {string} options.customerEmail
 * @param {string} options.customerPhone
 * @param {function} options.onSuccess       — called with { razorpay_payment_id, razorpay_order_id, razorpay_signature }
 * @param {function} options.onFailure       — called with Error
 * @param {function} options.onDismiss       — called when user closes without paying
 */
export async function openRazorpayCheckout({
  razorpayOrderId,
  amount,
  currency = 'INR',
  orderId,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onFailure,
  onDismiss,
}) {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID;

  if (!keyId) {
    const err = new Error('VITE_RAZORPAY_KEY_ID is not configured. Add it to your .env file.');
    console.error('[razorpay]', err.message);
    if (onFailure) onFailure(err);
    return;
  }

  try {
    await loadRazorpayScript();
  } catch (err) {
    console.error('[razorpay] Script load failed:', err);
    if (onFailure) onFailure(err);
    return;
  }

  const rzp = new window.Razorpay({
    key: keyId,
    amount,
    currency,
    order_id: razorpayOrderId,
    name: 'Stark Tech',
    description: `Order #${orderId}`,
    image: '', // optional: add Stark Tech logo URL
    prefill: {
      name: customerName || '',
      email: customerEmail || '',
      contact: customerPhone || '',
    },
    notes: {
      supabase_order_id: orderId,
    },
    theme: {
      color: '#6F7658', // Stark Tech green
    },
    modal: {
      ondismiss: () => {
        if (onDismiss) onDismiss();
      },
    },
    handler: (response) => {
      // Payment completed on Razorpay side.
      // MUST be verified server-side before trusting.
      if (onSuccess) {
        onSuccess({
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_signature: response.razorpay_signature,
        });
      }
    },
  });

  rzp.on('payment.failed', (response) => {
    const err = new Error(
      response.error?.description || 'Payment failed. Please try again.'
    );
    err.razorpayError = response.error;
    if (onFailure) onFailure(err);
  });

  rzp.open();
}
