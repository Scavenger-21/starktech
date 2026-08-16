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
    supabase.auth.getSession().then(({ data: { session } }) => {
      _applySession(session);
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
    // Derive admin flag from app_metadata ONLY — cannot be forged by client
    setIsAdmin(user?.app_metadata?.role === 'admin');
    setIsLoading(false);
  }

  // -------------------------------------------------------------------------
  // logout
  // -------------------------------------------------------------------------
  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  // -------------------------------------------------------------------------
  // Context value
  // -------------------------------------------------------------------------
  const value = {
    adminUser,
    isAdmin,
    isLoading,
    logout,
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
