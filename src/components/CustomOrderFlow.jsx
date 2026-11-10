import React, { useState } from 'react';
import { Upload, FileCheck, Printer, Truck, Sparkles, CheckCircle, Eye } from 'lucide-react';

export default function CustomOrderFlow({ onOpenProjectWizard }) {
  const [customText, setCustomText] = useState('THE STARX LABS FAMILY');
  const [selectedPhoto, setSelectedPhoto] = useState('https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=600&auto=format&fit=crop');
  const [material, setMaterial] = useState('Walnut Base + Warm Backlight');
  const [uploadedFile, setUploadedFile] = useState(null);

  const samplePhotos = [
    { name: 'Family Portrait', url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=600&auto=format&fit=crop' },
    { name: 'Architectural Blueprint', url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=600&auto=format&fit=crop' },
    { name: 'Porsche Scale Model', url: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?q=80&w=600&auto=format&fit=crop' }
  ];

  const steps = [
    {
      step: '01',
      title: 'Upload Image',
      description: 'Upload your photo, sketch or CAD brief.',
      icon: <Upload className="w-5 h-5 text-[#5E6F52]" />
    },
    {
      step: '02',
      title: 'Live Preview',
      description: 'Visualize your design proof instantly.',
      icon: <Eye className="w-5 h-5 text-[#B08D57]" />
    },
    {
      step: '03',
      title: 'Approve Design',
      description: 'Review 3D render & circuit schematic.',
      icon: <FileCheck className="w-5 h-5 text-[#1F2933]" />
    },
    {
      step: '04',
      title: 'We Print',
      description: 'Sub-0.08mm SLA printing & PCB assembly.',
      icon: <Printer className="w-5 h-5 text-[#5E6F52]" />
    },
    {
      step: '05',
      title: 'Delivered',
      description: 'Hand-polished & shipped to your door.',
      icon: <Truck className="w-5 h-5 text-[#B08D57]" />
    }
  ];

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file.name);
      setSelectedPhoto(URL.createObjectURL(file));
    }
  };

  return (
    <section className="py-20 bg-[#F3F1EC] border-y border-[#E6E4DF] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-14 space-y-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Personalization Studio</span>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933]">
            How Custom Orders Work
          </h2>
          <p className="text-sm text-[#667085]">
            From your raw photo or CAD concept to a physical custom product in 5 simple steps.
          </p>
        </div>

        {/* Modern Horizontal 5-Step Timeline */}
        <div className="relative mb-16">
          <div className="hidden md:block absolute top-1/2 left-[8%] right-[8%] -translate-y-1/2 h-0.5 bg-[#E6E4DF] z-0">
            <div className="h-full bg-[#5E6F52] w-2/5 animate-pulse" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-4 relative z-10">
            {steps.map((s) => (
              <div 
                key={s.step} 
                className="bg-white rounded-3xl p-5 border border-[#E6E4DF] shadow-soft hover:border-[#5E6F52] transition-all duration-300 group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                      {s.icon}
                    </div>
                    <span className="font-serif text-lg font-bold text-[#E6E4DF] group-hover:text-[#5E6F52] transition-colors">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="font-serif font-bold text-sm text-[#1F2933] mb-1">
                    {s.title}
                  </h3>
                  <p className="text-[11px] text-[#667085] leading-relaxed">
                    {s.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Customization Studio */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E6E4DF] shadow-soft">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] text-xs font-semibold text-[#5E6F52]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Live Atelier Studio</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-serif text-[#1F2933]">
                Customize Your Order Live
              </h3>

              <p className="text-xs text-[#667085] leading-relaxed">
                Test custom engraving text, materials, and photos to visualize your custom product before ordering.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#1F2933] block">1. Custom Inscription Text</label>
                <input 
                  type="text" 
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Enter Name, Date, or Message..."
                  className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl px-4 py-2.5 text-sm font-serif font-bold text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#1F2933] block">2. Select or Upload Image</label>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {samplePhotos.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => { setSelectedPhoto(p.url); setUploadedFile(null); }}
                      className={`h-14 rounded-xl overflow-hidden border-2 transition-all ${
                        selectedPhoto === p.url && !uploadedFile ? 'border-[#5E6F52] ring-2 ring-[#5E6F52]/20' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>

                <label className="w-full bg-[#F8F7F4] border border-dashed border-[#E6E4DF] hover:border-[#5E6F52] rounded-2xl py-2.5 px-4 flex items-center justify-center gap-2 text-xs font-medium text-[#1F2933] cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-[#5E6F52]" />
                  <span>{uploadedFile ? `Attached: ${uploadedFile}` : 'Upload Custom Photo (JPG/PNG)'}</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#1F2933] block">3. Base Finish</label>
                <select 
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl px-4 py-2 text-xs text-[#1F2933] font-medium focus:outline-none focus:border-[#5E6F52]"
                >
                  <option value="Walnut Base + Warm Backlight">Solid Walnut Base + Warm Backlight</option>
                  <option value="Nordic Oak Base + Brass Accents">Nordic Oak Base + Brass Accents</option>
                  <option value="Matte Black Acrylic Base">Matte Black Executive Acrylic</option>
                </select>
              </div>

              <button 
                onClick={onOpenProjectWizard}
                className="w-full btn-pill-primary justify-center py-3 text-xs sm:text-sm shadow-xs"
              >
                <span>Order This Custom Design (From ₹499)</span>
                <CheckCircle className="w-4 h-4" />
              </button>

            </div>

            {/* Right Live Preview Card */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="relative w-full max-w-md bg-[#1C232B] rounded-3xl p-6 border border-[#E6E4DF] shadow-2xl text-white overflow-hidden">
                <div className="relative z-10 bg-[#161E27] rounded-2xl p-4 border border-white/10 text-center space-y-4">
                  
                  <div className="relative mx-auto w-full h-60 rounded-xl overflow-hidden border-4 border-[#B08D57]/40 shadow-inner bg-black/80 flex items-center justify-center">
                    <img 
                      src={selectedPhoto} 
                      alt="Lithophane Preview" 
                      className="w-full h-full object-cover filter contrast-125 sepia-[0.2] brightness-110 opacity-90 transition-all duration-500"
                    />
                    <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded text-[9px] font-mono text-[#B08D57]">
                      0.12mm SLA Print
                    </div>
                  </div>

                  <div className="bg-[#B08D57]/20 border border-[#B08D57]/30 rounded-xl py-2.5 px-4 text-center">
                    <span className="text-[9px] tracking-widest uppercase text-[#B08D57] font-semibold block mb-0.5">Laser Engraved Inscription</span>
                    <span className="font-serif font-bold text-base text-amber-100 tracking-wider uppercase block truncate">
                      {customText || 'YOUR NAME HERE'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-white/70 pt-2 border-t border-white/10">
                    <span>Base: <strong className="text-white">{material.split('+')[0]}</strong></span>
                    <span className="flex items-center gap-1 text-[#5E6F52] font-semibold">
                      <CheckCircle className="w-3.5 h-3.5" /> 3D Ready
                    </span>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
