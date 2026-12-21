import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, AlertCircle, Star } from 'lucide-react';
import { formatDate } from '../../utils/contact';
import { CINEMATIC_EASE } from '../common/MotionPrimitives';

const VideoModal = ({ project, onClose }) => {
  const [videoLoading, setVideoLoading] = useState(true);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    setVideoLoading(true);
    setVideoError(false);
  }, [project]);

  useEffect(() => {
    if (!project) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  const videoSrc = project?.optimizedVideoUrl || project?.videoUrl;
  const posterSrc = project?.optimizedThumbnailUrl || project?.thumbnailUrl;

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="video-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D18]/90 p-4 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-modal-title"
          onClick={onClose}
        >
          <motion.div
            key={project._id}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.32, ease: CINEMATIC_EASE }}
            className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#263449] bg-[#101827] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#263449] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[#263449] bg-[#151F30] px-2.5 py-0.5 text-xs font-medium text-[#60A5FA]">
                    {project.category}
                  </span>
                  {project.featured && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#3B82F6]/15 px-2.5 py-0.5 text-xs font-medium text-[#60A5FA]">
                      <Star className="h-3 w-3 fill-current" />
                      Featured
                    </span>
                  )}
                  <span className="text-xs text-[#CBD5E1]">
                    {formatDate(project.createdAt)}
                  </span>
                </div>
                <h3
                  id="video-modal-title"
                  className="mt-2 truncate text-lg font-bold text-[#F8FAFC] sm:text-xl"
                >
                  {project.title}
                </h3>
              </div>

              <motion.button
                type="button"
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#151F30] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
                aria-label="Close video preview"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            {/* Video Container */}
            <div className="relative bg-black">
              <div className="relative flex aspect-video w-full items-center justify-center">
                {videoLoading && !videoError && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#080D18]/70 text-[#CBD5E1]">
                    <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
                    <span className="text-xs font-medium">Loading video preview...</span>
                  </div>
                )}

                {videoError ? (
                  <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                    <AlertCircle className="h-8 w-8 text-red-400" />
                    <p className="mt-3 text-sm font-medium text-[#F8FAFC]">
                      Unable to load this video right now.
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-[#CBD5E1]">
                      The video file may be unavailable or in a format unsupported by your browser.
                    </p>
                    {videoSrc && (
                      <a
                        href={videoSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 rounded-lg border border-[#263449] bg-[#151F30] px-4 py-2 text-xs font-medium text-[#60A5FA] hover:border-[#3B82F6]"
                      >
                        Open video directly
                      </a>
                    )}
                  </div>
                ) : (
                  <video
                    key={videoSrc}
                    src={videoSrc}
                    poster={posterSrc}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[62vh] w-full object-contain"
                    onLoadedData={() => setVideoLoading(false)}
                    onCanPlay={() => setVideoLoading(false)}
                    onError={() => {
                      setVideoLoading(false);
                      setVideoError(true);
                    }}
                  >
                    Your browser does not support HTML5 video playback.
                  </video>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="px-5 py-5 sm:px-6">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                About This Edit
              </h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                {project.description}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VideoModal;
