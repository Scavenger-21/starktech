import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#5E6F52', '#B08D57', '#1F2933']
      });
    }
  };

  return (
    <section id="contact" className="py-24 bg-[#F8F7F4] relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        
        <div className="bg-white rounded-3xl p-8 sm:p-14 border border-[#E6E4DF] shadow-soft relative overflow-hidden">
          
          {/* Subtle Ambient Accent Glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#5E6F52]/10 via-transparent to-transparent rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-4">
            
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] text-xs font-semibold text-[#5E6F52]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Innovators Circle</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-serif font-bold text-[#1F2933] tracking-tight">
              Let's Build Something Unique.
            </h2>

            <p className="text-sm sm:text-base text-[#667085] max-w-xl mx-auto leading-relaxed">
              Subscribe to receive private drops of new 3D lithophane designs, IoT open-source blueprints, and component discount codes.
            </p>

            {subscribed ? (
              <div className="bg-[#5E6F52]/10 border border-[#5E6F52]/30 text-[#5E6F52] rounded-2xl p-4 max-w-md mx-auto flex items-center justify-center gap-2 font-medium text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Thank you for subscribing! Welcome to Stark Tech Atelier.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-4">
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-full px-5 py-3.5 text-sm text-[#1F2933] placeholder:text-[#667085] focus:outline-none focus:border-[#1F2933] transition-colors"
                />
                <button 
                  type="submit"
                  className="w-full sm:w-auto btn-pill-primary text-sm py-3.5 px-7 shadow-xs shrink-0 justify-center"
                >
                  <span>Subscribe</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            <p className="text-[11px] text-[#667085] pt-2">
              Zero spam. Unsubscribe anytime with one click.
            </p>

          </div>

        </div>

      </div>
    </section>
  );
}
