import React, { createContext, useState, useCallback, useEffect } from 'react';
import { authApi, setAccessToken, clearAccessToken } from '../utils/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount: try to restore session using refresh token
  useEffect(() => {
    const refresh = localStorage.getItem('ms_refresh_token');
    if (!refresh) { setLoading(false); return; }

    // Try to get current user (access token refresh happens via interceptor if needed)
    // We first need to fetch a new access token
    import('axios').then(({ default: axios }) => {
      axios.post('/api/auth/refresh', null, {
        headers: { Authorization: `Bearer ${refresh}` },
      })
        .then(({ data }) => {
          setAccessToken(data.access_token);
          return authApi.me();
        })
        .then(({ user: u }) => setUser(u))
        .catch(() => {
          localStorage.removeItem('ms_refresh_token');
          clearAccessToken();
        })
        .finally(() => setLoading(false));
    });
  }, []);

  // Listen for forced-logout events (from axios interceptor)
  useEffect(() => {
    const handler = () => {
      setUser(null);
      clearAccessToken();
      localStorage.removeItem('ms_refresh_token');
    };
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authApi.login({ username, password });
    setAccessToken(data.access_token);
    localStorage.setItem('ms_refresh_token', data.refresh_token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (formData) => {
    const data = await authApi.register(formData);
    setAccessToken(data.access_token);
    localStorage.setItem('ms_refresh_token', data.refresh_token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch (_) { /* ignore */ }
    clearAccessToken();
    localStorage.removeItem('ms_refresh_token');
    setUser(null);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((u) => u ? { ...u, ...patch } : u);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isAuthenticated: !!user,
      login,
      register,
      logout,
      updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

