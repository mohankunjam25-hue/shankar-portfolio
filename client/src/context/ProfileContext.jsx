import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { profileApi, servicesApi } from '../services/portfolioService';
import { FALLBACK_PROFILE } from '../utils/constants';
import { subscribeLiveSync } from '../utils/liveSync';

const ProfileContext = createContext(null);

export const ProfileProvider = ({ children }) => {
  const [profile, setProfile] = useState(FALLBACK_PROFILE);
  const [services, setServices] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingServices, setLoadingServices] = useState(true);
  const [profileError, setProfileError] = useState(null);

  const fetchProfile = useCallback(async () => {
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const res = await profileApi.get();
      if (res?.data) {
        setProfile({ ...FALLBACK_PROFILE, ...res.data });
      }
    } catch {
      setProfileError('Unable to load latest profile details.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  const fetchServices = useCallback(async () => {
    setLoadingServices(true);
    try {
      const res = await servicesApi.list();
      setServices(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setServices([]);
    } finally {
      setLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
    fetchServices();

    const unsubscribe = subscribeLiveSync(['profile', 'services'], ({ topic }) => {
      if (topic === 'profile') fetchProfile();
      if (topic === 'services') fetchServices();
    });

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchProfile();
        fetchServices();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchProfile, fetchServices]);

  return (
    <ProfileContext.Provider
      value={{
        profile,
        services,
        loadingProfile,
        loadingServices,
        profileError,
        setProfile,
        refreshProfile: fetchProfile,
        refreshServices: fetchServices,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return ctx;
};
