import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { ZodError } from 'zod';
import {
  AnalyzeOutputSchema,
  GenerateBriefOutputSchema,
  ReanalyzeOutputSchema,
  RegenerateQuestionsOutputSchema,
} from './schemas.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { statusCode?: number; code?: string }).statusCode = 503;
    (err as Error & { statusCode?: number; code?: string }).code = 'API_KEY_MISSING';
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function isTransientHighDemandError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('DEADLINE_EXCEEDED') ||
    message.includes('high demand')
  );
}

async function generateJsonWithRetry<T>(
  operationName: string,
  params: {
    systemInstruction: string;
    prompt: string;
    responseSchema: Record<string, unknown>;
  },
  parser: (raw: unknown) => T
): Promise<T> {
  const ai = getGeminiClient();
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
    { model: PRIMARY_MODEL, thinkingLevel: ThinkingLevel.LOW },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL },
  ];

  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const { model, thinkingLevel } = attempts[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          thinkingConfig: { thinkingLevel },
        },
      });

      const finishReason = response.candidates?.[0]?.finishReason;
      const rawText = stripJsonCodeFences(response.text ?? '');

      if (!rawText) {
        throw new Error(
          `Model ${model} returned an empty response (finishReason: ${String(finishReason ?? 'unknown')}).`
        );
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch (jsonErr) {
        const msg = jsonErr instanceof Error ? jsonErr.message : String(jsonErr);
        console.error(`[BriefReady][${operationName}] JSON.parse failed (${model}, finishReason=${String(finishReason ?? 'unknown')}): ${msg}`);
        throw new Error(
          finishReason === 'MAX_TOKENS'
            ? 'AI response was truncated due to output length limit. Please try again.'
            : 'AI returned malformed JSON output.'
        );
      }

      try {
        return parser(parsed);
      } catch (zodErr) {
        if (zodErr instanceof ZodError) {
          console.error(`[BriefReady][${operationName}] Zod validation failed (${model}): ${zodErr.issues.map((x) => x.path.join('.')).join(', ')}`);
        }
        throw zodErr;
      }
    } catch (err) {
      lastError = err;
      const transient = isTransientHighDemandError(err);
      const errMsg = err instanceof Error ? err.message : String(err);
      console.info(`[BriefReady][${operationName}] Attempt ${i + 1} (${model}) transient=${transient}: ${errMsg.slice(0, 180)}`);

      if (!transient && i === 0) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('API_KEY') ||
          msg.includes('PERMISSION_DENIED') ||
          msg.includes('403')
        ) {
          break;
        }
      }

      if (i < attempts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (i + 1)));
      }
    }
  }

  throw lastError;
}

export function mapGeminiError(err: unknown): {
  status: number;
  error: string;
  code: string;
  retryable: boolean;
} {
  const anyErr = err as { statusCode?: number; status?: number; code?: string; message?: string };
  const msg = anyErr?.message || 'An unexpected AI service error occurred.';

  if (anyErr?.code === 'API_KEY_MISSING') {
    return {
      status: 503,
      error: 'Gemini API key is missing on the server. Set the GEMINI_API_KEY environment variable on the server.',
      code: 'API_KEY_MISSING',
      retryable: false,
    };
  }

  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || anyErr?.status === 403) {
    return {
      status: 403,
      error: 'Gemini API key was rejected. Check that the GEMINI_API_KEY environment variable is valid.',
      code: 'API_KEY_INVALID',
      retryable: false,
    };
  }

  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || anyErr?.status === 429) {
    return {
      status: 429,
      error: 'Gemini API rate limit reached. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
      retryable: true,
    };
  }

  if (isTransientHighDemandError(err)) {
    return {
      status: 503,
      error: 'Gemini AI is temporarily experiencing high demand. Please click Retry in a few seconds.',
      code: 'SERVICE_UNAVAILABLE',
      retryable: true,
    };
  }

  if (msg.includes('NOT_FOUND') || anyErr?.status === 404) {
    return {
      status: 502,
      error: 'Configured Gemini model was unavailable. Please try again shortly.',
      code: 'MODEL_NOT_FOUND',
      retryable: false,
    };
  }

  if (err instanceof ZodError) {
    return {
      status: 502,
      error: 'AI response did not match the expected structure. Please retry.',
      code: 'AI_SCHEMA_MISMATCH',
      retryable: true,
    };
  }

  return {
    status: 502,
    error: `AI processing error: ${msg}`,
    code: 'AI_GENERATION_FAILED',
    retryable: true,
  };
}

const requirementSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    category: { type: Type.STRING, enum: ['confirmed', 'unclear', 'missing'] },
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    sourceQuote: { type: Type.STRING, nullable: true },
    clarificationNeededWhy: { type: Type.STRING },
    origin: { type: Type.STRING, enum: ['original_request', 'client_answer'] },
  },
  required: [
    'id',
    'category',
    'title',
    'description',
    'sourceQuote',
    'clarificationNeededWhy',
    'origin',
  ],
};

const questionSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
    question: { type: Type.STRING },
    linkedRequirement: { type: Type.STRING },
    rationale: { type: Type.STRING },
  },
  required: ['id', 'priority', 'question', 'linkedRequirement', 'rationale'],
};

export async function analyzeClientRequest(requestText: string) {
  const systemInstruction = `You are a senior product architect and business analyst for BriefReady.
Your job is to dissect a raw client project request without EVER inventing requirements or treating assumptions as confirmed facts.

Classification rules:
1. "confirmed": Only requirements explicitly and unambiguously stated by the client. Every confirmed item MUST include an exact verbatim "sourceQuote" copied from the client's text, and "clarificationNeededWhy" explaining either why it is unambiguous or any minor implementation detail to verify. Set "origin" to "original_request".
2. "unclear": Statements present in the client request that are vague, subjective, open-ended, or ambiguous (e.g., "fast", "modern look", "integrate with our CRM", "around Q2"). MUST include the verbatim "sourceQuote" and a clear "clarificationNeededWhy" explaining the ambiguity. Set "origin" to "original_request".
3. "missing": Critical project details NOT mentioned at all (e.g., budget, target launch date, user roles, hosting/compliance, payment provider, content ownership, maintenance expectations). Set "sourceQuote" to null and explain in "clarificationNeededWhy" why this missing detail blocks accurate scoping. Set "origin" to "original_request".

Clarification questions rules:
- Generate 6 to 10 high-signal, non-repetitive questions directly tied to the "unclear" and "missing" items.
- Prioritize honestly: "high" for scope/budget/architecture blockers, "medium" for workflow/integration details, "low" for polish/nice-to-have details.
- Never ask about details the client already explicitly confirmed.
- Provide concise unique IDs like "req-1", "req-2", "q-1", "q-2".`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      suggestedTitle: { type: Type.STRING },
      executiveSummary: { type: Type.STRING },
      detectedDomain: { type: Type.STRING },
      requirements: {
        type: Type.ARRAY,
        items: requirementSchema,
      },
      questions: {
        type: Type.ARRAY,
        items: questionSchema,
      },
    },
    required: ['suggestedTitle', 'executiveSummary', 'detectedDomain', 'requirements', 'questions'],
  };

  return generateJsonWithRetry(
    'analyzeClientRequest',
    {
      systemInstruction,
      prompt: `Analyze the following raw client project request:\n\n"""\n${requestText}\n"""`,
      responseSchema,
    },
    (raw) => AnalyzeOutputSchema.parse(raw)
  );
}

export async function reanalyzeWithClientAnswers(input: {
  originalRequest: string;
  answeredQuestions: Array<{
    id: string;
    priority: 'high' | 'medium' | 'low';
    question: string;
    linkedRequirement: string;
    clientAnswer: string;
  }>;
  unansweredQuestions: string[];
}) {
  const systemInstruction = `You are a senior product architect updating a requirements analysis after receiving client clarification answers.
Strict ground-truth rules:
1. Preserve all confirmed requirements from the ORIGINAL client request with origin = "original_request" and their verbatim sourceQuote from the original text.
2. Any requirement newly confirmed or clarified by the CLIENT ANSWERS must have origin = "client_answer" and sourceQuote set to the relevant snippet of the client's answer (prefixed with "Client Answer: ").
3. Keep remaining unresolved ambiguities as "unclear" and remaining unaddressed gaps as "missing".
4. Never invent unstated facts.
5. In "newQuestions", generate 0 to 4 concise follow-up questions ONLY if a client answer introduced a new dependency or left a critical gap unresolved. Do NOT repeat any answered or already-open questions.`;

  const formattedAnswers = input.answeredQuestions
    .map(
      (q, i) =>
        `${i + 1}. [Priority: ${q.priority}] Question: ${q.question}\n   Linked Requirement: ${q.linkedRequirement}\n   Client Answer: ${q.clientAnswer}`
    )
    .join('\n\n');

  const openList =
    input.unansweredQuestions.length > 0
      ? `\nExisting unanswered questions (DO NOT duplicate these):\n- ${input.unansweredQuestions.join('\n- ')}`
      : '';

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      executiveSummary: { type: Type.STRING },
      requirements: {
        type: Type.ARRAY,
        items: requirementSchema,
      },
      newQuestions: {
        type: Type.ARRAY,
        items: questionSchema,
      },
    },
    required: ['executiveSummary', 'requirements', 'newQuestions'],
  };

  return generateJsonWithRetry(
    'reanalyzeWithClientAnswers',
    {
      systemInstruction,
      prompt: `ORIGINAL CLIENT REQUEST:\n"""\n${input.originalRequest}\n"""\n\nCLIENT CLARIFICATION ANSWERS:\n${formattedAnswers}${openList}`,
      responseSchema,
    },
    (raw) => ReanalyzeOutputSchema.parse(raw)
  );
}

