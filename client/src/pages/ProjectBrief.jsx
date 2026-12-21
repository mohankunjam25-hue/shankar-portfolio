import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
  Film,
  Loader2,
  Link2,
  Send,
  Clock,
  FolderOpen,
  Sparkles,
  Type,
  Palette,
  Volume2,
  Music,
  Image as ImageIcon,
  Wand2,
  UploadCloud,
  CalendarClock,
  Layers,
  Zap,
  ShieldCheck,
  User,
  LogOut,
  FileText,
  Lock,
  MailCheck,
  X,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/common/BrandIcons';
import Loader from '../components/common/Loader';
import { inquiriesApi } from '../services/portfolioService';
import { getErrorMessage } from '../services/apiClient';
import { PROJECT_CATEGORIES } from '../utils/constants';
import { getIconComponent } from '../utils/iconMap';
import { buildWhatsAppUrl } from '../utils/contact';
import { useProfile } from '../context/ProfileContext';
import { useClientAuth } from '../context/ClientAuthContext';
import { emitLiveSync } from '../utils/liveSync';
import { CINEMATIC_EASE } from '../components/common/MotionPrimitives';

const STEPS = [
  { id: 1, title: 'Format & Scope', desc: 'Pick service & video style' },
  { id: 2, title: 'Footage & Extras', desc: 'Assets, links & add-ons' },
  { id: 3, title: 'Schedule & Contact', desc: 'Timeline, budget & send' },
];

const ASPECT_CARDS = [
  {
    value: '9:16 Reels / Shorts',
    ratioLabel: '9:16',
    sub: 'Reels / Shorts',
    frameClass: 'h-10 w-6',
  },
  {
    value: '16:9 YouTube',
    ratioLabel: '16:9',
    sub: 'YouTube / Wide',
    frameClass: 'h-6 w-11',
  },
  {
    value: '1:1 Square',
    ratioLabel: '1:1',
    sub: 'Feed / Post',
    frameClass: 'h-8 w-8',
  },
  {
    value: 'Multiple Formats',
    ratioLabel: 'Multi',
    sub: 'Cross-platform',
    frameClass: 'h-8 w-10',
  },
];

const DURATION_OPTIONS = [
  'Under 60 sec',
  '1–3 min',
  '5–10 min',
  '10+ min',
  'Not sure yet',
];

const VIDEO_COUNT_OPTIONS = [
  '1 video',
  '2–5 videos',
  '6–10 videos',
  'Monthly retainer',
];

const FOOTAGE_CARDS = [
  {
    value: 'Ready to share',
    title: 'Ready to Share',
    sub: 'I already have raw clips ready to upload or send.',
    icon: UploadCloud,
  },
  {
    value: 'Filming soon',
    title: 'Filming Soon',
    sub: 'Planning the shoot and booking an editor ahead.',
    icon: CalendarClock,
  },
  {
    value: 'Need stock footage',
    title: 'Need Stock Help',
    sub: 'Will combine my clips/script with stock B-roll.',
    icon: Layers,
  },
];

const EXTRAS_CARDS = [
  { value: 'Dynamic Captions', label: 'Dynamic Captions', icon: Type },
  { value: 'Motion Text / Titles', label: 'Motion Titles', icon: Wand2 },
  { value: 'Color Grading', label: 'Color Grading', icon: Palette },
  { value: 'Sound Design / SFX', label: 'Sound Design / SFX', icon: Volume2 },
  { value: 'Music Sync', label: 'Beat / Music Sync', icon: Music },
  { value: 'Thumbnail', label: 'Thumbnail Design', icon: ImageIcon },
];

const DEADLINE_CARDS = [
  { value: 'Urgent (24–48 hrs)', title: 'Urgent', sub: '24–48 hrs', icon: Zap },
  { value: '3–5 Days', title: 'Standard', sub: '3–5 Days', icon: Clock },
  { value: '1–2 Weeks', title: 'Relaxed', sub: '1–2 Weeks', icon: CalendarClock },
  { value: 'Flexible', title: 'Flexible', sub: 'No rush', icon: Sparkles },
];

const BUDGET_OPTIONS = [
  'Under ₹1,000',
  '₹1,000 – ₹3,000',
  '₹3,000 – ₹8,000',
  '₹8,000+',
  "Let's discuss",
];

const STATUS_BADGE_MAP = {
  new: 'border-[#3B82F6]/35 bg-[#3B82F6]/15 text-[#93C5FD]',
  contacted: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  completed: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
};

const formatShortDate = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

const inputClass =
  'w-full rounded-xl border border-[#263449] bg-[#080D18] px-4 py-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] transition-all focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20';

