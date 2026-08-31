import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowUpRight, 
  Star, 
  MapPin, 
  Heart, 
  Sparkles,
  Check
} from 'lucide-react';
import { businessCategories } from '../data/categories';

export default function OurStory() {
  const navigate = useNavigate();
  const [activeTabSlug, setActiveTabSlug] = useState('engineering-projects');

  const activeCategory = businessCategories.find(c => c.slug === activeTabSlug) || businessCategories[0];

  const handleImgError = (e) => {
    e.target.onerror = null;
    e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23E6E4DF"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="%235E6F52">Stark Tech Studio</text></svg>';
  };

  const handleCategoryClick = (slug) => {
    navigate(`/products?category=${slug}`);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return (
    <section id="our-story" className="py-12 sm:py-20 bg-[#D9DEC9] border-b border-[#C8CDB8] relative overflow-hidden">
      
      {/* Top Section Label */}
      <div className="text-center mb-6">
        <span className="text-xs font-mono text-[#525E4A] tracking-wide">
          / stark tech website
        </span>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* MAIN EDITORIAL BROCHURE CONTAINER */}
        <div className="bg-[#F5F3EC] border border-[#E1DDD3] rounded-[32px] sm:rounded-[40px] p-6 sm:p-10 lg:p-12 shadow-2xl relative space-y-10 text-[#1F2933]">
          
          {/* =========================================================================
              1. TOP BRAND HEADER (REMOVED DUPLICATE NAV BLOCK & INNOVATION ATELIER TEXT)
              ========================================================================= */}
          <div className="space-y-4">
            
            {/* Main Header Title Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              
              {/* Left: Large Bold Brand Title */}
              <div className="lg:col-span-8 space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8E5DC] border border-[#D8D4C8] text-[10px] font-bold uppercase tracking-wider text-[#5E6F52] mb-2 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5E6F52]" />
                  <span>OUR STORY</span>
                </div>
                <h1 className="font-sans font-medium text-4xl sm:text-6xl lg:text-7xl tracking-tighter text-[#1C2B1E] uppercase leading-none">
                  STARK TECH
                </h1>
              </div>

              {/* Right: Intro Paragraph & Link */}
              <div className="lg:col-span-4 space-y-3 lg:pl-4">
                <p className="text-xs sm:text-sm text-[#525E4A] leading-relaxed font-medium">
                  The most trusted engineering and custom hardware studio for IoT, Home Automation, 3D Printing & Robotics.
                </p>
                <button 
                  onClick={() => navigate('/categories')}
                  className="text-xs font-bold text-[#1C2B1E] hover:text-[#5E6F52] inline-flex items-center gap-1 uppercase tracking-wider group cursor-pointer"
                >
                  <span>Explore Categories</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </div>

            </div>

          </div>

          {/* =========================================================================
              2. WIDE HERO BANNER IMAGE BLOCK
              ========================================================================= */}
          <div className="relative rounded-[24px] sm:rounded-[32px] overflow-hidden h-[240px] sm:h-[320px] lg:h-[380px] bg-[#E8E5DC] border border-[#D8D4C8] shadow-sm">
            <img 
              src="/images/workshop_desk.png" 
              alt="Stark Tech Workbench Studio" 
              onError={handleImgError}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4 bg-[#F5F3EC]/90 backdrop-blur-md px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest text-[#2E3E2B] border border-[#D8D4C8]">
              / WORKSHOP &amp; LAB
            </div>
          </div>

          {/* =========================================================================
              3. MIDDLE EDITORIAL GRID SECTION (3 COLUMNS: LEFT IMG, CENTER COPY, RIGHT TALL IMG)
              ========================================================================= */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Left Column (Span 4): Medium Rounded Image Block */}
            <div className="lg:col-span-4 rounded-[24px] overflow-hidden bg-[#E8E5DC] border border-[#D8D4C8] min-h-[260px] sm:min-h-[300px]">
              <img 
                src="/images/esp32_board.png" 
                alt="IoT Electronics Build" 
                onError={handleImgError}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Middle Column (Span 5): Main Copy + "Why Choose Us?" */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              
              {/* About Us Header & Text */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#525E4A]">
                  <span className="text-[#2E3E2B]">★</span>
                  <span>ABOUT US</span>
                </div>

                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-[#1C2B1E] leading-tight">
                  The Highest Level of Precision, Craft and Service
                </h2>

                <p className="text-xs sm:text-sm text-[#525E4A] leading-relaxed text-justify">
                  Stark Tech was built around a simple belief: the most valuable ideas are those that can be physically built and tested. From custom electronic circuits and IoT automation controllers to high-resolution 3D prints, we combine technical rigor with meticulous craftsmanship.
                </p>

                <button 
                  onClick={() => navigate('/categories')}
                  className="text-xs font-bold text-[#1C2B1E] hover:text-[#5E6F52] inline-flex items-center gap-1 uppercase tracking-wider group cursor-pointer pt-1"
                >
                  <span>More About Us</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </div>

              {/* Why Choose Us? Section */}
              <div className="pt-6 border-t border-[#E1DDD3] space-y-4">
                <h3 className="font-sans font-bold text-lg text-[#1C2B1E]">
                  Why Choose Us?
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Feature 1 */}
                  <div className="space-y-1 pr-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-[#1C2B1E]">Professional team</h4>
                      <Star className="w-3.5 h-3.5 text-[#525E4A]" />
                    </div>
                    <p className="text-[11px] text-[#636D5B] leading-relaxed">
                      Years of experience in hardware, firmware, and custom fabrication.
                    </p>
                  </div>

                  {/* Feature 2 */}
                  <div className="space-y-1 pl-2 sm:border-l border-[#E1DDD3]">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-[#1C2B1E]">Flexibility</h4>
                      <MapPin className="w-3.5 h-3.5 text-[#525E4A]" />
                    </div>
                    <p className="text-[11px] text-[#636D5B] leading-relaxed">
                      From custom electronics to 3D printing — tailored to your exact specs.
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column (Span 3): Tall Portrait Image Block */}
            <div className="lg:col-span-3 rounded-[24px] overflow-hidden bg-[#E8E5DC] border border-[#D8D4C8] min-h-[340px]">
              <img 
                src="/images/tree_lamp.png" 
                alt="Lithophane Lamp Architecture" 
                onError={handleImgError}
                className="w-full h-full object-cover"
              />
            </div>

          </div>

          {/* =========================================================================
              4. "WHAT WE OFFER" SERVICES SECTION (6 EXACT CATEGORIES)
              ========================================================================= */}
          <div id="capabilities" className="pt-10 border-t border-[#E1DDD3] space-y-8">
            
            {/* Header */}
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#525E4A]">
                <Heart className="w-3 h-3 text-[#2E3E2B] fill-[#2E3E2B]" />
                <span>SERVICES</span>
              </div>

              <h2 className="font-sans font-bold text-3xl sm:text-4xl text-[#1C2B1E]">
                What We Offer
              </h2>

              <p className="text-xs sm:text-sm text-[#525E4A]">
                Explore our six core engineering and custom hardware creation categories.
              </p>
            </div>

            {/* 3-Column Interactive Layout: 6 Category Pills | Active Image | Detail Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              
              {/* Left Column (5 Cols): Vertical Pill Tabs for 6 Categories */}
              <div className="lg:col-span-5 flex flex-col justify-center gap-2">
                {businessCategories.map((cat) => {
                  const isActive = activeTabSlug === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveTabSlug(cat.slug)}
                      className={`w-full text-left px-4 py-3 rounded-2xl font-semibold text-xs sm:text-sm transition-all duration-200 cursor-pointer flex items-center justify-between ${
                        isActive
                          ? 'bg-[#2E3E2B] text-white shadow-md'
                          : 'bg-[#E8E5DC] text-[#1C2B1E] hover:bg-[#DFDBCF]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] opacity-80">{cat.itemCount} Items</span>
                    </button>
                  );
                })}
              </div>

              {/* Middle Column (4 Cols): Active Category Image */}
              <div className="lg:col-span-4 rounded-[24px] overflow-hidden bg-[#E8E5DC] border border-[#D8D4C8] min-h-[260px] sm:min-h-[300px]">
                <img 
                  src={activeCategory.image} 
                  alt={activeCategory.name}
                  onError={handleImgError}
                  className="w-full h-full object-cover transition-all duration-500"
                />
              </div>

              {/* Right Column (3 Cols): Category Detail Card */}
              <div className="lg:col-span-3 flex flex-col justify-between space-y-4 p-2">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#525E4A]">
                    <span className="text-[#2E3E2B]">★</span>
                    <span>{activeCategory.tagline}</span>
                  </div>

                  <h3 className="font-sans font-bold text-xl text-[#1C2B1E] leading-snug">
                    {activeCategory.name}
                  </h3>

                  <p className="text-xs text-[#525E4A] leading-relaxed">
                    {activeCategory.description}
                  </p>

                  <div className="p-3 rounded-2xl bg-[#E8E5DC] border border-[#D8D4C8] flex items-center gap-2 text-xs text-[#1C2B1E] font-medium">
                    <Sparkles className="w-4 h-4 text-[#2E3E2B] shrink-0" />
                    <span>{activeCategory.itemCount} items available in catalog</span>
                  </div>
                </div>

                {/* Bottom Action Link */}
                <div className="pt-2">
                  <button 
                    onClick={() => handleCategoryClick(activeCategory.slug)}
                    className="text-xs font-bold text-[#1C2B1E] hover:text-[#5E6F52] inline-flex items-center gap-1 uppercase tracking-wider group cursor-pointer"
                  >
                    <span>View Category</span>
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </button>
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* Bottom Annotation Label */}
        <div className="text-center mt-6">
          <span className="text-xs font-mono text-[#525E4A] tracking-wide">
            / starktech.atelier
          </span>
        </div>

      </div>

    </section>
  );
}
