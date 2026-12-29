import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { ZodError } from 'zod';
import {
  AnalyzeRequestSchema,
  GenerateBriefRequestSchema,
  ReanalyzeRequestSchema,
  RegenerateQuestionsRequestSchema,
} from './server/schemas.ts';
import {
  analyzeClientRequest,
  generateStructuredBrief,
  mapGeminiError,
  reanalyzeWithClientAnswers,
  regenerateClarificationQuestions,
} from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const parsed = AnalyzeRequestSchema.parse(req.body);
      const result = await analyzeClientRequest(parsed.requestText);
      res.json(result);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: err.issues[0]?.message || 'Invalid request input.',
          code: 'VALIDATION_ERROR',
          retryable: false,
        });
        return;
      }
      const mapped = mapGeminiError(err);
      console.info(`[API /api/analyze] status=${mapped.status} code=${mapped.code}`);
      res.status(mapped.status).json({
        error: mapped.error,
        code: mapped.code,
        retryable: mapped.retryable,
      });
    }
  });

  app.post('/api/reanalyze', async (req: Request, res: Response) => {
    try {
      const parsed = ReanalyzeRequestSchema.parse(req.body);
      const result = await reanalyzeWithClientAnswers(parsed);
      res.json(result);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: err.issues[0]?.message || 'Invalid re-analysis payload.',
          code: 'VALIDATION_ERROR',
          retryable: false,
        });
        return;
      }
      const mapped = mapGeminiError(err);
      console.info(`[API /api/reanalyze] status=${mapped.status} code=${mapped.code}`);
      res.status(mapped.status).json({
        error: mapped.error,
        code: mapped.code,
        retryable: mapped.retryable,
      });
    }
  });

  app.post('/api/questions/regenerate', async (req: Request, res: Response) => {
    try {
      const parsed = RegenerateQuestionsRequestSchema.parse(req.body);
      const result = await regenerateClarificationQuestions(parsed);
      res.json(result);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: err.issues[0]?.message || 'Invalid question regeneration request.',
          code: 'VALIDATION_ERROR',
          retryable: false,
        });
        return;
      }
      const mapped = mapGeminiError(err);
      console.info(`[API /api/questions/regenerate] status=${mapped.status} code=${mapped.code}`);
      res.status(mapped.status).json({
        error: mapped.error,
        code: mapped.code,
        retryable: mapped.retryable,
      });
    }
  });

  app.post('/api/brief/generate', async (req: Request, res: Response) => {
    try {
      const parsed = GenerateBriefRequestSchema.parse(req.body);
      const result = await generateStructuredBrief(parsed);
      res.json(result);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: err.issues[0]?.message || 'Invalid brief generation payload.',
          code: 'VALIDATION_ERROR',
          retryable: false,
        });
        return;
      }
      const mapped = mapGeminiError(err);
      console.info(`[API /api/brief/generate] status=${mapped.status} code=${mapped.code}`);
      res.status(mapped.status).json({
        error: mapped.error,
        code: mapped.code,
        retryable: mapped.retryable,
      });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'API route not found.',
      code: 'ROUTE_NOT_FOUND',
      retryable: false,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
