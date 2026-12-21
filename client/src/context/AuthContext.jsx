import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/portfolioService';
import { ADMIN_ENABLED } from '../utils/appMode';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(ADMIN_ENABLED);

  const checkSession = useCallback(async () => {
    if (!ADMIN_ENABLED) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.me();
      setAdmin(res?.data?.admin || null);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    const loggedInAdmin = res?.data?.admin || null;
    setAdmin(loggedInAdmin);
    return loggedInAdmin;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        loading,
        login,
        logout,
        refreshSession: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
