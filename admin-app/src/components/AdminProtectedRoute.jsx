import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';
import { getStorefrontUrl } from '../lib/storefrontUrl';

/**
 * AdminProtectedRoute
 *
 * Guards all /admin/* routes.
 *
 * - Unauthenticated users  → redirect to /admin/login
 * - Authenticated customers → 403 Forbidden screen (never redirected to admin)
 * - Admin users            → renders children
 *
 * Authorization is based strictly on app_metadata.role = 'admin',
 * evaluated server-side in the JWT. user_metadata is never trusted.
 */
export default function AdminProtectedRoute({ children }) {
  const { adminUser, isAdmin, isLoading } = useAdmin();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F7F4] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-[#E8E6E0] border-t-[#6F7658] rounded-full animate-spin" />
          <p className="text-xs text-[#6B7280] font-medium tracking-widest uppercase">
            Verifying session…
          </p>
        </div>
      </div>
    );
  }

  // Not logged in → redirect to admin login
  if (!adminUser) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Logged in but NOT an admin (normal customer)
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F7F4] flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#172330] mb-2">Access Denied</h1>
          <p className="text-[#6B7280] text-sm mb-8">
            Your account does not have administrator privileges.<br />
            This area is restricted to authorized STARX LABS administrators only.
          </p>
          {getStorefrontUrl() && (
            <a
              href={getStorefrontUrl()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-[#F4F4F0] text-[#172330] text-sm font-medium rounded-lg transition-colors border border-[#E8E6E0]"
            >
              ← Return to Store
            </a>
          )}
        </div>
      </div>
    );
  }

  return children;
}
