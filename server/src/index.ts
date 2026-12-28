import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { analyzeWithGemini } from './geminiAnalyzer.ts';
import { extractDocumentText } from './pdfExtractor.ts';
import { maskPii } from './piiMasker.ts';
import { deleteReport, getReportById, listReports, saveReport } from './reportStore.ts';
import { analyzeWithRules } from './riskEngine.ts';
import type { AnalysisResult } from './types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.md']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTENSIONS.has(ext) || file.mimetype === 'application/pdf' || file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, TXT, or MD files up to 5MB are allowed.'));
    }
  },
});

const analyzeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many analysis requests. Please wait a minute and try again.' },
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'clauseguard-ai',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/analyze', analyzeLimiter, upload.single('file'), async (req, res) => {
  try {
    let rawText = '';
    let documentName = 'Pasted Contract';

    if (req.file) {
      documentName = req.file.originalname;
      rawText = await extractDocumentText(req.file.buffer, req.file.originalname, req.file.mimetype);
    } else if (typeof req.body?.text === 'string') {
      rawText = req.body.text.trim();
      if (typeof req.body?.documentName === 'string' && req.body.documentName.trim()) {
        documentName = req.body.documentName.trim().slice(0, 120);
      }
    }

    if (!rawText || rawText.length < 30) {
      res.status(400).json({ error: 'Please provide at least 30 characters of contract text or upload a valid PDF/TXT file.' });
      return;
    }

    const { maskedText, pii } = maskPii(rawText);
    const headerKey = typeof req.headers['x-gemini-key'] === 'string' ? req.headers['x-gemini-key'].trim() : '';
    const apiKey = headerKey || process.env.GEMINI_API_KEY || '';

    let engine: 'gemini-ai' | 'rule-engine' = 'rule-engine';
    let fallbackReason: string | undefined;
    let analysis = analyzeWithRules(maskedText);

    if (apiKey) {
      try {
        const aiResult = await analyzeWithGemini(maskedText, apiKey);
        if (aiResult.findings.length > 0) {
          analysis = aiResult;
          engine = 'gemini-ai';
        } else {
          fallbackReason = 'Gemini returned no grounded clauses; used deterministic rule engine.';
        }
      } catch (err) {
        fallbackReason = err instanceof Error ? err.message : 'Gemini request failed; used rule engine.';
      }
    }

    const counts = {
      high: analysis.findings.filter((f) => f.severity === 'high').length,
      medium: analysis.findings.filter((f) => f.severity === 'medium').length,
      safe: analysis.findings.filter((f) => f.severity === 'safe').length,
    };

    const result: AnalysisResult = {
      id: crypto.randomUUID(),
      documentName,
      analyzedAt: new Date().toISOString(),
      engine,
      fallbackReason,
      riskScore: analysis.riskScore,
      riskLevel: analysis.riskLevel,
      summary: analysis.summary,
      pii,
      counts,
      findings: analysis.findings,
      maskedPreview: maskedText.slice(0, 12000),
      disclaimer: 'Assistive contract review tool only — not formal legal advice.',
    };

    await saveReport(result);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to analyze document.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/reports', async (_req, res) => {
  const reports = await listReports();
  res.json(reports);
});

app.get('/api/reports/:id', async (req, res) => {
  const report = await getReportById(req.params.id);
  if (!report) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }
  res.json(report);
});

app.delete('/api/reports/:id', async (req, res) => {
  const removed = await deleteReport(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }
  res.json({ deleted: true });
});

if (process.env.NODE_ENV === 'production') {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).json({ error: err.message || 'Bad request' });
});

app.listen(PORT, () => {
  console.log(`ClauseGuard AI server running on http://localhost:${PORT}`);
});