const ProjectBrief = () => {
  const { profile, services } = useProfile();
  const {
    clientUser,
    isClientAuthenticated,
    googleClientId,
    googleConfigured,
    loading: authLoading,
    loginWithGoogle,
    logoutClient,
    refreshClientSession,
  } = useClientAuth();
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service') || '';

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [submitError, setSubmitError] = useState(null);
  const [submittedData, setSubmittedData] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Google Auth UI state
  const [authError, setAuthError] = useState(null);
  const [signingIn, setSigningIn] = useState(false);

  // My Briefs modal state
  const [briefsOpen, setBriefsOpen] = useState(false);
  const [myBriefs, setMyBriefs] = useState([]);
  const [expandedBriefId, setExpandedBriefId] = useState(null);
  const [briefsLoading, setBriefsLoading] = useState(false);
  const [briefsError, setBriefsError] = useState(null);

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      clientName: '',
      email: '',
      phone: '',
      brandLink: '',
      projectType: preselectedService,
      duration: '',
      videoCount: '',
      footageStatus: 'Ready to share',
      footageUrl: '',
      referenceUrl: '',
      deadline: '',
      budget: '',
      message: '',
      website: '',
    },
  });

  useEffect(() => {
    document.title = `Start a Project — ${profile.name || 'Shankar Kashyap'} Studio`;
  }, [profile.name]);

  useEffect(() => {
    if (preselectedService) {
      setValue('projectType', preselectedService, { shouldValidate: true });
    }
  }, [preselectedService, setValue]);

  // Keep form synced with verified Google account details
  useEffect(() => {
    if (clientUser) {
      setValue('email', clientUser.email || '', { shouldValidate: true });
      const currentName = getValues('clientName');
      if (!currentName && clientUser.name) {
        setValue('clientName', clientUser.name, { shouldValidate: true });
      }
    }
  }, [clientUser, setValue, getValues]);

  const handleGoogleSuccess = async (credentialResponse) => {
    setAuthError(null);
    if (!credentialResponse?.credential) {
      setAuthError('Google did not return a valid credential. Please try again.');
      return;
    }
    setSigningIn(true);
    try {
      await loginWithGoogle(credentialResponse.credential);
    } catch (err) {
      setAuthError(getErrorMessage(err, 'Google Sign-In failed. Please try again.'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    setBriefsOpen(false);
    setMyBriefs([]);
    setSubmittedData(null);
    setStep(1);
    await logoutClient();
  };

  const openMyBriefs = useCallback(async () => {
    setBriefsOpen(true);
    setBriefsError(null);
    setBriefsLoading(true);
    try {
      const res = await inquiriesApi.mine();
      const rows = Array.isArray(res?.data) ? res.data : [];
      setMyBriefs(rows);
      setExpandedBriefId(rows[0]?._id || null);
    } catch (err) {
      setBriefsError(getErrorMessage(err, 'Could not load your submitted briefs.'));
    } finally {
      setBriefsLoading(false);
    }
  }, []);

  const startNewBrief = () => {
    setSubmittedData(null);
    setStep(1);
    setDirection(-1);
    setSubmitError(null);
    setFieldErrors({});
  };

  const serviceCards =
    services.length > 0
      ? services.map((s) => ({ title: s.title, icon: s.icon || 'Film' }))
      : PROJECT_CATEGORIES.map((cat) => ({ title: cat, icon: 'Film' }));

  const live = watch();

  const toggleMulti = (list, setList, value, fieldName) => {
    const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
    setList(next);
    if (fieldName && next.length > 0) {
      clearFieldError(fieldName);
    }
  };

  const goToStep = (nextStep) => {
    setDirection(nextStep > step ? 1 : -1);
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateStep1 = () => {
    const errs = {};
    if (!getValues('projectType')) {
      errs.projectType = 'Please select an editing service.';
    }
    if (selectedPlatforms.length === 0) {
      errs.platforms = 'Select at least one target format / aspect ratio.';
    }
    if (!getValues('duration')) {
      errs.duration = 'Select the expected final video length.';
    }
    if (!getValues('videoCount')) {
      errs.videoCount = 'Select the quantity / batch size.';
    }
    setFieldErrors((prev) => ({
      ...prev,
      projectType: errs.projectType,
      platforms: errs.platforms,
      duration: errs.duration,
      videoCount: errs.videoCount,
    }));
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = async () => {
    const errs = {};
    const status = getValues('footageStatus');
    const url = (getValues('footageUrl') || '').trim();
    if (!status) {
      errs.footageStatus = 'Please select your raw footage status.';
    }
    if (status === 'Ready to share') {
      if (!url) {
        errs.footageUrl = 'Raw footage link is required when clips are ready to share.';
      } else if (!/^https?:\/\/.+/i.test(url)) {
        errs.footageUrl = 'Please enter a valid link starting with https://';
      }
    }
    setFieldErrors((prev) => ({
      ...prev,
      footageStatus: errs.footageStatus,
      footageUrl: errs.footageUrl,
    }));
    const rhfOk = await trigger(['footageUrl', 'referenceUrl']);
    return Object.keys(errs).length === 0 && rhfOk;
  };

  const handleNext = async () => {
    setSubmitError(null);
    if (step === 1) {
      if (!validateStep1()) {
        setSubmitError('Please fill in all required (*) video details to continue.');
        return;
      }
      goToStep(2);
      return;
    }
    if (step === 2) {
      const ok = await validateStep2();
      if (!ok) {
        setSubmitError('Please complete the required (*) footage details to continue.');
        return;
      }
      goToStep(3);
    }
  };

  const onSubmit = async (values) => {
    setSubmitError(null);

    // Final safety check across Step 1, Step 2 & Step 3 required fields
    if (!validateStep1()) {
      setSubmitError('Please complete all required (*) fields in Step 1 before submitting.');
      goToStep(1);
      return;
    }
    const step2Errs = {};
    const trimmedFootage = (values.footageUrl || '').trim();
    if (!values.footageStatus) {
      step2Errs.footageStatus = 'Please select your raw footage status.';
    }
    if (
      values.footageStatus === 'Ready to share' &&
      (!trimmedFootage || !/^https?:\/\/.+/i.test(trimmedFootage))
    ) {
      step2Errs.footageUrl = 'Please share a valid raw footage link (starting with https://).';
    }
    if (Object.keys(step2Errs).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...step2Errs }));
      setSubmitError('Please complete all required (*) footage details in Step 2.');
      goToStep(2);
      return;
    }

    const step3Errs = {};
    if (!values.deadline) {
      step3Errs.deadline = 'Please select your preferred turnaround timeline.';
    }
    if (!values.budget) {
      step3Errs.budget = 'Please select an estimated budget range.';
    }
    if (Object.keys(step3Errs).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...step3Errs }));
      setSubmitError('Please select both your turnaround timeline and estimated budget.');
      return;
    }

    try {
      const res = await inquiriesApi.create({
        inquiryKind: 'project_brief',
        clientName: values.clientName.trim(),
        email: values.email.trim(),
        phone: values.phone?.trim() || '',
        brandLink: values.brandLink?.trim() || '',
        projectType: values.projectType,
        platforms: selectedPlatforms,
        duration: values.duration || '',
        videoCount: values.videoCount || '',
        footageStatus: values.footageStatus || '',
        footageUrl: values.footageUrl?.trim() || '',
        extras: selectedExtras,
        referenceUrl: values.referenceUrl?.trim() || '',
        deadline: values.deadline || '',
        budget: values.budget || '',
        message: values.message.trim(),
        website: values.website || '',
      });
      setSubmittedData({
        id: res?.data?._id || '',
        message:
          res?.message ||
          'Project brief received! Shankar will review your details and reply soon.',
        referenceId: res?.data?.referenceId || '',
        clientEmail: clientUser?.email || values.email.trim(),
        clientConfirmationSent: Boolean(res?.data?.clientConfirmationSent),
        clientName: values.clientName,
        projectType: values.projectType,
        deadline: values.deadline,
        budget: values.budget,
      });
      emitLiveSync('inquiries');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err?.response?.status === 401) {
        refreshClientSession();
      }
      setSubmitError(
        getErrorMessage(err, 'Could not submit your project brief. Please try again.')
      );
    }
  };

  if (authLoading) {
    return <Loader label="Checking your account..." fullScreen />;
  }

  const progressPct = submittedData ? 100 : Math.round((step / STEPS.length) * 100);
  const SelectedServiceIcon = getIconComponent(
    serviceCards.find((s) => s.title === live.projectType)?.icon || 'Film'
  );

  const whatsappUrl = buildWhatsAppUrl(
    profile.socialLinks?.whatsapp,
    submittedData
      ? `Hi ${profile.name || 'Shankar'}, I just submitted a project brief for ${submittedData.projectType} (${submittedData.clientName}).`
      : `Hi ${profile.name || 'Shankar'}, I'm filling out the project brief and have a quick question.`
  );

  const filledSpecsCount = [
    live.projectType,
    selectedPlatforms.length > 0,
    live.duration,
    live.videoCount,
    live.footageUrl,
    selectedExtras.length > 0,
    live.deadline,
    live.budget,
  ].filter(Boolean).length;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#080D18] text-[#F8FAFC]">
      {/* Subtle architectural dot grid & ambient depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.9) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 left-1/4 h-[26rem] w-[26rem] rounded-full bg-[#3B82F6]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 right-1/5 h-[24rem] w-[24rem] rounded-full bg-[#1D4ED8]/10 blur-3xl"
      />

      {/* Minimal Sticky Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#263449] bg-[#080D18]/92 backdrop-blur-md shadow-lg shadow-black/20">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <Link to="/" className="inline-flex items-center gap-2.5 text-[#F8FAFC]">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B82F6]/30 bg-[#151F30] text-[#60A5FA]">
                <Film className="h-4 w-4" />
              </span>
              <span className="font-display text-sm font-bold tracking-tight sm:text-base">
                {profile.name || 'Shankar Kashyap'}
              </span>
            </Link>
            <span className="hidden h-4 w-px bg-[#263449] sm:block" />
            <span className="hidden text-xs font-medium text-[#CBD5E1] sm:block">
              Project Brief Studio
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {isClientAuthenticated && !submittedData && (
              <span className="hidden rounded-full border border-[#263449] bg-[#101827] px-3 py-1 text-[11px] font-semibold text-[#60A5FA] lg:inline-flex">
                Step {step} of 3 &middot; {progressPct}%
              </span>
            )}
            {isClientAuthenticated && clientUser && (
              <>
                <button
                  type="button"
                  onClick={openMyBriefs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#60A5FA]" />
                  <span className="hidden sm:inline">My Briefs</span>
                </button>
                <div className="hidden items-center gap-2 rounded-full border border-[#263449] bg-[#101827] py-1 pl-1.5 pr-3 sm:flex">
                  {clientUser.avatar ? (
                    <img
                      src={clientUser.avatar}
                      alt={clientUser.name}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full border border-[#3B82F6]/40 object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3B82F6]/20 text-[11px] font-bold text-[#60A5FA]">
                      {(clientUser.name || clientUser.email || 'U').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate text-xs font-medium text-[#F8FAFC]">
                    {clientUser.name || clientUser.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#263449] bg-[#101827] px-2.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-red-500/40 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:text-[#F8FAFC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Portfolio</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1440px] px-5 py-5 sm:px-8 sm:py-6 lg:px-10">
        {!isClientAuthenticated ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: CINEMATIC_EASE }}
            className="mx-auto my-6 max-w-xl rounded-3xl border border-[#263449] bg-gradient-to-b from-[#101827] to-[#0C1322] p-7 shadow-2xl shadow-black/40 sm:my-10 sm:p-10"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#3B82F6]/35 bg-[#3B82F6]/15 text-[#60A5FA]">
              <Lock className="h-6 w-6" />
            </div>

            <div className="mt-5 text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#60A5FA]">
                Verified Client Portal
              </p>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">
                Sign in with Google to Start Your Project
              </h1>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#CBD5E1]">
                Verify your account in one click before submitting video editing details so we can
                send your PDF brief copy safely and keep your requests organized.
              </p>
            </div>

            <ul className="mt-6 space-y-2.5 rounded-2xl border border-[#263449] bg-[#080D18] p-4 text-xs text-[#CBD5E1]">
              <li className="flex items-center gap-2.5">
                <MailCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Studio PDF summary emailed straight to your verified Google email</span>
              </li>
              <li className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                <span>Track all submitted briefs &amp; status updates under &ldquo;My Briefs&rdquo;</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Secure httpOnly session &amp; spam protection — no password needed</span>
              </li>
            </ul>

            <div className="mt-7 flex flex-col items-center">
              {googleConfigured && googleClientId ? (
                <GoogleOAuthProvider clientId={googleClientId}>
                  <div className="relative flex min-h-[44px] items-center justify-center">
                    {signingIn ? (
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#263449] bg-[#151F30] px-6 py-2.5 text-sm font-medium text-[#F8FAFC]">
                        <Loader2 className="h-4 w-4 animate-spin text-[#60A5FA]" />
                        Verifying your Google account...
                      </div>
                    ) : (
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() =>
                          setAuthError('Google Sign-In was cancelled or failed. Please try again.')
                        }
                        theme="filled_black"
                        shape="pill"
                        size="large"
                        text="continue_with"
                      />
                    )}
                  </div>
                </GoogleOAuthProvider>
              ) : (
                <div className="w-full rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-left text-xs leading-relaxed text-amber-200">
                  <p className="font-semibold text-amber-300">
                    Google Sign-In is not configured yet
                  </p>
                  <p className="mt-1 text-amber-100/85">
                    Set <code className="rounded bg-black/30 px-1.5 py-0.5">GOOGLE_CLIENT_ID</code>{' '}
                    in <code className="rounded bg-black/30 px-1.5 py-0.5">server/.env</code> with
                    your Google OAuth 2.0 Web Client ID and restart the backend server to enable
                    client login.
                  </p>
                </div>
              )}

              {authError && (
                <div className="mt-4 flex w-full items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              <p className="mt-5 text-center text-xs text-[#CBD5E1]">
                Just want to ask a quick question?{' '}
                <Link
                  to="/#contact"
                  className="font-semibold text-[#60A5FA] underline-offset-4 hover:underline"
                >
                  Use Quick Connect
                </Link>{' '}
                without signing in.
              </p>
            </div>
          </motion.div>
        ) : submittedData ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: CINEMATIC_EASE }}
            className="mx-auto max-w-2xl rounded-3xl border border-[#263449] bg-gradient-to-b from-[#101827] to-[#0C1322] p-8 text-center shadow-2xl shadow-black/40 sm:p-12"
          >
            <div className="mx-auto flex h-18 w-18 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">
              Production Brief Received
              {submittedData.referenceId ? ` · ${submittedData.referenceId}` : ''}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              You&apos;re All Set, {submittedData.clientName}!
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#CBD5E1]">
              {submittedData.clientConfirmationSent ? (
                <>
                  A studio PDF summary of your project brief has been emailed directly to{' '}
                  <strong className="text-[#F8FAFC]">{submittedData.clientEmail}</strong>. Before
                  editing begins, Shankar will call you on your provided phone/WhatsApp number to
                  discuss the project and confirm final pricing based on effort &amp; output.
                </>
              ) : (
                <>
                  {submittedData.message} A confirmation copy has been queued for review.
                </>
              )}
            </p>

            {/* Submitted Ticket Summary */}
            <div className="mt-7 grid gap-3 rounded-2xl border border-[#263449] bg-[#080D18] p-5 text-left sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Service
                </p>
                <p className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                  {submittedData.projectType}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Timeline
                </p>
                <p className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                  {submittedData.deadline || 'To be discussed'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Budget
                </p>
                <p className="mt-1 text-sm font-semibold text-[#60A5FA]">
                  {submittedData.budget || 'Flexible'}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {submittedData.id && (
                <>
                  <a
                    href={inquiriesApi.getMyPdfUrl(submittedData.id, false)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Preview PDF Doc
                  </a>
                  <a
                    href={inquiriesApi.getMyPdfUrl(submittedData.id, true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/45 bg-[#3B82F6]/15 px-5 py-3 text-sm font-semibold text-[#93C5FD] transition-colors hover:bg-[#3B82F6]/25"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={openMyBriefs}
                className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-5 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]"
              >
                <FileText className="h-4 w-4 text-[#60A5FA]" />
                View My Briefs
              </button>
              <button
                type="button"
                onClick={startNewBrief}
                className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-5 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]"
              >
                Submit Another
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              )}
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-6 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Portfolio
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            {/* LEFT COLUMN (8 cols): Compact Interactive Form Canvas */}
            <div className="lg:col-span-7 xl:col-span-8">
              {/* Step Pill Tabs */}
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {STEPS.map((s) => {
                  const active = step === s.id;
                  const done = step > s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => s.id < step && goToStep(s.id)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#F8FAFC]'
                          : done
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400'
                          : 'cursor-default border-[#263449] bg-[#101827] text-[#CBD5E1]'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                          active
                            ? 'bg-[#3B82F6] text-white'
                            : done
                            ? 'bg-emerald-500 text-white'
                            : 'bg-[#151F30] text-[#CBD5E1]'
                        }`}
                      >
                        {done ? <Check className="h-3 w-3" /> : s.id}
                      </span>
                      <span>{s.title}</span>
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && step < 3) {
                    e.preventDefault();
                    handleNext();
                  }
                }}
              >
                {/* Hidden registered field for service card selection */}
                <input
                  type="hidden"
                  {...register('projectType', {
                    required: 'Please select a video editing service.',
                  })}
                />
                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
                </div>

                <AnimatePresence mode="wait" custom={direction}>
                  {/* STEP 1: VISUAL FORMAT & SCOPE */}
                  {step === 1 && (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, x: direction > 0 ? 22 : -22 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction > 0 ? -22 : 22 }}
                      transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
                      className="space-y-5"
                    >
                      <div>
                        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                          What kind of video are we crafting?
                        </h1>
                        <p className="mt-1 text-sm text-[#CBD5E1]">
                          Select a service below — no long dropdowns, just tap what fits your
                          project.
                        </p>
                      </div>

                      {/* Visual Service Cards Grid */}
                      <div>
                        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          Select Editing Service *
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                          {serviceCards.map((service) => {
                            const Icon = getIconComponent(service.icon);
                            const selected = live.projectType === service.title;
                            return (
                              <button
                                key={service.title}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => {
                                  setValue('projectType', service.title, {
                                    shouldValidate: true,
                                  });
                                  clearFieldError('projectType');
                                  setSubmitError(null);
                                }}
                                className={`group relative flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 ${
                                  selected
                                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 shadow-lg shadow-[#3B82F6]/10'
                                    : 'border-[#263449] bg-[#101827] hover:border-[#3B82F6]/50 hover:bg-[#151F30]'
                                }`}
                              >
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                    selected
                                      ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                      : 'border-[#263449] bg-[#151F30] text-[#60A5FA] group-hover:border-[#3B82F6]/40'
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-xs font-semibold leading-snug text-[#F8FAFC] sm:text-sm">
                                    {service.title}
                                  </span>
                                </span>
                                {selected && (
                                  <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#3B82F6] text-white">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.projectType && (
                          <p className="mt-2 text-xs text-red-400">{fieldErrors.projectType}</p>
                        )}
                      </div>

                      {/* Visual Aspect Ratio Frame Cards */}
                      <div>
                        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          Target Format / Aspect Ratio <span className="text-red-400">*</span>
                        </p>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          {ASPECT_CARDS.map((card) => {
                            const active = selectedPlatforms.includes(card.value);
                            return (
                              <button
                                key={card.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  toggleMulti(
                                    selectedPlatforms,
                                    setSelectedPlatforms,
                                    card.value,
                                    'platforms'
                                  )
                                }
                                className={`flex flex-col items-center justify-between rounded-xl border px-3 py-3 text-center transition-all ${
                                  active
                                    ? 'border-[#3B82F6] bg-[#3B82F6]/15'
                                    : fieldErrors.platforms
                                    ? 'border-red-500/45 bg-[#101827] hover:border-[#3B82F6]/50 hover:bg-[#151F30]'
                                    : 'border-[#263449] bg-[#101827] hover:border-[#3B82F6]/50 hover:bg-[#151F30]'
                                }`}
                              >
                                <div className="flex h-9 items-center justify-center">
                                  <span
                                    className={`rounded-md border-2 transition-colors ${
                                      card.frameClass
                                    } ${
                                      active
                                        ? 'border-[#60A5FA] bg-[#3B82F6]/30'
                                        : 'border-[#263449] bg-[#080D18]'
                                    }`}
                                  />
                                </div>
                                <span className="mt-1.5 font-display text-xs font-bold text-[#F8FAFC]">
                                  {card.ratioLabel}
                                </span>
                                <span className="text-[11px] text-[#CBD5E1]">{card.sub}</span>
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.platforms && (
                          <p className="mt-2 text-xs text-red-400">{fieldErrors.platforms}</p>
                        )}
                      </div>

                      {/* Tactile Pill Selectors: Duration + Quantity */}
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                            Final Video Length <span className="text-red-400">*</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {DURATION_OPTIONS.map((opt) => {
                              const active = live.duration === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => {
                                    setValue('duration', active ? '' : opt);
                                    if (!active) clearFieldError('duration');
                                  }}
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                                    active
                                      ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                      : fieldErrors.duration
                                      ? 'border-red-500/45 bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                                      : 'border-[#263449] bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {fieldErrors.duration && (
                            <p className="mt-2 text-xs text-red-400">{fieldErrors.duration}</p>
                          )}
                        </div>

                        <div>
                          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                            Quantity / Batch Size <span className="text-red-400">*</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {VIDEO_COUNT_OPTIONS.map((opt) => {
                              const active = live.videoCount === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => {
                                    setValue('videoCount', active ? '' : opt);
                                    if (!active) clearFieldError('videoCount');
                                  }}
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                                    active
                                      ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                      : fieldErrors.videoCount
                                      ? 'border-red-500/45 bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                                      : 'border-[#263449] bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {fieldErrors.videoCount && (
                            <p className="mt-2 text-xs text-red-400">{fieldErrors.videoCount}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2: FOOTAGE, EXTRAS & REFERENCES */}
                  {step === 2 && (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: direction > 0 ? 22 : -22 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction > 0 ? -22 : 22 }}
                      transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
                      className="space-y-5"
                    >
                      <div>
                        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                          Footage, creative style &amp; extras
                        </h1>
                        <p className="mt-1 text-sm text-[#CBD5E1]">
                          Help me understand what raw materials you have and the look you want.
                        </p>
                      </div>

                      {/* Footage Status Visual Cards */}
                      <div>
                        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          Where is your raw footage right now? <span className="text-red-400">*</span>
                        </p>
                        <div className="grid gap-3 sm:grid-cols-3">
                          {FOOTAGE_CARDS.map((card) => {
                            const Icon = card.icon;
                            const active = live.footageStatus === card.value;
                            return (
                              <button
                                key={card.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => {
                                  setValue('footageStatus', card.value);
                                  clearFieldError('footageStatus');
                                  if (card.value !== 'Ready to share') {
                                    clearFieldError('footageUrl');
                                  }
                                }}
                                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                                  active
                                    ? 'border-[#3B82F6] bg-[#3B82F6]/15'
                                    : fieldErrors.footageStatus
                                    ? 'border-red-500/45 bg-[#101827] hover:border-[#3B82F6]/50 hover:bg-[#151F30]'
                                    : 'border-[#263449] bg-[#101827] hover:border-[#3B82F6]/50 hover:bg-[#151F30]'
                                }`}
                              >
                                <span
                                  className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                    active
                                      ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                      : 'border-[#263449] bg-[#151F30] text-[#60A5FA]'
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="mt-3 text-sm font-semibold text-[#F8FAFC]">
                                  {card.title}
                                </span>
                                <span className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                                  {card.sub}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.footageStatus && (
                          <p className="mt-2 text-xs text-red-400">{fieldErrors.footageStatus}</p>
                        )}
                      </div>

                      {/* Links */}
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="footageUrl"
                            className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]"
                          >
                            <FolderOpen className="h-3.5 w-3.5 text-[#60A5FA]" />
                            Raw Footage Link{' '}
                            {live.footageStatus === 'Ready to share' ? (
                              <span className="text-red-400">*</span>
                            ) : (
                              <span className="text-[#CBD5E1]">(optional)</span>
                            )}
                          </label>
                          <div className="relative">
                            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CBD5E1]" />
                            <input
                              id="footageUrl"
                              type="url"
                              placeholder="https://drive.google.com/..."
                              {...register('footageUrl', {
                                onChange: () => clearFieldError('footageUrl'),
                                pattern: {
                                  value: /^(https?:\/\/.+)?$/i,
                                  message: 'URL must start with https://',
                                },
                              })}
                              className={`${inputClass} pl-10 ${
                                fieldErrors.footageUrl || errors.footageUrl
                                  ? 'border-red-500/55 focus:border-red-500'
                                  : ''
                              }`}
                            />
                          </div>
                          {(fieldErrors.footageUrl || errors.footageUrl) && (
                            <p className="mt-1.5 text-xs text-red-400">
                              {fieldErrors.footageUrl || errors.footageUrl?.message}
                            </p>
                          )}
                          {live.footageStatus === 'Ready to share' && !fieldErrors.footageUrl && !errors.footageUrl && (
                            <p className="mt-1.5 text-[11px] text-[#CBD5E1]">
                              Required so the editor can review your clips (Drive / Dropbox / WeTransfer).
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="referenceUrl"
                            className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[#60A5FA]" />
                            Style Reference Link <span className="text-[#CBD5E1]">(optional)</span>
                          </label>
                          <div className="relative">
                            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CBD5E1]" />
                            <input
                              id="referenceUrl"
                              type="url"
                              placeholder="YouTube or Reel link you admire"
                              {...register('referenceUrl', {
                                pattern: {
                                  value: /^(https?:\/\/.+)?$/i,
                                  message: 'URL must start with https://',
                                },
                              })}
                              className={`${inputClass} pl-10`}
                            />
                          </div>
                          {errors.referenceUrl && (
                            <p className="mt-1.5 text-xs text-red-400">
                              {errors.referenceUrl.message}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Editing Extras Visual Tiles */}
                      <div>
                        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          Editing Extras (Select any)
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          {EXTRAS_CARDS.map((extra) => {
                            const Icon = extra.icon;
                            const active = selectedExtras.includes(extra.value);
                            return (
                              <button
                                key={extra.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  toggleMulti(selectedExtras, setSelectedExtras, extra.value)
                                }
                                className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all ${
                                  active
                                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#F8FAFC]'
                                    : 'border-[#263449] bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/45 hover:text-[#F8FAFC]'
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <Icon
                                    className={`h-4 w-4 ${
                                      active ? 'text-[#60A5FA]' : 'text-[#CBD5E1]'
                                    }`}
                                  />
                                  <span className="text-xs font-semibold sm:text-sm">
                                    {extra.label}
                                  </span>
                                </span>
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                    active
                                      ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                      : 'border-[#263449] bg-[#080D18]'
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: TIMELINE, BUDGET, CONTACT & SEND */}
                  {step === 3 && (
                    <motion.div
                      key="step-3"
                      initial={{ opacity: 0, x: direction > 0 ? 22 : -22 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction > 0 ? -22 : 22 }}
                      transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
                      className="space-y-5"
                    >
                      <div>
                        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                          Timeline, budget &amp; how to reach you
                        </h1>
                        <p className="mt-1 text-sm text-[#CBD5E1]">
                          Lock in your preferences and hit submit — I&apos;ll get back with a
                          tailored quote.
                        </p>
                      </div>

                      {/* Deadline Visual Cards */}
                      <div>
                        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          Preferred Turnaround <span className="text-red-400">*</span>
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {DEADLINE_CARDS.map((card) => {
                            const Icon = card.icon;
                            const active = live.deadline === card.value;
                            return (
                              <button
                                key={card.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => {
                                  setValue('deadline', active ? '' : card.value);
                                  if (!active) clearFieldError('deadline');
                                }}
                                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                                  active
                                    ? 'border-[#3B82F6] bg-[#3B82F6]/15'
                                    : fieldErrors.deadline
                                    ? 'border-red-500/45 bg-[#101827] hover:border-[#3B82F6]/50'
                                    : 'border-[#263449] bg-[#101827] hover:border-[#3B82F6]/50'
                                }`}
                              >
                                <Icon
                                  className={`h-4 w-4 ${
                                    active ? 'text-[#60A5FA]' : 'text-[#CBD5E1]'
                                  }`}
                                />
                                <span className="mt-2.5 text-sm font-bold text-[#F8FAFC]">
                                  {card.title}
                                </span>
                                <span className="text-[11px] text-[#CBD5E1]">{card.sub}</span>
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.deadline && (
                          <p className="mt-2 text-xs text-red-400">{fieldErrors.deadline}</p>
                        )}
                      </div>

                      {/* Budget Pill Selector */}
                      <div>
                        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          Estimated Budget <span className="text-red-400">*</span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {BUDGET_OPTIONS.map((opt) => {
                            const active = live.budget === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                aria-pressed={active}
                                onClick={() => {
                                  setValue('budget', active ? '' : opt);
                                  if (!active) clearFieldError('budget');
                                }}
                                className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                                  active
                                    ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                    : fieldErrors.budget
                                    ? 'border-red-500/45 bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                                    : 'border-[#263449] bg-[#101827] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.budget && (
                          <p className="mt-2 text-xs text-red-400">{fieldErrors.budget}</p>
                        )}
                      </div>

                      {/* Contact Inputs */}
                      <div className="rounded-2xl border border-[#263449] bg-[#101827] p-5 sm:p-6">
                        <p className="mb-4 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                          <User className="h-3.5 w-3.5" />
                          Your Contact Details
                        </p>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="clientName"
                              className="mb-1.5 block text-xs font-medium text-[#F8FAFC]"
                            >
                              Full Name <span className="text-[#60A5FA]">*</span>
                            </label>
                            <input
                              id="clientName"
                              type="text"
                              placeholder="Your name"
                              {...register('clientName', {
                                required: 'Please enter your name.',
                                minLength: { value: 2, message: 'At least 2 characters.' },
                              })}
                              className={inputClass}
                            />
                            {errors.clientName && (
                              <p className="mt-1 text-xs text-red-400">
                                {errors.clientName.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="email"
                              className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-[#F8FAFC]"
                            >
                              <span>
                                Email Address <span className="text-[#60A5FA]">*</span>
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                <ShieldCheck className="h-3 w-3" />
                                Verified with Google
                              </span>
                            </label>
                            <input
                              id="email"
                              type="email"
                              readOnly
                              placeholder="you@example.com"
                              {...register('email', {
                                required: 'Please enter your email.',
                                pattern: {
                                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                  message: 'Enter a valid email address.',
                                },
                              })}
                              className={`${inputClass} cursor-not-allowed border-emerald-500/30 bg-[#0B1220] text-[#CBD5E1]`}
                            />
                            <p className="mt-1 text-[11px] text-[#CBD5E1]">
                              Your PDF brief summary will be sent to this verified email.
                            </p>
                            {errors.email && (
                              <p className="mt-1 text-xs text-red-400">
                                {errors.email.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="phone"
                              className="mb-1.5 block text-xs font-medium text-[#F8FAFC]"
                            >
                              WhatsApp / Phone <span className="text-red-400">*</span>
                            </label>
                            <input
                              id="phone"
                              type="tel"
                              placeholder="+91 98765 43210"
                              {...register('phone', {
                                required: 'WhatsApp or phone number is required for coordination.',
                                pattern: {
                                  value: /^\+?[\d\s\-()]{7,20}$/,
                                  message: 'Enter a valid phone or WhatsApp number.',
                                },
                              })}
                              className={`${inputClass} ${
                                errors.phone ? 'border-red-500/55 focus:border-red-500' : ''
                              }`}
                            />
                            {errors.phone && (
                              <p className="mt-1 text-xs text-red-400">{errors.phone.message}</p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="brandLink"
                              className="mb-1.5 block text-xs font-medium text-[#F8FAFC]"
                            >
                              Channel / Instagram <span className="text-[#CBD5E1]">(optional)</span>
                            </label>
                            <input
                              id="brandLink"
                              type="url"
                              placeholder="https://instagram.com/..."
                              {...register('brandLink', {
                                pattern: {
                                  value: /^(https?:\/\/.+)?$/i,
                                  message: 'URL must start with https://',
                                },
                              })}
                              className={inputClass}
                            />
                            {errors.brandLink && (
                              <p className="mt-1 text-xs text-red-400">
                                {errors.brandLink.message}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4">
                          <label
                            htmlFor="message"
                            className="mb-1.5 block text-xs font-medium text-[#F8FAFC]"
                          >
                            Creative Notes &amp; Instructions{' '}
                            <span className="text-[#60A5FA]">*</span>
                          </label>
                          <textarea
                            id="message"
                            rows={4}
                            placeholder="Share the goal of this video, pacing style, music mood, captions, or any must-include moments..."
                            {...register('message', {
                              required: 'Please add a short note about your project.',
                              minLength: { value: 10, message: 'At least 10 characters.' },
                              maxLength: { value: 2500, message: 'Max 2500 characters.' },
                            })}
                            className={`${inputClass} resize-y`}
                          />
                          {errors.message && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.message.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Error Feedback */}
                {submitError && (
                  <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#263449] pt-5">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => goToStep(step - 1)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#101827] px-5 py-3 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </button>
                  ) : (
                    <span className="text-xs text-[#CBD5E1]">
                      Fields marked <span className="text-red-400">*</span> are required for the editor
                    </span>
                  )}

                  {step < 3 ? (
                    <motion.button
                      type="button"
                      onClick={handleNext}
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-[#3B82F6]/25 transition-colors hover:bg-[#2563EB]"
                    >
                      Continue to {step === 1 ? 'Footage' : 'Contact'}
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  ) : (
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#60A5FA] px-8 py-3 text-sm font-bold text-white shadow-lg shadow-[#3B82F6]/30 transition-all hover:brightness-110 disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Sending Brief...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Submit Project Brief
                        </>
                      )}
                    </motion.button>
                  )}
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN (4 cols): Static (non-scrolling) Live Film-Slate Ticket */}
            <aside className="lg:col-span-5 xl:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-[#263449] bg-[#0C1322] shadow-xl shadow-black/35">
                {/* Slate Header Strip */}
                <div className="flex items-center justify-between border-b border-[#263449] bg-[#101827] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="rec-pulse h-2 w-2 rounded-full bg-[#3B82F6]" />
                    <span className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#F8FAFC]">
                      Live Project Slate
                    </span>
                  </div>
                  <span className="rounded-md border border-[#263449] bg-[#080D18] px-2 py-0.5 text-[10px] font-semibold text-[#60A5FA]">
                    {filledSpecsCount} / 8 specs
                  </span>
                </div>

                {/* Selected Service Spotlight */}
                <div className="space-y-4 p-5">
                  <div className="flex items-center gap-3 rounded-xl border border-[#263449] bg-[#101827] p-3.5">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                        live.projectType
                          ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#60A5FA]'
                          : 'border-[#263449] bg-[#080D18] text-[#CBD5E1]'
                      }`}
                    >
                      <SelectedServiceIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#CBD5E1]">
                        Selected Service
                      </p>
                      <p className="truncate font-display text-sm font-bold text-[#F8FAFC]">
                        {live.projectType || 'Choose a service in Step 1'}
                      </p>
                    </div>
                  </div>

                  {/* Specs Rows */}
                  <dl className="space-y-3 border-t border-[#263449]/70 pt-4 text-xs">
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-[#CBD5E1]">Aspect Ratio</dt>
                      <dd className="text-right font-medium text-[#F8FAFC]">
                        {selectedPlatforms.length > 0 ? selectedPlatforms.join(', ') : '—'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#CBD5E1]">Target Length</dt>
                      <dd className="font-medium text-[#F8FAFC]">{live.duration || '—'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#CBD5E1]">Quantity</dt>
                      <dd className="font-medium text-[#F8FAFC]">{live.videoCount || '—'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#CBD5E1]">Footage</dt>
                      <dd className="font-medium text-[#F8FAFC]">
                        {live.footageStatus || '—'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#CBD5E1]">Timeline</dt>
                      <dd className="font-medium text-[#F8FAFC]">{live.deadline || '—'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#CBD5E1]">Budget</dt>
                      <dd className="font-semibold text-[#60A5FA]">{live.budget || '—'}</dd>
                    </div>
                  </dl>

                  {/* Selected Extras Pills */}
                  {selectedExtras.length > 0 && (
                    <div className="border-t border-[#263449]/70 pt-4">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#CBD5E1]">
                        Extras Included
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedExtras.map((extra) => (
                          <span
                            key={extra}
                            className="rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2 py-0.5 text-[11px] font-medium text-[#93C5FD]"
                          >
                            {extra}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Client Badge Preview */}
                  {(live.clientName || live.email) && (
                    <div className="border-t border-[#263449]/70 pt-4 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#CBD5E1]">
                        Client
                      </p>
                      <p className="mt-1 font-semibold text-[#F8FAFC]">
                        {live.clientName || '—'}
                      </p>
                      {live.email && <p className="text-[#CBD5E1]">{live.email}</p>}
                    </div>
                  )}

                  {/* Trust Footer */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#263449] bg-[#080D18] p-3.5 text-[11px] leading-relaxed text-[#CBD5E1]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      No upfront payment required. Editing starts only after a brief{' '}
                      <strong className="text-[#F8FAFC]">phone discussion</strong> — final pricing
                      depends on the editing effort &amp; expected output quality.
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* My Submitted Briefs Modal */}
      <AnimatePresence>
        {briefsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setBriefsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
              className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#263449] bg-[#0C1322] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#263449] bg-[#101827] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/15 text-[#60A5FA]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#F8FAFC]">
                      My Submitted Briefs
                    </h2>
                    <p className="text-[11px] text-[#CBD5E1]">
                      {clientUser?.email || 'Verified Google account'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBriefsOpen(false)}
                  aria-label="Close modal"
                  className="rounded-lg border border-[#263449] bg-[#080D18] p-1.5 text-[#CBD5E1] transition-colors hover:text-[#F8FAFC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-y-auto p-5">
                {briefsLoading ? (
                  <Loader label="Loading your briefs..." />
                ) : briefsError ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{briefsError}</span>
                  </div>
                ) : myBriefs.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-sm font-semibold text-[#F8FAFC]">
                      No project briefs submitted yet
                    </p>
                    <p className="mt-1 text-xs text-[#CBD5E1]">
                      Once you submit a brief, its reference ID and status will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myBriefs.map((item) => {
                      const isExpanded = expandedBriefId === item._id;
                      const previewUrl = inquiriesApi.getMyPdfUrl(item._id, false);
                      const downloadUrl = inquiriesApi.getMyPdfUrl(item._id, true);
                      return (
                        <div
                          key={item._id}
                          className="overflow-hidden rounded-xl border border-[#263449] bg-[#101827] transition-colors hover:border-[#3B82F6]/40"
                        >
                          <div className="p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md border border-[#263449] bg-[#080D18] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#60A5FA]">
                                  {item.referenceId}
                                </span>
                                <span className="text-sm font-bold text-[#F8FAFC]">
                                  {item.projectType}
                                </span>
                              </div>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                  STATUS_BADGE_MAP[item.status] ||
                                  'border-[#263449] bg-[#151F30] text-[#CBD5E1]'
                                }`}
                              >
                                {item.status || 'new'}
                              </span>
                            </div>

                            <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                              <div>
                                <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                  Submitted
                                </p>
                                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                                  {formatShortDate(item.createdAt)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                  Timeline
                                </p>
                                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                                  {item.deadline || '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                  Budget
                                </p>
                                <p className="mt-0.5 font-semibold text-[#60A5FA]">
                                  {item.budget || 'Flexible'}
                                </p>
                              </div>
                            </div>

                            {/* Action Row: Preview PDF / Download PDF / Toggle Details */}
                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#263449]/70 pt-3">
                              <a
                                href={previewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2563EB]"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                View PDF
                              </a>
                              <a
                                href={downloadUrl}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/40 bg-[#3B82F6]/12 px-3 py-1.5 text-xs font-semibold text-[#93C5FD] transition-colors hover:bg-[#3B82F6]/20"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download PDF
                              </a>
                              <button
                                type="button"
                                onClick={() => setExpandedBriefId(isExpanded ? null : item._id)}
                                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#263449] bg-[#080D18] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#F8FAFC]"
                              >
                                {isExpanded ? 'Hide Details' : 'Full Details'}
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Expandable Full Brief Details */}
                          {isExpanded && (
                            <div className="space-y-3 border-t border-[#263449] bg-[#080D18]/80 p-4 text-xs">
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div>
                                  <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                    Format
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                                    {item.platforms?.length ? item.platforms.join(', ') : '—'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                    Duration
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                                    {item.duration || '—'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                    Quantity
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                                    {item.videoCount || '—'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                    Footage
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                                    {item.footageStatus || '—'}
                                  </p>
                                </div>
                              </div>

                              {item.extras?.length > 0 && (
                                <div>
                                  <p className="mb-1.5 text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                    Extras Requested
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {item.extras.map((ex) => (
                                      <span
                                        key={ex}
                                        className="rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2 py-0.5 text-[11px] font-medium text-[#93C5FD]"
                                      >
                                        {ex}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {(item.footageUrl || item.referenceUrl || item.brandLink) && (
                                <div className="space-y-1.5">
                                  <p className="text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                    Submitted Links
                                  </p>
                                  {item.footageUrl && (
                                    <a
                                      href={item.footageUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-1.5 truncate text-[#60A5FA] hover:underline"
                                    >
                                      <Link2 className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate">Footage: {item.footageUrl}</span>
                                    </a>
                                  )}
                                  {item.referenceUrl && (
                                    <a
                                      href={item.referenceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-1.5 truncate text-[#60A5FA] hover:underline"
                                    >
                                      <Link2 className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate">Reference: {item.referenceUrl}</span>
                                    </a>
                                  )}
                                  {item.brandLink && (
                                    <a
                                      href={item.brandLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-1.5 truncate text-[#60A5FA] hover:underline"
                                    >
                                      <Link2 className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate">Channel: {item.brandLink}</span>
                                    </a>
                                  )}
                                </div>
                              )}

                              {item.consistencyFlags?.length > 0 && (
                                <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-[11px] text-amber-200">
                                  <p className="font-semibold text-amber-300">
                                    Some project specifications require confirmation before production begins.
                                  </p>
                                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-100/90">
                                    {item.consistencyFlags.map((flag, idx) => (
                                      <li key={idx}>{flag}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              <div>
                                <p className="mb-1 text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                                  Creative Direction
                                </p>
                                <p className="whitespace-pre-wrap rounded-lg border border-[#263449] bg-[#101827] p-3 leading-relaxed text-[#CBD5E1]">
                                  {item.message}
                                </p>
                              </div>

                              {item.adminReviewNotes && (
                                <div>
                                  <p className="mb-1 text-[10px] uppercase tracking-wider text-[#60A5FA]">
                                    Additional Notes from Studio
                                  </p>
                                  <p className="whitespace-pre-wrap rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/10 p-3 leading-relaxed text-[#E2E8F0]">
                                    {item.adminReviewNotes}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProjectBrief;
