import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Inbox,
  Trash2,
  Mail,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Search,
  Copy,
  Check,
  ExternalLink,
  Clapperboard,
  MessageSquare,
  FileText,
  Download,
  AlertTriangle,
  Send,
  Save,
} from 'lucide-react';
import { inquiriesApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { INQUIRY_STATUSES, BRIEF_REVIEW_STATUSES } from '../../utils/constants';
import { useAdminData } from '../../context/AdminDataContext';
import { emitLiveSync } from '../../utils/liveSync';
import { formatDate, buildWhatsAppUrl } from '../../utils/contact';
import { WhatsAppIcon } from '../../components/common/BrandIcons';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import Toast from '../../components/common/Toast';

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

const AdminInquiries = () => {
  const {
    inquiriesCache,
    loadInquiries: fetchInquiries,
    updateInquiriesEntry,
  } = useAdminData();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const cacheKey = `${statusFilter}:${page}`;
  const cachedEntry = inquiriesCache[cacheKey];
  const inquiries = useMemo(() => cachedEntry?.items || [], [cachedEntry]);
  const meta = cachedEntry?.meta || { page: 1, totalPages: 1, total: 0 };
  const setInquiries = useCallback(
    (updater) => updateInquiriesEntry(statusFilter, page, updater),
    [statusFilter, page, updateInquiriesEntry]
  );
  const [loading, setLoading] = useState(!cachedEntry);
  const [selected, setSelected] = useState(null);
  const [reviewDraft, setReviewDraft] = useState(null);
  const [savingReview, setSavingReview] = useState(false);
  const [sharingBrief, setSharingBrief] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const loadInquiries = useCallback(
    async ({ silent = false, force = false } = {}) => {
      if (!silent && !inquiriesCache[`${statusFilter}:${page}`]) {
        setLoading(true);
      }
      try {
        await fetchInquiries({ status: statusFilter, page, force });
      } catch (err) {
        if (!silent) {
          setToast({ type: 'error', message: getErrorMessage(err, 'Failed to load inquiries.') });
        }
      } finally {
        setLoading(false);
      }
    },
    [fetchInquiries, inquiriesCache, statusFilter, page]
  );

  useEffect(() => {
    document.title = 'Client Inquiries — Shankar Studio CMS';
    if (cachedEntry) {
      setLoading(false);
    }
    loadInquiries({ silent: Boolean(cachedEntry) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page]);

  // Gentle 60s background refresh while tab is visible (no focus reload spam)
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchInquiries({ status: statusFilter, page, force: true }).catch(() => {});
      }
    }, 60_000);

    return () => clearInterval(timer);
  }, [fetchInquiries, statusFilter, page]);

  const visibleInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inquiries;
    return inquiries.filter(
      (inq) =>
        inq.clientName.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        inq.projectType.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
    );
  }, [inquiries, search]);

  const handleStatusChange = async (id, status) => {
    try {
      await inquiriesApi.updateStatus(id, status);
      setInquiries((prev) =>
        prev.map((inq) => (inq._id === id ? { ...inq, status } : inq))
      );
      if (selected?._id === id) {
        setSelected((prev) => (prev ? { ...prev, status } : null));
      }
      emitLiveSync('inquiries');
      setToast({ type: 'success', message: `Inquiry marked as ${status}.` });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to update status.') });
    }
  };

  useEffect(() => {
    if (selected && selected.inquiryKind !== 'general') {
      setReviewDraft({
        briefReviewStatus: selected.briefReviewStatus || 'received',
        adminReviewNotes: selected.adminReviewNotes || '',
        platformsText: Array.isArray(selected.platforms) ? selected.platforms.join(', ') : '',
        duration: selected.duration || '',
        videoCount: selected.videoCount || '',
        deadline: selected.deadline || '',
        budget: selected.budget || '',
      });
    } else {
      setReviewDraft(null);
    }
  }, [selected]);

  const handleSaveReview = async () => {
    if (!selected || !reviewDraft) return;
    setSavingReview(true);
    try {
      const payload = {
        briefReviewStatus: reviewDraft.briefReviewStatus,
        adminReviewNotes: reviewDraft.adminReviewNotes,
        platforms: reviewDraft.platformsText
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean),
        duration: reviewDraft.duration.trim(),
        videoCount: reviewDraft.videoCount.trim(),
        deadline: reviewDraft.deadline.trim(),
        budget: reviewDraft.budget.trim(),
      };
      const res = await inquiriesApi.updateReview(selected._id, payload);
      const updated = res?.data;
      if (updated) {
        setInquiries((prev) => prev.map((inq) => (inq._id === updated._id ? updated : inq)));
        setSelected(updated);
      }
      emitLiveSync('inquiries');
      setToast({ type: 'success', message: 'Brief review saved and PDF refreshed.' });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Could not save brief review.') });
    } finally {
      setSavingReview(false);
    }
  };

  const handleShareBrief = async () => {
    if (!selected) return;
    setSharingBrief(true);
    try {
      const res = await inquiriesApi.shareBrief(selected._id);
      const updated = res?.data?.inquiry;
      if (updated) {
        setInquiries((prev) => prev.map((inq) => (inq._id === updated._id ? updated : inq)));
        setSelected(updated);
      }
      emitLiveSync('inquiries');
      setToast({
        type: res?.data?.emailSent ? 'success' : 'error',
        message: res?.message || 'Brief share attempted.',
      });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Could not email brief PDF.') });
    } finally {
      setSharingBrief(false);
    }
  };

  const handleCopyEmail = async (email) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      setToast({ type: 'error', message: 'Could not copy email.' });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await inquiriesApi.remove(deleteTarget._id);
      if (selected?._id === deleteTarget._id) setSelected(null);
      setDeleteTarget(null);
      setToast({ type: 'success', message: 'Inquiry deleted.' });
      await loadInquiries({ force: true });
      emitLiveSync('inquiries');
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to delete inquiry.') });
    } finally {
      setDeleting(false);
    }
  };

  const selectedWaUrl = selected?.phone
    ? buildWhatsAppUrl(
        selected.phone,
        `Hi ${selected.clientName}, thanks for reaching out about ${selected.projectType}!`
      )
    : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Client Inquiries
          </h1>
          <p className="mt-1 text-sm text-[#CBD5E1]">
            {meta.total} total inquiry record{meta.total === 1 ? '' : 's'}
            {statusFilter !== 'all' ? ` in "${statusFilter}"` : ''}
          </p>
        </div>
      </div>

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#263449] bg-[#101827] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CBD5E1]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, type..."
            className="w-full rounded-xl border border-[#263449] bg-[#080D18] py-2 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[{ value: 'all', label: 'All' }, ...INQUIRY_STATUSES].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === tab.value
                  ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#60A5FA]'
                  : 'border-[#263449] bg-[#080D18] text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Loader label="Loading inquiries..." />
      ) : visibleInquiries.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No inquiries found"
          description={
            statusFilter !== 'all' || search.trim()
              ? 'Try clearing your search or switching status filters.'
              : 'When visitors submit the contact form, their inquiries will appear here.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#263449] bg-[#101827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#263449] bg-[#151F30]/50 text-[11px] uppercase tracking-wider text-[#CBD5E1]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Client</th>
                  <th className="px-5 py-3 font-semibold">Type &amp; Topic</th>
                  <th className="px-5 py-3 font-semibold">Budget / Timeline</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263449]">
                {visibleInquiries.map((inq) => {
                  const isBrief = inq.inquiryKind !== 'general';
                  return (
                    <tr key={inq._id} className="transition-colors hover:bg-[#151F30]/40">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setSelected(inq)}
                          className="flex items-center gap-3 text-left"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#263449] bg-[#151F30] text-xs font-bold text-[#60A5FA]">
                            {getInitials(inq.clientName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#F8FAFC] hover:text-[#60A5FA]">
                              {inq.clientName}
                            </p>
                            <p className="truncate text-xs text-[#CBD5E1]">{inq.email}</p>
                          </div>
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`mb-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            isBrief
                              ? 'bg-[#3B82F6]/15 text-[#60A5FA]'
                              : 'bg-purple-500/15 text-purple-300'
                          }`}
                        >
                          {isBrief ? (
                            <>
                              <Clapperboard className="h-2.5 w-2.5" />
                              Editing Brief
                            </>
                          ) : (
                            <>
                              <MessageSquare className="h-2.5 w-2.5" />
                              Quick Connect
                            </>
                          )}
                        </span>
                        <p className="text-xs text-[#F8FAFC]">{inq.projectType}</p>
                        {inq.inquiryKind !== 'general' && inq.consistencyFlags?.length > 0 && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            Needs Clarification
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#CBD5E1]">
                        {inq.budget || inq.deadline ? (
                          <div>
                            {inq.budget && <p className="text-[#F8FAFC]">{inq.budget}</p>}
                            {inq.deadline && <p>{inq.deadline}</p>}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={inq.status}
                          onChange={(e) => handleStatusChange(inq._id, e.target.value)}
                          aria-label={`Change status for ${inq.clientName}`}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize focus:outline-none ${
                            STATUS_BADGES[inq.status] || STATUS_BADGES.new
                          } bg-[#080D18]`}
                        >
                          {INQUIRY_STATUSES.map((s) => (
                            <option
                              key={s.value}
                              value={s.value}
                              className="bg-[#080D18] text-[#F8FAFC]"
                            >
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#CBD5E1]">
                        {formatDate(inq.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(inq)}
                            className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
                            aria-label="View inquiry details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inq)}
                            className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:border-red-500/50 hover:text-red-400"
                            aria-label="Delete inquiry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#263449] px-5 py-3 text-xs text-[#CBD5E1]">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#263449] bg-[#151F30] px-2.5 py-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#263449] bg-[#151F30] px-2.5 py-1.5 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Structured Inquiry / Project Brief Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D18]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#263449] bg-[#101827] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#263449] pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/15 text-sm font-bold text-[#60A5FA]">
                  {getInitials(selected.clientName)}
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#F8FAFC]">{selected.clientName}</h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1]">
                    <span>{selected.email}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(selected.email)}
                      className="inline-flex items-center gap-1 rounded border border-[#263449] bg-[#151F30] px-1.5 py-0.5 text-[10px] text-[#CBD5E1] hover:text-[#F8FAFC]"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                    {selected.phone && <span>&middot; {selected.phone}</span>}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-[#CBD5E1] hover:text-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      selected.inquiryKind === 'general'
                        ? 'bg-purple-500/15 text-purple-300'
                        : 'bg-[#3B82F6]/15 text-[#60A5FA]'
                    }`}
                  >
                    {selected.inquiryKind === 'general' ? 'Quick Connect' : 'Video Editing Brief'}
                  </span>
                  <span className="rounded-md border border-[#263449] bg-[#151F30] px-2.5 py-0.5 font-medium text-[#F8FAFC]">
                    {selected.projectType}
                  </span>
                </div>
                <span className="text-[#CBD5E1]">
                  Received {formatDate(selected.createdAt)}
                </span>
              </div>

              {/* Brief Specification Grid */}
              {(selected.duration ||
                selected.videoCount ||
                selected.footageStatus ||
                selected.deadline ||
                selected.budget ||
                selected.brandLink ||
                selected.footageUrl ||
                selected.referenceUrl) && (
                <div className="grid gap-3 rounded-xl border border-[#263449] bg-[#080D18] p-4 sm:grid-cols-2">
                  {selected.duration && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Target Length
                      </p>
                      <p className="mt-0.5 text-sm text-[#F8FAFC]">{selected.duration}</p>
                    </div>
                  )}
                  {selected.videoCount && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Quantity
                      </p>
                      <p className="mt-0.5 text-sm text-[#F8FAFC]">{selected.videoCount}</p>
                    </div>
                  )}
                  {selected.footageStatus && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Raw Footage
                      </p>
                      <p className="mt-0.5 text-sm text-[#F8FAFC]">{selected.footageStatus}</p>
                    </div>
                  )}
                  {selected.deadline && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Deadline
                      </p>
                      <p className="mt-0.5 text-sm text-[#F8FAFC]">{selected.deadline}</p>
                    </div>
                  )}
                  {selected.budget && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Estimated Budget
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#60A5FA]">
                        {selected.budget}
                      </p>
                    </div>
                  )}
                  {selected.brandLink && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Brand / Social
                      </p>
                      <a
                        href={selected.brandLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-sm text-[#60A5FA] hover:underline"
                      >
                        Open Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                  {selected.footageUrl && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Footage Link
                      </p>
                      <a
                        href={selected.footageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-sm text-[#60A5FA] hover:underline"
                      >
                        Open Raw Footage
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                  {selected.referenceUrl && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Reference Style
                      </p>
                      <a
                        href={selected.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-sm text-[#60A5FA] hover:underline"
                      >
                        Watch Reference
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Platforms & Extras Chips */}
              {(selected.platforms?.length > 0 || selected.extras?.length > 0) && (
                <div className="space-y-3">
                  {selected.platforms?.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Platforms / Aspect Ratio
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.platforms.map((p) => (
                          <span
                            key={p}
                            className="rounded-md border border-[#263449] bg-[#151F30] px-2.5 py-1 text-xs text-[#F8FAFC]"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.extras?.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Editing Extras
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.extras.map((ex) => (
                          <span
                            key={ex}
                            className="rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-2.5 py-1 text-xs text-[#93C5FD]"
                          >
                            {ex}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  {selected.inquiryKind === 'general' ? 'Message' : 'Creative Direction (Client Submission)'}
                </p>
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-[#263449] bg-[#080D18] p-4 text-sm leading-relaxed text-[#F8FAFC]">
                  {selected.message}
                </p>
              </div>

              {/* Admin Brief Review & Consistency Resolution */}
              {selected.inquiryKind !== 'general' && reviewDraft && (
                <div className="space-y-4 rounded-2xl border border-[#263449] bg-[#080D18] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                      Brief Review &amp; PDF Controls
                    </p>
                    {selected.briefSharedAt && (
                      <span className="text-[11px] text-emerald-300">
                        Last shared: {formatDate(selected.briefSharedAt)}
                      </span>
                    )}
                  </div>

                  {selected.consistencyFlags?.length > 0 && (
                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                      <p className="flex items-center gap-1.5 font-semibold text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Some project specifications require confirmation before production begins.
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-amber-100/90">
                        {selected.consistencyFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                        Review Status
                      </label>
                      <select
                        value={reviewDraft.briefReviewStatus}
                        onChange={(e) =>
                          setReviewDraft((prev) => ({ ...prev, briefReviewStatus: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      >
                        {BRIEF_REVIEW_STATUSES.map((rs) => (
                          <option key={rs.value} value={rs.value}>
                            {rs.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                        Target Format / Ratio (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={reviewDraft.platformsText}
                        onChange={(e) =>
                          setReviewDraft((prev) => ({ ...prev, platformsText: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                        Video Duration
                      </label>
                      <input
                        type="text"
                        value={reviewDraft.duration}
                        onChange={(e) =>
                          setReviewDraft((prev) => ({ ...prev, duration: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                        Number of Videos
                      </label>
                      <input
                        type="text"
                        value={reviewDraft.videoCount}
                        onChange={(e) =>
                          setReviewDraft((prev) => ({ ...prev, videoCount: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                        Expected Delivery
                      </label>
                      <input
                        type="text"
                        value={reviewDraft.deadline}
                        onChange={(e) =>
                          setReviewDraft((prev) => ({ ...prev, deadline: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                        Estimated Budget
                      </label>
                      <input
                        type="text"
                        value={reviewDraft.budget}
                        onChange={(e) =>
                          setReviewDraft((prev) => ({ ...prev, budget: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#CBD5E1]">
                      Additional Notes (shown separately in PDF under Section 6)
                    </label>
                    <textarea
                      rows={3}
                      value={reviewDraft.adminReviewNotes}
                      onChange={(e) =>
                        setReviewDraft((prev) => ({ ...prev, adminReviewNotes: e.target.value }))
                      }
                      placeholder="Add clarified specs, confirmed turnaround details, or follow-up notes..."
                      className="w-full resize-y rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveReview}
                      disabled={savingReview}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/40 bg-[#3B82F6]/15 px-3.5 py-2 text-xs font-semibold text-[#93C5FD] hover:bg-[#3B82F6]/25 disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingReview ? 'Saving...' : 'Save Review & Refresh PDF'}
                    </button>
                    <button
                      type="button"
                      onClick={handleShareBrief}
                      disabled={sharingBrief}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sharingBrief ? 'Sending PDF...' : 'Share Brief PDF with Client'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#263449] pt-4">
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(
                      `Re: ${selected.projectType}`
                    )}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2563EB]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Reply by Email
                  </a>
                  {selectedWaUrl && (
                    <a
                      href={selectedWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                  {selected.inquiryKind !== 'general' && (
                    <>
                      <a
                        href={inquiriesApi.getAdminPdfUrl(selected._id, false)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#3B82F6]/35 bg-[#3B82F6]/10 px-3.5 py-2 text-xs font-semibold text-[#93C5FD] hover:bg-[#3B82F6]/20"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        View PDF
                      </a>
                      <a
                        href={inquiriesApi.getAdminPdfUrl(selected._id, true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#263449] bg-[#151F30] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#3B82F6]/50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {INQUIRY_STATUSES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => handleStatusChange(selected._id, s.value)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${
                        selected.status === s.value
                          ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#60A5FA]'
                          : 'border-[#263449] bg-[#151F30] text-[#CBD5E1] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete inquiry?"
        description={`This inquiry from "${deleteTarget?.clientName || ''}" will be permanently deleted.`}
        confirmLabel="Delete Inquiry"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminInquiries;
