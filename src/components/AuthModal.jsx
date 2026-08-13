import React, { useState } from 'react';
import { X, Lock, Mail, ArrowRight, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const { login } = useAuth();
  const [activeTab, setActiveTab] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    
    // Execute real context authentication
    login({ email, password, name }, activeTab);

    setTimeout(() => {
      setSubmitted(false);
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] max-w-md w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative animate-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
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
              : 'Join Stark Tech Innovation Atelier'}
          </p>
        </div>

        {/* Login / Signup Tabs */}
        <div className="flex bg-[#F8F7F4] p-1 rounded-full border border-[#E6E4DF] mb-6">
          <button 
            type="button"
            onClick={() => setActiveTab('login')}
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
            onClick={() => setActiveTab('signup')}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              activeTab === 'signup' 
                ? 'bg-white text-[#1F2933] shadow-xs' 
                : 'text-[#667085] hover:text-[#1F2933]'
            }`}
          >
            Sign Up
          </button>
        </div>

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
          <form onSubmit={handleSubmit} className="space-y-4">
            {activeTab === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#667085] absolute left-3.5 top-3" />
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full btn-pill-primary justify-center py-3 text-xs mt-2"
            >
              <span>{activeTab === 'login' ? 'Sign In' : 'Create Atelier Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
