import React from 'react';
import { 
  ArrowRight, 
  Check, 
  Star,
  Quote,
  ShieldCheck,
  Zap,
  Layers
} from 'lucide-react';

export default function OurStory({ onOpenProjectWizard }) {
  const coreValues = [
    {
      id: 'val-1',
      title: 'Design First',
      description: 'Every project begins with thoughtful design before manufacturing.',
      dotColor: 'bg-[#5E6F52]'
    },
    {
      id: 'val-2',
      title: 'Precision Manufacturing',
      description: 'Built with premium materials, modern machines and engineering accuracy.',
      dotColor: 'bg-[#B08D57]'
    },
    {
      id: 'val-3',
      title: 'Built Around You',
      description: 'Personalized products and engineering solutions tailored to every customer.',
      dotColor: 'bg-[#5E6F52]'
    },
    {
      id: 'val-4',
      title: 'Engineering Excellence',
      description: 'Trusted by creators, students, innovators and businesses.',
      dotColor: 'bg-[#1F2933]'
    }
  ];

  // 8 studio photoshoot items placed in a compact 3-col x 4-row grid matrix
  const collageItems = [
    {
      id: 'item-1',
      title: 'Engineer assembling ESP32 board',
      img: '/images/esp32_board.png',
      gridPos: 'col-span-2 row-span-2',
      tag: 'Micro-Electronics'
    },
    {
      id: 'item-2',
      title: '3D printer actively printing',
      img: '/images/3d_printer.png',
      gridPos: 'col-span-1 row-span-1',
      tag: '3D Printing'
    },
    {
      id: 'item-3',
      title: 'Finished glowing Lithophane Lamp',
      img: '/images/tree_lamp.png',
      gridPos: 'col-span-1 row-span-2',
      tag: 'Lithophane Lamp'
    },
    {
      id: 'item-4',
      title: 'Personalized engraved photo frame',
      img: '/images/couple_frame.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Engraved Frame'
    },
    {
      id: 'item-5',
      title: 'Wooden engraved custom keychain',
      img: '/images/keychain.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Custom Keychain'
    },
    {
      id: 'item-6',
      title: 'Porsche scale model',
      img: '/images/porsche_model.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Porsche Model'
    },
    {
      id: 'item-7',
      title: 'Modern workshop desk',
      img: '/images/workshop_desk.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Atelier Studio'
    },
    {
      id: 'item-8',
      title: 'Precision tools',
      img: '/images/precision_tools.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Precision Tools'
    }
  ];

  // Image error fallback helper
  const handleImgError = (e) => {
    e.target.onerror = null;
    e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%23E6E4DF"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="13" fill="%235E6F52">Stark Atelier Photo</text></svg>';
  };

  return (
    <section id="our-story" className="py-12 sm:py-16 bg-[#F3F1EC] border-b border-[#E6E4DF] relative overflow-hidden">
      {/* Soft Ambient Warm Glow */}
      <div className="absolute top-1/3 left-0 w-96 h-96 bg-gradient-to-br from-[#5E6F52]/8 via-transparent to-[#B08D57]/6 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* SECTION HEADER: Left-Aligned Above Section with Tight Margin */}
        <div className="max-w-3xl mb-6 sm:mb-8 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[11px] font-semibold text-[#5E6F52] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#5E6F52] animate-pulse" />
            <span>OUR STORY</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-normal text-[#1F2933] leading-[1.12] tracking-tight">
            Crafted for Creators. <br />
            <span className="italic text-[#5E6F52]">Built by Engineers.</span>
          </h2>
        </div>

        {/* MAIN EDITORIAL TWO-COLUMN LAYOUT: Left 45% (lg:col-span-5), Right 55% (lg:col-span-7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* LEFT COLUMN: 45% (lg:col-span-5) Compact Curated Photoshoot Collage */}
          <div className="lg:col-span-5 w-full relative pt-1 sm:pt-2">
            
            {/* Compact Rounded Container */}
            <div className="bg-white rounded-[24px] p-3.5 sm:p-4 border border-[#E6E4DF] shadow-soft relative group max-w-lg mx-auto lg:max-w-none">
              
              {/* Perfectly Proportioned 3-Col x 4-Row Grid Container */}
              <div className="grid grid-cols-3 grid-rows-4 gap-2 h-[410px] sm:h-[450px] w-full">
                {collageItems.map((item) => (
                  <div 
                    key={item.id}
                    className={`relative rounded-xl sm:rounded-2xl overflow-hidden bg-[#F8F7F4] border border-[#E6E4DF]/70 shadow-xs ${item.gridPos} transition-all duration-300 hover:scale-[1.03] hover:z-10 group/img`}
                  >
                    <img 
                      src={item.img} 
                      alt={item.title}
                      onError={handleImgError}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-300 flex items-end p-2">
                      <span className="text-[9px] font-semibold text-white/95 bg-black/40 backdrop-blur-xs px-2 py-0.5 rounded-full">
                        {item.tag}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Floating Badge 1: Top Left */}
              <div className="absolute -top-3.5 -left-2 sm:-left-4 bg-white border border-[#E6E4DF] py-1.5 px-3 rounded-full shadow-md flex items-center gap-2 transition-transform duration-300 hover:scale-105 z-20">
                <div className="w-4 h-4 rounded-full bg-[#5E6F52] flex items-center justify-center text-white shrink-0">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                </div>
                <span className="text-[11px] font-semibold text-[#1F2933] tracking-tight">
                  Designed & Built In-House
                </span>
              </div>

              {/* Floating Badge 2: Bottom Right */}
              <div className="absolute -bottom-3.5 -right-2 sm:-right-4 bg-white border border-[#E6E4DF] py-1.5 px-3.5 rounded-full shadow-md flex items-center gap-2 transition-transform duration-300 hover:scale-105 z-20">
                <div className="flex text-[#B08D57]">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-[#B08D57] stroke-none" />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-[#1F2933] tracking-tight">
                  Trusted by Creators & Engineers
                </span>
              </div>

            </div>

          </div>

          {/* RIGHT COLUMN: 55% (lg:col-span-7) Enriched Editorial Copy, Core Values & Specs Bar */}
          <div className="lg:col-span-7 flex flex-col justify-start space-y-5">
            
            {/* Editorial Copy Paragraphs & Callout */}
            <div className="space-y-3.5 text-sm sm:text-base text-[#667085] leading-relaxed font-normal">
              <p className="text-[#1F2933] font-medium text-base sm:text-lg leading-snug">
                At Stark Tech, every great product begins with an idea.
              </p>
              
              <p>
                Whether it's a personalized 3D printed gift, premium home décor, an engineering prototype, or an embedded IoT solution, we combine thoughtful design, precision manufacturing, and engineering expertise to transform concepts into reality.
              </p>
              
              <p>
                Every project is carefully designed, tested, refined and handcrafted before it reaches our customers—because quality is never an afterthought.
              </p>

              <div className="bg-white/70 backdrop-blur-xs border-l-2 border-[#5E6F52] p-3 rounded-r-xl text-xs sm:text-sm text-[#1F2933] font-serif italic leading-relaxed">
                "From high-resolution SLA lithophanes to custom PCB micro-soldering, our atelier bridges the gap between imagination and physical engineering."
              </div>
            </div>

            {/* Editorial Core Values Text Content */}
            <div className="pt-2 border-t border-[#E6E4DF]/80 grid grid-cols-1 sm:grid-cols-2 gap-y-3.5 gap-x-6">
              {coreValues.map((val) => (
                <div key={val.id} className="space-y-1">
                  <h4 className="font-serif font-bold text-sm text-[#1F2933] flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${val.dotColor}`} />
                    <span>{val.title}</span>
                  </h4>
                  <p className="text-xs text-[#667085] leading-relaxed pl-4">
                    {val.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Primary CTA & Subtext */}
            <div className="pt-1 flex flex-col items-start space-y-1">
              <button 
                onClick={onOpenProjectWizard}
                className="btn-pill-primary py-2.5 px-7 text-sm group shadow-xs hover:shadow-md"
              >
                <span>Explore Our Workshop</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <p className="text-xs text-[#667085] pl-1 font-medium italic">
                See how imagination becomes reality.
              </p>
            </div>

          </div>

        </div>

        {/* SIGNATURE QUOTE: Centered Section Ending */}
        <div className="mt-10 sm:mt-12 pt-6 border-t border-[#E6E4DF]/80 max-w-2xl mx-auto text-center relative">
          
          {/* Quote Icon */}
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#5E6F52]/10 border border-[#5E6F52]/20 shadow-xs mb-2.5 text-[#5E6F52]">
            <Quote className="w-3.5 h-3.5 rotate-180" />
          </div>

          {/* Quotation Text */}
          <blockquote className="text-lg sm:text-xl font-serif italic font-normal text-[#1F2933] leading-snug tracking-tight mb-2">
            "Every masterpiece starts as an idea. We simply give it a form."
          </blockquote>

          {/* Author Subtitle */}
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-6 bg-[#5E6F52]/40" />
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5E6F52]">
              Stark Tech Innovation Atelier
            </p>
            <span className="h-px w-8 bg-[#5E6F52]/40" />
          </div>

        </div>

      </div>
    </section>
  );
}
