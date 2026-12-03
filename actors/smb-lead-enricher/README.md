# SMB Ad-Pixel, Booking Tech & Contact Enricher

**Turn raw local business websites (from Google Maps Scraper, Yelp, Apollo, or CSVs) into qualified, pitch-ready B2B leads in one fast HTTP pass — from $4.00 per 1,000 enriched domains.**

> **Pay-Per-Event Pricing:** **$0.004 per reachable domain** (`$4.00 / 1,000 domains`). Dead, parked, or unreachable sites are **$0**. Apify's **$5 free monthly credit** enriches **1,250 SMB leads free**.

---

## Why Use This After Google Maps Scraper?

Google Maps gives you business names and URLs — **not who has budget or what's broken in their funnel.** This Actor visits each website (plus `/contact`, `/book`, and `/about`) in parallel and extracts:

- **Proof of Marketing Budget:** Active Meta Pixel IDs (`fbq`), Google Ads Conversion Tags (`AW-...`), TikTok Pixel, LinkedIn Insight Tag, GTM, and GA4.
- **Vertical SMB & Booking Stack:** ServiceTitan, Jobber, Housecall Pro, Workiz, Mindbody, Boulevard, Vagaro, Zenoti, Jane App, NexHealth, Zocdoc, OpenTable, Resy, Toast POS, Calendly, Acuity, Shopify, WooCommerce.
- **CRM & Chat / AI Receptionist Gaps:** GoHighLevel (`leadconnectorhq`), Podium, Birdeye, Intercom, HubSpot, Drift, Crisp, Tidio, LiveChat, Zendesk.
- **Clean, Outreach-Ready Contacts:** De-obfuscated emails (filtered against `sentry@`, `wixpress@`, `noreply@`, and asset false positives), normalized phone numbers, social profiles, and `LocalBusiness` JSON-LD ratings/addresses.
- **Auto-Generated Cold-Email Pitch Angles + Lead Score (0–100):** Instantly sort for prospects spending on ads who are leaking conversions (e.g., *"Running Google Ads without Meta retargeting pixel"* or *"No live chat or AI web-chat widget detected"*).

---

## Transparent Pricing (`$4.00 / 1,000 Enriched Domains`)

You are billed **only** when a domain is reachable and successfully enriched (`domain-enriched` event = `$0.004`). Unreachable domains are skipped and never charged when `onlyReachable: true` (default).

| Lead Volume | Total Cost | Cost per Lead | Typical Alternative (BuiltWith / Clay Waterfall) |
| :--- | :---: | :---: | :--- |
| **100 domains** | **$0.40** | $0.004 | $5 – $15 |
| **1,000 domains** | **$4.00** | $0.004 | $50 – $150 |
| **10,000 domains** | **$40.00** | $0.004 | $295 – $1,000+ |
| **50,000 domains** | **$200.00** | $0.004 | $995+ / mo enterprise plan |

- **No monthly subscription required** — pay only for what you run.
- **Hard spending cap supported** — set your Max Total Charge in Apify Console and the Actor stops cleanly when reached.
- **10–50x faster & cheaper than headless browser scrapers** — uses lightweight concurrent HTTP + HTML/JSON-LD parsing.

---

## Sample Output (Table View)

Export directly to **CSV, Excel, JSON, or Google Sheets**, or stream into Clay, Instantly, Smartlead, HubSpot, or GoHighLevel:

| Domain | Reachable / HTTPS | Paid Ad Pixels | Booking / Vertical Tech | Chat / CRM | Emails & Phones | Score | Top Auto-Generated Pitch Angle |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| `apexhvac-austin.com` | Yes / HTTPS | Google Ads (`AW-1094827162`), GA4 | ServiceTitan | *None* | `dispatch@apexhvac-austin.com`, `+1 512-555-0194` | **93** | Running Google Ads (`AW-1094827162`) without Meta retargeting pixel; No live chat or AI web-chat widget detected |
| `glowmedspa-miami.com` | Yes / HTTPS | Meta Pixel (`918273645102938`), TikTok | Boulevard | Podium | `hello@glowmedspa-miami.com`, `+1 305-555-0148` | **85** | Active Meta Pixel (`918273645102938`) — spending on paid social, candidate for Google Search capture |
| `harborfamilydental.com` | Yes / HTTPS | Google Ads (`AW-882716501`), Meta Pixel | *None* | *None* | `frontdesk@harborfamilydental.com`, `+1 619-555-0172` | **100** | No live chat or AI web-chat widget detected; No online self-booking widget detected |
| `oakridgeplumbing.net` | Yes / HTTP | *None* | Jobber | *None* | `office@oakridgeplumbing.net`, `+1 312-555-0119` | **73** | No live chat or AI web-chat widget detected; Site does not enforce HTTPS |

