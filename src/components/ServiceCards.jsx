import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Grid, Cpu, CircuitBoard, Box, Wrench, Plane, Radio } from 'lucide-react';
import {
  DEFAULT_CORE_SERVICES,
  DEFAULT_LANDING_IMAGE,
  getCoreServices,
} from '../lib/landingContent';

const SERVICE_ICONS = {
  Sparkles,
  Cpu,
  CircuitBoard,
  Box,
  Wrench,
  Plane,
  Radio,
};

export default function ServiceCards() {
  const navigate = useNavigate();
  const [servicesList, setServicesList] = useState(DEFAULT_CORE_SERVICES);

  useEffect(() => {
    let active = true;
    async function loadServices() {
      const data = await getCoreServices();
      if (active && Array.isArray(data) && data.length > 0) {
        setServicesList(data);
      }
    }
    loadServices();
    return () => { active = false; };
  }, []);

  const handleServiceClick = () => {
    navigate('/categories');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return (
    <section id="custom-prints" className="py-10 sm:py-20 bg-[#F8F7F4] relative border-y border-[#E6E4DF]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-10 gap-2 sm:gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#5E6F52] mb-1 sm:mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Core Services</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-serif text-[#1F2933] leading-tight">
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

        {/* Independent Core Services Grid */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {servicesList.map((service) => {
            const IconComponent = SERVICE_ICONS[service.icon] || Sparkles;
            return (
              <div
                key={service.id || service.slug}
                onClick={handleServiceClick}
                className="group bg-white rounded-2xl sm:rounded-[24px] p-2.5 sm:p-5 border border-[#E6E4DF] shadow-soft hover:shadow-soft-hover transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1 min-w-0"
              >
                <div>
                  <div className="relative rounded-xl sm:rounded-2xl overflow-hidden aspect-video sm:aspect-auto sm:h-44 bg-[#F3F1EC] border border-[#E6E4DF]/60 mb-2.5 sm:mb-4">
                    <img
                      src={service.image_url || DEFAULT_LANDING_IMAGE}
                      alt={service.title}
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = DEFAULT_LANDING_IMAGE; }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                  </div>

                  <div className="flex items-start sm:items-center gap-1.5 sm:gap-2 mb-1 sm:mb-1.5">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#F4F6F3] border border-[#E6E4DF] flex items-center justify-center shrink-0 text-[#5E6F52] mt-0.5 sm:mt-0">
                      <IconComponent className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </span>
                    <h3 className="font-serif text-xs sm:text-lg font-bold text-[#1F2933] leading-snug group-hover:text-[#5E6F52] transition-colors line-clamp-2">
                      {service.title}
                    </h3>
                  </div>

                  <p className="text-[11px] sm:text-xs text-[#667085] leading-relaxed mb-2 sm:mb-3 line-clamp-2">
                    {service.description}
                  </p>
                </div>

                <div className="pt-2 sm:pt-3 border-t border-[#E6E4DF] flex items-center justify-between text-[11px] sm:text-xs font-semibold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors">
                  <span className="text-[11px] sm:text-xs font-semibold text-[#5E6F52] truncate">
                    Explore Service
                  </span>
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center shrink-0 group-hover:bg-[#5E6F52] group-hover:text-white group-hover:border-[#5E6F52] transition-all">
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
