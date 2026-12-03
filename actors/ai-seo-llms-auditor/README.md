# AI SEO, llms.txt & GEO Readiness Auditor (ChatGPT, Perplexity & Claude)

**Audit any website's visibility in AI answer engines (ChatGPT, Perplexity, Claude, Gemini) and auto-generate a ready-to-deploy `/llms.txt` in one fast HTTP pass — from $6.00 per 1,000 audited sites.**

> **Pay-Per-Event Pricing:** **$0.006 per reachable site** (`$6.00 / 1,000 sites`). Dead or unreachable URLs are **$0**. Apify's **$5 free monthly credit** audits **833 websites free**.

---

## Why Use This for AI Search (GEO) & Agency Lead Gen?

Most websites are silently invisible to AI answer engines — either blocking `GPTBot` / `ClaudeBot` in `robots.txt` or missing `/llms.txt` and structured schema. This Actor checks each site's homepage, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, and `/sitemap.xml` in parallel and returns:

- **`/llms.txt` & `/llms-full.txt` Verification:** Presence, URL, byte length, H1 title check, blockquote summary check, and markdown link count.
- **Auto-Generated `/llms.txt` Draft (`suggestedLlmsTxt`):** Builds a spec-compliant Markdown `/llms.txt` file from the site's title, meta description, top internal links, and `sitemap.xml` — ready to attach to a client proposal or cold email.
- **Exact AI Crawler Policies (`aiCrawlers`):** Parses `robots.txt` user-agent groups accurately and reports `allowed`, `disallowed`, or `unspecified` for all 8 major bots: `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`, and `CCBot`.
- **Technical GEO & Entity Signals:** Page title, meta description, canonical URL, `sitemap.xml` validity, JSON-LD `@type` entities, and Open Graph completeness.
- **Deterministic AI Readiness Score (0–100) + `agencyPitchAngles[]`:** Instantly filter prospects with low scores or blocked AI bots and merge plain-English findings directly into your outreach sequence.

---

## Transparent Pricing (`$6.00 / 1,000 Audited Sites`)

You are billed **only** when a site is reachable and audited (`site-ai-audited` event = `$0.006`). Unreachable URLs are skipped and never charged when `onlyReachable: true` (default).

| Audit Volume | Total Cost | Cost per Site | Typical Alternative (Manual GEO Audit / SaaS Tool) |
| :--- | :---: | :---: | :--- |
| **100 sites** | **$0.60** | $0.006 | $49 – $149 / mo SEO tool |
| **833 sites** | **$5.00** *(Free Apify credit)* | $0.006 | $199+ / mo |
| **1,000 sites** | **$6.00** | $0.006 | $199 – $499 / mo |
| **10,000 sites** | **$60.00** | $0.006 | $999+ enterprise plan or days of manual work |

- **No monthly subscription required** — pay strictly per reachable site audited.
- **Hard spending cap supported** — set your Max Total Charge in Apify Console and the Actor stops cleanly when reached.
- **Fast concurrent HTTP** — checks homepage + `robots.txt` + `llms.txt` + `llms-full.txt` + `sitemap.xml` in parallel without headless browser overhead.

---

## Sample Output (Table View)

Export directly to **CSV, Excel, JSON, or Google Sheets**, or stream into Clay, n8n, Make.com, HubSpot, or Instantly:

| Domain | AI Readiness Score | `/llms.txt` | `/llms-full.txt` | AI Crawlers (`GPTBot` / `ClaudeBot` / `PerplexityBot`) | JSON-LD Types | Top Auto-Generated Pitch Angle |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `cloudflare.com` | **95** | Yes (14 links) | Yes | `allowed` / `allowed` / `allowed` | `Organization`, `WebSite` | — *(Already AI-search ready)* |
| `northstar-saas.io` | **64** | No | No | `disallowed` / `disallowed` / `allowed` | `Organization`, `SoftwareApplication` | No `/llms.txt` found; `robots.txt` blocks `GPTBot`, `ClaudeBot`, `CCBot` |
| `harbor-logistics.com` | **48** | No | No | `unspecified` / `unspecified` / `unspecified` | *None* | No `/llms.txt` found; No JSON-LD structured data detected; No explicit AI crawler rules |
| `meridian-clinic.org` | **32** | No | No | `disallowed` / `disallowed` / `disallowed` | *None* | `robots.txt` blocks all 8 AI crawlers; No valid `sitemap.xml` detected |

### Sample JSON Record

