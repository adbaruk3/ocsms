/**
 * Authentication Context
 * =======================
 * Manages global authentication state across the entire application
 * 
 * Responsibilities:
 * - Store logged-in user information globally
 * - Manage JWT token (stored in localStorage)
 * - Provide login/logout functionality
 * - Persist authentication across page refreshes
 * - Detect and handle expired sessions
 * 
 * Usage: Wrap App component with <AuthProvider>
 * Access state: const { user, loading, login, logout } = useAuth()
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

// Create context object for authentication state
const AuthContext = createContext(null);

/**
 * AuthProvider - Wrapper component that provides auth context to entire app
 * 
 * State:
 * - user: Current logged-in user object (null if not logged in)
 * - loading: Boolean flag for initial auth check (true = checking, false = done)
 * 
 * The loading flag allows components to show loading spinners during
 * the initial authentication verification on app startup
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // Current user data
  const [loading, setLoading] = useState(true); // Auth check loading state

  /**
   * loadUser() - Restore user session from localStorage on app startup
   * 
   * Process:
   * 1. Check if JWT token exists in localStorage
   * 2. If yes, verify token is still valid by calling /auth/me
   * 3. Load user data into state
   * 4. If token invalid, clear localStorage
   * 
   * Called on component mount to restore previous session
   */
  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('ocsms_token');
    if (!token) {
      // No token found - user not logged in
      setLoading(false);
      return;
    }
    try {
      // Verify token is valid by fetching current user
      const res = await authAPI.getMe();
      setUser(res.data.user);
    } catch {
      // Token invalid or expired - clear stored data
      localStorage.removeItem('ocsms_token');
      localStorage.removeItem('ocsms_user');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * useEffect - Run loadUser on component mount
   * Restores user session when app loads
   */
  useEffect(() => {
    loadUser();
  }, [loadUser]);

  /**
   * login() - Authenticate user with credentials
   * 
   * Process:
   * 1. Send username and password to backend
   * 2. Receive JWT token and user data
   * 3. Store token in localStorage for future requests
   * 4. Store user data in localStorage for quick access
   * 5. Update state with user data
   * 
   * Returns: User object with id, username, role, etc.
   */
  const login = async (username, password) => {
    const res = await authAPI.login({ username, password });
    const { token, user: userData } = res.data;
    // Store JWT token - attached to all future API requests
    localStorage.setItem('ocsms_token', token);
    // Store user data for offline reference
    localStorage.setItem('ocsms_user', JSON.stringify(userData));
    // Update context state
    setUser(userData);
    return userData;
  };

  /**
   * logout() - Clear user session
   * 
   * Process:
   * 1. Call logout endpoint on backend (for activity logging)
   * 2. Clear token and user data from localStorage
   * 3. Clear user state
   * 
   * Errors are silently ignored so logout always succeeds
   */
  const logout = async () => {
    try {
      await authAPI.logout(); // Notify backend of logout
    } catch {}
    // Clear authentication data
    localStorage.removeItem('ocsms_token');
    localStorage.removeItem('ocsms_user');
    setUser(null);
  };

  // Provide auth context to all child components
  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * useAuth() - Hook to access authentication context
 * 
 * Usage: const { user, loading, login, logout } = useAuth()
 * 
 * Returns object with:
 * - user: Current user or null
 * - loading: Boolean (true while checking auth)
 * - login(username, password): Async function to authenticate
 * - logout(): Async function to log out
 * - setUser: Direct state setter (rarely used)
 * 
 * Must be called inside component wrapped by <AuthProvider>
 */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
