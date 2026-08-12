import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Eye } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';

/**
 * ProductCard Component
 *
 * Reusable product card matching the locked Stark Tech design system.
 * Inherits typography, borders, shadows, and hover interactions from BestSellers.jsx.
 *
 * @param {Object} props
 * @param {Object} props.product - Normalized product data
 */
export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { isWishlisted, toggle } = useWishlist();

  if (!product) return null;

  const wishlisted = isWishlisted(product.id);

  const handleCardClick = () => {
    navigate(`/products/${product.slug || product.id}`);
  };

  const handleWishlistClick = (e) => {
    e.stopPropagation();
    toggle(product.id);
  };

  return (
    <div 
      onClick={handleCardClick}
      className="group bg-white rounded-[24px] p-3.5 sm:p-4 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex flex-col justify-between cursor-pointer"
    >
      <div>
        {/* Proportional Image Container */}
        <div className="relative rounded-2xl overflow-hidden h-44 sm:h-48 bg-[#F3F1EC] border border-[#E6E4DF]/50 mb-3">
          <img 
            src={product.image} 
            alt={product.name}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=1000&auto=format&fit=crop';
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />

          {/* Tag Badge */}
          {product.tag && (
            <div className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-[#E6E4DF] text-[10px] font-semibold text-[#1F2933] shadow-xs">
              {product.tag}
            </div>
          )}

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md border border-[#E6E4DF] flex items-center justify-center transition-all ${
              wishlisted 
                ? 'text-red-500 border-red-200 bg-red-50' 
                : 'text-[#1F2933] hover:text-red-500 hover:border-red-200'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-red-500' : ''}`} />
          </button>

          {/* Quick Details Hover Overlay */}
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="bg-white text-[#1F2933] px-3.5 py-1.5 rounded-full font-medium text-[11px] shadow-md flex items-center gap-1.5 group-hover:translate-y-0 transform translate-y-2 transition-all">
              <Eye className="w-3.5 h-3.5 text-[#5E6F52]" />
              <span>View Details</span>
            </span>
          </div>
        </div>

        {/* Category / SubCategory */}
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5E6F52] block mb-1">
          {product.category} {product.subCategory ? `• ${product.subCategory}` : ''}
        </span>

        {/* Title */}
        <h3 className="font-serif text-base font-normal text-[#1F2933] leading-snug mb-2 group-hover:text-[#5E6F52] transition-colors line-clamp-2">
          {product.name}
        </h3>
      </div>

      {/* Pricing & Details Action */}
      <div className="pt-2.5 border-t border-[#E6E4DF] flex items-center justify-between">
        <div>
          <span className="text-[9px] uppercase tracking-wider text-[#667085] block">Price</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm sm:text-base font-serif font-bold text-[#1F2933]">
              {product.priceDisplay || `₹${product.price?.toLocaleString('en-IN')}`}
            </span>
            {product.originalPrice && (
              <span className="text-[11px] text-[#667085] line-through">
                ₹{product.originalPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>
        </div>

        <span className="text-xs font-semibold text-[#5E6F52] group-hover:underline">
          View Product →
        </span>
      </div>

    </div>
  );
}
