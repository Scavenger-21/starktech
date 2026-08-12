import React, { createContext, useContext } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

// ---------------------------------------------------------------------------
// AuthContext
//
// Provides a prototype authentication abstraction backed by localStorage.
//
// SECURITY DISCLAIMER:
//   localStorage authentication is NOT secure. It contains no real JWT or
//   session tokens, no CSRF protection, and no server-side validation.
//   This implementation exists only for frontend prototype purposes.
//
// FUTURE BACKEND MIGRATION:
//   Replace the localStorage reads/writes inside login() and logout() with
//   real API calls (e.g. POST /api/auth/login, POST /api/auth/logout).
//   Every UI component uses only { user, isAuthenticated, login, logout,
//   updateProfile, saveAddress } — that interface will not need to change.
// ---------------------------------------------------------------------------

const AuthContext = createContext(null);

/** Shape of the stored user object (null when not authenticated). */
// user: {
//   id: string,
//   name: string,
//   email: string,
//   phone: string,
//   addresses: Address[],
//   createdAt: ISO string
// }
//
// Address: {
//   id: string,
//   label: string,       // e.g. "Home", "Office"
//   name: string,
//   phone: string,
//   street: string,
//   city: string,
//   state: string,
//   pin: string,
//   isDefault: boolean
// }

export function AuthProvider({ children }) {
  const [user, setUser] = useLocalStorage('stark_user', null);

  const isAuthenticated = Boolean(user);

  // ---- Actions --------------------------------------------------------------

  /**
   * Simulate a login.
   *
   * TODO: REAL_AUTH_INTEGRATION
   *   Replace the body of this function with:
   *     const res = await fetch('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
   *     const data = await res.json();
   *     if (data.user) setUser(data.user);
   *
   * @param {{ name?: string, email: string, password: string }} credentials
   * @param {'login'|'signup'} mode
   * @returns {{ success: boolean, error?: string }}
   */
  const login = (credentials, mode = 'login') => {
    // Prototype: create or restore a simulated user object
    const existingUser = JSON.parse(
      window.localStorage.getItem('stark_user') || 'null'
    );

    if (mode === 'login' && existingUser && existingUser.email === credentials.email) {
      // "Re-login" as the same user (prototype — no real password check)
      setUser(existingUser);
      return { success: true };
    }

    if (mode === 'signup' || !existingUser) {
      const newUser = {
        id: `user_${Date.now()}`,
        name: credentials.name || credentials.email.split('@')[0],
        email: credentials.email,
        phone: credentials.phone || '',
        addresses: [],
        createdAt: new Date().toISOString(),
      };
      setUser(newUser);
      return { success: true };
    }

    // Prototype: if email doesn't match stored user, still allow login
    setUser({
      id: `user_${Date.now()}`,
      name: credentials.name || credentials.email.split('@')[0],
      email: credentials.email,
      phone: '',
      addresses: [],
      createdAt: new Date().toISOString(),
    });
    return { success: true };
  };

  /**
   * Sign the user out.
   *
   * TODO: REAL_AUTH_INTEGRATION
   *   Add a POST /api/auth/logout call before clearing local state.
   */
  const logout = () => {
    setUser(null);
  };

  /**
   * Update profile fields (name, phone, email).
   * @param {{ name?: string, phone?: string, email?: string }} data
   */
  const updateProfile = (data) => {
    if (!user) return;
    setUser((prev) => ({ ...prev, ...data }));
  };

  /**
   * Add or update a delivery address.
   * If address has an id that matches an existing one, it replaces it.
   * Otherwise it is appended.
   * @param {object} address - see Address shape above
   */
  const saveAddress = (address) => {
    if (!user) return;
    const newAddress = address.id
      ? address
      : { ...address, id: `addr_${Date.now()}` };

    setUser((prev) => {
      const existing = prev.addresses.find((a) => a.id === newAddress.id);
      const updatedAddresses = existing
        ? prev.addresses.map((a) => (a.id === newAddress.id ? newAddress : a))
        : [...prev.addresses, newAddress];

      // If this is the first address or flagged as default, ensure only one default
      const withDefault = newAddress.isDefault
        ? updatedAddresses.map((a) => ({
            ...a,
            isDefault: a.id === newAddress.id,
          }))
        : updatedAddresses;

      return { ...prev, addresses: withDefault };
    });
  };

  /**
   * Remove a saved address by id.
   * @param {string} addressId
   */
  const removeAddress = (addressId) => {
    if (!user) return;
    setUser((prev) => ({
      ...prev,
      addresses: prev.addresses.filter((a) => a.id !== addressId),
    }));
  };

  // ---- Context value -------------------------------------------------------
  const value = {
    user,
    isAuthenticated,
    login,
    logout,
    updateProfile,
    saveAddress,
    removeAddress,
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
