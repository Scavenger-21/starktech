import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { updatePassword, user } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkRecoverySession() {
      try {
        // Check hash parameters or active recovery session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.warn('[ResetPasswordPage] Session error:', sessionError);
        }

        if (isMounted) {
          if (session) {
            setHasValidSession(true);
          } else {
            // Give a slight delay in case hash token is still being processed by Supabase auth listener
            setTimeout(async () => {
              const { data: { session: retrySession } } = await supabase.auth.getSession();
              if (isMounted) {
                setHasValidSession(Boolean(retrySession));
                setIsCheckingSession(false);
              }
            }, 1000);
            return;
          }
          setIsCheckingSession(false);
        }
      } catch (err) {
        console.error('[ResetPasswordPage] Session check error:', err);
        if (isMounted) {
          setHasValidSession(false);
          setIsCheckingSession(false);
        }
      }
    }

    checkRecoverySession();

    // Listen specifically for PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        if (isMounted && session) {
          setHasValidSession(true);
          setIsCheckingSession(false);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please enter the same password in both fields.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await updatePassword(password);
      if (res && res.success) {
        setIsSuccess(true);
      } else {
        setError(res?.error || 'Failed to update password. Your reset link may have expired.');
      }
    } catch (err) {
      console.error('[ResetPasswordPage] Update password error:', err);
      setError('An unexpected error occurred. Please try requesting a new password reset link.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F8F7F4] text-[#1F2933] font-sans p-4 sm:p-6 selection:bg-[#5E6F52] selection:text-white">
      
      {/* Background ambient lighting */}
      <div className="fixed top-1/4 left-1/3 w-96 h-96 bg-[#5E6F52]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/3 w-96 h-96 bg-[#B08D57]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-md w-full relative z-10">
        
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 group mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#1F2933] text-white flex items-center justify-center font-serif text-xl font-bold group-hover:bg-[#5E6F52] transition-colors shadow-xs">
              S
            </div>
            <span className="font-serif tracking-tight text-xl font-bold text-[#1F2933]">
              STARK TECH
            </span>
          </Link>
          <h1 className="font-serif text-2xl font-bold text-[#1F2933]">
            {isSuccess ? 'Password Updated' : 'Reset Your Password'}
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            {isSuccess 
              ? 'Your account password has been successfully changed.' 
              : 'Enter a new password below to secure your Stark Tech account.'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E4DF] shadow-xl relative">
          
          {isCheckingSession ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#5E6F52] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-medium text-[#667085]">Verifying password recovery session...</p>
            </div>
          ) : isSuccess ? (
            /* State 9: Password updated successfully */
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-lg text-[#1F2933]">
                  All Set!
                </h3>
                <p className="text-xs text-[#667085]">
                  Your new password is now active. You can sign in using your updated credentials.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full py-3 px-5 rounded-xl bg-[#1F2933] text-white font-semibold text-xs hover:bg-[#5E6F52] transition-all duration-200 shadow-xs flex items-center justify-center gap-2 cursor-pointer mt-4"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : !hasValidSession ? (
            /* State 10: Invalid/expired reset link */
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif font-bold text-lg text-[#1F2933]">
                  Invalid or Expired Link
                </h3>
                <p className="text-xs text-[#667085] leading-relaxed">
                  This password reset link is invalid or has expired. Password reset links can only be used once.
                </p>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1F2933] text-white font-semibold text-xs hover:bg-[#5E6F52] transition-all cursor-pointer shadow-xs flex items-center justify-center gap-2"
                >
                  <span>Request New Reset Link</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/"
                  className="block text-xs font-semibold text-[#667085] hover:text-[#1F2933] transition-colors py-1"
                >
                  Return to Home
                </Link>
              </div>
            </div>
          ) : (
            /* States 7 & 8: Password update form */
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              {/* New Password */}
              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={isLoading}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password (min. 6 chars)"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1F2933] transition-colors p-1"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={isLoading}
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl text-xs text-[#1F2933] placeholder:text-[#667085]/60 focus:outline-none focus:border-[#5E6F52] focus:bg-white transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-5 rounded-xl bg-[#1F2933] text-white font-semibold text-xs hover:bg-[#5E6F52] active:scale-[0.99] transition-all duration-200 shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2"
              >
                {isLoading ? (
                  <span>Updating Password...</span>
                ) : (
                  <>
                    <span>Update Password</span>
                    <ShieldCheck className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

        </div>

        {/* Bottom return link */}
        <div className="text-center mt-4">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#667085] hover:text-[#1F2933] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Sign In</span>
          </Link>
        </div>

      </div>

    </div>
  );
}
