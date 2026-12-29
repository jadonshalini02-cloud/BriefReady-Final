import { z } from 'zod';

export const AnalyzeRequestSchema = z.object({
  requestText: z
    .string()
    .trim()
    .min(20, 'Please enter at least 20 characters describing the client request.')
    .max(25000, 'Client request cannot exceed 25,000 characters.'),
});

export const RequirementItemSchema = z.object({
  id: z.string().min(1),
  category: z.enum(['confirmed', 'unclear', 'missing']),
  title: z.string().min(1),
  description: z.string().min(1),
  sourceQuote: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val : null)),
  clarificationNeededWhy: z
    .string()
    .optional()
    .transform((val) => val ?? ''),
  origin: z.enum(['original_request', 'client_answer']),
});

export const ClarificationQuestionSchema = z.object({
  id: z.string().min(1),
  priority: z.enum(['high', 'medium', 'low']),
  question: z.string().min(1),
  linkedRequirement: z
    .string()
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val : 'General Scope')),
  rationale: z
    .string()
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val : 'Needed to clarify scope.')),
});

export const AnalyzeOutputSchema = z.object({
  suggestedTitle: z.string().min(1),
  executiveSummary: z.string().min(1),
  detectedDomain: z.string().min(1),
  requirements: z.array(RequirementItemSchema).min(1),
  questions: z.array(ClarificationQuestionSchema),
});

export const AnsweredQuestionInputSchema = z.object({
  id: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  question: z.string().min(1),
  linkedRequirement: z.string(),
  clientAnswer: z.string().trim().min(1),
});

export const ReanalyzeRequestSchema = z.object({
  originalRequest: z.string().trim().min(20).max(25000),
  answeredQuestions: z
    .array(AnsweredQuestionInputSchema)
    .min(1, 'Provide at least one client answer before re-analyzing.'),
  unansweredQuestions: z.array(z.string()).optional().default([]),
});

export const ReanalyzeOutputSchema = z.object({
  executiveSummary: z.string().min(1),
  requirements: z.array(RequirementItemSchema).min(1),
  newQuestions: z.array(ClarificationQuestionSchema),
});

export const RegenerateQuestionsRequestSchema = z.object({
  originalRequest: z.string().trim().min(20).max(25000),
  requirements: z.array(RequirementItemSchema),
  existingQuestions: z.array(
    z.object({
      question: z.string(),
      isAnswered: z.boolean(),
      clientAnswer: z.string(),
    })
  ),
});

export const RegenerateQuestionsOutputSchema = z.object({
  questions: z.array(ClarificationQuestionSchema),
});

export const GenerateBriefRequestSchema = z.object({
  projectTitle: z.string().trim().min(1).max(200),
  originalRequest: z.string().trim().min(20).max(25000),
  requirements: z.array(RequirementItemSchema).min(1),
  answeredQuestions: z.array(
    z.object({
      question: z.string(),
      clientAnswer: z.string(),
    })
  ),
});

export const BriefSectionOutputSchema = z.object({
  order: z.number().int().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  confirmedSources: z
    .array(z.string())
    .optional()
    .transform((val) => val ?? []),
});

export const GenerateBriefOutputSchema = z.object({
  sections: z.array(BriefSectionOutputSchema).min(1),
});
