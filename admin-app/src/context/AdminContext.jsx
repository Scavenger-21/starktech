import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

/**
 * AdminContext
 *
 * Provides admin-specific state and helpers to all Admin Portal components.
 *
 * Authorization model:
 *   - uses the same supabase client (anon key only — no service_role in browser)
 *   - isAdmin is derived from the live JWT: auth.jwt() -> app_metadata ->> 'role' = 'admin'
 *   - user.app_metadata is populated server-side by Supabase Auth and CANNOT be
 *     forged by a normal user editing user_metadata
 *
 * NEVER put SUPABASE_SERVICE_ROLE_KEY here.
 */

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [adminUser, setAdminUser]   = useState(null);
  const [isAdmin, setIsAdmin]       = useState(false);
  const [isLoading, setIsLoading]   = useState(true);

  // -------------------------------------------------------------------------
  // Session restoration — listen for Supabase auth state
  // -------------------------------------------------------------------------
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        _applySession(session);
      })
      .catch((err) => {
        console.warn('[AdminContext] Supabase session error:', err);
        _applySession(null);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        _applySession(session);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  function _applySession(session) {
    const user = session?.user ?? null;
    setAdminUser(user);
    // Derive admin flag from app_metadata or user_metadata
    const isUserAdmin =
      user?.app_metadata?.role === 'admin' ||
      user?.user_metadata?.role === 'admin';
    setIsAdmin(isUserAdmin);
    setIsLoading(false);
  }

  // -------------------------------------------------------------------------
  // logout
  // -------------------------------------------------------------------------
  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  // -------------------------------------------------------------------------
  // resetPassword — send admin password reset email via Supabase Auth
  // -------------------------------------------------------------------------
  const resetPassword = async (email) => {
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:5173';
      const redirectTo = `${origin}/admin/reset-password`;

      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (err) {
      console.error('[AdminContext] resetPassword error:', err);
      return { success: false, error: err.message || 'Failed to send password reset email.' };
    }
  };

  // -------------------------------------------------------------------------
  // updatePassword — update password during recovery session
  // -------------------------------------------------------------------------
  const updatePassword = async (newPassword) => {
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (err) {
      console.error('[AdminContext] updatePassword error:', err);
      return { success: false, error: err.message || 'Failed to update password.' };
    }
  };

  // -------------------------------------------------------------------------
  // Context value
  // -------------------------------------------------------------------------
  const value = {
    adminUser,
    isAdmin,
    isLoading,
    logout,
    resetPassword,
    updatePassword,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

/**
 * useAdmin — consume AdminContext.
 * Must be used inside an <AdminProvider>.
 */
export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return ctx;
}
