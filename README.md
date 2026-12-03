# SignalFoundry B2B Intelligence Suite (`b2b-signal-suite`)

[![CI & Live Monitor](https://github.com/datdamdavid/b2b-signal-suite/actions/workflows/ci-and-monitor.yml/badge.svg)](https://github.com/datdamdavid/b2b-signal-suite/actions/workflows/ci-and-monitor.yml)
[![npm version](https://img.shields.io/npm/v/signalfoundry-mcp.svg?color=blue&label=npm%20package)](https://www.npmjs.com/package/signalfoundry-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

A self-hosted and cloud-monetized B2B recurring-revenue intelligence suite engineered to generate **$500–$1,000+/month net** across three high-margin distribution channels:

1. **4 Monetized Apify Store Cloud Actors** (Pay-Per-Event + Native Streamable HTTP `/mcp` Standby Servers).
2. **1 Unified Cloudflare Worker Direct API ($29/mo via Polar.sh MoR / Stripe)** with interactive demo sandbox, 5 programmatic SEO landing pages, `/welcome` onboarding, `/openapi.json`, and `/llms.txt`.
3. **1 Standalone stdio MCP Package (`signalfoundry-mcp`)** on the npm registry for organic discovery in Claude Desktop, Cursor, Windsurf, OpenCode, and Glama.
4. **Importable Distribution Funnels (`distribution/`)** — 3 validated 1-click import n8n workflow templates, Clay.com HTTP column recipes, and community launch copy.

---

## Live Production Catalog

| Product | Surface / Endpoint | Model & Pricing | Status |
| :--- | :--- | :--- | :--- |
| **SMB Lead Pixel & Tech Enricher** | [apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher) | `$0.004` / domain PPE + `/mcp` | **LIVE (Public)** |
| **ATS Hiring Intent & Tech Scraper** | [apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals) | `$0.015` / board PPE + `/mcp` | **LIVE (Public)** |
| **SaaS Pricing Tier Diff Monitor** | [apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor) | `$0.020` / page PPE + `/mcp` | **LIVE (Public)** |
| **AI SEO & llms.txt GEO Auditor** | [apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor) | `$0.006` / site PPE + `/mcp` | **LIVE (Public)** |
| **B2B Security & Compliance Auditor** | [apify.com/signalfoundry-labs/b2b-security-compliance-auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor) | `$0.025` / audit PPE + `/mcp` | **LIVE (Public)** |
| **Unified Pro REST API** | [signal-suite-api.signalfoundry-labs.workers.dev](https://signal-suite-api.signalfoundry-labs.workers.dev) | `$29/mo` Polar.sh License Keys (~95% net) | **LIVE in Production** |
| **Official Polar Checkout** | [buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ](https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ) | Direct checkout & webhook | **LIVE in Production** |
| **Official MCP Package** | `npx -y signalfoundry-mcp` ([npm](https://www.npmjs.com/package/signalfoundry-mcp)) | Free demo -> Pro upgrade | **LIVE on npm** |
| **Growth & Outbound CLI** | `npx -y signalfoundry-cli` ([npm](https://www.npmjs.com/package/signalfoundry-cli)) | Terminal B2B intelligence | **BUILT & TESTED** |
| **Self-Hosted Docker Engine** | `packages/self-hosted-engine` | $49 one-off / $19/mo self-hosted | **DOCKER-READY** |
| **Curated B2B Data Drops** | `distribution/data-products/` | $49/drop or $79/mo data feeds | **AUTOMATED (CSV/JSON)** |
| **RapidAPI Hub Gateway** | [rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence](https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence) | Free 50/mo, Pro `$9/mo` | **LIVE (Public)** |
| **Apify Store Profile** | [apify.com/signalfoundry-labs](https://apify.com/signalfoundry-labs) | Pay-Per-Event Cloud Actors | **LIVE (Public)** |
| **Glama Integration** | [glama.ai](https://glama.ai) (via `glama.json` + GitHub App) | Verified maintainer ownership | **CONNECTED** |

---

## 30-Second Quickstart (Claude Desktop / Cursor MCP)

Run directly with zero installation:
```bash
npx -y signalfoundry-mcp
```

### Claude Desktop (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "SF_your_polar_key_here"
      }
    }
  }
}
```

### Cursor (`~/.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "SF_your_polar_key_here"
      }
    }
  }
}
```
*(Leave `SIGNALFOUNDRY_API_KEY` empty to test against the free rate-limited demo sandbox!)*

---

## 1-Click n8n Workflows (`distribution/n8n-workflows/`)

Import directly into any n8n canvas via **Workflow menu ➔ Import from URL**:

1. **Google Maps to Cold Email Signals:**
   `https://raw.githubusercontent.com/datdamdavid/b2b-signal-suite/main/distribution/n8n-workflows/google-maps-to-cold-email-signals.json`
2. **Multi-ATS Hiring Intent Alerts (Slack / CRM):**
   `https://raw.githubusercontent.com/datdamdavid/b2b-signal-suite/main/distribution/n8n-workflows/ats-hiring-intent-sdr-alerts.json`
3. **Competitor SaaS Pricing Diff Monitor:**
   `https://raw.githubusercontent.com/datdamdavid/b2b-signal-suite/main/distribution/n8n-workflows/competitor-saas-pricing-slack-monitor.json`

---

## Clay.com HTTP Column Recipe

Add an **HTTP API** column in Clay:
* **Method:** `POST`
* **URL:** `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/enrich/domain`
* **Headers:** `X-API-Key: YOUR_POLAR_KEY` (or omit for free sandbox)
* **Body:**
  ```json
  {
    "domain": "/Company Domain",
    "maxInternalPages": 2
  }
  ```

---

## Monorepo Architecture

```text
├── packages/
│   ├── core/                  # Zero-browser TypeScript extraction engines & SSRF firewall
│   └── mcp-server/            # Published npm stdio MCP server (signalfoundry-mcp)
├── actors/
│   ├── smb-lead-enricher/     # Apify Actor 1 (domain-enriched PPE, $0.004)
│   ├── ats-hiring-signals/    # Apify Actor 2 (company-board-analyzed PPE, $0.015)
│   ├── saas-pricing-monitor/  # Apify Actor 3 (pricing-page-analyzed PPE, $0.020)
│   └── ai-seo-llms-auditor/   # Apify Actor 4 (site-ai-audited PPE, $0.006)
├── apps/
│   └── direct-api/            # Cloudflare Worker ($29/mo Polar MoR, KV snapshots, OpenAPI)
├── distribution/
│   ├── n8n-workflows/         # 3 production n8n workflows with 1-click import guides
│   ├── clay-templates/        # Clay HTTP column recipes & AI icebreaker prompt formulas
│   └── launch-copy/           # Complete community launch posts (r/coldemail, r/n8n, IH, HN)
├── scripts/
│   ├── health-monitor.mjs     # Live synthetic monitor (runs daily in CI)
│   ├── enable-apify-monetization.mjs # 1-click Apify PPE pricing synchronizer
│   └── setup-polar.mjs        # 1-click Polar.sh product & webhook synchronizer
├── glama.json                 # Glama registry maintainer ownership verification
└── smithery.yaml              # Smithery registry command schema
```

---

## Development & Maintenance Commands

```bash
npm run build        # Compile all 4 Actors, Direct API Worker, and standalone MCP package
npm run typecheck    # Strict TypeScript check across entire monorepo
npm test             # Offline unit, security (SSRF), and Polar/Stripe webhook tests
npm run test:live    # Live network smoke tests across all 4 extraction engines
npm run monitor      # Live synthetic health monitor across all 4 products + 4 ATS platforms
npm run preflight    # Check account/CLI readiness
```

---

## Support / Tip Jar

Found this MIT MCP server useful? [Buy me a $5 coffee](https://paypal.me/davidkifer93/5) — or grab our live APIs on [RapidAPI Hub](https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence) (Free 50/mo, Pro `$9/mo`) and [Apify Store](https://apify.com/signalfoundry-labs).

---

## License

MIT © [David Kifer](https://github.com/datdamdavid)
