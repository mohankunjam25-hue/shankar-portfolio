import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  Eye,
  EyeOff,
  Film,
  Search,
  LayoutGrid,
  List,
} from 'lucide-react';
import { projectsApi } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/apiClient';
import { useAdminData } from '../../context/AdminDataContext';
import { emitLiveSync } from '../../utils/liveSync';
import { PROJECT_CATEGORIES } from '../../utils/constants';
import { formatDate, getCloudinaryOptimizedThumb } from '../../utils/contact';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import Toast from '../../components/common/Toast';
import ProjectFormModal from '../../components/admin/ProjectFormModal';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'featured', label: 'Featured' },
];

const AdminProjects = () => {
  const {
    projects: cachedProjects,
    setProjects: setCachedProjects,
    loadProjects: fetchProjects,
  } = useAdminData();
  const projects = useMemo(() => cachedProjects || [], [cachedProjects]);
  const setProjects = useCallback(
    (updater) => setCachedProjects((prev) => (typeof updater === 'function' ? updater(prev || []) : updater)),
    [setCachedProjects]
  );
  const [loading, setLoading] = useState(cachedProjects === null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const loadProjects = useCallback(
    async ({ force = false } = {}) => {
      if (cachedProjects === null) setLoading(true);
      try {
        await fetchProjects({ force });
      } catch (err) {
        setToast({ type: 'error', message: getErrorMessage(err, 'Failed to load projects.') });
      } finally {
        setLoading(false);
      }
    },
    [cachedProjects, fetchProjects]
  );

  useEffect(() => {
    document.title = 'Projects Library — Shankar Studio CMS';
    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (statusFilter === 'published' && !p.published) return false;
      if (statusFilter === 'draft' && p.published) return false;
      if (statusFilter === 'featured' && !p.featured) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, search, categoryFilter, statusFilter]);

  const handleOpenCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (project) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      if (editingProject?._id) {
        await projectsApi.update(editingProject._id, values);
        setToast({ type: 'success', message: 'Project updated successfully.' });
      } else {
        await projectsApi.create(values);
        setToast({ type: 'success', message: 'Project created successfully.' });
      }
      setModalOpen(false);
      await loadProjects({ force: true });
      emitLiveSync('projects');
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to save project.') });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (project, field) => {
    try {
      await projectsApi.update(project._id, { [field]: !project[field] });
      setProjects((prev) =>
        prev.map((p) => (p._id === project._id ? { ...p, [field]: !project[field] } : p))
      );
      emitLiveSync('projects');
      setToast({
        type: 'success',
        message:
          field === 'published'
            ? !project.published
              ? 'Project published.'
              : 'Project moved to drafts.'
            : !project.featured
            ? 'Project marked as featured.'
            : 'Removed from featured.',
      });
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Could not update project.') });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectsApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      setToast({ type: 'success', message: 'Project and linked media deleted.' });
      await loadProjects({ force: true });
      emitLiveSync('projects');
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to delete project.') });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Projects Library
          </h1>
          <p className="mt-1 text-sm text-[#CBD5E1]">
            Showing {filteredProjects.length} of {projects.length} project
            {projects.length === 1 ? '' : 's'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
        >
          <Plus className="h-4 w-4" />
          Add Project
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#263449] bg-[#101827] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CBD5E1]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-xl border border-[#263449] bg-[#080D18] py-2 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-[#263449] bg-[#080D18] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {PROJECT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === f.value
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#60A5FA]'
                    : 'border-[#263449] bg-[#080D18] text-[#CBD5E1] hover:text-[#F8FAFC]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-[#263449] bg-[#080D18] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#151F30] text-[#60A5FA]'
                  : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#151F30] text-[#60A5FA]'
                  : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <Loader label="Loading projects..." />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={Film}
          title={projects.length === 0 ? 'No projects uploaded yet' : 'No matching projects'}
          description={
            projects.length === 0
              ? 'Add your first video editing project with a thumbnail and Cloudinary upload.'
              : 'Try clearing your search or switching category/status filters.'
          }
          action={
            projects.length === 0 ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
              >
                <Plus className="h-4 w-4" />
                Add First Project
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('All');
                  setStatusFilter('all');
                }}
                className="rounded-xl border border-[#263449] bg-[#151F30] px-4 py-2 text-sm font-medium text-[#F8FAFC]"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <article
              key={project._id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#263449] bg-[#101827] transition-colors hover:border-[#3B82F6]/50"
            >
              <div className="relative aspect-video overflow-hidden bg-[#080D18]">
                <img
                  src={
                    project.optimizedThumbnailUrl ||
                    getCloudinaryOptimizedThumb(project.thumbnailUrl)
                  }
                  alt={project.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
                      project.published
                        ? 'bg-emerald-500/90 text-white'
                        : 'border border-[#263449] bg-[#080D18]/85 text-[#CBD5E1]'
                    }`}
                  >
                    {project.published ? 'Published' : 'Draft'}
                  </span>
                  {project.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Star className="h-3 w-3 fill-current" />
                      Featured
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-medium text-[#60A5FA]">{project.category}</span>
                <h3 className="mt-1 line-clamp-1 font-semibold text-[#F8FAFC]">
                  {project.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-[#CBD5E1]">
                  {project.description}
                </p>
                <p className="mt-3 text-[11px] text-[#CBD5E1]">
                  Added {formatDate(project.createdAt)}
                </p>

                <div className="mt-4 flex items-center gap-1.5 border-t border-[#263449] pt-3">
                  <button
                    type="button"
                    onClick={() => handleToggleFlag(project, 'published')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#263449] bg-[#151F30] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#F8FAFC]"
                  >
                    {project.published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Publish
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleFlag(project, 'featured')}
                    className={`rounded-lg border p-1.5 transition-colors ${
                      project.featured
                        ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]'
                        : 'border-[#263449] bg-[#151F30] text-[#CBD5E1] hover:text-[#F8FAFC]'
                    }`}
                    aria-label="Toggle featured"
                  >
                    <Star className={`h-3.5 w-3.5 ${project.featured ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(project)}
                    className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
                    aria-label="Edit project"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(project)}
                    className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] transition-colors hover:border-red-500/50 hover:text-red-400"
                    aria-label="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#263449] bg-[#101827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#263449] bg-[#151F30]/50 text-[11px] uppercase tracking-wider text-[#CBD5E1]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Project</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Added</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263449]">
                {filteredProjects.map((project) => (
                  <tr key={project._id} className="hover:bg-[#151F30]/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            project.optimizedThumbnailUrl ||
                            getCloudinaryOptimizedThumb(project.thumbnailUrl)
                          }
                          alt={project.title}
                          className="h-11 w-20 shrink-0 rounded-lg border border-[#263449] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#F8FAFC]">{project.title}</p>
                          <p className="line-clamp-1 max-w-xs text-xs text-[#CBD5E1]">
                            {project.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#60A5FA]">{project.category}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            project.published
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-[#151F30] text-[#CBD5E1] border border-[#263449]'
                          }`}
                        >
                          {project.published ? 'Published' : 'Draft'}
                        </span>
                        {project.featured && (
                          <Star className="h-3.5 w-3.5 fill-current text-[#60A5FA]" />
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#CBD5E1]">
                      {formatDate(project.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleFlag(project, 'published')}
                          className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:text-[#F8FAFC]"
                          title={project.published ? 'Unpublish' : 'Publish'}
                        >
                          {project.published ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFlag(project, 'featured')}
                          className={`rounded-lg border p-1.5 ${
                            project.featured
                              ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]'
                              : 'border-[#263449] bg-[#151F30] text-[#CBD5E1]'
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${project.featured ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(project)}
                          className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:text-[#F8FAFC]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(project)}
                          className="rounded-lg border border-[#263449] bg-[#151F30] p-1.5 text-[#CBD5E1] hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        project={editingProject}
        saving={saving}
        onSubmit={handleSave}
        onClose={() => !saving && setModalOpen(false)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`"${deleteTarget?.title || ''}" will be permanently removed from your portfolio and any linked Cloudinary media will be deleted.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminProjects;
