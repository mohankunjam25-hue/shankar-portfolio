import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Layers, Play, X } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { getIconComponent } from '../../utils/iconMap';
import Loader from '../common/Loader';
import EmptyState from '../common/EmptyState';
import {
  CINEMATIC_EASE,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from '../common/MotionPrimitives';

const formatAspectLabel = (width, height) => {
  if (!width || !height) return null;
  const ratio = width / height;
  if (Math.abs(ratio - 9 / 16) < 0.08) return '9:16';
  if (Math.abs(ratio - 4 / 5) < 0.08) return '4:5';
  if (Math.abs(ratio - 1) < 0.08) return '1:1';
  if (Math.abs(ratio - 4 / 3) < 0.08) return '4:3';
  if (Math.abs(ratio - 16 / 9) < 0.12) return '16:9';
  if (Math.abs(ratio - 21 / 9) < 0.15) return '21:9';
  return `${width}×${height}`;
};

/**
 * Computes a viewport-clamped target rectangle centered over the card
 * that matches the video's exact native aspect ratio (zero cropping, zero overflow).
 */
const computeTargetRect = (originRect, videoWidth, videoHeight, pinned = false) => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 24;

  const nativeRatio =
    videoWidth > 0 && videoHeight > 0
      ? videoWidth / videoHeight
      : originRect.width / originRect.height;

  const isPortrait = nativeRatio < 0.9;
  const isSquare = nativeRatio >= 0.9 && nativeRatio <= 1.15;

  const maxW = Math.min(vw - pad * 2, isPortrait ? 390 : isSquare ? 480 : 760);
  const maxH = Math.min(vh - pad * 2, isPortrait ? 650 : isSquare ? 480 : 460);

  let width = maxW;
  let height = width / nativeRatio;

  if (height > maxH) {
    height = maxH;
    width = height * nativeRatio;
  }

  if (!isPortrait && width < originRect.width) {
    width = Math.min(originRect.width, vw - pad * 2);
    height = width / nativeRatio;
    if (height > vh - pad * 2) {
      height = vh - pad * 2;
      width = height * nativeRatio;
    }
  }

  const centerX = pinned ? vw / 2 : originRect.left + originRect.width / 2;
  const centerY = pinned ? vh / 2 : originRect.top + originRect.height / 2;

  let left = centerX - width / 2;
  let top = centerY - height / 2;

  left = Math.max(pad, Math.min(left, vw - width - pad));
  top = Math.max(pad, Math.min(top, vh - height - pad));

  return { left, top, width, height };
};

const HOVER_INTENT_MS = 160;

