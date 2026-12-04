import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { getCartItemSignature } from '../lib/cartStorage';
import { 
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  ShieldCheck, 
  ChevronRight, 
  RotateCcw,
  Tag
} from 'lucide-react';

export default function CartPage() {
  const navigate = useNavigate();
  const { 
    items, 
    subtotal, 
    totalItems, 
    updateQty, 
    remove, 
    clear
  } = useCart();

  // Modal States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const handleProceedToCheckout = () => {
    navigate('/checkout');
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
      
      {/* Navbar */}
      <Navbar 
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={totalItems}
      />

      {/* Main Cart Area */}
      <main className="pt-20 sm:pt-28 pb-12 sm:pb-20 flex-grow">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#667085] mb-4 sm:mb-6">
            <Link to="/" className="hover:text-[#5E6F52] transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF]" />
            <span className="text-[#1F2933] font-semibold">Shopping Bag</span>
          </nav>

          {/* Page Header */}
          <div className="flex items-center justify-between mb-5 sm:mb-8 pb-3 sm:pb-4 border-b border-[#E6E4DF]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white border border-[#E6E4DF] flex items-center justify-center shadow-xs">
                <ShoppingBag className="w-5 h-5 text-[#5E6F52]" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-serif text-[#1F2933] tracking-tight">
                  Your Bag
                </h1>
                <span className="text-xs text-[#667085]">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} ready for checkout
                </span>
              </div>
            </div>

            {items.length > 0 && (
              <button
                onClick={clear}
                className="text-xs font-semibold text-[#667085] hover:text-red-500 flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Bag</span>
              </button>
            )}
          </div>

          {/* Empty Cart View */}
          {items.length === 0 ? (
            <div className="bg-white rounded-[32px] p-12 text-center border border-[#E6E4DF] shadow-soft max-w-md mx-auto my-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#F8F7F4] text-[#667085] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8 text-[#5E6F52]" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-[#1F2933]">Your Cart is Empty</h2>
              <p className="text-xs text-[#667085] leading-relaxed">
                You haven't added any custom prints, IoT solutions, or electronic components to your bag yet.
              </p>
              <button
                onClick={() => navigate('/products')}
                className="btn-pill-primary text-xs py-3 px-8 shadow-md"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            /* 2-Column Cart Layout */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
              
              {/* Left Column: Cart Items List (8/12 width) */}
              <div className="lg:col-span-8 space-y-3 sm:space-y-4">
                
                {/* Items Container */}
                <div className="space-y-3">
                  {items.map((item) => {
                    const itemSig = getCartItemSignature(item) || item.id;
                    const maxStock = typeof item.stock === 'number' && item.stock > 0 ? item.stock : Infinity;
                    return (
                    <div 
                      key={itemSig}
                      className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[24px] border border-[#E6E4DF] shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4"
                    >
                      {/* Thumbnail & Product Details */}
                      <div className="flex items-start gap-3 sm:gap-4">
                        <img 
                          src={item.image} 
                          alt={item.name} 
                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl object-cover border border-[#E6E4DF] shrink-0"
                        />
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5E6F52]">
                            {item.category || 'Atelier Item'}
                          </span>
                          <h3 className="font-serif text-base font-bold text-[#1F2933] leading-snug">
                            {item.name}
                          </h3>

                          {/* Customization & Variant Summary */}
                          {item.customizationNote && (
                            <div className="text-xs text-[#5E6F52] bg-[#5E6F52]/5 px-2.5 py-1 rounded-lg border border-[#5E6F52]/10 inline-block font-medium">
                              {item.customizationNote}
                            </div>
                          )}

                          <div className="text-xs text-[#667085] pt-0.5">
                            Unit Price: <strong className="text-[#1F2933]">₹{item.price.toLocaleString('en-IN')}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Quantity Controls & Subtotal */}
                      <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto border-t sm:border-t-0 border-[#E6E4DF] pt-3 sm:pt-0">
                        {/* Quantity Buttons */}
                        <div className="flex items-center border border-[#E6E4DF] bg-[#F8F7F4] rounded-full">
                          <button 
                            onClick={() => updateQty(itemSig, item.quantity - 1)}
                            className="w-8 h-8 flex items-center justify-center text-xs hover:bg-white rounded-l-full transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-semibold px-3">{item.quantity}</span>
                          <button 
                            onClick={() => updateQty(itemSig, item.quantity + 1)}
                            disabled={item.quantity >= maxStock}
                            className="w-8 h-8 flex items-center justify-center text-xs hover:bg-white rounded-r-full transition-colors disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Item Subtotal */}
                        <div className="text-right">
                          <span className="text-[10px] text-[#667085] uppercase tracking-wider block">Subtotal</span>
                          <span className="font-serif font-bold text-base text-[#1F2933]">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </div>

                        {/* Remove Action */}
                        <button 
                          onClick={() => remove(itemSig)}
                          aria-label="Remove item"
                          className="text-[#667085] hover:text-red-500 p-1.5 rounded-full hover:bg-red-50 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* Continue Shopping Action Bar */}
                <div className="pt-2 flex justify-between items-center">
                  <button
                    onClick={() => navigate('/products')}
                    className="btn-pill-secondary text-xs py-2.5 px-5"
                  >
                    ← Continue Shopping
                  </button>
                </div>

              </div>

              {/* Right Column: Order Summary Panel (4/12 width) */}
              <div className="lg:col-span-4 bg-white rounded-2xl sm:rounded-[28px] p-4 sm:p-6 border border-[#E6E4DF] shadow-soft space-y-4 sm:space-y-6 sticky top-24 sm:top-28">
                
                <h2 className="text-xl font-serif text-[#1F2933] pb-3 border-b border-[#E6E4DF]">
                  Order Summary
                </h2>

                {/* Summary Figures */}
                <div className="space-y-3 text-xs text-[#667085]">
                  <div className="flex justify-between items-center">
                    <span>Bag Subtotal</span>
                    <span className="font-serif font-bold text-[#1F2933] text-sm">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span>Shipping</span>
                    <span className="text-[#667085]">Calculated at checkout</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span>Tax</span>
                    <span className="text-[#667085]">Calculated at checkout</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span>Discount</span>
                    <span className="text-[#667085]">——</span>
                  </div>

                  <div className="pt-3 border-t border-[#E6E4DF] flex justify-between items-baseline">
                    <span className="text-sm font-bold text-[#1F2933]">Subtotal</span>
                    <span className="text-2xl font-serif font-bold text-[#1F2933]">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Option B: Coupon Placeholder */}
                <div className="pt-2 border-t border-[#E6E4DF]">
                  <div className="flex items-center gap-1.5 text-xs text-[#667085] bg-[#F8F7F4] p-3 rounded-xl border border-[#E6E4DF]">
                    <Tag className="w-3.5 h-3.5 text-[#5E6F52] shrink-0" />
                    <span>Coupon / discount codes are available at checkout</span>
                  </div>
                </div>

                {/* Checkout Primary Action Button */}
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full btn-pill-primary justify-center py-3.5 text-sm shadow-md gap-2"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Trust Badge */}
                <div className="flex items-center justify-center gap-2 text-[11px] text-[#667085] pt-1">
                  <ShieldCheck className="w-4 h-4 text-[#5E6F52]" />
                  <span>Direct order confirmation via WhatsApp Business</span>
                </div>

              </div>

            </div>
          )}

        </div>
      </main>

      {/* Footer */}
      <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />

      {/* Shared Overlays / Modals */}
      <AuthModal 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={items}
        onUpdateQuantity={updateQty}
        onRemoveItem={remove}
        onClearCart={clear}
      />

      <SearchModal 
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onQuickView={(prod) => setQuickViewProduct(prod)}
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
