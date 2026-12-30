import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FilePlus2,
  FolderKanban,
  FolderOpen,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BriefProject, ProjectStatus } from '../types/project';
import { SAMPLE_REQUEST_PRESETS, SamplePreset } from '../data/sampleRequests';
import { CountUp } from './CountUp';

interface ProjectDashboardProps {
  projects: BriefProject[];
  viewMode?: 'overview' | 'projects';
  onChangeViewMode?: (mode: 'overview' | 'projects') => void;
  onCreateProject: () => void;
  onCreateFromPreset: (preset: SamplePreset) => void;
  onOpenProject: (projectId: string) => void;
  onRenameProject: (projectId: string, newTitle: string) => void;
  onRequestDeleteProject: (project: BriefProject) => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
}

type DashboardFilter = 'All' | ProjectStatus | 'Completed';

const STATUS_FILTERS: Array<'All' | ProjectStatus> = [
  'All',
  'Draft',
  'Awaiting Clarification',
  'Ready',
  'Finalized',
];

function StatusIndicator({ status }: { status: ProjectStatus }) {
  if (status === 'Finalized') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        Finalized
      </span>
    );
  }
  if (status === 'Ready') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-blue-700">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" aria-hidden="true" />
        Ready
      </span>
    );
  }
  if (status === 'Awaiting Clarification') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        Awaiting Clarification
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden="true" />
      Draft
    </span>
  );
}

function getStageProgressCount(project: BriefProject): number {
  let completed = 0;
  if (project.originalRequest.trim().length >= 20) completed += 1;
  if (project.analysis) completed += 1;
  if (
    project.analysis &&
    project.questions.length > 0 &&
    project.questions.every((q) => q.isAnswered)
  ) {
    completed += 1;
  } else if (project.briefSections.length > 0) {
    completed += 1;
  }
  if (project.briefSections.length > 0) completed += 1;
  return completed;
}

