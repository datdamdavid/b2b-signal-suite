import { Actor, log } from 'apify';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { auditAiSearchReadiness, mapConcurrent } from '@signal-suite/core';

const PPE_EVENT_SITE_AI_AUDITED = 'site-ai-audited';
const DEFAULT_URLS = ['https://cloudflare.com', 'https://calendly.com'];

interface BatchInput {
  urls?: string[];
  concurrency?: number;
  onlyReachable?: boolean;
  generateDraft?: boolean;
}

async function chargeSafely(eventName: string, count = 1): Promise<boolean> {
  try {
    const res = await Actor.charge({ eventName, count });
    return Boolean(res?.eventChargeLimitReached);
  } catch (err: unknown) {
    // Graceful no-op locally or if the PPE event isn't toggled yet in Console
    log.debug(`PPE charge skipped/non-fatal: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}

async function runBatchMode(): Promise<void> {
  const input = (await Actor.getInput<BatchInput>()) ?? {};
  const rawUrls =
    Array.isArray(input.urls) && input.urls.length > 0 ? input.urls : DEFAULT_URLS;

  const uniqueUrls = Array.from(new Set(rawUrls.map((url) => url.trim()).filter(Boolean)));
  const concurrency = Math.min(Math.max(input.concurrency ?? 8, 1), 25);
  const onlyReachable = input.onlyReachable ?? true;
  const generateDraft = input.generateDraft ?? true;

  log.info(
    `Auditing ${uniqueUrls.length} URL(s) for AI search readiness with concurrency=${concurrency}`
  );

  let limitReached = false;

  await mapConcurrent(uniqueUrls, concurrency, async (url) => {
    if (limitReached) return;

    const result = await auditAiSearchReadiness(url, { generateDraft });
    if (onlyReachable && !result.reachable) {
      log.warning(`Skipping unreachable URL: ${url} (${result.error ?? 'unreachable'})`);
      return;
    }

    await Actor.pushData(result);
    if (result.reachable) {
      const hitCap = await chargeSafely(PPE_EVENT_SITE_AI_AUDITED, 1);
      if (hitCap) {
        log.warning('User max Pay-Per-Event spending cap reached; stopping remaining queue.');
        limitReached = true;
      }
    }
  });

  log.info('Batch AI SEO audit completed.');
}

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'ai-seo-llms-txt-geo-auditor',
    version: '1.0.0',
  });

  server.tool(
    'audit_ai_search_readiness',
    'Audit a website for AI search (GEO) readiness: /llms.txt and /llms-full.txt, AI crawler robots.txt policies (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended, CCBot), JSON-LD, Open Graph, sitemap.xml, a 0-100 readiness score, agency pitch angles, and a suggested llms.txt draft.',
    {
      url: z
        .string()
        .describe('Website URL or bare domain (e.g., "https://cloudflare.com" or "calendly.com")'),
      generateDraft: z
        .boolean()
        .default(true)
        .describe('Generate a suggested llms.txt markdown draft from discovered pages.'),
    },
    async ({ url, generateDraft }) => {
      const result = await auditAiSearchReadiness(url, { generateDraft });
      if (result.reachable) {
        await chargeSafely(PPE_EVENT_SITE_AI_AUDITED, 1);
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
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
      actor: 'ai-seo-llms-txt-geo-auditor',
      mode: 'STANDBY',
      endpoints: {
        audit: 'POST /api/audit { "url": "https://example.com" }',
        mcp: 'POST /mcp (Streamable HTTP MCP)',
      },
    });
  });

  app.post('/api/audit', async (req: Request, res: Response) => {
    const url = typeof req.body?.url === 'string' ? req.body.url : '';
    if (!url) {
      res.status(400).json({ error: 'Provide "url" string in JSON body.' });
      return;
    }
    const generateDraft =
      req.body?.generateDraft === undefined ? true : Boolean(req.body.generateDraft);
    const result = await auditAiSearchReadiness(url, { generateDraft });
    if (result.reachable) {
      await chargeSafely(PPE_EVENT_SITE_AI_AUDITED, 1);
    }
    res.json(result);
  });

  app.all('/mcp', async (req: Request, res: Response) => {
    try {
      const server = createMcpServer();
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });
      res.on('close', () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err: unknown) {
      log.error(`MCP error: ${err instanceof Error ? err.message : String(err)}`);
      if (!res.headersSent) res.status(500).json({ error: 'MCP request failed' });
    }
  });

  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4323);
  app.listen(port, () => {
    log.info(`AI SEO LLMs.txt GEO Auditor Standby + MCP server listening on port ${port}`);
  });
}

await Actor.init();
if (Actor.getEnv().metaOrigin === 'STANDBY' || process.env.APIFY_META_ORIGIN === 'STANDBY') {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
