import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Search, ShoppingBag, Menu, X, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onOpenAuth, onOpenCart, onOpenSearch, cartCount = 0 }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const handleNavClick = (e, sectionId) => {
    e.preventDefault();
    setMobileMenuOpen(false);

    if (location.pathname === '/') {
      const target = document.querySelector(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      navigate('/');
      setTimeout(() => {
        const target = document.querySelector(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    }
  };

  const handleProductsClick = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate('/categories');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const handleAuthClick = () => {
    setMobileMenuOpen(false);
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  // Get only the user's first name
  const getUserFirstName = () => {
    if (!user) return '';
    const fullName = user.user_metadata?.full_name || user.name || '';
    if (fullName && fullName.trim()) {
      return fullName.trim().split(' ')[0];
    }
    if (user.email) {
      const prefix = user.email.split('@')[0];
      return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
    return 'User';
  };

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 animate-nav-in ${
        scrolled 
          ? 'bg-[#F8F7F4]/90 backdrop-blur-md border-b border-[#E6E4DF] py-2.5 sm:py-3 shadow-xs'
          : 'bg-transparent py-3.5 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2">
          
          {/* Logo */}
          <Link 
            to="/" 
            onClick={(e) => handleNavClick(e, '#hero')}
            className="flex items-center gap-2 sm:gap-3 group shrink-0 min-w-0"
          >
            <div className="w-9 h-9 sm:w-[49px] sm:h-[49px] rounded-full overflow-hidden bg-black flex items-center justify-center shadow-xs border border-[#1F2933]/15 shrink-0 group-hover:scale-105 transition-transform duration-300">
              <img src="/logo-square.png" alt="STARX LABS" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <span className="font-serif tracking-tight text-base sm:text-xl font-normal text-[#1F2933] leading-none whitespace-nowrap">STARX LABS</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2 bg-white/80 border border-[#E6E4DF] backdrop-blur-md px-4 py-1.5 rounded-full shadow-xs">
            <Link
              to="/"
              onClick={(e) => handleNavClick(e, '#hero')}
              className={`text-xs lg:text-sm font-medium px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                location.pathname === '/' ? 'text-[#5E6F52] font-semibold' : 'text-[#1F2933]/80 hover:text-[#5E6F52] hover:bg-[#F8F7F4]'
              }`}
            >
              Home
            </Link>

            {/* Direct Product Categories Navigation Button — NO DROPDOWN */}
            <Link
              to="/categories"
              onClick={handleProductsClick}
              className={`text-xs lg:text-sm font-medium px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                location.pathname.startsWith('/categories') || location.pathname.startsWith('/products')
                  ? 'text-[#5E6F52] font-semibold bg-[#F8F7F4]' 
                  : 'text-[#1F2933]/80 hover:text-[#5E6F52] hover:bg-[#F8F7F4]'
              }`}
            >
              Product Categories
            </Link>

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
          <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
            {/* Search Trigger */}
            <button 
              type="button"
              onClick={onOpenSearch}
              aria-label="Search store & projects"
              className="w-10 h-10 rounded-full bg-white border border-[#E6E4DF] text-[#1F2933] flex items-center justify-center hover:border-[#1F2933] hover:text-[#5E6F52] transition-all shadow-xs cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Cart Button */}
            <button 
              type="button"
              onClick={onOpenCart}
              aria-label="View Shopping Cart"
              className="relative w-10 h-10 rounded-full bg-white border border-[#E6E4DF] text-[#1F2933] flex items-center justify-center hover:border-[#1F2933] hover:text-[#5E6F52] transition-all shadow-xs cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#5E6F52] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Mobile compact account icon button (hides account name on narrow screens) */}
            <button
              type="button"
              onClick={handleAuthClick}
              aria-label={isAuthenticated ? 'My Account' : 'Sign In'}
              title={isAuthenticated ? `Logged in as ${user?.name || user?.email}` : 'Sign In'}
              className={`sm:hidden w-10 h-10 rounded-full border flex items-center justify-center transition-all shadow-xs cursor-pointer ${
                isAuthenticated
                  ? 'bg-[#1F2933] border-[#1F2933] text-white'
                  : 'bg-white border-[#E6E4DF] text-[#1F2933] hover:border-[#1F2933] hover:text-[#5E6F52]'
              }`}
            >
              <User className="w-4 h-4" />
            </button>

            {/* Login / Signup or Logged-in First Name Button (desktop/tablet only) */}
            <div className="hidden sm:inline-flex">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleAuthClick}
                  className="btn-pill-primary text-xs lg:text-sm py-2.5 px-5 shadow-xs hover:shadow-md gap-2 cursor-pointer"
                  title={`Logged in as ${user?.name || user?.email}`}
                >
                  <User className="w-4 h-4 text-[#5E6F52]" />
                  <span>{getUserFirstName()}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAuthClick}
                  className="btn-pill-primary text-xs lg:text-sm py-2.5 px-5 shadow-xs hover:shadow-md gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>Login / Signup</span>
                </button>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button 
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-10 h-10 rounded-full bg-white border border-[#E6E4DF] text-[#1F2933] flex items-center justify-center cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 bg-white border border-[#E6E4DF] rounded-3xl p-5 shadow-xl animate-in slide-in-from-top-2 duration-200">
            <nav className="flex flex-col gap-2">
              <Link
                to="/"
                onClick={(e) => handleNavClick(e, '#hero')}
                className="text-sm font-medium text-[#1F2933] py-2 px-3 rounded-xl hover:bg-[#F8F7F4] hover:text-[#5E6F52]"
              >
                Home
              </Link>

              <Link
                to="/categories"
                onClick={handleProductsClick}
                className="text-sm font-medium text-[#1F2933] py-2 px-3 rounded-xl hover:bg-[#F8F7F4] hover:text-[#5E6F52]"
              >
                Product Categories
              </Link>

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
                    type="button"
                    onClick={handleAuthClick}
                    className="w-full btn-pill-primary justify-center py-3 text-sm gap-2"
                  >
                    <User className="w-4 h-4 text-[#5E6F52]" />
                    <span>{getUserFirstName()}</span>
                  </button>
                ) : (
                  <button 
                    type="button"
                    onClick={handleAuthClick}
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
