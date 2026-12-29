import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  BriefProject,
  ClarificationQuestion,
  QuestionPriority,
} from '../types/project';
import { formatQuestionsForClipboard } from '../utils/exportBrief';

interface ClarificationStageProps {
  project: BriefProject;
  isRegenerating: boolean;
  isReanalyzing: boolean;
  isGeneratingBrief: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onUpdateQuestion: (id: string, patch: Partial<ClarificationQuestion>) => void;
  onDeleteQuestion: (id: string) => void;
  onAddCustomQuestion: (input: {
    question: string;
    priority: QuestionPriority;
    linkedRequirement: string;
  }) => void;
  onRegenerateQuestions: () => void;
  onReanalyzeWithAnswers: () => void;
  onGenerateBrief: () => void;
}

const PRIORITY_ORDER: Record<QuestionPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function ClarificationStage({
  project,
  isRegenerating,
  isReanalyzing,
  isGeneratingBrief,
  errorMessage,
  onDismissError,
  onUpdateQuestion,
  onDeleteQuestion,
  onAddCustomQuestion,
  onRegenerateQuestions,
  onReanalyzeWithAnswers,
  onGenerateBrief,
}: ClarificationStageProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'open' | 'answered' | QuestionPriority>('all');
  const [copiedAll, setCopiedAll] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [draftQuestionText, setDraftQuestionText] = useState('');
  const [draftPriority, setDraftPriority] = useState<QuestionPriority>('medium');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionPriority, setNewQuestionPriority] = useState<QuestionPriority>('high');
  const [newLinkedReq, setNewLinkedReq] = useState('');

  const sortedQuestions = useMemo(() => {
    return [...project.questions].sort((a, b) => {
      if (a.isAnswered !== b.isAnswered) return a.isAnswered ? 1 : -1;
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    });
  }, [project.questions]);

  const filteredQuestions = useMemo(() => {
    return sortedQuestions.filter((q) => {
      if (filterMode === 'all') return true;
      if (filterMode === 'open') return !q.isAnswered;
      if (filterMode === 'answered') return q.isAnswered;
      return q.priority === filterMode;
    });
  }, [sortedQuestions, filterMode]);

  const totalCount = project.questions.length;
  const answeredCount = project.questions.filter((q) => q.isAnswered).length;
  const openCount = totalCount - answeredCount;
  const answeredWithTextCount = project.questions.filter(
    (q) => q.isAnswered && q.clientAnswer.trim().length > 0
  ).length;
  const progressPercent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const filterCounts = useMemo(
    () => ({
      all: totalCount,
      open: openCount,
      answered: answeredCount,
      high: project.questions.filter((q) => q.priority === 'high').length,
      medium: project.questions.filter((q) => q.priority === 'medium').length,
      low: project.questions.filter((q) => q.priority === 'low').length,
    }),
    [project.questions, totalCount, openCount, answeredCount]
  );

  const handleCopyAll = async () => {
    const formatted = formatQuestionsForClipboard(project.title, sortedQuestions);
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    onAddCustomQuestion({
      question: newQuestionText.trim(),
      priority: newQuestionPriority,
      linkedRequirement: newLinkedReq.trim() || 'Custom Scope Clarification',
    });
    setNewQuestionText('');
    setNewLinkedReq('');
    setShowAddForm(false);
  };

  const startEditQuestion = (q: ClarificationQuestion) => {
    setEditingQuestionId(q.id);
    setDraftQuestionText(q.question);
    setDraftPriority(q.priority);
  };

  const saveEditQuestion = (id: string) => {
    if (draftQuestionText.trim()) {
      onUpdateQuestion(id, {
        question: draftQuestionText.trim(),
        priority: draftPriority,
      });
    }
    setEditingQuestionId(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clarification Questions &amp; Client Answers
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Refine questions, share them with the client, record their answers, and re-analyze to confirm scope before generating the brief.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyAll}
            disabled={project.questions.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            {copiedAll ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Copied Questions
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Copy All
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRegenerateQuestions}
            disabled={isRegenerating || isReanalyzing}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            {isRegenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Regenerating...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Regenerate
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Question
          </button>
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

      {/* Progress & Action Card */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-900">
                  Clarification Progress
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {answeredCount}/{totalCount} answered
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`font-mono tabular-nums font-medium ${
                    openCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {openCount > 0 ? `${openCount} still need answers` : 'All questions answered'}
                </span>
              </div>
              <span className="font-mono font-semibold tabular-nums text-slate-700">
                {progressPercent}%
              </span>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Clarification questions completion"
            >
              <div
                className={`h-full transition-all duration-300 ${
                  progressPercent === 100 ? 'bg-emerald-600' : 'bg-blue-600'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {answeredWithTextCount > 0 && (
              <p className="text-xs text-slate-500">
                Re-analyze with client answers to promote confirmed responses into Requirements &amp; Brief sections.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={answeredWithTextCount === 0 || isReanalyzing || isRegenerating}
              onClick={onReanalyzeWithAnswers}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isReanalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating Analysis...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Re-analyze with Answers
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isGeneratingBrief || isReanalyzing}
              onClick={onGenerateBrief}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {isGeneratingBrief ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Building Brief...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  {project.briefSections.length > 0 ? 'Update & View Brief' : 'Generate Project Brief'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Add Custom Question Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateCustom}
          className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Add Custom Clarification Question
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Question
              </label>
              <input
                type="text"
                required
                value={newQuestionText}
                onChange={(e) => setNewQuestionText(e.target.value)}
                placeholder="e.g., Does the client require GDPR data residency in the EU?"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Priority
              </label>
              <select
                value={newQuestionPriority}
                onChange={(e) => setNewQuestionPriority(e.target.value as QuestionPriority)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700">
                Related Area (optional)
              </label>
              <input
                type="text"
                value={newLinkedReq}
                onChange={(e) => setNewLinkedReq(e.target.value)}
                placeholder="e.g., Security & Compliance"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
            >
              Add to List
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div
        className="mt-6 flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 w-fit max-w-full"
        role="group"
        aria-label="Filter clarification questions"
      >
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'open', label: 'Needs Answer' },
            { id: 'answered', label: 'Answered' },
            { id: 'high', label: 'High Priority' },
            { id: 'medium', label: 'Medium Priority' },
            { id: 'low', label: 'Low Priority' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterMode(tab.id)}
            className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
              filterMode === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}{' '}
            <span className="ml-1 font-mono tabular-nums text-slate-400">
              {filterCounts[tab.id]}
            </span>
          </button>
        ))}
      </div>

      {/* Questions List */}
      <div className="mt-5 space-y-3.5">
        {filteredQuestions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">
            No questions match this filter. Click &ldquo;Add Question&rdquo; or &ldquo;Regenerate&rdquo; to build your list.
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const isEditing = editingQuestionId === q.id;
            const priorityClass =
              q.priority === 'high'
                ? 'text-red-700'
                : q.priority === 'medium'
                  ? 'text-amber-700'
                  : 'text-slate-600';

            return (
              <article
                key={q.id}
                className={`rounded-xl border p-5 shadow-xs transition-colors ${
                  q.isAnswered
                    ? 'border-emerald-200/90 bg-emerald-50/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {q.isAnswered ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Answered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Needs Answer
                      </span>
                    )}
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-semibold uppercase tracking-wide ${priorityClass}`}>
                      {q.priority} Priority
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-600">{q.linkedRequirement}</span>
                    {q.isCustom && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-blue-700">Custom</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQuestion(q.id, { isAnswered: !q.isAnswered })
                      }
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        q.isAnswered
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {q.isAnswered ? 'Answered' : 'Mark Answered'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditQuestion(q)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Edit question"
                      title="Edit question"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuestion(q.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete question"
                      title="Delete question"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2.5">
                    <textarea
                      value={draftQuestionText}
                      onChange={(e) => setDraftQuestionText(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-blue-500 bg-white p-2.5 text-sm text-slate-900 focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={draftPriority}
                        onChange={(e) => setDraftPriority(e.target.value as QuestionPriority)}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                      >
                        <option value="high">High Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="low">Low Priority</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => saveEditQuestion(q.id)}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        Save Question
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingQuestionId(null)}
                        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5">
                    <h2 className="max-w-[75ch] text-base font-semibold leading-snug text-slate-900">
                      {q.question}
                    </h2>
                    {q.rationale && (
                      <p className="mt-1 max-w-[75ch] text-xs leading-relaxed text-slate-500">
                        {q.rationale}
                      </p>
                    )}
                  </div>
                )}

                {/* Client Answer Input */}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`answer-${q.id}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Client Answer
                    </label>
                    {!q.isAnswered && !q.clientAnswer.trim() && (
                      <span className="text-[11px] font-medium text-amber-700">
                        Awaiting input
                      </span>
                    )}
                  </div>
                  <textarea
                    id={`answer-${q.id}`}
                    rows={2}
                    value={q.clientAnswer}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateQuestion(q.id, {
                        clientAnswer: val,
                        isAnswered: val.trim().length > 0 ? true : q.isAnswered,
                      });
                    }}
                    placeholder="Record the client's response here..."
                    className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none ${
                      q.isAnswered
                        ? 'border-emerald-200 bg-white'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  />
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Bottom Save & Continue Footer */}
      {sortedQuestions.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">
            All recorded answers auto-save to this project.{' '}
            {openCount > 0
              ? 'Unanswered items will remain marked To Be Confirmed in the brief.'
              : 'All clarifications are resolved and ready for the project brief.'}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {answeredWithTextCount > 0 && (
              <button
                type="button"
                disabled={isReanalyzing || isRegenerating}
                onClick={onReanalyzeWithAnswers}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-40"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Re-analyze with Answers
              </button>
            )}
            <button
              type="button"
              disabled={isGeneratingBrief || isReanalyzing}
              onClick={onGenerateBrief}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
            >
              {project.briefSections.length > 0 ? 'Save & Continue to Brief' : 'Generate Project Brief'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
