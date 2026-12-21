import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Clapperboard,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '../common/BrandIcons';
import { inquiriesApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { buildWhatsAppUrl } from '../../utils/contact';
import { useProfile } from '../../context/ProfileContext';
import { useClientAuth } from '../../context/ClientAuthContext';
import { emitLiveSync, subscribeLiveSync } from '../../utils/liveSync';
import { Reveal, CINEMATIC_EASE } from '../common/MotionPrimitives';

const QUICK_TOPICS = [
  'General Question',
  'Collaboration / Creator Connect',
  'Monthly Retainer / Bulk Work',
  'Pricing & Availability',
  'Feedback / Other',
];

const inputClass =
  'w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] transition-colors focus:border-[#3B82F6] focus:outline-none';

const ContactSection = () => {
  const { profile } = useProfile();
  const { clientUser, isClientAuthenticated } = useClientAuth();
  const [submitStatus, setSubmitStatus] = useState(null);
  const [emailCheck, setEmailCheck] = useState({ status: 'idle', message: '', suggestion: '' });
  const [otpState, setOtpState] = useState({
    sent: false,
    sending: false,
    verifying: false,
    verified: false,
    verifiedEmail: '',
    token: '',
    code: '',
    error: '',
    info: '',
    cooldown: 0,
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      clientName: '',
      email: '',
      phone: '',
      quickTopic: QUICK_TOPICS[0],
      message: '',
      website: '',
    },
  });

  const watchedEmail = (watch('email') || '').trim().toLowerCase();
  const isGoogleVerified = isClientAuthenticated && Boolean(clientUser?.email);
  const isEmailVerified =
    isGoogleVerified ||
    (otpState.verified && otpState.verifiedEmail === watchedEmail && Boolean(otpState.token));

  // Sync Google-authenticated client email cleanly
  useEffect(() => {
    if (isGoogleVerified && clientUser) {
      setValue('email', clientUser.email, { shouldValidate: true });
      if (clientUser.name) {
        setValue('clientName', clientUser.name, { shouldValidate: true });
      }
    }
  }, [isGoogleVerified, clientUser, setValue]);

  // Listen for 1-click email verification coming from the /verify-email tab
  useEffect(() => {
    return subscribeLiveSync('quick-connect-verified', ({ meta }) => {
      const verifiedMail = (meta?.email || '').trim().toLowerCase();
      const verifiedToken = meta?.verificationToken || '';
      if (!verifiedMail || !verifiedToken) return;
      setValue('email', verifiedMail, { shouldValidate: true });
      setEmailCheck({ status: 'idle', message: '', suggestion: '' });
      setOtpState((prev) => ({
        ...prev,
        sent: false,
        verifying: false,
        verified: true,
        verifiedEmail: verifiedMail,
        token: verifiedToken,
        error: '',
        info: 'Email verified in one click!',
      }));
    });
  }, [setValue]);

  // Countdown for OTP resend
  useEffect(() => {
    if (otpState.cooldown <= 0) return undefined;
    const t = setTimeout(() => {
      setOtpState((prev) => ({ ...prev, cooldown: Math.max(0, prev.cooldown - 1) }));
    }, 1000);
    return () => clearTimeout(t);
  }, [otpState.cooldown]);

  const resetOtpState = () => {
    setOtpState({
      sent: false,
      sending: false,
      verifying: false,
      verified: false,
      verifiedEmail: '',
      token: '',
      code: '',
      error: '',
      info: '',
      cooldown: 0,
    });
  };

  const runEmailCheck = async (rawValue) => {
    if (isGoogleVerified) return { valid: true };
    const email = String(rawValue || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailCheck({ status: 'idle', message: '', suggestion: '' });
      return null;
    }
    setEmailCheck({ status: 'checking', message: 'Checking email...', suggestion: '' });
    try {
      const res = await inquiriesApi.checkEmail(email);
      const data = res?.data;
      if (data?.valid) {
        setEmailCheck({
          status: 'ready',
          message: 'Click "Send Code" to verify that this inbox actually exists.',
          suggestion: '',
        });
      } else {
        setEmailCheck({
          status: 'invalid',
          message: data?.message || 'This email does not exist.',
          suggestion: data?.suggestion || '',
        });
      }
      return data;
    } catch {
      setEmailCheck({ status: 'idle', message: '', suggestion: '' });
      return null;
    }
  };

  const handleSendOtp = async () => {
    const email = watchedEmail;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setOtpState((prev) => ({ ...prev, error: 'Please enter a valid email address first.' }));
      return;
    }
    setOtpState((prev) => ({ ...prev, sending: true, error: '', info: '' }));
    try {
      const res = await inquiriesApi.sendOtp(email);
      setEmailCheck({ status: 'idle', message: '', suggestion: '' });
      setOtpState((prev) => ({
        ...prev,
        sent: true,
        sending: false,
        verified: false,
        verifiedEmail: '',
        token: '',
        code: '',
        info: res?.message || 'Click "Verify Email" in your inbox or enter the 6-digit code.',
        error: '',
        cooldown: 60,
      }));
    } catch (err) {
      setOtpState((prev) => ({
        ...prev,
        sending: false,
        error: getErrorMessage(err, 'Could not send verification code to this email.'),
      }));
    }
  };

  const handleVerifyOtp = async () => {
    const email = watchedEmail;
    const code = otpState.code.replace(/\D/g, '').slice(0, 6);
    if (code.length !== 6) {
      setOtpState((prev) => ({ ...prev, error: 'Enter the 6-digit code from your email.' }));
      return;
    }
    setOtpState((prev) => ({ ...prev, verifying: true, error: '', info: '' }));
    try {
      const res = await inquiriesApi.verifyOtp(email, code);
      setOtpState((prev) => ({
        ...prev,
        verifying: false,
        verified: true,
        verifiedEmail: email,
        token: res?.data?.verificationToken || '',
        error: '',
        info: 'Email ownership verified!',
      }));
    } catch (err) {
      setOtpState((prev) => ({
        ...prev,
        verifying: false,
        error: getErrorMessage(err, 'Invalid or expired code. Please try again.'),
      }));
    }
  };

  const onSubmit = async (values) => {
    setSubmitStatus(null);
    if (!isEmailVerified) {
      setSubmitStatus({
        type: 'error',
        message: 'Please verify your real email address with the 6-digit code before sending.',
      });
      return;
    }
    try {
      const res = await inquiriesApi.create({
        inquiryKind: 'general',
        clientName: values.clientName.trim(),
        email: isGoogleVerified ? clientUser.email : values.email.trim(),
        phone: values.phone?.trim() || '',
        projectType: values.quickTopic || 'General Question',
        message: values.message.trim(),
        emailVerificationToken: isGoogleVerified ? '' : otpState.token,
        website: values.website || '',
      });
      setSubmitStatus({
        type: 'success',
        message:
          res?.message ||
          'Message sent! Thanks for connecting — Shankar will reply soon.',
      });
      emitLiveSync('inquiries');
      setEmailCheck({ status: 'idle', message: '', suggestion: '' });
      resetOtpState();
      reset({
        clientName: isGoogleVerified ? clientUser.name || '' : '',
        email: isGoogleVerified ? clientUser.email : '',
        phone: '',
        quickTopic: QUICK_TOPICS[0],
        message: '',
        website: '',
      });
    } catch (err) {
      setSubmitStatus({
        type: 'error',
        message: getErrorMessage(
          err,
          'Could not send your message right now. Please try again later.'
        ),
      });
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    profile.socialLinks?.whatsapp,
    `Hi ${profile.name || 'Shankar'}, I saw your portfolio and would like to connect.`
  );
  const instagram = profile.socialLinks?.instagram;
  const email = profile.socialLinks?.email;

  return (
    <section id="contact" className="relative overflow-hidden bg-[#101827] py-20 sm:py-24">
      <div className="mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column: Direct Channels + Dedicated Project Brief CTA */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                Contact
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                Let&apos;s Create Something Amazing Together.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                Have a quick question or want to connect? Send a message right here, or open
                the detailed Video Editing Brief in a new tab for an accurate quote.
              </p>
            </Reveal>

            {/* Dedicated New-Tab CTA Card for Video Editing Project Brief */}
            <Reveal delay={0.08}>
              <a
                href="/start-project"
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block overflow-hidden rounded-2xl border border-[#3B82F6]/40 bg-gradient-to-br from-[#3B82F6]/15 via-[#151F30] to-[#0C1322] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#60A5FA]/80 hover:shadow-xl hover:shadow-[#3B82F6]/15"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#3B82F6] text-white shadow-md shadow-[#3B82F6]/30">
                      <Clapperboard className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-base font-bold text-[#F8FAFC]">
                        Start a Video Editing Project
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                        Share footage links, platform ratios, editing extras, deadline &amp;
                        budget in a clean 3-step form.
                      </p>
                    </div>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#3B82F6]/40 bg-[#080D18]/80 text-[#60A5FA] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#3B82F6] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA]">
                  Open detailed brief in new tab
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            </Reveal>

            {/* Direct Channels */}
            <Reveal delay={0.14} className="space-y-3">
              {whatsappUrl ? (
                <motion.a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ x: 4 }}
                  transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
                  className="group flex items-center justify-between rounded-xl border border-[#263449] bg-[#151F30] p-4 transition-colors hover:border-[#3B82F6]/60"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#60A5FA] transition-transform duration-200 group-hover:scale-110">
                      <WhatsAppIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">WhatsApp</p>
                      <p className="text-xs text-[#CBD5E1]">{profile.socialLinks.whatsapp}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#CBD5E1] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#60A5FA]" />
                </motion.a>
              ) : (
                <div className="flex items-center gap-3.5 rounded-xl border border-[#263449]/70 bg-[#151F30]/60 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#CBD5E1]">
                    <WhatsAppIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F8FAFC]">WhatsApp</p>
                    <p className="text-xs text-[#CBD5E1]">
                      Number placeholder — configure in Admin &rarr; Profile
                    </p>
                  </div>
                </div>
              )}

              {instagram ? (
                <motion.a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ x: 4 }}
                  transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
                  className="group flex items-center justify-between rounded-xl border border-[#263449] bg-[#151F30] p-4 transition-colors hover:border-[#3B82F6]/60"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#60A5FA] transition-transform duration-200 group-hover:scale-110">
                      <InstagramIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">Instagram</p>
                      <p className="text-xs text-[#CBD5E1]">View profile &amp; send a DM</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#CBD5E1] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#60A5FA]" />
                </motion.a>
              ) : (
                <div className="flex items-center gap-3.5 rounded-xl border border-[#263449]/70 bg-[#151F30]/60 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#CBD5E1]">
                    <InstagramIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F8FAFC]">Instagram</p>
                    <p className="text-xs text-[#CBD5E1]">
                      Link placeholder — configure in Admin &rarr; Profile
                    </p>
                  </div>
                </div>
              )}

              {email ? (
                <motion.a
                  href={`mailto:${email}`}
                  whileHover={{ x: 4 }}
                  transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
                  className="group flex items-center justify-between rounded-xl border border-[#263449] bg-[#151F30] p-4 transition-colors hover:border-[#3B82F6]/60"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#60A5FA] transition-transform duration-200 group-hover:scale-110">
                      <Mail className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F8FAFC]">Email</p>
                      <p className="truncate text-xs text-[#CBD5E1]">{email}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#CBD5E1] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#60A5FA]" />
                </motion.a>
              ) : (
                <div className="flex items-center gap-3.5 rounded-xl border border-[#263449]/70 bg-[#151F30]/60 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#CBD5E1]">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F8FAFC]">Email</p>
                    <p className="text-xs text-[#CBD5E1]">
                      Email placeholder — configure in Admin &rarr; Profile
                    </p>
                  </div>
                </div>
              )}
            </Reveal>
          </div>

          {/* Right Column: Clean Compact Quick Connect Form */}
          <Reveal delay={0.14} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="rounded-2xl border border-[#263449] bg-[#151F30] p-6 shadow-2xl shadow-black/25 sm:p-8"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#263449] bg-[#101827] text-[#60A5FA]">
                  <MessageSquare className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                    Quick Connect
                  </h3>
                  <p className="text-xs text-[#CBD5E1]">
                    Send a simple message, question, or collaboration note.
                  </p>
                </div>
              </div>

              {/* Honeypot anti-spam */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...register('website')}
                />
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="clientName" className="mb-1.5 block text-xs font-medium text-[#F8FAFC]">
                    Name <span className="text-[#60A5FA]">*</span>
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
                    <p className="mt-1 text-xs text-red-400">{errors.clientName.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-[#F8FAFC]">
                    <span>
                      Email <span className="text-[#60A5FA]">*</span>
                    </span>
                    {isEmailVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <ShieldCheck className="h-3 w-3" />
                        {isGoogleVerified ? 'Verified with Google' : 'Email verified'}
                      </span>
                    )}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="email"
                      type="email"
                      readOnly={isGoogleVerified || (otpState.verified && otpState.verifiedEmail === watchedEmail)}
                      placeholder="you@gmail.com"
                      {...register('email', {
                        required: 'Please enter your email address.',
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: 'Enter a valid email address.',
                        },
                        onChange: () => {
                          if (emailCheck.status !== 'idle') {
                            setEmailCheck({ status: 'idle', message: '', suggestion: '' });
                          }
                          if (otpState.sent || otpState.verified || otpState.error) {
                            resetOtpState();
                          }
                        },
                        onBlur: (e) => runEmailCheck(e.target.value),
                      })}
                      className={`${inputClass} min-w-0 flex-1 ${
                        emailCheck.status === 'invalid'
                          ? 'border-red-500/60 focus:border-red-500'
                          : isEmailVerified
                          ? 'cursor-not-allowed border-emerald-500/45 bg-[#0B1220] text-[#CBD5E1]'
                          : ''
                      }`}
                    />
                    {!isEmailVerified && (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={otpState.sending || otpState.cooldown > 0 || emailCheck.status === 'invalid'}
                        className="shrink-0 rounded-xl border border-[#3B82F6]/45 bg-[#3B82F6]/15 px-3.5 py-2.5 text-xs font-semibold text-[#93C5FD] transition-colors hover:bg-[#3B82F6]/25 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {otpState.sending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : otpState.cooldown > 0 ? (
                          `${otpState.cooldown}s`
                        ) : otpState.sent ? (
                          'Resend'
                        ) : (
                          'Send Code'
                        )}
                      </button>
                    )}
                  </div>

                  {errors.email ? (
                    <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
                  ) : emailCheck.status === 'checking' ? (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                      <Loader2 className="h-3 w-3 animate-spin text-[#60A5FA]" />
                      {emailCheck.message}
                    </p>
                  ) : emailCheck.status === 'invalid' ? (
                    <div className="mt-1 space-y-1 text-xs text-red-400">
                      <p>{emailCheck.message}</p>
                      {emailCheck.suggestion && (
                        <button
                          type="button"
                          onClick={() => {
                            const fixed = emailCheck.suggestion;
                            setValue('email', fixed, { shouldValidate: true });
                            runEmailCheck(fixed);
                          }}
                          className="font-semibold text-[#60A5FA] underline underline-offset-2 hover:text-[#93C5FD]"
                        >
                          Use {emailCheck.suggestion}
                        </button>
                      )}
                    </div>
                  ) : emailCheck.status === 'ready' && !otpState.sent && !isEmailVerified ? (
                    <p className="mt-1 text-[11px] text-[#CBD5E1]">{emailCheck.message}</p>
                  ) : null}

                  {/* 6-digit OTP verification box */}
                  {!isGoogleVerified && otpState.sent && !isEmailVerified && (
                    <div className="mt-2.5 rounded-xl border border-[#263449] bg-[#080D18] p-3">
                      <p className="text-[11px] text-[#CBD5E1]">
                        Enter the 6-digit code sent to <strong className="text-[#F8FAFC]">{watchedEmail}</strong>
                      </p>
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpState.code}
                          onChange={(e) =>
                            setOtpState((prev) => ({
                              ...prev,
                              code: e.target.value.replace(/\D/g, '').slice(0, 6),
                              error: '',
                            }))
                          }
                          placeholder="000000"
                          className="w-32 rounded-lg border border-[#263449] bg-[#101827] px-3 py-1.5 font-mono text-sm tracking-[0.2em] text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={otpState.verifying || otpState.code.length !== 6}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-50"
                        >
                          {otpState.verifying && <Loader2 className="h-3 w-3 animate-spin" />}
                          Verify Code
                        </button>
                      </div>
                    </div>
                  )}

                  {otpState.error && (
                    <p className="mt-1 text-xs text-red-400">{otpState.error}</p>
                  )}
                  {otpState.info && !otpState.error && !isEmailVerified && (
                    <p className="mt-1 text-[11px] text-[#60A5FA]">{otpState.info}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-[#F8FAFC]">
                    WhatsApp / Phone <span className="text-[#CBD5E1]">(optional)</span>
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    {...register('phone')}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="quickTopic" className="mb-1.5 block text-xs font-medium text-[#F8FAFC]">
                    Topic
                  </label>
                  <select id="quickTopic" {...register('quickTopic')} className={inputClass}>
                    {QUICK_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="message" className="mb-1.5 block text-xs font-medium text-[#F8FAFC]">
                  Message <span className="text-[#60A5FA]">*</span>
                </label>
                <textarea
                  id="message"
                  rows={5}
                  placeholder="Write your message, question, or collaboration idea..."
                  {...register('message', {
                    required: 'Please write a short message.',
                    minLength: { value: 10, message: 'At least 10 characters.' },
                    maxLength: { value: 2500, message: 'Max 2500 characters.' },
                  })}
                  className={`${inputClass} resize-y`}
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-red-400">{errors.message.message}</p>
                )}
              </div>

              <AnimatePresence mode="wait">
                {submitStatus && (
                  <motion.div
                    key={submitStatus.type}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                      submitStatus.type === 'success'
                        ? 'border-[#3B82F6]/40 bg-[#3B82F6]/10 text-[#F8FAFC]'
                        : 'border-red-500/40 bg-red-500/10 text-red-200'
                    }`}
                    role="status"
                    aria-live="polite"
                  >
                    {submitStatus.type === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    )}
                    <span>{submitStatus.message}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60 sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send Message
                    </>
                  )}
                </motion.button>

                <a
                  href="/start-project"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:underline"
                >
                  Need video editing? Open full brief
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
