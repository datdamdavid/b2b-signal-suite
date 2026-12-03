# SaaS Pricing Page Extractor & Stateful Plan-Diff Monitor

**Extract competitor SaaS pricing tiers into structured JSON and automatically catch price hikes, removed free tiers, and feature-gate changes on scheduled runs — from $20.00 per 1,000 pricing pages.**

> **Pay-Per-Event Pricing:** **$0.020 per analyzed pricing page** (`$20.00 / 1,000 pages`). Unreachable or failed pages are **$0**. Apify's **$5 free monthly credit** runs **250 pricing page checks free**.

---

## Why Use Stateful Plan-Diff Monitoring?

Generic webpage monitors fire noisy alerts every time a marketing banner or footer changes. This Actor parses pricing cards and JSON-LD `offers` into a **normalized plan schema**, persists each baseline in a named Apify Key-Value Store (`saas-pricing-snapshots`), and emits **structured before/after change events**:

- **Structured Tier Extraction:** Plan `name`, `monthlyPrice`, `annualMonthlyEquivalent`, `currency` (`USD`, `EUR`, `GBP`, `CAD`, `AUD`), `billingModel` (`flat`, `per_seat`, `usage_based`, `custom_enterprise`, `free`), `hasFreeTrial`, `ctaText`, and up to 12 `features[]` bullets per tier.
- **Page-Level Monetization Flags:** Instantly flags `hasFreeTier`, `hasAnnualDiscount`, `maxAnnualDiscountPercent`, `hasEnterpriseCustomTier`, `hasUsageBasedPricing`, and an 8-char deterministic `fingerprint`.
- **7 Structured Diff Event Types:** Compares every scheduled run against the previous snapshot and emits exact `before` / `after` records for `plan_added`, `plan_removed`, `monthly_price_changed`, `annual_price_changed`, `free_tier_changed`, `enterprise_tier_changed`, and `features_changed`.
- **Instant Slack / Webhook Alerts:** Pass an optional `webhookUrl` to receive an immediate HTTP `POST` whenever `report.changed === true`, or set `onlyEmitChanges: true` so your dataset only contains real pricing moves.

---

## Transparent Pricing (`$20.00 / 1,000 Pricing Pages`)

You are billed **only** when a pricing page is reachable and successfully analyzed (`pricing-page-analyzed` event = `$0.020`). Unreachable pages (DNS failure, connection timeout, or empty non-OK response) are skipped and never charged.

| Monitoring Volume | Total Cost | Cost per Page Check | Typical Alternative (Klue / Crayon / Kompyte) |
| :--- | :---: | :---: | :--- |
| **10 competitors × weekly (40/mo)** | **$0.80 / mo** | $0.020 | $1,000 – $2,500 / mo |
| **250 page checks** | **$5.00** *(Free Apify credit)* | $0.020 | $1,000+ / mo |
| **1,000 page checks** | **$20.00** | $0.020 | $2,000+ / mo |
| **10,000 page checks** | **$200.00** | $0.020 | Custom enterprise CI suite |

- **No monthly subscription required** — pay only for reachable pages you monitor.
- **Hard spending cap supported** — set your Max Total Charge in Apify Console and the Actor stops cleanly when reached.
- **Fast static HTTP + HTML/JSON-LD extraction** — no slow headless browsers or proxy markups.

---

## Sample Output (Table View)

Export directly to **CSV, Excel, JSON, or Google Sheets**, or route alerts into Slack, Clay, Notion, or n8n:

| Pricing URL | Changed | Diff Count | Free Tier | Annual Discount | Enterprise Tier | Change Events / Extracted Plans |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `https://linear.app/pricing` | `true` | `1` | `true` | `true` (20%) | `true` | `Plan "Business" monthly price changed from 14 to 16 USD` (`Free`, `Basic`, `Business`, `Enterprise`) |
| `https://vercel.com/pricing` | `false` | `0` | `true` | `false` | `true` | *(Baseline captured)* `Hobby` ($0), `Pro` ($20/seat), `Enterprise` (custom) |
| `https://supabase.com/pricing` | `true` | `2` | `true` | `false` | `true` | `Added new plan "Team" (USD 599/mo)`; `Plan "Pro" feature bullets updated (8 -> 10 items)` |
| `https://posthog.com/pricing` | `false` | `0` | `true` | `false` | `true` | *(Baseline captured)* `Free` ($0), `Scale` (usage_based), `Enterprise` (custom) |

### Sample JSON Record (Batch Mode `PricingDiffReport`)

