import {
  CheckCircle2,
  Database,
  Download,
  FileText,
  HelpCircle,
  ListChecks,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  open: boolean;
  projectCount: number;
  onClose: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
  onRequestClearWorkspace: () => void;
}

export function SettingsModal({
  open,
  projectCount,
  onClose,
  onExportWorkspace,
  onImportWorkspace,
  onRequestClearWorkspace,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Database className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="settings-modal-title"
                className="font-display text-base font-bold text-slate-950"
              >
                Workspace Settings
              </h2>
              <p className="text-xs text-slate-500">
                Manage browser persistence and workspace backups
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Local Browser Storage
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  All client requests, requirement analyses, clarification answers, and briefs are saved automatically in this browser ({projectCount} saved project{projectCount === 1 ? '' : 's'}).
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold tabular-nums text-emerald-700">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Active
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Backup &amp; Portability
            </h3>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={projectCount === 0}
                onClick={onExportWorkspace}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Export All as JSON
              </button>

              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50">
                <Upload className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Import JSON Backup
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onImportWorkspace(f);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Clear Workspace Data
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Remove all saved projects from this browser.
                </p>
              </div>
              <button
                type="button"
                disabled={projectCount === 0}
                onClick={() => {
                  onClose();
                  onRequestClearWorkspace();
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear All
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50/70 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  if (!open) return null;

  const steps = [
    {
      num: '01',
      title: 'Client Request',
      desc: 'Paste an unstructured client email, RFP excerpt, or discovery notes—or load a sample preset.',
      icon: FileText,
    },
    {
      num: '02',
      title: 'Findings & Scope',
      desc: 'Review AI-extracted requirements separated into Confirmed, Unclear, and Missing categories.',
      icon: ListChecks,
    },
    {
      num: '03',
      title: 'Clarifications',
      desc: 'Share prioritized questions with your client, record their answers, and re-analyze to confirm scope.',
      icon: HelpCircle,
    },
    {
      num: '04',
      title: 'Project Brief',
      desc: 'Generate a structured 14-section project brief, edit sections inline, and export as PDF, Markdown, TXT, or JSON.',
      icon: CheckCircle2,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="help-modal-title"
                className="font-display text-base font-bold text-slate-950"
              >
                BriefReady Workflow Guide
              </h2>
              <p className="text-xs text-slate-500">
                How to move from raw client notes to a finalized project brief
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-6">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white font-mono text-xs font-bold text-blue-600 shadow-xs ring-1 ring-slate-200/80">
                  {step.num}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-6 py-3.5">
          <span className="text-xs text-slate-500">
            All projects auto-save locally in your browser.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
