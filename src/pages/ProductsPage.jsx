import React, { useState, useMemo, useEffect } from 'react';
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
import { getProducts, getCategories, filterProductsByCategory, resolveCanonicalCategory } from '../lib/catalog';
import { searchProducts } from '../lib/search';
import { Search, SlidersHorizontal, X, Box, RotateCcw, AlertCircle } from 'lucide-react';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { items, totalItems, updateQty, remove, clear } = useCart();

  const [allProducts, setAllProducts] = useState([]);
  const [businessCats, setBusinessCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [prods, cats] = await Promise.all([
          getProducts(),
          getCategories()
        ]);
        setAllProducts(prods);
        setBusinessCats(cats);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch product catalog from Supabase:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Calculate highest product price for dynamic slider max
  const maxCatalogPrice = useMemo(() => {
    if (allProducts.length === 0) return 10000;
    return Math.max(...allProducts.map((p) => p.price || 0), 10000);
  }, [allProducts]);

  // Derived filtered products list performing client-side operations over Supabase data
  const filteredProducts = useMemo(() => {
    const priceMaxNum = priceMaxParam ? parseFloat(priceMaxParam) : null;
    let result = [...allProducts];

    // 1. Category Filter
    result = filterProductsByCategory(result, categoryParam);

    // 2. Search Query Filter (shared ranked + alias-aware searchProducts)
    const hasSearchQuery = Boolean(searchQuery && searchQuery.trim() !== '');
    if (hasSearchQuery) {
      result = searchProducts(result, searchQuery);
    }

    // 3. Max Price Filter
    if (priceMaxNum !== null && !isNaN(priceMaxNum) && priceMaxNum > 0) {
      result = result.filter((p) => p.price <= priceMaxNum);
    }

    // 4. Sorting (preserve search relevance when sortParam is 'featured' with active query)
    if (!(hasSearchQuery && sortParam === 'featured')) {
      switch (sortParam) {
        case 'price-low':
          result.sort((a, b) => a.price - b.price);
          break;
        case 'price-high':
          result.sort((a, b) => b.price - a.price);
          break;
        case 'name-az':
          result.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'name-za':
          result.sort((a, b) => b.name.localeCompare(a.name));
          break;
        case 'featured':
        default:
          result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
          break;
      }
    }

    return result;
  }, [allProducts, categoryParam, searchQuery, sortParam, priceMaxParam]);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
        <Navbar 
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          cartCount={totalItems}
        />
        <main className="pt-32 pb-16 flex-grow flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#E6E4DF] border-t-[#5E6F52] rounded-full animate-spin"></div>
            <p className="text-xs text-[#667085] font-medium tracking-wide">Loading catalog...</p>
          </div>
        </main>
        <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
        <Navbar 
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          cartCount={totalItems}
        />
        <main className="pt-32 pb-16 flex-grow flex items-center justify-center">
          <div className="bg-white rounded-[32px] p-10 text-center border border-[#E6E4DF] shadow-soft max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FDF2F2] text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-xl font-bold text-[#1F2933]">Connection Error</h1>
            <p className="text-xs text-[#667085] leading-relaxed">
              We encountered an issue loading products from the database. Please try again later.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="btn-pill-primary text-xs py-3 px-6 shadow-xs"
            >
              Retry Connection
            </button>
          </div>
        </main>
        <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />
      </div>
    );
  }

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
      <main className="pt-20 sm:pt-28 pb-12 sm:pb-20 flex-grow">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="mb-5 sm:mb-8">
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
          <div className="bg-white rounded-2xl sm:rounded-[24px] p-3 sm:p-4 border border-[#E6E4DF] shadow-soft mb-4 sm:mb-6 space-y-3 sm:space-y-4">
            
            {/* Top Bar: Search input & Sort dropdown */}
            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center justify-between">
              
              {/* Live Search Input */}
              <div className="relative w-full sm:max-w-md">
                <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => updateQueryParam('search', e.target.value)}
                  placeholder="Search products, sensors, ESP32..."
                  className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl pl-10 pr-9 py-2.5 sm:py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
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
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-end min-w-0">
                
                {/* Max Price Filter Slider */}
                <div className="flex items-center gap-2 bg-[#F8F7F4] border border-[#E6E4DF] px-3 py-2 sm:py-1.5 rounded-xl text-xs w-full sm:w-auto min-w-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#5E6F52] shrink-0" />
                  <span className="text-[#667085] shrink-0">Max:</span>
                  <span className="font-semibold text-[#1F2933] shrink-0 min-w-[3.2rem]">
                    {priceMaxParam ? `₹${parseInt(priceMaxParam).toLocaleString('en-IN')}` : 'All'}
                  </span>
                  <input 
                    type="range"
                    min="200"
                    max={maxCatalogPrice}
                    step="100"
                    value={priceMaxParam || maxCatalogPrice}
                    onChange={(e) => updateQueryParam('price_max', e.target.value)}
                    aria-label="Maximum price filter"
                    className="flex-1 sm:w-20 min-w-0 accent-[#5E6F52] cursor-pointer"
                  />
                  {priceMaxParam && (
                    <button 
                      onClick={() => updateQueryParam('price_max', '')}
                      aria-label="Clear price filter"
                      className="text-[#667085] hover:text-red-500 ml-1 shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Sort Dropdown */}
                <select
                  value={sortParam}
                  onChange={(e) => updateQueryParam('sort', e.target.value)}
                  className="w-full sm:w-auto bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2.5 sm:py-2 text-xs font-semibold text-[#1F2933] focus:outline-none focus:border-[#5E6F52] cursor-pointer"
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

            {/* Category Filter Pills (wrap cleanly on narrow screens) */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2.5 border-t border-[#E6E4DF]">
              <button
                type="button"
                onClick={() => updateQueryParam('category', 'All')}
                className={`text-[11px] sm:text-xs font-semibold px-3 sm:px-4 py-1.5 rounded-full transition-all ${
                  categoryParam === 'All'
                    ? 'bg-[#1F2933] text-white shadow-xs'
                    : 'bg-[#F8F7F4] text-[#667085] hover:text-[#1F2933] border border-[#E6E4DF]'
                }`}
              >
                All Products
              </button>

              {businessCats.map((cat) => {
                const selectedCanonical = resolveCanonicalCategory(categoryParam);
                const isSelected =
                  categoryParam === cat.slug ||
                  categoryParam === cat.name ||
                  Boolean(selectedCanonical && selectedCanonical.slug === cat.slug);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => updateQueryParam('category', cat.slug)}
                    className={`text-[11px] sm:text-xs font-semibold px-3 sm:px-4 py-1.5 rounded-full transition-all ${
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
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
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
