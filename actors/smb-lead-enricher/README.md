# SMB Ad-Pixel, Booking Tech & Contact Enricher (Clay, n8n, Make & MCP)

Turn raw local business websites (from **Google Maps Scraper**, Yelp, Apollo, or CSV lists) into **ready-to-send outbound sales triggers** in one fast HTTP pass—at a fraction of BuiltWith or Wappalyzer pricing.

---

## What You Get Per Domain

- **Paid Ad Spend Signals (with IDs):** Meta Pixel (`fbq` Pixel IDs), Google Ads Conversion Tags (`AW-...`), Google Tag Manager (`GTM-...`), GA4 (`G-...`), TikTok Pixel, LinkedIn Insight Tag, Hotjar, Microsoft Clarity.
- **Vertical SMB & Booking Tech Stack:** ServiceTitan, Jobber, Housecall Pro, Workiz, Mindbody, Boulevard, Vagaro, Zenoti, Jane App, NexHealth, Zocdoc, Toast POS, OpenTable, Resy, Calendly, Acuity, Square, Shopify, WooCommerce.
- **CRM & AI Receptionist / Chat Detection:** GoHighLevel (`leadconnectorhq`), Podium, Birdeye, Intercom, HubSpot, Drift, Crisp, Tidio, LiveChat, Zendesk.
- **Verified Contact Details:** De-obfuscated business emails (filtered against `sentry@`, `wixpress@`, `noreply@`, and asset false positives), normalized phone numbers, social links (LinkedIn, Instagram, Facebook, TikTok, YouTube, X), and `LocalBusiness` JSON-LD metadata.
- **Ready-Made Cold Email Pitch Angles (`salesSignals.pitchAngles`):** Automatically flags high-converting gaps like *"Running Google Ads without Meta retargeting pixel"* or *"No live chat or AI web-chat widget detected."*
- **Outbound Lead Score (0–100):** Instantly prioritize companies actively investing in growth.

---

## Modes Supported

1. **Batch Mode:** Drop 10 to 50,000 domains into `domains` via Apify UI, Clay, n8n, or Make.com.
2. **Standby REST + Native MCP Server (`/mcp`):** Connect directly to Claude, Cursor, or custom AI agents via `https://mcp.apify.com` or Standby URL. REST endpoint: `POST /api/enrich { "domain": "example.com" }`. MCP tool: `enrich_smb_domain`.

---

## Pricing (Pay-Per-Event)

You are **only charged for reachable, successfully enriched domains** (`$0.004` per domain via `domain-enriched` event). Unreachable or dead domains are free.

---

## The SignalFoundry B2B Intelligence Suite

Cross-reference your leads with our full suite of automated intelligence tools:

- [ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals) — Detect company tech stacks (Snowflake, dbt, SOC 2, Clay) and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- [SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor) — Monitor competitor SaaS pricing plans, price hikes, and free tier removals.
- [AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor) — Audit website readiness for ChatGPT, Perplexity, and Claude search crawlers.

Need high-volume REST access across all 4 products in Clay or n8n? Check out the [SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev) ($29/mo for 25,000 monthly checks).
