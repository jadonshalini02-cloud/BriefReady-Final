import {
  BriefProject,
  BriefSection,
  CANONICAL_BRIEF_SECTIONS,
  ProjectStatus,
} from '../types/project';

const PROJECTS_STORAGE_KEY = 'briefready_projects_v1';
const ACTIVE_PROJECT_KEY = 'briefready_active_project_v1';

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptyProject(title = 'Untitled Project'): BriefProject {
  const now = new Date().toISOString();
  return {
    id: createId('proj'),
    title,
    status: 'Draft',
    originalRequest: '',
    createdAt: now,
    updatedAt: now,
    analysis: null,
    questions: [],
    briefSections: [],
    aiBaselineSections: [],
    finalizedAt: null,
  };
}

export function computeProjectStatus(project: BriefProject): ProjectStatus {
  if (project.finalizedAt) {
    return 'Finalized';
  }
  if (!project.analysis) {
    return 'Draft';
  }
  const hasOpenHighOrMedium = project.questions.some(
    (q) => !q.isAnswered && (q.priority === 'high' || q.priority === 'medium')
  );
  const hasUnclearOrMissing = project.analysis.requirements.some(
    (r) => r.category === 'unclear' || r.category === 'missing'
  );
  if (project.briefSections.length > 0 && !hasOpenHighOrMedium) {
    return 'Ready';
  }
  if (hasOpenHighOrMedium || hasUnclearOrMissing || project.questions.some((q) => !q.isAnswered)) {
    return 'Awaiting Clarification';
  }
  return project.briefSections.length > 0 ? 'Ready' : 'Awaiting Clarification';
}

export function normalizeBriefSections(
  rawSections: Array<{
    order: number;
    title: string;
    content: string;
    confirmedSources: string[];
  }>
): BriefSection[] {
  const byTitle = new Map(
    rawSections.map((s) => [s.title.trim().toLowerCase(), s])
  );

  const canonical: BriefSection[] = CANONICAL_BRIEF_SECTIONS.map((title, idx) => {
    const match =
      byTitle.get(title.toLowerCase()) ||
      rawSections.find((s) => s.order === idx + 1);
    return {
      id: createId('sec'),
      order: idx + 1,
      title,
      content: match?.content?.trim() || 'To Be Confirmed',
      confirmedSources: match?.confirmedSources?.length
        ? match.confirmedSources
        : ['To Be Confirmed'],
      hasUserEdits: false,
      isCustom: false,
    };
  });

  const canonicalSet = new Set(CANONICAL_BRIEF_SECTIONS.map((t) => t.toLowerCase()));
  const extras: BriefSection[] = rawSections
    .filter((s) => !canonicalSet.has(s.title.trim().toLowerCase()) && s.order > 14)
    .map((s, idx) => ({
      id: createId('sec'),
      order: 15 + idx,
      title: s.title,
      content: s.content,
      confirmedSources: s.confirmedSources,
      hasUserEdits: false,
      isCustom: true,
    }));

  return [...canonical, ...extras];
}

export function loadProjectsFromStorage(): BriefProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is BriefProject =>
          Boolean(item && typeof item.id === 'string' && typeof item.title === 'string')
      )
      .map((item) => ({
        ...item,
        originalRequest: typeof item.originalRequest === 'string' ? item.originalRequest : '',
        questions: Array.isArray(item.questions) ? item.questions : [],
        briefSections: Array.isArray(item.briefSections) ? item.briefSections : [],
        aiBaselineSections: Array.isArray(item.aiBaselineSections)
          ? item.aiBaselineSections
          : [],
        analysis: item.analysis
          ? {
              ...item.analysis,
              requirements: Array.isArray(item.analysis.requirements)
                ? item.analysis.requirements
                : [],
            }
          : null,
        finalizedAt: typeof item.finalizedAt === 'string' ? item.finalizedAt : null,
      }));
  } catch {
    return [];
  }
}

export function saveProjectsToStorage(projects: BriefProject[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors silently; UI notifies on explicit save if needed
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

export function parseImportedProjectsJson(jsonText: string): BriefProject[] {
  const parsed = JSON.parse(jsonText);
  const candidates = Array.isArray(parsed) ? parsed : [parsed];
  const valid: BriefProject[] = [];

  for (const item of candidates) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.title === 'string' &&
      typeof item.originalRequest === 'string'
    ) {
      const now = new Date().toISOString();
      valid.push({
        id: typeof item.id === 'string' ? item.id : createId('proj'),
        title: item.title,
        status:
          item.status === 'Draft' ||
          item.status === 'Awaiting Clarification' ||
          item.status === 'Ready' ||
          item.status === 'Finalized'
            ? item.status
            : 'Draft',
        originalRequest: item.originalRequest,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
        analysis: item.analysis ?? null,
        questions: Array.isArray(item.questions) ? item.questions : [],
        briefSections: Array.isArray(item.briefSections) ? item.briefSections : [],
        aiBaselineSections: Array.isArray(item.aiBaselineSections) ? item.aiBaselineSections : [],
        finalizedAt: typeof item.finalizedAt === 'string' ? item.finalizedAt : null,
      });
    }
  }

  if (valid.length === 0) {
    throw new Error('No valid BriefReady projects were found in the uploaded JSON file.');
  }

  return valid;
}
