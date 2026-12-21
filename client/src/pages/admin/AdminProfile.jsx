import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Save,
  Loader2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  User,
  Mail,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '../../components/common/BrandIcons';
import { profileApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { DEFAULT_ROTATING_TAGLINES } from '../../utils/constants';
import { getCloudinaryOptimizedThumb } from '../../utils/contact';
import { useProfile } from '../../context/ProfileContext';
import { useAdminData } from '../../context/AdminDataContext';
import { emitLiveSync } from '../../utils/liveSync';
import MediaUploader from '../../components/admin/MediaUploader';
import Loader from '../../components/common/Loader';
import Toast from '../../components/common/Toast';

const MAX_ROTATING_TAGLINES = 8;

const AdminProfile = () => {
  const { setProfile } = useProfile();
  const {
    adminProfile: cachedProfile,
    setAdminProfile: setCachedProfile,
    loadAdminProfile,
  } = useAdminData();
  const [loading, setLoading] = useState(!cachedProfile);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [rotatingTaglines, setRotatingTaglines] = useState(DEFAULT_ROTATING_TAGLINES);
  const [newTagline, setNewTagline] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm();

  const profileImage = watch('profileImage');
  const heroBgVideoUrl = watch('heroBgVideoUrl');
  const liveName = watch('name') || 'Shankar Kashyap';
  const liveProfession = watch('profession') || 'Professional Video Editor & Freelancer';
  const liveTagline = watch('tagline') || 'Turning Ideas Into Visual Stories.';
  const liveSoftware = watch('editingSoftware') || 'CapCut';
  const liveInstagram = watch('instagram');
  const liveWhatsapp = watch('whatsapp');
  const liveEmail = watch('email');

  useEffect(() => {
    document.title = 'Profile & Branding — Shankar Studio CMS';
    const applyProfile = (p) => {
      if (!p) return;
      reset({
        name: p.name || '',
        profession: p.profession || '',
        tagline: p.tagline || '',
        intro: p.intro || '',
        bio: p.bio || '',
        profileImage: p.profileImage || '',
        profileImagePublicId: p.profileImagePublicId || '',
        heroBgVideoUrl: p.heroBgVideoUrl || '',
        heroBgVideoPublicId: p.heroBgVideoPublicId || '',
        editingSoftware: p.editingSoftware || 'CapCut',
        instagram: p.socialLinks?.instagram || '',
        whatsapp: p.socialLinks?.whatsapp || '',
        email: p.socialLinks?.email || '',
      });
      setRotatingTaglines(
        Array.isArray(p.rotatingTaglines) ? p.rotatingTaglines : DEFAULT_ROTATING_TAGLINES
      );
    };

    if (cachedProfile) {
      applyProfile(cachedProfile);
      setLoading(false);
    }

    loadAdminProfile()
      .then((p) => applyProfile(p))
      .catch((err) => {
        if (!cachedProfile) {
          setToast({ type: 'error', message: getErrorMessage(err, 'Failed to load profile.') });
        }
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddTagline = () => {
    const trimmed = newTagline.trim();
    if (trimmed.length < 2) {
      setToast({ type: 'error', message: 'Tagline must be at least 2 characters.' });
      return;
    }
    if (rotatingTaglines.length >= MAX_ROTATING_TAGLINES) {
      setToast({
        type: 'error',
        message: `Maximum ${MAX_ROTATING_TAGLINES} rotating taglines allowed.`,
      });
      return;
    }
    setRotatingTaglines((prev) => [...prev, trimmed]);
    setNewTagline('');
  };

  const handleUpdateTagline = (idx, value) => {
    setRotatingTaglines((prev) => prev.map((item, i) => (i === idx ? value : item)));
  };

  const handleRemoveTagline = (idx) => {
    setRotatingTaglines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMoveTagline = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= rotatingTaglines.length) return;
    setRotatingTaglines((prev) => {
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const cleanedTaglines = rotatingTaglines.map((line) => line.trim()).filter(Boolean);
      const invalidLine = cleanedTaglines.find((line) => line.length < 2 || line.length > 90);
      if (invalidLine) {
        setToast({
          type: 'error',
          message: 'Each rotating tagline must be between 2 and 90 characters.',
        });
        setSaving(false);
        return;
      }

      const payload = {
        name: values.name.trim(),
        profession: values.profession.trim(),
        tagline: values.tagline.trim(),
        rotatingTaglines: cleanedTaglines,
        intro: values.intro?.trim() || '',
        bio: values.bio.trim(),
        profileImage: values.profileImage?.trim() || '',
        profileImagePublicId: values.profileImagePublicId?.trim() || '',
        heroBgVideoUrl: values.heroBgVideoUrl?.trim() || '',
        heroBgVideoPublicId: values.heroBgVideoPublicId?.trim() || '',
        editingSoftware: values.editingSoftware?.trim() || '',
        socialLinks: {
          instagram: values.instagram?.trim() || '',
          whatsapp: values.whatsapp?.trim() || '',
          email: values.email?.trim() || '',
        },
      };
      const res = await profileApi.update(payload);
      if (res?.data) {
        setProfile(res.data);
        setCachedProfile(res.data);
        if (Array.isArray(res.data.rotatingTaglines)) {
          setRotatingTaglines(res.data.rotatingTaglines);
        }
        emitLiveSync('profile');
      }
      setToast({ type: 'success', message: 'Profile updated and live on your website.' });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to update profile.') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader label="Loading profile settings..." />;

  const previewImgUrl = getCloudinaryOptimizedThumb(profileImage);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
          Profile &amp; Branding
        </h1>
        <p className="mt-1 text-sm text-[#CBD5E1]">
          Changes saved here update immediately across your public portfolio.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Sticky Live Preview Card */}
        <aside className="xl:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#263449] bg-[#101827] p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                <Sparkles className="h-3.5 w-3.5" />
                Live Preview
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                Public Hero
              </span>
            </div>

            <div className="flex flex-col items-center rounded-xl border border-[#263449] bg-[#080D18] px-5 py-6 text-center">
              <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-[#263449] bg-[#151F30] ring-2 ring-[#3B82F6]/30">
                {previewImgUrl ? (
                  <img
                    src={previewImgUrl}
                    alt={liveName}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
                    <User className="h-10 w-10" />
                  </div>
                )}
              </div>

              <p className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-[#60A5FA]">
                {liveProfession}
              </p>
              <h2 className="mt-1.5 font-display text-lg font-bold text-[#F8FAFC]">
                {liveName}
              </h2>
              <p className="mt-1 text-xs text-[#CBD5E1]">Editing with {liveSoftware}</p>

              <p className="mt-4 rounded-lg border border-[#263449] bg-[#101827] px-3 py-2 text-xs font-medium text-[#93C5FD]">
                &ldquo;{liveTagline}&rdquo;
              </p>

              <p className="mt-2 text-[11px] text-[#CBD5E1]">
                +{rotatingTaglines.filter((l) => l.trim()).length} rotating tagline
                {rotatingTaglines.filter((l) => l.trim()).length === 1 ? '' : 's'} queued
              </p>

              <div className="mt-4 flex items-center gap-2">
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${
                    liveInstagram
                      ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]'
                      : 'border-[#263449] bg-[#101827] text-[#CBD5E1]'
                  }`}
                  title="Instagram"
                >
                  <InstagramIcon className="h-4 w-4" />
                </span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${
                    liveWhatsapp
                      ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]'
                      : 'border-[#263449] bg-[#101827] text-[#CBD5E1]'
                  }`}
                  title="WhatsApp"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                </span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${
                    liveEmail
                      ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]'
                      : 'border-[#263449] bg-[#101827] text-[#CBD5E1]'
                  }`}
                  title="Email"
                >
                  <Mail className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#263449] bg-[#151F30]/50 p-3 text-xs text-[#CBD5E1]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
              <span>
                Inquiry email alerts also default to the <strong>Contact Email</strong> set in
                this form.
              </span>
            </div>
          </div>
        </aside>

        {/* Right Sectioned Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 xl:col-span-8">
          {/* Card 1: Photo & Identity */}
          <section className="space-y-5 rounded-2xl border border-[#263449] bg-[#101827] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Identity &amp; Photo</h2>
              <p className="text-xs text-[#CBD5E1]">
                Your name, role, editing tool, and circular hero portrait.
              </p>
            </div>

            <MediaUploader
              uploadType="profile"
              label="Profile Photo"
              currentUrl={profileImage}
              onUploaded={(res) => {
                setValue('profileImage', res.secureUrl, { shouldValidate: true });
                setValue('profileImagePublicId', res.publicId);
              }}
              onClear={() => {
                setValue('profileImage', '');
                setValue('profileImagePublicId', '');
              }}
            />

            <div>
              <label className="mb-1 block text-xs text-[#CBD5E1]">
                Or paste a direct HTTPS image URL
              </label>
              <input
                type="url"
                placeholder="https://res.cloudinary.com/..."
                {...register('profileImage')}
                className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Full Name *
                </label>
                <input
                  type="text"
                  {...register('name', { required: 'Name is required.' })}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Profession Title *
                </label>
                <input
                  type="text"
                  {...register('profession', { required: 'Profession is required.' })}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                />
                {errors.profession && (
                  <p className="mt-1 text-xs text-red-400">{errors.profession.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Editing Software
                </label>
                <input
                  type="text"
                  placeholder="CapCut"
                  {...register('editingSoftware')}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Hero Taglines */}
          <section className="space-y-5 rounded-2xl border border-[#263449] bg-[#101827] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Hero Headline &amp; Rotating Taglines
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                The primary tagline displays first, then cycles smoothly every 3.6s.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                Primary Tagline *
              </label>
              <input
                type="text"
                {...register('tagline', { required: 'Tagline is required.' })}
                className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              />
              {errors.tagline && (
                <p className="mt-1 text-xs text-red-400">{errors.tagline.message}</p>
              )}
            </div>

            <div className="rounded-xl border border-[#263449] bg-[#151F30]/40 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Additional Rotating Taglines
                </span>
                <span className="rounded-md border border-[#263449] bg-[#080D18] px-2 py-0.5 text-[11px] font-medium text-[#60A5FA]">
                  {rotatingTaglines.length} / {MAX_ROTATING_TAGLINES}
                </span>
              </div>

              <div className="space-y-2">
                {rotatingTaglines.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#263449] bg-[#080D18]/60 px-4 py-3 text-xs text-[#CBD5E1]">
                    No extra taglines — only the primary tagline will display.
                  </p>
                ) : (
                  rotatingTaglines.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-5 shrink-0 text-center text-xs font-medium text-[#CBD5E1]">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={line}
                        maxLength={90}
                        onChange={(e) => handleUpdateTagline(idx, e.target.value)}
                        aria-label={`Rotating tagline ${idx + 1}`}
                        className="min-w-0 flex-1 rounded-lg border border-[#263449] bg-[#080D18] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleMoveTagline(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-lg border border-[#263449] bg-[#080D18] p-2 text-[#CBD5E1] hover:text-[#F8FAFC] disabled:opacity-35"
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveTagline(idx, 1)}
                        disabled={idx === rotatingTaglines.length - 1}
                        className="rounded-lg border border-[#263449] bg-[#080D18] p-2 text-[#CBD5E1] hover:text-[#F8FAFC] disabled:opacity-35"
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTagline(idx)}
                        className="rounded-lg border border-[#263449] bg-[#080D18] p-2 text-[#CBD5E1] hover:border-red-500/50 hover:text-red-400"
                        aria-label="Remove tagline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {rotatingTaglines.length < MAX_ROTATING_TAGLINES && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newTagline}
                    maxLength={90}
                    onChange={(e) => setNewTagline(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTagline();
                      }
                    }}
                    placeholder="Add another short tagline..."
                    className="min-w-0 flex-1 rounded-lg border border-[#263449] bg-[#080D18] px-3.5 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddTagline}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/15 px-4 py-2 text-xs font-semibold text-[#60A5FA] transition-colors hover:bg-[#3B82F6]/25"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Tagline
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                Hero Introduction
              </label>
              <textarea
                rows={2}
                {...register('intro')}
                className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            {/* Subtle Looping Hero Background Video */}
            <div className="space-y-3 rounded-xl border border-[#263449] bg-[#151F30]/40 p-4">
              <div>
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  Hero Background Video (Optional)
                </h3>
                <p className="mt-0.5 text-xs text-[#CBD5E1]">
                  Plays muted in a continuous loop softly behind the hero section with a dark
                  navy overlay. Free loops available on Pexels Videos &amp; Pixabay Videos.
                </p>
              </div>

              <MediaUploader
                uploadType="video"
                label="Background Loop Video"
                currentUrl={heroBgVideoUrl}
                helperText="Recommended: short 5–20s 720p/1080p MP4/WebM loop (under 25 MB for fast loading)"
                onUploaded={(res) => {
                  setValue('heroBgVideoUrl', res.secureUrl, { shouldValidate: true });
                  setValue('heroBgVideoPublicId', res.publicId);
                }}
                onClear={() => {
                  setValue('heroBgVideoUrl', '');
                  setValue('heroBgVideoPublicId', '');
                }}
              />

              <div>
                <label className="mb-1 block text-xs text-[#CBD5E1]">
                  Or paste a direct HTTPS MP4 / WebM video URL
                </label>
                <input
                  type="url"
                  placeholder="https://res.cloudinary.com/.../hero-loop.mp4"
                  {...register('heroBgVideoUrl')}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Card 3: Biography */}
          <section className="space-y-4 rounded-2xl border border-[#263449] bg-[#101827] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">About Biography</h2>
              <p className="text-xs text-[#CBD5E1]">
                Use a blank line between paragraphs for clean spacing.
              </p>
            </div>
            <textarea
              rows={6}
              {...register('bio', {
                required: 'Biography is required.',
                minLength: { value: 10, message: 'At least 10 characters.' },
              })}
              className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm leading-relaxed text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            />
            {errors.bio && <p className="text-xs text-red-400">{errors.bio.message}</p>}
          </section>

          {/* Card 4: Contact Channels */}
          <section className="space-y-4 rounded-2xl border border-[#263449] bg-[#101827] p-6">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Contact Channels</h2>
              <p className="text-xs text-[#CBD5E1]">
                Leave any field empty to display a placeholder publicly.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Instagram URL
                </label>
                <input
                  type="url"
                  placeholder="https://instagram.com/..."
                  {...register('instagram')}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  {...register('whatsapp')}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Contact Email
                </label>
                <input
                  type="email"
                  placeholder="hello@example.com"
                  {...register('email')}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Sticky Bottom Save Bar */}
          <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#263449] bg-[#0C1322]/95 px-5 py-3.5 shadow-2xl shadow-black/50 backdrop-blur-md">
            <span className="text-xs text-[#CBD5E1]">
              Remember to save after editing profile or rotating taglines.
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminProfile;
