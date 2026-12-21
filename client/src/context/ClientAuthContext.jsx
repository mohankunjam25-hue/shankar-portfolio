import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { clientAuthApi } from '../services/portfolioService';

const ClientAuthContext = createContext(null);

export const ClientAuthProvider = ({ children }) => {
  const [clientUser, setClientUser] = useState(null);
  const [googleClientId, setGoogleClientId] = useState('');
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadClientSession = useCallback(async () => {
    try {
      const [configRes, meRes] = await Promise.allSettled([
        clientAuthApi.getConfig(),
        clientAuthApi.me(),
      ]);

      if (configRes.status === 'fulfilled' && configRes.value?.data) {
        setGoogleConfigured(Boolean(configRes.value.data.configured));
        setGoogleClientId(configRes.value.data.googleClientId || '');
      }

      if (meRes.status === 'fulfilled' && meRes.value?.data?.user) {
        setClientUser(meRes.value.data.user);
      } else {
        setClientUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClientSession();
  }, [loadClientSession]);

  const loginWithGoogle = useCallback(async (credential) => {
    const res = await clientAuthApi.loginWithGoogle(credential);
    const user = res?.data?.user || null;
    setClientUser(user);
    return user;
  }, []);

  const logoutClient = useCallback(async () => {
    try {
      await clientAuthApi.logout();
    } finally {
      setClientUser(null);
    }
  }, []);

  return (
    <ClientAuthContext.Provider
      value={{
        clientUser,
        isClientAuthenticated: Boolean(clientUser),
        googleClientId,
        googleConfigured,
        loading,
        loginWithGoogle,
        logoutClient,
        refreshClientSession: loadClientSession,
      }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
};

export const useClientAuth = () => {
  const ctx = useContext(ClientAuthContext);
  if (!ctx) {
    throw new Error('useClientAuth must be used within a ClientAuthProvider');
  }
  return ctx;
};
