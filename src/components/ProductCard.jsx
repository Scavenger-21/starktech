import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Eye, ShoppingBag, Check, Sliders } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { requiresMandatoryCustomization } from '../lib/cartStorage';

/**
 * ProductCard Component
 *
 * Reusable product card matching the locked STARX LABS design system.
 * Inherits typography, borders, shadows, and hover interactions from BestSellers.jsx.
 *
 * @param {Object} props
 * @param {Object} props.product - Normalized product data
 */
export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { isWishlisted, toggle } = useWishlist();
  const { user } = useAuth();
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const wishlisted = isWishlisted(product.id);
  const needsCustomization = requiresMandatoryCustomization(product);
  const stock = typeof product.stock === 'number' ? product.stock : 15;
  const isOutOfStock = stock <= 0;
  const isLowStock = !isOutOfStock && stock <= 5;
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleCardClick = () => {
    navigate(`/products/${product.slug || product.id}`);
  };

  const handleWishlistClick = (e) => {
    e.stopPropagation();
    toggle(product.id);
  };

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (needsCustomization) {
      navigate(`/products/${product.slug || product.id}`);
      return;
    }
    if (!user) {
      navigate('/login', {
        state: { authMessage: 'Please sign in to add products to your shopping bag.' },
      });
      return;
    }
    if (isOutOfStock) return;
    add(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        priceDisplay: product.priceDisplay,
        image: product.image,
        category: product.category,
        stock,
      },
      1
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div 
      onClick={handleCardClick}
      className="group bg-white rounded-2xl sm:rounded-[24px] p-2.5 sm:p-4 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex flex-col justify-between cursor-pointer min-w-0"
    >
      <div>
        {/* Proportional 4:3 Image Container */}
        <div className="relative rounded-xl sm:rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-auto sm:h-48 bg-[#F3F1EC] border border-[#E6E4DF]/50 mb-2 sm:mb-3">
          <img 
            src={product.image} 
            alt={product.name}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop';
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />

          {/* Tag / Discount Badge */}
          {(discountPercent > 0 || product.tag) && (
            <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 bg-white/90 backdrop-blur-md px-2 sm:px-2.5 py-0.5 rounded-full border border-[#E6E4DF] text-[9px] sm:text-[10px] font-semibold text-[#1F2933] shadow-xs max-w-[70%] truncate">
              {discountPercent > 0 ? `${discountPercent}% OFF` : product.tag}
            </div>
          )}

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            className={`absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/90 backdrop-blur-md border border-[#E6E4DF] flex items-center justify-center transition-all ${
              wishlisted 
                ? 'text-red-500 border-red-200 bg-red-50' 
                : 'text-[#1F2933] hover:text-red-500 hover:border-red-200'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-red-500' : ''}`} />
          </button>

          {/* Quick Details Hover Overlay (desktop) */}
          <div className="hidden sm:flex absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center">
            <span className="bg-white text-[#1F2933] px-3.5 py-1.5 rounded-full font-medium text-[11px] shadow-md flex items-center gap-1.5 group-hover:translate-y-0 transform translate-y-2 transition-all">
              <Eye className="w-3.5 h-3.5 text-[#5E6F52]" />
              <span>View Details</span>
            </span>
          </div>
        </div>

        {/* Category & Stock Badge */}
        <div className="flex items-center justify-between gap-1 mb-1">
          <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-[#5E6F52] truncate">
            {product.category}
          </span>
          <span
            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
              isOutOfStock
                ? 'bg-red-50 text-red-600'
                : isLowStock
                ? 'bg-amber-50 text-amber-700'
                : 'bg-[#5E6F52]/10 text-[#5E6F52]'
            }`}
          >
            {isOutOfStock ? 'Out' : isLowStock ? `${stock} left` : 'In Stock'}
          </span>
        </div>

        {/* Title */}
        <h3 className="font-serif text-xs sm:text-base font-normal text-[#1F2933] leading-snug mb-1.5 sm:mb-2 group-hover:text-[#5E6F52] transition-colors line-clamp-2">
          {product.name}
        </h3>
      </div>

      {/* Pricing & Compact Add to Cart Action */}
      <div className="pt-2 sm:pt-2.5 border-t border-[#E6E4DF] flex items-center justify-between gap-1.5">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1 flex-wrap">
            <span className="text-xs sm:text-base font-serif font-bold text-[#1F2933]">
              {product.priceDisplay || `₹${product.price?.toLocaleString('en-IN')}`}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[10px] sm:text-[11px] text-[#667085] line-through">
                ₹{product.originalPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!needsCustomization && isOutOfStock}
          onClick={handleQuickAdd}
          aria-label={needsCustomization ? `Customize ${product.name}` : `Add ${product.name} to cart`}
          className={`shrink-0 inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            added
              ? 'bg-[#5E6F52] text-white'
              : 'bg-[#1F2933] text-white hover:bg-[#5E6F52]'
          }`}
        >
          {needsCustomization ? (
            <>
              <Sliders className="w-3 h-3" />
              <span>Customize</span>
            </>
          ) : (
            <>
              {added ? <Check className="w-3 h-3" /> : <ShoppingBag className="w-3 h-3" />}
              <span>{added ? 'Added' : 'Add'}</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
}
