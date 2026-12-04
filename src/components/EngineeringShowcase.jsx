import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, ArrowRight, CheckCircle2, X, ShoppingBag, Sliders, Check } from 'lucide-react';
import { getFeaturedProducts } from '../lib/catalog';
import { useAuth } from '../context/AuthContext';

export default function EngineeringShowcase({ onAddToCart, onOpenProjectWizard }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  const [addedItems, setAddedItems] = useState({});

  useEffect(() => {
    async function loadFeatured() {
      setIsLoading(true);
      const data = await getFeaturedProducts();
      setFeaturedProducts(data || []);
      setIsLoading(false);
    }
    loadFeatured();
  }, []);

  const handleAdd = (proj) => {
    if (!user) {
      navigate('/login', {
        state: { authMessage: 'Please sign in to add products to your shopping bag.' },
      });
      return;
    }
    if (typeof proj.stock === 'number' && proj.stock <= 0) return;
    const cartProduct = {
      id: proj.id,
      name: proj.title || proj.name,
      category: proj.category,
      priceDisplay: proj.priceDisplay || `₹${Number(proj.price).toLocaleString('en-IN')}`,
      price: typeof proj.price === 'number' ? proj.price : (parseInt(proj.priceDisplay?.replace(/[^0-9]/g, '')) || 2999),
      image: proj.image,
      stock: proj.stock,
      tag: proj.level || proj.tag
    };
    if (onAddToCart) onAddToCart(cartProduct);
    setAddedItems((prev) => ({ ...prev, [proj.id]: true }));
    setTimeout(() => {
      setAddedItems((prev) => ({ ...prev, [proj.id]: false }));
    }, 1200);
  };

  const handleCustomiseClick = (proj) => {
    if (onOpenProjectWizard) {
      onOpenProjectWizard({
        initialStep: 2,
        category: proj.category || 'Automation Works',
        title: proj.title || proj.name
      });
    }
  };

  return (
    <section id="automation-works" className="py-20 bg-[#F8F7F4] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Hardware & Firmware Prototyping</span>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933] mt-1">
            Featured Products
          </h2>
        </div>

        {/* 4 Cards Grid - 4 per row on Desktop (lg:grid-cols-4) */}
        {isLoading ? (
          <div className="py-12 text-center text-xs text-[#667085]">
            Loading featured products...
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {featuredProducts.map((proj) => {
              const title = proj.name;
              const level = proj.tag || proj.category || 'Featured';
              const priceDisplay = proj.priceDisplay || `₹${Number(proj.price).toLocaleString('en-IN')}`;
              const shortDescription = proj.description || '';
              const techStack = Array.isArray(proj.specs) ? proj.specs : [];
              const deliverables = Array.isArray(proj.specifications) 
                ? proj.specifications.map((s) => `${s.label}: ${s.value}`)
                : [];

              const projModalData = {
                ...proj,
                title,
                level,
                priceDisplay,
                shortDescription,
                deliverables,
              };

              return (
                <div 
                  key={proj.id}
                  className="group bg-white rounded-[24px] p-4.5 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    {/* Visual Image with Hover Zoom */}
                    <div 
                      onClick={() => setSelectedProject(projModalData)}
                      className="relative rounded-2xl overflow-hidden h-40 sm:h-44 mb-3.5 bg-[#F3F1EC] border border-[#E6E4DF]/60 cursor-pointer"
                    >
                      <img 
                        src={proj.image} 
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                      />

                      {/* Level Pill - Single primary status badge */}
                      <div className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-[#E6E4DF] text-[10px] font-semibold text-[#1F2933] shadow-xs">
                        {level}
                      </div>
                    </div>

                    {/* Title */}
                    <h3 
                      onClick={() => setSelectedProject(projModalData)}
                      className="font-serif text-base sm:text-lg text-[#1F2933] mb-1.5 leading-snug group-hover:text-[#5E6F52] transition-colors cursor-pointer"
                    >
                      {title}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2">
                      {shortDescription}
                    </p>

                    {/* Tech Stack Metadata Tags */}
                    {techStack.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-1">
                        {techStack.map((tech, i) => (
                          <span 
                            key={i}
                            className="bg-[#F8F7F4] border border-[#E6E4DF] text-[#1F2933] text-[10px] font-medium px-2 py-0.5 rounded-full"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pricing & Details Action Footer */}
                  <div className="pt-3 mt-3 border-t border-[#E6E4DF] flex items-center justify-between">
                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-[#667085] block">Price</span>
                      <span className="text-sm sm:text-base font-serif font-bold text-[#1F2933]">
                        {priceDisplay}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProject(projModalData)}
                      className="text-xs font-semibold text-[#5E6F52] group-hover:underline cursor-pointer"
                    >
                      View Details →
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        ) : null}

      </div>

      {/* Project Details Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            
            <button 
              onClick={() => setSelectedProject(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold px-3 py-0.5 rounded-full bg-[#5E6F52]/10 text-[#5E6F52]">
                {selectedProject.level}
              </span>
              <span className="text-xs font-bold text-[#1F2933]">
                {selectedProject.priceDisplay}
              </span>
            </div>

            <h3 className="text-2xl font-serif text-[#1F2933] mb-3">
              {selectedProject.title}
            </h3>

            <div className="rounded-2xl overflow-hidden h-52 mb-4 border border-[#E6E4DF]">
              <img src={selectedProject.image} alt={selectedProject.title} className="w-full h-full object-cover" />
            </div>

            <p className="text-xs text-[#667085] leading-relaxed mb-4">
              {selectedProject.shortDescription}
            </p>

            {selectedProject.deliverables && selectedProject.deliverables.length > 0 && (
              <div className="mb-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F2933] mb-2">Deliverables Included</h4>
                <div className="grid grid-cols-2 gap-2">
                  {selectedProject.deliverables.map((del, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-[#F8F7F4] p-2 rounded-xl border border-[#E6E4DF] text-xs text-[#1F2933]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5E6F52]" />
                      <span>{del}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#E6E4DF] mt-4 flex items-center justify-end gap-3">
              <button
                onClick={() => handleCustomiseClick(selectedProject)}
                className="btn-pill-primary text-xs py-2 px-4 shadow-xs"
              >
                Customize Project
              </button>
            </div>

          </div>
        </div>
      )}

    </section>
  );
}
