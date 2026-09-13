import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAdmin } from '../../context/AdminContext';

export default function AdminResetPasswordPage() {
  const navigate = useNavigate();
  const { updatePassword } = useAdmin();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkRecoverySession() {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.warn('[AdminResetPasswordPage] Session error:', sessionError);
        }

        if (isMounted) {
          if (session) {
            setHasValidSession(true);
          } else {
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
        console.error('[AdminResetPasswordPage] Session check error:', err);
        if (isMounted) {
          setHasValidSession(false);
          setIsCheckingSession(false);
        }
      }
    }

    checkRecoverySession();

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
      setError('Passwords do not match. Please re-enter your password.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await updatePassword(password);
      if (res && res.success) {
        setIsSuccess(true);
      } else {
        setError(res?.error || 'Failed to update password. Your reset link may have expired.');
      }
    } catch (err) {
      console.error('[AdminResetPasswordPage] Update password error:', err);
      setError('An unexpected error occurred. Please try requesting a new password reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F4] flex items-center justify-center px-4">
      {/* Background subtle dot pattern */}
      <div
        className="fixed inset-0 opacity-[0.025]"
        style={{
          backgroundImage: `radial-gradient(#172330 1px, transparent 1px)`,
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#172330] flex items-center justify-center mb-4 shadow-lg shadow-[#172330]/10">
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#172330] tracking-tight">Stark Tech</h1>
          <p className="text-sm text-[#6F7658] font-semibold tracking-widest uppercase mt-1">Admin Password Recovery</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-[#E8E6E0] p-8 shadow-sm" style={{ boxShadow: '0 10px 30px -5px rgba(31,41,51,0.06), 0 0 1px 1px rgba(230,228,223,0.7)' }}>
          {isCheckingSession ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-[#E8E6E0] border-t-[#6F7658] rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#6B7280]">Verifying password recovery session…</p>
            </div>
          ) : isSuccess ? (
            /* State 9: Password successfully updated */
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#172330]">Password Updated!</h3>
                <p className="text-xs text-[#6B7280] mt-1">
                  Your administrator password has been successfully updated.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="w-full py-3 bg-[#172330] hover:bg-[#6F7658] text-white text-sm font-semibold rounded-lg transition-all shadow-sm cursor-pointer"
              >
                Sign In to Admin Portal
              </button>
            </div>
          ) : !hasValidSession ? (
            /* State 10: Invalid or expired reset link */
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#172330]">Link Expired or Invalid</h3>
                <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                  This password reset link is invalid or has expired. Reset links can only be used once.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="w-full py-3 bg-[#172330] hover:bg-[#6F7658] text-white text-sm font-semibold rounded-lg transition-all shadow-sm cursor-pointer"
              >
                Request New Reset Link
              </button>
            </div>
          ) : (
            /* States 7 & 8: Enter new password */
            <div>
              <h2 className="text-lg font-semibold text-[#172330] mb-1">Set New Password</h2>
              <p className="text-sm text-[#6B7280] mb-6">Enter a new password for your admin account</p>

              {error && (
                <div className="mb-5 flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                  <svg className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      disabled={submitting}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-[#F7F7F4] border border-[#E8E6E0] rounded-lg text-[#172330] text-sm placeholder-[#9CA3AF] focus:outline-none focus:border-[#6F7658] focus:ring-1 focus:ring-[#6F7658]/40 transition-colors"
                      placeholder="Enter new password (min. 6 chars)"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#172330] text-xs font-semibold px-1"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    disabled={submitting}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F7F7F4] border border-[#E8E6E0] rounded-lg text-[#172330] text-sm placeholder-[#9CA3AF] focus:outline-none focus:border-[#6F7658] focus:ring-1 focus:ring-[#6F7658]/40 transition-colors"
                    placeholder="Re-enter new password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#172330] hover:bg-[#6F7658] text-white text-sm font-semibold rounded-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                >
                  {submitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Updating Password…
                    </span>
                  ) : (
                    'Update Admin Password'
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-[#6B7280] mt-6">
          <Link to="/admin/login" className="text-[#6F7658] hover:text-[#4B5A41] transition-colors font-medium">
            ← Return to Admin Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
