import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Quote,
  Search,
} from 'lucide-react';
import { BriefProject, RequirementCategory } from '../types/project';

interface AnalysisFindingsStageProps {
  project: BriefProject;
  isGeneratingBrief: boolean;
  onGoToClarifications: () => void;
  onGenerateBrief: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | RequirementCategory; label: string }> = [
  { id: 'all', label: 'All Findings' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'unclear', label: 'Unclear' },
  { id: 'missing', label: 'Missing' },
];

export function AnalysisFindingsStage({
  project,
  isGeneratingBrief,
  onGoToClarifications,
  onGenerateBrief,
}: AnalysisFindingsStageProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | RequirementCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const analysis = project.analysis;
  const requirements = analysis?.requirements ?? [];

  const counts = useMemo(() => {
    return {
      all: requirements.length,
      confirmed: requirements.filter((r) => r.category === 'confirmed').length,
      unclear: requirements.filter((r) => r.category === 'unclear').length,
      missing: requirements.filter((r) => r.category === 'missing').length,
    };
  }, [requirements]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requirements.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.sourceQuote ?? '').toLowerCase().includes(q) ||
        item.clarificationNeededWhy.toLowerCase().includes(q)
      );
    });
  }, [requirements, categoryFilter, searchQuery]);

  if (!analysis) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
        <p className="text-sm text-slate-600">
          Run requirement analysis on your client request first to view findings.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{analysis.detectedDomain}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Analyzed {new Date(analysis.analyzedAt).toLocaleDateString()}
            </span>
            {analysis.lastReanalyzedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-blue-700">
                  Updated{' '}
                  {new Date(analysis.lastReanalyzedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            Findings &amp; Scope Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review verified requirements, ambiguous assumptions, and missing project details before finalizing scope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoToClarifications}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
          >
            Review Questions
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={isGeneratingBrief}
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
                {project.briefSections.length > 0 ? 'Open Project Brief' : 'Generate Project Brief'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Executive Summary Card */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Executive Summary
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {counts.all} total findings extracted
          </span>
        </div>
        <p className="mt-2 max-w-[75ch] text-sm leading-relaxed text-slate-700">
          {analysis.executiveSummary}
        </p>
      </section>

      {/* Classification Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          aria-pressed={categoryFilter === 'confirmed'}
          onClick={() =>
            setCategoryFilter((curr) => (curr === 'confirmed' ? 'all' : 'confirmed'))
          }
          className={`flex flex-col rounded-xl border border-t-2 bg-white p-4 text-left shadow-xs transition-all sm:p-5 ${
            categoryFilter === 'confirmed'
              ? 'border-emerald-300 border-t-emerald-600 ring-2 ring-emerald-500/15'
              : 'border-slate-200 border-t-emerald-500 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              Confirmed
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              {counts.confirmed}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Explicitly stated in the request or confirmed via client answers.
          </p>
        </button>

        <button
          type="button"
          aria-pressed={categoryFilter === 'unclear'}
          onClick={() =>
            setCategoryFilter((curr) => (curr === 'unclear' ? 'all' : 'unclear'))
          }
          className={`flex flex-col rounded-xl border border-t-2 bg-white p-4 text-left shadow-xs transition-all sm:p-5 ${
            categoryFilter === 'unclear'
              ? 'border-amber-300 border-t-amber-600 ring-2 ring-amber-500/15'
              : 'border-slate-200 border-t-amber-500 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              Unclear
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              {counts.unclear}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Mentioned ambiguously or open to multiple technical interpretations.
          </p>
        </button>

        <button
          type="button"
          aria-pressed={categoryFilter === 'missing'}
          onClick={() =>
            setCategoryFilter((curr) => (curr === 'missing' ? 'all' : 'missing'))
          }
          className={`flex flex-col rounded-xl border border-t-2 bg-white p-4 text-left shadow-xs transition-all sm:p-5 ${
            categoryFilter === 'missing'
              ? 'border-red-300 border-t-red-600 ring-2 ring-red-500/15'
              : 'border-slate-200 border-t-red-500 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-red-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-red-50 text-red-700">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              Missing
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              {counts.missing}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Critical scoping information omitted from the original request.
          </p>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
          role="group"
          aria-label="Filter requirements by category"
        >
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
                categoryFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}{' '}
              <span className="ml-1 font-mono tabular-nums text-slate-400">
                {counts[tab.id]}
              </span>
            </button>
          ))}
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
            placeholder="Search findings..."
            aria-label="Search findings"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Requirement List */}
      <div className="mt-5 space-y-3.5">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <p className="text-sm font-medium text-slate-800">
              No requirements match the selected filter.
            </p>
            {(categoryFilter !== 'all' || searchQuery.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Show All Findings
              </button>
            )}
          </div>
        ) : (
          filtered.map((item) => {
            const categoryMeta =
              item.category === 'confirmed'
                ? {
                    label: 'Confirmed',
                    color: 'text-emerald-700',
                    noteBg: 'bg-emerald-50/50 border-emerald-200/70',
                    Icon: CheckCircle2,
                  }
                : item.category === 'unclear'
                  ? {
                      label: 'Unclear',
                      color: 'text-amber-700',
                      noteBg: 'bg-amber-50/50 border-amber-200/70',
                      Icon: AlertCircle,
                    }
                  : {
                      label: 'Missing',
                      color: 'text-red-700',
                      noteBg: 'bg-red-50/40 border-red-200/70',
                      Icon: HelpCircle,
                    };

            const Icon = categoryMeta.Icon;

            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-slate-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${categoryMeta.color}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {categoryMeta.label}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">
                      {item.origin === 'client_answer'
                        ? 'Confirmed via Client Answer'
                        : 'Original Client Request'}
                    </span>
                  </div>
                </div>

                <h3 className="mt-2.5 text-base font-semibold tracking-tight text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 max-w-[75ch] text-sm leading-relaxed text-slate-700">
                  {item.description}
                </p>

                {item.sourceQuote ? (
                  <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                    <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <div className="max-w-[72ch]">
                      <span className="font-semibold text-slate-700">Source phrase: </span>
                      <span className="italic">&ldquo;{item.sourceQuote}&rdquo;</span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    Source phrase: Not mentioned in original client request.
                  </p>
                )}

                {item.clarificationNeededWhy && (
                  <div
                    className={`mt-3 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 ${categoryMeta.noteBg}`}
                  >
                    <span className="font-semibold text-slate-900">
                      {item.category === 'confirmed'
                        ? 'Scope note: '
                        : 'Why clarification is needed: '}
                    </span>
                    <span className="max-w-[72ch]">{item.clarificationNeededWhy}</span>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