```json
{
  "input": "https://northstar-saas.io",
  "domain": "northstar-saas.io",
  "finalUrl": "https://northstar-saas.io/",
  "reachable": true,
  "httpStatus": 200,
  "title": "Northstar — Automated Revenue Analytics for B2B Teams",
  "metaDescription": "Unify CRM, billing, and product usage data into live board-ready revenue forecasts.",
  "canonicalUrl": "https://northstar-saas.io/",
  "hasSitemapXml": true,
  "jsonLdTypes": ["Organization", "SoftwareApplication"],
  "openGraphComplete": true,
  "llmsTxt": {
    "exists": false,
    "url": "https://northstar-saas.io/llms.txt",
    "byteLength": 0,
    "hasH1Title": false,
    "hasBlockquoteSummary": false,
    "markdownLinkCount": 0
  },
  "llmsFullTxtExists": false,
  "aiCrawlers": {
    "GPTBot": "disallowed",
    "OAI-SearchBot": "allowed",
    "ChatGPT-User": "allowed",
    "ClaudeBot": "disallowed",
    "PerplexityBot": "allowed",
    "Google-Extended": "allowed",
    "Applebot-Extended": "allowed",
    "CCBot": "disallowed"
  },
  "aiReadinessScore": 64,
  "agencyPitchAngles": [
    "No /llms.txt found — ChatGPT, Perplexity, Claude, and Gemini have no curated source to cite.",
    "No /llms-full.txt found — deeper AI retrieval lacks a consolidated full-content index.",
    "robots.txt blocks AI crawlers: GPTBot, ClaudeBot, CCBot — content is invisible to those engines."
  ],
  "suggestedLlmsTxt": "# Northstar — Automated Revenue Analytics for B2B Teams\n\n> Unify CRM, billing, and product usage data into live board-ready revenue forecasts.\n\n## Key Pages\n- [About](https://northstar-saas.io/about)\n- [Platform](https://northstar-saas.io/platform)\n- [Pricing](https://northstar-saas.io/pricing)\n- [Documentation](https://northstar-saas.io/docs)\n",
  "auditedAt": "2026-12-03T18:00:00.000Z"
}
```

---

## What Data Does It Extract?

| Category | Extracted Signals & Fields |
| :--- | :--- |
| **`llms.txt` Spec Check** | `llmsTxt.exists`, `llmsTxt.url`, `llmsTxt.byteLength`, `llmsTxt.hasH1Title`, `llmsTxt.hasBlockquoteSummary`, `llmsTxt.markdownLinkCount`, `llmsFullTxtExists` |
| **Auto-Generated Draft** | `suggestedLlmsTxt` — ready-to-publish Markdown file built from homepage metadata, key internal routes (`/about`, `/pricing`, `/docs`, `/features`, `/blog`, etc.), and `sitemap.xml` |
| **AI Crawler Policies** | `aiCrawlers` — explicit `allowed` / `disallowed` / `unspecified` status for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`, `CCBot` |
| **GEO & Structured Data** | `title`, `metaDescription`, `canonicalUrl`, `hasSitemapXml`, `jsonLdTypes[]`, `openGraphComplete`, `httpStatus`, `finalUrl` |
| **Scoring & Outreach** | `aiReadinessScore` (0–100 deterministic rubric) and `agencyPitchAngles[]` (plain-English gaps ready for mail-merge) |

---

## Who Uses This & ROI

- **SEO, GEO & AI Search Agencies:** Audit 1,000 prospect domains for **$6.00**, filter for `aiReadinessScore < 65` or `aiCrawlers.GPTBot == "disallowed"`, and send each prospect their custom `suggestedLlmsTxt` draft as a high-converting lead magnet. One closed $1,500/mo GEO retainer pays for **250,000 site audits**.
- **In-House Growth & Technical SEO Teams:** Benchmark your domain against 50 competitors weekly to see who is publishing `/llms.txt`, `/llms-full.txt`, and rich JSON-LD schema.
- **Clay, n8n & Make.com Outbound Operators:** Enrich every company row with live AI visibility gaps (`agencyPitchAngles[0]`) for hyper-relevant cold outreach.
- **AI Agents & MCP Workflows:** Give Claude Desktop, Cursor, or custom SDR agents instant access to live `robots.txt` + `llms.txt` diagnostics via native MCP.

---

## Input Parameters

| Field | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `urls` *(required)* | `string[]` | `["https://cloudflare.com", "https://calendly.com"]` | List of website URLs or bare domains (e.g., `cloudflare.com` or `https://calendly.com`). Accepts 1 to 50,000+ sites per run. |
| `concurrency` | `integer` (1–25) | `8` | Number of websites audited in parallel. Increase to `15–25` for large batches. |
| `onlyReachable` | `boolean` | `true` | Excludes unreachable URLs from the output dataset so you only pay for live, audited sites. |
| `generateDraft` | `boolean` | `true` | Generates a spec-compliant `suggestedLlmsTxt` Markdown draft from discovered internal links and `sitemap.xml`. Set `false` for slightly leaner JSON output. |

