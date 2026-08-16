import React from 'react';
import { 
  ArrowRight, 
  Check, 
  Star, 
  Quote
} from 'lucide-react';

export default function OurStory({ onOpenProjectWizard }) {
  // Studio photoshoot items placed in a compact 3-col x 4-row grid matrix
  const collageItems = [
    {
      id: 'item-1',
      title: 'Engineer assembling ESP32 microcontroller board',
      img: '/images/esp32_board.png',
      gridPos: 'col-span-2 row-span-2',
      tag: 'IoT Micro-Electronics'
    },
    {
      id: 'item-2',
      title: '3D printer actively printing precision enclosure',
      img: '/images/3d_printer.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Custom 3D Printing'
    },
    {
      id: 'item-3',
      title: 'Finished warm glowing Lithophane Lamp',
      img: '/images/tree_lamp.png',
      gridPos: 'col-span-1 row-span-2',
      tag: 'Lithophane Lamp'
    },
    {
      id: 'item-4',
      title: 'Personalized engraved photo frame',
      img: '/images/couple_frame.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Personalized Gift'
    },
    {
      id: 'item-5',
      title: 'Laser engraved custom keychain',
      img: '/images/keychain.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Custom Fabrication'
    },
    {
      id: 'item-6',
      title: 'Porsche scale engineering model',
      img: '/images/porsche_model.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Precision Scale Model'
    },
    {
      id: 'item-7',
      title: 'Modern atelier workbench',
      img: '/images/workshop_desk.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Innovation Studio'
    },
    {
      id: 'item-8',
      title: 'Calibrated engineering tools',
      img: '/images/precision_tools.png',
      gridPos: 'col-span-1 row-span-1',
      tag: 'Lab Instrumentation'
    }
  ];

  const handleImgError = (e) => {
    e.target.onerror = null;
    e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%23E6E4DF"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="13" fill="%235E6F52">Stark Atelier Photo</text></svg>';
  };

  return (
    <section id="our-story" className="py-16 sm:py-24 bg-[#F3F1EC] border-b border-[#E6E4DF] relative overflow-hidden">
      {/* Soft Ambient Warm Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-to-br from-[#5E6F52]/8 via-transparent to-[#B08D57]/6 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* SECTION HEADER */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E6E4DF] text-xs font-bold uppercase tracking-wider text-[#5E6F52] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#5E6F52] animate-pulse" />
            <span>OUR STORY</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-normal text-[#1F2933] leading-[1.14] tracking-tight">
            Where Ideas Leave the Sketchbook. <br />
            <span className="italic text-[#5E6F52]">Designed with Purpose. Built with Precision.</span>
          </h2>
        </div>

        {/* IMAGE COLLAGE MATRIX (SINGLE COLUMN FLOW) */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="bg-white rounded-[28px] p-3.5 sm:p-4 border border-[#E6E4DF] shadow-soft relative group w-full">
            
            {/* 3-Col x 4-Row Grid Container */}
            <div className="grid grid-cols-3 grid-rows-4 gap-2 h-[380px] sm:h-[460px] w-full">
              {collageItems.map((item) => (
                <div 
                  key={item.id}
                  className={`relative rounded-xl sm:rounded-2xl overflow-hidden bg-[#F8F7F4] border border-[#E6E4DF]/70 shadow-xs ${item.gridPos} transition-all duration-300 hover:scale-[1.02] hover:z-10 group/img`}
                >
                  <img 
                    src={item.img} 
                    alt={item.title}
                    onError={handleImgError}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-300 flex items-end p-2">
                    <span className="text-[9px] font-semibold text-white/95 bg-black/40 backdrop-blur-xs px-2 py-0.5 rounded-full">
                      {item.tag}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Floating Badge 1: Top Left */}
            <div className="absolute -top-3.5 -left-2 sm:-left-4 bg-white border border-[#E6E4DF] py-1.5 px-3.5 rounded-full shadow-md flex items-center gap-2 transition-transform duration-300 hover:scale-105 z-20">
              <div className="w-4 h-4 rounded-full bg-[#5E6F52] flex items-center justify-center text-white shrink-0">
                <Check className="w-3 h-3 stroke-[2.5]" />
              </div>
              <span className="text-[11px] font-semibold text-[#1F2933] tracking-tight">
                Engineered & Fabricated In-House
              </span>
            </div>

            {/* Floating Badge 2: Bottom Right */}
            <div className="absolute -bottom-3.5 -right-2 sm:-right-4 bg-white border border-[#E6E4DF] py-1.5 px-3.5 rounded-full shadow-md flex items-center gap-2 transition-transform duration-300 hover:scale-105 z-20">
              <div className="flex text-[#B08D57]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-[#B08D57] stroke-none" />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-[#1F2933] tracking-tight">
                Trusted by Makers & Engineers
              </span>
            </div>

          </div>
        </div>

        {/* SINGLE MAIN STORY COLUMN (JUSTIFIED PARAGRAPHS) */}
        <div className="max-w-3xl mx-auto space-y-6 text-[#1F2933]">
          
          {/* Paragraph 1 */}
          <p className="text-justify text-[#1F2933] font-medium text-base sm:text-lg leading-relaxed">
            At Stark Tech, we believe the most interesting ideas are the ones that can be built. A sketch, a problem, a rough prototype, or a product idea that does not exist yet — these are the beginnings of what we do. Stark Tech was created with a simple purpose: <strong className="font-semibold text-[#1F2933]">to turn ideas into thoughtfully designed, engineered, and tangible solutions.</strong>
          </p>
          
          {/* Paragraph 2 */}
          <p className="text-justify text-[#667085] text-base sm:text-lg leading-relaxed">
            We work at the intersection of <strong className="font-semibold text-[#1F2933]">engineering, technology, customization, and craftsmanship</strong>. From IoT systems and smart-home automation to safety solutions, robotics, custom electronics, and 3D-printed products, every project begins with understanding the problem and building with purpose.
          </p>

          {/* Paragraph 3 - Highlight Callout Box */}
          <div className="bg-white/90 border-l-4 border-[#5E6F52] p-5 sm:p-6 rounded-r-2xl text-base sm:text-lg text-[#1F2933] leading-relaxed shadow-xs space-y-3 my-2 text-left">
            <p className="text-justify text-[#667085] leading-relaxed">
              What makes our approach different is that we do not see engineering and design as separate worlds. A smart device should work reliably, but it should also feel considered. A prototype should not only prove an idea; it should help move that idea closer to becoming real.
            </p>
            <p className="font-serif italic text-lg sm:text-xl text-[#1F2933] pt-1">
              "Technology becomes more meaningful when engineering meets human intent."
            </p>
          </div>

          {/* Paragraph 4 */}
          <p className="text-justify text-[#667085] text-base sm:text-lg leading-relaxed">
            Our workbench is where these ideas take shape. Circuit boards, sensors, microcontrollers, mechanical parts, digital designs, prototypes, and 3D-printed components all become part of the process. We experiment, test, refine, and build again until the solution becomes stronger, clearer, and more useful.
          </p>

          {/* Paragraph 5 */}
          <p className="text-justify text-[#667085] text-base sm:text-lg leading-relaxed">
            From <strong className="font-semibold text-[#1F2933]">smart door locks and home automation systems to safety devices, robotics projects, custom electronics, and 3D-printed creations</strong>, we build with practical purpose in mind: solving everyday problems, improving safety, simplifying experiences, enabling creativity, and bringing imagined ideas into the physical world.
          </p>

          {/* Paragraph 6 - Atelier Philosophy Box */}
          <div className="bg-white/70 border border-[#E6E4DF] rounded-2xl p-5 sm:p-6 space-y-2 my-2 text-left shadow-xs">
            <h4 className="font-serif font-bold text-lg text-[#1F2933]">
              The Innovation Atelier Philosophy
            </h4>
            <p className="text-justify text-[#667085] text-base sm:text-lg leading-relaxed">
              To us, an atelier is more than a workshop. It is a place where ideas are explored carefully and transformed through skill, experimentation, and attention to detail. Stark Tech brings that philosophy into engineering — combining technical precision with the character of something thoughtfully made.
            </p>
          </div>

          {/* Paragraph 7 */}
          <p className="text-justify text-[#667085] text-base sm:text-lg leading-relaxed">
            We are still building, learning, and pushing what we can create. Every project gives us a new problem to understand, a new technology to explore, and another opportunity to turn something imagined into something real.
          </p>

          {/* CTA Box */}
          <div className="pt-6 my-4 border-t border-[#E6E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/90 p-5 rounded-2xl border border-[#E6E4DF] shadow-xs">
            <div className="space-y-0.5 text-left">
              <span className="text-sm font-semibold text-[#1F2933]">Have an idea you want to build?</span>
              <p className="text-xs text-[#667085]">Collaborate directly with our atelier engineers on your build.</p>
            </div>

            <button 
              type="button"
              onClick={onOpenProjectWizard}
              className="btn-pill-primary py-3 px-7 text-sm group shadow-xs hover:shadow-md shrink-0 cursor-pointer"
            >
              <span>Start a Project</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* SIGNATURE QUOTE: Centered Section Ending */}
          <div className="mt-14 pt-10 border-t border-[#E6E4DF]/80 text-center relative">
            
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#5E6F52]/10 border border-[#5E6F52]/20 shadow-xs mb-3 text-[#5E6F52]">
              <Quote className="w-4 h-4 rotate-180" />
            </div>

            <blockquote className="text-xl sm:text-2xl md:text-3xl font-serif italic font-normal text-[#1F2933] leading-snug tracking-tight mb-4">
              "Stark Tech is where custom design meets engineering — where ideas leave the sketchbook and become something you can see, touch, use, and build upon."
            </blockquote>

            <div className="flex items-center justify-center gap-2">
              <span className="h-px w-8 bg-[#5E6F52]/40" />
              <p className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">
                Stark Tech Innovation Atelier
              </p>
              <span className="h-px w-8 bg-[#5E6F52]/40" />
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
