import { useState, useEffect } from 'react';

/**
 * useLocalStorage — Generic persisted state hook.
 *
 * Prototype storage layer. When a real backend is available,
 * replace the read/write operations inside this hook (or swap it out
 * entirely in the consuming context) without touching any UI component.
 *
 * @param {string} key        - localStorage key
 * @param {*}      initialValue - value used when key has no stored data
 * @returns {[value, setValue]}  same API as useState
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn(`useLocalStorage: could not read key "${key}"`, error);
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      // Allow functional updates (same pattern as React's setState)
      const valueToStore =
        value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.warn(`useLocalStorage: could not write key "${key}"`, error);
    }
  };

  // Keep state in sync across tabs (optional but useful for cart)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === key && e.newValue !== null) {
        try {
          setStoredValue(JSON.parse(e.newValue));
        } catch {
          // ignore parse errors from other tabs
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key]);

  return [storedValue, setValue];
}
