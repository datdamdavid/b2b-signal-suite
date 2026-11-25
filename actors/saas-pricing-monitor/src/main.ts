import { Actor, log } from 'apify';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  analyzePricingPage,
  diffPricingSnapshots,
  mapConcurrent,
  type PricingPageSnapshot,
} from '@signal-suite/core';

const PPE_EVENT_PRICING_ANALYZED = 'pricing-page-analyzed';

interface BatchInput {
  pricingUrls?: string[];
  stateStoreName?: string;
  onlyEmitChanges?: boolean;
  webhookUrl?: string;
}

function storeKeyForUrl(url: string): string {
  return url
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[^a-z0-9._-]/g, '_')
    .slice(0, 120);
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
  const urls =
    Array.isArray(input.pricingUrls) && input.pricingUrls.length > 0
      ? input.pricingUrls
      : ['https://linear.app/pricing'];

  const kvStore = await Actor.openKeyValueStore(input.stateStoreName || 'saas-pricing-snapshots');
  const onlyEmitChanges = input.onlyEmitChanges ?? false;
  let capHit = false;

  await mapConcurrent(urls, 4, async (url) => {
    if (capHit) return;

    const current = await analyzePricingPage(url);
    if (!current.reachable) {
      log.warning(`Pricing page unreachable: ${url} (${current.error ?? 'error'})`);
      return;
    }

    const key = storeKeyForUrl(current.url);
    const previous = await kvStore.getValue<PricingPageSnapshot>(key);
    const report = diffPricingSnapshots(previous, current);

    await kvStore.setValue(key, current);

    if (report.changed && input.webhookUrl) {
      try {
        await fetch(input.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `Pricing change detected on ${current.domain}: ${report.events.map((e) => e.summary).join('; ')}`,
            report,
          }),
        });
      } catch (err: unknown) {
        log.warning(`Webhook delivery failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    if (!onlyEmitChanges || report.changed) {
      await Actor.pushData(report);
    }

    const hit = await chargeSafely(PPE_EVENT_PRICING_ANALYZED, 1);
    if (hit) capHit = true;
  });
}

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'saas-pricing-tier-diff-monitor',
    version: '1.0.0',
  });

  server.tool(
    'analyze_saas_pricing_page',
    'Extract structured SaaS pricing plans, monthly/annual prices, billing models (per-seat, flat, usage, enterprise), free-tier availability, and feature lists from any pricing URL.',
    {
      url: z.string().url().describe('Full URL of the SaaS pricing page'),
    },
    async ({ url }) => {
      const snapshot = await analyzePricingPage(url);
      if (snapshot.reachable) {
        await chargeSafely(PPE_EVENT_PRICING_ANALYZED, 1);
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(snapshot, null, 2) }],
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
      actor: 'saas-pricing-tier-diff-monitor',
      mode: 'STANDBY',
      endpoints: {
        pricing: 'POST /api/pricing { "url": "https://linear.app/pricing" }',
        mcp: 'POST /mcp (Streamable HTTP MCP)',
      },
    });
  });

  app.post('/api/pricing', async (req: Request, res: Response) => {
    const url = typeof req.body?.url === 'string' ? req.body.url : '';
    if (!url) {
      res.status(400).json({ error: 'Provide "url" string in JSON body.' });
      return;
    }
    const snapshot = await analyzePricingPage(url);
    if (snapshot.reachable) {
      await chargeSafely(PPE_EVENT_PRICING_ANALYZED, 1);
    }
    res.json(snapshot);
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

  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4323);
  app.listen(port, () => {
    log.info(`SaaS Pricing Monitor Standby + MCP server listening on port ${port}`);
  });
}

await Actor.init();
if (Actor.getEnv().metaOrigin === 'STANDBY' || process.env.APIFY_META_ORIGIN === 'STANDBY') {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
