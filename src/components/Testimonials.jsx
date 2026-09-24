import React, { useState, useEffect } from 'react';
import { getFeaturedReviews } from '../lib/reviews';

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-14 space-y-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Client Endorsements</span>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933]">
            Trusted by Creators & Engineers
          </h2>
          <p className="text-sm text-[#667085]">
            Real feedback from architects, mechatronics researchers, and engineering students.
          </p>
        </div>

        {/* Restrained Editorial Quote Showcase */}
        {isLoading ? (
          <div className="py-12 text-center text-xs text-[#667085]">
            Loading featured reviews...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {featuredReviews.map((item) => (
              <div 
                key={item.id}
                className="flex flex-col justify-between pt-6 border-t border-[#E6E4DF]"
              >
                <blockquote className="font-serif text-base sm:text-lg text-[#1F2933] italic leading-relaxed mb-6">
                  "{item.body}"
                </blockquote>

                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#1F2933]">
                    — {item.author_display_name || 'Verified Customer'}
                  </p>
                  {item.created_at && (
                    <p className="text-[11px] text-[#667085]">
                      {new Date(item.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}

