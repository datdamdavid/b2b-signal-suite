#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const DEFAULT_API_URL = 'https://signal-suite-api.signalfoundry-labs.workers.dev';
const DEFAULT_UPGRADE_URL = 'https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ';
const REQUEST_TIMEOUT_MS = 60_000;

const API_URL = (process.env.SIGNALFOUNDRY_API_URL?.trim() || DEFAULT_API_URL).replace(/\/+$/, '');
const API_KEY = process.env.SIGNALFOUNDRY_API_KEY?.trim() ?? '';
const UPGRADE_URL = process.env.SIGNALFOUNDRY_UPGRADE_URL?.trim() || DEFAULT_UPGRADE_URL;

interface TextContent {
  type: 'text';
  text: string;
}

interface ToolResult {
  [key: string]: unknown;
  content: TextContent[];
  isError?: boolean;
}

interface ApiResponse {
  ok: boolean;
  status: number;
  data: unknown;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function stringify(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

function textResult(value: unknown, extraText?: string, isError = false): ToolResult {
  const text = stringify(value);
  const result: ToolResult = {
    content: [{ type: 'text', text: extraText ? `${text}\n\n${extraText}` : text }],
  };
  if (isError) result.isError = true;
  return result;
}

function setupInstructions(): ToolResult {
  return {
    content: [
      {
        type: 'text',
        text: [
          'SIGNALFOUNDRY_API_KEY is not set.',
          '',
          'This tool requires a SignalFoundry API key. Add it to the env block of your MCP client configuration:',
          '',
          '{',
          '  "env": {',
          '    "SIGNALFOUNDRY_API_KEY": "your_polar_license_key"',
          '  }',
          '}',
          '',
          `Get a key with 25,000 monthly credits across all endpoints: ${UPGRADE_URL}`,
          '',
          `Optional: set SIGNALFOUNDRY_API_URL if you use a custom deployment. Current API URL: ${API_URL}`,
        ].join('\n'),
      },
    ],
  };
}

function numberProperty(value: unknown, key: string): number | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = (value as Record<string, unknown>)[key];
  return typeof candidate === 'number' && Number.isFinite(candidate) ? candidate : null;
}

function demoNote(data: unknown): string {
  const remaining = numberProperty(data, 'demoRemainingThisHour');
  const quotaLine =
    remaining === null
      ? ''
      : `Free demo quota remaining this hour: ${remaining} request(s).\n`;
  return [
    '---',
    'Free demo mode: SIGNALFOUNDRY_API_KEY was not provided, so this request used the rate-limited /v1/demo/enrich sandbox.',
    quotaLine.trim(),
    `Upgrade for 25,000 monthly credits and full API access: ${UPGRADE_URL}`,
    'Set SIGNALFOUNDRY_API_KEY in your MCP client configuration to unlock all paid tools.',
  ]
    .filter((line) => line.length > 0)
    .join('\n');
}

async function request(
  path: string,
  method: 'GET' | 'POST',
  body?: Record<string, unknown>
): Promise<ApiResponse> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (API_KEY) headers['X-API-Key'] = API_KEY;

  let payload: string | undefined;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: payload,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const raw = await response.text();
    let data: unknown = raw;
    try {
      data = JSON.parse(raw) as unknown;
    } catch {
      data = raw;
    }
    return { ok: response.ok, status: response.status, data };
  } catch (error: unknown) {
    return {
      ok: false,
      status: 0,
      data: { error: `Request to ${API_URL}${path} failed: ${errorMessage(error)}` },
    };
  }
}

function apiResult(response: ApiResponse): ToolResult {
  if (response.ok) return textResult(response.data);
  return textResult(response.data, `HTTP ${response.status}`, true);
}

const server = new McpServer({
  name: 'signalfoundry-mcp',
  version: '1.0.0',
});

server.tool(
  'enrich_smb_domain',
  'Enrich an SMB domain with ad pixels, booking and CRM tech stack, verified contacts, and cold-email pitch angles. Uses the free demo endpoint when SIGNALFOUNDRY_API_KEY is not set.',
  {
    domain: z.string().min(1).describe('Target domain or URL, for example "acmeplumbing.com".'),
    maxInternalPages: z
      .number()
      .int()
      .min(0)
      .max(4)
      .default(2)
      .describe('Number of internal pages to crawl (0-4). The free demo endpoint always crawls 1 page.'),
  },
  async ({ domain, maxInternalPages }) => {
    if (!API_KEY) {
      const response = await request('/v1/demo/enrich', 'POST', { domain });
      return textResult(
        response.data,
        demoNote(response.data),
        !response.ok
      );
    }

    const body: Record<string, unknown> = { domain, maxInternalPages };
    const response = await request('/v1/enrich/domain', 'POST', body);
    return apiResult(response);
  }
);

