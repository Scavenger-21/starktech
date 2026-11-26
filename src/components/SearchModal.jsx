import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Search, ArrowRight } from 'lucide-react';
import { products as fallbackProducts } from '../data/products';
import { engineeringProjects } from '../data/projects';
import { getProducts } from '../lib/catalog';
import { searchProducts, getProductDetailPath } from '../lib/search';

export default function SearchModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [catalogProducts, setCatalogProducts] = useState(fallbackProducts);

  const handleClose = useCallback(() => {
    setQuery('');
    onClose?.();
  }, [onClose]);

  // Sync with live Supabase catalog when search opens (falls back gracefully to local catalog)
  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    getProducts()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setCatalogProducts(list);
        }
      })
      .catch(() => {
        // Keep fallbackProducts on transient fetch failure
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Close on Escape key press & manage body scroll lock cleanly
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  const filteredProducts = useMemo(
    () => searchProducts(catalogProducts, query),
    [catalogProducts, query]
  );

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return engineeringProjects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q))
    );
  }, [query]);

  if (!isOpen) return null;

  const handleSelectProduct = (product) => {
    const targetPath = getProductDetailPath(product);
    handleClose();
    navigate(targetPath);
  };

  return (
    /* Backdrop Overlay - Clicking outside closes modal */
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
    >
      {/* Modal Box - Prevent clicks inside modal from closing */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 border border-[#E6E4DF] shadow-2xl relative animate-in slide-in-from-top-4 duration-200"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleClose();
          }}
          aria-label="Close search"
          className="absolute top-5 right-5 z-20 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 pointer-events-none" />
        </button>

        {/* Input Bar */}
        <div className="relative mb-6 pr-10">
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
              Type a product name, component keyword (e.g. &quot;ESP32&quot;, &quot;Lithophane&quot;, &quot;Porsche&quot;), or project tech stack.
            </div>
          ) : (
            <>
              {/* Products Match */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5E6F52] mb-3">
                  Products &amp; 3D Prints ({filteredProducts.length})
                </h4>
                {filteredProducts.length === 0 ? (
                  <p className="text-xs text-[#667085]">No matching products found.</p>
                ) : (
                  <div className="space-y-2">
                    {filteredProducts.map((product) => (
                      <button
                        key={product.id || product.slug}
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className="w-full text-left flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] cursor-pointer transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <h5 className="font-serif font-bold text-xs text-[#1F2933] truncate group-hover:text-[#5E6F52] transition-colors">
                              {product.name}
                            </h5>
                            <span className="text-[10px] text-[#667085] block truncate">
                              {product.category}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-3">
                          <span className="font-serif font-bold text-xs text-[#1F2933]">
                            {product.priceDisplay || `₹${product.price}`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#667085] group-hover:text-[#5E6F52] group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </button>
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
                    {filteredProjects.map((proj) => (
                      <div
                        key={proj.id}
                        onClick={handleClose}
                        className="p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#1F2933] cursor-pointer transition-colors"
                      >
                        <h5 className="font-serif font-bold text-xs text-[#1F2933]">{proj.title}</h5>
                        <span className="text-[10px] text-[#667085]">
                          {proj.category} • {proj.level}
                        </span>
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
