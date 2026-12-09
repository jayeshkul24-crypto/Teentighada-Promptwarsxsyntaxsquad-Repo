import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ChecklistItem,
  EventInput,
  GuestPersonaReview,
  MurphyScenario,
  PlanDraft,
  ScheduleItem,
  VolunteerLanguage,
} from './src/types/planner.ts';
import {
  fixGuestComplaint,
  orchestratePlanning,
  patchMurphyScenario,
  pingGeminiHealth,
  runAgentCourt,
  runAppealDebate,
  runCrowdEnergyCurve,
  runEmceeScript,
  runGuestPersonas,
  runInviteStudio,
  runLiveDelayReplan,
  runMurphyStressTest,
  runSafetyPack,
  runSpendRebalance,
  runSponsorPitch,
  runSwapMarket,
  runTomorrowHeadline,
  runTugOfWar,
  runVendorQuoteKit,
  runVolunteerTranslation,
} from './server/agents.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_EVENT_TYPES = new Set([
  'college fest',
  'workshop',
  'birthday party',
  'wedding function',
  'other',
]);

const VALID_LANGUAGES = new Set(['English', 'Hinglish', 'Marathi']);
const VALID_TONES = new Set(['fun', 'formal', 'hype']);

function validateEventInput(raw: unknown): EventInput {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Request body must be a JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  const eventType = String(obj.eventType || '').trim();
  if (!VALID_EVENT_TYPES.has(eventType)) {
    throw new Error('Invalid event type selected.');
  }

  const date = String(obj.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Event date must be in YYYY-MM-DD format.');
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (date < todayStr) {
    throw new Error('Event date cannot be in the past.');
  }

  const totalBudget = Number(obj.totalBudget);
  if (!Number.isFinite(totalBudget) || totalBudget <= 0 || totalBudget > 100_000_000) {
    throw new Error('Total budget must be a positive amount in INR.');
  }

  const guests = Math.floor(Number(obj.guests));
  if (!Number.isFinite(guests) || guests < 1 || guests > 100_000) {
    throw new Error('Number of guests must be at least 1.');
  }

  const venueType =
    obj.venueType === 'outdoor' || obj.venueType === 'indoor' ? obj.venueType : 'indoor';

  const durationRaw = obj.durationHours !== undefined ? Number(obj.durationHours) : 5;
  const durationHours =
    Number.isFinite(durationRaw) && durationRaw >= 1 && durationRaw <= 72 ? durationRaw : 5;

  const city = typeof obj.city === 'string' ? obj.city.trim().slice(0, 80) : '';
  const eventName = typeof obj.eventName === 'string' ? obj.eventName.trim().slice(0, 120) : '';

  return {
    eventName: eventName || undefined,
    eventType: eventType as EventInput['eventType'],
    date,
    totalBudget: Math.round(totalBudget),
    guests,
    city: city || undefined,
    venueType,
    durationHours,
  };
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'Unexpected server error.';
  if (
    msg.includes('GEMINI_API_KEY') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 400,
      message: 'Gemini API key is missing or invalid. Please verify it in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  if (
    msg.includes('Invalid') ||
    msg.includes('must be') ||
    msg.includes('cannot be') ||
    msg.includes('required')
  ) {
    return { status: 400, message: msg };
  }
  return { status: 500, message: msg };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'teentigada' });
  });

  app.get('/api/selftest/ping', async (_req: Request, res: Response) => {
    try {
      const result = await pingGeminiHealth();
      res.json(result);
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ ok: false, error: message });
    }
  });

  app.post('/api/plan/stream', async (req: Request, res: Response) => {
    let input: EventInput;
    try {
      input = validateEventInput(req.body);
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (type: string, payload: unknown) => {
      if (res.writableEnded) return;
      res.write(`event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      await orchestratePlanning(input, (ev) => {
        sendEvent(ev.type, ev.payload);
      });
      res.end();
    } catch (err) {
      const { message } = formatErrorMessage(err);
      sendEvent('error', { message });
      res.end();
    }
  });

  app.post('/api/murphy', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      if (!draft || !Array.isArray(draft.budget) || !Array.isArray(draft.schedule)) {
        res.status(400).json({ error: 'A valid plan draft is required for Murphy Mode.' });
        return;
      }
      res.json(await runMurphyStressTest(input, draft));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/murphy/patch', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      const scenario = req.body?.scenario as MurphyScenario | undefined;
      if (!draft || !scenario || typeof scenario.scenario !== 'string') {
        res.status(400).json({ error: 'Valid draft and scenario are required to patch.' });
        return;
      }
      res.json(await patchMurphyScenario(input, draft, scenario));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tug-of-war', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const budget = req.body?.budget;
      const cutPercent = Number(req.body?.cutPercent);
      if (!Array.isArray(budget) || !Number.isFinite(cutPercent) || cutPercent < 5 || cutPercent > 35) {
        res.status(400).json({ error: 'Valid budget array and cutPercent (10-30) are required.' });
        return;
      }
      res.json(await runTugOfWar(input, budget, cutPercent));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/appeal', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      const appealText = String(req.body?.appealText || '').trim();
      if (!draft || appealText.length < 3 || appealText.length > 400) {
        res.status(400).json({ error: 'Provide an appeal statement (3-400 characters).' });
        return;
      }
      res.json(await runAppealDebate(input, draft, appealText));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/live-delay', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const schedule = req.body?.schedule as ScheduleItem[] | undefined;
      const delayMinutes = Math.round(Number(req.body?.delayMinutes));
      const currentSlotIndex = Math.max(0, Math.round(Number(req.body?.currentSlotIndex ?? 0)));
      if (!Array.isArray(schedule) || schedule.length === 0) {
        res.status(400).json({ error: 'Valid schedule is required for Live Day Mode.' });
        return;
      }
      if (!Number.isFinite(delayMinutes) || delayMinutes < 5 || delayMinutes > 240) {
        res.status(400).json({ error: 'Delay must be between 5 and 240 minutes.' });
        return;
      }
      res.json(await runLiveDelayReplan(input, schedule, delayMinutes, currentSlotIndex));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/court', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      if (!draft || !Array.isArray(draft.schedule) || !Array.isArray(draft.budget)) {
        res.status(400).json({ error: 'A valid plan draft is required for Agent Court.' });
        return;
      }
      res.json(await runAgentCourt(input, draft));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/headline', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      if (!draft || !Array.isArray(draft.schedule)) {
        res.status(400).json({ error: 'A valid plan draft is required.' });
        return;
      }
      res.json(await runTomorrowHeadline(input, draft));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/personas', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      if (!draft || !Array.isArray(draft.schedule)) {
        res.status(400).json({ error: 'A valid plan draft is required.' });
        return;
      }
      res.json(await runGuestPersonas(input, draft));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/personas/fix', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      const persona = req.body?.persona as GuestPersonaReview | undefined;
      if (!draft || !persona || typeof persona.complaint !== 'string') {
        res.status(400).json({ error: 'Valid draft and persona complaint are required.' });
        return;
      }
      res.json(await fixGuestComplaint(input, draft, persona));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/energy', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const draft = req.body?.draft as PlanDraft | undefined;
      if (!draft || !Array.isArray(draft.schedule)) {
        res.status(400).json({ error: 'A valid plan draft is required.' });
        return;
      }
      res.json(await runCrowdEnergyCurve(input, draft));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/swaps', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const budget = req.body?.budget;
      if (!Array.isArray(budget) || budget.length === 0) {
        res.status(400).json({ error: 'Valid budget array is required for Swap Market.' });
        return;
      }
      res.json(await runSwapMarket(input, budget));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/translate', async (req: Request, res: Response) => {
    try {
      const checklist = req.body?.checklist as ChecklistItem[] | undefined;
      const schedule = req.body?.schedule as ScheduleItem[] | undefined;
      const language = String(req.body?.language || '') as VolunteerLanguage;
      if (!VALID_LANGUAGES.has(language)) {
        res.status(400).json({ error: 'Language must be English, Hinglish, or Marathi.' });
        return;
      }
      if (!Array.isArray(checklist) || !Array.isArray(schedule)) {
        res.status(400).json({ error: 'Checklist and schedule are required for translation.' });
        return;
      }
      res.json(await runVolunteerTranslation(checklist, schedule, language));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // === 6 NEW LAZY TOOLS ENDPOINTS ===

  app.post('/api/quotes', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const budget = req.body?.budget;
      if (!Array.isArray(budget) || budget.length === 0) {
        res.status(400).json({ error: 'Valid budget array is required for Vendor Quote Kit.' });
        return;
      }
      res.json(await runVendorQuoteKit(input, budget));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/sponsors', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const budget = req.body?.budget;
      if (!Array.isArray(budget) || budget.length === 0) {
        res.status(400).json({ error: 'Valid budget array is required for Sponsor Pitch Builder.' });
        return;
      }
      res.json(await runSponsorPitch(input, budget));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/rebalance', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const budget = req.body?.budget;
      const actualSpend = req.body?.actualSpend;
      if (!Array.isArray(budget) || !actualSpend || typeof actualSpend !== 'object') {
        res.status(400).json({ error: 'Budget and actual spend map are required.' });
        return;
      }
      res.json(await runSpendRebalance(input, budget, actualSpend as Record<string, number>));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/emcee', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const schedule = req.body?.schedule;
      if (!Array.isArray(schedule) || schedule.length === 0) {
        res.status(400).json({ error: 'Valid schedule is required for Emcee Script.' });
        return;
      }
      res.json(await runEmceeScript(input, schedule));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/invite', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const tone = String(req.body?.tone || 'fun');
      const language = String(req.body?.language || 'English') as VolunteerLanguage;
      if (!VALID_TONES.has(tone)) {
        res.status(400).json({ error: 'Tone must be fun, formal, or hype.' });
        return;
      }
      if (!VALID_LANGUAGES.has(language)) {
        res.status(400).json({ error: 'Language must be English, Hinglish, or Marathi.' });
        return;
      }
      res.json(await runInviteStudio(input, tone as 'fun' | 'formal' | 'hype', language));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/safety', async (req: Request, res: Response) => {
    try {
      const input = validateEventInput(req.body?.input);
      const schedule = req.body?.schedule;
      if (!Array.isArray(schedule) || schedule.length === 0) {
        res.status(400).json({ error: 'Valid schedule is required for Safety Pack.' });
        return;
      }
      res.json(await runSafetyPack(input, schedule));
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TeenTigada server listening on http://0.0.0.0:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start TeenTigada server:', err);
  process.exit(1);
});
