export function buildOpenApiSpec(baseUrl: string, brandName: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: `${brandName} — B2B Lead, Hiring & SaaS Pricing Intelligence API`,
      version: '1.0.0',
      description:
        'Unified REST API for Clay, n8n, Make, and AI SDR workflows: enrich SMB domains with ad pixels & booking tech stacks, extract live ATS hiring/tech intent signals, and monitor competitor SaaS pricing diffs.',
    },
    servers: [{ url: baseUrl }],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
        },
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
        },
      },
    },
    security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
    paths: {
      '/v1/enrich/domain': {
        post: {
          operationId: 'enrichSmbDomain',
          summary: 'Enrich SMB domain(s) with ad pixels, booking stack, contacts & pitch angles',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    domain: { type: 'string', description: 'Single domain or URL' },
                    domains: {
                      type: 'array',
                      items: { type: 'string' },
                      maxItems: 10,
                      description: 'Batch of up to 10 domains',
                    },
                    maxInternalPages: { type: 'integer', default: 2, minimum: 0, maximum: 4 },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Enriched domain signal payload' },
          },
        },
      },
      '/v1/signals/hiring': {
        post: {
          operationId: 'getCompanyHiringSignals',
          summary: 'Extract live tech stack, salary & buying signals from Greenhouse, Lever, Ashby, or Workable',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['target'],
                  properties: {
                    target: {
                      type: 'string',
                      example: 'ashby:linear',
                      description: 'ATS board URL or shorthand (greenhouse:<slug>, lever:<slug>, ashby:<slug>, workable:<slug>)',
                    },
                    keywords: { type: 'array', items: { type: 'string' } },
                    techFilter: { type: 'array', items: { type: 'string' } },
                    remoteOnly: { type: 'boolean', default: false },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Company hiring summary and normalized job list' },
          },
        },
      },
      '/v1/monitor/pricing': {
        post: {
          operationId: 'monitorSaasPricing',
          summary: 'Extract SaaS pricing tiers and compute plan-level diffs against saved or supplied snapshot',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['url'],
                  properties: {
                    url: { type: 'string', example: 'https://linear.app/pricing' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Structured pricing snapshot and diff events' },
          },
        },
      },
      '/v1/audit/ai-readiness': {
        post: {
          operationId: 'auditAiSearchReadiness',
          summary: 'Audit domain(s) for AI-search (GEO) readiness, AI crawler robots.txt rules, llms.txt & auto-generate suggested llms.txt',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    url: { type: 'string', example: 'https://cloudflare.com' },
                    urls: { type: 'array', items: { type: 'string' }, maxItems: 10 },
                    generateDraft: { type: 'boolean', default: true },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'AI SEO audit score, bot policies, pitch angles & suggested llms.txt' },
          },
        },
      },
      '/v1/audit/compliance': {
        post: {
          operationId: 'auditCompanyCompliance',
          summary: 'Audit company website for SOC 2, ISO 27001, HIPAA certs, Trust Centers & security.txt',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    domain: { type: 'string', description: 'Company domain or website URL' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Compliance badges, Trust Center details, security.txt & compliance gaps' },
          },
        },
      },
      '/v1/validate/email': {
        post: {
          operationId: 'validateEmailDeliverability',
          summary: 'Validate email syntax, check 5,000+ disposable domains, verify Cloudflare DoH MX records, detect typos, and score deliverability',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    email: { type: 'string', example: 'alex@company.com' },
                    emails: {
                      type: 'array',
                      items: { type: 'string' },
                      maxItems: 20,
                      description: 'Batch of up to 20 emails',
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Email deliverability, DoH MX records, and quality score payload' },
          },
        },
      },
      '/v1/account/usage': {
        get: {
          operationId: 'getAccountUsage',
          summary: 'Inspect active API key status and remaining monthly credit quota',
          responses: {
            '200': { description: 'Current billing period credit consumption' },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl: string, brandName: string, priceUsd: string): string {
  return `# ${brandName}

> Real-time B2B sales, hiring, AI-SEO, compliance, email verification, and SaaS pricing intelligence API built for Clay, n8n, Make.com, and autonomous AI agents.

## Capabilities & Endpoints
- \`POST ${baseUrl}/v1/enrich/domain\`: Enriches local/SMB business domains with Meta/Google/TikTok ad pixels, vertical booking/POS stack (ServiceTitan, Jobber, Mindbody, Toast, Calendly, GoHighLevel, Podium), verified emails, phones, and cold-email pitch angles.
- \`POST ${baseUrl}/v1/signals/hiring\`: Extracts company tech stacks (Snowflake, dbt, OpenAI, SOC 2, Salesforce, Clay), salary bands, and hiring velocity from Greenhouse, Lever, Ashby, and Workable boards.
- \`POST ${baseUrl}/v1/monitor/pricing\`: Parses SaaS pricing pages into structured plan JSON and detects price/tier diffs over time.
- \`POST ${baseUrl}/v1/audit/ai-readiness\`: Audits AI crawler policies (GPTBot, ClaudeBot, PerplexityBot), \`/llms.txt\`, JSON-LD, and auto-generates a ready-to-deploy \`llms.txt\` draft.
- \`POST ${baseUrl}/v1/audit/compliance\`: Audits company websites for SOC 2 Type II, ISO 27001, HIPAA certs, Trust Centers (Vanta, Drata, SafeBase), and RFC 9116 security.txt policies.
- \`POST ${baseUrl}/v1/validate/email\`: Validates email syntax, checks 5,000+ disposable domains, verifies Cloudflare DoH MX records, detects typos, and scores deliverability.
- \`GET ${baseUrl}/v1/account/usage\`: Returns active subscription status and remaining monthly credits.

## Autonomous Agent Micropayments (HTTP 402 / x402 — No Signup Required)
- Discovery Manifest: ${baseUrl}/.well-known/x402.json
- Any unauthenticated call to a paid \`/v1/*\` endpoint returns \`HTTP 402 Payment Required\` with an x402-compatible JSON payment challenge.
- Per-Call Price: \`0.005 USDC\` (\`5000\` base units) on **Solana Mainnet** (\`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v\`).
- Treasury Address: \`FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX\`
- Instant Execution Flow:
  1. Send \`>= 0.005 USDC\` (per unit) on Solana Mainnet to \`FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX\`.
  2. Retry the \`/v1/*\` request with header \`X-Payment-Tx: <SOLANA_TX_SIGNATURE>\` (no API key required).
  3. The gateway verifies the USDC transfer on-chain (replay-protected) and fulfills the request immediately.

## Machine-Readable Schema
- OpenAPI 3.1 Spec: ${baseUrl}/openapi.json
- x402 Payment Manifest: ${baseUrl}/.well-known/x402.json

## Pricing & Prepaid USDC Packs
- Pay-Per-Call (x402): \`0.005 USDC\` per call via \`X-Payment-Tx\` header (zero signup).
- Starter Pack ($1 USDC): **1,000 API credits** — pay on-chain via ${baseUrl}/crypto-checkout or POST your tx signature to \`${baseUrl}/v1/billing/crypto/verify\` to mint an instant API key.
- Pro API Plan ($${priceUsd} USDC or card/month): **25,000 monthly credits** across all 6 endpoints (instant Polar.sh license key or Solana USDC via ${baseUrl}/crypto-checkout).
`;
}