const ServicesSection = ({ onSelectService }) => {
  const { services, loadingServices } = useProfile();
  const [videoDims, setVideoDims] = useState({});
  const [preview, setPreview] = useState(null);
  const cardRefs = useRef({});
  const videoRefs = useRef({});
  const floatingVideoRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const canHoverRef = useRef(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      canHoverRef.current = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
  }, []);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const closePreview = useCallback(() => {
    clearHoverTimer();
    setPreview(null);
  }, [clearHoverTimer]);

  // Cancel pending hover timers on scroll and dismiss unpinned previews on scroll/resize/Esc
  useEffect(() => {
    const onScroll = () => {
      clearHoverTimer();
      setPreview((prev) => (prev && !prev.pinned ? null : prev));
    };
    const onResize = () => {
      clearHoverTimer();
      setPreview(null);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        clearHoverTimer();
        setPreview(null);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearHoverTimer();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clearHoverTimer]);

  // Sync floating preview video playback seamlessly from the card video
  useEffect(() => {
    if (!preview || !floatingVideoRef.current) return undefined;
    const el = floatingVideoRef.current;
    const startAt = preview.startTime || 0;
    const syncTime = () => {
      try {
        if (startAt > 0 && Math.abs(el.currentTime - startAt) > 0.25) {
          el.currentTime = startAt;
        }
        el.play().catch(() => {});
      } catch {
        // Ignore seek errors before metadata is ready
      }
    };
    if (el.readyState >= 1) {
      syncTime();
      return undefined;
    }
    el.addEventListener('loadedmetadata', syncTime, { once: true });
    return () => el.removeEventListener('loadedmetadata', syncTime);
  }, [preview]);

  const handleVideoLoaded = (serviceId, e) => {
    const { videoWidth, videoHeight } = e.currentTarget;
    if (!videoWidth || !videoHeight) return;
    setVideoDims((prev) => {
      const existing = prev[serviceId];
      if (existing?.width === videoWidth && existing?.height === videoHeight) return prev;
      return { ...prev, [serviceId]: { width: videoWidth, height: videoHeight } };
    });
  };

  const openPreview = useCallback(
    (service, { pinned = false } = {}) => {
      if (!service.videoUrl) return;
      const cardEl = cardRefs.current[service._id];
      const videoEl = videoRefs.current[service._id];
      if (!cardEl) return;

      const rect = cardEl.getBoundingClientRect();
      const width = videoEl?.videoWidth || videoDims[service._id]?.width || 0;
      const height = videoEl?.videoHeight || videoDims[service._id]?.height || 0;

      const origin = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
      const target = computeTargetRect(origin, width, height, pinned);

      setPreview({
        service,
        origin,
        target,
        pinned,
        ratioLabel: formatAspectLabel(width, height),
        startTime: videoEl?.currentTime || 0,
      });
    },
    [videoDims]
  );

  // Only triggers after lingering 160ms on the icon/title strip (prevents scroll popups)
  const handleTriggerEnter = (service) => {
    if (!canHoverRef.current || !service.videoUrl) return;
    clearHoverTimer();
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = null;
      openPreview(service, { pinned: false });
    }, HOVER_INTENT_MS);
  };

  const handleTriggerLeave = () => {
    clearHoverTimer();
  };

  const handleIconClick = (service, e) => {
    if (!service.videoUrl) return;
    e.preventDefault();
    e.stopPropagation();
    clearHoverTimer();
    openPreview(service, { pinned: true });
  };

  const handleFloatingMetadata = (e) => {
    const { videoWidth, videoHeight } = e.currentTarget;
    if (!videoWidth || !videoHeight) return;
    setPreview((prev) => {
      if (!prev) return null;
      const nextTarget = computeTargetRect(prev.origin, videoWidth, videoHeight, prev.pinned);
      const nextLabel = formatAspectLabel(videoWidth, videoHeight);
      if (
        prev.ratioLabel === nextLabel &&
        Math.abs(prev.target.width - nextTarget.width) < 2 &&
        Math.abs(prev.target.height - nextTarget.height) < 2
      ) {
        return prev;
      }
      return { ...prev, target: nextTarget, ratioLabel: nextLabel };
    });
  };

  return (
    <section
      id="services"
      className="relative overflow-hidden border-b border-[#263449]/70 bg-[#080D18] py-20 sm:py-24"
    >
      <div className="mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
            Services
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Video Editing Services
          </h2>
          <p className="mt-3 text-base text-[#CBD5E1]">
            Hover or click the icon &amp; title on any card to expand its full video in its
            original size. Click the card or arrow to start a project.
          </p>
        </Reveal>

        <div className="mt-12">
          {loadingServices ? (
            <Loader label="Loading services..." />
          ) : services.length === 0 ? (
            <Reveal>
              <EmptyState
                icon={Layers}
                title="Services coming soon"
                description="Service offerings are managed dynamically and will appear here once published from the admin dashboard."
              />
            </Reveal>
          ) : (
            <StaggerGrid
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              stagger={0.07}
            >
              {services.map((service) => {
                const Icon = getIconComponent(service.icon);
                const hasVideo = Boolean(service.videoUrl);
                const isExpanded = preview?.service?._id === service._id;

                return (
                  <StaggerItem key={service._id}>
                    <a
                      ref={(el) => {
                        if (el) cardRefs.current[service._id] = el;
                        else delete cardRefs.current[service._id];
                      }}
                      href={`/start-project?service=${encodeURIComponent(service.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onSelectService?.(service.title)}
                      aria-label={`Start a project brief for ${service.title}`}
                      className={`group relative block aspect-[16/10] min-h-[260px] w-full overflow-hidden rounded-2xl border border-[#263449] bg-[#101827] shadow-xl shadow-black/40 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                        isExpanded
                          ? 'opacity-35 ring-1 ring-[#3B82F6]/30'
                          : 'hover:-translate-y-1 hover:border-[#3B82F6]/60 hover:shadow-2xl hover:shadow-black/60'
                      }`}
                    >
                      {/* Background Media: Looping Muted Video (smooth in-card B&W -> color on hover) */}
                      {hasVideo ? (
                        <video
                          ref={(el) => {
                            if (el) videoRefs.current[service._id] = el;
                            else delete videoRefs.current[service._id];
                          }}
                          src={service.videoUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          onLoadedMetadata={(e) => handleVideoLoaded(service._id, e)}
                          className="absolute inset-0 h-full w-full scale-100 object-cover grayscale brightness-90 contrast-105 transition-all duration-500 ease-out group-hover:scale-105 group-hover:grayscale-0 group-hover:brightness-100"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#151F30] via-[#101827] to-[#080D18] transition-transform duration-500 group-hover:scale-105">
                          <Icon className="h-24 w-24 text-[#3B82F6]/15 transition-all duration-500 group-hover:scale-110 group-hover:text-[#60A5FA]/35" />
                        </div>
                      )}

                      {/* Deep Black Shadow Overlay */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15 transition-opacity duration-500 ${
                          hasVideo
                            ? 'opacity-95 group-hover:opacity-25'
                            : 'opacity-90 group-hover:opacity-45'
                        }`}
                      />

                      {/* Subtle top-right circular black action button */}
                      <span
                        aria-hidden="true"
                        className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black text-white shadow-lg shadow-black/50 ring-1 ring-white/15 transition-all duration-300 group-hover:scale-108 group-hover:bg-black/95 group-hover:ring-[#60A5FA]/60"
                      >
                        <ArrowRight className="h-5 w-5 transition-all duration-300 group-hover:scale-0 group-hover:opacity-0" />
                        <ArrowUpRight className="absolute h-5 w-5 scale-0 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100" />
                      </span>

                      {/* Foreground Title & Description */}
                      <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6">
                        {/* Targeted Actual-Size Preview Trigger Zone: Icon + Title ONLY */}
                        <div
                          onMouseEnter={() => handleTriggerEnter(service)}
                          onMouseLeave={handleTriggerLeave}
                          className="inline-flex max-w-full flex-col items-start"
                        >
                          <button
                            type="button"
                            onClick={(e) => handleIconClick(service, e)}
                            disabled={!hasVideo}
                            title={
                              hasVideo
                                ? `Preview full ${service.title} video`
                                : service.title
                            }
                            aria-label={
                              hasVideo
                                ? `Open full-size video preview for ${service.title}`
                                : service.title
                            }
                            className={`mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-black/65 text-[#60A5FA] backdrop-blur-sm transition-all duration-200 ${
                              hasVideo
                                ? 'cursor-pointer hover:scale-110 hover:border-[#60A5FA]/70 hover:bg-[#3B82F6]/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]'
                                : 'cursor-default'
                            }`}
                          >
                            {hasVideo ? (
                              <span className="relative flex items-center justify-center">
                                <Icon className="h-4 w-4 transition-opacity duration-200 group-hover:opacity-0" />
                                <Play className="absolute h-3.5 w-3.5 fill-current opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                              </span>
                            ) : (
                              <Icon className="h-4 w-4" />
                            )}
                          </button>

                          <h3
                            className={`font-display text-xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm transition-colors sm:text-2xl ${
                              hasVideo ? 'hover:text-[#60A5FA]' : ''
                            }`}
                          >
                            {service.title}
                          </h3>
                        </div>

                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                          {service.description}
                        </p>
                      </div>
                    </a>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}
        </div>
      </div>

      {/* Floating Actual-Size Video Preview Overlay (triggered only from icon/title) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {preview && (
              <>
                {/* Backdrop (click outside to close when pinned) */}
                <motion.div
                  key="service-preview-backdrop"
                  aria-hidden="true"
                  onClick={preview.pinned ? closePreview : undefined}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
                  className={`fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] ${
                    preview.pinned ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                />

                {/* Morphing Full-Ratio Video Frame */}
                <motion.div
                  key={`service-preview-${preview.service._id}-${preview.pinned ? 'p' : 'h'}`}
                  role={preview.pinned ? 'dialog' : undefined}
                  aria-modal={preview.pinned ? true : undefined}
                  aria-label={`${preview.service.title} full video preview`}
                  onMouseLeave={!preview.pinned ? closePreview : undefined}
                  initial={{
                    left: preview.origin.left,
                    top: preview.origin.top,
                    width: preview.origin.width,
                    height: preview.origin.height,
                    opacity: 0.9,
                  }}
                  animate={{
                    left: preview.target.left,
                    top: preview.target.top,
                    width: preview.target.width,
                    height: preview.target.height,
                    opacity: 1,
                  }}
                  exit={{
                    left: preview.origin.left,
                    top: preview.origin.top,
                    width: preview.origin.width,
                    height: preview.origin.height,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.32, ease: CINEMATIC_EASE }}
                  className="fixed z-50 overflow-hidden rounded-2xl border border-white/25 bg-black shadow-[0_28px_90px_rgba(0,0,0,0.9)] ring-1 ring-[#60A5FA]/45"
                >
                  <video
                    ref={floatingVideoRef}
                    src={preview.service.videoUrl}
                    autoPlay
                    muted={!preview.pinned}
                    controls={preview.pinned}
                    loop
                    playsInline
                    onLoadedMetadata={handleFloatingMetadata}
                    className="h-full w-full bg-black object-contain"
                  />

                  {/* Top-right Ratio Badge & Close / Open Controls */}
                  <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
                    {preview.ratioLabel && (
                      <span className="rounded-full border border-white/20 bg-black/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md">
                        {preview.ratioLabel}
                      </span>
                    )}
                    {preview.pinned ? (
                      <button
                        type="button"
                        onClick={closePreview}
                        aria-label="Close video preview"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-lg backdrop-blur-md transition-colors hover:border-red-400/60 hover:bg-red-500/20"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : (
                      <a
                        href={`/start-project?service=${encodeURIComponent(preview.service.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          onSelectService?.(preview.service.title);
                          closePreview();
                        }}
                        aria-label={`Start project for ${preview.service.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white shadow-lg backdrop-blur-md transition-colors hover:border-[#60A5FA]/70 hover:text-[#60A5FA]"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  {/* Minimal Bottom Bar (hidden when pinned so native controls stay unobstructed) */}
                  {!preview.pinned && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-4 pb-3.5 pt-10">
                      <div className="flex items-end justify-between gap-3">
                        <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                          {preview.service.title}
                        </p>
                        <span className="shrink-0 text-[11px] font-semibold text-[#60A5FA]">
                          Click icon to lock
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
};

export default ServicesSection;
