import React, { useState, useEffect } from 'react';
import { X, Search, ArrowRight, Eye, Sparkles, Cpu, ShoppingBag } from 'lucide-react';
import { products } from '../data/products';
import { engineeringProjects } from '../data/projects';

export default function SearchModal({ isOpen, onClose, onQuickView }) {
  const [query, setQuery] = useState('');

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    p.category.toLowerCase().includes(query.toLowerCase()) ||
    p.description.toLowerCase().includes(query.toLowerCase())
  );

  const filteredProjects = engineeringProjects.filter(p => 
    p.title.toLowerCase().includes(query.toLowerCase()) ||
    p.category.toLowerCase().includes(query.toLowerCase()) ||
    p.techStack.some(t => t.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    /* Backdrop Overlay - Clicking outside closes modal */
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
    >
      {/* Modal Box - Prevent clicks inside modal from closing */}
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 border border-[#E6E4DF] shadow-2xl relative animate-in slide-in-from-top-4 duration-200"
      >
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Input Bar */}
        <div className="relative mb-6">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#667085]" />
          <input 
            type="text" 
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lithophanes, ESP32, Arduino, photo frames..."
            className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl pl-12 pr-4 py-3.5 text-sm text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
          />
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto space-y-6 pr-1">
          {query.trim() === '' ? (
            <div className="text-center py-8 text-xs text-[#667085]">
              Type a product name, component keyword (e.g. "ESP32", "Lithophane", "Porsche"), or project tech stack.
            </div>
          ) : (
            <>
              {/* Products Match */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5E6F52] mb-3">
                  Products & 3D Prints ({filteredProducts.length})
                </h4>
                {filteredProducts.length === 0 ? (
                  <p className="text-xs text-[#667085]">No matching products found.</p>
                ) : (
                  <div className="space-y-2">
                    {filteredProducts.map(p => (
                      <div 
                        key={p.id}
                        onClick={() => { onClose(); onQuickView(p); }}
                        className="flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img src={p.image} alt={p.name} className="w-10 h-10 rounded-xl object-cover" />
                          <div>
                            <h5 className="font-serif font-bold text-xs text-[#1F2933]">{p.name}</h5>
                            <span className="text-[10px] text-[#667085]">{p.category}</span>
                          </div>
                        </div>
                        <span className="font-serif font-bold text-xs text-[#1F2933]">{p.priceDisplay || `₹${p.price}`}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Projects Match */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#B08D57] mb-3">
                  Engineering Projects ({filteredProjects.length})
                </h4>
                {filteredProjects.length === 0 ? (
                  <p className="text-xs text-[#667085]">No matching engineering projects.</p>
                ) : (
                  <div className="space-y-2">
                    {filteredProjects.map(proj => (
                      <div 
                        key={proj.id}
                        onClick={onClose}
                        className="p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#1F2933] cursor-pointer transition-colors"
                      >
                        <h5 className="font-serif font-bold text-xs text-[#1F2933]">{proj.title}</h5>
                        <span className="text-[10px] text-[#667085]">{proj.category} • {proj.level}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