### Sample JSON Record

```json
{
  "input": "apexhvac-austin.com",
  "domain": "apexhvac-austin.com",
  "finalUrl": "https://apexhvac-austin.com/",
  "reachable": true,
  "httpStatus": 200,
  "latencyMs": 412,
  "title": "Apex HVAC Austin — 24/7 AC Repair & Heating",
  "emails": ["dispatch@apexhvac-austin.com"],
  "phones": ["+15125550194"],
  "socials": {
    "facebook": "https://facebook.com/apexhvacaustin",
    "instagram": "https://instagram.com/apexhvacaustin"
  },
  "adPixels": {
    "metaPixel": false,
    "metaPixelIds": [],
    "googleAds": true,
    "googleAdsIds": ["AW-1094827162"],
    "googleTagManager": true,
    "gtmIds": ["GTM-KX82PQ1"],
    "googleAnalytics4": true,
    "ga4Ids": ["G-9PL20X88AA"],
    "tiktokPixel": false,
    "linkedinInsight": false,
    "microsoftClarity": false,
    "hotjar": false
  },
  "techStack": {
    "cms": ["WordPress"],
    "bookingAndScheduling": [],
    "crmAndMarketing": [],
    "chatAndSupport": [],
    "ecommerceAndPos": [],
    "verticalSmbTools": ["ServiceTitan"]
  },
  "localBusiness": {
    "name": "Apex HVAC Austin",
    "type": "HVACBusiness",
    "telephone": "+1-512-555-0194",
    "locality": "Austin",
    "region": "TX",
    "aggregateRating": 4.9,
    "reviewCount": 318
  },
  "salesSignals": {
    "runningPaidAds": true,
    "missingRetargetingPixel": true,
    "missingChatWidget": true,
    "missingOnlineBooking": false,
    "hasLlmsTxt": false,
    "usesHttps": true,
    "hasMobileViewport": true,
    "leadScore": 93,
    "pitchAngles": [
      "Running Google Ads (AW-1094827162) without Meta retargeting pixel",
      "No live chat or AI web-chat widget detected — high-converting speed-to-lead angle",
      "Missing /llms.txt AI search visibility file"
    ]
  },
  "pagesCrawled": [
    "https://apexhvac-austin.com/",
    "https://apexhvac-austin.com/contact"
  ],
  "enrichedAt": "2026-12-03T13:30:00.000Z"
}
```

---

## What Data Does It Extract?

| Category | Extracted Signals & Fields |
| :--- | :--- |
| **Paid Ad Pixels & Analytics** | Meta Pixel + Pixel IDs (`fbq`), Google Ads + Conversion IDs (`AW-...`), GTM (`GTM-...`), GA4 (`G-...`), TikTok Pixel, LinkedIn Insight Tag, Hotjar, Microsoft Clarity |
| **Vertical SMB & Field Service** | ServiceTitan, Jobber, Housecall Pro, Workiz, Mindbody, Boulevard, Vagaro, Zenoti, Jane App, NexHealth, Zocdoc, OpenTable, Resy |
| **Booking, Ecommerce & POS** | Calendly, Cal.com, Acuity Scheduling, OnceHub, Chili Piper, Shopify, WooCommerce, Toast POS, Square Online, ChowNow, Stripe |
| **CRM, Chat & AI Receptionist** | GoHighLevel (`leadconnectorhq`), HubSpot, Klaviyo, Mailchimp, ActiveCampaign, Podium, Birdeye, Intercom, Drift, Crisp, Tidio, LiveChat, Zendesk |
| **Contacts & Local Schema** | De-obfuscated business emails, normalized phone numbers, social links (LinkedIn, Instagram, Facebook, TikTok, YouTube, X), `LocalBusiness` JSON-LD address, rating & review count |
| **Outbound Qualification** | `leadScore` (0–100), `runningPaidAds`, `missingRetargetingPixel`, `missingChatWidget`, `missingOnlineBooking`, `usesHttps`, `hasMobileViewport`, `hasLlmsTxt`, and ready-to-merge `pitchAngles[]` |

---

## Who Uses This & ROI

