import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DEFAULT_LANDING_IMAGE, getHeroImages } from '../lib/landingContent';

const HERO_CARDS = {
  keychain: {
    src: '/images/keychain.png',
    alt: 'Custom Engraved Wooden Keychain',
    enterDelay: '460ms',
    floatDuration: '6.6s',
    floatDelay: '-1.2s',
    depth: '6px',
  },
  treeLamp: {
    src: '/images/tree_lamp.png',
    alt: 'Lithophane Tree Lamp',
    enterDelay: '280ms',
    floatDuration: '7.6s',
    floatDelay: '-2.8s',
    depth: '10px',
  },
  coupleFrame: {
    src: '/images/couple_frame.png',
    alt: 'Couple Lithophane Photo Frame',
    enterDelay: '340ms',
    floatDuration: '6.9s',
    floatDelay: '-0.6s',
    depth: '5px',
  },
  porscheModel: {
    src: '/images/porsche_model.png',
    alt: 'Porsche 911 GT3 RS Model',
    enterDelay: '400ms',
    floatDuration: '7.9s',
    floatDelay: '-3.7s',
    depth: '8px',
  },
  esp32Board: {
    src: '/images/esp32_board.png',
    alt: 'ESP32 Microcontroller Board',
    enterDelay: '360ms',
    floatDuration: '7.2s',
    floatDelay: '-4.4s',
    depth: '9px',
  },
  arduinoRobot: {
    src: '/images/arduino_robot.png',
    alt: 'Autonomous Arduino Robot',
    enterDelay: '500ms',
    floatDuration: '6.4s',
    floatDelay: '-2.1s',
    depth: '6px',
  },
};

