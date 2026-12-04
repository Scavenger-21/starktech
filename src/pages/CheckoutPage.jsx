import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import { supabase } from '../lib/supabase';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  getWhatsAppCheckoutUrl,
  formatOrderItemMeta,
  isWhatsAppConfigured,
} from '../config/whatsapp';
import { getCartItemSignature } from '../lib/cartStorage';
import {
  ShoppingBag,
  ChevronRight,
  User,
  MapPin,
  MessageSquare,
  Check,
  AlertCircle,
  Info,
  ChevronDown,
  ExternalLink,
  Plus,
  Minus,
  Trash2,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const VALIDATORS = {
  name: (v) => v.trim().length >= 2 ? null : 'Full name is required.',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Enter a valid email address.',
  phone: (v) => {
    const d = v.replace(/[\s\-().+]/g, '');
    return d.length >= 7 && /^\d+$/.test(d) ? null : 'Enter a valid phone number.';
  },
  address1: (v) => v.trim().length >= 5 ? null : 'Address is required.',
  address2: () => null, // optional
  city: (v) => v.trim().length >= 2 ? null : 'City is required.',
  state: (v) => v.trim().length >= 2 ? null : 'State is required.',
  pin: (v) => /^\d{6}$/.test(v.trim()) ? null : 'Enter a valid 6-digit PIN code.',
  country: (v) => v.trim().length >= 2 ? null : 'Country is required.',
};

function validate(fields) {
  const errors = {};
  for (const [key, fn] of Object.entries(VALIDATORS)) {
    const err = fn(fields[key] || '');
    if (err) errors[key] = err;
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SectionHeader({ icon: Icon, step, title }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="w-8 h-8 rounded-full bg-[#1C232B] flex items-center justify-center shrink-0">
        <span className="text-white text-xs font-bold">{step}</span>
      </div>
      <Icon className="w-4 h-4 text-[#5E6F52]" />
      <h2 className="font-serif text-lg text-[#1F2933]">{title}</h2>
    </div>
  );
}

function FieldError({ msg }) {
  if (!msg) return null;
  return (
    <p className="flex items-center gap-1 mt-1 text-[11px] text-red-500 font-medium">
      <AlertCircle className="w-3 h-3 shrink-0" />
      {msg}
    </p>
  );
}

function FormInput({ label, id, required, error, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#1F2933] mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        id={id}
        className={`w-full bg-white border rounded-xl px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-[#9CA3AF] focus:outline-none transition-colors ${
          error
            ? 'border-red-400 focus:border-red-500'
            : 'border-[#E6E4DF] focus:border-[#5E6F52]'
        }`}
        {...props}
      />
      <FieldError msg={error} />
    </div>
  );
}

function FormSelect({ label, id, required, error, children, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#1F2933] mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <div className="relative">
        <select
          id={id}
          className={`w-full appearance-none bg-white border rounded-xl px-3.5 py-2.5 text-sm text-[#1F2933] focus:outline-none transition-colors pr-9 ${
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E6E4DF] focus:border-[#5E6F52]'
          }`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085] pointer-events-none" />
      </div>
      <FieldError msg={error} />
    </div>
  );
}

// Readable customization/variant summary — same logic used in CartPage
function formatItemMeta(item) {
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
  if (item.customizationNote) parts.push(item.customizationNote);
  return parts.join(' · ');
}

// ---------------------------------------------------------------------------
// Indian states list
// ---------------------------------------------------------------------------

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, totalItems, shippingLabel, taxLabel, updateQty, remove, clear } = useCart();
  const { user, profile, addresses, isAuthenticated } = useAuth();

  // ---- Modal states --------------------------------------------------------
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // ---- Customer information ------------------------------------------------
  const [customer, setCustomer] = useState({
    name: profile?.full_name || user?.name || '',
    email: user?.email || '',
    phone: profile?.phone || user?.phone || '',
  });

  // ---- Delivery address ----------------------------------------------------
  const userAddresses = addresses || [];
  const defaultAddress = userAddresses.find((a) => a.isDefault) || userAddresses[0] || null;

  const [delivery, setDelivery] = useState({
    address1: defaultAddress?.street || '',
    address2: defaultAddress?.address_line_2 || '',
    city: defaultAddress?.city || '',
    state: defaultAddress?.state || '',
    pin: defaultAddress?.pin || '',
    country: defaultAddress?.country || 'India',
  });

  const [selectedSavedAddress, setSelectedSavedAddress] = useState(
    defaultAddress?.id || null
  );

  // ---- Form errors & WhatsApp enquiry state --------------------------------
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [enquiryState, setEnquiryState] = useState(null); // { ref, url, orderId }
  const [confirmRemoveKey, setConfirmRemoveKey] = useState(null);
  const isSubmittingRef = useRef(false);

  // Sync customer data if user logs in during session
  useEffect(() => {
    if (user || profile) {
      setCustomer((prev) => ({
        name: prev.name || profile?.full_name || user?.name || '',
        email: prev.email || user?.email || '',
        phone: prev.phone || profile?.phone || user?.phone || '',
      }));
    }
  }, [user, profile]);

  useEffect(() => {
    if (userAddresses.length > 0 && !delivery.address1) {
      const def = userAddresses.find((a) => a.isDefault) || userAddresses[0];
      if (def) {
        setSelectedSavedAddress(def.id);
        setDelivery({
          address1: def.street || '',
          address2: def.address_line_2 || '',
          city: def.city || '',
          state: def.state || '',
          pin: def.pin || '',
          country: def.country || 'India',
        });
      }
    }
  }, [userAddresses]);

  // ---- Handlers ------------------------------------------------------------

  const handleCustomerChange = (e) => {
    const { name, value } = e.target;
    setCustomer((prev) => ({ ...prev, [name]: value }));
    if (submitted) {
      const err = VALIDATORS[name]?.(value);
      setErrors((prev) => ({ ...prev, [name]: err }));
    }
  };

  const handleDeliveryChange = (e) => {
    const { name, value } = e.target;
    setDelivery((prev) => ({ ...prev, [name]: value }));
    if (submitted) {
      const err = VALIDATORS[name]?.(value);
      setErrors((prev) => ({ ...prev, [name]: err }));
    }
  };

  const handleUseSavedAddress = (addr) => {
    setSelectedSavedAddress(addr.id);
    setDelivery({
      address1: addr.street || '',
      address2: addr.address_line_2 || '',
      city: addr.city || '',
      state: addr.state || '',
      pin: addr.pin || '',
      country: addr.country || 'India',
    });
  };

  // WhatsApp Business Ordering Flow (fails safely if order persistence fails)
  const handleContinueOnWhatsApp = async () => {
    if (isSubmittingRef.current || isSubmitting) return;
    setCheckoutError('');

    if (!items || items.length === 0) {
      setCheckoutError('Your cart is empty. Please add items before continuing to WhatsApp.');
      return;
    }

    // If an order was already created in this checkout session, retry WhatsApp without creating a duplicate order
    if (enquiryState?.url && enquiryState?.orderId) {
      window.open(enquiryState.url, '_blank', 'noopener,noreferrer');
      navigate(`/order-confirmation/${enquiryState.orderId}`, {
        state: { whatsappUrl: enquiryState.url, popupBlocked: false },
      });
      return;
    }

    setSubmitted(true);

    const allFields = { ...customer, ...delivery };
    const newErrors = validate(allFields);
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstKey = Object.keys(newErrors)[0];
      const el = document.getElementById(`field-${firstKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!isWhatsAppConfigured()) {
      setCheckoutError(
        'WhatsApp Business number is not configured. Please set VITE_WHATSAPP_BUSINESS_NUMBER in your environment.'
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    // Open blank tab synchronously during user click to avoid async popup blocking
    let pendingPopup = null;
    try {
      pendingPopup = window.open('', '_blank');
      if (pendingPopup) {
        pendingPopup.opener = null;
      }
    } catch {
      pendingPopup = null;
    }

    try {
      const rpcItems = items.map((it) => ({
        productId: it.id,
        quantity: it.quantity,
        selectedVariants: it.selectedVariants || {},
        customizationSummary: it.customizationNote || it.customizationSummary || '',
      }));

      // 1. Submit order to Supabase RPC (must succeed before WhatsApp or cart clearing)
      const { data, error } = await supabase.rpc('submit_whatsapp_order', {
        p_items: rpcItems,
        p_customer_name: customer.name.trim(),
        p_customer_email: customer.email.trim(),
        p_customer_phone: customer.phone.trim(),
        p_shipping_address: delivery,
        p_notes: 'Placed via WhatsApp Checkout',
      });

      if (error) {
        if (pendingPopup && !pendingPopup.closed) pendingPopup.close();
        setCheckoutError(error.message || 'Unable to submit your order request. Please try again.');
        return;
      }

      if (!data?.orderId || !data?.orderNumber) {
        if (pendingPopup && !pendingPopup.closed) pendingPopup.close();
        setCheckoutError('Order submission failed to return a valid order reference. Please try again.');
        return;
      }

      // 2. Generate WhatsApp link with server-persisted order number
      const whatsappUrl = getWhatsAppCheckoutUrl({
        items,
        subtotal,
        customer,
        delivery,
        enquiryRef: data.orderNumber,
      });

      if (!whatsappUrl) {
        if (pendingPopup && !pendingPopup.closed) pendingPopup.close();
        setCheckoutError(
          `Your order #${data.orderNumber} was saved, but we could not generate the WhatsApp link. Please contact support.`
        );
        return;
      }

      setEnquiryState({ ref: data.orderNumber, url: whatsappUrl, orderId: data.orderId });

      // 3. Navigate the opened WhatsApp window (or detect popup block)
      let popupBlocked = false;
      if (pendingPopup && !pendingPopup.closed) {
        pendingPopup.location.href = whatsappUrl;
      } else {
        const fallbackPopup = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
        popupBlocked = !fallbackPopup || fallbackPopup.closed || typeof fallbackPopup.closed === 'undefined';
      }

      // Persist recovery link in sessionStorage so OrderConfirmationPage survives refreshes
      try {
        sessionStorage.setItem(
          `starx_wa_recovery_${data.orderId}`,
          JSON.stringify({ whatsappUrl, popupBlocked })
        );
      } catch {
        // Ignore storage quota errors
      }

      // 4. Clear cart only when WhatsApp handoff succeeded; preserve on popup block for recovery
      if (!popupBlocked) {
        clear();
      }
      navigate(`/order-confirmation/${data.orderId}`, {
        state: { whatsappUrl, popupBlocked },
      });
    } catch (err) {
      if (pendingPopup && !pendingPopup.closed) pendingPopup.close();
      setCheckoutError(err?.message || 'An unexpected error occurred while submitting your order.');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleIncreaseQty = (item) => {
    const key = getCartItemSignature(item) || item.id;
    setConfirmRemoveKey(null);
    setEnquiryState(null);
    updateQty(key, item.quantity + 1);
  };

  const handleDecreaseQty = (item) => {
    const key = getCartItemSignature(item) || item.id;
    if (item.quantity <= 1) {
      setConfirmRemoveKey(key);
      return;
    }
    setConfirmRemoveKey(null);
    setEnquiryState(null);
    updateQty(key, item.quantity - 1);
  };

  const handleConfirmRemove = (item) => {
    const key = getCartItemSignature(item) || item.id;
    setConfirmRemoveKey(null);
    setEnquiryState(null);
    remove(key);
  };

  // ---- Empty cart guard ----------------------------------------------------
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans flex flex-col justify-between">
        <Navbar
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          cartCount={totalItems}
        />

        <main className="flex-grow flex items-center justify-center px-4 pt-20">
          <div className="bg-white rounded-[32px] border border-[#E6E4DF] shadow-soft p-12 text-center max-w-md w-full space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#F8F7F4] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8 text-[#5E6F52]" />
            </div>
            <h1 className="font-serif text-2xl text-[#1F2933]">Your Cart is Empty</h1>
            <p className="text-sm text-[#667085] leading-relaxed">
              Add products to your cart before proceeding to checkout.
            </p>
            <button
              onClick={() => navigate('/products')}
              className="btn-pill-primary py-3 px-8 text-sm shadow-md"
            >
              Browse Products
            </button>
          </div>
        </main>

        <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />
        <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
        <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onQuickView={(p) => setQuickViewProduct(p)}
        />
        <ProjectConfiguratorModal
          isOpen={isProjectWizardOpen}
          onClose={() => setIsProjectWizardOpen(false)}
        />
        <ProductDetailModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      </div>
    );
  }

  // ---- Main checkout render ------------------------------------------------
  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">

      {/* Navbar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={totalItems}
      />

      <main className="pt-20 sm:pt-28 pb-12 sm:pb-20 flex-grow">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#667085] mb-4 sm:mb-6" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-[#5E6F52] transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF]" />
            <Link to="/cart" className="hover:text-[#5E6F52] transition-colors">Cart</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF]" />
            <span className="text-[#1F2933] font-semibold">Checkout</span>
          </nav>

          {/* Page header */}
          <div className="mb-5 sm:mb-8 pb-3 sm:pb-4 border-b border-[#E6E4DF]">
            <h1 className="text-2xl sm:text-3xl font-serif text-[#1F2933] tracking-tight">
              Checkout
            </h1>
            <p className="text-xs text-[#667085] mt-1">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} · Review your order and enter delivery details
            </p>
          </div>

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">

            {/* ================================================================
                LEFT COLUMN — Forms
            ================================================================ */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-6">

              {/* ---- Saved address banner (authenticated users only) ---- */}
              {isAuthenticated && userAddresses.length > 0 && (
                <div className="bg-white rounded-[24px] border border-[#E6E4DF] shadow-soft p-5">
                  <p className="text-xs font-semibold text-[#5E6F52] mb-3 uppercase tracking-wider">
                    Saved Addresses
                  </p>
                  <div className="space-y-2">
                    {userAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleUseSavedAddress(addr)}
                        className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                          selectedSavedAddress === addr.id
                            ? 'border-[#5E6F52] bg-[#5E6F52]/5 text-[#1F2933]'
                            : 'border-[#E6E4DF] bg-[#F8F7F4] text-[#667085] hover:border-[#5E6F52]/40'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-semibold text-[#1F2933]">{addr.label || 'Address'}</span>
                            <p className="text-[#667085] mt-0.5">{addr.street}, {addr.city}, {addr.state} – {addr.pin}</p>
                          </div>
                          {selectedSavedAddress === addr.id && (
                            <span className="w-5 h-5 rounded-full bg-[#5E6F52] flex items-center justify-center shrink-0 ml-2">
                              <Check className="w-3 h-3 text-white" />
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ---- Section 1: Contact Information ---- */}
              <div className="bg-white rounded-[24px] border border-[#E6E4DF] shadow-soft p-6">
                <SectionHeader icon={User} step="1" title="Contact Information" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Full Name"
                      id="field-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Alex Morgan"
                      required
                      value={customer.name}
                      onChange={handleCustomerChange}
                      error={errors.name}
                    />
                  </div>
                  <FormInput
                    label="Email Address"
                    id="field-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    value={customer.email}
                    onChange={handleCustomerChange}
                    error={errors.email}
                  />
                  <FormInput
                    label="Phone Number"
                    id="field-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    required
                    value={customer.phone}
                    onChange={handleCustomerChange}
                    error={errors.phone}
                  />
                </div>

                {/* Guest notice */}
                {!isAuthenticated && (
                  <div className="mt-4 flex items-start gap-2 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3.5 py-3">
                    <Info className="w-4 h-4 text-[#5E6F52] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#667085]">
                      You're checking out as a guest.{' '}
                      <button
                        type="button"
                        className="text-[#5E6F52] font-semibold hover:underline"
                        onClick={() => setIsAuthOpen(true)}
                      >
                        Sign in
                      </button>{' '}
                      to use saved addresses and track your orders.
                    </p>
                  </div>
                )}
              </div>

              {/* ---- Section 2: Delivery Address ---- */}
              <div className="bg-white rounded-2xl sm:rounded-[24px] border border-[#E6E4DF] shadow-soft p-4 sm:p-6">
                <SectionHeader icon={MapPin} step="2" title="Delivery Address" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Address Line 1"
                      id="field-address1"
                      name="address1"
                      type="text"
                      autoComplete="address-line1"
                      placeholder="House/Flat No., Street, Area"
                      required
                      value={delivery.address1}
                      onChange={handleDeliveryChange}
                      error={errors.address1}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Address Line 2"
                      id="field-address2"
                      name="address2"
                      type="text"
                      autoComplete="address-line2"
                      placeholder="Landmark, Building Name (optional)"
                      value={delivery.address2}
                      onChange={handleDeliveryChange}
                      error={errors.address2}
                    />
                  </div>
                  <FormInput
                    label="City"
                    id="field-city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="e.g. Mumbai"
                    required
                    value={delivery.city}
                    onChange={handleDeliveryChange}
                    error={errors.city}
                  />
                  <FormInput
                    label="PIN Code"
                    id="field-pin"
                    name="pin"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder="6-digit PIN"
                    maxLength={6}
                    required
                    value={delivery.pin}
                    onChange={handleDeliveryChange}
                    error={errors.pin}
                  />
                  <FormSelect
                    label="State"
                    id="field-state"
                    name="state"
                    autoComplete="address-level1"
                    required
                    value={delivery.state}
                    onChange={handleDeliveryChange}
                    error={errors.state}
                  >
                    <option value="">Select state…</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </FormSelect>
                  <FormInput
                    label="Country"
                    id="field-country"
                    name="country"
                    type="text"
                    autoComplete="country-name"
                    required
                    value={delivery.country}
                    onChange={handleDeliveryChange}
                    error={errors.country}
                  />
                </div>
              </div>

              {/* ---- Section 3: Order via WhatsApp ---- */}
              <div className="bg-white rounded-2xl sm:rounded-[24px] border border-[#E6E4DF] shadow-soft p-4 sm:p-6">
                <SectionHeader icon={MessageSquare} step="3" title="Order Method" />

                {/* WhatsApp Business option — active */}
                <div className="flex items-start gap-3 p-4 rounded-2xl border-2 border-[#5E6F52] bg-[#5E6F52]/5">
                  <div className="w-5 h-5 rounded-full border-2 border-[#5E6F52] flex items-center justify-center shrink-0 mt-0.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#5E6F52]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1F2933]">WhatsApp Business Ordering</span>
                      <span className="text-[10px] font-semibold bg-[#5E6F52]/15 text-[#5E6F52] px-2 py-0.5 rounded-full uppercase tracking-wide">
                        Active
                      </span>
                    </div>
                    <p className="text-xs text-[#667085] mt-1">
                      Send your prefilled order summary directly to STARX LABS on WhatsApp to confirm availability, shipping, and payment.
                    </p>
                  </div>
                </div>

                {/* Order confirmation boundary note */}
                <div className="mt-4 flex items-start gap-2 bg-[#1C232B]/5 border border-[#1C232B]/10 rounded-xl px-3.5 py-3">
                  <Info className="w-4 h-4 text-[#1C232B] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#667085]">
                    <span className="font-semibold text-[#1F2933]">Cart preserved on return.</span>{' '}
                    Opening WhatsApp sends an order enquiry only — your order is not confirmed or paid until our team confirms with you on WhatsApp.
                  </p>
                </div>
              </div>

            </div>

            {/* ================================================================
                RIGHT COLUMN — Order Summary
            ================================================================ */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-[28px] border border-[#E6E4DF] shadow-soft p-6 sticky top-28 space-y-5">

                <h2 className="font-serif text-xl text-[#1F2933] pb-4 border-b border-[#E6E4DF]">
                  Order Summary
                </h2>

                {/* Item list */}
                <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                  {items.map((item) => {
                    const meta = formatOrderItemMeta(item) || formatItemMeta(item);
                    const itemKey = getCartItemSignature(item) || item.id;
                    const atMaxStock =
                      typeof item.stock === 'number' && item.stock > 0 && item.quantity >= item.stock;
                    const isConfirmingRemove = confirmRemoveKey === itemKey;

                    return (
                      <div key={itemKey} className="flex items-start gap-3">
                        {/* Thumbnail */}
                        <div className="relative shrink-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover border border-[#E6E4DF]"
                          />
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#1C232B] text-white text-[10px] font-bold flex items-center justify-center">
                            {item.quantity}
                          </span>
                        </div>

                        {/* Details & Quantity Controls */}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#1F2933] leading-snug line-clamp-2">
                            {item.name}
                          </p>
                          {meta && (
                            <p className="text-[10px] text-[#5E6F52] mt-0.5 leading-snug line-clamp-2">
                              {meta}
                            </p>
                          )}
                          <p className="text-xs text-[#667085] mt-0.5">
                            ₹{item.price.toLocaleString('en-IN')} × {item.quantity}
                          </p>

                          {/* Compact Quantity Controls */}
                          <div className="mt-2 flex items-center gap-2 flex-wrap">
                            <div className="inline-flex items-center border border-[#E6E4DF] bg-[#F8F7F4] rounded-full">
                              <button
                                type="button"
                                onClick={() => handleDecreaseQty(item)}
                                aria-label={`Decrease quantity of ${item.name}`}
                                className="w-6 h-6 flex items-center justify-center text-xs text-[#1F2933] hover:bg-white rounded-l-full transition-colors cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-semibold text-[#1F2933] px-2.5 tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={atMaxStock}
                                onClick={() => handleIncreaseQty(item)}
                                aria-label={`Increase quantity of ${item.name}`}
                                className="w-6 h-6 flex items-center justify-center text-xs text-[#1F2933] hover:bg-white rounded-r-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            {isConfirmingRemove ? (
                              <div className="inline-flex items-center gap-1.5 text-[11px] bg-red-50 border border-red-200 rounded-full px-2.5 py-0.5">
                                <span className="text-red-700 font-medium">Remove?</span>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmRemove(item)}
                                  className="font-semibold text-red-600 hover:underline cursor-pointer"
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveKey(null)}
                                  className="text-[#667085] hover:text-[#1F2933] cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveKey(itemKey)}
                                aria-label={`Remove ${item.name}`}
                                title="Remove item"
                                className="text-[#667085] hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Item subtotal */}
                        <div className="shrink-0">
                          <span className="font-serif font-bold text-sm text-[#1F2933]">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pricing breakdown */}
                <div className="border-t border-[#E6E4DF] pt-4 space-y-2.5 text-xs text-[#667085]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-serif font-bold text-[#1F2933] text-sm">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="text-[#667085]">{shippingLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax</span>
                    <span className="text-[#667085]">{taxLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span className="text-[#667085]">——</span>
                  </div>
                </div>

                {/* Total notice */}
                <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl p-4">
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-sm font-bold text-[#1F2933]">Current Subtotal</span>
                    <span className="font-serif font-bold text-xl text-[#1F2933]">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#667085] leading-relaxed">
                    Estimated subtotal. Final amount including shipping and applicable taxes will be confirmed on WhatsApp.
                  </p>
                </div>

                {/* Error Banner */}
                {checkoutError && (
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold">Unable to Open WhatsApp</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed">{checkoutError}</p>
                    </div>
                  </div>
                )}

                {/* Post-redirect Enquiry Notice */}
                {enquiryState && (
                  <div className="p-4 rounded-2xl bg-[#F4F6F3] border border-[#C8D3C3] text-xs text-[#1F2933] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#5E6F52]">WhatsApp Enquiry Ready</span>
                      <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded-full border border-[#E6E4DF]">
                        {enquiryState.ref}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#667085] leading-relaxed">
                      Your cart is preserved if you return without sending. Orders are confirmed only after speaking with our team on WhatsApp.
                    </p>
                    <a
                      href={enquiryState.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5E6F52] hover:underline"
                    >
                      <span>Open WhatsApp again</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Primary CTA — WhatsApp Business ordering */}
                <button
                  type="button"
                  id="btn-proceed-whatsapp"
                  onClick={handleContinueOnWhatsApp}
                  disabled={isSubmitting}
                  className="w-full btn-pill-primary justify-center py-4 text-sm shadow-md gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>{isSubmitting ? 'Creating Order Request…' : 'Continue on WhatsApp'}</span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#667085] text-center">
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#5E6F52]" />
                  <span>Works with WhatsApp Mobile and WhatsApp Web. No online payment required here.</span>
                </div>

              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />

      {/* Shared Overlays */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onQuickView={(p) => setQuickViewProduct(p)}
      />
      <ProjectConfiguratorModal
        isOpen={isProjectWizardOpen}
        onClose={() => setIsProjectWizardOpen(false)}
      />
      <ProductDetailModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
