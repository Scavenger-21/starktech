import React from 'react';
import { Package, Cpu, Star, Clock } from 'lucide-react';

export default function TrustMetricsBar() {
  const metrics = [
    {
      icon: <Package className="w-6 h-6 text-[#5E6F52]" />,
      number: "1,500+",
      label: "Custom Orders Delivered"
    },
    {
      icon: <Cpu className="w-6 h-6 text-[#B08D57]" />,
      number: "500+",
      label: "Engineering Projects Built"
    },
    {
      icon: <Star className="w-6 h-6 text-[#B08D57] fill-[#B08D57]" />,
      number: "4.9 ★",
      label: "Customer Rating"
    },
    {
      icon: <Clock className="w-6 h-6 text-[#5E6F52]" />,
      number: "24H",
      label: "Design Preview Speed"
    }
  ];

  return (
    <section className="relative -mt-8 mb-16 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E4DF] shadow-soft">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 items-center">
          {metrics.map((m, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center shrink-0 shadow-xs">
                {m.icon}
              </div>
              <div>
                <span className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] block tracking-tight">
                  {m.number}
                </span>
                <span className="text-xs text-[#667085] font-medium block">
                  {m.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
