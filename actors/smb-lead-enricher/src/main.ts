import { Actor, log } from 'apify';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { enrichSmbDomain, mapConcurrent } from '@signal-suite/core';

const PPE_EVENT_DOMAIN_ENRICHED = 'domain-enriched';

interface BatchInput {
  domains?: string[];
  maxInternalPages?: number;
  concurrency?: number;
  onlyReachable?: boolean;
}

async function chargeSafely(eventName: string, count = 1): Promise<boolean> {
  try {
    const res = await Actor.charge({ eventName, count });
    return Boolean(res?.eventChargeLimitReached);
  } catch (err: unknown) {
    // Graceful no-op locally or if PPE event isn't toggled yet in Console
    log.debug(`PPE charge skipped/non-fatal: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}

async function runBatchMode(): Promise<void> {
  const input = (await Actor.getInput<BatchInput>()) ?? {};
  const rawDomains = Array.isArray(input.domains) && input.domains.length > 0
    ? input.domains
    : ['calendly.com', 'getjobber.com'];

  const uniqueDomains = Array.from(
    new Set(rawDomains.map((d) => d.trim()).filter(Boolean))
  );
  const maxInternalPages = input.maxInternalPages ?? 2;
  const concurrency = Math.min(Math.max(input.concurrency ?? 8, 1), 25);
  const onlyReachable = input.onlyReachable ?? true;

  log.info(`Enriching ${uniqueDomains.length} domain(s) with concurrency=${concurrency}`);

  let limitReached = false;

  await mapConcurrent(uniqueDomains, concurrency, async (domain) => {
    if (limitReached) return;

    const result = await enrichSmbDomain(domain, { maxInternalPages });
    if (onlyReachable && !result.reachable) {
      log.warning(`Skipping unreachable domain: ${domain} (${result.error ?? 'unreachable'})`);
      return;
    }

    await Actor.pushData(result);
    if (result.reachable) {
      const hitCap = await chargeSafely(PPE_EVENT_DOMAIN_ENRICHED, 1);
      if (hitCap) {
        log.warning('User max Pay-Per-Event spending cap reached; stopping remaining queue.');
        limitReached = true;
      }
    }
  });

  log.info('Batch enrichment completed.');
}

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'smb-lead-pixel-tech-enricher',
    version: '1.0.0',
  });

  server.tool(
    'enrich_smb_domain',
    'Enrich a business domain with Meta/Google/TikTok ad pixels, booking/CRM/chat stack (ServiceTitan, Jobber, Mindbody, Calendly, GoHighLevel, Podium), verified emails, phones, and cold-email pitch angles.',
    {
      domain: z.string().describe('Target domain or URL (e.g., "acmeplumbing.com")'),
      maxInternalPages: z.number().int().min(0).max(4).default(2),
    },
    async ({ domain, maxInternalPages }) => {
      const result = await enrichSmbDomain(domain, { maxInternalPages });
      if (result.reachable) {
        await chargeSafely(PPE_EVENT_DOMAIN_ENRICHED, 1);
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
      actor: 'smb-lead-pixel-tech-enricher',
      mode: 'STANDBY',
      endpoints: {
        enrich: 'POST /api/enrich { "domain": "example.com" }',
        mcp: 'POST /mcp (Streamable HTTP MCP)',
      },
    });
  });

  app.post('/api/enrich', async (req: Request, res: Response) => {
    const domain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    if (!domain) {
      res.status(400).json({ error: 'Provide "domain" string in JSON body.' });
      return;
    }
    const result = await enrichSmbDomain(domain, {
      maxInternalPages: Number(req.body?.maxInternalPages ?? 2),
    });
    if (result.reachable) {
      await chargeSafely(PPE_EVENT_DOMAIN_ENRICHED, 1);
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

  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4321);
  app.listen(port, () => {
    log.info(`Standby REST + MCP server listening on port ${port}`);
  });
}

await Actor.init();
if (Actor.getEnv().metaOrigin === 'STANDBY' || process.env.APIFY_META_ORIGIN === 'STANDBY') {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
