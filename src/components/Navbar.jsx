import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, ShoppingBag, Menu, X, ChevronDown, Layers, Cpu, Box, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onOpenAuth, onOpenCart, onOpenSearch, cartCount }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [productsDropdownOpen, setProductsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProductsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const productSubLinks = [
    { name: 'Custom Prints', href: '#custom-prints', icon: Layers, desc: '3D printed gifts & lithophanes' },
    { name: 'Engineering Projects', href: '#engineering-projects', icon: Cpu, desc: 'IoT, robotics & embedded PCBs' },
    { name: 'Components', href: '#components-store', icon: Box, desc: 'Hardware sensors & modules' },
  ];

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setProductsDropdownOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-[#F8F7F4]/85 backdrop-blur-md border-b border-[#E6E4DF] py-3 shadow-xs' 
          : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Logo */}
          <a href="#hero" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#1F2933] text-white flex items-center justify-center font-serif text-lg font-bold group-hover:bg-[#5E6F52] transition-colors duration-300 shadow-xs">
              S
            </div>
            <div className="flex flex-col">
              <span className="font-serif tracking-tight text-xl font-bold text-[#1F2933]">STARK TECH</span>
              <span className="text-[10px] tracking-widest uppercase font-medium text-[#5E6F52] -mt-1">Innovation Atelier</span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2 bg-white/80 border border-[#E6E4DF] backdrop-blur-md px-4 py-1.5 rounded-full shadow-xs relative">
            <a
              href="#hero"
              onClick={(e) => handleNavClick(e, '#hero')}
              className="text-xs lg:text-sm font-medium text-[#1F2933]/80 hover:text-[#5E6F52] px-3.5 py-1.5 rounded-full hover:bg-[#F8F7F4] transition-all duration-200"
            >
              Home
            </a>

            {/* Products Dropdown Trigger */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProductsDropdownOpen(!productsDropdownOpen)}
                onMouseEnter={() => setProductsDropdownOpen(true)}
                className={`flex items-center gap-1.5 text-xs lg:text-sm font-medium px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                  productsDropdownOpen 
                    ? 'bg-[#F8F7F4] text-[#5E6F52]' 
                    : 'text-[#1F2933]/80 hover:text-[#5E6F52] hover:bg-[#F8F7F4]'
                }`}
              >
                <span>Products</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${productsDropdownOpen ? 'rotate-180 text-[#5E6F52]' : ''}`} />
              </button>

              {/* Products Dropdown Menu */}
              {productsDropdownOpen && (
                <div 
                  onMouseLeave={() => setProductsDropdownOpen(false)}
                  className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl border border-[#E6E4DF] shadow-xl p-2 animate-in fade-in-50 slide-in-from-top-2 duration-200 z-50"
                >
                  <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#5E6F52]">
                    Catalog & Services
                  </div>
                  {productSubLinks.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <a
                        key={item.name}
                        href={item.href}
                        onClick={(e) => handleNavClick(e, item.href)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F8F7F4] transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#5E6F52] group-hover:bg-[#5E6F52] group-hover:text-white transition-colors">
                          <ItemIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-[#667085]">
                            {item.desc}
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <a
              href="#our-story"
              onClick={(e) => handleNavClick(e, '#our-story')}
              className="text-xs lg:text-sm font-medium text-[#1F2933]/80 hover:text-[#5E6F52] px-3.5 py-1.5 rounded-full hover:bg-[#F8F7F4] transition-all duration-200"
            >
              Our Story
            </a>

            <a
              href="#contact"
              onClick={(e) => handleNavClick(e, '#contact')}
              className="text-xs lg:text-sm font-medium text-[#1F2933]/80 hover:text-[#5E6F52] px-3.5 py-1.5 rounded-full hover:bg-[#F8F7F4] transition-all duration-200"
            >
              Contact
            </a>
          </nav>

          {/* Actions & CTA */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Search Trigger */}
            <button 
              onClick={onOpenSearch}
              aria-label="Search store & projects"
              className="w-10 h-10 rounded-full bg-white border border-[#E6E4DF] text-[#1F2933] flex items-center justify-center hover:border-[#1F2933] hover:text-[#5E6F52] transition-all shadow-xs"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Cart Button */}
            <button 
              onClick={onOpenCart}
              aria-label="View Shopping Cart"
              className="relative w-10 h-10 rounded-full bg-white border border-[#E6E4DF] text-[#1F2933] flex items-center justify-center hover:border-[#1F2933] hover:text-[#5E6F52] transition-all shadow-xs"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#5E6F52] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Login / Signup or Dashboard Button */}
            {isAuthenticated ? (
              <button 
                onClick={() => navigate('/dashboard')}
                className="hidden sm:inline-flex btn-pill-primary text-xs lg:text-sm py-2.5 px-5 shadow-xs hover:shadow-md gap-2"
              >
                <User className="w-4 h-4 text-[#5E6F52]" />
                <span>Dashboard ({user?.name?.split(' ')[0] || 'Account'})</span>
              </button>
            ) : (
              <button 
                onClick={onOpenAuth}
                className="hidden sm:inline-flex btn-pill-primary text-xs lg:text-sm py-2.5 px-5 shadow-xs hover:shadow-md gap-2"
              >
                <User className="w-4 h-4" />
                <span>Login / Signup</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-10 h-10 rounded-full bg-white border border-[#E6E4DF] text-[#1F2933] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 bg-white border border-[#E6E4DF] rounded-3xl p-5 shadow-xl animate-in slide-in-from-top-2 duration-200">
            <nav className="flex flex-col gap-2">
              <a
                href="#hero"
                onClick={(e) => handleNavClick(e, '#hero')}
                className="text-sm font-medium text-[#1F2933] py-2 px-3 rounded-xl hover:bg-[#F8F7F4] hover:text-[#5E6F52]"
              >
                Home
              </a>

              <div className="py-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5E6F52] px-3 py-1">
                  Products
                </div>
                {productSubLinks.map((sub) => (
                  <a
                    key={sub.name}
                    href={sub.href}
                    onClick={(e) => handleNavClick(e, sub.href)}
                    className="flex items-center gap-2 text-xs font-medium text-[#1F2933]/80 py-1.5 px-5 rounded-lg hover:bg-[#F8F7F4] hover:text-[#5E6F52]"
                  >
                    <span>• {sub.name}</span>
                  </a>
                ))}
              </div>

              <a
                href="#our-story"
                onClick={(e) => handleNavClick(e, '#our-story')}
                className="text-sm font-medium text-[#1F2933] py-2 px-3 rounded-xl hover:bg-[#F8F7F4] hover:text-[#5E6F52]"
              >
                Our Story
              </a>

              <a
                href="#contact"
                onClick={(e) => handleNavClick(e, '#contact')}
                className="text-sm font-medium text-[#1F2933] py-2 px-3 rounded-xl hover:bg-[#F8F7F4] hover:text-[#5E6F52]"
              >
                Contact
              </a>

              <div className="pt-3 border-t border-[#E6E4DF] mt-2">
                {isAuthenticated ? (
                  <button 
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/dashboard');
                    }}
                    className="w-full btn-pill-primary justify-center py-3 text-sm gap-2"
                  >
                    <User className="w-4 h-4 text-[#5E6F52]" />
                    <span>My Dashboard ({user?.name})</span>
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth();
                    }}
                    className="w-full btn-pill-primary justify-center py-3 text-sm gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span>Login / Signup</span>
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
