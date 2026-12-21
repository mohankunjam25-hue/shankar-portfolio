import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, Loader2 } from 'lucide-react';
import { PROJECT_CATEGORIES } from '../../utils/constants';
import MediaUploader from './MediaUploader';

const ProjectFormModal = ({ open, project, saving, onSubmit, onClose }) => {
  const isEditing = Boolean(project?._id);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      category: PROJECT_CATEGORIES[0],
      videoUrl: '',
      videoPublicId: '',
      thumbnailUrl: '',
      thumbnailPublicId: '',
      featured: false,
      published: true,
    },
  });

  const videoUrl = watch('videoUrl');
  const thumbnailUrl = watch('thumbnailUrl');

  useEffect(() => {
    if (!open) return;
    if (project) {
      reset({
        title: project.title || '',
        description: project.description || '',
        category: project.category || PROJECT_CATEGORIES[0],
        videoUrl: project.videoUrl || '',
        videoPublicId: project.videoPublicId || '',
        thumbnailUrl: project.thumbnailUrl || '',
        thumbnailPublicId: project.thumbnailPublicId || '',
        featured: Boolean(project.featured),
        published: Boolean(project.published),
      });
    } else {
      reset({
        title: '',
        description: '',
        category: PROJECT_CATEGORIES[0],
        videoUrl: '',
        videoPublicId: '',
        thumbnailUrl: '',
        thumbnailPublicId: '',
        featured: false,
        published: true,
      });
    }
  }, [open, project, reset]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D18]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#263449] bg-[#101827] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#263449] bg-[#101827] px-6 py-4">
          <h2 id="project-form-title" className="text-lg font-bold text-[#F8FAFC]">
            {isEditing ? 'Edit Project' : 'Add New Project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1 text-[#CBD5E1] hover:bg-[#151F30] hover:text-[#F8FAFC]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                Project Title <span className="text-[#60A5FA]">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g., Product Launch Instagram Reel"
                {...register('title', {
                  required: 'Project title is required.',
                  minLength: { value: 2, message: 'At least 2 characters.' },
                  maxLength: { value: 140, message: 'Max 140 characters.' },
                })}
                className="w-full rounded-lg border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                Category <span className="text-[#60A5FA]">*</span>
              </label>
              <select
                {...register('category', { required: 'Category is required.' })}
                className="w-full rounded-lg border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-[#F8FAFC]">
                Description <span className="text-[#60A5FA]">*</span>
              </label>
              <textarea
                rows={3}
                placeholder="Briefly describe the editing style, goal, or structure of this project..."
                {...register('description', {
                  required: 'Description is required.',
                  minLength: { value: 10, message: 'At least 10 characters.' },
                  maxLength: { value: 1500, message: 'Max 1500 characters.' },
                })}
                className="w-full rounded-lg border border-[#263449] bg-[#080D18] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>
              )}
            </div>
          </div>

          {/* Thumbnail Uploader + Direct URL fallback */}
          <div className="space-y-3 rounded-xl border border-[#263449] bg-[#151F30]/60 p-4">
            <MediaUploader
              uploadType="thumbnail"
              label="Thumbnail Image *"
              currentUrl={thumbnailUrl}
              onUploaded={(res) => {
                setValue('thumbnailUrl', res.secureUrl, { shouldValidate: true });
                setValue('thumbnailPublicId', res.publicId);
              }}
              onClear={() => {
                setValue('thumbnailUrl', '', { shouldValidate: true });
                setValue('thumbnailPublicId', '');
              }}
            />
            <div>
              <label className="mb-1 block text-xs text-[#CBD5E1]">
                Or paste a direct Cloudinary / HTTPS thumbnail URL
              </label>
              <input
                type="url"
                placeholder="https://res.cloudinary.com/..."
                {...register('thumbnailUrl', {
                  required: 'Thumbnail image is required.',
                  pattern: {
                    value: /^https?:\/\/.+/i,
                    message: 'Must be a valid http(s) URL.',
                  },
                })}
                className="w-full rounded-lg border border-[#263449] bg-[#080D18] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
              />
              {errors.thumbnailUrl && (
                <p className="mt-1 text-xs text-red-400">{errors.thumbnailUrl.message}</p>
              )}
            </div>
          </div>

          {/* Video Uploader + Direct URL fallback */}
          <div className="space-y-3 rounded-xl border border-[#263449] bg-[#151F30]/60 p-4">
            <MediaUploader
              uploadType="video"
              label="Project Video *"
              currentUrl={videoUrl}
              onUploaded={(res) => {
                setValue('videoUrl', res.secureUrl, { shouldValidate: true });
                setValue('videoPublicId', res.publicId);
              }}
              onClear={() => {
                setValue('videoUrl', '', { shouldValidate: true });
                setValue('videoPublicId', '');
              }}
            />
            <div>
              <label className="mb-1 block text-xs text-[#CBD5E1]">
                Or paste a direct Cloudinary / HTTPS video URL
              </label>
              <input
                type="url"
                placeholder="https://res.cloudinary.com/..."
                {...register('videoUrl', {
                  required: 'Video URL is required.',
                  pattern: {
                    value: /^https?:\/\/.+/i,
                    message: 'Must be a valid http(s) URL.',
                  },
                })}
                className="w-full rounded-lg border border-[#263449] bg-[#080D18] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
              />
              {errors.videoUrl && (
                <p className="mt-1 text-xs text-red-400">{errors.videoUrl.message}</p>
              )}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#F8FAFC]">
              <input
                type="checkbox"
                {...register('published')}
                className="h-4 w-4 rounded border-[#263449] bg-[#080D18] accent-[#3B82F6]"
              />
              <span>Publish on public portfolio</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#F8FAFC]">
              <input
                type="checkbox"
                {...register('featured')}
                className="h-4 w-4 rounded border-[#263449] bg-[#080D18] accent-[#3B82F6]"
              />
              <span>Mark as featured</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#263449] pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[#263449] bg-[#151F30] px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:border-[#3B82F6]/60 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2563EB] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectFormModal;
