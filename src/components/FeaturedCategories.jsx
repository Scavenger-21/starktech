import React from 'react';
import { categories } from '../data/products';
import { Sparkles, Gift, Cpu, CircuitBoard, Wifi, Zap } from 'lucide-react';

export default function FeaturedCategories({ selectedCategory, onSelectCategory }) {
  const getCategoryIcon = (iconName) => {
    switch (iconName) {
      case 'Sparkles': return <Sparkles className="w-4 h-4 text-[#B08D57]" />;
      case 'Gift': return <Gift className="w-4 h-4 text-[#B08D57]" />;
      case 'Cpu': return <Cpu className="w-4 h-4 text-[#5E6F52]" />;
      case 'CircuitBoard': return <CircuitBoard className="w-4 h-4 text-[#5E6F52]" />;
      case 'Wifi': return <Wifi className="w-4 h-4 text-[#5E6F52]" />;
      case 'Zap': return <Zap className="w-4 h-4 text-[#1F2933]" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  const getCategoryImage = (catName) => {
    switch (catName) {
      case 'Home Decor': return 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=700&auto=format&fit=crop';
      case 'Custom Gifts': return 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=700&auto=format&fit=crop';
      case 'IoT Projects': return 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=700&auto=format&fit=crop';
      case 'Arduino': return 'https://images.unsplash.com/photo-1563770660941-20978e870e26?q=80&w=700&auto=format&fit=crop';
      case 'ESP32': return 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=700&auto=format&fit=crop';
      case 'Electronics': return 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=700&auto=format&fit=crop';
      default: return 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=700&auto=format&fit=crop';
    }
  };

  return (
    <section className="py-16 bg-[#F8F7F4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Curated Workshop Collections</span>
            <h2 className="text-2xl sm:text-3xl font-serif text-[#1F2933] mt-1">
              Explore by Specialty
            </h2>
          </div>
          <span className="text-xs text-[#667085] mt-1 sm:mt-0">Select a category to filter inventory</span>
        </div>

        {/* Tall Visual Lifestyle Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(isSelected ? 'All' : cat.name)}
                className={`group relative rounded-3xl h-60 overflow-hidden text-left transition-all duration-300 border flex flex-col justify-between p-4 ${
                  isSelected 
                    ? 'border-[#1F2933] ring-2 ring-[#1F2933]/20 shadow-md -translate-y-1' 
                    : 'border-[#E6E4DF] hover:border-[#5E6F52] shadow-soft-hover'
                }`}
              >
                {/* Lifestyle Background Photography */}
                <img 
                  src={getCategoryImage(cat.name)} 
                  alt={cat.name} 
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                />

                {/* Dark Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1F2933]/90 via-[#1F2933]/40 to-transparent" />

                {/* Top Badge */}
                <div className="relative z-10 flex items-center justify-between">
                  <div className="w-8 h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center shadow-xs">
                    {getCategoryIcon(cat.icon)}
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-md text-white/90 border border-white/20">
                    {cat.count}
                  </span>
                </div>

                {/* Bottom Content */}
                <div className="relative z-10 text-white">
                  <h3 className="font-serif font-bold text-base leading-snug">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-white/70 line-clamp-1 font-light">
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
}
