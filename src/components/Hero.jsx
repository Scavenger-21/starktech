import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function Hero({ onBrowseCollection }) {
  return (
    <section id="hero" className="relative pt-20 pb-8 sm:pt-22 sm:pb-10 lg:pt-24 lg:pb-12 xl:pt-26 xl:pb-14 overflow-hidden bg-[#F8F7F4]">
      {/* Background Soft Glow */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-6xl h-72 bg-gradient-to-tr from-[#5E6F52]/8 via-transparent to-[#B08D57]/6 blur-3xl pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* ================================================================ */}
        {/* Centered Editorial Header: Eyebrow + Headline                     */}
        {/* ================================================================ */}
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto mb-4 sm:mb-5 lg:mb-6">
          
          {/* STARX LABS Eyebrow — Positioned close to navbar with tight margin */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6E4DF] text-[11px] font-bold tracking-widest uppercase text-[#5E6F52] shadow-xs mb-2.5 sm:mb-3 animate-hero-text">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5E6F52] animate-pulse" />
            <span>STARX LABS</span>
          </div>

          {/* Centered Editorial Heading — Prominent with optimized line height */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] xl:text-[3.75rem] font-serif font-normal text-[#1F2933] leading-[1.12] tracking-tight animate-hero-text">
            Where Ideas <br className="hidden sm:inline" />
            <span className="italic text-[#5E6F52]">Take Physical Form.</span>
          </h1>

        </div>

        {/* ================================================================ */}
        {/* DESKTOP & TABLET LAYOUT (md & lg screens):                       */}
        {/* Viewport-optimized 6-Item Staggered Collage + Centered CTA       */}
        {/* ================================================================ */}
        <div className="hidden md:grid grid-cols-6 gap-2.5 lg:gap-3.5 xl:gap-4 items-start max-w-5xl xl:max-w-6xl mx-auto animate-hero-visual">
          
          {/* Card 1: Keychain (Left Section - Outer) */}
          <div className="group relative rounded-2xl xl:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md h-44 lg:h-[210px] xl:h-[240px] md:mt-3 lg:mt-5 transition-all duration-300 hover:-translate-y-1">
            <img 
              src="/images/keychain.png" 
              alt="Custom Engraved Wooden Keychain"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
          </div>

          {/* Card 2: Lithophane Tree Lamp (Left Section - Tall Inner Pillar) */}
          <div className="group relative rounded-2xl xl:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md h-56 lg:h-[280px] xl:h-[320px] transition-all duration-300 hover:-translate-y-1">
            <img 
              src="/images/tree_lamp.png" 
              alt="Lithophane Tree Lamp"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
          </div>

          {/* Cards 3 & 4: Central Showcase Group + CTA Button */}
          <div className="col-span-2 flex flex-col items-center">
            <div className="grid grid-cols-2 gap-2.5 lg:gap-3.5 xl:gap-4 w-full">
              {/* Card 3: Couple Photo Frame */}
              <div className="group relative rounded-2xl xl:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md h-40 lg:h-[195px] xl:h-[225px] transition-all duration-300 hover:-translate-y-1">
                <img 
                  src="/images/couple_frame.png" 
                  alt="Couple Lithophane Photo Frame"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                />
              </div>

              {/* Card 4: Porsche Scale Model */}
              <div className="group relative rounded-2xl xl:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md h-40 lg:h-[195px] xl:h-[225px] transition-all duration-300 hover:-translate-y-1">
                <img 
                  src="/images/porsche_model.png" 
                  alt="Porsche 911 GT3 RS Model"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                />
              </div>
            </div>

            {/* Existing Primary CTA Button - Positioned beneath central image group */}
            <div className="pt-3 lg:pt-3.5 flex justify-center w-full">
              <button 
                type="button"
                onClick={onBrowseCollection}
                className="btn-pill-accent text-xs lg:text-sm py-2 lg:py-2.5 font-semibold px-6 lg:px-7 shadow-xs hover:shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <span>Browse Collection</span>
                <ArrowRight className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
              </button>
            </div>
          </div>

          {/* Card 5: ESP32 Development Board (Right Section - Tall Inner Pillar) */}
          <div className="group relative rounded-2xl xl:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md h-56 lg:h-[280px] xl:h-[320px] transition-all duration-300 hover:-translate-y-1">
            <img 
              src="/images/esp32_board.png" 
              alt="ESP32 Microcontroller Board"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
          </div>

          {/* Card 6: Arduino Robot (Right Section - Outer) */}
          <div className="group relative rounded-2xl xl:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md h-44 lg:h-[210px] xl:h-[240px] md:mt-3 lg:mt-5 transition-all duration-300 hover:-translate-y-1">
            <img 
              src="/images/arduino_robot.png" 
              alt="Autonomous Arduino Robot"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
          </div>

        </div>

        {/* ================================================================ */}
        {/* MOBILE LAYOUT (< md screens):                                    */}
        {/* Compact, Intentional 3-Column Collage + Centered CTA             */}
        {/* ================================================================ */}
        <div className="md:hidden flex flex-col items-center animate-hero-visual">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full max-w-lg mx-auto">
            
            {/* Left Column (Lamp + Keychain) */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <div className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft h-34 sm:h-40">
                <img 
                  src="/images/tree_lamp.png" 
                  alt="Lithophane Tree Lamp"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft h-26 sm:h-32">
                <img 
                  src="/images/keychain.png" 
                  alt="Custom Engraved Wooden Keychain"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Center Column (Couple Frame + Porsche Model) */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <div className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft h-30 sm:h-36">
                <img 
                  src="/images/couple_frame.png" 
                  alt="Couple Lithophane Photo Frame"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft h-30 sm:h-36">
                <img 
                  src="/images/porsche_model.png" 
                  alt="Porsche 911 GT3 RS Model"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Column (ESP32 Board + Arduino Robot) */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <div className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft h-34 sm:h-40">
                <img 
                  src="/images/esp32_board.png" 
                  alt="ESP32 Microcontroller Board"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="group relative rounded-xl sm:rounded-2xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft h-26 sm:h-32">
                <img 
                  src="/images/arduino_robot.png" 
                  alt="Autonomous Arduino Robot"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

          </div>

          {/* Primary CTA Button on Mobile */}
          <div className="pt-4 sm:pt-5 flex justify-center w-full">
            <button 
              type="button"
              onClick={onBrowseCollection}
              className="btn-pill-accent text-xs sm:text-sm py-2.5 sm:py-3 font-semibold px-7 sm:px-8 shadow-xs hover:shadow-md cursor-pointer inline-flex items-center gap-2"
            >
              <span>Browse Collection</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
