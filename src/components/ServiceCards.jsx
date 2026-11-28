import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Grid } from 'lucide-react';
import {
  CANONICAL_CATEGORIES,
  getCategories,
  getProducts,
  countProductsByCategory,
} from '../lib/catalog';

export default function ServiceCards() {
  const navigate = useNavigate();
  const [categoriesList, setCategoriesList] = useState(CANONICAL_CATEGORIES);
  const [categoryCounts, setCategoryCounts] = useState({});

  useEffect(() => {
    let active = true;
    async function loadCatalogSummary() {
      try {
        const [cats, prods] = await Promise.all([getCategories(), getProducts()]);
        if (!active) return;
        if (cats && cats.length > 0) setCategoriesList(cats);
        setCategoryCounts(countProductsByCategory(prods || []));
      } catch (err) {
        console.warn('[ServiceCards] Failed to load dynamic category counts:', err?.message || err);
      }
    }
    loadCatalogSummary();
    return () => { active = false; };
  }, []);

  const handleCategoryClick = (slug) => {
    navigate(`/products?category=${slug}`);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return (
    <section id="custom-prints" className="py-16 sm:py-20 bg-[#F8F7F4] relative border-y border-[#E6E4DF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#5E6F52] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Core Services</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933] leading-tight">
              Core Services
            </h2>
          </div>
          <button
            onClick={() => navigate('/categories')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6F52] hover:text-[#1F2933] transition-colors cursor-pointer"
          >
            <Grid className="w-4 h-4" />
            <span>View All Categories →</span>
          </button>
        </div>

        {/* 7 Category Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {categoriesList.map((cat) => (
            <div 
              key={cat.id || cat.slug}
              onClick={() => handleCategoryClick(cat.slug)}
              className="group bg-white rounded-[24px] p-5 border border-[#E6E4DF] shadow-soft hover:shadow-soft-hover transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1"
            >
              <div>
                {/* Category Banner Image - Clean & Prominent */}
                <div className="relative rounded-2xl overflow-hidden h-44 bg-[#F3F1EC] border border-[#E6E4DF]/60 mb-4">
                  <img 
                    src={cat.image} 
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                </div>

                {/* Category Name */}
                <h3 className="font-serif text-lg font-bold text-[#1F2933] leading-snug mb-1.5 group-hover:text-[#5E6F52] transition-colors">
                  {cat.name}
                </h3>
                
                <p className="text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2">
                  {cat.description}
                </p>
              </div>

              {/* Action Footer */}
              <div className="pt-3 border-t border-[#E6E4DF] flex items-center justify-between text-xs font-semibold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors">
                <span className="text-xs font-semibold text-[#5E6F52]">
                  Explore Category ({categoryCounts[cat.slug] ?? 0})
                </span>
                <div className="w-7 h-7 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center group-hover:bg-[#5E6F52] group-hover:text-white group-hover:border-[#5E6F52] transition-all">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