```json
{
  "url": "https://linear.app/pricing",
  "changed": true,
  "changeCount": 1,
  "events": [
    {
      "type": "monthly_price_changed",
      "planName": "Business",
      "before": 14,
      "after": 16,
      "summary": "Plan \"Business\" monthly price changed from 14 to 16 USD"
    }
  ],
  "current": {
    "url": "https://linear.app/pricing",
    "domain": "linear.app",
    "reachable": true,
    "httpStatus": 200,
    "pageTitle": "Pricing – Linear",
    "hasFreeTier": true,
    "hasAnnualDiscount": true,
    "maxAnnualDiscountPercent": 20,
    "hasEnterpriseCustomTier": true,
    "hasUsageBasedPricing": false,
    "currenciesDetected": ["USD"],
    "plans": [
      {
        "name": "Free",
        "monthlyPrice": 0,
        "annualMonthlyEquivalent": 0,
        "currency": "USD",
        "billingModel": "free",
        "hasFreeTrial": false,
        "ctaText": "Get started",
        "features": [
          "Unlimited members",
          "2 teams",
          "250 issues"
        ]
      },
      {
        "name": "Business",
        "monthlyPrice": 16,
        "annualMonthlyEquivalent": 14,
        "currency": "USD",
        "billingModel": "per_seat",
        "hasFreeTrial": false,
        "ctaText": "Get started",
        "features": [
          "Unlimited teams",
          "Google SSO",
          "Linear Insights",
          "SLAs"
        ]
      },
      {
        "name": "Enterprise",
        "monthlyPrice": null,
        "annualMonthlyEquivalent": null,
        "currency": "USD",
        "billingModel": "custom_enterprise",
        "hasFreeTrial": false,
        "ctaText": "Contact sales",
        "features": [
          "SAML SSO & SCIM",
          "Audit logs",
          "HIPAA compliance"
        ]
      }
    ],
    "fingerprint": "a4f91c02",
    "capturedAt": "2026-12-03T18:00:00.000Z"
  }
}
```

---

## What Data Does It Extract?

| Category | Extracted Signals & Fields |
| :--- | :--- |
| **Diff Summary (`PricingDiffReport`)** | `url`, `changed`, `changeCount`, `events[]` (`type`, `planName`, `before`, `after`, `summary`) |
| **Diff Event Types** | `plan_added`, `plan_removed`, `monthly_price_changed`, `annual_price_changed`, `free_tier_changed`, `enterprise_tier_changed`, `features_changed` |
| **Page-Level Signals (`current`)** | `domain`, `reachable`, `httpStatus`, `pageTitle`, `hasFreeTier`, `hasAnnualDiscount`, `maxAnnualDiscountPercent`, `hasEnterpriseCustomTier`, `hasUsageBasedPricing`, `currenciesDetected`, `fingerprint`, `capturedAt` |
| **Per-Plan Schema (`current.plans[]`)** | `name`, `monthlyPrice`, `annualMonthlyEquivalent`, `currency`, `billingModel` (`flat`, `per_seat`, `usage_based`, `custom_enterprise`, `free`), `hasFreeTrial`, `ctaText`, `features[]` |

---

## Who Uses This & ROI

- **Product Marketing & Competitive Intelligence (PMM):** Track 25 competitors weekly for **$2/month** and get instant Slack alerts (`webhookUrl`) the day a rival raises seat prices, gates SSO behind Enterprise, or kills their free plan.
- **B2B SaaS Sales & Battlecard Teams:** Turn competitor price hikes into immediate outbound displacement campaigns while affected customers are evaluating alternatives.
- **Pricing Consultants & SaaS Benchmark Analysts:** Snapshot hundreds of SaaS pricing pages in a single batch run to benchmark per-seat vs. usage-based packaging and annual discount norms (`maxAnnualDiscountPercent`).
- **VC & Private Equity Diligence Teams:** Audit monetization evolution across a category in minutes via CSV export or live MCP queries.

---

## Input Parameters

| Field | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `pricingUrls` *(required)* | `string[]` | `["https://linear.app/pricing"]` | List of competitor SaaS pricing page URLs to extract and diff against the previous saved snapshot. |
| `stateStoreName` | `string` | `"saas-pricing-snapshots"` | Named Apify Key-Value Store used to persist baseline snapshots across scheduled daily/weekly runs. |
| `onlyEmitChanges` | `boolean` | `false` | When `true`, only pushes dataset rows when `report.changed === true` (ideal for clean scheduled alert runs). |
| `webhookUrl` | `string` | *(none)* | Optional Slack Incoming Webhook or custom endpoint notified via HTTP `POST` (`{ text, report }`) whenever a diff is detected. |