---

## Instant Start: UI, API, Clay, n8n & MCP

### 1. Apify Console (No-Code + CSV/Excel Export)
1. Click **Try for free** above.
2. Paste your list of domains or URLs into **Target URLs or Domains**.
3. Click **Start**, inspect the **AI Search Readiness Overview** table, and click **Export → CSV / Excel / JSON**.

### 2. Batch API (`curl` / Clay / n8n / Make.com)

Run a batch and receive dataset items synchronously:

```bash
curl -X POST "https://api.apify.com/v2/acts/signalfoundry-labs~ai-seo-llms-txt-geo-auditor/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "urls": ["https://cloudflare.com", "https://calendly.com"],
    "concurrency": 8,
    "onlyReachable": true,
    "generateDraft": true
  }'
```

### 3. Real-Time Single-Site Standby REST API (Clay HTTP Column)

For instant single-domain audits inside Clay, n8n, or webhooks without waiting for a container cold start:

```bash
curl -X POST "https://signalfoundry-labs--ai-seo-llms-txt-geo-auditor.apify.actor/api/audit" \
  -H "Authorization: Bearer YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "url": "https://cloudflare.com", "generateDraft": true }'
```

### 4. Native MCP Server (Claude Desktop, Cursor & AI Agents)

Connect this Actor directly to any MCP client via Apify's MCP server (`https://mcp.apify.com`) or the Standby `/mcp` endpoint. Exposed tool:

- **`audit_ai_search_readiness`** — accepts `{ "url": "https://cloudflare.com", "generateDraft": true }` and returns the full `AiSeoAuditResult` JSON payload.

---

## Accuracy, Limitations & FAQ

- **Static HTTP vs. JavaScript-rendered SPAs:** This Actor uses fast concurrent HTTP requests (not a headless browser) to keep costs at `$0.006/site`. Static files (`/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`) and server-rendered `<head>` tags / JSON-LD are parsed with 100% fidelity, while client-side-only JS-injected meta tags or JSON-LD may not appear in raw HTML.
- **How are dead URLs, timeouts, or 403/WAF pages billed?** Completely unreachable URLs (DNS failures, timeouts, connection errors, or empty responses) set `reachable: false` and are billed **$0** (and skipped when `onlyReachable: true`). Note that if a strict WAF/Cloudflare challenge returns an HTML `403` body, `httpStatus: 403` is returned in the record so you can filter on `httpStatus === 200` downstream.
- **How is `aiReadinessScore` calculated?** Deterministic 0–100 points: HTTP 2xx (+10), `<title>` (+5), meta description (+10), canonical URL (+5), valid `sitemap.xml` (+10), JSON-LD (+10), complete Open Graph (+5), `/llms.txt` presence & spec structure (+25), `/llms-full.txt` (+5), and AI crawler access across all 8 bots (+15).
- **Can I audit subpaths or bare domains?** Yes — inputs like `calendly.com` or `https://www.calendly.com/pricing` are automatically normalized, and root files (`/robots.txt`, `/llms.txt`, `/sitemap.xml`) are resolved against the site origin.

---

## The SignalFoundry B2B Intelligence Suite

Combine this Actor with our full suite of Pay-Per-Event B2B intelligence tools:

- **[AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor)** *(this Actor)* — Audit website readiness for ChatGPT, Perplexity, and Claude crawlers and auto-generate `/llms.txt`.
- **[SMB Ad-Pixel, Booking Tech & Contact Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher)** — Enrich local business leads with paid ad pixels, vertical booking tech, CRM/chat stack, verified contacts, and cold-email pitch angles.
- **[ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals)** — Extract company tech stacks (Snowflake, dbt, SOC 2, Clay), salary bands, and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- **[SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor)** — Track competitor SaaS pricing tiers, price hikes, and free-tier removals over time.
- **[B2B Security & Compliance Auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor)** — Detect SOC 2 Type II, ISO 27001, HIPAA badges, Trust Centers (Vanta, Drata, SafeBase), and RFC 9116 `security.txt`.

Need high-volume REST access across the full suite in Clay or n8n? Check out the **[SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev)** ($29/mo for 25,000 monthly checks).
