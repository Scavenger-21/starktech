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

        {/* Independent Core Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {servicesList.map((service) => {
            const IconComponent = SERVICE_ICONS[service.icon] || Sparkles;
            return (
              <div
                key={service.id || service.slug}
                onClick={handleServiceClick}
                className="group bg-white rounded-[24px] p-5 border border-[#E6E4DF] shadow-soft hover:shadow-soft-hover transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1"
              >
                <div>
                  <div className="relative rounded-2xl overflow-hidden h-44 bg-[#F3F1EC] border border-[#E6E4DF]/60 mb-4">
                    <img
                      src={service.image_url || DEFAULT_LANDING_IMAGE}
                      alt={service.title}
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = DEFAULT_LANDING_IMAGE; }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                  </div>

                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#F4F6F3] border border-[#E6E4DF] flex items-center justify-center shrink-0 text-[#5E6F52]">
                      <IconComponent className="w-3.5 h-3.5" />
                    </span>
                    <h3 className="font-serif text-lg font-bold text-[#1F2933] leading-snug group-hover:text-[#5E6F52] transition-colors">
                      {service.title}
                    </h3>
                  </div>

                  <p className="text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2">
                    {service.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E6E4DF] flex items-center justify-between text-xs font-semibold text-[#1F2933] group-hover:text-[#5E6F52] transition-colors">
                  <span className="text-xs font-semibold text-[#5E6F52]">
                    Explore Service
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center group-hover:bg-[#5E6F52] group-hover:text-white group-hover:border-[#5E6F52] transition-all">
                    <ArrowRight className="w-3.5 h-3.5" />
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
