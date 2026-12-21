import { useRef, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import {
  getUploadConstraints,
  uploadToCloudinary,
} from '../../services/cloudinaryUpload';
import { getErrorMessage } from '../../services/apiClient';

const MediaUploader = ({
  uploadType,
  label,
  currentUrl,
  onUploaded,
  onClear,
  helperText,
}) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const constraints = getUploadConstraints(uploadType);
  const isVideo = uploadType === 'video';

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);
    setProgress(0);

    try {
      const result = await uploadToCloudinary({
        file,
        uploadType,
        onProgress: setProgress,
      });
      onUploaded(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed. Please try again.'));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#F8FAFC]">{label}</span>
        {currentUrl && onClear && (
          <button
            type="button"
            onClick={onClear}
            disabled={uploading}
            className="inline-flex items-center gap-1 text-xs text-[#CBD5E1] hover:text-red-400"
          >
            <X className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>

      <div className="rounded-xl border border-dashed border-[#263449] bg-[#080D18] p-4">
        {currentUrl && (
          <div className="mb-3 overflow-hidden rounded-lg border border-[#263449] bg-[#101827]">
            {isVideo ? (
              <video
                src={currentUrl}
                controls
                preload="metadata"
                className="max-h-44 w-full bg-black object-contain"
              />
            ) : (
              <img
                src={currentUrl}
                alt={`${label} preview`}
                className="max-h-44 w-full object-contain"
              />
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#CBD5E1]">
            <p>{helperText || constraints?.label}</p>
            {currentUrl && !uploading && (
              <p className="mt-1 inline-flex items-center gap-1 text-[#60A5FA]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Media attached
              </p>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept={constraints?.accept}
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg border border-[#263449] bg-[#151F30] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6] disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60A5FA]" />
                Uploading {progress}%
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5 text-[#60A5FA]" />
                {currentUrl ? 'Replace File' : 'Upload to Cloudinary'}
              </>
            )}
          </button>
        </div>

        {uploading && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#151F30]">
            <div
              className="h-full rounded-full bg-[#3B82F6] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {error && (
          <p className="mt-2.5 flex items-start gap-1.5 text-xs text-red-400">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </div>
    </div>
  );
};

export default MediaUploader;
