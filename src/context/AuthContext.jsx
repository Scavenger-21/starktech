import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { getOrCreateProfile, updateProfileData } from '../lib/profile';
import { getAddresses, createAddress, updateAddress, deleteAddress } from '../lib/addresses';

// ---------------------------------------------------------------------------
// AuthContext — Supabase Auth Integration
// ---------------------------------------------------------------------------

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]           = useState(null);
  const [profile, setProfile]     = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true); // true until session restored

  // --------------------------------------------------------------------------
  // Session restoration & auth state listener
  // --------------------------------------------------------------------------
  useEffect(() => {
    // Restore session on mount
    async function restoreSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const authUser = session?.user ?? null;
        if (authUser) {
          setUser(authUser);
          await _loadUserData(authUser);
        } else {
          setUser(null);
          setProfile(null);
          setAddresses([]);
          setIsLoading(false);
        }
      } catch (err) {
        console.warn('[AuthContext] Supabase session restore warning:', err);
        setUser(null);
        setProfile(null);
        setAddresses([]);
        setIsLoading(false);
      }
    }

    restoreSession();

    // Listen for login / logout / token refresh
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const authUser = session?.user ?? null;
        if (authUser) {
          setUser(authUser);
          await _loadUserData(authUser);
        } else {
          setUser(null);
          setProfile(null);
          setAddresses([]);
          setIsLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Internal helper: load profile + addresses after auth
  async function _loadUserData(authUser) {
    try {
      const [profResult, addrsResult] = await Promise.allSettled([
        getOrCreateProfile(authUser),
        getAddresses(authUser.id),
      ]);

      const prof =
        profResult.status === 'fulfilled' && profResult.value
          ? profResult.value
          : {
              id: authUser.id,
              email: authUser.email || '',
              full_name:
                authUser.user_metadata?.full_name ||
                authUser.user_metadata?.name ||
                authUser.email?.split('@')[0] ||
                '',
              avatar_url:
                authUser.user_metadata?.avatar_url ||
                authUser.user_metadata?.picture ||
                '',
              updated_at: new Date().toISOString(),
            };

      const addrs =
        addrsResult.status === 'fulfilled' && Array.isArray(addrsResult.value)
          ? addrsResult.value
          : [];

      setProfile(prof);
      setAddresses(addrs);
    } catch (err) {
      console.error('[AuthContext] Failed to load user data:', err);
      setProfile({
        id: authUser.id,
        email: authUser.email || '',
        full_name:
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0] ||
          '',
        updated_at: new Date().toISOString(),
      });
      setAddresses([]);
    } finally {
      setIsLoading(false);
    }
  }

  // --------------------------------------------------------------------------
  // Refresh addresses (called after create/update/delete)
  // --------------------------------------------------------------------------
  const refreshAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const addrs = await getAddresses(user.id);
      setAddresses(addrs);
    } catch (err) {
      console.error('[AuthContext] Failed to refresh addresses:', err);
    }
  }, [user]);

  // --------------------------------------------------------------------------
  // login — supports both 'login' and 'signup' modes via Supabase Auth
  // --------------------------------------------------------------------------
  const login = async (credentials, mode = 'login') => {
    try {
      if (mode === 'signup') {
        const emailRedirectTo = typeof window !== 'undefined' && window.location?.origin
          ? `${window.location.origin}/login`
          : undefined;

        const { data, error } = await supabase.auth.signUp({
          email: credentials.email,
          password: credentials.password,
          options: {
            emailRedirectTo,
            data: {
              full_name: credentials.name || credentials.email.split('@')[0],
            },
          },
        });

        if (error) {
          return { success: false, error: error.message };
        }

        if (data?.session) {
          return { success: true };
        }

        return {
          success: true,
          requiresConfirmation: true,
          message: 'Account created. Check your email to confirm your account before signing in.',
        };
      } else {
        // mode === 'login'
        const { data, error } = await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

        if (error) {
          if (error.message?.toLowerCase().includes('invalid login credentials') ||
              error.message?.toLowerCase().includes('invalid credentials')) {
            return { success: false, error: 'Invalid email or password. Please check your credentials.' };
          }
          if (error.message?.toLowerCase().includes('email not confirmed')) {
            return { success: false, error: 'Please confirm your email address before signing in.' };
          }
          return { success: false, error: error.message };
        }

        return { success: true };
      }
    } catch (err) {
      console.error('[AuthContext] login error:', err);
      return { success: false, error: err.message || 'An unexpected error occurred. Please try again.' };
    }
  };

  // --------------------------------------------------------------------------
  // loginWithGoogle — Supabase OAuth with Google
  // --------------------------------------------------------------------------
  const loginWithGoogle = async (redirectToPath = '/categories') => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5174';
      const targetPath = redirectToPath && redirectToPath.startsWith('/') ? redirectToPath : '/categories';
      const redirectUrl = `${origin}${targetPath}`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        console.error('[AuthContext] Google OAuth error:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (err) {
      console.error('[AuthContext] loginWithGoogle unexpected error:', err);
      return { success: false, error: err.message || 'Failed to initialize Google authentication.' };
    }
  };

  // --------------------------------------------------------------------------
  // logout
  // --------------------------------------------------------------------------
  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('[AuthContext] logout warning:', err);
    }
    localStorage.removeItem('stark_tech_demo_user');
    setUser(null);
    setProfile(null);
    setAddresses([]);
  };

  // --------------------------------------------------------------------------
  // updateProfile — update name / phone / email in profiles table
  // --------------------------------------------------------------------------
  const updateProfile = async (data) => {
    if (!user) return { success: false, error: 'Not authenticated' };
    try {
      const updated = await updateProfileData(user.id, data);
      setProfile(updated);
      return { success: true };
    } catch (err) {
      console.error('[AuthContext] updateProfile error:', err);
      return { success: false, error: err.message };
    }
  };

  // --------------------------------------------------------------------------
  // saveAddress — create or update an address in Supabase
  // --------------------------------------------------------------------------
  const saveAddress = async (addressData) => {
    if (!user) return { success: false, error: 'Not authenticated' };
    try {
      if (addressData.id) {
        await updateAddress(addressData.id, addressData);
      } else {
        await createAddress(user.id, addressData);
      }
      await refreshAddresses();
      return { success: true };
    } catch (err) {
      console.error('[AuthContext] saveAddress error:', err);
      return { success: false, error: err.message };
    }
  };

  // --------------------------------------------------------------------------
  // removeAddress — delete an address from Supabase
  // --------------------------------------------------------------------------
  const removeAddress = async (addressId) => {
    if (!user) return { success: false, error: 'Not authenticated' };
    try {
      await deleteAddress(addressId);
      await refreshAddresses();
      return { success: true };
    } catch (err) {
      console.error('[AuthContext] removeAddress error:', err);
      return { success: false, error: err.message };
    }
  };

  // --------------------------------------------------------------------------
  // resetPassword — send password reset email via Supabase Auth
  // --------------------------------------------------------------------------
  const resetPassword = async (email) => {
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:5174';
      const redirectTo = `${origin}/reset-password`;

      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (err) {
      console.error('[AuthContext] resetPassword error:', err);
      return { success: false, error: err.message || 'Failed to send password reset email.' };
    }
  };

  // --------------------------------------------------------------------------
  // updatePassword — update user password for recovery / active session
  // --------------------------------------------------------------------------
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
      console.error('[AuthContext] updatePassword error:', err);
      return { success: false, error: err.message || 'Failed to update password.' };
    }
  };

  // --------------------------------------------------------------------------
  // Context value
  // --------------------------------------------------------------------------
  const value = {
    user,
    profile,
    addresses,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    loginWithGoogle,
    logout,
    resetPassword,
    updatePassword,
    updateProfile,
    saveAddress,
    removeAddress,
    refreshAddresses,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
