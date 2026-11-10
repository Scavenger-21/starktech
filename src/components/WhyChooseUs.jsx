import React from 'react';
import { whyChooseUsFeatures } from '../data/testimonials';
import { Cpu, PencilRuler, GraduationCap, ShieldCheck, Truck, Lock } from 'lucide-react';

export default function WhyChooseUs() {
  const getIcon = (iconName) => {
    switch (iconName) {
      case 'Cpu': return <Cpu className="w-6 h-6 text-[#5E6F52]" />;
      case 'PencilRuler': return <PencilRuler className="w-6 h-6 text-[#B08D57]" />;
      case 'GraduationCap': return <GraduationCap className="w-6 h-6 text-[#1F2933]" />;
      case 'ShieldCheck': return <ShieldCheck className="w-6 h-6 text-[#5E6F52]" />;
      case 'Truck': return <Truck className="w-6 h-6 text-[#B08D57]" />;
      case 'Lock': return <Lock className="w-6 h-6 text-[#1F2933]" />;
      default: return <ShieldCheck className="w-6 h-6 text-[#5E6F52]" />;
    }
  };

  return (
    <section id="why-us" className="py-24 bg-white border-b border-[#E6E4DF] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">The STARX Advantage</span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#1F2933]">
            Why Creators & Engineers Trust Us
          </h2>
          <p className="text-sm sm:text-base text-[#667085]">
            Combining Swedish-inspired minimalist design discipline with rigorous industrial microelectronics engineering.
          </p>
        </div>

        {/* 6 Feature Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {whyChooseUsFeatures.map((feat) => (
            <div 
              key={feat.id}
              className="bg-[#F8F7F4] rounded-3xl p-8 border border-[#E6E4DF] hover:border-[#5E6F52] transition-all duration-300 shadow-soft-hover group"
            >
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#E6E4DF] flex items-center justify-center mb-6 shadow-xs group-hover:scale-110 transition-transform">
                {getIcon(feat.icon)}
              </div>

              <h3 className="font-serif text-xl font-bold text-[#1F2933] mb-3 group-hover:text-[#5E6F52] transition-colors">
                {feat.title}
              </h3>

              <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                {feat.description}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
