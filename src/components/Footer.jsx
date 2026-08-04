import React from 'react';
import { Mail, Phone, MapPin, Globe, Code, Share2 } from 'lucide-react';

export default function Footer({ onOpenProjectWizard }) {
  return (
    <footer id="contact" className="bg-[#1C232B] text-white pt-20 pb-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Newsletter Banner inside Footer */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 sm:p-10 mb-16 text-center max-w-3xl mx-auto">
          <h3 className="font-serif text-2xl sm:text-3xl text-white mb-2">
            Let's Build Something Unique.
          </h3>
          <p className="text-xs text-white/70 max-w-md mx-auto mb-6">
            Subscribe for private 3D Lithophane releases and IoT open-source blueprints.
          </p>
          <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
            <input 
              type="email" 
              placeholder="Enter your email address..."
              className="w-full bg-white/10 border border-white/20 rounded-full px-4 py-2.5 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#5E6F52]"
            />
            <button type="submit" className="w-full sm:w-auto btn-pill-accent text-xs py-2.5 px-6 shrink-0 justify-center">
              Subscribe
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-16 border-b border-white/10">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#5E6F52] text-white flex items-center justify-center font-serif text-lg font-bold">
                S
              </div>
              <div className="flex flex-col">
                <span className="font-serif tracking-tight text-xl font-bold text-white">STARK TECH</span>
                <span className="text-[10px] tracking-widest uppercase font-medium text-[#B08D57] -mt-1">Innovation Atelier</span>
              </div>
            </div>

            <p className="text-xs text-white/70 leading-relaxed max-w-sm">
              We design, customize, and build 3D printed home decor, personalized gifts, engineering IoT solutions, and lab microelectronics.
            </p>

            <div className="pt-2 flex items-center gap-3">
              <a href="#" aria-label="Global" className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:bg-[#5E6F52] hover:text-white transition-colors">
                <Globe className="w-4 h-4" />
              </a>
              <a href="#" aria-label="Code" className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:bg-[#5E6F52] hover:text-white transition-colors">
                <Code className="w-4 h-4" />
              </a>
              <a href="#" aria-label="Share" className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:bg-[#5E6F52] hover:text-white transition-colors">
                <Share2 className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Column 1: Services */}
          <div>
            <h4 className="font-serif text-xs font-bold text-white mb-4 uppercase tracking-wider">Services</h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Lithophane Lamps</a></li>
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Porsche Scale Models</a></li>
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Custom Photo Frames</a></li>
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Laser Engraved Nameplates</a></li>
            </ul>
          </div>

          {/* Column 2: Engineering */}
          <div>
            <h4 className="font-serif text-xs font-bold text-white mb-4 uppercase tracking-wider">Engineering</h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><a href="#engineering-projects" className="hover:text-[#5E6F52] transition-colors">Arduino & ESP32 Projects</a></li>
              <li><a href="#engineering-projects" className="hover:text-[#5E6F52] transition-colors">College Final Year Projects</a></li>
              <li><a href="#components-store" className="hover:text-[#5E6F52] transition-colors">Sensors & Dev Boards</a></li>
              <li><button onClick={onOpenProjectWizard} className="hover:text-[#5E6F52] transition-colors text-left">Custom PCB Prototyping</button></li>
            </ul>
          </div>

          {/* Column 3: Contact */}
          <div>
            <h4 className="font-serif text-xs font-bold text-white mb-4 uppercase tracking-wider">Workshop Contact</h4>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#B08D57] shrink-0" />
                <span>Innovation Park, Suite 402</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#5E6F52] shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#B08D57] shrink-0" />
                <span>build@starktech.atelier</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/50 gap-4">
          <p>© {new Date().getFullYear()} Stark Tech Atelier. All Rights Reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">CAD Security</a>
          </div>
        </div>

      </div>
    </footer>
  );
}
