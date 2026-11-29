import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearStoredToken, getStoredToken, setStoredToken } from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((nextUser, accessToken) => {
    setUser(nextUser);
    setToken(accessToken || null);
    setStoredToken(accessToken || null);
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    clearStoredToken();
  }, []);

  const refreshUser = useCallback(async () => {
    const nextUser = await api.auth.me();
    setUser(nextUser);
    return nextUser;
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        let accessToken = getStoredToken();
        if (!accessToken) accessToken = await api.auth.refresh();
        const nextUser = await api.auth.me();
        if (active) applySession(nextUser, accessToken);
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };
    restore();
    return () => {
      active = false;
    };
  }, [applySession, clearSession]);

  useEffect(() => {
    const expired = () => clearSession();
    const refreshed = (event) => setToken(event.detail || null);
    window.addEventListener('studyroom:auth-expired', expired);
    window.addEventListener('studyroom:token-refreshed', refreshed);
    return () => {
      window.removeEventListener('studyroom:auth-expired', expired);
      window.removeEventListener('studyroom:token-refreshed', refreshed);
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const data = await api.auth.login(credentials);
    applySession(data.user, data.accessToken);
    return data.user;
  }, [applySession]);

  const register = useCallback(async (values) => {
    const data = await api.auth.register(values);
    applySession(data.user, data.accessToken);
    return data.user;
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback(async (values) => {
    const nextUser = await api.auth.updateProfile(values);
    setUser(nextUser);
    return nextUser;
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    login,
    register,
    logout,
    updateProfile,
    refreshUser,
  }), [user, token, loading, login, register, logout, updateProfile, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
