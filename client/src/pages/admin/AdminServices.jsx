import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Layers,
  Search,
  Video,
} from 'lucide-react';
import { servicesApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { SERVICE_ICON_OPTIONS } from '../../utils/constants';
import { getIconComponent } from '../../utils/iconMap';
import { useProfile } from '../../context/ProfileContext';
import { useAdminData } from '../../context/AdminDataContext';
import { emitLiveSync } from '../../utils/liveSync';
import MediaUploader from '../../components/admin/MediaUploader';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import Toast from '../../components/common/Toast';

const AdminServices = () => {
  const { refreshServices } = useProfile();
  const { services: cachedServices, loadServices: fetchServices } = useAdminData();
  const services = useMemo(() => cachedServices || [], [cachedServices]);
  const [loading, setLoading] = useState(cachedServices === null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm();

  const serviceVideoUrl = watch('videoUrl');

  const loadServices = useCallback(
    async ({ force = false } = {}) => {
      if (cachedServices === null) setLoading(true);
      try {
        await fetchServices({ force });
      } catch (err) {
        setToast({ type: 'error', message: getErrorMessage(err, 'Failed to load services.') });
      } finally {
        setLoading(false);
      }
    },
    [cachedServices, fetchServices]
  );

  useEffect(() => {
    document.title = 'Services Catalog — Shankar Studio CMS';
    loadServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (filter === 'active' && !s.active) return false;
      if (filter === 'inactive' && s.active) return false;
      if (
        q &&
        !s.title.toLowerCase().includes(q) &&
        !s.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [services, search, filter]);

  const openCreate = () => {
    setEditing(null);
    reset({
      title: '',
      description: '',
      icon: 'Film',
      videoUrl: '',
      videoPublicId: '',
      sortOrder: services.length + 1,
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (service) => {
    setEditing(service);
    reset({
      title: service.title,
      description: service.description,
      icon: service.icon || 'Film',
      videoUrl: service.videoUrl || '',
      videoPublicId: service.videoPublicId || '',
      sortOrder: service.sortOrder ?? 0,
      active: Boolean(service.active),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    setSaving(true);
    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      icon: values.icon,
      videoUrl: values.videoUrl?.trim() || '',
      videoPublicId: values.videoPublicId?.trim() || '',
      active: Boolean(values.active),
      sortOrder: Number(values.sortOrder) || 0,
    };
    try {
      if (editing?._id) {
        await servicesApi.update(editing._id, payload);
        setToast({ type: 'success', message: 'Service updated successfully.' });
      } else {
        await servicesApi.create(payload);
        setToast({ type: 'success', message: 'Service added successfully.' });
      }
      setModalOpen(false);
      await loadServices({ force: true });
      await refreshServices();
      emitLiveSync('services');
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to save service.') });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (service) => {
    try {
      await servicesApi.update(service._id, { active: !service.active });
      await loadServices({ force: true });
      await refreshServices();
      emitLiveSync('services');
      setToast({
        type: 'success',
        message: !service.active ? 'Service activated.' : 'Service deactivated.',
      });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Could not update status.') });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await servicesApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      setToast({ type: 'success', message: 'Service deleted.' });
      await loadServices({ force: true });
      await refreshServices();
      emitLiveSync('services');
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to delete service.') });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Services Catalog
          </h1>
          <p className="mt-1 text-sm text-[#CBD5E1]">
            {services.filter((s) => s.active).length} active of {services.length} total services
            &middot; Upload a preview video per service card
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
        >
          <Plus className="h-4 w-4" />
          Add Service
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#263449] bg-[#101827] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CBD5E1]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services..."
            className="w-full rounded-xl border border-[#263449] bg-[#080D18] py-2 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>
        <div className="flex gap-1.5">
          {['all', 'active', 'inactive'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === f
                  ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#60A5FA]'
                  : 'border-[#263449] bg-[#080D18] text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Loader label="Loading services..." />
      ) : filteredServices.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={services.length === 0 ? 'No services yet' : 'No matching services'}
          description="Add or adjust your filters to manage your offered editing services."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white"
            >
              Add Service
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredServices.map((service) => {
            const Icon = getIconComponent(service.icon);
            return (
              <div
                key={service._id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#263449] bg-[#101827] transition-colors hover:border-[#3B82F6]/50"
              >
                {/* Mini Preview Strip */}
                <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-[#263449] bg-[#080D18]">
                  {service.videoUrl ? (
                    <>
                      <video
                        src={service.videoUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover opacity-80 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0"
                      />
                      <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 backdrop-blur-sm">
                        <Video className="h-3 w-3" />
                        Video Live
                      </span>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#CBD5E1]">
                      <Video className="h-5 w-5" />
                      <span className="text-[11px]">No preview video — click Edit to upload</span>
                    </div>
                  )}

                  <div className="absolute right-2.5 top-2.5">
                    <button
                      type="button"
                      onClick={() => toggleActive(service)}
                      role="switch"
                      aria-checked={Boolean(service.active)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm"
                    >
                      <span>{service.active ? 'Live' : 'Hidden'}</span>
                      <span
                        className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                          service.active ? 'bg-[#3B82F6]' : 'bg-[#263449]'
                        }`}
                      >
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full bg-white transition-transform ${
                            service.active ? 'translate-x-3.5' : 'translate-x-1'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#151F30] text-[#60A5FA]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="line-clamp-1 font-semibold text-[#F8FAFC]">
                        {service.title}
                      </h3>
                    </div>
                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#CBD5E1]">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#263449] pt-3">
                    <span className="rounded-md border border-[#263449] bg-[#151F30] px-2 py-0.5 text-[11px] text-[#CBD5E1]">
                      Order #{service.sortOrder ?? 0}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(service)}
                        className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
                        aria-label="Edit service"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(service)}
                        className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:border-red-500/50 hover:text-red-400"
                        aria-label="Delete service"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Service Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D18]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#263449] bg-[#101827] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#263449] bg-[#101827] px-6 py-4">
              <h2 className="text-lg font-bold text-[#F8FAFC]">
                {editing ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                onClick={() => !saving && setModalOpen(false)}
                className="rounded-lg p-1 text-[#CBD5E1] hover:text-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Service Title *
                </label>
                <input
                  type="text"
                  {...register('title', {
                    required: 'Title is required.',
                    minLength: { value: 2, message: 'At least 2 characters.' },
                  })}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                  Description *
                </label>
                <textarea
                  rows={3}
                  {...register('description', {
                    required: 'Description is required.',
                    minLength: { value: 10, message: 'At least 10 characters.' },
                  })}
                  className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>
                )}
              </div>

              {/* Card Looping Video Uploader */}
              <div className="space-y-2.5 rounded-xl border border-[#263449] bg-[#151F30]/50 p-4">
                <MediaUploader
                  uploadType="video"
                  label="Service Card Preview Video (Optional)"
                  helperText="Short muted MP4/WebM loop shown grayscale under a dark shadow, turning full color on hover."
                  currentUrl={serviceVideoUrl}
                  onUploaded={(res) => {
                    setValue('videoUrl', res.secureUrl, { shouldValidate: true });
                    setValue('videoPublicId', res.publicId);
                  }}
                  onClear={() => {
                    setValue('videoUrl', '');
                    setValue('videoPublicId', '');
                  }}
                />
                <div>
                  <label className="mb-1 block text-xs text-[#CBD5E1]">
                    Or paste a direct HTTPS MP4 / WebM URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://res.cloudinary.com/.../reels-loop.mp4"
                    {...register('videoUrl')}
                    className="w-full rounded-lg border border-[#263449] bg-[#080D18] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                    Icon
                  </label>
                  <select
                    {...register('icon')}
                    className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                  >
                    {SERVICE_ICON_OPTIONS.map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    {...register('sortOrder')}
                    className="w-full rounded-xl border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#F8FAFC]">
                <input
                  type="checkbox"
                  {...register('active')}
                  className="h-4 w-4 accent-[#3B82F6]"
                />
                <span>Visible on public website</span>
              </label>

              <div className="flex justify-end gap-3 border-t border-[#263449] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#263449] bg-[#151F30] px-4 py-2 text-sm text-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2563EB] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete service?"
        description={`"${deleteTarget?.title || ''}" will be permanently removed from your services list along with any linked preview video.`}
        confirmLabel="Delete Service"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminServices;
