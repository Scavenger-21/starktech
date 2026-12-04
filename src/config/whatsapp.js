/**
 * STARX LABS WhatsApp Business Configuration
 * Centralized helpers for WhatsApp Business ordering and product enquiry flows.
 *
 * Phone number is read from VITE_WHATSAPP_BUSINESS_NUMBER with a centralized
 * fallback to the official STARX LABS business number
 * (international digits without '+' or spaces, e.g. 919110633600).
 */

export const DEFAULT_WHATSAPP_BUSINESS_NUMBER = '919110633600';

/**
 * Return the sanitized WhatsApp Business number from environment config,
 * falling back to DEFAULT_WHATSAPP_BUSINESS_NUMBER if not configured.
 * @returns {string}
 */
export function getWhatsAppBusinessNumber() {
  const raw = import.meta.env?.VITE_WHATSAPP_BUSINESS_NUMBER || DEFAULT_WHATSAPP_BUSINESS_NUMBER;
  return String(raw).replace(/\D/g, '') || DEFAULT_WHATSAPP_BUSINESS_NUMBER;
}

/**
 * Check whether VITE_WHATSAPP_BUSINESS_NUMBER is configured with valid digits.
 * @returns {boolean}
 */
export function isWhatsAppConfigured() {
  const digits = getWhatsAppBusinessNumber();
  return digits.length >= 7;
}

/**
 * Build a universal WhatsApp URL (supports mobile WhatsApp & desktop WhatsApp Web).
 * Returns null if VITE_WHATSAPP_BUSINESS_NUMBER is not configured.
 *
 * @param {string} message
 * @returns {string|null}
 */