function HeroProductCard({ card, wrapperClassName = '', className = '', imgClassName = '' }) {
  return (
    <div
      className={`hero-parallax ${wrapperClassName}`}
      style={{ '--depth': card.depth }}
    >
      <div
        className="hero-float"
        style={{
          '--float-duration': card.floatDuration,
          '--float-delay': card.floatDelay,
        }}
      >
        <div
          className={`hero-card-enter group relative overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-[0_20px_38px_-12px_rgba(31,41,51,0.14)] hover:border-[#5E6F52]/40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 ${className}`}
          style={{ animationDelay: card.enterDelay }}
        >
          <img
            src={card.src || DEFAULT_LANDING_IMAGE}
            alt={card.alt || 'STARX LABS showcase'}
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = DEFAULT_LANDING_IMAGE; }}
            className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045] ${imgClassName}`}
          />
          {/* Subtle editorial light sheen on hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          />
        </div>
      </div>
    </div>
  );
}

function HeroCtaButton({ onClick, className = '', iconClassName = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden btn-pill-accent shadow-xs hover:shadow-[0_12px_24px_-6px_rgba(94,111,82,0.45)] active:scale-[0.97] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer inline-flex items-center gap-2 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      <span className="relative z-10">Browse Collection</span>
      <ArrowRight
        className={`relative z-10 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 ${iconClassName}`}
      />
    </button>
  );
}

export default function Hero({ onBrowseCollection }) {
  const sectionRef = useRef(null);
  const headerRef = useRef(null);
  const collageRef = useRef(null);
  const [heroCards, setHeroCards] = useState(HERO_CARDS);

  useEffect(() => {
    let active = true;
    getHeroImages().then((rows) => {
      if (!active || !Array.isArray(rows) || rows.length === 0) return;
      const slotOrder = ['keychain', 'treeLamp', 'coupleFrame', 'porscheModel', 'esp32Board', 'arduinoRobot'];
      const next = { ...HERO_CARDS };
      slotOrder.forEach((slotKey, idx) => {
        const match = rows[idx];
        if (match && match.image_url) {
          next[slotKey] = {
            ...HERO_CARDS[slotKey],
            src: match.image_url,
            alt: match.alt_text || match.title || HERO_CARDS[slotKey].alt,
          };
        }
      });
      setHeroCards(next);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

    let rafId = null;
    let targetPx = 0;
    let targetPy = 0;
    let currentPx = 0;
    let currentPy = 0;

    const applyParallax = () => {
      currentPx += (targetPx - currentPx) * 0.14;
      currentPy += (targetPy - currentPy) * 0.14;

      section.style.setProperty('--px', currentPx.toFixed(4));
      section.style.setProperty('--py', currentPy.toFixed(4));

      if (Math.abs(targetPx - currentPx) > 0.002 || Math.abs(targetPy - currentPy) > 0.002) {
        rafId = window.requestAnimationFrame(applyParallax);
      } else {
        rafId = null;
      }
    };

    const handlePointerMove = (e) => {
      if (!hasFinePointer) return;
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyParallax);
      }
    };

    const handlePointerLeave = () => {
      if (!hasFinePointer) return;
      targetPx = 0;
      targetPy = 0;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyParallax);
      }
    };

    let scrollRaf = null;
    const handleScroll = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = null;
        const rect = section.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height * 0.75, 1)));

        if (headerRef.current) {
          headerRef.current.style.transform = `translate3d(0, ${(progress * -10).toFixed(2)}px, 0)`;
          headerRef.current.style.opacity = `${(1 - progress * 0.25).toFixed(3)}`;
        }
        if (collageRef.current) {
          collageRef.current.style.transform = `translate3d(0, ${(progress * 10).toFixed(2)}px, 0)`;
        }
      });
    };

    if (hasFinePointer) {
      section.addEventListener('pointermove', handlePointerMove, { passive: true });
      section.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (hasFinePointer) {
        section.removeEventListener('pointermove', handlePointerMove);
        section.removeEventListener('pointerleave', handlePointerLeave);
      }
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative pt-22 pb-8 sm:pt-24 sm:pb-10 lg:pt-26 lg:pb-12 overflow-hidden bg-[#F8F7F4]"
    >
      {/* Subtle Architectural Drafting Dot-Grid */}
      <div
        aria-hidden="true"
        className="hero-drafting-grid absolute inset-0 pointer-events-none"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* ================================================================ */}
        {/* Contained Split Editorial Hero Surface                           */}
        {/* ================================================================ */}
        <div className="relative rounded-[28px] sm:rounded-[36px] bg-[#F3F1EC]/85 border border-[#E6E4DF] shadow-soft px-5 py-7 sm:px-9 sm:py-10 lg:px-12 lg:py-12 xl:px-14 xl:py-14 overflow-hidden">
          {/* Background Soft Breathing Aura */}
          <div
            aria-hidden="true"
            className="hero-ambient-aura absolute -top-12 left-1/2 -translate-x-1/2 w-[110%] h-80 bg-gradient-to-tr from-[#5E6F52]/10 via-[#B08D57]/6 to-[#5E6F52]/8 blur-3xl pointer-events-none rounded-full"
          />

          {/* Delicate Architectural Arc */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 500"
            fill="none"
            className="pointer-events-none absolute -left-16 -bottom-24 w-[520px] h-[340px] opacity-60 hidden md:block"
          >
            <circle cx="240" cy="300" r="240" stroke="#E6E4DF" strokeWidth="1" />
            <circle cx="240" cy="300" r="170" stroke="#E6E4DF" strokeWidth="0.75" strokeDasharray="4 6" />
          </svg>

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-6 lg:gap-10 xl:gap-12 items-center">
            {/* ============================================================== */}
            {/* LEFT COLUMN: Brand Badge + Left-Aligned Headline + CTA         */}
            {/* ============================================================== */}
            <div
              ref={headerRef}
              className="md:col-span-5 lg:col-span-5 flex flex-col items-start text-left transition-opacity duration-200"
            >
              {/* STARX LABS Eyebrow */}
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-[#E6E4DF] text-[11px] font-bold tracking-widest uppercase text-[#5E6F52] shadow-xs mb-4 sm:mb-5 animate-hero-text"
                style={{ animationDelay: '40ms' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#5E6F52] animate-pulse" />
                <span>STARX LABS</span>
              </div>

              {/* Left-Aligned Editorial Heading — Staggered Word & Line Reveal */}
              <h1 className="text-[2rem] sm:text-[2.5rem] md:text-[2.25rem] lg:text-[2.95rem] xl:text-[3.4rem] font-serif font-normal text-[#1F2933] leading-[1.1] tracking-tight">
                <span className="italic text-[#5E6F52]">
                  <span className="inline-block overflow-hidden align-bottom pb-1 pr-1">
                    <span className="hero-word-italic" style={{ animationDelay: '100ms' }}>
                      Transforming
                    </span>
                  </span>{' '}
                  <span className="inline-block overflow-hidden align-bottom pb-1 pr-1">
                    <span className="hero-word-italic" style={{ animationDelay: '170ms' }}>
                      Ideas
                    </span>
                  </span>
                </span>{' '}
                <span className="inline-block overflow-hidden align-bottom pb-1">
                  <span className="hero-word" style={{ animationDelay: '240ms' }}>
                    into
                  </span>
                </span>{' '}
                <span className="inline-block overflow-hidden align-bottom pb-1">
                  <span className="hero-word" style={{ animationDelay: '310ms' }}>
                    Reality
                  </span>
                </span>{' '}
                <span className="inline-block overflow-hidden align-bottom pb-1">
                  <span className="hero-word" style={{ animationDelay: '380ms' }}>
                    Through
                  </span>
                </span>{' '}
                <span className="italic text-[#5E6F52]">
                  <span className="inline-block overflow-hidden align-bottom pb-1 pr-1">
                    <span className="hero-word-italic" style={{ animationDelay: '450ms' }}>
                      Innovation
                    </span>
                  </span>
                </span>
              </h1>

              {/* Existing Primary CTA Button — Repositioned beneath left headline */}
              <div
                className="pt-6 sm:pt-7 flex justify-start animate-hero-text"
                style={{ animationDelay: '480ms' }}
              >
                <HeroCtaButton
                  onClick={onBrowseCollection}
                  className="text-xs sm:text-sm py-2.5 sm:py-3 font-semibold px-6 sm:px-7"
                  iconClassName="w-3.5 h-3.5 sm:w-4 sm:h-4"
                />
              </div>
            </div>

            {/* ============================================================== */}
            {/* RIGHT COLUMN (Desktop & Tablet): Layered 6-Image Composition   */}
            {/* ============================================================== */}
            <div
              ref={collageRef}
              className="hidden md:grid md:col-span-7 lg:col-span-7 grid-cols-12 gap-2.5 lg:gap-3.5 xl:gap-4 items-center"
            >
              {/* Left Sub-column: Couple Frame + Keychain */}
              <div className="col-span-4 flex flex-col gap-2.5 lg:gap-3.5 pt-4 lg:pt-6">
                <HeroProductCard
                  card={heroCards.coupleFrame}
                  className="rounded-2xl xl:rounded-3xl h-28 lg:h-36 xl:h-40"
                />
                <HeroProductCard
                  card={heroCards.keychain}
                  className="rounded-2xl xl:rounded-3xl h-32 lg:h-40 xl:h-44"
                />
              </div>

              {/* Center Focal Column: Tall Tree Lamp + Layered Overlapping Porsche Model */}
              <div className="col-span-4 flex flex-col items-stretch">
                <HeroProductCard
                  card={heroCards.treeLamp}
                  wrapperClassName="relative z-10"
                  className="rounded-2xl xl:rounded-3xl h-48 lg:h-60 xl:h-68 shadow-md"
                />
                <HeroProductCard
                  card={heroCards.porscheModel}
                  wrapperClassName="relative z-20 -mt-4 lg:-mt-5 ml-3 lg:ml-4"
                  className="rounded-2xl xl:rounded-3xl h-26 lg:h-32 xl:h-36 ring-4 ring-[#F3F1EC] shadow-md"
                />
              </div>

              {/* Right Sub-column: Tall ESP32 Board + Arduino Robot */}
              <div className="col-span-4 flex flex-col gap-2.5 lg:gap-3.5 pb-4 lg:pb-6">
                <HeroProductCard
                  card={heroCards.esp32Board}
                  className="rounded-2xl xl:rounded-3xl h-38 lg:h-48 xl:h-54"
                />
                <HeroProductCard
                  card={heroCards.arduinoRobot}
                  className="rounded-2xl xl:rounded-3xl h-28 lg:h-36 xl:h-40"
                />
              </div>
            </div>

            {/* ============================================================== */}
            {/* MOBILE LAYOUT (< md): Reorganized 6-Image Layered Mosaic       */}
            {/* ============================================================== */}
            <div className="md:hidden grid grid-cols-3 gap-2.5 w-full">
              {/* Left Column */}
              <div className="flex flex-col gap-2.5 pt-2">
                <HeroProductCard
                  card={heroCards.coupleFrame}
                  className="rounded-xl h-28 sm:h-32"
                />
                <HeroProductCard
                  card={heroCards.keychain}
                  className="rounded-xl h-28 sm:h-32"
                />
              </div>

              {/* Center Focal Column */}
              <div className="flex flex-col">
                <HeroProductCard
                  card={heroCards.treeLamp}
                  wrapperClassName="relative z-10"
                  className="rounded-xl h-36 sm:h-44 shadow-md"
                />
                <HeroProductCard
                  card={heroCards.porscheModel}
                  wrapperClassName="relative z-20 -mt-3 ml-1.5"
                  className="rounded-xl h-24 sm:h-28 ring-2 ring-[#F3F1EC] shadow-md"
                />
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-2.5 pb-2">
                <HeroProductCard
                  card={heroCards.esp32Board}
                  className="rounded-xl h-32 sm:h-36"
                />
                <HeroProductCard
                  card={heroCards.arduinoRobot}
                  className="rounded-xl h-24 sm:h-28"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