server.tool(
  'get_company_hiring_signals',
  'Extract live tech stack, salary bands, and buying signals from Greenhouse, Lever, Ashby, or Workable job boards.',
  {
    target: z
      .string()
      .min(1)
      .describe('ATS board URL or shorthand, for example "ashby:linear", "greenhouse:acme", or a full board URL.'),
    keywords: z.array(z.string()).optional().describe('Optional keywords used to filter job titles and descriptions.'),
    techFilter: z.array(z.string()).optional().describe('Optional technology names to focus on, such as "Snowflake" or "dbt".'),
    remoteOnly: z.boolean().optional().describe('Only include remote roles when true.'),
    postedWithinDays: z
      .number()
      .int()
      .positive()
      .optional()
      .describe('Only include roles posted within this many days.'),
  },
  async ({ target, keywords, techFilter, remoteOnly, postedWithinDays }) => {
    if (!API_KEY) return setupInstructions();

    const body: Record<string, unknown> = { target };
    if (keywords !== undefined) body.keywords = keywords;
    if (techFilter !== undefined) body.techFilter = techFilter;
    if (remoteOnly !== undefined) body.remoteOnly = remoteOnly;
    if (postedWithinDays !== undefined) body.postedWithinDays = postedWithinDays;

    const response = await request('/v1/signals/hiring', 'POST', body);
    return apiResult(response);
  }
);

server.tool(
  'monitor_saas_pricing',
  'Extract structured SaaS pricing tiers from a pricing page and compute plan-level diffs against the saved or supplied snapshot.',
  {
    url: z.string().url().describe('Pricing page URL, for example "https://linear.app/pricing".'),
  },
  async ({ url }) => {
    if (!API_KEY) return setupInstructions();

    const response = await request('/v1/monitor/pricing', 'POST', { url });
    return apiResult(response);
  }
);

server.tool(
  'audit_ai_search_readiness',
  'Audit one or more domains for AI-search (GEO) readiness, AI crawler robots.txt rules, llms.txt presence, and generate a suggested llms.txt draft.',
  {
    url: z.string().url().optional().describe('Single URL to audit, for example "https://cloudflare.com".'),
    urls: z.array(z.string().url()).max(10).optional().describe('Batch of up to 10 URLs to audit.'),
    generateDraft: z
      .boolean()
      .default(true)
      .describe('Generate a ready-to-deploy suggested llms.txt draft when true.'),
  },
  async ({ url, urls, generateDraft }) => {
    if (!API_KEY) return setupInstructions();

    if (!url && (!urls || urls.length === 0)) {
      return textResult(
        { error: 'Provide "url" (string) or "urls" (string[], max 10).' },
        undefined,
        true
      );
    }

    const body: Record<string, unknown> = { generateDraft };
    if (url) body.url = url;
    if (urls && urls.length > 0) body.urls = urls;

    const response = await request('/v1/audit/ai-readiness', 'POST', body);
    return apiResult(response);
  }
);

server.tool(
  'audit_company_compliance',
  'Audit a company website for SOC 2 Type II, ISO 27001, HIPAA certs, Trust Center portals (Vanta, Drata, SafeBase), and RFC 9116 security.txt policies.',
  {
    domain: z.string().min(1).describe('Company domain or website URL, e.g. "linear.app" or "https://cloudflare.com".'),
  },
  async ({ domain }) => {
    if (!API_KEY) return setupInstructions();
    const response = await request('/v1/audit/compliance', 'POST', { domain });
    return apiResult(response);
  }
);

server.tool(
  'check_api_credit_usage',
  'Inspect the active API key status, current billing period, monthly quota, used credits, and remaining credits.',
  {},
  async () => {
    if (!API_KEY) return setupInstructions();

    const response = await request('/v1/account/usage', 'GET');
    return apiResult(response);
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
