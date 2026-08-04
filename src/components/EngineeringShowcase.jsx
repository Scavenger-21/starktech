import React, { useState } from 'react';
import { Cpu, ArrowRight, CheckCircle2, X, ShoppingBag, Sliders, Check } from 'lucide-react';

export default function EngineeringShowcase({ onAddToCart, onOpenProjectWizard }) {
  const [selectedProject, setSelectedProject] = useState(null);
  const [addedItems, setAddedItems] = useState({});

  const handleAdd = (proj) => {
    // Map project structure to cart product item structure
    const cartProduct = {
      id: proj.id,
      name: proj.title,
      category: proj.category,
      priceDisplay: proj.priceDisplay,
      price: parseInt(proj.priceDisplay.replace(/[^0-9]/g, '')) || 2999,
      image: proj.image,
      tag: proj.level
    };
    if (onAddToCart) onAddToCart(cartProduct);
    setAddedItems(prev => ({ ...prev, [proj.id]: true }));
    setTimeout(() => {
      setAddedItems(prev => ({ ...prev, [proj.id]: false }));
    }, 1200);
  };

  const handleCustomiseClick = (proj) => {
    if (onOpenProjectWizard) {
      onOpenProjectWizard({
        initialStep: 2,
        category: 'Engineering & IoT',
        title: proj.title
      });
    }
  };

  const featuredEngineering = [
    {
      id: "proj-1",
      title: "Smart Home Automation System",
      category: "Home Automation",
      level: "Commercial / Final Year",
      priceDisplay: "Starting from ₹3,999",
      techStack: ["ESP32", "MQTT", "React Mobile", "Relay PCB"],
      image: "https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=1000&auto=format&fit=crop",
      shortDescription: "Switch 8 heavy AC appliances via smartphone app or local web dashboard with energy monitoring.",
      deliverables: ["Custom PCB Board", "Source Code & APK", "3D Enclosure", "Schematics"],
      highlights: ["OTA Firmware Updates", "Google Voice & Alexa", "<100ms Switching"]
    },
    {
      id: "proj-2",
      title: "Autonomous Bluetooth Robot",
      category: "Robotics",
      level: "College Mini Project",
      priceDisplay: "Starting from ₹2,499",
      techStack: ["Arduino Uno", "HC-05 BLE", "Motor Driver", "Sonar"],
      image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?q=80&w=1000&auto=format&fit=crop",
      shortDescription: "Dual-mode robotic vehicle controllable via smartphone or autonomous obstacle collision avoidance mode.",
      deliverables: ["Chassis & Motors", "Arduino Code", "Android APK", "Wiring Diagram"],
      highlights: ["Low Latency BLE 4.0", "Precision Sonar", "3D Printed Wheel Hubs"]
    },
    {
      id: "proj-3",
      title: "IoT Agriculture & Smart Irrigation",
      category: "IoT Sensors",
      level: "Final Year Project",
      priceDisplay: "Starting from ₹4,500",
      techStack: ["Raspberry Pi", "ESP8266", "Blynk Cloud", "Moisture Sensor"],
      image: "https://images.unsplash.com/photo-1586771107445-d3ca888129ff?q=80&w=1000&auto=format&fit=crop",
      shortDescription: "Automated drip irrigation system measuring soil moisture, ambient humidity, and solar battery status.",
      deliverables: ["Hardware Prototype", "Project Synopsis", "Circuit Diagrams", "Sensor Code"],
      highlights: ["Solar Charge Management", "Moisture Push Alerts", "Analytics Dashboard"]
    },
    {
      id: "proj-4",
      title: "Biometric Door Access Control",
      category: "Security Systems",
      level: "Embedded Systems",
      priceDisplay: "Starting from ₹3,800",
      techStack: ["ESP32-CAM", "RFID RC522", "Fingerprint", "Solenoid Lock"],
      image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?q=80&w=1000&auto=format&fit=crop",
      shortDescription: "Multi-factor door access lock featuring camera face snapshot, RFID keyfob, and smartphone remote unlock.",
      deliverables: ["Hardware Lock Module", "C++ Source Code", "Web Interface", "Documentation"],
      highlights: ["Photo capture on unauthorized entry", "Encrypted RFID", "Backup PIN Keypad"]
    }
  ];

  return (
    <section id="engineering-projects" className="py-20 bg-[#F8F7F4] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Hardware & Firmware Prototyping</span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#1F2933] mt-1">
              Featured Engineering Projects
            </h2>
          </div>

          <button 
            onClick={() => handleCustomiseClick({ title: '' })}
            className="mt-4 md:mt-0 btn-pill-accent text-xs py-2.5 px-6 shadow-xs"
          >
            <span>Request Custom Build</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4 Cards Grid - 4 per row on Desktop (lg:grid-cols-4) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {featuredEngineering.map((proj) => {
            const isJustAdded = addedItems[proj.id];

            return (
              <div 
                key={proj.id}
                className="group bg-white rounded-[24px] p-4 border border-[#E6E4DF] shadow-soft shadow-soft-hover transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Visual Image with Hover Zoom */}
                  <div 
                    onClick={() => setSelectedProject(proj)}
                    className="relative rounded-2xl overflow-hidden h-40 sm:h-44 mb-3.5 bg-[#F3F1EC] border border-[#E6E4DF]/60 cursor-pointer"
                  >
                    <img 
                      src={proj.image} 
                      alt={proj.title}
                      className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                    />

                    {/* Level Pill */}
                    <div className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-[#E6E4DF] text-[10px] font-semibold text-[#1F2933]">
                      {proj.level}
                    </div>

                    {/* Pricing Badge */}
                    <div className="absolute bottom-2.5 right-2.5 bg-[#1F2933]/90 backdrop-blur-md text-white px-2.5 py-0.5 rounded-full text-[10px] font-medium">
                      {proj.priceDisplay}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 
                    onClick={() => setSelectedProject(proj)}
                    className="font-serif text-base sm:text-lg text-[#1F2933] mb-1.5 leading-snug group-hover:text-[#5E6F52] transition-colors cursor-pointer"
                  >
                    {proj.title}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2">
                    {proj.shortDescription}
                  </p>

                  {/* Tech Stack Pills */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {proj.techStack.map((tech, i) => (
                      <span 
                        key={i}
                        className="bg-[#F8F7F4] border border-[#E6E4DF] text-[#1F2933] text-[10px] font-medium px-2 py-0.5 rounded-full"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 2 Vertical Full-Width Action Buttons */}
                <div className="pt-3 border-t border-[#E6E4DF] flex flex-col gap-2">
                  <button 
                    onClick={() => handleAdd(proj)}
                    className={`w-full btn-pill-primary text-xs py-2 justify-center gap-1.5 ${
                      isJustAdded ? 'bg-[#5E6F52] text-white' : ''
                    }`}
                  >
                    {isJustAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </>
                    )}
                  </button>

                  <button 
                    onClick={() => handleCustomiseClick(proj)}
                    className="w-full btn-pill-secondary text-xs py-1.5 justify-center gap-1.5 hover:border-[#1F2933]"
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#5E6F52]" />
                    <span>Customise Spec</span>
                  </button>
                </div>

              </div>
            );
          })}
        </div>

      </div>

      {/* Project Details Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            
            <button 
              onClick={() => setSelectedProject(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold px-3 py-0.5 rounded-full bg-[#5E6F52]/10 text-[#5E6F52]">
                {selectedProject.level}
              </span>
              <span className="text-xs font-bold text-[#1F2933]">
                {selectedProject.priceDisplay}
              </span>
            </div>

            <h3 className="text-2xl font-serif text-[#1F2933] mb-3">
              {selectedProject.title}
            </h3>

            <div className="rounded-2xl overflow-hidden h-52 mb-4 border border-[#E6E4DF]">
              <img src={selectedProject.image} alt={selectedProject.title} className="w-full h-full object-cover" />
            </div>

            <p className="text-xs text-[#667085] leading-relaxed mb-4">
              {selectedProject.shortDescription}
            </p>

            <div className="mb-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F2933] mb-2">Deliverables Included</h4>
              <div className="grid grid-cols-2 gap-2">
                {selectedProject.deliverables.map((del, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-[#F8F7F4] p-2 rounded-xl border border-[#E6E4DF] text-xs text-[#1F2933]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5E6F52]" />
                    <span>{del}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <button 
                onClick={() => {
                  handleAdd(selectedProject);
                  setSelectedProject(null);
                }}
                className="flex-1 btn-pill-primary justify-center py-2.5 text-xs gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Bag</span>
              </button>

              <button 
                onClick={() => {
                  const projToCustomise = selectedProject;
                  setSelectedProject(null);
                  handleCustomiseClick(projToCustomise);
                }}
                className="flex-1 btn-pill-accent justify-center py-2.5 text-xs gap-2"
              >
                <Sliders className="w-4 h-4" />
                <span>Customise Spec</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </section>
  );
}
