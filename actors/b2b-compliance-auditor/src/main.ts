import { Actor, log } from 'apify';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { auditCompanyCompliance, mapConcurrent } from '@signal-suite/core';

const PPE_EVENT_COMPLIANCE_AUDITED = 'domain-compliance-audited';
const DEFAULT_DOMAINS = ['https://cloudflare.com', 'https://linear.app', 'https://calendly.com'];

interface BatchInput {
  domains?: string[];
  concurrency?: number;
  onlyAccessible?: boolean;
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
  const rawDomains =
    Array.isArray(input.domains) && input.domains.length > 0 ? input.domains : DEFAULT_DOMAINS;

  const uniqueDomains = Array.from(new Set(rawDomains.map((d) => d.trim()).filter(Boolean)));
  const concurrency = Math.min(Math.max(input.concurrency ?? 10, 1), 25);
  const onlyAccessible = input.onlyAccessible ?? true;

  log.info(
    `Auditing ${uniqueDomains.length} domain(s) for SOC 2, Trust Centers, and security with concurrency=${concurrency}`
  );

  let limitReached = false;

  await mapConcurrent(uniqueDomains, concurrency, async (domain) => {
    if (limitReached) return;

    const result = await auditCompanyCompliance(domain);
    if (onlyAccessible && !result.accessible) {
      log.warning(`Skipping unreachable domain: ${domain} (${result.error ?? 'unreachable'})`);
      return;
    }

    await Actor.pushData(result);
    if (result.accessible) {
      const hitCap = await chargeSafely(PPE_EVENT_COMPLIANCE_AUDITED, 1);
      if (hitCap) {
        log.warning('User max Pay-Per-Event spending cap reached; stopping remaining queue.');
        limitReached = true;
      }
    }
  });

  log.info('Batch compliance and security audit finished successfully.');
}

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'b2b-security-compliance-auditor',
    version: '1.0.0',
  });

  server.tool(
    'audit_company_compliance',
    'Audit a company website for SOC 2 Type II, ISO 27001, HIPAA certs, Trust Center portals (Vanta, Drata, SafeBase), and RFC 9116 security.txt policies.',
    {
      domain: z.string().describe('Company domain or website URL, e.g. "https://linear.app" or "cloudflare.com"'),
    },
    async ({ domain }) => {
      const audit = await auditCompanyCompliance(domain);
      if (audit.accessible) {
        await chargeSafely(PPE_EVENT_COMPLIANCE_AUDITED, 1);
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(audit, null, 2) }],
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
      actor: 'b2b-security-compliance-auditor',
      mode: 'STANDBY',
      endpoints: {
        audit: 'POST /api/audit { "domain": "linear.app" }',
        mcp: 'POST /mcp (Streamable HTTP MCP)',
      },
    });
  });

  app.post('/api/audit', async (req: Request, res: Response) => {
    const domain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    if (!domain) {
      res.status(400).json({ error: 'Provide "domain" string in JSON body.' });
      return;
    }
    const audit = await auditCompanyCompliance(domain);
    if (audit.accessible) {
      await chargeSafely(PPE_EVENT_COMPLIANCE_AUDITED, 1);
    }
    res.json(audit);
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

  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4325);
  app.listen(port, () => {
    log.info(`B2B Security & Compliance Auditor Standby + MCP server listening on port ${port}`);
  });
}

await Actor.init();
if (Actor.getEnv().metaOrigin === 'STANDBY' || process.env.APIFY_META_ORIGIN === 'STANDBY') {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
