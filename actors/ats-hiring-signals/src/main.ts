import { Actor, log } from 'apify';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { fetchCompanyHiringSignals, mapConcurrent } from '@signal-suite/core';

const PPE_EVENT_BOARD_ANALYZED = 'company-board-analyzed';

interface BatchInput {
  targets?: string[];
  keywords?: string[];
  techFilter?: string[];
  postedWithinDays?: number;
  remoteOnly?: boolean;
  outputMode?: 'company_summary' | 'jobs';
}

async function chargeSafely(eventName: string, count = 1): Promise<boolean> {
  try {
    const res = await Actor.charge({ eventName, count });
    return Boolean(res?.eventChargeLimitReached);
  } catch (err: unknown) {
    log.debug(`PPE charge skipped/non-fatal: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}

async function runBatchMode(): Promise<void> {
  const input = (await Actor.getInput<BatchInput>()) ?? {};
  const targets =
    Array.isArray(input.targets) && input.targets.length > 0
      ? input.targets
      : ['https://jobs.ashbyhq.com/linear'];

  const outputMode = input.outputMode ?? 'company_summary';
  let capHit = false;

  await mapConcurrent(targets, 5, async (target) => {
    if (capHit) return;
    const summary = await fetchCompanyHiringSignals(target, {
      keywords: input.keywords,
      techFilter: input.techFilter,
      postedWithinDays: input.postedWithinDays,
      remoteOnly: input.remoteOnly,
    });

    if (summary.error) {
      log.warning(`Target failed (${target}): ${summary.error}`);
      return;
    }

    if (outputMode === 'jobs') {
      if (summary.jobs.length > 0) {
        await Actor.pushData(summary.jobs);
      }
    } else {
      await Actor.pushData(summary);
    }

    const hit = await chargeSafely(PPE_EVENT_BOARD_ANALYZED, 1);
    if (hit) capHit = true;
  });
}

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'ats-tech-hiring-intent-signals',
    version: '1.0.0',
  });

  server.tool(
    'analyze_company_hiring_signals',
    'Fetch live job postings, tech stack signals (Snowflake, dbt, AWS, SOC 2, OpenAI, Salesforce, Clay), salary ranges, and B2B buying intent from a Greenhouse, Lever, Ashby, or Workable board.',
    {
      target: z
        .string()
        .describe('Board URL or shorthand like "ashby:linear" or "greenhouse:cloudflare"'),
      keywords: z.array(z.string()).optional(),
      remoteOnly: z.boolean().default(false),
    },
    async ({ target, keywords, remoteOnly }) => {
      const summary = await fetchCompanyHiringSignals(target, {
        keywords,
        remoteOnly,
        maxJobsPerCompany: 50,
      });
      if (!summary.error) {
        await chargeSafely(PPE_EVENT_BOARD_ANALYZED, 1);
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }],
      };
    }
  );

  return server;
}

async function runStandbyMode(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req: Request, res: Response) => {
    if (req.headers['x-apify-container-server-readiness-probe']) {
      res.status(200).send('Readiness probe OK');
      return;
    }
    res.json({
      actor: 'ats-tech-hiring-intent-signals',
      mode: 'STANDBY',
      endpoints: {
        signals: 'POST /api/signals { "target": "ashby:linear" }',
        mcp: 'POST /mcp (Streamable HTTP MCP)',
      },
    });
  });

  app.post('/api/signals', async (req: Request, res: Response) => {
    const target = typeof req.body?.target === 'string' ? req.body.target : '';
    if (!target) {
      res.status(400).json({ error: 'Provide "target" string in JSON body.' });
      return;
    }
    const summary = await fetchCompanyHiringSignals(target, {
      keywords: req.body?.keywords,
      techFilter: req.body?.techFilter,
      postedWithinDays: req.body?.postedWithinDays,
      remoteOnly: Boolean(req.body?.remoteOnly),
    });
    if (!summary.error) {
      await chargeSafely(PPE_EVENT_BOARD_ANALYZED, 1);
    }
    res.json(summary);
  });

  app.all('/mcp', async (req: Request, res: Response) => {
    try {
      const server = createMcpServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on('close', () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'MCP request failed' });
    }
  });

  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4322);
  app.listen(port, () => {
    log.info(`ATS Hiring Signals Standby + MCP server listening on port ${port}`);
  });
}

await Actor.init();
if (Actor.getEnv().metaOrigin === 'STANDBY' || process.env.APIFY_META_ORIGIN === 'STANDBY') {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
