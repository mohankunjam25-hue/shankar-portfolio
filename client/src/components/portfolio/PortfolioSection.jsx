import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Star,
  Film,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { projectsApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { PROJECT_CATEGORIES } from '../../utils/constants';
import { getCloudinaryOptimizedThumb } from '../../utils/contact';
import { getIconComponent } from '../../utils/iconMap';
import { subscribeLiveSync } from '../../utils/liveSync';
import Loader from '../common/Loader';
import EmptyState from '../common/EmptyState';
import VideoModal from './VideoModal';
import { Reveal, CINEMATIC_EASE } from '../common/MotionPrimitives';

const FILTER_TABS = ['All', ...PROJECT_CATEGORIES];
const INITIAL_VISIBLE = 8; // 2 rows × 4 compact cards on desktop
const LOAD_MORE_STEP = 8;

const CATEGORY_ICON_KEYS = {
  'Instagram Reels': 'Smartphone',
  'YouTube Shorts': 'Zap',
  'YouTube Videos': 'Youtube',
  'Promotional Videos': 'Megaphone',
  'Business Videos': 'Briefcase',
  'Cinematic Videos': 'Film',
};

const PortfolioSection = () => {
  const [projects, setProjects] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { limit: 48 };
      if (activeCategory !== 'All') {
        params.category = activeCategory;
      }
      if (showFeaturedOnly) {
        params.featured = 'true';
      }
      const res = await projectsApi.list(params);
      setProjects(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load portfolio projects right now.'));
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, showFeaturedOnly]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    return subscribeLiveSync('projects', () => {
      fetchProjects();
    });
  }, [fetchProjects]);

  const visibleProjects = projects.slice(0, visibleCount);
  const remainingCount = Math.max(0, projects.length - visibleProjects.length);
  const hasMore = remainingCount > 0;
  const canCollapse = projects.length > INITIAL_VISIBLE && !hasMore;

  return (
    <section
      id="portfolio"
      className="relative overflow-hidden border-b border-[#263449]/70 bg-[#101827] py-20 sm:py-24"
    >
      <div className="mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        {/* Heading */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
              Portfolio
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
              Selected Video Work
            </h2>
            <p className="mt-3 text-base text-[#CBD5E1]">
              Hover any card to reveal full color. Click to watch the complete video preview.
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowFeaturedOnly((prev) => !prev)}
              className={`inline-flex shrink-0 items-center gap-2 self-start rounded-lg border px-4 py-2 text-sm font-medium transition-colors md:self-auto ${
                showFeaturedOnly
                  ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#60A5FA]'
                  : 'border-[#263449] bg-[#151F30] text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              <Star className={`h-4 w-4 ${showFeaturedOnly ? 'fill-current' : ''}`} />
              Featured Only
            </motion.button>
          </Reveal>
        </div>

        {/* Animated Sliding Category Filter Tabs */}
        <Reveal delay={0.14}>
          <div
            className="mt-8 flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter projects by category"
          >
            {FILTER_TABS.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`relative rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    isActive
                      ? 'border-[#3B82F6] text-white'
                      : 'border-[#263449] bg-[#151F30] text-[#CBD5E1] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activePortfolioTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[#3B82F6]"
                    />
                  )}
                  <span className="relative z-10">{category}</span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Content */}
        <div className="mt-10">
          {loading ? (
            <Loader label="Loading video projects..." />
          ) : error ? (
            <EmptyState
              icon={AlertCircle}
              title="Could not load projects"
              description={error}
              action={
                <button
                  type="button"
                  onClick={fetchProjects}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#263449] bg-[#151F30] px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:border-[#3B82F6]"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try again
                </button>
              }
            />
          ) : projects.length === 0 ? (
            <motion.div
              key={`empty-${activeCategory}-${showFeaturedOnly}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: CINEMATIC_EASE }}
            >
              <EmptyState
                icon={Film}
                title={
                  activeCategory !== 'All' || showFeaturedOnly
                    ? 'No published projects match this filter'
                    : 'Portfolio showcase is being updated'
                }
                description={
                  activeCategory !== 'All' || showFeaturedOnly
                    ? 'Try switching to another category or clearing the featured filter to browse available edits.'
                    : 'New edited projects will appear here as soon as they are uploaded and published through the admin dashboard.'
                }
                action={
                  activeCategory !== 'All' || showFeaturedOnly ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setActiveCategory('All');
                        setShowFeaturedOnly(false);
                      }}
                      className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563EB]"
                    >
                      Show all projects
                    </motion.button>
                  ) : (
                    <motion.a
                      href="#contact"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      className="rounded-lg border border-[#263449] bg-[#151F30] px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:border-[#3B82F6]"
                    >
                      Request sample edits
                    </motion.a>
                  )
                }
              />
            </motion.div>
          ) : (
            <>
              {/* Compact 4-Column Full-Bleed Shadow Card Grid (2 rows = 8 videos by default) */}
              <motion.div
                layout
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <AnimatePresence mode="popLayout">
                  {visibleProjects.map((project, idx) => {
                    const thumbSrc =
                      project.optimizedThumbnailUrl ||
                      getCloudinaryOptimizedThumb(project.thumbnailUrl);
                    const CatIcon = getIconComponent(CATEGORY_ICON_KEYS[project.category] || 'Film');

                    return (
                      <motion.button
                        layout
                        key={project._id}
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        aria-label={`Play preview for ${project.title}`}
                        initial={{ opacity: 0, y: 16, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{
                          duration: 0.35,
                          delay: Math.min((idx % LOAD_MORE_STEP) * 0.04, 0.24),
                          ease: CINEMATIC_EASE,
                        }}
                        whileHover={{ y: -3 }}
                        className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#263449] bg-[#080D18] text-left shadow-xl shadow-black/40 transition-all duration-300 hover:border-[#3B82F6]/60 hover:shadow-2xl hover:shadow-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                      >
                        {/* Full-Bleed Thumbnail: Subtle B&W at rest -> Full Color on hover */}
                        <img
                          src={thumbSrc}
                          alt={project.title}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full scale-100 object-cover grayscale brightness-90 contrast-105 transition-all duration-500 ease-out group-hover:scale-105 group-hover:grayscale-0 group-hover:brightness-100"
                        />

                        {/* Deep Black Shadow Overlay (exact Services card treatment) */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15 opacity-95 transition-opacity duration-500 group-hover:opacity-65"
                        />

                        {/* Top-Left Subtle Featured Star Badge */}
                        {project.featured && (
                          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-sm">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Featured
                          </span>
                        )}

                        {/* Top-Right Compact Circular Black Play Button */}
                        <span
                          aria-hidden="true"
                          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black text-white shadow-lg shadow-black/60 ring-1 ring-white/15 transition-all duration-300 group-hover:scale-110 group-hover:bg-black/95 group-hover:ring-[#60A5FA]/70"
                        >
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current transition-colors group-hover:text-[#60A5FA]" />
                        </span>

                        {/* Bottom Content Inside Black Shadow */}
                        <div className="absolute inset-x-0 bottom-0 z-10 p-4">
                          <div className="mb-1.5 inline-flex items-center gap-1.5">
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-black/60 text-[#60A5FA] backdrop-blur-sm">
                              <CatIcon className="h-3 w-3" />
                            </span>
                            <span className="text-[11px] font-medium text-slate-200/90">
                              {project.category}
                            </span>
                          </div>

                          <h3 className="line-clamp-1 font-display text-base font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
                            {project.title}
                          </h3>

                          {project.description && (
                            <p className="mt-1 line-clamp-1 text-[11px] leading-relaxed text-slate-200/85">
                              {project.description}
                            </p>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {/* View More / Show Less Control */}
              {(hasMore || canCollapse) && (
                <div className="mt-8 flex justify-center">
                  {hasMore ? (
                    <motion.button
                      type="button"
                      whileHover={{ y: -1, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-6 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#3B82F6]/15 hover:text-[#60A5FA]"
                    >
                      View More Videos
                      <span className="rounded-full bg-[#080D18] px-2 py-0.5 font-mono text-[11px] text-[#60A5FA]">
                        +{remainingCount}
                      </span>
                      <ChevronDown className="h-4 w-4" />
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileHover={{ y: -1, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setVisibleCount(INITIAL_VISIBLE)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-6 py-2.5 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:text-[#F8FAFC]"
                    >
                      Show Less
                      <ChevronUp className="h-4 w-4" />
                    </motion.button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <VideoModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
};

export default PortfolioSection;
