import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ArrowRight, Upload, Sparkles, Cpu, Layers } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ProjectConfiguratorModal({ 
  isOpen, 
  onClose, 
  initialStep = 1, 
  initialCategory = '3D Custom Print', 
  prefilledTitle = '' 
}) {
  const [step, setStep] = useState(initialStep);
  const [projectType, setProjectType] = useState(initialCategory);
  const [title, setTitle] = useState(prefilledTitle);
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('$100 - $250');
  const [deadline, setDeadline] = useState('Within 1-2 Weeks');
  const [fileName, setFileName] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  // Sync state whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setStep(initialStep || 1);
      setProjectType(initialCategory || 'Engineering & IoT');
      if (prefilledTitle) {
        setTitle(prefilledTitle);
      }
    }
  }, [isOpen, initialStep, initialCategory, prefilledTitle]);

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    if (e.target.files[0]) {
      setFileName(e.target.files[0].name);
    }
  };

  const handleComplete = (e) => {
    e.preventDefault();
    setSubmitted(true);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#5E6F52', '#B08D57', '#1F2933']
    });
  };

  const resetAndClose = () => {
    setStep(1);
    setSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative animate-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button 
          onClick={resetAndClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="text-center py-10 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-serif font-bold text-[#1F2933]">
              Project Specification Received!
            </h3>
            <p className="text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
              Our engineering & design team is reviewing your project brief. You will receive a 3D preview render & price quote via email within 24 hours.
            </p>
            <div className="bg-[#F8F7F4] p-4 rounded-2xl border border-[#E6E4DF] max-w-xs mx-auto text-xs text-[#1F2933]">
              <span className="text-[#667085] block">Project Reference ID</span>
              <strong className="font-mono text-sm">#STARX-2026-{(Math.random() * 8999 + 1000).toFixed(0)}</strong>
            </div>
            <button 
              onClick={resetAndClose}
              className="btn-pill-primary px-8 py-3 text-sm"
            >
              Close Configurator
            </button>
          </div>
        ) : (
          <div>
            {/* Header */}
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-[#5E6F52]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-[#5E6F52]">Step {step} of 3</span>
            </div>
            <h3 className="text-2xl font-serif font-bold text-[#1F2933] mb-6">
              Customise Project Brief
            </h3>

            {/* Progress Bar */}
            <div className="w-full bg-[#F8F7F4] h-1.5 rounded-full overflow-hidden mb-6">
              <div 
                className="bg-[#5E6F52] h-full transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>

            {/* STEP 1: Select Category */}
            {step === 1 && (
              <div className="space-y-4">
                <label className="text-sm font-semibold text-[#1F2933] block">Select Core Service Category</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
                  {[
                    { title: 'Custom Drones Building and Training', desc: 'Drone assembly, UAV builds & flight training', icon: <Cpu className="w-4 h-4 text-[#5E6F52]" /> },
                    { title: 'Satellite Ground Station Setup', desc: 'SDR antennas, tracking rotators & telemetry', icon: <Layers className="w-4 h-4 text-[#5E6F52]" /> },
                    { title: 'Laser Engraving Services', desc: 'Laser marking on wood, acrylic & metal', icon: <Sparkles className="w-4 h-4 text-[#B08D57]" /> },
                    { title: 'Automation Works', desc: 'Smart home, industrial IoT & PLC controllers', icon: <Cpu className="w-4 h-4 text-[#5E6F52]" /> },
                    { title: 'Components Sourcing', desc: 'Sensors, microcontrollers, ICs & PCBs', icon: <Layers className="w-4 h-4 text-[#1F2933]" /> },
                    { title: '3D Printing Services', desc: 'FDM/SLA resin prints, enclosures & models', icon: <Sparkles className="w-4 h-4 text-[#B08D57]" /> },
                    { title: 'Prototype / Project Development & Training', desc: 'R&D prototype engineering & projects', icon: <Cpu className="w-4 h-4 text-[#5E6F52]" /> }
                  ].map((cat) => (
                    <button
                      key={cat.title}
                      type="button"
                      onClick={() => setProjectType(cat.title)}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        projectType === cat.title 
                          ? 'border-[#5E6F52] bg-[#5E6F52]/5 ring-2 ring-[#5E6F52]/20' 
                          : 'border-[#E6E4DF] bg-white hover:border-[#1F2933]'
                      }`}
                    >
                      <div className="mb-1.5">{cat.icon}</div>
                      <h4 className="font-serif font-bold text-xs text-[#1F2933] leading-snug">{cat.title}</h4>
                      <p className="text-[10px] text-[#667085] mt-0.5 leading-tight">{cat.desc}</p>
                    </button>
                  ))}
                </div>

                <div className="pt-4 flex justify-end">
                  <button 
                    onClick={() => setStep(2)}
                    className="btn-pill-primary text-xs sm:text-sm py-2.5 px-6"
                  >
                    <span>Next: Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Project Brief & File Upload */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-[#F8F7F4] px-3.5 py-2 rounded-xl border border-[#E6E4DF] text-xs">
                  <span className="text-[#667085]">Category Selected:</span>
                  <span className="font-semibold text-[#5E6F52]">{projectType}</span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1F2933] block mb-1">Project Title / Name</label>
                  <input 
                    type="text" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Smart Home Automation System"
                    className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl px-4 py-2.5 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1F2933] block mb-1">Customization Requirements</label>
                  <textarea 
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe custom sensors, additional relays, specific microcontroller preferences, app modifications, or custom enclosure dimensions..."
                    className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl px-4 py-2.5 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1F2933] block mb-1">Upload Diagram, CAD or Requirements PDF (Optional)</label>
                  <label className="w-full bg-[#F8F7F4] border border-dashed border-[#E6E4DF] hover:border-[#5E6F52] rounded-2xl p-4 flex items-center justify-center gap-2 text-xs font-medium text-[#1F2933] cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-[#5E6F52]" />
                    <span>{fileName ? `Attached: ${fileName}` : 'Upload JPG, PNG, STL, STEP, or PDF'}</span>
                    <input type="file" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>

                <div className="pt-4 flex justify-between">
                  <button 
                    onClick={() => setStep(1)}
                    className="btn-pill-secondary text-xs py-2.5 px-5"
                  >
                    Change Category
                  </button>
                  <button 
                    onClick={() => setStep(3)}
                    className="btn-pill-primary text-xs sm:text-sm py-2.5 px-6"
                  >
                    <span>Next: Timeline & Budget</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Budget & Submit */}
            {step === 3 && (
              <form onSubmit={handleComplete} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#1F2933] block mb-1">Estimated Target Budget</label>
                  <select 
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl px-4 py-2.5 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                  >
                    <option value="Under $50">Under $50 (Mini Projects / Components)</option>
                    <option value="$50 - $150">$50 - $150 (Custom Prototype / Mini IoT)</option>
                    <option value="$150 - $350">$150 - $350 (Full Engineering Project / Final Year)</option>
                    <option value="$350+">$350+ (Commercial Hardware Prototyping)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1F2933] block mb-1">Desired Completion Timeline</label>
                  <select 
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl px-4 py-2.5 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                  >
                    <option value="Urgent (3-5 Days)">Urgent (3-5 Days Express Manufacturing)</option>
                    <option value="Standard (1-2 Weeks)">Standard (1-2 Weeks)</option>
                    <option value="Flexible (2-4 Weeks)">Flexible (2-4 Weeks)</option>
                  </select>
                </div>

                <div className="bg-[#F8F7F4] p-3 rounded-xl border border-[#E6E4DF] text-[11px] text-[#667085]">
                  ✔ Includes free 3D design proof preview, schematics and firmware review before payment.
                </div>

                <div className="pt-4 flex justify-between">
                  <button 
                    type="button"
                    onClick={() => setStep(2)}
                    className="btn-pill-secondary text-xs py-2.5 px-5"
                  >
                    Back
                  </button>
                  <button 
                    type="submit"
                    className="btn-pill-accent text-xs sm:text-sm py-3 px-8 shadow-md"
                  >
                    <span>Submit Project Brief</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
