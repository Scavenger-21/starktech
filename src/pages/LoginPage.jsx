import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Lock, Mail, User as UserIcon, ArrowLeft, CheckSquare, Square, CheckCircle2, HelpCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, resetPassword, isAuthenticated } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot_password'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState(location.state?.authMessage || '');
  const [resetSent, setResetSent] = useState(false);

  // If redirected from another page, return there upon login; default to /categories
  const from = location.state?.from?.pathname || '/categories';

  // Automatically redirect if already authenticated (e.g. after OAuth redirect)
  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setIsLoading(true);

    if (mode === 'forgot_password') {
      try {
        const res = await resetPassword(email);
        if (res && res.success) {
          setResetSent(true);
          setInfoMessage('Password reset link sent! Check your email inbox to update your password.');
        } else {
          setError(res?.error || 'Failed to send password reset email. Please verify your email address.');
        }
      } catch (err) {
        console.error('[LoginPage] Reset password error:', err);
        setError('An unexpected error occurred while requesting password reset.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      const res = await login({ email, password, name }, mode);
      if (res && res.success) {
        if (res.requiresConfirmation) {
          setInfoMessage(res.message || 'Account created. Check your email to confirm your account before signing in.');
          setIsLoading(false);
          setMode('login');
        } else {
          setTimeout(() => {
            navigate(from, { replace: true });
          }, 300);
        }
      } else {
        setError(res?.error || 'Authentication failed. Please check your credentials.');
        setIsLoading(false);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setError('');
    setIsLoading(true);

    try {
      const res = await loginWithGoogle(from);
      if (res && !res.success) {
        setError(res.error || 'Google Sign-In failed. Please try again.');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('[LoginPage] Google Sign-In error:', err);
      setError('An unexpected error occurred during Google Sign-In.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white overflow-x-hidden">
      
      {/* =========================================================================
          LEFT SIDE: Premium Flat Vector Innovation Atelier Workbench Scene
          ========================================================================= */}
      <div className="w-full lg:w-1/2 lg:min-h-screen relative bg-[#DCE3D7] border-b lg:border-b-0 lg:border-r border-[#C8D3C3] flex flex-col justify-between gap-5 p-5 sm:p-6 lg:p-8 overflow-hidden">
        
        {/* Ambient Warm Backdrops */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-white/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-[#B08D57]/12 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header: Brand Identity & Return Link */}
        <div className="relative z-10 flex items-center justify-between shrink-0">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-black flex items-center justify-center border border-[#1F2933]/15 shadow-xs">
              <img src="/logo-square.png" alt="STARX LABS" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col justify-center">
              <span className="font-serif tracking-normal text-lg font-bold text-[#1F2933]">
                STARX LABS
              </span>
            </div>
          </Link>

          <Link 
            to="/" 
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2933] hover:text-[#4B5A41] bg-white/80 border border-[#C8D3C3] rounded-full px-3 py-1 shadow-2xs transition-all hover:border-[#1F2933]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center Illustration Area: Rich Detailed Atelier Workbench Scene */}
        <div className="relative z-10 my-auto flex flex-col items-center justify-center gap-4 w-full">
          
          <div className="w-full max-w-lg lg:max-w-xl max-h-[270px] sm:max-h-[300px] lg:max-h-[320px] relative flex items-center justify-center">
            
            {/* Detailed Flat Vector SVG Illustration */}
            <svg 
              viewBox="0 0 600 380" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg" 
              className="w-full h-full max-h-[270px] sm:max-h-[300px] lg:max-h-[320px] drop-shadow-sm"
            >
              {/* Soft Organic Backdrop Canvas & Subtle Grid Lines */}
              <rect x="20" y="20" width="560" height="340" rx="28" fill="#FFFFFF" fillOpacity="0.7" stroke="#E6E4DF" strokeWidth="1.5" />
              <path d="M480 180C480 270 400 320 280 320C160 320 80 270 80 170C80 80 170 40 300 40C430 40 480 90 480 180Z" fill="#E4E8E1" fillOpacity="0.65" />

              {/* Grid guide accents */}
              <line x1="60" y1="90" x2="540" y2="90" stroke="#E6E4DF" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
              <line x1="60" y1="170" x2="540" y2="170" stroke="#E6E4DF" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />

              {/* TOP FLOATING BADGES & IOT NODES */}
              {/* Badge 1: CAD / IoT Code Tag (Top Left) */}
              <g transform="translate(46, 45)">
                <rect x="0" y="0" width="122" height="28" rx="14" fill="#F8F7F4" stroke="#E6E4DF" strokeWidth="1.5" />
                <rect x="6" y="5" width="18" height="18" rx="5" fill="#5E6F52" />
                <text x="15" y="17" textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#FFFFFF">&lt;/&gt;</text>
                <text x="30" y="18" fontFamily="sans-serif" fontSize="10" fontWeight="600" fill="#1F2933">CAD &amp; Firmware</text>
              </g>

              {/* Badge 2: Smart IoT Signal Hub (Top Right) */}
              <g transform="translate(425, 45)">
                <rect x="0" y="0" width="125" height="28" rx="14" fill="#F8F7F4" stroke="#E6E4DF" strokeWidth="1.5" />
                <circle cx="15" cy="14" r="5" fill="#5E6F52" />
                <path d="M10 14 A 5 5 0 0 1 20 14" fill="none" stroke="#B08D57" strokeWidth="1.5" strokeLinecap="round" />
                <text x="28" y="18" fontFamily="sans-serif" fontSize="10" fontWeight="600" fill="#1F2933">Smart Home IoT</text>
              </g>

              {/* 3D Printer Status Pill (Top Center) */}
              <g transform="translate(230, 45)">
                <rect x="0" y="0" width="140" height="24" rx="12" fill="#F8F7F4" stroke="#E6E4DF" strokeWidth="1.5" />
                <circle cx="12" cy="12" r="3.5" fill="#B08D57" />
                <text x="22" y="16" fontFamily="sans-serif" fontSize="9" fontWeight="600" fill="#5E6F52">3D Print: 210°C • Active</text>
              </g>

              {/* MAIN WORKBENCH SURFACE */}
              <rect x="40" y="272" width="520" height="14" rx="7" fill="#1F2933" />
              <line x1="50" y1="279" x2="550" y2="279" stroke="#374754" strokeWidth="1.5" />
              {/* Desk Legs */}
              <rect x="65" y="286" width="16" height="54" rx="4" fill="#E6E4DF" />
              <rect x="519" y="286" width="16" height="54" rx="4" fill="#E6E4DF" />

              {/* 1. 3D PRINTER (Left Side: x=55 to 155) */}
              <g id="detailed-3d-printer">
                {/* Frame Structure */}
                <rect x="60" y="145" width="95" height="127" rx="8" fill="#F8F7F4" stroke="#1F2933" strokeWidth="3" />
                <rect x="70" y="155" width="75" height="102" rx="4" fill="#E4E8E1" />
                {/* Filament Spool on top */}
                <circle cx="107" cy="130" r="16" fill="#B08D57" stroke="#1F2933" strokeWidth="2.5" />
                <circle cx="107" cy="130" r="6" fill="#F8F7F4" />
                <path d="M107 146 L107 180" stroke="#B08D57" strokeWidth="2" />
                {/* Z-Axis Dual Rods */}
                <line x1="78" y1="155" x2="78" y2="257" stroke="#1F2933" strokeWidth="2" />
                <line x1="137" y1="155" x2="137" y2="257" stroke="#1F2933" strokeWidth="2" />
                {/* Extruder Carriage & Heat Block */}
                <rect x="94" y="180" width="26" height="20" rx="4" fill="#5E6F52" />
                <rect x="100" y="200" width="14" height="6" fill="#1F2933" />
                <path d="M104 206 L107 212 L110 206 Z" fill="#B08D57" />
                {/* Heated Bed */}
                <rect x="72" y="242" width="71" height="8" rx="2" fill="#1F2933" />
                {/* Printed Lithophane Lamp / Hex Enclosure Part */}
                <path d="M98 242 L107 214 L116 242 Z" fill="#B08D57" stroke="#1F2933" strokeWidth="1.5" />
                {/* LCD Status Screen */}
                <rect x="75" y="254" width="30" height="7" rx="2" fill="#5E6F52" />
                <circle cx="132" cy="257" r="3" fill="#B08D57" />
              </g>

              {/* 2. LAPTOP / CAD WORKSTATION (Center-Left: x=175 to 275) */}
              <g id="cad-laptop">
                {/* Open Screen Base */}
                <path d="M175 272 L275 272 L270 274 L180 274 Z" fill="#1F2933" />
                {/* Display Shell */}
                <rect x="180" y="188" width="90" height="84" rx="6" fill="#1F2933" />
                {/* Display Screen */}
                <rect x="184" y="192" width="82" height="76" rx="4" fill="#5E6F52" />
                {/* CAD UI Window Layout */}
                <rect x="188" y="196" width="74" height="10" rx="2" fill="#1F2933" opacity="0.6" />
                <circle cx="193" cy="201" r="2" fill="#B08D57" />
                <circle cx="199" cy="201" r="2" fill="#F8F7F4" />
                {/* 3D Wireframe Mesh Model inside CAD viewport */}
                <path d="M210 242 L225 220 L240 242 L225 252 Z" fill="none" stroke="#B08D57" strokeWidth="1.5" />
                <line x1="225" y1="220" x2="225" y2="252" stroke="#B08D57" strokeWidth="1" />
                {/* Telemetry Chart on screen */}
                <path d="M188 260 L200 255 L212 258 L225 248 L238 253 L255 245" fill="none" stroke="#F8F7F4" strokeWidth="1.5" strokeLinecap="round" />
              </g>

              {/* 3. MAKER / ENGINEER CHARACTER (Center: x=275 to 345) */}
              <g id="atelier-maker">
                {/* Apron / Torso */}
                <path d="M280 272 C280 215, 345 215, 345 272 Z" fill="#5E6F52" />
                <path d="M298 228 L327 228 L322 272 L303 272 Z" fill="#1F2933" opacity="0.85" />
                {/* Head & Neck */}
                <rect x="304" y="176" width="17" height="16" rx="4" fill="#E6E4DF" />
                <circle cx="312" cy="156" r="26" fill="#E6E4DF" />
                {/* Hair */}
                <path d="M290 150C290 134 302 126 318 126C334 126 340 137 340 150C328 147 308 147 290 150Z" fill="#1F2933" />
                {/* Round Glasses */}
                <circle cx="304" cy="156" r="5.5" fill="#1F2933" />
                <circle cx="320" cy="156" r="5.5" fill="#1F2933" />
                <line x1="309.5" y1="156" x2="314.5" y2="156" stroke="#1F2933" strokeWidth="2" />
                {/* Hands holding precision tool */}
                <path d="M285 245 L308 266 L332 266" stroke="#5E6F52" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="322" y1="262" x2="350" y2="252" stroke="#B08D57" strokeWidth="3" strokeLinecap="round" />
              </g>

              {/* 4. SMART DOOR LOCK & HOME AUTOMATION HUB (Center-Right: x=350 to 415) */}
              <g id="smart-lock-hub">
                {/* Keypad Body */}
                <rect x="355" y="165" width="34" height="65" rx="8" fill="#1F2933" stroke="#E6E4DF" strokeWidth="2" />
                {/* Keypad Lock Lens */}
                <circle cx="372" cy="180" r="7" fill="#F8F7F4" stroke="#5E6F52" strokeWidth="2.5" />
                <path d="M370 180 L374 180" stroke="#B08D57" strokeWidth="2" />
                {/* Keypad Grid Buttons */}
                <rect x="362" y="195" width="5" height="5" rx="1" fill="#5E6F52" />
                <rect x="370" y="195" width="5" height="5" rx="1" fill="#5E6F52" />
                <rect x="378" y="195" width="5" height="5" rx="1" fill="#5E6F52" />
                <rect x="362" y="203" width="5" height="5" rx="1" fill="#5E6F52" />
                <rect x="370" y="203" width="5" height="5" rx="1" fill="#B08D57" />
                <rect x="378" y="203" width="5" height="5" rx="1" fill="#5E6F52" />
                {/* Smart Thermostat Hub */}
                <rect x="395" y="190" width="28" height="38" rx="6" fill="#F8F7F4" stroke="#5E6F52" strokeWidth="2" />
                <circle cx="409" cy="204" r="8" fill="#5E6F52" />
                <text x="409" y="207" textAnchor="middle" fontFamily="sans-serif" fontSize="7" fontWeight="bold" fill="#F8F7F4">24°</text>
              </g>

              {/* 5. ESP32 MICROCONTROLLER & SENSOR BREADBOARD (Right: x=430 to 520) */}
              <g id="esp32-breadboard">
                {/* ESP32 Board */}
                <rect x="430" y="232" width="48" height="32" rx="5" fill="#5E6F52" stroke="#1F2933" strokeWidth="2" />
                <rect x="444" y="238" width="20" height="20" rx="3" fill="#1F2933" />
                <line x1="434" y1="230" x2="434" y2="266" stroke="#B08D57" strokeWidth="2" strokeDasharray="3 3" />
                <line x1="474" y1="230" x2="474" y2="266" stroke="#B08D57" strokeWidth="2" strokeDasharray="3 3" />
                <circle cx="468" cy="240" r="2" fill="#B08D57" />
                
                {/* Breadboard */}
                <rect x="484" y="235" width="56" height="30" rx="4" fill="#F8F7F4" stroke="#E6E4DF" strokeWidth="2" />
                {/* Ultrasonic Sensor (Dual Cylinders) */}
                <circle cx="498" cy="248" r="6" fill="#E6E4DF" stroke="#1F2933" strokeWidth="2" />
                <circle cx="498" cy="248" r="2.5" fill="#1F2933" />
                <circle cx="516" cy="248" r="6" fill="#E6E4DF" stroke="#1F2933" strokeWidth="2" />
                <circle cx="516" cy="248" r="2.5" fill="#1F2933" />

                {/* Curved Wires */}
                <path d="M448 232 Q 460 215, 492 235" fill="none" stroke="#5E6F52" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M464 232 Q 478 210, 510 235" fill="none" stroke="#B08D57" strokeWidth="2.5" strokeLinecap="round" />
              </g>

              {/* 6. ROBOTICS CAR CHASSIS & MULTIMETER TOOL (Foreground: x=380 to 540) */}
              <g id="robot-car-and-tools">
                {/* Robotic Rover Base */}
                <rect x="475" y="260" width="50" height="12" rx="4" fill="#1F2933" />
                {/* Rover Wheels */}
                <rect x="470" y="266" width="12" height="10" rx="3" fill="#5E6F52" />
                <rect x="518" y="266" width="12" height="10" rx="3" fill="#5E6F52" />
                <circle cx="500" cy="260" r="4" fill="#B08D57" />

                {/* Digital Multimeter */}
                <rect x="380" y="254" width="22" height="18" rx="3" fill="#B08D57" stroke="#1F2933" strokeWidth="1.5" />
                <rect x="384" y="257" width="14" height="5" rx="1" fill="#F8F7F4" />
                <circle cx="391" cy="266" r="2" fill="#1F2933" />
              </g>

            </svg>

          </div>

          {/* Headline Under Illustration */}
          <div className="text-center space-y-2 max-w-md px-2">
            <h2 className="text-xl sm:text-2xl font-serif text-[#1F2933] leading-[1.28] tracking-normal">
              Engineering Smart Solutions <br />
              <span className="italic text-[#4B5A41]">for a Better Tomorrow.</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-[#374754] font-medium leading-relaxed tracking-normal">
              <span className="inline-block">IoT Systems</span> •{' '}
              <span className="inline-block">Home Automation</span> •{' '}
              <span className="inline-block">Safety Solutions</span> •{' '}
              <span className="inline-block">3D Printing</span> •{' '}
              <span className="inline-block">Custom Engineering</span>
            </p>
          </div>

        </div>

        {/* Bottom Atelier Footer Note */}
        <div className="relative z-10 text-center shrink-0 pt-2">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#4B5A41]">
            STARX LABS
          </p>
        </div>

      </div>

      {/* =========================================================================
          RIGHT SIDE: Responsive Form Container
          ========================================================================= */}
      <div className="w-full lg:w-1/2 lg:min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 relative">
        
        <div className="max-w-md w-full my-auto shrink-0">
          
          {/* Main Compact Rounded Form Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#E6E4DF] shadow-soft relative transition-all duration-300">
            
            {/* Card Brand Header */}
            <div className="text-center mb-3">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-black flex items-center justify-center mx-auto mb-1.5 shadow-xs border border-[#1F2933]/15">
                <img src="/logo-square.png" alt="STARX LABS" className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col items-center">
                <span className="font-serif tracking-normal text-base font-bold text-[#1F2933]">
                  STARX LABS
                </span>
              </div>
            </div>

            {/* Login / Sign Up Pill Tab Toggle */}
            {mode !== 'forgot_password' && (
              <div className="flex bg-[#F8F7F4] border border-[#E6E4DF] p-1 rounded-xl mb-3">
                <button 
                  type="button" 
                  onClick={() => { setMode('login'); setError(''); setInfoMessage(''); setResetSent(false); }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'login' 
                      ? 'bg-[#1F2933] text-white shadow-xs' 
                      : 'text-[#667085] hover:text-[#1F2933]'
                  }`}
                >
                  Sign In
                </button>
                <button 
                  type="button" 
                  onClick={() => { setMode('signup'); setError(''); setInfoMessage(''); setResetSent(false); }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'signup' 
                      ? 'bg-[#1F2933] text-white shadow-xs' 
                      : 'text-[#667085] hover:text-[#1F2933]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {/* Subtitle */}
            <div className="text-center mb-3">
              <p className="text-xs text-[#667085]">
                {mode === 'login' 
                  ? 'Sign in to access your STARX LABS workspace & orders.' 
                  : mode === 'signup'
                  ? 'Join STARX LABS to manage custom builds & track projects.'
                  : 'Reset your STARX LABS account password'}
              </p>
            </div>

            {/* Google OAuth Notice for Forgot Password */}
            {mode === 'forgot_password' && (
              <div className="mb-3 p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-start gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  <span className="font-semibold">Signing in with Google?</span> Google OAuth users do not require a separate password. Use <strong>"Continue with Google"</strong> below to sign in directly.
                </p>
              </div>
            )}

            {/* Info / Confirmation Success Message */}
            {infoMessage && (
              <div className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="leading-snug">{infoMessage}</p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            {/* Form Fields */}
            {mode === 'forgot_password' && resetSent ? (
              /* State 4: Reset email sent confirmation */
              <div className="py-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                  <Mail className="w-6 h-6" />
                </div>
                <h4 className="font-serif font-bold text-sm text-[#1F2933]">
                  Password Reset Link Sent!
                </h4>
                <p className="text-xs text-[#667085] leading-relaxed">
                  We have sent a recovery email to <strong className="text-[#1F2933]">{email}</strong>. Please click the reset link inside the email to set a new password.
                </p>
                <button
                  type="button"
                  onClick={() => { setMode('login'); setResetSent(false); setError(''); setInfoMessage(''); }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1F2933] text-white font-semibold text-xs hover:bg-[#5E6F52] transition-all cursor-pointer shadow-xs mt-2"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                
                {/* Full Name (Sign Up only) */}
                {mode === 'signup' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1F2933] mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input 
                        type="text" 
                        required
                        disabled={isLoading}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Sanjana Padayatchi"
                        className="w-full pl-9 pr-3.5 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all disabled:opacity-60"
                      />
                    </div>
                  </div>
                )}

                {/* Email Address */}
                <div>
                  <label className="block text-[11px] font-semibold text-[#1F2933] mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input 
                      type="email" 
                      required
                      disabled={isLoading}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Password (Login & Signup only) */}
                {mode !== 'forgot_password' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1F2933] mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input 
                        type={showPassword ? 'text' : 'password'} 
                        required
                        disabled={isLoading}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-11 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all disabled:opacity-60"
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#667085] hover:text-[#1F2933] transition-colors p-1.5"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Remember Me & Forgot Password Row */}
                {mode === 'login' && (
                  <div className="flex items-center justify-between pt-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setRememberMe(!rememberMe)}
                      className="flex items-center gap-1.5 text-[#667085] hover:text-[#1F2933] transition-colors cursor-pointer select-none"
                    >
                      {rememberMe ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[#5E6F52]" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-[#E6E4DF]" />
                      )}
                      <span className="text-[11px]">Remember me</span>
                    </button>

                    <button 
                      type="button"
                      onClick={() => { setMode('forgot_password'); setError(''); setInfoMessage(''); setResetSent(false); }}
                      className="text-[11px] font-semibold text-[#5E6F52] hover:text-[#4B5A41] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {/* Primary Submit Button */}
                <button 
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-5 rounded-xl bg-[#1F2933] text-white font-semibold text-xs sm:text-sm hover:bg-[#5E6F52] active:scale-[0.99] transition-all duration-200 shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-1"
                >
                  {isLoading ? (
                    <span>
                      {mode === 'forgot_password' ? 'Sending Reset Email...' : 'Authenticating...'}
                    </span>
                  ) : (
                    <>
                      <span>
                        {mode === 'login' 
                          ? 'Sign In' 
                          : mode === 'signup' 
                          ? 'Create Account' 
                          : 'Send Reset Email'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Social Separator */}
            <div className="relative my-3 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E6E4DF]" />
              </div>
              <span className="relative bg-white px-2.5 text-[11px] text-[#667085]">
                or continue with
              </span>
            </div>

            {/* Google Sign In Button */}
            <button 
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2.5 border border-[#E6E4DF] bg-[#F8F7F4] hover:bg-white hover:border-[#1F2933] rounded-xl py-2.5 px-4 text-xs font-semibold text-[#1F2933] transition-all cursor-pointer shadow-2xs"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path 
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" 
                  fill="#4285F4"
                />
                <path 
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" 
                  fill="#34A853"
                />
                <path 
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" 
                  fill="#FBBC05"
                />
                <path 
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" 
                  fill="#EA4335"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Small Toggle Link */}
            <div className="text-center pt-3 mt-3 border-t border-[#E6E4DF]">
              {mode === 'login' ? (
                <p className="text-xs text-[#667085]">
                  Don't have an account?{' '}
                  <button 
                    type="button"
                    onClick={() => { setMode('signup'); setError(''); setInfoMessage(''); setResetSent(false); }}
                    className="font-bold text-[#5E6F52] hover:text-[#4B5A41] hover:underline cursor-pointer"
                  >
                    Create one
                  </button>
                </p>
              ) : mode === 'signup' ? (
                <p className="text-xs text-[#667085]">
                  Already have an account?{' '}
                  <button 
                    type="button"
                    onClick={() => { setMode('login'); setError(''); setInfoMessage(''); setResetSent(false); }}
                    className="font-bold text-[#5E6F52] hover:text-[#4B5A41] hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              ) : (
                <p className="text-xs text-[#667085]">
                  Remember your password?{' '}
                  <button 
                    type="button"
                    onClick={() => { setMode('login'); setError(''); setInfoMessage(''); setResetSent(false); }}
                    className="font-bold text-[#5E6F52] hover:text-[#4B5A41] hover:underline cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </p>
              )}
            </div>

          </div>

          {/* Legal Text */}
          <div className="text-center mt-3">
            <p className="text-[10px] text-[#667085] leading-normal">
              By signing in, you agree to STARX LABS's{' '}
              <a href="#terms" onClick={(e) => e.preventDefault()} className="font-semibold text-[#1F2933] hover:underline">
                Terms of Service
              </a>
              {' '}and{' '}
              <a href="#privacy" onClick={(e) => e.preventDefault()} className="font-semibold text-[#1F2933] hover:underline">
                Privacy Policy
              </a>.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