export async function regenerateClarificationQuestions(input: {
  originalRequest: string;
  requirements: Array<{
    id: string;
    category: 'confirmed' | 'unclear' | 'missing';
    title: string;
    description: string;
    clarificationNeededWhy: string;
  }>;
  existingQuestions: Array<{
    question: string;
    isAnswered: boolean;
    clientAnswer: string;
  }>;
}) {
  const systemInstruction = `You are a senior product analyst generating fresh, non-repetitive clarification questions based on unclear and missing requirements.
Rules:
1. Focus strictly on "unclear" and "missing" requirements.
2. Do NOT duplicate or paraphrase already-answered questions.
3. Produce 5 to 8 crisp, client-ready questions prioritized as "high", "medium", or "low".
4. Use unique IDs starting with "q-regen-".`;

  const reqSummary = input.requirements
    .map((r) => `- [${r.category.toUpperCase()}] ${r.title}: ${r.description} (${r.clarificationNeededWhy})`)
    .join('\n');

  const existingSummary = input.existingQuestions
    .map((q) => `- ${q.isAnswered ? '[ANSWERED]' : '[OPEN]'} ${q.question}${q.clientAnswer ? ` -> ${q.clientAnswer}` : ''}`)
    .join('\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: questionSchema,
      },
    },
    required: ['questions'],
  };

  return generateJsonWithRetry(
    'regenerateClarificationQuestions',
    {
      systemInstruction,
      prompt: `ORIGINAL REQUEST:\n"""\n${input.originalRequest}\n"""\n\nCURRENT REQUIREMENTS:\n${reqSummary}\n\nEXISTING QUESTIONS:\n${existingSummary || 'None'}`,
      responseSchema,
    },
    (raw) => RegenerateQuestionsOutputSchema.parse(raw)
  );
}

export async function generateStructuredBrief(input: {
  projectTitle: string;
  originalRequest: string;
  requirements: Array<{
    category: 'confirmed' | 'unclear' | 'missing';
    title: string;
    description: string;
    sourceQuote: string | null;
    clarificationNeededWhy: string;
    origin: 'original_request' | 'client_answer';
  }>;
  answeredQuestions: Array<{
    question: string;
    clientAnswer: string;
  }>;
}) {
  const systemInstruction = `You are a principal solutions architect writing a formal, client-ready Project Brief.
CRITICAL NON-HALLUCINATION RULES:
1. Generate EXACTLY these 14 sections in order (1 through 14):
   1. Project Overview
   2. Project Goals and Objectives
   3. Target Audience
   4. Confirmed Functional Requirements
   5. Non-Functional Requirements
   6. Project Scope
   7. Deliverables
   8. Timeline and Milestones
   9. Budget
   10. Technology Preferences
   11. Unclear Requirements
   12. Missing Information
   13. Assumptions Requiring Approval
   14. Next Steps
2. Only state facts explicitly supported by the Original Request or Client Answers.
3. Whenever a section lacks confirmed data (for example Budget, Timeline, Technology Preferences, or Target Audience if not stated), you MUST explicitly state "To Be Confirmed" and clearly note what decision or input is pending from the client.
4. Clearly distinguish client-provided answers (label with "[Client Answer]") from original request statements ("[Original Request]") and items pending approval ("[Pending Confirmation]").
5. Format section content cleanly using plain readable prose and dash bullet points (- Item), avoiding raw markdown heading hashes (#) inside section bodies.
6. Populate "confirmedSources" with short attribution strings (e.g., "Original Request", "Client Answer: Budget question", or "To Be Confirmed").`;

  const reqText = input.requirements
    .map(
      (r) =>
        `- [${r.category.toUpperCase()} | ${r.origin}] ${r.title}: ${r.description}${
          r.sourceQuote ? ` | Source: "${r.sourceQuote}"` : ''
        } | Notes: ${r.clarificationNeededWhy}`
    )
    .join('\n');

  const answersText =
    input.answeredQuestions.length > 0
      ? input.answeredQuestions.map((a) => `- Q: ${a.question}\n  Client Answer: ${a.clientAnswer}`).join('\n')
      : 'No client clarification answers recorded yet.';

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      sections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            order: { type: Type.INTEGER },
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            confirmedSources: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['order', 'title', 'content', 'confirmedSources'],
        },
      },
    },
    required: ['sections'],
  };

  return generateJsonWithRetry(
    'generateStructuredBrief',
    {
      systemInstruction,
      prompt: `PROJECT TITLE: ${input.projectTitle}\n\nORIGINAL CLIENT REQUEST:\n"""\n${input.originalRequest}\n"""\n\nCLASSIFIED REQUIREMENTS:\n${reqText}\n\nCLIENT ANSWERS:\n${answersText}`,
      responseSchema,
    },
    (raw) => GenerateBriefOutputSchema.parse(raw)
  );
}
