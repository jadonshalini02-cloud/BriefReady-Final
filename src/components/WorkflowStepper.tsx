import {
  Check,
  CheckCircle2,
  FileText,
  HelpCircle,
  ListChecks,
  Lock,
} from 'lucide-react';
import { BriefProject, WorkflowStage } from '../types/project';

interface WorkflowStepperProps {
  project: BriefProject;
  activeStage: WorkflowStage;
  onSelectStage: (stage: WorkflowStage) => void;
}

export function WorkflowStepper({
  project,
  activeStage,
  onSelectStage,
}: WorkflowStepperProps) {
  const hasRequestText = project.originalRequest.trim().length >= 20;
  const hasAnalysis = Boolean(project.analysis);
  const reqCount = project.analysis?.requirements.length ?? 0;
  const openQuestionsCount = project.questions.filter((q) => !q.isAnswered).length;
  const totalQuestionsCount = project.questions.length;
  const answeredQuestionsCount = totalQuestionsCount - openQuestionsCount;
  const briefCount = project.briefSections.length;

  const steps: Array<{
    id: WorkflowStage;
    number: string;
    label: string;
    meta: string;
    enabled: boolean;
    completed: boolean;
    icon: typeof FileText;
  }> = [
    {
      id: 'request',
      number: '01',
      label: 'Client Request',
      meta: project.originalRequest.trim()
        ? `${project.originalRequest.trim().length.toLocaleString()} chars`
        : 'Input required',
      enabled: true,
      completed: hasRequestText && hasAnalysis,
      icon: FileText,
    },
    {
      id: 'analysis',
      number: '02',
      label: 'Findings & Scope',
      meta: hasAnalysis ? `${reqCount} items` : 'Analyze first',
      enabled: hasAnalysis,
      completed: hasAnalysis && (briefCount > 0 || answeredQuestionsCount > 0),
      icon: ListChecks,
    },
    {
      id: 'clarification',
      number: '03',
      label: 'Clarifications',
      meta: hasAnalysis
        ? totalQuestionsCount > 0
          ? `${answeredQuestionsCount}/${totalQuestionsCount} answered`
          : 'No open items'
        : 'Analyze first',
      enabled: hasAnalysis,
      completed:
        hasAnalysis &&
        totalQuestionsCount > 0 &&
        openQuestionsCount === 0,
      icon: HelpCircle,
    },
    {
      id: 'brief',
      number: '04',
      label: 'Project Brief',
      meta:
        briefCount > 0
          ? project.finalizedAt
            ? 'Finalized'
            : `${briefCount} sections`
          : hasAnalysis
            ? 'Ready to build'
            : 'Analyze first',
      enabled: hasAnalysis,
      completed: Boolean(project.finalizedAt) || briefCount > 0,
      icon: CheckCircle2,
    },
  ];

  return (
    <nav
      aria-label="Brief workflow stages"
      className="border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-1.5 py-2 sm:grid-cols-4 sm:gap-0 sm:py-0">
        {steps.map((step) => {
          const isActive = activeStage === step.id;
          const isCompleted = step.completed && !isActive;

          return (
            <button
              key={step.id}
              type="button"
              disabled={!step.enabled}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => step.enabled && onSelectStage(step.id)}
              className={`group relative flex min-w-0 items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 sm:rounded-none sm:border-x-0 sm:border-t-0 sm:border-b-2 sm:px-3 sm:py-3 ${
                isActive
                  ? 'border-blue-600 bg-blue-50/70 text-slate-900 sm:bg-transparent'
                  : step.enabled
                    ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 sm:border-transparent sm:hover:border-slate-300 sm:hover:bg-transparent'
                    : 'cursor-not-allowed border-slate-100 bg-slate-50/60 text-slate-400 sm:border-transparent sm:bg-transparent'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : isCompleted
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : step.enabled
                        ? 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/70 group-hover:text-slate-800'
                        : 'bg-slate-100 text-slate-400'
                }`}
              >
                {!step.enabled ? (
                  <Lock className="h-3 w-3" aria-hidden="true" />
                ) : isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div
                  className={`truncate text-xs font-semibold sm:text-sm ${
                    isActive
                      ? 'text-blue-950 sm:text-slate-900'
                      : step.enabled
                        ? 'text-slate-800'
                        : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </div>
                <div
                  className={`truncate font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'text-blue-700'
                      : isCompleted
                        ? 'text-emerald-700'
                        : 'text-slate-400'
                  }`}
                >
                  {step.meta}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
