import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import {
  ShoppingBag,
  ChevronRight,
  User,
  MapPin,
  CreditCard,
  Check,
  AlertCircle,
  Lock,
  Info,
  ChevronDown,
  ShieldCheck,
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

import { openRazorpayCheckout } from '../lib/razorpay';
import { supabase } from '../lib/supabase';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, totalItems, shippingLabel, taxLabel, clear: clearCart } = useCart();
  const { user, profile, addresses, isAuthenticated } = useAuth();
  const { fetchOrders } = useOrders();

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

  // ---- Form errors & loading -----------------------------------------------
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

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

  // Full Razorpay + Edge Function Checkout Flow
  const handleProceedToPayment = async () => {
    setCheckoutError('');
    setSubmitted(true);

    if (!isAuthenticated) {
      setCheckoutError('Please sign in or create an account to proceed with checkout.');
      setIsAuthOpen(true);
      return;
    }

    const allFields = { ...customer, ...delivery };
    const newErrors = validate(allFields);
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstKey = Object.keys(newErrors)[0];
      const el = document.getElementById(`field-${firstKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsProcessing(true);

    try {
      // Step 1: Create Order via Supabase Edge Function (server-side validation)
      const { data: orderRes, error: orderErr } = await supabase.functions.invoke('create-order', {
        body: {
          items: items.map((i) => ({
            productId: i.id,
            quantity: i.quantity,
            selectedVariants: i.selectedVariants || {},
            customizationSummary: i.customizationSummary || '',
          })),
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          shippingAddress: {
            name: customer.name,
            phone: customer.phone,
            street: delivery.address1 + (delivery.address2 ? `, ${delivery.address2}` : ''),
            city: delivery.city,
            state: delivery.state,
            pin: delivery.pin,
            country: delivery.country || 'India',
          },
        },
      });

      if (orderErr || !orderRes?.orderId) {
        // Fallback / Clear error explanation if Edge Function is not yet deployed
        const msg = orderErr?.message || orderRes?.error || 'Server-side order validation failed.';
        if (msg.includes('FunctionsFetchError') || msg.includes('404') || msg.includes('Failed to send a request')) {
          setCheckoutError('Edge Function "create-order" is not deployed yet. Deployment instructions are documented in docs/backend-contract.md.');
        } else {
          setCheckoutError(msg);
        }
        setIsProcessing(false);
        return;
      }

      const orderId = orderRes.orderId;

      // Step 2: Create Razorpay Order via Supabase Edge Function
      const { data: rzpRes, error: rzpErr } = await supabase.functions.invoke('create-razorpay-order', {
        body: { orderId },
      });

      if (rzpErr || !rzpRes?.razorpayOrderId) {
        const msg = rzpErr?.message || rzpRes?.error || 'Failed to initialize Razorpay checkout.';
        setCheckoutError(msg);
        setIsProcessing(false);
        return;
      }

      // Step 3: Launch Razorpay Checkout Widget
      await openRazorpayCheckout({
        razorpayOrderId: rzpRes.razorpayOrderId,
        amount: rzpRes.amount,
        currency: rzpRes.currency || 'INR',
        orderId,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        onSuccess: async (paymentPayload) => {
          // Step 4: Verify Payment HMAC signature server-side
          try {
            const { data: verifyRes, error: verifyErr } = await supabase.functions.invoke('verify-payment', {
              body: {
                orderId,
                razorpayOrderId: paymentPayload.razorpay_order_id,
                razorpayPaymentId: paymentPayload.razorpay_payment_id,
                razorpaySignature: paymentPayload.razorpay_signature,
              },
            });

            if (verifyErr || !verifyRes?.success) {
              setCheckoutError(verifyErr?.message || verifyRes?.error || 'Payment verification failed server-side.');
              setIsProcessing(false);
              return;
            }

            // Payment verified! Refresh orders list, clear cart, navigate
            await fetchOrders();
            clearCart();
            setIsProcessing(false);
            navigate(`/order-confirmation/${orderId}`);
          } catch (vErr) {
            setCheckoutError('Payment signature verification error. Please contact support.');
            setIsProcessing(false);
          }
        },
        onFailure: (err) => {
          setCheckoutError(err.message || 'Payment failed or was cancelled.');
          setIsProcessing(false);
        },
        onDismiss: () => {
          setCheckoutError('Payment process was cancelled. You can retry when ready.');
          setIsProcessing(false);
        },
      });
    } catch (err) {
      console.error('[CheckoutPage] Error:', err);
      setCheckoutError('An unexpected error occurred during checkout. Please try again.');
      setIsProcessing(false);
    }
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

      <main className="pt-28 pb-20 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-[#667085] mb-6" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-[#5E6F52] transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF]" />
            <Link to="/cart" className="hover:text-[#5E6F52] transition-colors">Cart</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF]" />
            <span className="text-[#1F2933] font-semibold">Checkout</span>
          </nav>

          {/* Page header */}
          <div className="mb-8 pb-4 border-b border-[#E6E4DF]">
            <h1 className="text-2xl sm:text-3xl font-serif text-[#1F2933] tracking-tight">
              Checkout
            </h1>
            <p className="text-xs text-[#667085] mt-1">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} · Review your order and enter delivery details
            </p>
          </div>

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* ================================================================
                LEFT COLUMN — Forms
            ================================================================ */}
            <div className="lg:col-span-7 space-y-6">

              {/* ---- Saved address banner (authenticated users only) ---- */}
              {isAuthenticated && user?.addresses?.length > 0 && (
                <div className="bg-white rounded-[24px] border border-[#E6E4DF] shadow-soft p-5">
                  <p className="text-xs font-semibold text-[#5E6F52] mb-3 uppercase tracking-wider">
                    Saved Addresses
                  </p>
                  <div className="space-y-2">
                    {user.addresses.map((addr) => (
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
                      placeholder="e.g. Atharva Khan"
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
              <div className="bg-white rounded-[24px] border border-[#E6E4DF] shadow-soft p-6">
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

              {/* ---- Section 3: Payment Method ---- */}
              <div className="bg-white rounded-[24px] border border-[#E6E4DF] shadow-soft p-6">
                <SectionHeader icon={CreditCard} step="3" title="Payment Method" />

                {/* Razorpay option — not yet active */}
                <div className="flex items-start gap-3 p-4 rounded-2xl border-2 border-[#5E6F52] bg-[#5E6F52]/5">
                  <div className="w-5 h-5 rounded-full border-2 border-[#5E6F52] flex items-center justify-center shrink-0 mt-0.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#5E6F52]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1F2933]">Razorpay</span>
                      <span className="text-[10px] font-semibold bg-[#B08D57]/15 text-[#B08D57] px-2 py-0.5 rounded-full uppercase tracking-wide">
                        Coming Soon
                      </span>
                    </div>
                    <p className="text-xs text-[#667085] mt-1">
                      UPI, Credit/Debit Cards, Net Banking &amp; Wallets via Razorpay.
                    </p>
                    <p className="text-xs text-[#5E6F52] font-medium mt-2">
                      Online payment integration will be activated in the next update.
                    </p>
                  </div>
                </div>

                {/* Architecture note for developers */}
                <div className="mt-4 flex items-start gap-2 bg-[#1C232B]/5 border border-[#1C232B]/10 rounded-xl px-3.5 py-3">
                  <Lock className="w-4 h-4 text-[#1C232B] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#667085]">
                    <span className="font-semibold text-[#1F2933]">Secure payment boundary.</span>{' '}
                    Payment details are handled exclusively by Razorpay.
                    No card or banking credentials are stored by this application.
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
                <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                  {items.map((item) => {
                    const meta = formatItemMeta(item);
                    return (
                      <div key={item.id} className="flex items-start gap-3">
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

                        {/* Details */}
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
                    Final amount including shipping and applicable taxes will be confirmed during payment.
                  </p>
                </div>

                {/* Error Banner */}
                {checkoutError && (
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold">Checkout Error</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed">{checkoutError}</p>
                    </div>
                  </div>
                )}

                {/* Primary CTA — Razorpay payment boundary */}
                <button
                  type="button"
                  id="btn-proceed-payment"
                  disabled={isProcessing}
                  onClick={handleProceedToPayment}
                  className="w-full btn-pill-primary justify-center py-4 text-sm shadow-md gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Processing Order...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Proceed to Payment (Razorpay)</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#667085] text-center">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#5E6F52]" />
                  <span>256-bit SSL encrypted. Payment details processed securely via Razorpay.</span>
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
