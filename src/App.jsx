import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ServiceCards from './components/ServiceCards';
import OurStory from './components/OurStory';
import FeaturedCategories from './components/FeaturedCategories';
import BestSellers from './components/BestSellers';
import EngineeringShowcase from './components/EngineeringShowcase';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';

import ProjectConfiguratorModal from './components/ProjectConfiguratorModal';
import ProductDetailModal from './components/ProductDetailModal';
import SearchModal from './components/SearchModal';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';

export default function App() {
  const [cart, setCart] = useState([]);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [wizardConfig, setWizardConfig] = useState({ initialStep: 1, category: '3D Custom Print', title: '' });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const handleOpenProjectWizard = (config) => {
    if (config && config.initialStep) {
      setWizardConfig(config);
    } else {
      setWizardConfig({ initialStep: 1, category: '3D Custom Print', title: '' });
    }
    setIsProjectWizardOpen(true);
  };

  // Cart operations
  const handleAddToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (id, newQty) => {
    if (newQty <= 0) {
      handleRemoveFromCart(id);
      return;
    }
    setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: newQty } : item));
  };

  const handleRemoveFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const scrollToProducts = () => {
    const el = document.getElementById('components-store');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white">
      
      {/* 1. Transparent Navbar */}
      <Navbar 
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={cartCount}
      />

      {/* Main Content */}
      <main>
        {/* Section 1: Hero with Exact 6 Collage Images */}
        <Hero 
          onOpenProjectWizard={() => handleOpenProjectWizard()}
          onBrowseCollection={scrollToProducts}
        />

        {/* Section 2: Core Services */}
        <ServiceCards 
          onSelectPillar={() => scrollToProducts()}
          onOpenProjectWizard={() => handleOpenProjectWizard()}
        />

        {/* Section 3: Premium Editorial Brand Story */}
        <OurStory 
          onOpenProjectWizard={() => handleOpenProjectWizard()}
        />

        {/* Section 3: Featured Categories & Best Sellers Catalog */}
        <FeaturedCategories 
          selectedCategory={selectedCategory}
          onSelectCategory={(catName) => {
            setSelectedCategory(catName);
            scrollToProducts();
          }}
        />

        <BestSellers 
          onAddToCart={handleAddToCart}
          onQuickView={(product) => setQuickViewProduct(product)}
          selectedCategory={selectedCategory}
        />

        {/* Section 4: Engineering Projects Showcase */}
        <EngineeringShowcase 
          onAddToCart={handleAddToCart}
          onOpenProjectWizard={(config) => handleOpenProjectWizard(config)}
        />

        {/* Section 6: Testimonials */}
        <Testimonials />
      </main>

      {/* Section 7: Dark #1C232B Footer */}
      <Footer 
        onOpenProjectWizard={() => handleOpenProjectWizard()}
      />

      {/* Modals & Slide-out Drawers */}
      <ProjectConfiguratorModal 
        isOpen={isProjectWizardOpen}
        onClose={() => setIsProjectWizardOpen(false)}
        initialStep={wizardConfig.initialStep}
        initialCategory={wizardConfig.category}
        prefilledTitle={wizardConfig.title}
      />

      <ProductDetailModal 
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <SearchModal 
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onQuickView={(product) => setQuickViewProduct(product)}
      />

      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
      />

      <AuthModal 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

    </div>
  );
}
