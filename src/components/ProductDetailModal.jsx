import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Star, CheckCircle2, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProductDetailModal({ product, onClose, onAddToCart }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [customizationNote, setCustomizationNote] = useState('');
  const [isAdded, setIsAdded] = useState(false);

  useEffect(() => {
    setCustomizationNote('');
    setIsAdded(false);
  }, [product?.id]);

  if (!product) return null;

  const hasFiniteStock = typeof product.stock === 'number' && Number.isFinite(product.stock);
  const isOutOfStock = hasFiniteStock && product.stock <= 0;

  const handleAdd = () => {
    if (!user) {
      onClose();
      navigate('/login', {
        state: { authMessage: 'Please sign in to add products to your shopping bag.' },
      });
      return;
    }
    if (isOutOfStock || !onAddToCart) return;
    onAddToCart({ ...product, customizationNote });
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Image */}
          <div className="relative rounded-2xl overflow-hidden h-72 sm:h-88 bg-[#F3F1EC] border border-[#E6E4DF]">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
            <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-[#1F2933]">
              {product.tag}
            </div>
          </div>

          {/* Details */}
          <div className="space-y-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">
              {product.category} • {product.subCategory}
            </span>

            <h2 className="text-2xl sm:text-3xl font-serif text-[#1F2933] leading-tight">
              {product.name}
            </h2>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-[#1F2933] text-xs font-semibold">
                <Star className="w-4 h-4 text-[#B08D57] fill-[#B08D57]" />
                <span>{product.rating}</span>
                <span className="text-[#667085]">({product.reviewsCount} verified reviews)</span>
              </div>
            </div>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl font-serif font-bold text-[#1F2933]">
                {product.priceDisplay || `₹${product.price}`}
              </span>
              {product.originalPrice && (
                <span className="text-xs text-[#667085] line-through">₹{product.originalPrice}</span>
              )}
            </div>

            <p className="text-xs text-[#667085] leading-relaxed">
              {product.description}
            </p>

            {/* Specifications */}
            {product.specs && (
              <div className="bg-[#F8F7F4] p-3 rounded-2xl border border-[#E6E4DF]">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1F2933] block mb-1.5">Technical Specifications</span>
                <ul className="space-y-1 text-xs text-[#667085]">
                  {product.specs.map((spec, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5E6F52] shrink-0" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Customization Note */}
            {product.customizable && (
              <div className="space-y-1 pt-1">
                <label className="text-xs font-semibold text-[#1F2933] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#B08D57]" />
                  <span>Custom Inscription / Engraving Note</span>
                </label>
                <input 
                  type="text" 
                  value={customizationNote}
                  onChange={(e) => setCustomizationNote(e.target.value)}
                  placeholder="Enter name, initial, or date..."
                  className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3.5 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                />
              </div>
            )}

            <div className="pt-3 flex items-center gap-3">
              <button 
                onClick={handleAdd}
                className="flex-1 btn-pill-primary justify-center py-3 text-xs shadow-md"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isAdded ? 'Added to Bag!' : 'Add to Shopping Bag'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[#667085] pt-1">
              <Shield className="w-3.5 h-3.5 text-[#5E6F52]" />
              <span>Dispatched within 24-48 hours. Guaranteed 100% Quality Assurance.</span>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
