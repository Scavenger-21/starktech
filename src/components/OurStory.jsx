import React from 'react';
import { 
  ArrowRight, 
  Check, 
  Star, 
  Quote, 
  Cpu, 
  Layers, 
  Compass, 
  Wrench,
  ShieldCheck,
  Zap
} from 'lucide-react';

export default function OurStory({ onOpenProjectWizard }) {
  const storyPillars = [
    {
      id: 'pillar-1',
      title: 'Bridging Concept to Reality',
      description: 'We turn conceptual ideas into physical objects through a seamless pipeline: Idea → Design → Engineering → Prototype → Physical Product.',
      icon: Compass,
      accent: 'text-[#5E6F52]',
      dot: 'bg-[#5E6F52]'
    },
    {
      id: 'pillar-2',
      title: 'Custom Engineering & Prototyping',
      description: 'Not a generic store, but an engineering atelier combining electronics design, rapid prototyping, and custom fabrication under one roof.',
      icon: Wrench,
      accent: 'text-[#B08D57]',
      dot: 'bg-[#B08D57]'
    },
    {
      id: 'pillar-3',
      title: 'Practical IoT & Smart Systems',
      description: 'We build connected systems: smart door locks, automated home sensors, industrial gas leakage alerts, and custom microcontroller controllers.',
      icon: Cpu,
      accent: 'text-[#5E6F52]',
      dot: 'bg-[#5E6F52]'
    },
    {
      id: 'pillar-4',
      title: 'Precision 3D Printing & Fabrication',
      description: 'Transforming CAD blueprints into precision lithophanes, personalized gifts, functional mechanical parts, and custom electronic enclosures.',
      icon: Layers,
      accent: 'text-[#1F2933]',
      dot: 'bg-[#1F2933]'
    }
  ];

  // Studio photoshoot items placed in a compact 3-col x 4-row grid matrix
  const collageItems = [
    {
      id: 'item-1',
      title: 'Engineer assembling ESP32 microcontroller board',
      img: '/images/esp32_board.png',
      gridPos: 'col-span-2 row-span-2',
      tag: 'IoT Micro-Electronics'
    },
    {
      id: 'item-2',
      title: '3D printer actively printing precision enclosure',
      img: '/images/3d_printer.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Custom 3D Printing'
    },
    {
      id: 'item-3',
      title: 'Finished warm glowing Lithophane Lamp',
      img: '/images/tree_lamp.png',
      gridPos: 'col-span-1 row-span-2',
      tag: 'Lithophane Lamp'
    },
    {
      id: 'item-4',
      title: 'Personalized engraved photo frame',
      img: '/images/couple_frame.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Personalized Gift'
    },
    {
      id: 'item-5',
      title: 'Laser engraved custom keychain',
      img: '/images/keychain.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Custom Fabrication'
    },
    {
      id: 'item-6',
      title: 'Porsche scale engineering model',
      img: '/images/porsche_model.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Precision Scale Model'
    },
    {
      id: 'item-7',
      title: 'Modern atelier workbench',
      img: '/images/workshop_desk.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Innovation Studio'
    },
    {
      id: 'item-8',
      title: 'Calibrated engineering tools',
      img: '/images/precision_tools.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Lab Instrumentation'
    }
  ];

  const handleImgError = (e) => {
    e.target.onerror = null;
    e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%23E6E4DF"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="13" fill="%235E6F52">Stark Atelier Photo</text></svg>';
  };

  return (
    <section id="our-story" className="py-16 sm:py-20 bg-[#F3F1EC] border-b border-[#E6E4DF] relative overflow-hidden">
      {/* Soft Ambient Warm Glow */}
      <div className="absolute top-1/3 left-0 w-96 h-96 bg-gradient-to-br from-[#5E6F52]/8 via-transparent to-[#B08D57]/6 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* SECTION HEADER */}
        <div className="max-w-3xl mb-8 space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E6E4DF] text-xs font-semibold text-[#5E6F52] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#5E6F52] animate-pulse" />
            <span>OUR STORY</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-normal text-[#1F2933] leading-[1.14] tracking-tight">
            Bridging Ideas to Reality. <br />
            <span className="italic text-[#5E6F52]">Built by Engineers, Crafted with Care.</span>
          </h2>
        </div>

        {/* MAIN EDITORIAL TWO-COLUMN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* LEFT COLUMN: 45% Compact Curated Photoshoot Collage */}
          <div className="lg:col-span-5 w-full relative pt-1 sm:pt-2">
            
            <div className="bg-white rounded-[28px] p-3.5 sm:p-4 border border-[#E6E4DF] shadow-soft relative group max-w-lg mx-auto lg:max-w-none">
              
              {/* 3-Col x 4-Row Grid Container */}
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
                  Engineered & Fabricated In-House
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
                  Trusted by Makers & Engineers
                </span>
              </div>

            </div>

          </div>

          {/* RIGHT COLUMN: 55% Enriched Editorial Copy & Values */}
          <div className="lg:col-span-7 flex flex-col justify-start space-y-6">
            
            {/* Story Paragraphs */}
            <div className="space-y-4 text-sm sm:text-base text-[#667085] leading-relaxed font-normal">
              <p className="text-[#1F2933] font-medium text-base sm:text-lg leading-snug">
                Many creators, innovators, and everyday problem-solvers have great ideas for smart systems, physical products, or custom hardware—but lack the tools to build them.
              </p>
              
              <p>
                Stark Tech was founded to solve this problem. We are not an ordinary retail store. We operate as an <span className="text-[#1F2933] font-semibold">Innovation Atelier</span>—a hybrid studio that integrates industrial design, electronic engineering, firmware programming, 3D printing, and hands-on assembly.
              </p>
              
              <p>
                From custom IoT solutions like intelligent door locks, environmental sensors, and gas leakage detectors, to personalized lithophane lamps and bespoke mechanical components, we take concepts from initial sketch through functional prototype to the finished, reliable physical product.
              </p>

              <div className="bg-white/80 border-l-2 border-[#5E6F52] p-4 rounded-r-2xl text-xs sm:text-sm text-[#1F2933] font-serif italic leading-relaxed shadow-xs">
                "Our philosophy is simple: rigorous engineering paired with handcrafted attention to detail. Every circuit soldered and every layer printed is built for purpose and engineered to last."
              </div>
            </div>

            {/* Core Story Pillars Grid */}
            <div className="pt-2 border-t border-[#E6E4DF]/80 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {storyPillars.map((pillar) => (
                <div key={pillar.id} className="bg-white/60 border border-[#E6E4DF]/60 p-3.5 rounded-2xl space-y-1">
                  <h4 className="font-serif font-bold text-sm text-[#1F2933] flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${pillar.dot}`} />
                    <span>{pillar.title}</span>
                  </h4>
                  <p className="text-xs text-[#667085] leading-relaxed pl-4">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Atelier Future Vision & Action */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-[#1F2933]">Have a custom project or idea?</span>
                <p className="text-xs text-[#667085]">Work directly with our engineering team on your custom build.</p>
              </div>

              <button 
                type="button"
                onClick={onOpenProjectWizard}
                className="btn-pill-primary py-2.5 px-6 text-xs sm:text-sm group shadow-xs hover:shadow-md shrink-0 cursor-pointer"
              >
                <span>Start a Project</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

          </div>

        </div>

        {/* SIGNATURE QUOTE: Centered Section Ending */}
        <div className="mt-12 pt-8 border-t border-[#E6E4DF]/80 max-w-2xl mx-auto text-center relative">
          
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#5E6F52]/10 border border-[#5E6F52]/20 shadow-xs mb-2.5 text-[#5E6F52]">
            <Quote className="w-3.5 h-3.5 rotate-180" />
          </div>

          <blockquote className="text-lg sm:text-xl font-serif italic font-normal text-[#1F2933] leading-snug tracking-tight mb-2">
            "Ideas exist in the mind. We build them into the world."
          </blockquote>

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
