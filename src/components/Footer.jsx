import React from 'react';
import { Mail, Phone, MapPin, MessageCircle } from 'lucide-react';

const WHATSAPP_ENQUIRY_URL = `https://wa.me/919110633600?text=${encodeURIComponent(
  'Hi STARXLABS, I would like to enquire about purchasing a product.'
)}`;
const INSTAGRAM_URL = 'https://www.instagram.com/stark_tech_consultancy_/?fqnt=ZDNlZDc0MzIxNw==';

export default function Footer({ onOpenProjectWizard }) {
  return (
    <footer id="contact" className="bg-[#1C232B] text-white pt-12 sm:pt-20 pb-8 sm:pb-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-7 sm:gap-10 pb-10 sm:pb-16 border-b border-white/10">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full overflow-hidden bg-black flex items-center justify-center shadow-md border border-white/10 shrink-0">
                <img src="/logo-square.png" alt="STARX LABS" className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col justify-center">
                <span className="font-serif tracking-tight text-xl font-normal text-white">STARX LABS</span>
                <span className="text-[10px] tracking-widest uppercase text-white/50 font-sans">Build • Experiment • Innovate</span>
              </div>
            </div>

            <p className="text-xs text-white/70 leading-relaxed max-w-sm">
              Custom Drones, Satellite Ground Stations, Laser Engraving, Automation Works, Components Sourcing &amp; 3D Printing Services.
            </p>
          </div>

          {/* Column 1: Services */}
          <div>
            <h4 className="font-serif text-xs font-semibold text-white mb-4 uppercase tracking-wider">Services</h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Lithophane Lamps</a></li>
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Porsche Scale Models</a></li>
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Custom Photo Frames</a></li>
              <li><a href="#custom-prints" className="hover:text-[#B08D57] transition-colors">Laser Engraved Nameplates</a></li>
            </ul>
          </div>

          {/* Column 2: Engineering */}
          <div>
            <h4 className="font-serif text-xs font-semibold text-white mb-4 uppercase tracking-wider">Engineering</h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><a href="#automation-works" className="hover:text-[#5E6F52] transition-colors">Arduino &amp; ESP32 Projects</a></li>
              <li><a href="#automation-works" className="hover:text-[#5E6F52] transition-colors">College Final Year Projects</a></li>
              <li><a href="#components-store" className="hover:text-[#5E6F52] transition-colors">Sensors & Dev Boards</a></li>
              <li><button onClick={onOpenProjectWizard} className="hover:text-[#5E6F52] transition-colors text-left">Custom PCB Prototyping</button></li>
            </ul>
          </div>

          {/* Column 3: Contact */}
          <div>
            <h4 className="font-serif text-xs font-semibold text-white mb-4 uppercase tracking-wider">Workshop Contact</h4>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li>
                <a
                  href="https://maps.app.goo.gl/hguSowN8uLDagQ9w8?g_st=ac"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open STARXLABS workshop location in Google Maps (opens in a new tab)"
                  className="inline-flex items-center gap-2 hover:text-white transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#B08D57] shrink-0" aria-hidden="true" />
                  <span>STARXLABS</span>
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#5E6F52] shrink-0" />
                <a href="tel:+919110633600" className="hover:text-white transition-colors">
                  +91 9110633600
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <a
                  href={WHATSAPP_ENQUIRY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp Purchase Enquiry
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#B08D57] shrink-0" />
                <a href="mailto:starktechconsultancy@gmail.com" className="hover:text-white transition-colors break-all">
                  starktechconsultancy@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 text-pink-400 shrink-0" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/50 gap-4">
          <p>© {new Date().getFullYear()} STARX LABS. All Rights Reserved.</p>
          <div className="flex items-center gap-6">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>CAD Security</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