- **Paid Ads / SMMA Agencies:** Filter 1,000 Google Maps leads in 2 minutes for businesses running Google Ads without a Meta Pixel (`missingRetargetingPixel: true`). One closed $1,500/mo retainer pays for **375,000 enrichments**.
- **GoHighLevel & AI Voice/Chat Agencies:** Target high-ticket trades, medspas, and dental clinics spending on ads with `missingChatWidget: true` or `missingOnlineBooking: true` — and merge `salesSignals.pitchAngles[0]` directly into your cold-email first line.
- **Vertical SaaS Sales Teams:** Build instant install-base lists (e.g., all HVAC companies using ServiceTitan or Jobber, or medspas on Mindbody/Vagaro) at $4 per 1,000 domains.
- **Clay, n8n & Make.com Lead-Gen Operators:** Replace expensive multi-step Clay waterfalls with a single `$0.004` HTTP call or Apify Actor node.

### The 2-Step High-Converting Pipeline

1. Scrape local businesses by city & niche with **Google Maps Scraper** (`compass/crawler-google-places`).
2. Pass the exported `website` column into **SMB Ad-Pixel, Booking Tech & Contact Enricher** → sort by `salesSignals.leadScore >= 80` → export CSV into Instantly, Smartlead, or HubSpot.

---

## Input Parameters

| Field | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `domains` *(required)* | `string[]` | `["calendly.com", "getjobber.com"]` | List of domains or full URLs (e.g., `acmeplumbing.com` or `https://acmeplumbing.com/contact`). Accepts 1 to 50,000+ domains per run. |
| `maxInternalPages` | `integer` (0–4) | `2` | Number of high-signal internal pages (`/contact`, `/book`, `/about`, `/schedule`) to crawl per domain to maximize email and booking-widget detection. Set `0` for homepage-only speed. |
| `concurrency` | `integer` (1–25) | `8` | Parallel domains enriched at once. Increase to `15–25` for large batches (1,000+ domains). |
| `onlyReachable` | `boolean` | `true` | Skips dead/unreachable domains from the dataset so you are only charged for live, enriched businesses. |

---

## Instant Start: UI, API, MCP & CSV Export

### 1. Apify Console (No-Code + CSV/Excel Export)
1. Click **Try for free** above.
2. Paste your list of domains (or upload from a Google Maps Scraper dataset) into **Target Domains or URLs**.
3. Click **Start**, inspect the **Agency Lead Signals Overview** table, and click **Export → CSV / Excel / JSON**.

### 2. Batch API (`curl` / Clay / n8n / Make.com)

Run a batch and receive the enriched dataset items synchronously:

```bash
curl -X POST "https://api.apify.com/v2/acts/signalfoundry-labs~smb-lead-pixel-tech-enricher/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "domains": ["getjobber.com", "calendly.com"],
    "maxInternalPages": 2,
    "concurrency": 8,
    "onlyReachable": true
  }'
```

### 3. Real-Time Single-Domain Standby REST API (Clay HTTP Column)

For instant single-lead enrichment inside Clay, n8n, or webhooks without waiting for a container cold start:

```bash
curl -X POST "https://signalfoundry-labs--smb-lead-pixel-tech-enricher.apify.actor/api/enrich" \
  -H "Authorization: Bearer YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "domain": "getjobber.com", "maxInternalPages": 2 }'
```

### 4. Native MCP Server (Claude Desktop, Cursor & AI Agents)

Connect this Actor directly to any MCP client via Apify's MCP server (`https://mcp.apify.com`) or the Standby `/mcp` endpoint. Exposed tool:

- **`enrich_smb_domain`** — accepts `{ "domain": "acmeplumbing.com", "maxInternalPages": 2 }` and returns the full JSON signal payload.

---

## The SignalFoundry B2B Intelligence Suite

Combine this Actor with our other Pay-Per-Event B2B intelligence tools:

- **[ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals)** — Extract company tech stacks (Snowflake, dbt, SOC 2, Clay), salary bands, and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- **[SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor)** — Track competitor SaaS pricing tiers, price hikes, and free-tier removals over time.
- **[AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor)** — Audit website readiness for ChatGPT, Perplexity, and Claude crawlers and auto-generate `/llms.txt`.
- **[B2B Security & Compliance Auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor)** — Detect SOC 2 Type II, ISO 27001, HIPAA badges, Trust Centers (Vanta, Drata, SafeBase), and `security.txt`.

Need high-volume REST access across the full suite in Clay or n8n? Check out the **[SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev)** ($29/mo for 25,000 monthly checks).
