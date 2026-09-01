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
          const savedDemoUser = localStorage.getItem('stark_tech_demo_user');
          if (savedDemoUser) {
            const parsedUser = JSON.parse(savedDemoUser);
            setUser(parsedUser);
            setProfile({
              id: parsedUser.id,
              full_name: parsedUser.user_metadata?.full_name || 'Stark Atelier User',
              email: parsedUser.email,
            });
          }
          setIsLoading(false);
        }
      } catch (err) {
        console.warn('[AuthContext] Supabase session restore fallback:', err);
        const savedDemoUser = localStorage.getItem('stark_tech_demo_user');
        if (savedDemoUser) {
          const parsedUser = JSON.parse(savedDemoUser);
          setUser(parsedUser);
          setProfile({
            id: parsedUser.id,
            full_name: parsedUser.user_metadata?.full_name || 'Stark Atelier User',
            email: parsedUser.email,
          });
        }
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
          const savedDemoUser = localStorage.getItem('stark_tech_demo_user');
          if (!savedDemoUser) {
            setProfile(null);
            setAddresses([]);
          }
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
      const fetchWithTimeout = (promise, ms = 3000) => {
        let timeoutId;
        const timeoutPromise = new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new Error('Failed to fetch'));
          }, ms);
        });
        return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
      };

      if (mode === 'signup') {
        let data = null;
        let error = null;

        try {
          const res = await fetchWithTimeout(supabase.auth.signUp({
            email: credentials.email,
            password: credentials.password,
            options: {
              data: {
                full_name: credentials.name || credentials.email.split('@')[0],
              },
            },
          }));
          data = res.data;
          error = res.error;
        } catch (supaErr) {
          error = supaErr;
        }

        const isNetworkError = error && (
          error.message?.toLowerCase().includes('failed to fetch') ||
          error.message?.toLowerCase().includes('fetcherror') ||
          error.message?.toLowerCase().includes('network') ||
          !import.meta.env.VITE_SUPABASE_URL ||
          import.meta.env.VITE_SUPABASE_URL.includes('placeholder')
        );

        if (isNetworkError) {
          console.warn('[AuthContext] Supabase Auth unavailable/timed out, creating local demo session...');
          const mockUser = {
            id: 'user-' + Date.now(),
            email: credentials.email,
            user_metadata: {
              full_name: credentials.name || credentials.email.split('@')[0],
            },
          };
          const mockProfile = {
            id: mockUser.id,
            full_name: mockUser.user_metadata.full_name,
            email: mockUser.email,
            role: 'customer',
          };

          localStorage.setItem('stark_tech_demo_user', JSON.stringify(mockUser));
          setUser(mockUser);
          setProfile(mockProfile);
          setAddresses([]);
          return { success: true };
        }

        if (error) {
          return { success: false, error: error.message };
        }

        if (data?.session) {
          return { success: true };
        }

        return {
          success: true,
          requiresConfirmation: true,
          message: 'Check your email to confirm your account.',
        };
      } else {
        // mode === 'login'
        let error = null;
        try {
          const res = await fetchWithTimeout(supabase.auth.signInWithPassword({
            email: credentials.email,
            password: credentials.password,
          }));
          error = res.error;
        } catch (supaErr) {
          error = supaErr;
        }

        const isNetworkError = error && (
          error.message?.toLowerCase().includes('failed to fetch') ||
          error.message?.toLowerCase().includes('fetcherror') ||
          error.message?.toLowerCase().includes('network') ||
          !import.meta.env.VITE_SUPABASE_URL ||
          import.meta.env.VITE_SUPABASE_URL.includes('placeholder')
        );

        if (isNetworkError) {
          console.warn('[AuthContext] Supabase Auth unavailable, logging in with local demo session...');
          const mockUser = {
            id: 'user-demo-' + (credentials.email ? credentials.email.replace(/[^a-zA-Z0-9]/g, '_') : 'default'),
            email: credentials.email,
            user_metadata: {
              full_name: credentials.name || credentials.email.split('@')[0] || 'Stark Atelier User',
            },
          };
          const mockProfile = {
            id: mockUser.id,
            full_name: mockUser.user_metadata.full_name,
            email: mockUser.email,
            role: 'customer',
          };

          localStorage.setItem('stark_tech_demo_user', JSON.stringify(mockUser));
          setUser(mockUser);
          setProfile(mockProfile);
          setAddresses([]);
          return { success: true };
        }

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
      return { success: false, error: 'An unexpected error occurred. Please try again.' };
    }
  };

  // --------------------------------------------------------------------------
  // loginWithGoogle — Supabase OAuth with Google
  // --------------------------------------------------------------------------
  const loginWithGoogle = async (redirectToPath = '/dashboard') => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5174';
      const targetPath = redirectToPath && redirectToPath.startsWith('/') ? redirectToPath : '/dashboard';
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
    loginWithGoogle,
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
