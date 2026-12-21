import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Star, Film, AlertCircle, RefreshCw } from 'lucide-react';
import { projectsApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { PROJECT_CATEGORIES } from '../../utils/constants';
import { getCloudinaryOptimizedThumb } from '../../utils/contact';
import { subscribeLiveSync } from '../../utils/liveSync';
import Loader from '../common/Loader';
import EmptyState from '../common/EmptyState';
import VideoModal from './VideoModal';
import { Reveal, CINEMATIC_EASE } from '../common/MotionPrimitives';

const FILTER_TABS = ['All', ...PROJECT_CATEGORIES];

const PortfolioSection = () => {
  const [projects, setProjects] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { limit: 36 };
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
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    return subscribeLiveSync('projects', () => {
      fetchProjects();
    });
  }, [fetchProjects]);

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
              Browse published edits by category. Click any thumbnail to open the video preview.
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
            <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {projects.map((project, idx) => {
                  const thumbSrc =
                    project.optimizedThumbnailUrl ||
                    getCloudinaryOptimizedThumb(project.thumbnailUrl);

                  return (
                    <motion.article
                      layout
                      key={project._id}
                      initial={{ opacity: 0, y: 20, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{
                        duration: 0.45,
                        delay: Math.min(idx * 0.05, 0.3),
                        ease: CINEMATIC_EASE,
                      }}
                      whileHover={{ y: -5 }}
                      className="card-sheen group flex flex-col overflow-hidden rounded-xl border border-[#263449] bg-[#151F30] transition-colors duration-200 hover:border-[#3B82F6]/60"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="relative aspect-video w-full overflow-hidden bg-[#080D18] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                        aria-label={`Play preview for ${project.title}`}
                      >
                        <img
                          src={thumbSrc}
                          alt={project.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-[#080D18]/35 transition-colors duration-300 group-hover:bg-[#080D18]/50">
                          <span className="flex h-13 w-13 items-center justify-center rounded-full border border-white/25 bg-[#080D18]/75 text-white transition-all duration-300 group-hover:scale-115 group-hover:border-[#3B82F6] group-hover:bg-[#3B82F6] group-hover:shadow-lg group-hover:shadow-[#3B82F6]/30">
                            <Play className="ml-0.5 h-5 w-5 fill-current" />
                          </span>
                        </div>

                        {project.featured && (
                          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md border border-[#3B82F6]/40 bg-[#080D18]/85 px-2 py-1 text-[11px] font-semibold text-[#60A5FA] backdrop-blur-sm">
                            <Star className="h-3 w-3 fill-current" />
                            Featured
                          </span>
                        )}
                      </button>

                      <div className="flex flex-1 flex-col p-5">
                        <span className="text-xs font-medium text-[#60A5FA]">
                          {project.category}
                        </span>
                        <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-[#F8FAFC]">
                          {project.title}
                        </h3>
                        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#CBD5E1]">
                          {project.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-medium text-[#F8FAFC] transition-colors hover:text-[#60A5FA]"
                        >
                          <Play className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          Watch Preview
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.div>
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
