import express, { type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import {
  enrichSmbDomain,
  fetchCompanyHiringSignals,
  analyzePricingPage,
  auditAiSearchReadiness,
} from '../../core/src/index.js';

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const LICENSE_KEY = (process.env.SIGNALFOUNDRY_LICENSE_KEY || process.env.LICENSE_KEY || '').trim();
const UPGRADE_URL = 'https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ';

let freeDailyRequestsUsed = 0;
const FREE_DAILY_LIMIT = 50;
let lastResetDay = new Date().getUTCDate();

function checkDailyReset() {
  const currentDay = new Date().getUTCDate();
  if (currentDay !== lastResetDay) {
    freeDailyRequestsUsed = 0;
    lastResetDay = currentDay;
  }
}

function licenseMiddleware(req: Request, res: Response, next: NextFunction) {
  checkDailyReset();
  const authHeader = (req.headers['x-api-key'] || req.headers['authorization'] || '').toString().replace(/^Bearer\s+/i, '').trim();
  const effectiveKey = authHeader || LICENSE_KEY;

  if (effectiveKey && (effectiveKey.startsWith('SF') || effectiveKey.length >= 16)) {
    // Valid paid license key format
    return next();
  }

  // Free Community Evaluation Mode
  if (freeDailyRequestsUsed >= FREE_DAILY_LIMIT) {
    return res.status(402).json({
      error: 'Daily evaluation limit reached (50 requests/day).',
      message: 'Please configure a valid SIGNALFOUNDRY_LICENSE_KEY or upgrade to Pro to unlock unlimited local self-hosted extraction.',
      upgradeUrl: UPGRADE_URL,
    });
  }

  freeDailyRequestsUsed++;
  res.setHeader('X-SignalFoundry-License', 'Community-Evaluation');
  res.setHeader('X-SignalFoundry-Daily-Remaining', String(FREE_DAILY_LIMIT - freeDailyRequestsUsed));
  next();
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    version: '1.0.0',
    mode: LICENSE_KEY ? 'licensed_enterprise' : 'community_evaluation',
    freeDailyRemaining: Math.max(0, FREE_DAILY_LIMIT - freeDailyRequestsUsed),
    timestamp: new Date().toISOString(),
  });
});

app.post('/v1/enrich/domain', licenseMiddleware, async (req: Request, res: Response) => {
  const schema = z.object({
    domain: z.string().min(1),
    maxInternalPages: z.number().int().min(0).max(4).default(2),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', details: parsed.error.issues });
  }

  try {
    const result = await enrichSmbDomain(parsed.data.domain, {
      maxInternalPages: parsed.data.maxInternalPages,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/v1/signals/hiring', licenseMiddleware, async (req: Request, res: Response) => {
  const schema = z.object({
    target: z.string().min(1),
    keywords: z.array(z.string()).optional(),
    remoteOnly: z.boolean().optional(),
    postedWithinDays: z.number().int().positive().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', details: parsed.error.issues });
  }

  try {
    const result = await fetchCompanyHiringSignals(parsed.data.target, {
      keywords: parsed.data.keywords,
      remoteOnly: parsed.data.remoteOnly,
      postedWithinDays: parsed.data.postedWithinDays,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/v1/monitor/pricing', licenseMiddleware, async (req: Request, res: Response) => {
  const schema = z.object({
    url: z.string().url(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', details: parsed.error.issues });
  }

  try {
    const result = await analyzePricingPage(parsed.data.url);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/v1/audit/ai-readiness', licenseMiddleware, async (req: Request, res: Response) => {
  const schema = z.object({
    url: z.string().url(),
    generateDraft: z.boolean().default(true),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', details: parsed.error.issues });
  }

  try {
    const result = await auditAiSearchReadiness(parsed.data.url, {
      generateDraft: parsed.data.generateDraft,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`SignalFoundry Self-Hosted Engine running on http://${HOST}:${PORT}`);
  console.log(`License Mode: ${LICENSE_KEY ? 'Licensed (Unlimited)' : 'Community Evaluation (50 req/day)'}`);
});