export function buildWhatsAppUrl(message) {
  const phone = getWhatsAppBusinessNumber();
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Format item variants and customization details into a readable single-line summary.
 * @param {object} item
 * @returns {string}
 */
export function formatOrderItemMeta(item) {
  const parts = [];
  if (item.selectedVariants && typeof item.selectedVariants === 'object') {
    for (const [k, v] of Object.entries(item.selectedVariants)) {
      if (v) parts.push(`${k}: ${v}`);
    }
  }
  if (item.customization && typeof item.customization === 'object') {
    for (const [k, v] of Object.entries(item.customization)) {
      if (v) parts.push(`${k}: ${v}`);
    }
  }
  if (item.customizationSummary) parts.push(item.customizationSummary);
  if (item.customizationNote) parts.push(item.customizationNote);
  return parts.join(' · ');
}

/**
 * Build a prefilled WhatsApp message for a direct single-product enquiry.
 *
 * @param {object} product
 * @param {string} [customizationNote='']
 * @param {object} [options={}]
 * @param {number} [options.quantity=1]
 * @param {string} [options.customerName='']
 * @returns {string}
 */
export function buildWhatsAppProductMessage(product, customizationNote = '', options = {}) {
  const { quantity = 1, customerName = '' } = options;
  const lines = ["Hello STARX LABS! I'm interested in the following product(s):", ''];

  if (customerName && customerName.trim()) {
    lines.push(`*Customer:* ${customerName.trim()}`);
  }

  lines.push(`• *Product:* ${product.name}`);
  lines.push(`• *Quantity:* ${quantity}`);

  if (product.price != null) {
    const unitEstimate = `₹${Number(product.price).toLocaleString('en-IN')}`;
    const totalEstimate = quantity > 1
      ? ` (Est. ₹${(Number(product.price) * quantity).toLocaleString('en-IN')})`
      : '';
    lines.push(`• *Price Estimate:* ${unitEstimate}${totalEstimate}`);
  } else if (product.priceDisplay) {
    lines.push(`• *Price Estimate:* ${product.priceDisplay}`);
  }

  if (customizationNote && customizationNote.trim()) {
    lines.push(`• *Variants / Customizations:* ${customizationNote.trim()}`);
    if (/Attached:/i.test(customizationNote)) {
      lines.push('*Photo Attachment Required:* Please attach and send your required customization photo directly in this WhatsApp chat.');
    }
  }

  lines.push('');
  lines.push('Please share availability, shipping, and confirmation details from STARX LABS.');
  return lines.join('\n');
}

/**
 * Build a direct WhatsApp chat URL for a single product enquiry.
 * Returns null if VITE_WHATSAPP_BUSINESS_NUMBER is not configured.
 *
 * @param {object} product
 * @param {string} [customizationNote='']
 * @param {object} [options={}]
 * @returns {string|null}
 */
export const getWhatsAppProductUrl = (product, customizationNote = '', options = {}) => {
  const message = buildWhatsAppProductMessage(product, customizationNote, options);
  return buildWhatsAppUrl(message);
};

/**
 * Build a prefilled WhatsApp message for a multi-product cart / checkout enquiry.
 *
 * @param {object} params
 * @param {Array<object>} params.items
 * @param {number} params.subtotal
 * @param {object} params.customer
 * @param {object} [params.delivery]
 * @param {string} [params.enquiryRef]
 * @returns {string}
 */
export function buildWhatsAppCheckoutMessage({
  items = [],
  subtotal = 0,
  customer = {},
  delivery = {},
  enquiryRef = '',
}) {
  const lines = ["Hello STARX LABS! I'm interested in the following product(s):", ''];

  if (enquiryRef) {
    lines.push(`*Enquiry Ref:* ${enquiryRef}`);
  }
  if (customer.name) {
    lines.push(`*Customer:* ${customer.name.trim()}`);
  }
  if (customer.phone) {
    lines.push(`*Phone:* ${customer.phone.trim()}`);
  }
  if (customer.email) {
    lines.push(`*Email:* ${customer.email.trim()}`);
  }

  lines.push('');
  lines.push('*Items:*');
  let requiresPhotoInWhatsApp = false;
  items.forEach((item, index) => {
    const qty = item.quantity || 1;
    const pricePart = item.price != null
      ? ` — ₹${(Number(item.price) * qty).toLocaleString('en-IN')} (₹${Number(item.price).toLocaleString('en-IN')} × ${qty})`
      : '';
    lines.push(`${index + 1}. ${item.name} × ${qty}${pricePart}`);

    const meta = formatOrderItemMeta(item);
    if (meta) {
      lines.push(`   _Specs/Custom:_ ${meta}`);
      if (/Attached:/i.test(meta)) {
        requiresPhotoInWhatsApp = true;
      }
    }
  });

  if (requiresPhotoInWhatsApp) {
    lines.push('');
    lines.push('*Photo Attachment Required:* Please attach and send your required customization photo directly in this WhatsApp chat.');
  }

  lines.push('');
  lines.push(`*Estimated Subtotal:* ₹${Number(subtotal || 0).toLocaleString('en-IN')}`);

  if (delivery && delivery.address1) {
    const addressParts = [
      delivery.address1,
      delivery.address2,
      delivery.city,
      delivery.state,
      delivery.pin,
      delivery.country,
    ]
      .map((p) => (p ? String(p).trim() : ''))
      .filter(Boolean);
    if (addressParts.length > 0) {
      lines.push(`*Delivery Address:* ${addressParts.join(', ')}`);
    }
  }

  lines.push('');
  lines.push('Please confirm final total (including shipping/taxes) and payment steps with STARX LABS.');
  return lines.join('\n');
}

/**
 * Build a WhatsApp Business URL for a multi-product cart / checkout enquiry.
 * Returns null if VITE_WHATSAPP_BUSINESS_NUMBER is not configured.
 *
 * @param {object} params
 * @returns {string|null}
 */
export function getWhatsAppCheckoutUrl(params) {
  const message = buildWhatsAppCheckoutMessage(params);
  return buildWhatsAppUrl(message);
}