---

## Instant Start: UI, API, Clay/n8n & MCP

### 1. Apify Console (Scheduled Competitor Tracker + Slack Alerts)
1. Click **Try for free** above.
2. Paste your competitor URLs into **Competitor SaaS Pricing URLs** (and optionally add your Slack `webhookUrl`).
3. Click **Start** to capture your initial baseline snapshot, then click **Schedule** (e.g., daily or weekly) with `onlyEmitChanges: true` to receive automatic diff alerts.

### 2. Batch API (`curl` / Clay / n8n / Make.com)

Run a batch and receive `PricingDiffReport` items synchronously:

```bash
curl -X POST "https://api.apify.com/v2/acts/signalfoundry-labs~saas-pricing-tier-diff-monitor/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "pricingUrls": [
      "https://linear.app/pricing",
      "https://vercel.com/pricing"
    ],
    "stateStoreName": "saas-pricing-snapshots",
    "onlyEmitChanges": false
  }'
```

### 3. Real-Time Single-URL Standby REST API (Clay HTTP Column)

Extract a live `PricingPageSnapshot` on demand inside Clay, n8n, or internal tools without container cold starts:

```bash
curl -X POST "https://signalfoundry-labs--saas-pricing-tier-diff-monitor.apify.actor/api/pricing" \
  -H "Authorization: Bearer YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "url": "https://linear.app/pricing" }'
```

### 4. Native MCP Server (Claude Desktop, Cursor & AI Agents)

Connect directly via Apify's MCP server (`https://mcp.apify.com`) or the Standby `/mcp` endpoint. Exposed tool:

- **`analyze_saas_pricing_page`** — accepts `{ "url": "https://linear.app/pricing" }` and returns the full structured `PricingPageSnapshot` JSON.

---

## Accuracy, Limitations & FAQ

- **How does billing work for failed or unreachable pages?**
  If a target URL fails DNS/connection, times out (12s), or returns an empty non-OK HTTP response, `reachable` is `false`, the page is skipped from the dataset, and you are charged **`$0`**.
- **What happens on the very first run for a URL?**
  On the first run, no prior snapshot exists in `stateStoreName`, so the Actor saves the baseline snapshot and outputs `changed: false, changeCount: 0, events: []` alongside the full `current` pricing data. Subsequent runs automatically diff against the saved baseline.
- **Does it work on JavaScript-only or bot-protected pricing pages?**
  This Actor uses fast, lightweight static HTTP + Cheerio HTML/JSON-LD parsing (no headless browser) to keep costs at `$0.020/page`. It works best on server-rendered pricing pages (Next.js SSR, Astro, Webflow, static marketing sites, or pages with JSON-LD `offers`). Pricing pages that render prices exclusively via client-side JavaScript sliders/toggles, use non-standard custom tier names outside common SaaS labels, or return a Cloudflare/WAF HTML challenge (HTTP 403 with HTML body) may return an empty `plans: []` array.
- **How are monthly vs. annual prices separated?**
  When a pricing card displays two distinct currency figures (e.g., `$16` monthly and `$14` billed annually), the Actor assigns the higher figure to `monthlyPrice` and the lower to `annualMonthlyEquivalent`. If a page only renders one toggle state in static HTML, `annualMonthlyEquivalent` is `null`.

---

## The SignalFoundry B2B Intelligence Suite

Combine this Actor with our other Pay-Per-Event B2B intelligence tools:

- **[SMB Ad-Pixel, Booking Tech & Contact Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher)** — Enrich local business websites with ad pixels, vertical booking tech, contacts, and auto-generated cold-email pitch angles (`$4 / 1,000 domains`).
- **[ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals)** — Extract company tech stacks (Snowflake, dbt, SOC 2, Clay), salary bands, and hiring velocity from Greenhouse, Lever, Ashby & Workable (`$15 / 1,000 boards`).
- **[AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor)** — Audit website readiness for ChatGPT, Perplexity, and Claude crawlers and auto-generate `/llms.txt`.
- **[B2B Security & Compliance Auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor)** — Detect SOC 2 Type II, ISO 27001, HIPAA badges, Trust Centers (Vanta, Drata, SafeBase), and `security.txt`.

Need high-volume REST access across the full suite in Clay or n8n? Check out the **[SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev)** ($29/mo for 25,000 monthly checks).
