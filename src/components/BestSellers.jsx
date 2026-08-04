import React, { useState } from 'react';
import { products } from '../data/products';
import { ShoppingBag, Heart, Eye, Check, Star } from 'lucide-react';

export default function BestSellers({ onAddToCart, onQuickView, selectedCategory }) {
  const [wishlist, setWishlist] = useState([]);
  const [activeTab, setActiveTab] = useState('All');
  const [addedItems, setAddedItems] = useState({});

  const toggleWishlist = (id) => {
    setWishlist(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleAdd = (product) => {
    onAddToCart(product);
    setAddedItems(prev => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedItems(prev => ({ ...prev, [product.id]: false }));
    }, 1200);
  };

  const filterCategory = selectedCategory !== 'All' ? selectedCategory : activeTab;

  const filteredProducts = products.filter(p => {
    if (filterCategory === 'All') return true;
    if (filterCategory === '3D Custom Prints') return p.category === '3D Custom Prints';
    if (filterCategory === 'Engineering Projects') return p.category === 'Engineering Projects';
    if (filterCategory === 'Electronics Store') return p.category === 'Electronics Store';
    return p.category.includes(filterCategory) || p.subCategory.includes(filterCategory);
  });

  return (
    <section id="components-store" className="py-16 bg-[#F8F7F4] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Curated Atelier Inventory</span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933] mt-1">
              Featured Creations & Components
            </h2>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 mt-4 md:mt-0 bg-white border border-[#E6E4DF] p-1.5 rounded-full overflow-x-auto shadow-xs">
            {['All', '3D Custom Prints', 'Engineering Projects', 'Electronics Store'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`text-xs font-medium px-4 py-1.5 rounded-full whitespace-nowrap transition-all duration-200 ${
                  activeTab === tab 
                    ? 'bg-[#1F2933] text-white shadow-xs' 
                    : 'text-[#667085] hover:text-[#1F2933]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* 4-Card Desktop Product Grid (lg:grid-cols-4) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredProducts.map((product) => {
            const isWishlisted = wishlist.includes(product.id);
            const isJustAdded = addedItems[product.id];

            return (
              <div 
                key={product.id}
                className="group bg-white rounded-[24px] p-3.5 sm:p-4 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Proportional Image Container */}
                  <div className="relative rounded-2xl overflow-hidden h-44 sm:h-48 bg-[#F3F1EC] border border-[#E6E4DF]/50 mb-3">
                    <img 
                      src={product.image} 
                      alt={product.name}
                      onError={(e) => { e.target.onerror = null; e.target.src = '/images/tree_lamp.png'; }}
                      className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                    />

                    {/* Tag Badge */}
                    <div className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-[#E6E4DF] text-[10px] font-semibold text-[#1F2933] shadow-xs">
                      {product.tag}
                    </div>

                    {/* Wishlist Button */}
                    <button
                      onClick={() => toggleWishlist(product.id)}
                      className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 backdrop-blur-md border border-[#E6E4DF] flex items-center justify-center transition-all ${
                        isWishlisted ? 'text-red-500 border-red-200 bg-red-50' : 'text-[#1F2933] hover:text-red-500'
                      }`}
                      aria-label="Add to Wishlist"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-red-500' : ''}`} />
                    </button>

                    {/* Quick View Button */}
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button
                        onClick={() => onQuickView(product)}
                        className="bg-white text-[#1F2933] px-3.5 py-1.5 rounded-full font-medium text-[11px] shadow-md flex items-center gap-1.5 hover:bg-[#1F2933] hover:text-white transition-all transform translate-y-2 group-hover:translate-y-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Quick View</span>
                      </button>
                    </div>
                  </div>

                  {/* Category */}
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5E6F52] block mb-1">
                    {product.category}
                  </span>

                  {/* Title */}
                  <h3 
                    onClick={() => onQuickView(product)}
                    className="font-serif text-base font-normal text-[#1F2933] leading-snug mb-2 cursor-pointer hover:text-[#5E6F52] transition-colors line-clamp-2"
                  >
                    {product.name}
                  </h3>
                </div>

                {/* Price (Indian Rupees ₹ Format) & Add Button */}
                <div className="pt-2.5 border-t border-[#E6E4DF] flex items-center justify-between">
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-[#667085] block">Pricing</span>
                    <span className="text-sm sm:text-base font-serif font-bold text-[#1F2933]">
                      {product.priceDisplay || `₹${product.price}`}
                    </span>
                  </div>

                  <button
                    onClick={() => handleAdd(product)}
                    className={`btn-pill-primary text-xs py-1.5 px-3 ${
                      isJustAdded ? 'bg-[#5E6F52] text-white' : ''
                    }`}
                  >
                    {isJustAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Quick Add</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
