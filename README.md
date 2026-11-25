# B2B Signal Suite (`b2b-signal-suite`)

A multi-channel B2B recurring-revenue portfolio engineered to clear **$500+/month net** across:
1. **4 Monetized Apify Store Actors** (Pay-Per-Event + Native Streamable HTTP `/mcp` Standby Servers)
2. **1 Unified Cloudflare Worker Direct API ($29/mo via Polar.sh MoR or Stripe)** with interactive sandbox, 5 programmatic SEO landing pages, `/welcome` onboarding, `/openapi.json`, and `/llms.txt`
3. **1 Standalone `npx` MCP Server Package (`packages/mcp-server`)** for organic discovery across Claude Desktop, Cursor, Windsurf, Smithery, and Glama
4. **Importable Distribution Funnels (`distribution/`)** — 3 validated n8n workflow JSONs, Clay.com HTTP column + AI cold-email prompt templates, and community launch copy

---

## Monorepo Architecture
- `packages/core` — Shared zero-browser TypeScript engines (`enrichSmbDomain`, `fetchCompanyHiringSignals`, `analyzePricingPage`, `diffPricingSnapshots`, `auditAiSearchReadiness`, SSRF-hardened HTTP client).
- `packages/mcp-server` — Standalone `signalfoundry-mcp` stdio MCP package + `server.json` Official MCP Registry manifest.
- `actors/smb-lead-enricher` — **Product #1 (Anchor):** SMB Ad-Pixel, Booking Tech & Contact Enricher (`domain-enriched` PPE event).
- `actors/ats-hiring-signals` — **Product #2:** Multi-ATS Job-Post Tech Stack & Hiring-Signal Feed across Greenhouse, Lever, Ashby & Workable (`company-board-analyzed` PPE event).
- `actors/saas-pricing-monitor` — **Product #3:** Stateful SaaS Pricing Extractor & Plan-Diff Monitor (`pricing-page-analyzed` PPE event).
- `actors/ai-seo-llms-auditor` — **Product #4:** AI-Search (GEO), AI Crawler `robots.txt` & `llms.txt` Auditor + Draft Generator (`site-ai-audited` PPE event).
- `apps/direct-api` — Cloudflare Worker REST API + Polar/Stripe webhooks + 5 SEO pages + `/welcome` onboarding.
- `distribution/` — Importable n8n workflows, Clay recipes, and Apify/community launch pack.
- `scripts/` — `launch.mjs` (`--check` / `--deploy`) and `health-monitor.mjs` live synthetic monitor.

---

## Commands
```bash
npm run build        # Compile all 4 Actors, Direct API Worker, and standalone MCP package
npm run typecheck    # Strict TypeScript check across entire monorepo
npm test             # Offline unit, security (SSRF), and Polar/Stripe webhook tests
npm run test:live    # Live network smoke tests across all 4 extraction engines
npm run monitor      # Live synthetic health monitor across all 4 products + 4 ATS platforms
npm run preflight    # Check account/CLI readiness before deployment
npm run deploy:all   # Build, test, push all 4 Actors to Apify, and deploy Cloudflare Worker
```

See **[OWNER_ACTION_ITEMS.md](./OWNER_ACTION_ITEMS.md)** for the exact human login/KYC steps to go live.
