import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { getProductBySlug, getProducts, getCategories } from '../lib/catalog';
import { 
  Heart, 
  ShoppingBag, 
  Star, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  ChevronRight, 
  Minus, 
  Plus, 
  AlertCircle,
  Box,
  Upload,
  ArrowRight,
  MessageSquare
} from 'lucide-react';
import { getWhatsAppProductUrl } from '../config/whatsapp';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const { items, totalItems, add, updateQty, remove, clear } = useCart();
  const { isWishlisted, toggle: toggleWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [categoryObj, setCategoryObj] = useState(null);

  // Modal States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Gallery main image state
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Quantity state
  const [quantity, setQuantity] = useState(1);

  // Selected Variants state { "Base Material": "Natural Walnut" }
  const [selectedVariants, setSelectedVariants] = useState({});

  // Customization fields state { "engraving_text": "Happy 2026" }
  const [customizationValues, setCustomizationValues] = useState({});
  const [customizationError, setCustomizationError] = useState('');

  // Added notification feedback
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);

  // Load product data asynchronously from Supabase
  useEffect(() => {
    async function loadProductData() {
      if (!id) return;
      try {
        setLoading(true);
        const prod = await getProductBySlug(id);
        setProduct(prod);
        
        if (prod) {
          // Default variants selection to first option
          const initialVariants = {};
          if (prod.variants) {
            prod.variants.forEach((v) => {
              if (v.options && v.options.length > 0) {
                initialVariants[v.name] = v.options[0];
              }
            });
          }
          setSelectedVariants(initialVariants);
          setCustomizationValues({});

          // Load related products & category metadata
          const [allProds, allCats] = await Promise.all([
            getProducts(),
            getCategories()
          ]);
          
          if (prod.categorySlug) {
            const foundCat = allCats.find((c) => c.slug === prod.categorySlug);
            setCategoryObj(foundCat || null);
          } else {
            setCategoryObj(null);
          }
          
          const filteredRelated = allProds
            .filter((p) => p.categorySlug === prod.categorySlug && p.id !== prod.id && p.slug !== prod.slug)
            .slice(0, 4);
          setRelatedProducts(filteredRelated);
        }
        setError(null);
      } catch (err) {
        console.error('Failed to load product detail from Supabase:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    }
    loadProductData();
  }, [id]);

  // Reset local form states whenever product object changes
  useEffect(() => {
    setSelectedImageIndex(0);
    setQuantity(1);
    setCustomizationError('');
    setIsAddedFeedback(false);
  }, [product]);

  // Image list derivation with fallback
  const galleryImages = useMemo(() => {
    if (!product) return [];
    if (product.images && product.images.length > 0) {
      return product.images;
    }
    return [product.image];
  }, [product]);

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
            <p className="text-xs text-[#667085] font-medium tracking-wide">Loading product details...</p>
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
              We encountered an issue loading this product from the database. Please check your connection or try again later.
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

  // Handle Invalid Product
  if (!product) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
        <Navbar 
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          cartCount={totalItems}
        />
        <main className="pt-32 pb-20 flex-grow flex items-center justify-center">
          <div className="bg-white rounded-[32px] p-10 sm:p-14 text-center border border-[#E6E4DF] shadow-soft max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#F8F7F4] text-[#667085] flex items-center justify-center mx-auto">
              <Box className="w-7 h-7 text-[#5E6F52]" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#1F2933]">Product Not Found</h1>
            <p className="text-xs text-[#667085] leading-relaxed">
              The product you are looking for does not exist or may have been updated in our catalog.
            </p>
            <button 
              onClick={() => navigate('/products')}
              className="btn-pill-primary text-xs py-3 px-6 shadow-xs"
            >
              Browse Products Catalog
            </button>
          </div>
        </main>
        <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />
      </div>
    );
  }

  // Stock status determination
  const stock = product.stock ?? 10;
  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= 5;

  const wishlisted = isWishlisted(product.id);

  // Validate customization fields
  const validateCustomization = () => {
    if (!product.customizable || !product.customizationFields) return true;
    for (const field of product.customizationFields) {
      if (field.required && !customizationValues[field.id]) {
        setCustomizationError(`Please provide required field: ${field.label}`);
        return false;
      }
    }
    setCustomizationError('');
    return true;
  };

  // Build customization note string for CartItem
  const buildCustomizationSummary = () => {
    const parts = [];
    Object.entries(selectedVariants).forEach(([key, val]) => {
      parts.push(`${key}: ${val}`);
    });
    Object.entries(customizationValues).forEach(([_key, val]) => {
      if (val) {
        if (typeof val === 'object' && val.name) {
          parts.push(`Attached: ${val.name}`);
        } else {
          parts.push(`${val}`);
        }
      }
    });
    return parts.join(' | ');
  };

  // Add to Cart handler
  const handleAddToCart = () => {
    if (!validateCustomization()) return;

    const cartProduct = {
      id: product.id,
      name: product.name,
      price: product.price,
      priceDisplay: product.priceDisplay,
      image: product.image,
      category: product.category,
      customizationNote: buildCustomizationSummary()
    };

    add(cartProduct, quantity);
    setIsAddedFeedback(true);
    setTimeout(() => setIsAddedFeedback(false), 2000);
  };

  // Buy Now handler (adds to cart & opens CartDrawer until Checkout page is built in Phase 9)
  const handleBuyNow = () => {
    if (!validateCustomization()) return;

    const cartProduct = {
      id: product.id,
      name: product.name,
      price: product.price,
      priceDisplay: product.priceDisplay,
      image: product.image,
      category: product.category,
      customizationNote: buildCustomizationSummary()
    };

    add(cartProduct, quantity);
    setIsCartOpen(true);
  };

  // Calculate discount percentage if originalPrice exists
  const discountPercent = product.originalPrice && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
      
      {/* 1. Header Navigation */}
      <Navbar 
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={totalItems}
      />

      {/* Main Product Content */}
      <main className="pt-28 pb-20 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center gap-1.5 text-xs text-[#667085] mb-6 overflow-x-auto py-1">
            <Link to="/" className="hover:text-[#5E6F52] transition-colors whitespace-nowrap">Home</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF] shrink-0" />
            <Link to="/categories" className="hover:text-[#5E6F52] transition-colors whitespace-nowrap">Categories</Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF] shrink-0" />
            <Link 
              to={`/products?category=${product.categorySlug || 'All'}`} 
              className="hover:text-[#5E6F52] transition-colors whitespace-nowrap"
            >
              {categoryObj ? categoryObj.name : product.category}
            </Link>
            <ChevronRight className="w-3 h-3 text-[#E6E4DF] shrink-0" />
            <span className="text-[#1F2933] font-semibold truncate max-w-xs">{product.name}</span>
          </nav>

          {/* Above-the-fold Product Hero Area */}
          <div className="bg-white rounded-[32px] p-6 sm:p-10 border border-[#E6E4DF] shadow-soft mb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              
              {/* Left Column: Image Gallery (5/12 width) */}
              <div className="lg:col-span-5 space-y-4">
                {/* Primary Image View */}
                <div className="relative rounded-2xl overflow-hidden h-72 sm:h-96 bg-[#F3F1EC] border border-[#E6E4DF]/60 shadow-xs">
                  <img 
                    src={galleryImages[selectedImageIndex] || product.image} 
                    alt={product.name} 
                    className="w-full h-full object-cover transition-all duration-300"
                  />

                  {/* Tag Badge Overlay */}
                  {product.tag && (
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full border border-[#E6E4DF] text-xs font-semibold text-[#1F2933] shadow-xs">
                      {product.tag}
                    </div>
                  )}

                  {/* Wishlist Floating Button */}
                  <button
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={wishlisted ? "Remove from Wishlist" : "Save to Wishlist"}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-md border border-[#E6E4DF] flex items-center justify-center transition-all ${
                      wishlisted ? 'text-red-500 border-red-200 bg-red-50' : 'text-[#1F2933] hover:text-red-500'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wishlisted ? 'fill-red-500' : ''}`} />
                  </button>
                </div>

                {/* Gallery Thumbnail Selector */}
                {galleryImages.length > 1 && (
                  <div className="flex items-center gap-3 overflow-x-auto pb-1">
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`w-16 h-16 rounded-xl overflow-hidden border transition-all shrink-0 ${
                          selectedImageIndex === idx
                            ? 'border-[#5E6F52] ring-2 ring-[#5E6F52]/20 shadow-xs scale-105'
                            : 'border-[#E6E4DF] opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={imgUrl} alt={`${product.name} thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Product Information & Purchase Controls (7/12 width) */}
              <div className="lg:col-span-7 space-y-5">
                
                {/* Category & Stock Badges */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">
                    {product.category} {product.subCategory ? `• ${product.subCategory}` : ''}
                  </span>

                  {/* Stock Status Indicator */}
                  {isOutOfStock ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                      Out of Stock
                    </span>
                  ) : isLowStock ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                      Low Stock ({stock} left)
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5E6F52]/10 text-[#5E6F52]">
                      In Stock ({stock} available)
                    </span>
                  )}
                </div>

                {/* Product Name */}
                <h1 className="text-2xl sm:text-3xl font-serif text-[#1F2933] leading-tight">
                  {product.name}
                </h1>

                {/* Rating Display (if available in catalog data) */}
                {product.rating && (
                  <div className="flex items-center gap-2 text-xs">
                    <div className="flex items-center gap-1 text-[#1F2933] font-semibold">
                      <Star className="w-4 h-4 text-[#B08D57] fill-[#B08D57]" />
                      <span>{product.rating}</span>
                    </div>
                    {product.reviewsCount && (
                      <span className="text-[#667085]">
                        ({product.reviewsCount} catalog rating score)
                      </span>
                    )}
                  </div>
                )}

                {/* Pricing & Discounts */}
                <div className="flex items-baseline gap-3 pt-1 border-t border-[#E6E4DF] pt-4">
                  <span className="text-3xl font-serif font-bold text-[#1F2933]">
                    {product.priceDisplay || `₹${product.price?.toLocaleString('en-IN')}`}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <>
                      <span className="text-sm text-[#667085] line-through">
                        ₹{product.originalPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#5E6F52] text-white">
                        {discountPercent}% OFF
                      </span>
                    </>
                  )}
                </div>

                {/* Short Description */}
                <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                  {product.description}
                </p>

                {/* Variant Selectors (if present) */}
                {product.variants && product.variants.length > 0 && (
                  <div className="space-y-3 pt-2">
                    {product.variants.map((v) => (
                      <div key={v.name} className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#1F2933] block">
                          {v.name}
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {v.options.map((opt) => {
                            const isSelected = selectedVariants[v.name] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setSelectedVariants((prev) => ({ ...prev, [v.name]: opt }))}
                                className={`text-xs font-medium px-3.5 py-1.5 rounded-xl border transition-all ${
                                  isSelected
                                    ? 'border-[#5E6F52] bg-[#5E6F52]/5 text-[#5E6F52] font-bold shadow-xs'
                                    : 'border-[#E6E4DF] bg-[#F8F7F4] text-[#1F2933] hover:border-[#1F2933]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Customization Fields (if product is customizable) */}
                {product.customizable && product.customizationFields && product.customizationFields.length > 0 && (
                  <div className="bg-[#F8F7F4] p-4 rounded-2xl border border-[#E6E4DF] space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F2933]">
                      <Sparkles className="w-4 h-4 text-[#B08D57]" />
                      <span>Customization Options</span>
                    </div>

                    {product.customizationFields.map((field) => (
                      <div key={field.id} className="space-y-1">
                        <label className="text-xs font-semibold text-[#1F2933] flex items-center justify-between">
                          <span>{field.label} {field.required && <span className="text-red-500">*</span>}</span>
                        </label>

                        {field.type === 'text' && (
                          <input
                            type="text"
                            value={customizationValues[field.id] || ''}
                            onChange={(e) => setCustomizationValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                            placeholder={field.placeholder || 'Enter custom text...'}
                            className="w-full bg-white border border-[#E6E4DF] rounded-xl px-3.5 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                          />
                        )}

                        {field.type === 'textarea' && (
                          <textarea
                            rows={2}
                            value={customizationValues[field.id] || ''}
                            onChange={(e) => setCustomizationValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                            placeholder={field.placeholder || 'Describe requirements...'}
                            className="w-full bg-white border border-[#E6E4DF] rounded-xl px-3.5 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                          />
                        )}

                        {field.type === 'upload' && (
                          <label className="w-full bg-white border border-dashed border-[#E6E4DF] hover:border-[#5E6F52] rounded-xl p-3 flex items-center justify-center gap-2 text-xs text-[#1F2933] cursor-pointer transition-colors">
                            <Upload className="w-4 h-4 text-[#5E6F52]" />
                            <span className="truncate">
                              {customizationValues[field.id]?.name
                                ? `Attached: ${customizationValues[field.id].name}`
                                : 'Upload Image / Reference File'}
                            </span>
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files[0]) {
                                  setCustomizationValues((prev) => ({ ...prev, [field.id]: e.target.files[0] }));
                                }
                              }}
                            />
                          </label>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Customization Validation Error Alert */}
                {customizationError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{customizationError}</span>
                  </div>
                )}

                {/* Quantity Controls & Action Buttons */}
                <div className="pt-3 space-y-3">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-semibold text-[#1F2933]">Quantity:</span>
                    <div className="flex items-center border border-[#E6E4DF] bg-white rounded-full">
                      <button
                        type="button"
                        disabled={quantity <= 1 || isOutOfStock}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-8 h-8 flex items-center justify-center text-xs hover:bg-[#F8F7F4] rounded-l-full disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-semibold px-3">{quantity}</span>
                      <button
                        type="button"
                        disabled={quantity >= stock || isOutOfStock}
                        onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                        className="w-8 h-8 flex items-center justify-center text-xs hover:bg-[#F8F7F4] rounded-r-full disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Action Buttons: Add to Cart & Buy Now */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleAddToCart}
                      className={`flex-1 btn-pill-primary justify-center py-3.5 text-xs sm:text-sm shadow-md gap-2 ${
                        isAddedFeedback ? 'bg-[#5E6F52] text-white' : ''
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>{isAddedFeedback ? 'Added to Bag!' : 'Add to Shopping Bag'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleBuyNow}
                      className="flex-1 btn-pill-accent justify-center py-3.5 text-xs sm:text-sm shadow-md gap-2"
                    >
                      <span>Buy Now</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* WhatsApp Customization CTA */}
                  <div className="p-4 rounded-2xl bg-[#F4F6F3] border border-[#C8D3C3] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                    <div>
                      <h4 className="font-bold text-xs text-[#1F2933]">Need Custom Specs or Bulk Orders?</h4>
                      <p className="text-[11px] text-[#5E6F52] font-medium">Chat directly with our engineering team on WhatsApp.</p>
                    </div>
                    <a
                      href={getWhatsAppProductUrl(product, buildCustomizationSummary())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-pill-primary shrink-0 py-2.5 px-4 text-xs font-semibold gap-1.5 shadow-xs bg-[#2E3E2B] hover:bg-[#1F2933] text-white"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  </div>
                </div>

                {/* Trust Signals Strip */}
                <div className="flex items-center gap-2 text-[11px] text-[#667085] pt-2 border-t border-[#E6E4DF]">
                  <ShieldCheck className="w-4 h-4 text-[#5E6F52] shrink-0" />
                  <span>Dispatched within 24-48 hours. Guaranteed 100% Quality Assurance.</span>
                </div>

              </div>
            </div>
          </div>

          {/* Full Specifications Section */}
          {product.specifications && product.specifications.length > 0 && (
            <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E6E4DF] shadow-soft mb-12">
              <h2 className="text-xl font-serif text-[#1F2933] mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#5E6F52]" />
                <span>Technical Specifications</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {product.specifications.map((spec, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E4DF] text-xs">
                    <span className="font-medium text-[#667085]">{spec.label}</span>
                    <span className="font-bold text-[#1F2933] text-right">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Customer Reviews Section */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E6E4DF] shadow-soft mb-12 space-y-6">
            <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-4">
              <div>
                <h2 className="text-xl font-serif text-[#1F2933] flex items-center gap-2">
                  <Star className="w-5 h-5 text-[#B08D57] fill-[#B08D57]" />
                  <span>Customer Reviews</span>
                </h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  {product.reviews && product.reviews.length > 0 
                    ? `${product.reviews.length} verified review${product.reviews.length > 1 ? 's' : ''} for ${product.name}`
                    : 'Customer feedback and verified ratings'}
                </p>
              </div>

              {product.rating && (
                <div className="flex items-center gap-1.5 bg-[#F8F7F4] border border-[#E6E4DF] px-3 py-1.5 rounded-full text-xs font-bold text-[#1F2933]">
                  <Star className="w-4 h-4 text-[#B08D57] fill-[#B08D57]" />
                  <span>{product.rating} / 5.0</span>
                </div>
              )}
            </div>

            {product.reviews && product.reviews.length > 0 ? (
              <div className="space-y-4">
                {product.reviews.map((rev, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-[#1F2933]">{rev.author}</span>
                      <span className="text-[10px] text-[#667085]">{rev.date}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={`w-3 h-3 ${i < (rev.rating || 5) ? 'text-[#B08D57] fill-[#B08D57]' : 'text-[#E6E4DF]'}`} 
                        />
                      ))}
                    </div>
                    <p className="text-xs text-[#667085] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center space-y-2 bg-[#F8F7F4] rounded-2xl border border-[#E6E4DF]">
                <Star className="w-8 h-8 text-[#E6E4DF] mx-auto" />
                <p className="font-serif font-bold text-sm text-[#1F2933]">No reviews yet</p>
                <p className="text-xs text-[#667085]">Be the first to leave a review for this product.</p>
              </div>
            )}
          </div>

          {/* Related Products Section */}
          {relatedProducts.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Curated Recommendations</span>
                  <h2 className="text-2xl font-serif text-[#1F2933] mt-0.5">
                    Related Products
                  </h2>
                </div>
                <Link to={`/products?category=${product.categorySlug || 'All'}`} className="text-xs font-semibold text-[#5E6F52] hover:text-[#1F2933]">
                  View Category →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {relatedProducts.map((relProduct) => (
                  <ProductCard key={relProduct.id} product={relProduct} />
                ))}
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Footer */}
      <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />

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
