import {
  ClarificationQuestion,
  QuestionPriority,
  RequirementItem,
} from '../types/project';

export class ApiClientError extends Error {
  code: string;
  retryable: boolean;
  status: number;

  constructor(message: string, code = 'UNKNOWN_ERROR', retryable = true, status = 500) {
    super(message);
    this.code = code;
    this.retryable = retryable;
    this.status = status;
  }
}

async function postJson<T>(
  url: string,
  body: unknown,
  validate?: (data: unknown) => data is T
): Promise<T> {
  const maxProxyRetries = 2;

  for (let attempt = 0; attempt <= maxProxyRetries; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch {
      if (attempt < maxProxyRetries) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
      throw new ApiClientError(
        'Unable to reach the BriefReady server. Check your connection and try again.',
        'NETWORK_ERROR',
        true,
        0
      );
    }

    const rawText = await response.text();
    let data: unknown = null;
    let parsedOk = false;

    if (rawText.trim().length > 0) {
      try {
        data = JSON.parse(rawText);
        parsedOk = true;
      } catch {
        parsedOk = false;
      }
    }

    if (!response.ok) {
      const errObj =
        parsedOk && data && typeof data === 'object'
          ? (data as Record<string, unknown>)
          : {};
      throw new ApiClientError(
        typeof errObj.error === 'string'
          ? errObj.error
          : `Server returned HTTP ${response.status}. Please try again.`,
        typeof errObj.code === 'string' ? errObj.code : 'HTTP_ERROR',
        typeof errObj.retryable === 'boolean' ? errObj.retryable : response.status >= 500,
        response.status
      );
    }

    if (!parsedOk || !data || typeof data !== 'object') {
      const isStartingPage =
        rawText.includes('Starting Server') || rawText.trim().startsWith('<!doctype html');
      if (isStartingPage && attempt < maxProxyRetries) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      throw new ApiClientError(
        isStartingPage
          ? 'The BriefReady server is still starting up. Please click Retry in a moment.'
          : 'Server returned an unexpected non-JSON response. Please retry.',
        isStartingPage ? 'SERVER_STARTING' : 'INVALID_RESPONSE',
        true,
        response.status
      );
    }

    if (validate && !validate(data)) {
      throw new ApiClientError(
        'Server response was missing expected fields. Please retry.',
        'INVALID_RESPONSE_SHAPE',
        true,
        response.status
      );
    }

    return data as T;
  }

  throw new ApiClientError(
    'Unable to complete request. Please try again.',
    'REQUEST_FAILED',
    true,
    500
  );
}

export interface AnalyzeResponse {
  suggestedTitle: string;
  executiveSummary: string;
  detectedDomain: string;
  requirements: RequirementItem[];
  questions: Array<{
    id: string;
    priority: QuestionPriority;
    question: string;
    linkedRequirement: string;
    rationale: string;
  }>;
}

function isAnalyzeResponse(data: unknown): data is AnalyzeResponse {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.suggestedTitle === 'string' &&
    typeof d.executiveSummary === 'string' &&
    Array.isArray(d.requirements) &&
    Array.isArray(d.questions)
  );
}

export async function analyzeRequestApi(requestText: string): Promise<AnalyzeResponse> {
  return postJson<AnalyzeResponse>('/api/analyze', { requestText }, isAnalyzeResponse);
}

export interface ReanalyzeResponse {
  executiveSummary: string;
  requirements: RequirementItem[];
  newQuestions: Array<{
    id: string;
    priority: QuestionPriority;
    question: string;
    linkedRequirement: string;
    rationale: string;
  }>;
}

function isReanalyzeResponse(data: unknown): data is ReanalyzeResponse {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.executiveSummary === 'string' &&
    Array.isArray(d.requirements) &&
    Array.isArray(d.newQuestions)
  );
}

export async function reanalyzeRequestApi(params: {
  originalRequest: string;
  answeredQuestions: ClarificationQuestion[];
  unansweredQuestions: string[];
}): Promise<ReanalyzeResponse> {
  return postJson<ReanalyzeResponse>(
    '/api/reanalyze',
    {
      originalRequest: params.originalRequest,
      answeredQuestions: params.answeredQuestions.map((q) => ({
        id: q.id,
        priority: q.priority,
        question: q.question,
        linkedRequirement: q.linkedRequirement,
        clientAnswer: q.clientAnswer,
      })),
      unansweredQuestions: params.unansweredQuestions,
    },
    isReanalyzeResponse
  );
}

export interface RegenerateQuestionsResponse {
  questions: Array<{
    id: string;
    priority: QuestionPriority;
    question: string;
    linkedRequirement: string;
    rationale: string;
  }>;
}

function isRegenerateResponse(data: unknown): data is RegenerateQuestionsResponse {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return Array.isArray(d.questions);
}

export async function regenerateQuestionsApi(params: {
  originalRequest: string;
  requirements: RequirementItem[];
  existingQuestions: ClarificationQuestion[];
}): Promise<RegenerateQuestionsResponse> {
  return postJson<RegenerateQuestionsResponse>(
    '/api/questions/regenerate',
    {
      originalRequest: params.originalRequest,
      requirements: params.requirements,
      existingQuestions: params.existingQuestions.map((q) => ({
        question: q.question,
        isAnswered: q.isAnswered,
        clientAnswer: q.clientAnswer,
      })),
    },
    isRegenerateResponse
  );
}

export interface GenerateBriefResponse {
  sections: Array<{
    order: number;
    title: string;
    content: string;
    confirmedSources: string[];
  }>;
}

function isGenerateBriefResponse(data: unknown): data is GenerateBriefResponse {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return Array.isArray(d.sections);
}

export async function generateBriefApi(params: {
  projectTitle: string;
  originalRequest: string;
  requirements: RequirementItem[];
  answeredQuestions: ClarificationQuestion[];
}): Promise<GenerateBriefResponse> {
  return postJson<GenerateBriefResponse>(
    '/api/brief/generate',
    {
      projectTitle: params.projectTitle,
      originalRequest: params.originalRequest,
      requirements: params.requirements,
      answeredQuestions: params.answeredQuestions
        .filter((q) => q.isAnswered && q.clientAnswer.trim().length > 0)
        .map((q) => ({
          question: q.question,
          clientAnswer: q.clientAnswer,
        })),
    },
    isGenerateBriefResponse
  );
}
