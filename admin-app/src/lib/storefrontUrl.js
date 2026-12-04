export function getStorefrontUrl() {
  const configured = (import.meta.env.VITE_STOREFRONT_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    const { hostname } = window.location;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5173';
    }
    if (hostname === 'starxlabs-admin.vercel.app') {
      return 'https://starxlabs-store.vercel.app';
    }
  }
  return '';
}
