import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  Lock,
  Film,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  CloudUpload,
  MailCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/apiClient';
import { adminPath, IS_ADMIN_ONLY, PUBLIC_SITE_URL } from '../../utils/appMode';
import { CINEMATIC_EASE } from '../../components/common/MotionPrimitives';

const STUDIO_HIGHLIGHTS = [
  { icon: CloudUpload, text: 'Signed direct-to-Cloudinary video & thumbnail uploads' },
  { icon: MailCheck, text: 'Real-time inquiry tracking & Gmail email notifications' },
  { icon: Sparkles, text: 'Live control over hero taglines, profile & services' },
];

const AdminLogin = () => {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    document.title = 'Admin Login — Shankar Studio CMS';
  }, []);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(adminPath(), { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  const onSubmit = async (values) => {
    setError(null);
    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });
      navigate(adminPath(), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#080D18] text-[#F8FAFC]">
      {/* Subtle Ambient Navy Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-[#3B82F6]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-[#1D4ED8]/10 blur-3xl"
      />

      {/* Left Brand Panel (Desktop) */}
      <div className="relative hidden w-1/2 flex-col justify-between border-r border-[#263449] bg-[#0C1322] p-12 lg:flex xl:p-16">
        {IS_ADMIN_ONLY && PUBLIC_SITE_URL ? (
          <a
            href={PUBLIC_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 self-start"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/15 text-[#60A5FA]">
              <Film className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-base font-bold">Shankar Studio</p>
              <p className="text-xs text-[#CBD5E1]">Portfolio Management CMS</p>
            </div>
          </a>
        ) : (
          <Link to={adminPath()} className="inline-flex items-center gap-3 self-start">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/15 text-[#60A5FA]">
              <Film className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-base font-bold">Shankar Studio</p>
              <p className="text-xs text-[#CBD5E1]">Portfolio Management CMS</p>
            </div>
          </Link>
        )}

        <div className="max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#263449] bg-[#101827] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Protected Admin Workspace
          </span>
          <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl">
            Manage your video showcase &amp; client leads in one place.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">
            Update your rotating hero taglines, upload edited videos to Cloudinary, toggle
            featured work, and stay on top of project inquiries securely.
          </p>

          <ul className="mt-8 space-y-3.5">
            {STUDIO_HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-[#CBD5E1]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#60A5FA]">
                  <Icon className="h-4 w-4" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#CBD5E1]">
          HTTP-only cookie session &middot; Zero tokens stored in browser storage
        </p>
      </div>

      {/* Right Sign-In Form */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-5 py-12 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: CINEMATIC_EASE }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center lg:text-left">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#151F30] text-[#60A5FA] lg:hidden">
              <Film className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-[#CBD5E1]">
              Sign in with your administrator credentials to continue.
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-2xl border border-[#263449] bg-[#101827]/95 p-6 shadow-2xl shadow-black/40 backdrop-blur-sm sm:p-8"
          >
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-sm font-medium text-[#F8FAFC]"
                >
                  Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@example.com"
                  {...register('email', {
                    required: 'Email is required.',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Enter a valid email address.',
                    },
                  })}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] transition-colors focus:border-[#3B82F6] focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-sm font-medium text-[#F8FAFC]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    {...register('password', {
                      required: 'Password is required.',
                    })}
                    className="w-full rounded-xl border border-[#263449] bg-[#080D18] py-2.5 pl-4 pr-11 text-sm text-[#F8FAFC] placeholder-[#94A3B8] transition-colors focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#CBD5E1] hover:text-[#F8FAFC]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.password.message}</p>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              <motion.button
                type="submit"
                disabled={isSubmitting}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Sign In to Dashboard
                  </>
                )}
              </motion.button>
            </div>
          </form>

          {(!IS_ADMIN_ONLY || PUBLIC_SITE_URL) && (
            <div className="mt-6 text-center lg:text-left">
              {IS_ADMIN_ONLY ? (
                <a
                  href={PUBLIC_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-[#CBD5E1] transition-colors hover:text-[#60A5FA]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Open public portfolio
                </a>
              ) : (
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-sm text-[#CBD5E1] transition-colors hover:text-[#60A5FA]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to public portfolio
                </Link>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AdminLogin;
