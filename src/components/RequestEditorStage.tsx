import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { BriefProject } from '../types/project';
import { SAMPLE_REQUEST_PRESETS, SamplePreset } from '../data/sampleRequests';
import { ConfirmDialog } from './ConfirmDialog';

interface RequestEditorStageProps {
  project: BriefProject;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onUpdateRequestText: (text: string) => void;
  onUpdateTitle: (title: string) => void;
  onAnalyze: () => void;
  onLoadPreset: (preset: SamplePreset) => void;
  onResetRequest: () => void;
  onGoToFindings: () => void;
}

export function RequestEditorStage({
  project,
  isAnalyzing,
  errorMessage,
  onDismissError,
  onUpdateRequestText,
  onUpdateTitle,
  onAnalyze,
  onLoadPreset,
  onResetRequest,
  onGoToFindings,
}: RequestEditorStageProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<SamplePreset | null>(null);

  const trimmedLength = project.originalRequest.trim().length;
  const wordCount = project.originalRequest.trim()
    ? project.originalRequest.trim().split(/\s+/).length
    : 0;

  const handleAnalyzeClick = () => {
    if (isAnalyzing) return;
    if (trimmedLength < 20) {
      setValidationError(
        'Please enter at least 20 characters describing the client request before running analysis.'
      );
      return;
    }
    if (trimmedLength > 25000) {
      setValidationError('Client request exceeds the 25,000-character limit.');
      return;
    }
    setValidationError(null);
    onAnalyze();
  };

  const handleSelectPreset = (preset: SamplePreset) => {
    setPresetMenuOpen(false);
    setValidationError(null);
    if (project.originalRequest.trim().length > 0 && project.originalRequest.trim() !== preset.requestText.trim()) {
      setPendingPreset(preset);
      return;
    }
    onLoadPreset(preset);
  };

  const handleClearClick = () => {
    if (!project.originalRequest.trim() && !project.analysis) return;
    setConfirmClearOpen(true);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
      {/* Stage Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Client Request Input
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Paste an unstructured client email, RFP excerpt, or discovery notes. BriefReady extracts verified facts and surfaces ambiguities.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <button
              type="button"
              disabled={isAnalyzing}
              aria-expanded={presetMenuOpen}
              onClick={() => setPresetMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Load Sample Request
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  presetMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {presetMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setPresetMenuOpen(false)}
                />
                <div className="absolute left-0 z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg sm:left-auto sm:right-0">
                  <div className="px-2.5 py-1.5 text-xs font-semibold text-slate-500">
                    Choose a client request preset
                  </div>
                  {SAMPLE_REQUEST_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className="w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
                    >
                      <div className="text-xs font-semibold text-blue-700">
                        {preset.domain}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900">
                        {preset.label}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {preset.summary}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={isAnalyzing || (!project.originalRequest.trim() && !project.analysis)}
            onClick={handleClearClick}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      {/* API Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900 sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">Could not complete AI analysis</p>
              <p className="mt-0.5 text-red-800">{errorMessage}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
            <button
              type="button"
              onClick={handleAnalyzeClick}
              disabled={isAnalyzing}
              className="whitespace-nowrap rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onDismissError}
              className="px-1.5 py-1 text-xs font-medium text-red-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Analyzing Banner */}
      {isAnalyzing && (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3.5 text-sm text-blue-950"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">Analyzing client request...</p>
            <p className="text-xs text-blue-800">
              Classifying confirmed requirements, unclear assumptions, missing scope items, and tailored clarification questions.
            </p>
            <p className="mt-1 text-xs text-blue-700">
              This usually takes 15 to 40 seconds. Please keep this tab open while the analysis runs.
            </p>
          </div>
        </div>
      )}

      {/* Project Name + Editor Card */}
      <div className="mt-6 space-y-5">
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div>
            <label
              htmlFor="project-title-input"
              className="block text-sm font-semibold text-slate-800"
            >
              Project Title
            </label>
            <input
              id="project-title-input"
              type="text"
              value={project.title}
              onChange={(e) => onUpdateTitle(e.target.value)}
              placeholder="e.g., Fleet Analytics Portal — Phase 1"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="client-request-textarea"
                className="block text-sm font-semibold text-slate-800"
              >
                Raw Client Request
              </label>
              <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-slate-500">
                <span>{wordCount.toLocaleString()} words</span>
                <span aria-hidden="true">·</span>
                <span className={trimmedLength > 25000 ? 'font-semibold text-red-600' : ''}>
                  {project.originalRequest.length.toLocaleString()} / 25,000 chars
                </span>
              </div>
            </div>

            <textarea
              id="client-request-textarea"
              value={project.originalRequest}
              onChange={(e) => {
                onUpdateRequestText(e.target.value);
                if (validationError && e.target.value.trim().length >= 20) {
                  setValidationError(null);
                }
              }}
              disabled={isAnalyzing}
              rows={13}
              placeholder="Paste client emails, meeting notes, RFP text, or feature wishlists here..."
              className="mt-2 min-h-[280px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50/40 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
            />

            {validationError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {validationError}
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs leading-relaxed text-slate-600">
            {project.analysis ? (
              <span>
                Last analyzed{' '}
                <span className="font-mono tabular-nums text-slate-800">
                  {new Date(project.analysis.analyzedAt).toLocaleString()}
                </span>
                . Editing the request and re-analyzing updates findings from scratch.
              </span>
            ) : (
              <span>
                Extracts confirmed facts, vague statements, and missing scope details without inventing assumptions.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {project.analysis && (
              <button
                type="button"
                onClick={onGoToFindings}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                View Findings
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={handleAnalyzeClick}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing Request...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {project.analysis ? 'Re-analyze Request' : 'Analyze Requirements'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear client request and analysis?"
        description="This clears the current request text, requirement findings, clarification questions, and generated brief for this project."
        confirmLabel="Clear Project Data"
        tone="danger"
        onConfirm={() => {
          setConfirmClearOpen(false);
          setValidationError(null);
          onResetRequest();
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingPreset)}
        title="Replace current request with sample preset?"
        description={`Loading "${pendingPreset?.label}" will replace the current request text and reset existing analysis findings for this project.`}
        confirmLabel="Load Sample Request"
        onConfirm={() => {
          if (pendingPreset) {
            onLoadPreset(pendingPreset);
          }
          setPendingPreset(null);
        }}
        onCancel={() => setPendingPreset(null)}
      />
    </div>
  );
}