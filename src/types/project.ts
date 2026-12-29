export type ProjectStatus = 'Draft' | 'Awaiting Clarification' | 'Ready' | 'Finalized';

export type RequirementCategory = 'confirmed' | 'unclear' | 'missing';

export type RequirementOrigin = 'original_request' | 'client_answer';

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  title: string;
  description: string;
  sourceQuote: string | null;
  clarificationNeededWhy: string;
  origin: RequirementOrigin;
}

export type QuestionPriority = 'high' | 'medium' | 'low';

export interface ClarificationQuestion {
  id: string;
  priority: QuestionPriority;
  question: string;
  linkedRequirement: string;
  rationale: string;
  clientAnswer: string;
  isAnswered: boolean;
  isCustom: boolean;
}

export interface BriefSection {
  id: string;
  order: number;
  title: string;
  content: string;
  confirmedSources: string[];
  hasUserEdits: boolean;
  isCustom: boolean;
}

export interface AnalysisSummary {
  suggestedTitle: string;
  executiveSummary: string;
  detectedDomain: string;
  requirements: RequirementItem[];
  analyzedAt: string;
  lastReanalyzedAt: string | null;
}

export interface BriefProject {
  id: string;
  title: string;
  status: ProjectStatus;
  originalRequest: string;
  createdAt: string;
  updatedAt: string;
  analysis: AnalysisSummary | null;
  questions: ClarificationQuestion[];
  briefSections: BriefSection[];
  aiBaselineSections: BriefSection[];
  finalizedAt: string | null;
}

export const CANONICAL_BRIEF_SECTIONS = [
  'Project Overview',
  'Project Goals and Objectives',
  'Target Audience',
  'Confirmed Functional Requirements',
  'Non-Functional Requirements',
  'Project Scope',
  'Deliverables',
  'Timeline and Milestones',
  'Budget',
  'Technology Preferences',
  'Unclear Requirements',
  'Missing Information',
  'Assumptions Requiring Approval',
  'Next Steps',
] as const;

export type WorkflowStage = 'request' | 'analysis' | 'clarification' | 'brief';
