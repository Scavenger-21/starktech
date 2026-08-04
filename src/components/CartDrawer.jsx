import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ArrowRight, ShieldCheck, ShoppingBag, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CartDrawer({ isOpen, onClose, cartItems, onUpdateQuantity, onRemoveItem, onClearCart }) {
  const [checkingOut, setCheckingOut] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(false);

  if (!isOpen) return null;

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const freeShippingThreshold = 1499;
  const progress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const handleCheckout = () => {
    setCheckingOut(true);
    setTimeout(() => {
      setCheckingOut(false);
      setCompletedOrder(true);
      onClearCart();
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#5E6F52', '#B08D57', '#1F2933']
      });
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
      <div className="bg-white max-w-md w-full h-full p-6 border-l border-[#E6E4DF] shadow-2xl flex flex-col justify-between relative animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-[#E6E4DF] mb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#5E6F52]" />
              <h3 className="font-serif text-lg font-bold text-[#1F2933]">Your Atelier Bag</h3>
              <span className="text-xs bg-[#F8F7F4] border border-[#E6E4DF] px-2 py-0.5 rounded-full font-semibold">
                {cartItems.reduce((acc, item) => acc + item.quantity, 0)} items
              </span>
            </div>
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          {!completedOrder && (
            <div className="bg-[#F8F7F4] p-3 rounded-2xl border border-[#E6E4DF] mb-4">
              <div className="flex justify-between text-[11px] font-semibold text-[#1F2933] mb-1">
                <span>{subtotal >= freeShippingThreshold ? '🎉 Free Shipping Unlocked!' : `Add ₹${(freeShippingThreshold - subtotal).toLocaleString('en-IN')} for Free Shipping in India`}</span>
              </div>
              <div className="w-full bg-[#E6E4DF] h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#5E6F52] h-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Cart Items */}
        {completedOrder ? (
          <div className="text-center my-auto py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="font-serif text-xl font-bold text-[#1F2933]">Order Placed Successfully!</h4>
            <p className="text-xs text-[#667085] leading-relaxed">
              Your order is dispatched to our workshop floor. Check your email for dispatch tracking.
            </p>
            <button 
              onClick={() => { setCompletedOrder(false); onClose(); }}
              className="btn-pill-primary px-6 py-2.5 text-xs"
            >
              Continue Browsing
            </button>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="text-center my-auto py-12 space-y-3">
            <ShoppingBag className="w-12 h-12 text-[#E6E4DF] mx-auto" />
            <p className="font-serif font-bold text-base text-[#1F2933]">Your bag is currently empty</p>
            <p className="text-xs text-[#667085] max-w-xs mx-auto">
              Explore custom prints, IoT projects, or electronic components.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pr-1 space-y-4 my-2">
            {cartItems.map((item) => (
              <div 
                key={item.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF]"
              >
                <div className="flex items-center gap-3">
                  <img src={item.image} alt={item.name} className="w-14 h-14 rounded-xl object-cover border border-[#E6E4DF]" />
                  <div>
                    <h5 className="font-serif font-bold text-xs text-[#1F2933] line-clamp-1">{item.name}</h5>
                    {item.customizationNote && (
                      <span className="text-[10px] text-[#5E6F52] block italic font-medium">
                        "{item.customizationNote}"
                      </span>
                    )}
                    <span className="font-serif font-bold text-xs text-[#1F2933] block mt-0.5">₹{item.price.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-[#E6E4DF] bg-white rounded-full">
                    <button 
                      onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                      className="w-6 h-6 flex items-center justify-center text-xs hover:bg-[#F8F7F4] rounded-l-full"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-semibold px-2">{item.quantity}</span>
                    <button 
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                      className="w-6 h-6 flex items-center justify-center text-xs hover:bg-[#F8F7F4] rounded-r-full"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button 
                    onClick={() => onRemoveItem(item.id)}
                    className="text-[#667085] hover:text-red-500 transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Checkout */}
        {!completedOrder && cartItems.length > 0 && (
          <div className="pt-4 border-t border-[#E6E4DF] space-y-3">
            <div className="space-y-1.5 text-xs text-[#667085]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-serif font-bold text-[#1F2933] text-sm">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-[#5E6F52] font-semibold">
                  {subtotal >= freeShippingThreshold ? 'FREE' : '₹99'}
                </span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={checkingOut}
              className="w-full btn-pill-primary justify-center py-3.5 text-sm shadow-md"
            >
              <span>{checkingOut ? 'Processing Order...' : 'Proceed to Secure Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#667085] pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#5E6F52]" />
              <span>Encrypted UPI, Cards & NetBanking</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
