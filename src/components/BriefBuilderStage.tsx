import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileDown,
  FileText,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { BriefProject, BriefSection } from '../types/project';
import {
  downloadBriefAsMarkdown,
  downloadBriefAsPdf,
  downloadBriefAsText,
  downloadProjectAsJson,
  formatBriefAsMarkdown,
} from '../utils/exportBrief';
import { ConfirmDialog } from './ConfirmDialog';

interface BriefBuilderStageProps {
  project: BriefProject;
  isGenerating: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onGenerateBrief: () => void;
  onUpdateSection: (sectionId: string, patch: Partial<BriefSection>) => void;
  onAddSection: (title: string, content: string) => void;
  onRemoveSection: (sectionId: string) => void;
  onResetToAiBaseline: () => void;
  onToggleFinalize: () => void;
  onManualSaveNotice: () => void;
}

function renderBriefContent(content: string) {
  const trimmed = content.trim();
  if (!trimmed || trimmed.toLowerCase() === 'to be confirmed') {
    return (
      <div className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/60 px-4 py-3 text-sm text-amber-900">
        <span className="font-semibold">To Be Confirmed:</span>{' '}
        Pending client input or scope confirmation before final commitment.
      </div>
    );
  }

  const blocks = trimmed.split(/\n\s*\n/);
  return (
    <div className="mt-3.5 max-w-[75ch] space-y-3 text-sm leading-relaxed text-slate-700">
      {blocks.map((block, blockIdx) => {
        const lines = block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

        const isList =
          lines.length > 0 &&
          lines.every((l) => /^([-*•]|\d+[.)])\s+/.test(l));

        if (isList) {
          return (
            <ul key={blockIdx} className="space-y-1.5 pl-5 list-disc marker:text-slate-400">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx} className="pl-1">
                  {line.replace(/^([-*•]|\d+[.)])\s+/, '')}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <div key={blockIdx} className="space-y-1.5">
            {lines.map((line, lineIdx) => {
              if (/^[-*•]\s+/.test(line)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
                    <span>{line.replace(/^[-*•]\s+/, '')}</span>
                  </div>
                );
              }
              return <p key={lineIdx}>{line}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function BriefBuilderStage({
  project,
  isGenerating,
  errorMessage,
  onDismissError,
  onGenerateBrief,
  onUpdateSection,
  onAddSection,
  onRemoveSection,
  onResetToAiBaseline,
  onToggleFinalize,
  onManualSaveNotice,
}: BriefBuilderStageProps) {
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);

  const [showAddSection, setShowAddSection] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionContent, setNewSectionContent] = useState('');

  const [confirmRegenerateOpen, setConfirmRegenerateOpen] = useState(false);
  const [confirmResetBaselineOpen, setConfirmResetBaselineOpen] = useState(false);
  const [sectionToDelete, setSectionToDelete] = useState<BriefSection | null>(null);

  const hasUserEdits = project.briefSections.some((s) => s.hasUserEdits || s.isCustom);
  const isFinalized = Boolean(project.finalizedAt);
  const confirmedCount =
    project.analysis?.requirements.filter((r) => r.category === 'confirmed').length ?? 0;
  const openQuestionsCount = project.questions.filter((q) => !q.isAnswered).length;

  const startEdit = (section: BriefSection) => {
    setEditingSectionId(section.id);
    setDraftTitle(section.title);
    setDraftContent(section.content);
  };

  const saveEdit = (sectionId: string) => {
    onUpdateSection(sectionId, {
      title: draftTitle.trim() || 'Untitled Section',
      content: draftContent.trim() || 'To Be Confirmed',
      hasUserEdits: true,
    });
    setEditingSectionId(null);
  };

  const handleCopyBrief = async () => {
    const markdown = formatBriefAsMarkdown(project);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleRegenerateClick = () => {
    if (hasUserEdits) {
      setConfirmRegenerateOpen(true);
      return;
    }
    onGenerateBrief();
  };

  const handleCreateSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;
    onAddSection(
      newSectionTitle.trim(),
      newSectionContent.trim() || 'To Be Confirmed'
    );
    setNewSectionTitle('');
    setNewSectionContent('');
    setShowAddSection(false);
  };

  const jumpToSection = (sectionId: string) => {
    const el = document.getElementById(`brief-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (project.briefSections.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="shrink-0 text-xs font-medium text-red-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-blue-600">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">
            Generate 14-Section Project Brief
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
            BriefReady compiles confirmed requirements, client clarification answers, and remaining unknowns (marked &ldquo;To Be Confirmed&rdquo;) into an editable, client-ready project document.
          </p>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateBrief}
            className="mt-6 inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating 14-Section Brief...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Generate Project Brief
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
      {/* Header & Export Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  isFinalized ? 'text-emerald-700' : 'text-blue-700'
                }`}
              >
                {isFinalized ? (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isFinalized ? 'Finalized Brief' : 'Working Draft'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {project.briefSections.length} sections
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Saved {new Date(project.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              {project.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onManualSaveNotice}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
            >
              <Save className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Save
            </button>

            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
            >
              {copiedBrief ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Copied Brief
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Copy Brief
                </>
              )}
            </button>

            <div className="inline-flex flex-wrap items-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
              <button
                type="button"
                onClick={() => downloadBriefAsPdf(project)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap border-r border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => downloadBriefAsMarkdown(project)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap border-r border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => downloadBriefAsText(project)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap border-r border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                TXT
              </button>
              <button
                type="button"
                onClick={() => downloadProjectAsJson([project], project.title)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                JSON
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleFinalize}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium shadow-xs transition-colors ${
                isFinalized
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isFinalized ? 'Reopen Draft' : 'Mark as Finalized'}
            </button>
          </div>
        </div>

        {/* Secondary Brief Management Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isGenerating || isFinalized}
              onClick={handleRegenerateClick}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Updating Brief...
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Regenerate from Analysis
                </>
              )}
            </button>

            {project.aiBaselineSections.length > 0 && hasUserEdits && !isFinalized && (
              <button
                type="button"
                onClick={() => setConfirmResetBaselineOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Reset to AI Baseline
              </button>
            )}

            {!isFinalized && (
              <button
                type="button"
                onClick={() => setShowAddSection((prev) => !prev)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Add Section
              </button>
            )}
          </div>

          {isFinalized && (
            <span className="font-medium text-emerald-700">
              Finalized on{' '}
              <span className="font-mono tabular-nums">
                {new Date(project.finalizedAt!).toLocaleString()}
              </span>
              . Reopen draft to edit sections.
            </span>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-5 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="shrink-0 text-xs font-medium text-red-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Add Custom Section Form */}
      {showAddSection && !isFinalized && (
        <form
          onSubmit={handleCreateSection}
          className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Add Custom Brief Section
            </h2>
            <button
              type="button"
              onClick={() => setShowAddSection(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Close add section form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Section Title
              </label>
              <input
                type="text"
                required
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                placeholder="e.g., Security & Compliance Requirements"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Section Content
              </label>
              <textarea
                rows={4}
                value={newSectionContent}
                onChange={(e) => setNewSectionContent(e.target.value)}
                placeholder="Enter section details or leave blank for To Be Confirmed..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
              >
                Append Section
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Mobile/Tablet Section Jumper */}
      <div className="mt-5 xl:hidden">
        <label htmlFor="brief-section-jump" className="sr-only">
          Jump to brief section
        </label>
        <select
          id="brief-section-jump"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) jumpToSection(e.target.value);
          }}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs focus:border-blue-600 focus:outline-none"
        >
          <option value="" disabled>
            Jump to section ({project.briefSections.length} sections)...
          </option>
          {project.briefSections.map((section) => (
            <option key={section.id} value={section.id}>
              {String(section.order).padStart(2, '0')} · {section.title}
            </option>
          ))}
        </select>
      </div>

      {/* Main Content: Sticky Section Outline + Executive Business Document */}
      <div className="mt-6 grid gap-8 xl:grid-cols-[240px_1fr]">
        <aside className="hidden xl:block">
          <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Document Outline
            </p>
            <ol className="mt-3 space-y-1">
              {project.briefSections.map((section) => {
                const isTbc = section.content.trim().toLowerCase() === 'to be confirmed';
                return (
                  <li key={section.id}>
                    <a
                      href={`#brief-section-${section.id}`}
                      className="flex items-baseline gap-2 rounded-md px-2 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                    >
                      <span className="font-mono tabular-nums text-slate-400">
                        {String(section.order).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{section.title}</span>
                      {isTbc && (
                        <span
                          className="shrink-0 font-mono text-[10px] font-semibold text-amber-700"
                          title="To Be Confirmed"
                        >
                          TBC
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        {/* Formal Client-Ready Document Sheet */}
        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {/* Document Masthead */}
          <header className="border-b border-slate-200 bg-slate-50/70 px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-blue-700">
                Project Specification &amp; Brief
              </span>
              <span
                className={`font-semibold ${
                  isFinalized ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {isFinalized ? 'Finalized Client Copy' : 'Internal Review Draft'}
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {project.title}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span>{project.analysis?.detectedDomain || 'Software Project'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {confirmedCount} confirmed requirements
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {openQuestionsCount} open clarifications
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {new Date(project.finalizedAt || project.updatedAt).toLocaleDateString(
                  undefined,
                  { month: 'short', day: 'numeric', year: 'numeric' }
                )}
              </span>
            </div>
          </header>

          {/* Document Sections */}
          <div className="divide-y divide-slate-200">
            {project.briefSections.map((section) => {
              const isEditing = editingSectionId === section.id;

              return (
                <section
                  key={section.id}
                  id={`brief-section-${section.id}`}
                  className="scroll-mt-20 p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold tabular-nums text-blue-600">
                          SECTION {String(section.order).padStart(2, '0')}
                        </span>
                        {section.hasUserEdits && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-blue-700">Edited by User</span>
                          </>
                        )}
                        {section.isCustom && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700">Custom Section</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                        {section.title}
                      </h3>
                    </div>

                    {!isFinalized && !isEditing && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(section)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setSectionToDelete(section)}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remove ${section.title}`}
                          title="Remove section"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Section Heading
                        </label>
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-blue-500 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Section Content
                        </label>
                        <textarea
                          rows={6}
                          value={draftContent}
                          onChange={(e) => setDraftContent(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-blue-500 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSectionId(null)}
                          className="rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(section.id)}
                          className="rounded-md bg-blue-600 px-4 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-blue-700"
                        >
                          Save Section
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {renderBriefContent(section.content)}
                      {section.confirmedSources.length > 0 && (
                        <p className="mt-4 text-xs text-slate-400">
                          Basis: {section.confirmedSources.join(', ')}
                        </p>
                      )}
                    </>
                  )}
                </section>
              );
            })}
          </div>
        </article>
      </div>

      {/* Confirmation Modals */}
      <ConfirmDialog
        open={confirmRegenerateOpen}
        title="Overwrite manual edits with regenerated brief?"
        description="You have manually edited or added sections in this brief. Regenerating from the latest analysis will replace current sections with a fresh AI draft."
        confirmLabel="Regenerate Brief"
        tone="danger"
        onConfirm={() => {
          setConfirmRegenerateOpen(false);
          onGenerateBrief();
        }}
        onCancel={() => setConfirmRegenerateOpen(false)}
      />

      <ConfirmDialog
        open={confirmResetBaselineOpen}
        title="Reset brief to AI-generated baseline?"
        description="This will revert all manual edits and remove custom sections, restoring the last AI-generated version."
        confirmLabel="Reset to Baseline"
        tone="danger"
        onConfirm={() => {
          setConfirmResetBaselineOpen(false);
          onResetToAiBaseline();
        }}
        onCancel={() => setConfirmResetBaselineOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(sectionToDelete)}
        title={`Remove "${sectionToDelete?.title}"?`}
        description="This section will be removed from the project brief. You can re-add a custom section or reset to the AI baseline later."
        confirmLabel="Remove Section"
        tone="danger"
        onConfirm={() => {
          if (sectionToDelete) {
            onRemoveSection(sectionToDelete.id);
          }
          setSectionToDelete(null);
        }}
        onCancel={() => setSectionToDelete(null)}
      />
    </div>
  );
}
