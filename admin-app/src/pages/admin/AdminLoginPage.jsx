import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAdmin } from '../../context/AdminContext';
import { getStorefrontUrl } from '../../lib/storefrontUrl';

export default function AdminLoginPage() {
  const { isAdmin, isLoading, resetPassword } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin/dashboard';

  const [mode, setMode] = useState('login'); // 'login' | 'forgot_password'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // Already logged in as admin → redirect immediately
  React.useEffect(() => {
    if (!isLoading && isAdmin) {
      navigate(from, { replace: true });
    }
  }, [isAdmin, isLoading, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);

    if (mode === 'forgot_password') {
      try {
        const res = await resetPassword(email);
        if (res && res.success) {
          setResetSent(true);
          setInfoMessage('If an administrator account with this email exists, a password reset link has been sent. Please check your email inbox.');
        } else {
          setError(res?.error || 'Failed to send password reset email. Please try again.');
        }
      } catch (err) {
        console.error('[AdminLoginPage] Reset password error:', err);
        setError('An unexpected error occurred while requesting password reset.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authErr) {
        setError('Invalid email or password.');
        return;
      }

      const role = data.user?.app_metadata?.role;
      if (role !== 'admin') {
        // Log out immediately — do not grant admin access
        await supabase.auth.signOut();
        setError('Access denied. This portal is for STARX LABS administrators only.');
        return;
      }

      navigate(from, { replace: true });
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F7F4] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#E8E6E0] border-t-[#6F7658] rounded-full animate-spin" />
      </div>
    );
  }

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
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-full overflow-hidden bg-black flex items-center justify-center mb-4 shadow-lg border border-[#E8E6E0]">
            <img src="/logo-square.png" alt="STARX LABS" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-bold text-[#172330] tracking-tight">STARX LABS</h1>
          <p className="text-sm text-[#6F7658] font-semibold tracking-widest uppercase mt-1">Admin Portal</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-[#E8E6E0] p-8 shadow-sm" style={{ boxShadow: '0 10px 30px -5px rgba(31,41,51,0.06), 0 0 1px 1px rgba(230,228,223,0.7)' }}>
          <h2 className="text-lg font-semibold text-[#172330] mb-1">
            {mode === 'login' ? 'Sign in' : 'Reset Admin Password'}
          </h2>
          <p className="text-sm text-[#6B7280] mb-6">
            {mode === 'login' 
              ? 'Administrator accounts only' 
              : 'Enter your admin email address to receive a password reset link'}
          </p>

          {infoMessage && (
            <div className="mb-5 flex items-start gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              <svg className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <p className="text-sm text-emerald-700 leading-snug">{infoMessage}</p>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
              <svg className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {mode === 'forgot_password' && resetSent ? (
            <div className="py-2 text-center space-y-4">
              <p className="text-xs text-[#6B7280] leading-relaxed">
                If <strong className="text-[#172330]">{email}</strong> is registered as an administrator account, check your inbox for instructions to set a new password.
              </p>
              <button
                type="button"
                onClick={() => { setMode('login'); setResetSent(false); setError(''); setInfoMessage(''); }}
                className="w-full py-3 bg-[#172330] hover:bg-[#6F7658] text-white text-sm font-semibold rounded-lg transition-all shadow-sm cursor-pointer"
              >
                Return to Admin Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">
                  Email address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  disabled={submitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F7F7F4] border border-[#E8E6E0] rounded-lg text-[#172330] text-sm placeholder-[#9CA3AF] focus:outline-none focus:border-[#6F7658] focus:ring-1 focus:ring-[#6F7658]/40 transition-colors disabled:opacity-60"
                  placeholder="admin@starxlabs.in"
                />
              </div>

              {mode === 'login' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => { setMode('forgot_password'); setShowPassword(false); setError(''); setInfoMessage(''); setResetSent(false); }}
                      className="text-xs font-medium text-[#6F7658] hover:text-[#4B5A41] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      disabled={submitting}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-4 pr-11 py-3 bg-[#F7F7F4] border border-[#E8E6E0] rounded-lg text-[#172330] text-sm placeholder-[#9CA3AF] focus:outline-none focus:border-[#6F7658] focus:ring-1 focus:ring-[#6F7658]/40 transition-colors disabled:opacity-60"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={submitting}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#172330] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                id="admin-login-btn"
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-[#172330] hover:bg-[#6F7658] text-white text-sm font-semibold rounded-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
              >
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {mode === 'forgot_password' ? 'Sending Reset Email…' : 'Verifying…'}
                  </span>
                ) : (
                  mode === 'login' ? 'Sign In to Admin Portal' : 'Send Password Reset Email'
                )}
              </button>

              {mode === 'forgot_password' && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setError(''); setInfoMessage(''); setResetSent(false); }}
                    className="text-xs font-medium text-[#6B7280] hover:text-[#172330] transition-colors"
                  >
                    ← Back to Admin Sign In
                  </button>
                </div>
              )}
            </form>
          )}
        </div>

        {getStorefrontUrl() && (
          <p className="text-center text-xs text-[#6B7280] mt-6">
            Not an admin?{' '}
            <a href={getStorefrontUrl()} className="text-[#6F7658] hover:text-[#4B5A41] transition-colors font-medium">
              Return to store
            </a>
          </p>
        )}
      </div>
    </div>
  );
}

