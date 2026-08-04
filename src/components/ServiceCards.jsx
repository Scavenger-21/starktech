import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function ServiceCards({ onSelectPillar, onOpenProjectWizard }) {
  const pillars = [
    {
      id: "pillar-prints",
      title: "Custom 3D Prints",
      description: "Personalized gifts, home decor, lithophanes and more.",
      image: "/images/tree_lamp.png",
      actionText: "Explore"
    },
    {
      id: "pillar-engineering",
      title: "Engineering Projects",
      description: "IoT, automation, embedded systems and final year projects.",
      image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?q=80&w=600&auto=format&fit=crop",
      actionText: "Explore"
    },
    {
      id: "pillar-components",
      title: "Electronics Components",
      description: "Boards, sensors, modules and electronic essentials.",
      image: "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=600&auto=format&fit=crop",
      actionText: "Explore"
    }
  ];

  const handleImgError = (e) => {
    e.target.onerror = null;
    e.target.src = '/images/tree_lamp.png';
  };

  return (
    <section id="custom-prints" className="py-16 sm:py-20 bg-[#F8F7F4] relative border-y border-[#E6E4DF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Title Area: 3 Columns */}
          <div className="lg:col-span-3 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Our Core Services</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933] leading-tight">
              Three Services. <br />
              Infinite Possibilities.
            </h2>
          </div>

          {/* Right 3 Horizontal Larger Cards Grid: 9 Columns */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
            {pillars.map((p) => (
              <div 
                key={p.id}
                onClick={() => {
                  if (p.id === 'pillar-engineering') {
                    onOpenProjectWizard();
                  } else {
                    onSelectPillar(p.id);
                  }
                }}
                className="group bg-white rounded-[28px] p-5 sm:p-5 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex items-center justify-between cursor-pointer hover:-translate-y-1"
              >
                {/* Left Text Area */}
                <div className="flex-1 pr-3.5 flex flex-col justify-between h-44 sm:h-48">
                  <div>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-[#1F2933] mb-2 group-hover:text-[#5E6F52] transition-colors leading-snug">
                      {p.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#667085] leading-relaxed line-clamp-3">
                      {p.description}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors pt-2">
                    <span>{p.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* Right Vertical Image Container */}
                <div className="w-28 sm:w-32 h-44 sm:h-48 rounded-2xl overflow-hidden bg-[#F3F1EC] shrink-0 border border-[#E6E4DF]/60 shadow-xs">
                  <img 
                    src={p.image} 
                    alt={p.title}
                    onError={handleImgError}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                  />
                </div>

              </div>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
}