export function ProjectDashboard({
  projects,
  viewMode = 'overview',
  onChangeViewMode,
  onCreateProject,
  onCreateFromPreset,
  onOpenProject,
  onRenameProject,
  onRequestDeleteProject,
  onExportWorkspace,
  onImportWorkspace,
}: ProjectDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DashboardFilter>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const counts = useMemo(() => {
    const draft = projects.filter((p) => p.status === 'Draft').length;
    const awaiting = projects.filter((p) => p.status === 'Awaiting Clarification').length;
    const readyOnly = projects.filter((p) => p.status === 'Ready').length;
    const finalizedOnly = projects.filter((p) => p.status === 'Finalized').length;
    return {
      total: projects.length,
      draft,
      awaiting,
      readyOnly,
      finalizedOnly,
      completed: readyOnly + finalizedOnly,
    };
  }, [projects]);

  const recentQuickAccess = useMemo(() => {
    return [...projects]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 3);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (statusFilter === 'Completed') {
          if (p.status !== 'Ready' && p.status !== 'Finalized') return false;
        } else if (statusFilter !== 'All' && p.status !== statusFilter) {
          return false;
        }
        if (!query) return true;
        return (
          p.title.toLowerCase().includes(query) ||
          p.originalRequest.toLowerCase().includes(query) ||
          (p.analysis?.detectedDomain ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [projects, searchQuery, statusFilter]);

  const startRename = (project: BriefProject) => {
    setEditingId(project.id);
    setEditingTitle(project.title);
  };

  const commitRename = (projectId: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameProject(projectId, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
      {/* Compact, Balanced Hero Section */}
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            {viewMode === 'projects' ? 'My Projects' : 'Welcome to BriefReady'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
            {viewMode === 'projects'
              ? 'Search, filter, and manage all saved client requests and project briefs in your workspace.'
              : 'Turn unclear client requests into structured, actionable project briefs.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Import JSON
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportWorkspace(file);
                e.target.value = '';
              }}
            />
          </label>
          {projects.length > 0 && (
            <button
              type="button"
              onClick={onExportWorkspace}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Export Backup
            </button>
          )}
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Create New Project
          </button>
        </div>
      </div>

      {/* Overview SaaS Metric Cards */}
      {viewMode === 'overview' && (
        <section
          aria-label="Project overview"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className={`reveal lift group flex flex-col justify-between rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] ${
              statusFilter === 'All' && projects.length > 0
                ? 'border-blue-300 ring-2 ring-blue-500/10'
                : 'border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Total Projects
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-950">
                <CountUp value={counts.total} />
              </p>
              <p className="mt-1 text-xs text-slate-500">All saved workspaces</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter((curr) => (curr === 'Draft' ? 'All' : 'Draft'))}
            className={`reveal lift group flex flex-col justify-between rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] ${
              statusFilter === 'Draft'
                ? 'border-violet-300 ring-2 ring-violet-500/10'
                : 'border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Draft Projects
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100">
                <Edit3 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-950">
                <CountUp value={counts.draft} />
              </p>
              <p className="mt-1 text-xs text-slate-500">Request capture stage</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((curr) =>
                curr === 'Awaiting Clarification' ? 'All' : 'Awaiting Clarification'
              )
            }
            className={`reveal lift group flex flex-col justify-between rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] ${
              statusFilter === 'Awaiting Clarification'
                ? 'border-amber-300 ring-2 ring-amber-500/15'
                : 'border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Awaiting Clarification
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-950">
                <CountUp value={counts.awaiting} />
              </p>
              <p className="mt-1 text-xs text-slate-500">Open client questions</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((curr) => (curr === 'Completed' ? 'All' : 'Completed'))
            }
            className={`reveal lift group flex flex-col justify-between rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] ${
              statusFilter === 'Completed'
                ? 'border-emerald-300 ring-2 ring-emerald-500/15'
                : 'border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Completed Projects
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-slate-950">
                <CountUp value={counts.completed} />
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {counts.completed > 0
                  ? `${counts.finalizedOnly} finalized · ${counts.readyOnly} brief ready`
                  : 'Ready or finalized briefs'}
              </p>
            </div>
          </button>
        </section>
      )}

      {/* First-Time Empty State vs Quick Access + Recent Projects */}
      {projects.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <FolderOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-950">
              Your workspace is ready
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Start a new project to analyze a raw client request, or choose one of the sample discovery presets below to test the end-to-end BriefReady pipeline.
            </p>
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={onCreateProject}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Create New Project
              </button>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-200/80 pt-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick-Start Client Request Presets
            </p>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              {SAMPLE_REQUEST_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onCreateFromPreset(preset)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/60 p-5 text-left transition-all hover:border-blue-300 hover:bg-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                      {preset.domain}
                    </span>
                    <h3 className="mt-1.5 font-display text-sm font-bold text-slate-950 group-hover:text-blue-700">
                      {preset.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {preset.summary}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Load Preset
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Quick Access + Studio Presets Bento Row (Overview Mode) */}
          {viewMode === 'overview' && (
            <section
              aria-label="Quick access and sample templates"
              className="mt-6 grid gap-5 xl:grid-cols-[1fr_310px]"
            >
              {/* Quick Access Cards */}
              <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-950">
                      Quick Access
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Resume your most recently updated project workspaces
                    </p>
                  </div>
                  {onChangeViewMode && (
                    <button
                      type="button"
                      onClick={() => onChangeViewMode('projects')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700"
                    >
                      View all
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="mt-4 grid flex-1 gap-3.5 md:grid-cols-3">
                  {recentQuickAccess.map((project) => {
                    const stageCount = getStageProgressCount(project);
                    return (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 text-left transition-all hover:border-blue-300 hover:bg-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-blue-600"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                              {project.analysis?.detectedDomain || 'General Scope'}
                            </span>
                            <StatusIndicator status={project.status} />
                          </div>

                          <h3 className="mt-2 truncate font-display text-sm font-bold text-slate-950 group-hover:text-blue-600">
                            {project.title}
                          </h3>

                          <div className="mt-3">
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span>Workflow progress</span>
                              <span className="font-mono tabular-nums text-slate-700">
                                {stageCount}/4
                              </span>
                            </div>
                            <div className="mt-1.5 grid grid-cols-4 gap-1">
                              {[1, 2, 3, 4].map((stepIdx) => (
                                <span
                                  key={stepIdx}
                                  className={`h-1.5 rounded-full ${
                                    stepIdx <= stageCount
                                      ? project.status === 'Finalized'
                                        ? 'bg-emerald-500'
                                        : 'bg-blue-600'
                                      : 'bg-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                          <span className="font-mono text-[11px] tabular-nums text-slate-500">
                            {new Date(project.updatedAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                            Open
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Accent Card: Sample Client Templates */}
              <aside className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 p-5 text-white shadow-sm sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-200">
                      Sample Presets
                    </span>
                    <Sparkles className="h-4 w-4 text-violet-300" aria-hidden="true" />
                  </div>
                  <h2 className="mt-1.5 font-display text-base font-bold text-white">
                    Test with sample requests
                  </h2>
                  <div className="mt-4 divide-y divide-white/10">
                    {SAMPLE_REQUEST_PRESETS.map((preset, idx) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onCreateFromPreset(preset)}
                        className="group flex w-full items-start justify-between gap-3 py-3 text-left transition-colors first:pt-1 last:pb-1 hover:text-blue-200"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] font-semibold text-violet-300">
                            0{idx + 1} · {preset.domain}
                          </div>
                          <div className="mt-0.5 truncate text-xs font-semibold text-white group-hover:text-blue-200">
                            {preset.label}
                          </div>
                        </div>
                        <ArrowRight
                          className="mt-1 h-3.5 w-3.5 shrink-0 text-white/50 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onCreateProject}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/20"
                >
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Start blank request
                </button>
              </aside>
            </section>
          )}

          {/* Recent Projects Table / Structured Repository */}
          <section
            aria-label="Recent projects"
            className="mt-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            {/* Card Header + Search & Status Filter Toolbar */}
            <div className="border-b border-slate-200/80 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-950 sm:text-lg">
                    {viewMode === 'projects' ? 'All Saved Projects' : 'Recent Projects'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Showing {filteredProjects.length} of {projects.length} project
                    {projects.length === 1 ? '' : 's'}
                    {statusFilter === 'Completed' && (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => setStatusFilter('All')}
                          className="font-semibold text-blue-600 hover:underline"
                        >
                          Completed filter active (reset)
                        </button>
                      </>
                    )}
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search projects, domains, requests..."
                    aria-label="Search projects"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div
                className="mt-4 flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 w-fit max-w-full"
                role="group"
                aria-label="Filter projects by status"
              >
                {STATUS_FILTERS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      statusFilter === status
                        ? 'bg-white font-semibold text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No projects match your current search or filter.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing your search terms or switching back to All statuses.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('All');
                  }}
                  className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Structured Cards */}
                <div className="divide-y divide-slate-200/80 md:hidden">
                  {filteredProjects.map((project) => {
                    const confirmed =
                      project.analysis?.requirements.filter(
                        (r) => r.category === 'confirmed'
                      ).length ?? 0;
                    const unclear =
                      project.analysis?.requirements.filter(
                        (r) => r.category === 'unclear'
                      ).length ?? 0;
                    const missing =
                      project.analysis?.requirements.filter(
                        (r) => r.category === 'missing'
                      ).length ?? 0;
                    const isEditing = editingId === project.id;

                    return (
                      <div key={project.id} className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                            {project.analysis?.detectedDomain || 'General Scope'}
                          </span>
                          <StatusIndicator status={project.status} />
                        </div>

                        {isEditing ? (
                          <div className="mt-2.5 flex items-center gap-2">
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(project.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="min-w-0 flex-1 rounded-lg border border-blue-500 px-2.5 py-1.5 text-sm text-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(project.id)}
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                              aria-label="Save project name"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                              aria-label="Cancel rename"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              className="text-left font-display text-sm font-bold text-slate-950 hover:text-blue-600"
                            >
                              {project.title}
                            </button>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                              <span className="font-mono tabular-nums">
                                {new Date(project.updatedAt).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {project.briefSections.length > 0
                                  ? `${project.briefSections.length} brief sections`
                                  : 'No brief yet'}
                              </span>
                            </div>
                            {project.analysis && (
                              <div className="mt-1.5 font-mono text-xs tabular-nums text-slate-600">
                                {confirmed} confirmed · {unclear} unclear · {missing} missing
                              </div>
                            )}
                          </div>
                        )}

                        {!isEditing && (
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                            >
                              Open Workspace
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startRename(project)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                aria-label={`Rename ${project.title}`}
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestDeleteProject(project)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                aria-label={`Delete ${project.title}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Structured SaaS Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-3.5">Project</th>
                        <th className="px-4 py-3.5">Category</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Requirements</th>
                        <th className="px-4 py-3.5">Last Updated</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 text-sm">
                      {filteredProjects.map((project) => {
                        const confirmed =
                          project.analysis?.requirements.filter(
                            (r) => r.category === 'confirmed'
                          ).length ?? 0;
                        const unclear =
                          project.analysis?.requirements.filter(
                            (r) => r.category === 'unclear'
                          ).length ?? 0;
                        const missing =
                          project.analysis?.requirements.filter(
                            (r) => r.category === 'missing'
                          ).length ?? 0;
                        const isEditing = editingId === project.id;

                        return (
                          <tr
                            key={project.id}
                            className="group transition-colors hover:bg-slate-50/80"
                          >
                            <td className="px-6 py-4">
                              {isEditing ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={editingTitle}
                                    onChange={(e) => setEditingTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') commitRename(project.id);
                                      if (e.key === 'Escape') setEditingId(null);
                                    }}
                                    autoFocus
                                    className="w-full max-w-xs rounded-lg border border-blue-500 px-2.5 py-1 text-sm text-slate-900 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => commitRename(project.id)}
                                    className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-50"
                                    aria-label="Save project name"
                                  >
                                    <Check className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingId(null)}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                                    aria-label="Cancel rename"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProject(project.id)}
                                    className="text-left font-display text-sm font-bold text-slate-950 transition-colors hover:text-blue-600"
                                  >
                                    {project.title}
                                  </button>
                                  <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                                    {project.briefSections.length > 0
                                      ? `${project.briefSections.length} brief sections`
                                      : 'No brief generated yet'}
                                  </div>
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <span className="text-xs font-medium text-slate-700">
                                {project.analysis?.detectedDomain || 'Unanalyzed'}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <StatusIndicator status={project.status} />
                            </td>

                            <td className="px-4 py-4">
                              {project.analysis ? (
                                <span className="font-mono text-xs tabular-nums text-slate-600">
                                  {confirmed} confirmed · {unclear} unclear · {missing} missing
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Pending analysis
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-4 font-mono text-xs tabular-nums text-slate-500">
                              {new Date(project.updatedAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </td>

                            <td className="px-6 py-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenProject(project.id)}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:text-blue-700"
                                >
                                  Open
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startRename(project)}
                                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                  aria-label={`Rename ${project.title}`}
                                  title="Rename project"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRequestDeleteProject(project)}
                                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                  aria-label={`Delete ${project.title}`}
                                  title="Delete project"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
