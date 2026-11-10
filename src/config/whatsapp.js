/**
 * STARX LABS WhatsApp Configuration
 * Centralized config for WhatsApp customization and inquiry flows.
 */
export const WHATSAPP_CONFIG = {
  phoneNumber: "919876543210", // Workshop contact number (country code + number)
  formattedPhone: "+91 98765 43210",
  defaultMessage: "Hello STARX LABS team, I would like to inquire about custom engineering & products."
};

/**
 * Builds a direct WhatsApp chat URL with pre-filled product details & optional customization note
 */
export const getWhatsAppProductUrl = (product, customizationNote = '') => {
  const noteText = customizationNote.trim() ? `\n*My Custom Request:* ${customizationNote.trim()}` : '';
  const message = `Hello STARX LABS Team! 👋\n\nI'm interested in custom order options for:\n📦 *Product:* ${product.name}\n💰 *Price:* ₹${product.price?.toLocaleString('en-IN') || product.price}${noteText}\n\nPlease let me know availability and custom build steps.`;
  return `https://wa.me/${WHATSAPP_CONFIG.phoneNumber}?text=${encodeURIComponent(message)}`;
};
