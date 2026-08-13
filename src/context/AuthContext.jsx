import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { getOrCreateProfile, updateProfileData } from '../lib/profile';
import { getAddresses, createAddress, updateAddress, deleteAddress } from '../lib/addresses';

// ---------------------------------------------------------------------------
// AuthContext — Supabase Auth Integration
//
// Replaces the previous localStorage prototype with real Supabase Auth.
//
// Public API (unchanged from prototype — all consumers continue to work):
//   user          — Supabase auth user object (or null)
//   profile       — Supabase profiles row (or null)
//   addresses     — Address[] from Supabase (replaces user.addresses)
//   isAuthenticated — boolean
//   isLoading     — boolean (true while session is being restored)
//   login(credentials, mode) — sign in or sign up via Supabase
//   logout()      — sign out
//   updateProfile(data) — update profiles row
//   saveAddress(address) — create or update address in Supabase
//   removeAddress(addressId) — delete address from Supabase
//   refreshAddresses() — reload addresses from Supabase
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
    supabase.auth.getSession().then(({ data: { session } }) => {
      const authUser = session?.user ?? null;
      setUser(authUser);
      if (authUser) {
        _loadUserData(authUser);
      } else {
        setIsLoading(false);
      }
    });

    // Listen for login / logout / token refresh
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const authUser = session?.user ?? null;
        setUser(authUser);
        if (authUser) {
          await _loadUserData(authUser);
        } else {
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
      const [prof, addrs] = await Promise.all([
        getOrCreateProfile(authUser),
        getAddresses(authUser.id),
      ]);
      setProfile(prof);
      setAddresses(addrs);
    } catch (err) {
      console.error('[AuthContext] Failed to load user data:', err);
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
  // login — supports both 'login' and 'signup' modes
  //
  // Returns { success: boolean, error?: string }
  // --------------------------------------------------------------------------
  const login = async (credentials, mode = 'login') => {
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: credentials.email,
          password: credentials.password,
          options: {
            data: {
              full_name: credentials.name || credentials.email.split('@')[0],
            },
          },
        });

        if (error) {
          return { success: false, error: error.message };
        }

        // Supabase may require email confirmation depending on project settings.
        // If session is present, user is logged in immediately.
        if (data.session) {
          return { success: true };
        }

        // Email confirmation required
        return {
          success: true,
          requiresConfirmation: true,
          message: 'Check your email to confirm your account.',
        };
      } else {
        // mode === 'login'
        const { error } = await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

        if (error) {
          // Map Supabase error codes to user-friendly messages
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
      return { success: false, error: 'An unexpected error occurred. Please try again.' };
    }
  };

  // --------------------------------------------------------------------------
  // logout
  // --------------------------------------------------------------------------
  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[AuthContext] logout error:', err);
    }
    // onAuthStateChange will clear user/profile/addresses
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
  //
  // Preserves original API: if address has an id, it's an update; otherwise create.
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
  // Context value
  // --------------------------------------------------------------------------
  const value = {
    user,
    profile,
    addresses,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    logout,
    updateProfile,
    saveAddress,
    removeAddress,
    refreshAddresses,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * useAuth — consume AuthContext.
 * Must be used inside an <AuthProvider>.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
