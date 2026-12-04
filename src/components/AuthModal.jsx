import React, { useState } from 'react';
import { X, Lock, Mail, ArrowRight, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const { login, loginWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setIsLoading(true);

    try {
      const res = await login({ email, password, name }, activeTab);
      if (res && res.success) {
        if (res.requiresConfirmation) {
          setInfoMessage(res.message || 'Account created! Please check your email to confirm your account.');
          setIsLoading(false);
        } else {
          setSubmitted(true);
          setTimeout(() => {
            setSubmitted(false);
            setIsLoading(false);
            onClose();
            if (onSuccess) {
              onSuccess();
            }
          }, 800);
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
    setInfoMessage('');
    setIsLoading(true);

    try {
      const res = await loginWithGoogle('/categories');
      if (res && !res.success) {
        setError(res.error || 'Google Sign-In failed. Please try again.');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('[AuthModal] Google Sign-In error:', err);
      setError('An unexpected error occurred during Google Sign-In.');
      setIsLoading(false);
    }
  };

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setError('');
    setInfoMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] max-w-md w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative animate-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#1F2933] text-white flex items-center justify-center font-serif text-xl font-bold mx-auto mb-3 shadow-sm">
            S
          </div>
          <h3 className="font-serif text-2xl font-bold text-[#1F2933]">
            {activeTab === 'login' ? 'Welcome Back' : 'Create Account'}
          </h3>
          <p className="text-xs text-[#667085] mt-1">
            {activeTab === 'login' 
              ? 'Sign in to manage your custom builds & orders' 
              : 'Join STARX LABS'}
          </p>
        </div>

        {/* Login / Signup Tabs */}
        <div className="flex bg-[#F8F7F4] p-1 rounded-full border border-[#E6E4DF] mb-6">
          <button 
            type="button"
            disabled={isLoading}
            onClick={() => handleTabSwitch('login')}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              activeTab === 'login' 
                ? 'bg-white text-[#1F2933] shadow-xs' 
                : 'text-[#667085] hover:text-[#1F2933]'
            }`}
          >
            Login
          </button>
          <button 
            type="button"
            disabled={isLoading}
            onClick={() => handleTabSwitch('signup')}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              activeTab === 'signup' 
                ? 'bg-white text-[#1F2933] shadow-xs' 
                : 'text-[#667085] hover:text-[#1F2933]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 text-xs font-medium">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 bg-[#5E6F52]/10 border border-[#5E6F52]/30 text-[#5E6F52] rounded-xl p-3 text-xs font-medium">
            {infoMessage}
          </div>
        )}

        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="font-serif font-bold text-lg text-[#1F2933]">
              {activeTab === 'login' ? 'Successfully Signed In!' : 'Account Created!'}
            </h4>
            <p className="text-xs text-[#667085]">Redirecting to your atelier dashboard...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {activeTab === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[#1F2933] mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#667085] absolute left-3.5 top-3" />
                    <input 
                      type="text" 
                      required
                      disabled={isLoading}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52] disabled:opacity-60"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#667085] absolute left-3.5 top-3" />
                  <input 
                    type="email" 
                    required
                    disabled={isLoading}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52] disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667085] absolute left-3.5 top-3" />
                  <input 
                    type="password" 
                    required
                    disabled={isLoading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52] disabled:opacity-60"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={isLoading}
                className="w-full btn-pill-primary justify-center py-3 text-xs mt-2 disabled:opacity-50"
              >
                <span>
                  {isLoading 
                    ? 'Authenticating...' 
                    : (activeTab === 'login' ? 'Sign In' : 'Create Atelier Account')}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="relative my-3 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E6E4DF]" />
              </div>
              <span className="relative bg-white px-2 text-[11px] text-[#667085]">
                or continue with
              </span>
            </div>

            <button 
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2.5 border border-[#E6E4DF] bg-[#F8F7F4] hover:bg-white hover:border-[#1F2933] rounded-xl py-2.5 px-4 text-xs font-semibold text-[#1F2933] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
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
          </div>
        )}

      </div>
    </div>
  );
}
