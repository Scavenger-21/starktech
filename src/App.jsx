import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from './context/CartContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ServiceCards from './components/ServiceCards';
import OurStory from './components/OurStory';
import EngineeringShowcase from './components/EngineeringShowcase';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';

import ProjectConfiguratorModal from './components/ProjectConfiguratorModal';
import ProductDetailModal from './components/ProductDetailModal';
import SearchModal from './components/SearchModal';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';

export default function App() {
  const navigate = useNavigate();
  const {
    items: cart,
    totalItems: cartCount,
    add: handleAddToCart,
    updateQty: handleUpdateQuantity,
    remove: handleRemoveFromCart,
    clear: handleClearCart,
  } = useCart();
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [wizardConfig, setWizardConfig] = useState({ initialStep: 1, category: '3D Printing Services', title: '' });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const handleOpenProjectWizard = (config) => {
    if (config && config.initialStep) {
      setWizardConfig(config);
    } else {
      setWizardConfig({ initialStep: 1, category: '3D Printing Services', title: '' });
    }
    setIsProjectWizardOpen(true);
  };

  const handleBrowseCollection = () => {
    navigate('/categories');
  };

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
        {/* Section 1: Hero */}
        <Hero 
          onOpenProjectWizard={() => handleOpenProjectWizard()}
          onBrowseCollection={handleBrowseCollection}
        />

        {/* Section 2: Core Services */}
        <ServiceCards 
          onSelectPillar={() => handleBrowseCollection()}
          onOpenProjectWizard={() => handleOpenProjectWizard()}
        />

        {/* Section 3: Premium Editorial Brand Story */}
        <OurStory 
          onOpenProjectWizard={() => handleOpenProjectWizard()}
        />

        {/* Section 4: Engineering Projects Showcase */}
        <EngineeringShowcase 
          onAddToCart={handleAddToCart}
          onOpenProjectWizard={(config) => handleOpenProjectWizard(config)}
        />

        {/* Section 5: Testimonials */}
        <Testimonials />
      </main>

      {/* Section 6: Dark #1C232B Footer */}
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
