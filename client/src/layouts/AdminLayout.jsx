import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Film,
  Layers,
  UserCircle,
  Inbox,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../services/portfolioService';
import { subscribeLiveSync } from '../utils/liveSync';
import { adminPath, IS_ADMIN_ONLY, PUBLIC_SITE_URL } from '../utils/appMode';
import { CINEMATIC_EASE } from '../components/common/MotionPrimitives';

const ADMIN_NAV = [
  { to: adminPath(), label: 'Overview', icon: LayoutDashboard, end: true },
  { to: adminPath('projects'), label: 'Projects', icon: Film },
  { to: adminPath('services'), label: 'Services', icon: Layers },
  { to: adminPath('profile'), label: 'Profile', icon: UserCircle },
  { to: adminPath('inquiries'), label: 'Inquiries', icon: Inbox, showBadge: true },
];

const PAGE_META = {
  [adminPath()]: { title: 'Dashboard Overview', subtitle: 'Manage your portfolio, services & client leads' },
  [adminPath('projects')]: { title: 'Projects Library', subtitle: 'Upload, organize, publish & feature your edits' },
  [adminPath('services')]: { title: 'Services Catalog', subtitle: 'Configure the editing services shown publicly' },
  [adminPath('profile')]: { title: 'Profile & Branding', subtitle: 'Live identity, rotating taglines & contact channels' },
  [adminPath('inquiries')]: { title: 'Client Inquiries', subtitle: 'Track leads, update status & respond quickly' },
};

const AdminLayout = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newInquiriesCount, setNewInquiriesCount] = useState(0);
  const [clarificationCount, setClarificationCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchCounts = () => {
      adminApi
        .getOverview()
        .then((res) => {
          if (active) {
            setNewInquiriesCount(res?.data?.stats?.newInquiries ?? 0);
            setClarificationCount(res?.data?.stats?.needsClarification ?? 0);
          }
        })
        .catch(() => {});
    };

    fetchCounts();

    const unsubscribe = subscribeLiveSync(['inquiries', 'projects', 'services'], fetchCounts);
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') fetchCounts();
    }, 20000);
    const onFocus = () => fetchCounts();
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      unsubscribe();
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [location.pathname]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate(adminPath('login'), { replace: true });
  };

  const currentMeta = PAGE_META[location.pathname] || PAGE_META[adminPath()];
  const liveSiteHref = IS_ADMIN_ONLY ? PUBLIC_SITE_URL || '' : '/';
  const initials = (admin?.name || 'SK')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderNavItems = (mobile = false) => (
    <nav className="mt-6 flex flex-col gap-1" aria-label="Admin navigation">
      <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#CBD5E1]">
        Workspace
      </p>
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[#60A5FA]'
                  : 'text-[#CBD5E1] hover:bg-[#151F30]/70 hover:text-[#F8FAFC]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && !mobile && (
                  <motion.span
                    layoutId="adminNavActive"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/12"
                  />
                )}
                {isActive && mobile && (
                  <span className="absolute inset-0 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/12" />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.showBadge && (newInquiriesCount > 0 || clarificationCount > 0) && (
                  <span className="relative z-10 flex items-center gap-1">
                    {clarificationCount > 0 && (
                      <span
                        title={`${clarificationCount} brief(s) need clarification`}
                        className="h-2 w-2 rounded-full bg-amber-400"
                      />
                    )}
                    {newInquiriesCount > 0 && (
                      <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#3B82F6] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {newInquiriesCount > 99 ? '99+' : newInquiriesCount}
                      </span>
                    )}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#080D18] text-[#F8FAFC] lg:flex">
      {/* Desktop Sticky Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#263449] bg-[#0C1322] px-4 py-6 lg:flex">
        <Link to={adminPath()} className="flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/15 text-[#60A5FA] shadow-sm">
            <Film className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-sm font-bold tracking-tight text-[#F8FAFC]">
              Shankar Studio
            </p>
            <p className="text-[11px] font-medium text-[#CBD5E1]">Portfolio CMS</p>
          </div>
        </Link>

        {renderNavItems(false)}

        {/* Sidebar Footer */}
        <div className="mt-auto space-y-2.5 border-t border-[#263449] pt-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#263449] bg-[#101827] px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6]/20 text-xs font-bold text-[#60A5FA]">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">{admin?.name}</p>
              <p className="truncate text-[11px] text-[#CBD5E1]">{admin?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {liveSiteHref ? (
              <a
                href={liveSiteHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#263449] bg-[#101827] px-2.5 py-2 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Live Site
              </a>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/5 px-2.5 py-2 text-[11px] font-medium text-red-400 transition-colors hover:border-red-500/40 hover:bg-red-500/15"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#263449] bg-[#080D18]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#F8FAFC] lg:hidden"
              aria-label="Toggle admin menu"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#F8FAFC] sm:text-base">
                {currentMeta.title}
              </p>
              <p className="hidden truncate text-xs text-[#CBD5E1] sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {liveSiteHref && (
              <a
                href={liveSiteHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F8FAFC] sm:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Portfolio
              </a>
            )}
            {location.pathname !== adminPath('projects') && (
              <Link
                to={adminPath('projects')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2563EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Manage Projects</span>
                <span className="sm:hidden">Projects</span>
              </Link>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: CINEMATIC_EASE }}
              className="overflow-hidden border-b border-[#263449] bg-[#0C1322] px-4 pb-5 pt-1 lg:hidden"
            >
              {renderNavItems(true)}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#263449] pt-4">
                <Link
                  to="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs font-medium text-[#CBD5E1]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Live Site
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Page Content with Subtle Route Transition */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: CINEMATIC_EASE }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
