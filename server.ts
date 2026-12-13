import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { ANALYSIS_SYSTEM_INSTRUCTION, GEMINI_RESPONSE_SCHEMA } from './src/lib/aiPrompt';
import { assembleAnalysisResult } from './src/lib/generators';
import { detectVagueTerms } from './src/lib/lexicon';
import { buildMockAIExtraction } from './src/lib/samples';
import { AIExtractionSchema, type AIExtractionPayload } from './src/lib/types';
import { validateAnalysisOutput } from './src/lib/validator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const AI_TIMEOUT_MS = 30_000;

const AnalyzeRequestSchema = z.object({
  message: z
    .string()
    .transform((val) =>
      val
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim()
    )
    .refine((val) => val.length >= 15, {
      message: 'Please enter at least 15 characters so BriefReady has enough context to analyze.',
    })
    .refine((val) => val.length <= 4000, {
      message: 'Message is too long (maximum 4,000 characters). Please shorten or split it.',
    }),
});

// Simple sliding-window rate limiter per IP (25 requests / minute)
const rateBuckets = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 25;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return false;
}

function hasUsableKey(key: string | undefined): boolean {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed === 'MY_GEMINI_API_KEY' || trimmed === 'undefined') return false;
  return true;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('ANALYSIS_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function callGeminiExtractor(
  message: string,
  retryHint?: string
): Promise<AIExtractionPayload> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const userContent = retryHint
    ? `Client message:\n"""\n${message}\n"""\n\nPrevious JSON validation failed: ${retryHint}. Fix the JSON structure strictly matching the schema (ensure each xray entry has exactly 3 readings).`
    : `Analyze this client message strictly according to the rules. Copy every quote verbatim.\n\nClient message:\n"""\n${message}\n"""`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userContent,
    config: {
      systemInstruction: ANALYSIS_SYSTEM_INSTRUCTION,
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty response from Gemini');
  }
  const parsed = extractJsonObject(rawText);
  const validated = AIExtractionSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(`ZOD_VALIDATION_ERROR: ${validated.error.issues.map((i) => i.message).join('; ')}`);
  }
  return validated.data;
}

async function runAIWithSingleRetry(message: string): Promise<{ payload: AIExtractionPayload; mode: 'ai' | 'mock' }> {
  const forceMock = process.env.MOCK_MODE === 'true';
  const hasGemini = hasUsableKey(process.env.GEMINI_API_KEY);

  if (forceMock || !hasGemini) {
    if (!forceMock && !hasGemini) {
      console.warn('[analyze] GEMINI_API_KEY missing or unset; falling back to demo data.');
    }
    return { payload: buildMockAIExtraction(message), mode: 'mock' };
  }

  try {
    const firstTry = await withTimeout(callGeminiExtractor(message), AI_TIMEOUT_MS);
    return { payload: firstTry, mode: 'ai' };
  } catch (firstErr) {
    const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
    if (msg !== 'ANALYSIS_TIMEOUT') {
      // Retry ONCE on Zod / parse / transient errors
      try {
        const retry = await withTimeout(callGeminiExtractor(message, msg), AI_TIMEOUT_MS);
        return { payload: retry, mode: 'ai' };
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        console.warn(`[analyze] Gemini call failed after retry (${retryMsg}); falling back to demo data.`);
      }
    } else {
      console.warn('[analyze] Gemini call timed out after 30s; falling back to demo data.');
    }

    return { payload: buildMockAIExtraction(message), mode: 'mock' };
  }
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many analysis requests. Please wait a moment and try again.',
      });
      return;
    }

    const parsedBody = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: parsedBody.error.issues[0]?.message ?? 'Invalid message input.',
      });
      return;
    }

    const message = parsedBody.data.message;

    try {
      // Step 2a & 2b: Run deterministic rule engine and AI extraction in parallel
      const [vagueFlags, extraction] = await Promise.all([
        Promise.resolve(detectVagueTerms(message)),
        runAIWithSingleRetry(message),
      ]);

      // Step 4: Run pure Evidence Validator
      const validated = validateAnalysisOutput(message, extraction.payload, vagueFlags);

      // Step 5-8: Generate Brief, Checklist, Questions, Readiness, Rework Risk, X-ray
      const result = assembleAnalysisResult({
        message,
        projectSummary: extraction.payload.project_summary,
        vagueFlags,
        confirmed: validated.confirmed,
        unclear: validated.unclear,
        missing: validated.missing,
        shield: validated.shield,
        aiXray: extraction.payload.xray,
        aiDeliverables: extraction.payload.deliverables,
        mode: extraction.mode,
      });

      // Log only safe metadata, never the full user message
      console.info(`[analyze] chars=${message.length} mode=${result.mode} readiness=${result.readiness.score}%`);

      res.json(result);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error(`[analyze] failed reason=${errMsg}`);

      if (errMsg === 'ANALYSIS_TIMEOUT') {
        res.status(504).json({
          error: 'The analysis took longer than 30 seconds and timed out. Please retry.',
        });
        return;
      }

      if (errMsg.startsWith('ZOD_VALIDATION_ERROR')) {
        res.status(502).json({
          error: 'The AI returned an incomplete response twice. Please try analyzing again.',
        });
        return;
      }

      res.status(502).json({
        error: 'Unable to reach the analysis model right now. Please retry in a few seconds.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`BriefReady server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
