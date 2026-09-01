import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAdmin } from '../../context/AdminContext';

export default function AdminLoginPage() {
  const { isAdmin, isLoading } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in as admin → redirect immediately
  React.useEffect(() => {
    if (!isLoading && isAdmin) {
      navigate(from, { replace: true });
    }
  }, [isAdmin, isLoading, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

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
        setError('Access denied. This portal is for Stark Tech administrators only.');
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
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#E6E4DF] border-t-[#5E6F52] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center px-4">
      {/* Background subtle dot pattern */}
      <div
        className="fixed inset-0 opacity-[0.025]"
        style={{
          backgroundImage: `radial-gradient(#1F2933 1px, transparent 1px)`,
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-[#1F2933] flex items-center justify-center mb-4 shadow-lg shadow-[#1F2933]/10">
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#1F2933] tracking-tight">Stark Tech</h1>
          <p className="text-sm text-[#5E6F52] font-semibold tracking-widest uppercase mt-1">Admin Portal</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-[#E6E4DF] p-8 shadow-sm" style={{ boxShadow: '0 10px 30px -5px rgba(31,41,51,0.06), 0 0 1px 1px rgba(230,228,223,0.7)' }}>
          <h2 className="text-lg font-semibold text-[#1F2933] mb-1">Sign in</h2>
          <p className="text-sm text-[#667085] mb-6">Administrator accounts only</p>

          {error && (
            <div className="mb-5 flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
              <svg className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#667085] mb-2 uppercase tracking-wider">
                Email address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] focus:ring-1 focus:ring-[#5E6F52]/40 transition-colors"
                placeholder="admin@starktech.in"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#667085] mb-2 uppercase tracking-wider">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-[#F8F7F4] border border-[#E6E4DF] rounded-lg text-[#1F2933] text-sm placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] focus:ring-1 focus:ring-[#5E6F52]/40 transition-colors"
                placeholder="••••••••"
              />
            </div>

            <button
              id="admin-login-btn"
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#1F2933] hover:bg-[#5E6F52] text-white text-sm font-semibold rounded-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Verifying…
                </span>
              ) : (
                'Sign In to Admin Portal'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#667085] mt-6">
          Not an admin?{' '}
          <a href="/" className="text-[#5E6F52] hover:text-[#4B5A41] transition-colors font-medium">
            Return to store
          </a>
        </p>
      </div>
    </div>
  );
}
