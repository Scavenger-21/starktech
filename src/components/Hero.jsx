import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export default function Hero({ onOpenProjectWizard, onBrowseCollection }) {
  const collageItems = [
    {
      id: "c1",
      name: "3D Printed Lithophane Lamp",
      image: "/images/tree_lamp.png",
      aspect: "h-52 sm:h-56", // Top Row Left
      alt: "Lithophane Tree Lamp"
    },
    {
      id: "c2",
      name: "Custom Photo Frame",
      image: "/images/couple_frame.png",
      aspect: "h-52 sm:h-56", // Top Row Middle
      alt: "Couple Lithophane Photo Frame"
    },
    {
      id: "c3",
      name: "Porsche Scale Model",
      image: "/images/porsche_model.png",
      aspect: "h-52 sm:h-56", // Top Row Right
      alt: "Porsche 911 GT3 RS Model"
    },
    {
      id: "c4",
      name: "Personalized Wooden Keychain",
      image: "/images/keychain.png",
      aspect: "h-44 sm:h-48", // Bottom Row Left
      alt: "Custom Engraved Wooden Keychain"
    },
    {
      id: "c5",
      name: "ESP32 Development Board",
      image: "/images/esp32_board.png",
      aspect: "h-44 sm:h-48", // Bottom Row Middle
      alt: "ESP32 Microcontroller Board"
    },
    {
      id: "c6",
      name: "Arduino / IoT Robot",
      image: "/images/arduino_robot.png",
      aspect: "h-44 sm:h-48", // Bottom Row Right
      alt: "Autonomous Arduino Robot"
    }
  ];

  return (
    <section id="hero" className="relative pt-32 pb-16 md:pt-36 md:pb-20 overflow-hidden bg-[#F8F7F4]">
      {/* Background Soft Glow */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 w-full max-w-6xl h-80 bg-gradient-to-tr from-[#5E6F52]/8 via-transparent to-[#B08D57]/6 blur-3xl pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column - Editorial Text Content */}
          <div className="lg:col-span-5 flex flex-col items-start space-y-5">
            
            {/* STARK TECH Eyebrow */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E6E4DF] text-xs font-bold tracking-widest uppercase text-[#5E6F52] shadow-xs animate-hero-text">
              <span className="w-2 h-2 rounded-full bg-[#5E6F52] animate-pulse" />
              <span>STARK TECH</span>
            </div>

            {/* Editorial Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] font-serif font-normal text-[#1F2933] leading-[1.12] tracking-tight animate-hero-text">
              Where Ideas <br />
              <span className="italic text-[#5E6F52]">Take Physical Form.</span>
            </h1>

            {/* Underneath Tagline */}
            <p className="text-xs sm:text-sm font-semibold text-[#5E6F52] tracking-wide animate-hero-text delay-100 flex items-center gap-2 flex-wrap leading-relaxed">
              <span>IoT Systems</span>
              <span className="text-[#B08D57] font-bold">·</span>
              <span>Home Automation</span>
              <span className="text-[#B08D57] font-bold">·</span>
              <span>Safety Solutions</span>
              <span className="text-[#B08D57] font-bold">·</span>
              <span>3D Printing</span>
              <span className="text-[#B08D57] font-bold">·</span>
              <span>Custom Engineering</span>
            </p>

            {/* Action Button */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2 animate-hero-text delay-200">
              <button 
                onClick={onBrowseCollection}
                className="btn-pill-accent text-sm py-3 font-semibold px-8 shadow-xs hover:shadow-md cursor-pointer"
              >
                <span>Browse Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Trust Badges */}
            <div className="pt-6 border-t border-[#E6E4DF] w-full flex flex-wrap items-center gap-y-2.5 justify-between text-xs font-medium text-[#1F2933] animate-hero-text delay-300">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#5E6F52] shrink-0" />
                <span>Custom 3D Prints</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#5E6F52] shrink-0" />
                <span>IoT & Robotics</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#5E6F52] shrink-0" />
                <span>Lab Components</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#5E6F52] shrink-0" />
                <span>Fast Delivery</span>
              </div>
            </div>

          </div>

          {/* Right Column - 6-Card Interactive Collage Grid with Tight Spacing */}
          <div className="lg:col-span-7 relative animate-hero-visual">
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {collageItems.map((item) => (
                <div 
                  key={item.id}
                  className={`group relative rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-[#E6E4DF] shadow-soft hover:shadow-md ${item.aspect} transition-all duration-300 hover:-translate-y-1`}
                >
                  <img 
                    src={item.image} 
                    alt={item.alt}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                  />
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
