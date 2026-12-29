import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FilePlus2,
  FileText,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import {
  BriefProject,
  BriefSection,
  ClarificationQuestion,
  WorkflowStage,
} from './types/project';
import { SamplePreset } from './data/sampleRequests';
import {
  computeProjectStatus,
  createEmptyProject,
  createId,
  loadProjectsFromStorage,
  normalizeBriefSections,
  parseImportedProjectsJson,
  saveActiveProjectId,
  saveProjectsToStorage,
} from './utils/storage';
import {
  analyzeRequestApi,
  ApiClientError,
  generateBriefApi,
  reanalyzeRequestApi,
  regenerateQuestionsApi,
} from './services/api';
import { downloadProjectAsJson } from './utils/exportBrief';
import { ProjectDashboard } from './components/ProjectDashboard';
import { WorkflowStepper } from './components/WorkflowStepper';
import { RequestEditorStage } from './components/RequestEditorStage';
import { AnalysisFindingsStage } from './components/AnalysisFindingsStage';
import { ClarificationStage } from './components/ClarificationStage';
import { BriefBuilderStage } from './components/BriefBuilderStage';
import { ConfirmDialog } from './components/ConfirmDialog';
import { HelpModal, SettingsModal } from './components/WorkspaceModals';

export default function App() {
  const [projects, setProjects] = useState<BriefProject[]>(() =>
    loadProjectsFromStorage()
  );
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [dashboardSection, setDashboardSection] = useState<'overview' | 'projects'>('overview');
  const [activeStage, setActiveStage] = useState<WorkflowStage>('request');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRegeneratingQuestions, setIsRegeneratingQuestions] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<BriefProject | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);

  useEffect(() => {
    saveProjectsToStorage(projects);
  }, [projects]);

  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const sidebarProjects = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return [...projects]
      .filter((p) => !q || p.title.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [projects, sidebarSearch]);

  const mutateProject = (
    projectId: string,
    updater: (prev: BriefProject) => BriefProject
  ) => {
    setProjects((prevList) =>
      prevList.map((proj) => {
        if (proj.id !== projectId) return proj;
        const next = updater(proj);
        const updated: BriefProject = {
          ...next,
          updatedAt: new Date().toISOString(),
        };
        updated.status = computeProjectStatus(updated);
        return updated;
      })
    );
  };

  const handleCreateProject = () => {
    const fresh = createEmptyProject(`Untitled Project ${projects.length + 1}`);
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    setActiveStage('request');
    setApiError(null);
    setMobileMenuOpen(false);
  };

  const handleCreateFromPreset = (preset: SamplePreset) => {
    const fresh = createEmptyProject(preset.label);
    fresh.originalRequest = preset.requestText;
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    setActiveStage('request');
    setApiError(null);
    setMobileMenuOpen(false);
    showToast(`Loaded "${preset.label}" preset`);
  };

  const handleOpenProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) return;
    setActiveProjectId(projectId);
    setApiError(null);
    setMobileMenuOpen(false);
    if (found.briefSections.length > 0) {
      setActiveStage('brief');
    } else if (found.analysis) {
      setActiveStage('analysis');
    } else {
      setActiveStage('request');
    }
  };

  const handleRenameProject = (projectId: string, newTitle: string) => {
    mutateProject(projectId, (proj) => ({ ...proj, title: newTitle }));
    showToast('Project renamed');
  };

  const handleConfirmDeleteProject = () => {
    if (!projectToDelete) return;
    const targetId = projectToDelete.id;
    setProjects((prev) => prev.filter((p) => p.id !== targetId));
    if (activeProjectId === targetId) {
      setActiveProjectId(null);
    }
    setProjectToDelete(null);
    showToast('Project deleted');
  };

  const handleExportWorkspace = () => {
    if (projects.length === 0) return;
    downloadProjectAsJson(projects);
    showToast('Workspace backup downloaded');
  };

  const handleImportWorkspace = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedProjectsJson(text);
      setProjects((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const normalized = imported.map((proj) =>
          existingIds.has(proj.id) ? { ...proj, id: createId('proj') } : proj
        );
        return [...normalized, ...prev];
      });
      showToast(`Imported ${imported.length} project${imported.length > 1 ? 's' : ''}`);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to parse imported JSON file.'
      );
    }
  };

  const handleAnalyzeRequest = async () => {
    if (!activeProject || isAnalyzing) return;
    setIsAnalyzing(true);
    setApiError(null);

    try {
      const result = await analyzeRequestApi(activeProject.originalRequest);
      const now = new Date().toISOString();

      const safeRequirements = Array.isArray(result.requirements) ? result.requirements : [];
      const safeQuestions = Array.isArray(result.questions) ? result.questions : [];

      mutateProject(activeProject.id, (proj) => {
        const isGenericTitle =
          !proj.title.trim() || proj.title.startsWith('Untitled Project');
        return {
          ...proj,
          title: isGenericTitle ? result.suggestedTitle || proj.title : proj.title,
          finalizedAt: null,
          analysis: {
            suggestedTitle: result.suggestedTitle || proj.title,
            executiveSummary: result.executiveSummary || '',
            detectedDomain: result.detectedDomain || 'General Software',
            requirements: safeRequirements,
            analyzedAt: now,
            lastReanalyzedAt: null,
          },
          questions: safeQuestions.map((q) => ({
            ...q,
            clientAnswer: '',
            isAnswered: false,
            isCustom: false,
          })),
        };
      });
      setActiveStage('analysis');
      showToast('Requirements analyzed');
    } catch (err) {
      setApiError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Failed to analyze request.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRegenerateQuestions = async () => {
    if (!activeProject || !activeProject.analysis || isRegeneratingQuestions) return;
    setIsRegeneratingQuestions(true);
    setApiError(null);

    try {
      const result = await regenerateQuestionsApi({
        originalRequest: activeProject.originalRequest,
        requirements: activeProject.analysis.requirements,
        existingQuestions: activeProject.questions,
      });

      const safeQuestions = Array.isArray(result.questions) ? result.questions : [];
      mutateProject(activeProject.id, (proj) => {
        const currentQuestions = Array.isArray(proj.questions) ? proj.questions : [];
        const preserved = currentQuestions.filter((q) => q.isAnswered || q.isCustom);
        const preservedTexts = new Set(
          preserved.map((q) => q.question.trim().toLowerCase())
        );
        const fresh: ClarificationQuestion[] = safeQuestions
          .filter((q) => !preservedTexts.has(q.question.trim().toLowerCase()))
          .map((q) => ({
            ...q,
            id: createId('q'),
            clientAnswer: '',
            isAnswered: false,
            isCustom: false,
          }));
        return {
          ...proj,
          questions: [...preserved, ...fresh],
        };
      });
      showToast('Clarification questions refreshed');
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to regenerate questions.'
      );
    } finally {
      setIsRegeneratingQuestions(false);
    }
  };

  const handleReanalyzeWithAnswers = async () => {
    if (!activeProject || !activeProject.analysis || isReanalyzing) return;
    const answered = activeProject.questions.filter(
      (q) => q.isAnswered && q.clientAnswer.trim().length > 0
    );
    if (answered.length === 0) return;

    setIsReanalyzing(true);
    setApiError(null);

    try {
      const result = await reanalyzeRequestApi({
        originalRequest: activeProject.originalRequest,
        answeredQuestions: answered,
        unansweredQuestions: activeProject.questions
          .filter((q) => !q.isAnswered)
          .map((q) => q.question),
      });

      const now = new Date().toISOString();
      const safeRequirements = Array.isArray(result.requirements) ? result.requirements : [];
      const safeNewQuestions = Array.isArray(result.newQuestions) ? result.newQuestions : [];

      mutateProject(activeProject.id, (proj) => {
        const currentQuestions = Array.isArray(proj.questions) ? proj.questions : [];
        const existingTexts = new Set(
          currentQuestions.map((q) => q.question.trim().toLowerCase())
        );
        const followUps: ClarificationQuestion[] = safeNewQuestions
          .filter((q) => !existingTexts.has(q.question.trim().toLowerCase()))
          .map((q) => ({
            ...q,
            id: createId('q'),
            clientAnswer: '',
            isAnswered: false,
            isCustom: false,
          }));

        return {
          ...proj,
          finalizedAt: null,
          analysis: proj.analysis
            ? {
                ...proj.analysis,
                executiveSummary: result.executiveSummary || proj.analysis.executiveSummary,
                requirements: safeRequirements,
                lastReanalyzedAt: now,
              }
            : null,
          questions: [...currentQuestions, ...followUps],
        };
      });
      showToast('Requirements updated with client answers');
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to re-analyze with answers.'
      );
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleGenerateBrief = async () => {
    if (!activeProject || !activeProject.analysis || isGeneratingBrief) return;
    setIsGeneratingBrief(true);
    setApiError(null);

    try {
      const result = await generateBriefApi({
        projectTitle: activeProject.title,
        originalRequest: activeProject.originalRequest,
        requirements: activeProject.analysis.requirements,
        answeredQuestions: activeProject.questions,
      });

      const safeSections = Array.isArray(result.sections) ? result.sections : [];
      const normalized = normalizeBriefSections(safeSections);
      const baselineCopy = normalized.map((s) => ({ ...s }));

      mutateProject(activeProject.id, (proj) => ({
        ...proj,
        finalizedAt: null,
        briefSections: normalized,
        aiBaselineSections: baselineCopy,
      }));
      setActiveStage('brief');
      showToast('14-section project brief generated');
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to generate project brief.'
      );
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  return (
    <div className="flex min-h-screen overflow-x-clip bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] shrink-0 flex-col border-r border-slate-200/90 bg-white transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-15 items-center justify-between px-5">
          <button
            type="button"
            onClick={() => {
              setActiveProjectId(null);
              setDashboardSection('overview');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xs">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-slate-950">
              BriefReady
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="px-3 pt-2 pb-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              setActiveProjectId(null);
              setDashboardSection('overview');
              setMobileMenuOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              activeProject === null && dashboardSection === 'overview'
                ? 'bg-blue-50 font-semibold text-blue-700 ring-1 ring-inset ring-blue-100'
                : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-950'
            }`}
          >
            <LayoutDashboard
              className={`h-4 w-4 shrink-0 ${
                activeProject === null && dashboardSection === 'overview'
                  ? 'text-blue-600'
                  : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveProjectId(null);
              setDashboardSection('projects');
              setMobileMenuOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              activeProject === null && dashboardSection === 'projects'
                ? 'bg-blue-50 font-semibold text-blue-700 ring-1 ring-inset ring-blue-100'
                : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-950'
            }`}
          >
            <FolderKanban
              className={`h-4 w-4 shrink-0 ${
                activeProject === null && dashboardSection === 'projects'
                  ? 'text-blue-600'
                  : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            My Projects
            <span
              className={`ml-auto font-mono text-xs tabular-nums ${
                activeProject === null && dashboardSection === 'projects'
                  ? 'text-blue-600'
                  : 'text-slate-400'
              }`}
            >
              {projects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCreateProject}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50/70 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <FilePlus2 className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            Create New Project
          </button>
        </nav>

        {/* Saved Workspaces Quick Access */}
        <div className="flex-1 overflow-y-auto border-t border-slate-100 px-3 py-3.5">
          <div className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Saved Workspaces
          </div>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Filter projects..."
              aria-label="Filter saved projects"
              className="w-full rounded-lg border border-slate-200/90 bg-slate-50/80 py-1.5 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-2.5 space-y-1">
            {sidebarProjects.length === 0 ? (
              <p className="px-2 py-5 text-center text-xs text-slate-400">
                No projects saved yet
              </p>
            ) : (
              sidebarProjects.map((proj) => {
                const isSelected = proj.id === activeProjectId;
                return (
                  <div
                    key={proj.id}
                    className={`group flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-50/90 text-blue-950 ring-1 ring-inset ring-blue-200/80'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenProject(proj.id)}
                      className="min-w-0 flex-1 rounded text-left focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                      <div className="truncate text-xs font-semibold">
                        {proj.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="truncate">{proj.status}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0 font-mono tabular-nums">
                          {new Date(proj.updatedAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProjectToDelete(proj)}
                      className="shrink-0 rounded-md p-1.5 text-slate-400 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus:opacity-100"
                      aria-label={`Delete ${proj.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Settings & Help Navigation */}
        <div className="border-t border-slate-200/80 p-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(true);
              setMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
          >
            <Settings className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Settings
          </button>
          <button
            type="button"
            onClick={() => {
              setHelpOpen(true);
              setMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
          >
            <HelpCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Help
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#f8fafc]">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="shrink-0 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-xs sm:text-[13px]">
              {activeProject ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setApiError(null);
                      setActiveProjectId(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1 font-semibold uppercase tracking-wider text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Workspace
                  </button>
                  <span className="shrink-0 text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <span className="truncate font-semibold text-slate-950">
                    {activeProject.title}
                  </span>
                </>
              ) : (
                <div className="flex items-center gap-2 font-semibold uppercase tracking-wider">
                  <span className="text-slate-400">Workspace</span>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <span className="text-slate-700">
                    {dashboardSection === 'projects' ? 'My Projects' : 'Dashboard'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {toastMessage && (
              <span
                role="status"
                aria-live="polite"
                className="hidden items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 sm:inline-flex"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                {toastMessage}
              </span>
            )}
            {activeProject ? (
              <span
                className={`whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  activeProject.status === 'Finalized'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : activeProject.status === 'Ready'
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : activeProject.status === 'Awaiting Clarification'
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {activeProject.status}
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:inline-flex">
                <span className="font-mono tabular-nums text-slate-700">{projects.length}</span>
                project{projects.length === 1 ? '' : 's'} in workspace
              </span>
            )}
          </div>
        </header>

        {/* Workflow Stepper when inside a project */}
        {activeProject && (
          <WorkflowStepper
            project={activeProject}
            activeStage={activeStage}
            onSelectStage={(stage) => {
              setApiError(null);
              setActiveStage(stage);
            }}
          />
        )}

        {/* Active View */}
        <main className="flex-1 overflow-y-auto">
          {!activeProject ? (
            <ProjectDashboard
              projects={projects}
              viewMode={dashboardSection}
              onChangeViewMode={setDashboardSection}
              onCreateProject={handleCreateProject}
              onCreateFromPreset={handleCreateFromPreset}
              onOpenProject={handleOpenProject}
              onRenameProject={handleRenameProject}
              onRequestDeleteProject={setProjectToDelete}
              onExportWorkspace={handleExportWorkspace}
              onImportWorkspace={handleImportWorkspace}
            />
          ) : activeStage === 'request' ? (
            <RequestEditorStage
              project={activeProject}
              isAnalyzing={isAnalyzing}
              errorMessage={apiError}
              onDismissError={() => setApiError(null)}
              onUpdateRequestText={(text) =>
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  originalRequest: text,
                }))
              }
              onUpdateTitle={(title) =>
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  title,
                }))
              }
              onAnalyze={handleAnalyzeRequest}
              onLoadPreset={(preset) => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  title: preset.label,
                  originalRequest: preset.requestText,
                  analysis: null,
                  questions: [],
                  briefSections: [],
                  aiBaselineSections: [],
                  finalizedAt: null,
                }));
                showToast(`Loaded "${preset.label}"`);
              }}
              onResetRequest={() => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  originalRequest: '',
                  analysis: null,
                  questions: [],
                  briefSections: [],
                  aiBaselineSections: [],
                  finalizedAt: null,
                }));
                showToast('Project request cleared');
              }}
              onGoToFindings={() => setActiveStage('analysis')}
            />
          ) : activeStage === 'analysis' ? (
            <AnalysisFindingsStage
              project={activeProject}
              isGeneratingBrief={isGeneratingBrief}
              onGoToClarifications={() => setActiveStage('clarification')}
              onGenerateBrief={() => {
                if (activeProject.briefSections.length > 0) {
                  setActiveStage('brief');
                } else {
                  handleGenerateBrief();
                }
              }}
            />
          ) : activeStage === 'clarification' ? (
            <ClarificationStage
              project={activeProject}
              isRegenerating={isRegeneratingQuestions}
              isReanalyzing={isReanalyzing}
              isGeneratingBrief={isGeneratingBrief}
              errorMessage={apiError}
              onDismissError={() => setApiError(null)}
              onUpdateQuestion={(id, patch) =>
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  questions: proj.questions.map((q) =>
                    q.id === id ? { ...q, ...patch } : q
                  ),
                }))
              }
              onDeleteQuestion={(id) =>
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  questions: proj.questions.filter((q) => q.id !== id),
                }))
              }
              onAddCustomQuestion={({ question, priority, linkedRequirement }) => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  questions: [
                    {
                      id: createId('q'),
                      priority,
                      question,
                      linkedRequirement,
                      rationale: 'Added manually during scope review.',
                      clientAnswer: '',
                      isAnswered: false,
                      isCustom: true,
                    },
                    ...proj.questions,
                  ],
                }));
                showToast('Custom question added');
              }}
              onRegenerateQuestions={handleRegenerateQuestions}
              onReanalyzeWithAnswers={handleReanalyzeWithAnswers}
              onGenerateBrief={() => {
                if (
                  activeProject.briefSections.length > 0 &&
                  !activeProject.briefSections.some((s) => s.hasUserEdits)
                ) {
                  handleGenerateBrief();
                } else if (activeProject.briefSections.length > 0) {
                  setActiveStage('brief');
                } else {
                  handleGenerateBrief();
                }
              }}
            />
          ) : (
            <BriefBuilderStage
              project={activeProject}
              isGenerating={isGeneratingBrief}
              errorMessage={apiError}
              onDismissError={() => setApiError(null)}
              onGenerateBrief={handleGenerateBrief}
              onUpdateSection={(sectionId, patch) => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  briefSections: proj.briefSections.map((s) =>
                    s.id === sectionId ? { ...s, ...patch } : s
                  ),
                }));
                showToast('Section saved');
              }}
              onAddSection={(title, content) => {
                mutateProject(activeProject.id, (proj) => {
                  const nextOrder = proj.briefSections.length + 1;
                  const newSec: BriefSection = {
                    id: createId('sec'),
                    order: nextOrder,
                    title,
                    content,
                    confirmedSources: ['Added by User'],
                    hasUserEdits: true,
                    isCustom: true,
                  };
                  return {
                    ...proj,
                    briefSections: [...proj.briefSections, newSec],
                  };
                });
                showToast('Section added');
              }}
              onRemoveSection={(sectionId) => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  briefSections: proj.briefSections
                    .filter((s) => s.id !== sectionId)
                    .map((s, idx) => ({ ...s, order: idx + 1 })),
                }));
                showToast('Section removed');
              }}
              onResetToAiBaseline={() => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  finalizedAt: null,
                  briefSections: proj.aiBaselineSections.map((s) => ({ ...s })),
                }));
                showToast('Restored AI-generated baseline');
              }}
              onToggleFinalize={() => {
                mutateProject(activeProject.id, (proj) => ({
                  ...proj,
                  finalizedAt: proj.finalizedAt ? null : new Date().toISOString(),
                }));
                showToast(
                  activeProject.finalizedAt
                    ? 'Brief reopened as draft'
                    : 'Brief marked as finalized'
                );
              }}
              onManualSaveNotice={() => showToast('All changes saved to browser storage')}
            />
          )}
        </main>
      </div>

      {/* Mobile Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-medium text-emerald-800 shadow-lg sm:hidden"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* Settings & Help Modals */}
      <SettingsModal
        open={settingsOpen}
        projectCount={projects.length}
        onClose={() => setSettingsOpen(false)}
        onExportWorkspace={handleExportWorkspace}
        onImportWorkspace={handleImportWorkspace}
        onRequestClearWorkspace={() => setConfirmClearAllOpen(true)}
      />

      <HelpModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
      />

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        open={Boolean(projectToDelete)}
        title={`Delete "${projectToDelete?.title}"?`}
        description="This permanently removes the project, client request, analysis, clarification answers, and brief from your browser storage."
        confirmLabel="Delete Project"
        tone="danger"
        onConfirm={handleConfirmDeleteProject}
        onCancel={() => setProjectToDelete(null)}
      />

      {/* Clear Workspace Confirmation */}
      <ConfirmDialog
        open={confirmClearAllOpen}
        title="Clear all saved projects?"
        description="This permanently deletes every project in your local browser workspace. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Clear Workspace"
        tone="danger"
        onConfirm={() => {
          setProjects([]);
          setActiveProjectId(null);
          setConfirmClearAllOpen(false);
          showToast('Workspace cleared');
        }}
        onCancel={() => setConfirmClearAllOpen(false)}
      />
    </div>
  );
}
