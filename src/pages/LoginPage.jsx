import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, ShieldCheck, User as UserIcon, Lock, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // If already authenticated, allow direct redirect to dashboard
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = login({ email, password, name }, mode);
      if (res && res.success) {
        setTimeout(() => {
          navigate(from, { replace: true });
        }, 500);
      } else {
        setError(res?.error || 'Authentication failed. Please check your credentials.');
        setIsLoading(false);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider) => {
    setIsLoading(true);
    // Simulate social login with realistic sample name & email
    const providerName = provider === 'Google' ? 'Sanjana Padayatchi' : 'Alex Mercer';
    const providerEmail = provider === 'Google' ? 'sanjana@example.com' : 'alex@outlook.com';

    login({
      name: providerName,
      email: providerEmail,
      password: 'social-auth-token'
    }, 'login');

    setTimeout(() => {
      navigate(from, { replace: true });
    }, 600);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white">
      
      {/* =========================================================================
          LEFT SIDE: ~48-50% Dark Cinematic Engineering Workspace Visual
          ========================================================================= */}
      <div className="lg:w-[48%] relative min-h-[380px] lg:min-h-screen bg-[#141A21] flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden text-white">
        
        {/* Background Workshop Image & Cinematic Gradient Overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1600&auto=format&fit=crop" 
            alt="Stark Tech Engineering Workshop" 
            className="w-full h-full object-cover object-center opacity-30 mix-blend-luminosity scale-105"
          />
          {/* Rich Dark Vignette Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#141A21] via-[#141A21]/75 to-[#141A21]/85" />
          <div className="absolute inset-0 bg-radial-at-c from-transparent via-[#141A21]/50 to-[#141A21]" />
          
          {/* Subtle Ambient Glows */}
          <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-[#5E6F52]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-[#B08D57]/15 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Top Header: STARK TECH Brand Identity */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            {/* Minimal Geometric Emblem */}
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md text-white flex items-center justify-center font-serif text-xl font-bold group-hover:bg-[#5E6F52] group-hover:border-[#5E6F52] transition-all duration-300 shadow-sm">
              S
            </div>
            <div className="flex flex-col">
              <span className="font-serif tracking-tight text-xl font-bold text-white leading-tight">
                STARK TECH
              </span>
              <span className="text-[10px] tracking-widest uppercase font-medium text-[#B08D57] -mt-0.5">
                INNOVATION ATELIER
              </span>
            </div>
          </Link>

          {/* Quick Back to Site */}
          <Link 
            to="/" 
            className="inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-white bg-white/5 border border-white/10 rounded-full px-3.5 py-1.5 transition-all hover:bg-white/10"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Bottom Hero Copy: Engineering Smart Solutions */}
        <div className="relative z-10 mt-16 lg:mt-0 space-y-4 max-w-lg">
          <div className="space-y-1">
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-normal text-white leading-[1.14] tracking-tight">
              Engineering Smart Solutions
            </h2>
            <p className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif italic text-[#8FA87B] leading-[1.14] tracking-tight">
              for a Better Tomorrow.
            </p>
          </div>

          <div className="pt-2 flex items-center gap-2 text-xs sm:text-sm text-white/70 font-light flex-wrap">
            <span>IoT Systems</span>
            <span className="text-[#8FA87B] font-bold">•</span>
            <span>Home Automation</span>
            <span className="text-[#8FA87B] font-bold">•</span>
            <span>Safety Solutions</span>
            <span className="text-[#8FA87B] font-bold">•</span>
            <span>3D Printing</span>
            <span className="text-[#8FA87B] font-bold">•</span>
            <span>Custom Engineering</span>
          </div>
        </div>

      </div>

      {/* =========================================================================
          RIGHT SIDE: ~50-52% Warm Ivory / Cream with Centered Login Card
          ========================================================================= */}
      <div className="lg:w-[52%] flex items-center justify-center p-6 sm:p-10 lg:p-16 relative">
        
        <div className="max-w-md w-full my-auto">
          
          {/* Main Card Container */}
          <div className="bg-white rounded-[28px] p-7 sm:p-10 border border-[#E6E4DF] shadow-soft relative animate-in fade-in-50 zoom-in-98 duration-300">
            
            {/* Card Branding */}
            <div className="text-center mb-6">
              <div className="w-11 h-11 rounded-2xl bg-[#1F2933] text-white flex items-center justify-center font-serif text-lg font-bold mx-auto mb-3 shadow-xs">
                S
              </div>
              <div className="flex flex-col items-center">
                <span className="font-serif tracking-tight text-lg font-bold text-[#1F2933]">
                  STARK TECH
                </span>
                <span className="text-[9px] tracking-widest uppercase font-medium text-[#5E6F52] -mt-0.5">
                  INNOVATION ATELIER
                </span>
              </div>
            </div>

            {/* Heading & Subtitle */}
            <div className="text-center mb-6 space-y-1">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933]">
                {mode === 'login' ? 'Welcome back' : 'Create an Account'}
              </h1>
              <p className="text-xs sm:text-sm text-[#667085]">
                {mode === 'login' 
                  ? 'Sign in to continue to your Stark Tech workspace.' 
                  : 'Join the Stark Tech atelier to track orders and builds.'}
              </p>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Full Name for Signup */}
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[#1F2933] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text" 
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full pl-10 pr-4 py-3 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all"
                    />
                  </div>
                </div>
              )}

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Password with Show/Hide Toggle */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#1F2933]">
                    Password
                  </label>
                  {mode === 'login' && (
                    <a 
                      href="#forgot-password" 
                      onClick={(e) => { e.preventDefault(); alert('Password reset link will be sent to your email.'); }}
                      className="text-xs font-semibold text-[#5E6F52] hover:text-[#4B5A41] hover:underline"
                    >
                      Forgot password?
                    </a>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-11 py-3 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1F2933] transition-colors p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Primary Submit Button */}
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-6 rounded-xl bg-[#1F2933] text-white font-semibold text-xs sm:text-sm hover:bg-[#5E6F52] active:scale-[0.99] transition-all duration-200 shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2"
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Social Login Separator */}
            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E6E4DF]" />
              </div>
              <span className="relative bg-white px-3 text-xs text-[#667085]">
                or continue with
              </span>
            </div>

            {/* Stacked Full-Width Social Buttons (NOT side-by-side) */}
            <div className="space-y-3">
              
              {/* Google Button */}
              <button 
                type="button"
                onClick={() => handleSocialLogin('Google')}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-3 border border-[#E6E4DF] bg-[#F8F7F4] hover:bg-white hover:border-[#1F2933] rounded-xl py-3 px-4 text-xs sm:text-sm font-semibold text-[#1F2933] transition-all cursor-pointer shadow-2xs"
              >
                {/* Official Google G Logo SVG */}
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

              {/* Microsoft Button */}
              <button 
                type="button"
                onClick={() => handleSocialLogin('Microsoft')}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-3 border border-[#E6E4DF] bg-[#F8F7F4] hover:bg-white hover:border-[#1F2933] rounded-xl py-3 px-4 text-xs sm:text-sm font-semibold text-[#1F2933] transition-all cursor-pointer shadow-2xs"
              >
                {/* Official Microsoft 4-Color Grid SVG */}
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 23 23">
                  <path d="M0 0h11v11H0z" fill="#F25022"/>
                  <path d="M12 0h11v11H12z" fill="#7FBA00"/>
                  <path d="M0 12h11v11H0z" fill="#00A4EF"/>
                  <path d="M12 12h11v11H12z" fill="#FFB900"/>
                </svg>
                <span>Continue with Microsoft</span>
              </button>

            </div>

            {/* Account Creation Toggle */}
            <div className="text-center pt-6 mt-2 border-t border-[#E6E4DF]">
              {mode === 'login' ? (
                <p className="text-xs sm:text-sm text-[#667085]">
                  Don't have an account?{' '}
                  <button 
                    type="button"
                    onClick={() => { setMode('signup'); setError(''); }}
                    className="font-bold text-[#5E6F52] hover:text-[#4B5A41] hover:underline cursor-pointer"
                  >
                    Create one
                  </button>
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-[#667085]">
                  Already have an account?{' '}
                  <button 
                    type="button"
                    onClick={() => { setMode('login'); setError(''); }}
                    className="font-bold text-[#5E6F52] hover:text-[#4B5A41] hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>

          </div>

          {/* Legal Text (Outside & below the card) */}
          <div className="text-center mt-6">
            <p className="text-[11px] text-[#667085] leading-relaxed">
              By signing in, you agree to Stark Tech's{' '}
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
