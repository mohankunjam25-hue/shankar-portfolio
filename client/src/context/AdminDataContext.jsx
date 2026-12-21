import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  adminApi,
  inquiriesApi,
  profileApi,
  projectsApi,
  servicesApi,
} from '../services/portfolioService';
import { subscribeLiveSync } from '../utils/liveSync';

const AdminDataContext = createContext(null);

// Keep admin data warm for 5 minutes; mutations & Refresh button update immediately
const STALE_MS = 5 * 60_000;

export const AdminDataProvider = ({ children }) => {
  const [overview, setOverview] = useState(null);
  const [overviewSyncedAt, setOverviewSyncedAt] = useState(0);
  const [overviewRefreshing, setOverviewRefreshing] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  const [projects, setProjects] = useState(null);
  const [projectsSyncedAt, setProjectsSyncedAt] = useState(0);

  const [services, setServices] = useState(null);
  const [servicesSyncedAt, setServicesSyncedAt] = useState(0);

  const [adminProfile, setAdminProfile] = useState(null);
  const [profileSyncedAt, setProfileSyncedAt] = useState(0);

  // Inquiries cached per "status:page" key
  const [inquiriesCache, setInquiriesCache] = useState({});
  // Refs keep loader callbacks stable without re-subscribing effects on state updates
  const cacheRef = useRef({
    overview: null,
    projects: null,
    services: null,
    adminProfile: null,
    inquiries: {},
  });
  const inquiriesMetaRef = useRef({});
  const inFlightRef = useRef({});
  const syncedAtRef = useRef({
    overview: 0,
    projects: 0,
    services: 0,
    profile: 0,
  });

  const runDeduped = useCallback((key, fetcher) => {
    if (inFlightRef.current[key]) {
      return inFlightRef.current[key];
    }
    const promise = fetcher().finally(() => {
      delete inFlightRef.current[key];
    });
    inFlightRef.current[key] = promise;
    return promise;
  }, []);

  const loadOverview = useCallback(
    async ({ force = false, silent = false } = {}) => {
      const age = Date.now() - syncedAtRef.current.overview;
      if (!force && syncedAtRef.current.overview > 0 && age < STALE_MS) {
        return cacheRef.current.overview;
      }
      if (silent || syncedAtRef.current.overview > 0) {
        setOverviewRefreshing(true);
      }
      try {
        const res = await runDeduped('overview', () => adminApi.getOverview());
        const next = res?.data || null;
        if (next) {
          const ts = Date.now();
          syncedAtRef.current.overview = ts;
          cacheRef.current.overview = next;
          setOverview(next);
          setOverviewSyncedAt(ts);
        }
        return next;
      } finally {
        setOverviewRefreshing(false);
      }
    },
    [runDeduped]
  );

  const loadProjects = useCallback(
    async ({ force = false } = {}) => {
      const age = Date.now() - syncedAtRef.current.projects;
      if (!force && syncedAtRef.current.projects > 0 && age < STALE_MS) {
        return cacheRef.current.projects;
      }
      const res = await runDeduped('projects', () =>
        projectsApi.list({ includeAll: 'true', limit: 50 })
      );
      const list = Array.isArray(res?.data) ? res.data : [];
      const ts = Date.now();
      syncedAtRef.current.projects = ts;
      cacheRef.current.projects = list;
      setProjects(list);
      setProjectsSyncedAt(ts);
      return list;
    },
    [runDeduped]
  );

  const loadServices = useCallback(
    async ({ force = false } = {}) => {
      const age = Date.now() - syncedAtRef.current.services;
      if (!force && syncedAtRef.current.services > 0 && age < STALE_MS) {
        return cacheRef.current.services;
      }
      const res = await runDeduped('services', () =>
        servicesApi.list({ includeAll: 'true' })
      );
      const list = Array.isArray(res?.data) ? res.data : [];
      const ts = Date.now();
      syncedAtRef.current.services = ts;
      cacheRef.current.services = list;
      setServices(list);
      setServicesSyncedAt(ts);
      return list;
    },
    [runDeduped]
  );

  const loadAdminProfile = useCallback(
    async ({ force = false } = {}) => {
      const age = Date.now() - syncedAtRef.current.profile;
      if (!force && syncedAtRef.current.profile > 0 && age < STALE_MS) {
        return cacheRef.current.adminProfile;
      }
      const res = await runDeduped('profile', () => profileApi.get());
      const next = res?.data || null;
      if (next) {
        const ts = Date.now();
        syncedAtRef.current.profile = ts;
        cacheRef.current.adminProfile = next;
        setAdminProfile(next);
        setProfileSyncedAt(ts);
      }
      return next;
    },
    [runDeduped]
  );

  const loadInquiries = useCallback(
    async ({ status = 'all', page = 1, force = false } = {}) => {
      const key = `${status}:${page}`;
      const last = inquiriesMetaRef.current[key] || 0;
      if (!force && last > 0 && Date.now() - last < STALE_MS) {
        return cacheRef.current.inquiries[key] || null;
      }
      const res = await runDeduped(`inquiries:${key}`, () =>
        inquiriesApi.list({ status, page, limit: 10 })
      );
      const entry = {
        items: Array.isArray(res?.data) ? res.data : [],
        meta: res?.meta || { page, totalPages: 1, total: 0 },
      };
      const ts = Date.now();
      inquiriesMetaRef.current[key] = ts;
      cacheRef.current.inquiries = { ...cacheRef.current.inquiries, [key]: entry };
      setInquiriesCache((prev) => ({ ...prev, [key]: entry }));
      return entry;
    },
    [runDeduped]
  );

  const updateInquiriesEntry = useCallback((status, page, updater) => {
    const key = `${status}:${page}`;
    setInquiriesCache((prev) => {
      const current = prev[key];
      if (!current) return prev;
      const nextItems =
        typeof updater === 'function' ? updater(current.items) : updater;
      const nextMap = { ...prev, [key]: { ...current, items: nextItems } };
      cacheRef.current.inquiries = nextMap;
      return nextMap;
    });
  }, []);

  const invalidateOverview = useCallback(() => {
    syncedAtRef.current.overview = 0;
  }, []);

  // Preload ALL admin menus once in parallel so switching between any menu is 0ms with zero spinners
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      loadOverview({ force: true, silent: true }),
      loadProjects({ force: true }),
      loadServices({ force: true }),
      loadAdminProfile({ force: true }),
      loadInquiries({ status: 'all', page: 1, force: true }),
    ]).finally(() => {
      if (active) setBootstrapped(true);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh shared overview immediately when local admin mutations emit liveSync
  useEffect(() => {
    return subscribeLiveSync(['projects', 'services', 'inquiries', 'profile'], () => {
      syncedAtRef.current.overview = 0;
      loadOverview({ force: true, silent: true }).catch(() => {});
    });
  }, [loadOverview]);

  // Gentle 60s background check only when tab is visible (no aggressive focus spam)
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadOverview({ silent: true }).catch(() => {});
      }
    }, STALE_MS);

    return () => clearInterval(timer);
  }, [loadOverview]);

  return (
    <AdminDataContext.Provider
      value={{
        bootstrapped,
        overview,
        overviewSyncedAt,
        overviewRefreshing,
        loadOverview,
        invalidateOverview,
        projects,
        projectsSyncedAt,
        setProjects,
        loadProjects,
        services,
        servicesSyncedAt,
        setServices,
        loadServices,
        adminProfile,
        profileSyncedAt,
        setAdminProfile,
        loadAdminProfile,
        inquiriesCache,
        loadInquiries,
        updateInquiriesEntry,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
};

export const useAdminData = () => {
  const ctx = useContext(AdminDataContext);
  if (!ctx) {
    throw new Error('useAdminData must be used within an AdminDataProvider');
  }
  return ctx;
};
