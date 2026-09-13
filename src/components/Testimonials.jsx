import React, { useState, useEffect } from 'react';
import { getFeaturedReviews } from '../lib/reviews';
import { Star, CheckCircle2, User } from 'lucide-react';

export default function Testimonials() {
  const [featuredReviews, setFeaturedReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadFeatured() {
      setIsLoading(true);
      const data = await getFeaturedReviews();
      setFeaturedReviews(data || []);
      setIsLoading(false);
    }
    loadFeatured();
  }, []);

  if (!isLoading && featuredReviews.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-[#F3F1EC] border-b border-[#E6E4DF] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Client Endorsements</span>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933]">
            Trusted by Creators & Engineers
          </h2>
          <p className="text-sm text-[#667085]">
            Real feedback from architects, mechatronics researchers, and engineering students.
          </p>
        </div>

        {/* Minimal Customer Review Cards */}
        {isLoading ? (
          <div className="py-12 text-center text-xs text-[#667085]">
            Loading featured reviews...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {featuredReviews.map((item) => (
              <div 
                key={item.id}
                className="bg-white rounded-3xl p-6 border border-[#E6E4DF] shadow-soft hover:border-[#5E6F52] transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Rating Stars & Verified Purchase Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1">
                      {[...Array(item.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 text-[#B08D57] fill-[#B08D57]" />
                      ))}
                    </div>
                    {item.is_verified_purchase && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5E6F52] bg-[#5E6F52]/10 px-2.5 py-0.5 rounded-full border border-[#5E6F52]/20">
                        <CheckCircle2 className="w-3 h-3" /> Verified Purchase
                      </span>
                    )}
                  </div>

                  {/* Short Review Quote */}
                  <p className="text-xs sm:text-sm text-[#1F2933] font-serif italic leading-relaxed mb-6">
                    "{item.body}"
                  </p>
                </div>

                {/* Author Info */}
                <div className="flex items-center gap-3 pt-4 border-t border-[#E6E4DF]">
                  <div className="w-10 h-10 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#5E6F52] font-serif font-bold text-xs">
                    {(item.author_display_name || 'Customer').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-xs text-[#1F2933]">
                      {item.author_display_name || 'Verified Customer'}
                    </h3>
                    <p className="text-[11px] text-[#667085]">
                      {item.created_at ? `Reviewed ${new Date(item.created_at).toLocaleDateString('en-IN')}` : 'Verified Buyer'}
                    </p>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}

