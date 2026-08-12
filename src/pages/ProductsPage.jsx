import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { filterProducts, getAllProducts, getBusinessCategories } from '../data/productUtils';
import { Search, SlidersHorizontal, X, Box, RotateCcw } from 'lucide-react';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { items, totalItems, updateQty, remove, clear } = useCart();

  // Modal States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Read URL query parameters as the source of truth
  const categoryParam = searchParams.get('category') || 'All';
  const searchQuery = searchParams.get('search') || '';
  const sortParam = searchParams.get('sort') || 'featured';
  const priceMaxParam = searchParams.get('price_max') || '';

  const allProducts = getAllProducts();
  const businessCats = getBusinessCategories();

  // Calculate highest product price for dynamic slider max
  const maxCatalogPrice = useMemo(() => {
    return Math.max(...allProducts.map((p) => p.price || 0), 10000);
  }, [allProducts]);

  // Derived filtered products list using productUtils helper
  const filteredProducts = useMemo(() => {
    const priceMaxNum = priceMaxParam ? parseFloat(priceMaxParam) : null;
    return filterProducts({
      category: categoryParam,
      search: searchQuery,
      sort: sortParam,
      priceMax: priceMaxNum && !isNaN(priceMaxNum) ? priceMaxNum : null
    });
  }, [categoryParam, searchQuery, sortParam, priceMaxParam]);

  // Helper to update individual URL query params cleanly
  const updateQueryParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value && value !== 'All' && value !== '') {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams, { replace: true });
  };

  const handleClearAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = categoryParam !== 'All' || searchQuery !== '' || sortParam !== 'featured' || priceMaxParam !== '';

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
      
      {/* Navbar */}
      <Navbar 
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={totalItems}
      />

      {/* Main Catalog View */}
      <main className="pt-28 pb-20 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6E4DF] text-xs font-semibold text-[#5E6F52] mb-3 shadow-xs">
              <Box className="w-3.5 h-3.5" />
              <span>Workshop Catalog</span>
            </div>
            
            <h1 className="text-3xl sm:text-4xl font-serif text-[#1F2933] tracking-tight mb-2">
              Products & Creations
            </h1>
            <p className="text-sm sm:text-base text-[#667085] max-w-2xl leading-relaxed">
              Explore our inventory of engineered solutions, custom 3D prints, IoT systems, and electronic components.
            </p>
          </div>

          {/* Search & Main Controls Strip */}
          <div className="bg-white rounded-[24px] p-4 border border-[#E6E4DF] shadow-soft mb-6 space-y-4">
            
            {/* Top Bar: Search input & Sort dropdown */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              
              {/* Live Search Input */}
              <div className="relative w-full sm:max-w-md">
                <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => updateQueryParam('search', e.target.value)}
                  placeholder="Search products, sensors, ESP32, lithophanes..."
                  className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl pl-10 pr-9 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                  aria-label="Search products catalog"
                />
                {searchQuery && (
                  <button 
                    onClick={() => updateQueryParam('search', '')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1F2933]"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort & Price Filter Controls */}
              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                
                {/* Max Price Filter Slider */}
                <div className="flex items-center gap-2 bg-[#F8F7F4] border border-[#E6E4DF] px-3 py-1.5 rounded-xl text-xs">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#5E6F52]" />
                  <span className="text-[#667085]">Max:</span>
                  <span className="font-semibold text-[#1F2933]">
                    {priceMaxParam ? `₹${parseInt(priceMaxParam).toLocaleString('en-IN')}` : 'All'}
                  </span>
                  <input 
                    type="range"
                    min="200"
                    max={maxCatalogPrice}
                    step="100"
                    value={priceMaxParam || maxCatalogPrice}
                    onChange={(e) => updateQueryParam('price_max', e.target.value)}
                    className="w-20 accent-[#5E6F52] cursor-pointer"
                  />
                  {priceMaxParam && (
                    <button 
                      onClick={() => updateQueryParam('price_max', '')}
                      className="text-[#667085] hover:text-red-500 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Sort Dropdown */}
                <select
                  value={sortParam}
                  onChange={(e) => updateQueryParam('sort', e.target.value)}
                  className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs font-semibold text-[#1F2933] focus:outline-none focus:border-[#5E6F52] cursor-pointer"
                  aria-label="Sort products"
                >
                  <option value="featured">Featured First</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name-az">Name: A to Z</option>
                  <option value="name-za">Name: Z to A</option>
                </select>

              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-[#E6E4DF] pb-1">
              <button
                type="button"
                onClick={() => updateQueryParam('category', 'All')}
                className={`text-xs font-semibold px-4 py-1.5 rounded-full whitespace-nowrap transition-all ${
                  categoryParam === 'All'
                    ? 'bg-[#1F2933] text-white shadow-xs'
                    : 'bg-[#F8F7F4] text-[#667085] hover:text-[#1F2933] border border-[#E6E4DF]'
                }`}
              >
                All Products
              </button>

              {businessCats.map((cat) => {
                const isSelected = categoryParam === cat.slug || categoryParam === cat.name;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => updateQueryParam('category', cat.slug)}
                    className={`text-xs font-semibold px-4 py-1.5 rounded-full whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-[#1F2933] text-white shadow-xs'
                        : 'bg-[#F8F7F4] text-[#667085] hover:text-[#1F2933] border border-[#E6E4DF]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>

          </div>

          {/* Active Filter Summary Bar */}
          <div className="flex items-center justify-between mb-6 px-1">
            <span className="text-xs font-medium text-[#667085]">
              Showing <strong className="text-[#1F2933]">{filteredProducts.length}</strong> {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>

            {hasActiveFilters && (
              <button
                onClick={handleClearAllFilters}
                className="text-xs font-semibold text-[#5E6F52] hover:text-[#1F2933] flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {/* Product Grid / Empty State */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-[32px] p-12 text-center border border-[#E6E4DF] shadow-soft max-w-md mx-auto my-8 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#F8F7F4] text-[#667085] flex items-center justify-center mx-auto">
                <Box className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-bold text-[#1F2933]">No products match your filters</h3>
              <p className="text-xs text-[#667085] leading-relaxed">
                Try adjusting your search query, clearing category selection, or extending your maximum price threshold.
              </p>
              <button
                onClick={handleClearAllFilters}
                className="btn-pill-primary text-xs py-2.5 px-6"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

        </div>
      </main>

      {/* Footer */}
      <Footer 
        onOpenProjectWizard={() => setIsProjectWizardOpen(true)}
      />

      {/* Shared Modals */}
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
