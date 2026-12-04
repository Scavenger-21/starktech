import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { getCategories, getProducts, countProductsByCategory } from '../lib/catalog';
import { categories as rawCategories } from '../data/categories';
import { ArrowRight, Grid, Sparkles, Cpu, CircuitBoard, Gift, Zap, Box, AlertCircle } from 'lucide-react';

export default function CategoriesPage() {
  const navigate = useNavigate();
  const { items, totalItems, updateQty, remove, clear } = useCart();
  const [allProducts, setAllProducts] = useState([]);
  const [businessCats, setBusinessCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [failedImages, setFailedImages] = useState({});

  // Modal States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [cats, prods] = await Promise.all([
          getCategories(),
          getProducts()
        ]);
        setBusinessCats(cats);
        setAllProducts(prods);
        setError(null);
      } catch (err) {
        console.error('Failed to load categories/products from Supabase:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Dynamic active product counts per canonical category slug
  const categoryCounts = countProductsByCategory(allProducts);
  const getProductCount = (catSlug) => categoryCounts[catSlug] ?? 0;

  const handleCategoryClick = (catSlug) => {
    navigate(`/products?category=${catSlug}`);
  };

  const getCategoryIcon = (iconName) => {
    switch (iconName) {
      case 'Sparkles': return <Sparkles className="w-4 h-4 text-[#B08D57]" />;
      case 'Gift': return <Gift className="w-4 h-4 text-[#B08D57]" />;
      case 'Cpu': return <Cpu className="w-4 h-4 text-[#5E6F52]" />;
      case 'CircuitBoard': return <CircuitBoard className="w-4 h-4 text-[#5E6F52]" />;
      case 'Zap': return <Zap className="w-4 h-4 text-[#1F2933]" />;
      default: return <Box className="w-4 h-4 text-[#5E6F52]" />;
    }
  };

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
            <p className="text-xs text-[#667085] font-medium tracking-wide">Loading categories...</p>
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
              We encountered an issue connecting to the database. Please check your internet connection or try again later.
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
      
      {/* 1. Header Navigation */}
      <Navbar 
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={totalItems}
      />

      {/* Main Content Area */}
      <main className="pt-20 sm:pt-28 pb-12 sm:pb-16 flex-grow">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          
          {/* Header & Exact Approved Introductory Copy */}
          <div className="mb-5 sm:mb-8 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6E4DF] text-xs font-semibold text-[#5E6F52] mb-3 shadow-xs">
              <Grid className="w-3.5 h-3.5" />
              <span>Product Categories</span>
            </div>
            
            <h1 className="text-3xl sm:text-4xl font-serif text-[#1F2933] tracking-tight mb-3">
              Product Categories
            </h1>
            
            <p className="text-sm sm:text-base text-[#1F2933] font-medium max-w-3xl leading-relaxed">
              Explore engineering projects, smart home solutions, 3D printed products, customized creations, and electronic components.
            </p>
          </div>

          {/* Business Categories Grid (6 Approved Business Categories) */}
          <div className="space-y-4 mb-12">
            <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2.5">
              <h2 className="text-lg sm:text-xl font-serif text-[#1F2933]">
                Categories
              </h2>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5E6F52]">
                {businessCats.length} Categories
              </span>
            </div>

            {businessCats.length === 0 ? (
              <div className="bg-white rounded-[24px] p-10 border border-[#E6E4DF] text-center text-xs text-[#667085]">
                No active categories are currently available in the catalog.
              </div>
            ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {businessCats.map((cat) => {
                const dynamicCount = getProductCount(cat.slug);
                const hasValidImage = Boolean(cat.image && cat.image.trim() && !failedImages[cat.id]);
                return (
                  <div 
                    key={cat.id}
                    onClick={() => handleCategoryClick(cat.slug)}
                    className="group bg-white rounded-2xl sm:rounded-[24px] p-2.5 sm:p-4 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex flex-col justify-between cursor-pointer min-w-0"
                  >
                    <div>
                      {/* Compact Image Banner */}
                      <div className="relative rounded-xl sm:rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-auto sm:h-36 bg-[#F3F1EC] border border-[#E6E4DF]/60 mb-2 sm:mb-3">
                        {hasValidImage ? (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            onError={() => setFailedImages((prev) => ({ ...prev, [cat.id]: true }))}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F3F1EC] to-[#E6E4DF]/60 text-[#5E6F52]">
                            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white/80 border border-[#E6E4DF] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-300">
                              <Box className="w-4 h-4 sm:w-5 sm:h-5 text-[#5E6F52]" />
                            </div>
                            <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-[#667085] px-1 text-center truncate max-w-full">
                              {cat.name}
                            </span>
                          </div>
                        )}
                        <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 bg-white/90 backdrop-blur-md px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold text-[#1F2933] shadow-xs">
                          {dynamicCount} {dynamicCount === 1 ? 'Product' : 'Products'}
                        </div>
                      </div>

                      {/* Primary Category Name */}
                      <h3 className="font-serif text-xs sm:text-lg text-[#1F2933] leading-snug mb-1 group-hover:text-[#5E6F52] transition-colors line-clamp-2">
                        {cat.name}
                      </h3>
                      
                      <p className="hidden sm:block text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2">
                        {cat.description}
                      </p>
                    </div>

                    {/* Footer Action */}
                    <div className="pt-2 sm:pt-2.5 border-t border-[#E6E4DF] flex items-center justify-between text-[11px] sm:text-xs font-semibold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors">
                      <span>View Products</span>
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center shrink-0 group-hover:bg-[#5E6F52] group-hover:text-white group-hover:border-[#5E6F52] transition-all">
                        <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* Sub-Specialties Grid */}
          <div className="bg-white rounded-[28px] p-5 sm:p-8 border border-[#E6E4DF] shadow-soft">
            <div className="mb-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Specialty Collections</span>
              <h3 className="text-xl font-serif text-[#1F2933] mt-0.5">
                Browse by Specialty
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {rawCategories.map((subCat) => (
                <div
                  key={subCat.id}
                  onClick={() => handleCategoryClick(subCat.slug)}
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] hover:bg-white cursor-pointer transition-all duration-200 group min-w-0"
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white border border-[#E6E4DF] flex items-center justify-center shadow-xs shrink-0 group-hover:bg-[#5E6F52] group-hover:text-white transition-colors">
                      {getCategoryIcon(subCat.icon)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-serif text-xs sm:text-sm font-bold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors line-clamp-2 sm:line-clamp-1">
                        {subCat.name}
                      </h4>
                      <p className="hidden sm:block text-[11px] text-[#667085] truncate">
                        {subCat.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#667085] group-hover:text-[#5E6F52] group-hover:translate-x-1 transition-all shrink-0 ml-1" />
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>

      {/* 2. Footer */}
      <Footer 
        onOpenProjectWizard={() => setIsProjectWizardOpen(true)}
      />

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
