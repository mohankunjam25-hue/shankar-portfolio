import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Film,
  Eye,
  Layers,
  Inbox,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Database,
  CloudUpload,
  Mail,
  UserCircle,
  Plus,
  Star,
  User,
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Send,
  Users,
  Pause,
  Play,
} from 'lucide-react';
import { adminApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { formatDate, getCloudinaryOptimizedThumb } from '../../utils/contact';
import { useProfile } from '../../context/ProfileContext';
import { useAuth } from '../../context/AuthContext';
import { adminPath } from '../../utils/appMode';
import { subscribeLiveSync } from '../../utils/liveSync';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

const STATUS_BADGES = {
  new: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
  contacted: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

const getInitials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

const AdminDashboard = () => {
  const { profile } = useProfile();
  const { admin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [error, setError] = useState(null);

  const loadOverview = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await adminApi.getOverview();
      setData(res.data);
      setLastSyncedAt(res?.data?.serverTime || new Date().toISOString());
    } catch (err) {
      if (!silent) {
        setError(getErrorMessage(err, 'Could not load dashboard overview.'));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Dashboard Overview — Shankar Studio CMS';
    loadOverview();
  }, [loadOverview]);

  // Real-time cross-tab sync + background polling when autoSync is enabled
  useEffect(() => {
    const unsubscribe = subscribeLiveSync(['projects', 'services', 'inquiries', 'profile'], () => {
      loadOverview({ silent: true });
    });

    if (!autoSync) {
      return unsubscribe;
    }

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadOverview({ silent: true });
      }
    }, 15000);

    const onFocus = () => loadOverview({ silent: true });
    window.addEventListener('focus', onFocus);

    return () => {
      unsubscribe();
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [autoSync, loadOverview]);

  if (loading) return <Loader label="Loading dashboard metrics..." />;

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Dashboard unavailable"
        description={error}
        action={
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-2 rounded-lg border border-[#263449] bg-[#151F30] px-4 py-2 text-sm font-medium text-[#F8FAFC]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        }
      />
    );
  }

  const stats = data?.stats || {};
  const recentInquiries = data?.recentInquiries || [];
  const cloudinaryConfigured = Boolean(data?.integrations?.cloudinaryConfigured);
  const emailConfigured = Boolean(data?.integrations?.emailConfigured);
  const emailProvider = data?.integrations?.emailProvider || 'none';
  const googleAuthConfigured = Boolean(data?.integrations?.googleAuthConfigured);
  const profileImgUrl = getCloudinaryOptimizedThumb(profile?.profileImage);
  const lastSyncLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

  const statCards = [
    {
      label: 'Total Projects',
      value: stats.totalProjects ?? 0,
      sub: `${stats.featuredProjects ?? 0} marked featured`,
      icon: Film,
      to: adminPath('projects'),
    },
    {
      label: 'Published Live',
      value: stats.publishedProjects ?? 0,
      sub: `${Math.max(0, (stats.totalProjects ?? 0) - (stats.publishedProjects ?? 0))} in drafts`,
      icon: Eye,
      to: adminPath('projects'),
    },
    {
      label: 'Editing Services',
      value: stats.totalServices ?? 0,
      sub: `${stats.activeServices ?? 0} active publicly`,
      icon: Layers,
      to: adminPath('services'),
    },
    {
      label: 'New Inquiries',
      value: stats.newInquiries ?? 0,
      sub: `${stats.totalInquiries ?? 0} total received`,
      icon: Inbox,
      to: adminPath('inquiries'),
      highlight: (stats.newInquiries ?? 0) > 0,
    },
  ];

  const channels = [
    { label: 'Instagram', ready: Boolean(profile?.socialLinks?.instagram) },
    { label: 'WhatsApp', ready: Boolean(profile?.socialLinks?.whatsapp) },
    { label: 'Email', ready: Boolean(profile?.socialLinks?.email) },
    { label: 'Profile Photo', ready: Boolean(profile?.profileImage) },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#263449] bg-gradient-to-r from-[#101827] via-[#101827] to-[#151F30] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
            Welcome back
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
            {admin?.name || profile?.name || 'Shankar Kashyap'}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#CBD5E1]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                autoSync
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
                  : 'border-[#263449] bg-[#080D18] text-[#CBD5E1]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  autoSync ? 'animate-pulse bg-emerald-400' : 'bg-[#94A3B8]'
                }`}
              />
              {autoSync ? 'Live Sync On' : 'Auto-Sync Paused'}
            </span>
            <span className="text-xs text-[#CBD5E1]">
              Last synced: <span className="font-mono text-[#F8FAFC]">{lastSyncLabel}</span>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAutoSync((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#263449] bg-[#080D18] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
          >
            {autoSync ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoSync ? 'Pause Live' : 'Resume Live'}
          </button>
          <button
            type="button"
            onClick={() => loadOverview({ silent: true })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#60A5FA]' : ''}`} />
            Refresh
          </button>
          <Link
            to={adminPath('projects')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" />
            Upload Project
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`group rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                card.highlight
                  ? 'border-[#3B82F6]/50 bg-[#3B82F6]/10 hover:border-[#60A5FA]'
                  : 'border-[#263449] bg-[#101827] hover:border-[#3B82F6]/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">{card.label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#263449] bg-[#151F30] text-[#60A5FA] transition-colors group-hover:border-[#3B82F6]/40">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                {card.value}
              </p>
              <p className="mt-1.5 flex items-center justify-between text-xs text-[#CBD5E1]">
                <span>{card.sub}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:text-[#60A5FA] group-hover:opacity-100" />
              </p>
            </Link>
          );
        })}
      </div>

      {/* Project Brief Review Pipeline (Live MongoDB Counts) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to={adminPath('inquiries')}
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs transition-colors ${
            (stats.needsClarification ?? 0) > 0
              ? 'border-amber-500/40 bg-amber-500/10 hover:border-amber-400'
              : 'border-[#263449] bg-[#101827] hover:border-[#3B82F6]/50'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <AlertTriangle
              className={`h-4 w-4 ${
                (stats.needsClarification ?? 0) > 0 ? 'text-amber-400' : 'text-[#CBD5E1]'
              }`}
            />
            <span className="font-medium text-[#F8FAFC]">Needs Clarification</span>
          </span>
          <span className="font-mono text-sm font-bold text-[#F8FAFC]">
            {stats.needsClarification ?? 0}
          </span>
        </Link>

        <Link
          to={adminPath('inquiries')}
          className="flex items-center justify-between rounded-xl border border-[#263449] bg-[#101827] px-4 py-3 text-xs transition-colors hover:border-[#3B82F6]/50"
        >
          <span className="flex items-center gap-2.5">
            <FileCheck2 className="h-4 w-4 text-[#60A5FA]" />
            <span className="font-medium text-[#F8FAFC]">Briefs Ready to Share</span>
          </span>
          <span className="font-mono text-sm font-bold text-[#F8FAFC]">
            {stats.readyToShare ?? 0}
          </span>
        </Link>

        <Link
          to={adminPath('inquiries')}
          className="flex items-center justify-between rounded-xl border border-[#263449] bg-[#101827] px-4 py-3 text-xs transition-colors hover:border-[#3B82F6]/50"
        >
          <span className="flex items-center gap-2.5">
            <Send className="h-4 w-4 text-emerald-400" />
            <span className="font-medium text-[#F8FAFC]">Shared Brief PDFs</span>
          </span>
          <span className="font-mono text-sm font-bold text-[#F8FAFC]">
            {stats.sharedBriefs ?? 0}
          </span>
        </Link>

        <div className="flex items-center justify-between rounded-xl border border-[#263449] bg-[#101827] px-4 py-3 text-xs">
          <span className="flex items-center gap-2.5">
            <Users className="h-4 w-4 text-[#60A5FA]" />
            <span className="font-medium text-[#F8FAFC]">Registered Clients</span>
          </span>
          <span className="font-mono text-sm font-bold text-[#F8FAFC]">
            {stats.googleClients ?? 0}
          </span>
        </div>
      </div>

      {/* System Integrations Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs">
          <Database className="h-4 w-4 shrink-0 text-emerald-400" />
          <div className="min-w-0">
            <p className="font-semibold text-[#F8FAFC]">MongoDB Connected</p>
            <p className="text-[#CBD5E1]">Live database ready</p>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs ${
            cloudinaryConfigured
              ? 'border-emerald-500/25 bg-emerald-500/5'
              : 'border-amber-500/30 bg-amber-500/10'
          }`}
        >
          <CloudUpload
            className={`h-4 w-4 shrink-0 ${
              cloudinaryConfigured ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          <div className="min-w-0">
            <p className="font-semibold text-[#F8FAFC]">
              Cloudinary {cloudinaryConfigured ? 'Connected' : 'Not Configured'}
            </p>
            <p className="text-[#CBD5E1]">
              {cloudinaryConfigured
                ? 'Signed video & image uploads active'
                : 'Add API keys in server/.env'}
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs ${
            emailConfigured
              ? 'border-emerald-500/25 bg-emerald-500/5'
              : 'border-amber-500/30 bg-amber-500/10'
          }`}
        >
          <Mail
            className={`h-4 w-4 shrink-0 ${
              emailConfigured ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          <div className="min-w-0">
            <p className="font-semibold text-[#F8FAFC]">
              Email Alerts {emailConfigured ? 'Active' : 'Not Configured'}
            </p>
            <p className="text-[#CBD5E1]">
              {emailConfigured
                ? `Sending via ${emailProvider.toUpperCase()}`
                : 'Set SMTP or Resend keys in server/.env'}
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs ${
            googleAuthConfigured
              ? 'border-emerald-500/25 bg-emerald-500/5'
              : 'border-amber-500/30 bg-amber-500/10'
          }`}
        >
          <ShieldCheck
            className={`h-4 w-4 shrink-0 ${
              googleAuthConfigured ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          <div className="min-w-0">
            <p className="font-semibold text-[#F8FAFC]">
              Google Auth {googleAuthConfigured ? 'Active' : 'Not Configured'}
            </p>
            <p className="text-[#CBD5E1]">
              {googleAuthConfigured
                ? 'Verified client login enabled'
                : 'Add GOOGLE_CLIENT_ID in server/.env'}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Recent Inquiries */}
        <div className="rounded-2xl border border-[#263449] bg-[#101827] xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[#263449] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Inquiries</h2>
              <p className="text-xs text-[#CBD5E1]">Latest project leads submitted publicly</p>
            </div>
            <Link
              to={adminPath('inquiries')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#263449] bg-[#151F30] px-3 py-1.5 text-xs font-medium text-[#60A5FA] transition-colors hover:border-[#3B82F6]/50"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentInquiries.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Inbox className="mx-auto h-7 w-7 text-[#CBD5E1]" />
              <p className="mt-2.5 text-sm font-medium text-[#F8FAFC]">No inquiries yet</p>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                When visitors submit the contact form, they will appear right here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#263449] bg-[#151F30]/40 text-[11px] uppercase tracking-wider text-[#CBD5E1]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Client</th>
                    <th className="px-5 py-3 font-semibold">Project Type</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263449]">
                  {recentInquiries.map((inq) => (
                    <tr key={inq._id} className="transition-colors hover:bg-[#151F30]/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#263449] bg-[#151F30] text-[11px] font-bold text-[#60A5FA]">
                            {getInitials(inq.clientName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#F8FAFC]">
                              {inq.clientName}
                            </p>
                            <p className="truncate text-xs text-[#CBD5E1]">{inq.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#CBD5E1]">{inq.projectType}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                            STATUS_BADGES[inq.status] || STATUS_BADGES.new
                          }`}
                        >
                          {inq.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-[#CBD5E1]">
                        {formatDate(inq.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Snapshot Column */}
        <div className="space-y-6 xl:col-span-4">
          {/* Live Profile Snapshot */}
          <div className="rounded-2xl border border-[#263449] bg-[#101827] p-5">
            <div className="flex items-center gap-3.5">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#263449] bg-[#151F30]">
                {profileImgUrl ? (
                  <img
                    src={profileImgUrl}
                    alt={profile.name}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
                    <User className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#F8FAFC]">
                  {profile?.name || 'Shankar Kashyap'}
                </p>
                <p className="truncate text-xs text-[#CBD5E1]">
                  {profile?.editingSoftware || 'CapCut'} Editor
                </p>
              </div>
            </div>

            <p className="mt-4 rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-xs italic text-[#CBD5E1]">
              &ldquo;{profile?.tagline || 'Turning Ideas Into Visual Stories.'}&rdquo;
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {channels.map((c) => (
                <div
                  key={c.label}
                  className="flex items-center gap-2 rounded-lg border border-[#263449] bg-[#151F30]/60 px-2.5 py-2 text-xs"
                >
                  {c.ready ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  )}
                  <span className={c.ready ? 'text-[#F8FAFC]' : 'text-[#CBD5E1]'}>
                    {c.label}
                  </span>
                </div>
              ))}
            </div>

            <Link
              to={adminPath('profile')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
            >
              <UserCircle className="h-3.5 w-3.5" />
              Edit Profile &amp; Taglines
            </Link>
          </div>

          {/* Quick Actions */}
          <div className="rounded-2xl border border-[#263449] bg-[#101827] p-5">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Quick Actions</h2>
            <div className="mt-3 space-y-2">
              <Link
                to={adminPath('projects')}
                className="flex items-center justify-between rounded-xl border border-[#263449] bg-[#151F30]/50 px-3.5 py-2.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/50"
              >
                <span className="flex items-center gap-2.5">
                  <Star className="h-3.5 w-3.5 text-[#60A5FA]" />
                  Manage Featured Work
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#CBD5E1]" />
              </Link>
              <Link
                to={adminPath('services')}
                className="flex items-center justify-between rounded-xl border border-[#263449] bg-[#151F30]/50 px-3.5 py-2.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/50"
              >
                <span className="flex items-center gap-2.5">
                  <Layers className="h-3.5 w-3.5 text-[#60A5FA]" />
                  Update Editing Services
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#CBD5E1]" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
