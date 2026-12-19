import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'research-pathology-siwan' });
  });

  app.get('/api/features-brochure.pdf', (_req, res) => {
    const publicPdf = path.resolve(__dirname, 'public', 'RESEARCH_LAB_Features_Brochure.pdf');
    const distPdf = path.resolve(__dirname, 'dist', 'RESEARCH_LAB_Features_Brochure.pdf');
    const target = fs.existsSync(publicPdf) ? publicPdf : distPdf;
    if (!fs.existsSync(target)) {
      res.status(404).send('Features brochure PDF not found.');
      return;
    }
    res.download(target, 'RESEARCH_LAB_Features_Brochure.pdf');
  });

  app.post('/api/health-assistant', async (req, res) => {
    try {
      const { query, catalogSummary } = req.body as {
        query?: string;
        catalogSummary?: Array<{ id: string; name: string; category: string; price: number; fastingRequired: string }>;
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Please enter a health question or test name.' });
        return;
      }

      const trimmedQuery = query.trim().slice(0, 800);
      const safeCatalog = Array.isArray(catalogSummary)
        ? catalogSummary.slice(0, 25).map((t) => `${t.id}: ${t.name} (${t.category}, ₹${t.price}, ${t.fastingRequired})`).join('\n')
        : '';

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Patient question: ${trimmedQuery}\n\nAvailable Lab Tests & Packages:\n${safeCatalog}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a patient-friendly clinical pathology educator for an Indian diagnostic laboratory. Explain what diagnostic tests measure in simple, reassuring, jargon-free language (under 140 words). Mention fasting preparation if relevant, suggest 1 to 3 matching test names from the provided catalog list when applicable, and always include a concise note to consult a qualified physician for medical diagnosis or treatment. Never diagnose conditions.',
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'No explanation was returned. Please try rephrasing your question.' });
        return;
      }

      res.json({ answer });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to process health assistant request.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/explain-report', async (req, res) => {
    try {
      const { patientName, age, gender, language, results } = req.body as {
        patientName?: string;
        age?: number;
        gender?: string;
        language?: 'English' | 'Hinglish';
        results?: Array<{
          parameterName: string;
          value: string;
          unit: string;
          refIntervalLabel: string;
          flag: string;
        }>;
      };

      if (!Array.isArray(results) || results.length === 0) {
        res.status(400).json({ error: 'Report parameters are required for explanation.' });
        return;
      }

      const summaryLines = results
        .slice(0, 30)
        .map((r) => `- ${r.parameterName}: ${r.value} ${r.unit} (Ref: ${r.refIntervalLabel}, Flag: ${r.flag})`)
        .join('\n');

      const langInstruction =
        language === 'Hinglish'
          ? 'Write in warm, crystal-clear everyday Hinglish (simple Hindi words written in English script, easy for Indian families).'
          : 'Write in warm, clear, jargon-free English.';

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Patient: ${patientName ?? 'Patient'}, ${age ?? ''}Y/${gender ?? ''}\n\nLab Results:\n${summaryLines}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are a patient-friendly clinical pathology interpreter. ${langInstruction}
Format your response into 3 short sections with clear headings:
1. Overall Summary (2-3 sentences highlighting normal markers vs any flagged High/Low values calmly)
2. What to Focus On (2-3 practical diet/hydration/sleep habits)
3. 3 Questions to Ask Your Doctor (3 concise bullet questions the patient can show their physician)
Keep total length under 190 words. Never diagnose diseases or prescribe medicines.`,
        },
      });

      const explanation = response.text?.trim();
      if (!explanation) {
        res.status(502).json({ error: 'Unable to generate report explanation.' });
        return;
      }

      res.json({ explanation });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to explain report.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RESEARCH LAB AND DIAGNOSTIC CENTRE server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
