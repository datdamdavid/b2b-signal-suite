# SaaS Pricing Page Extractor & Stateful Plan-Diff Monitor

Automatically extract competitor SaaS pricing tiers into clean JSON and detect **price hikes, new plans, removed free tiers, and feature gate changes** on daily or weekly schedules.

---

## Key Capabilities

- **Normalized Plan Schema:** Plan name, monthly vs. annual price, currency (`USD`, `EUR`, `GBP`), billing model (`per_seat`, `flat`, `usage_based`, `custom_enterprise`, `free`), trial badges, CTAs, and feature bullets.
- **Persistent Snapshot Diffing:** Uses a named Apify Key-Value Store (`saas-pricing-snapshots`) across scheduled runs so you receive exact before/after change events (`monthly_price_changed`, `plan_added`, `free_tier_changed`).
- **Instant Slack / Webhook Alerts:** Optional `webhookUrl` fires the moment a competitor changes pricing.
- **Native MCP Server (`/mcp`):** Let Claude, Cursor, or competitive-intel agents inspect live SaaS pricing pages in real time.

---

## Pricing (Pay-Per-Event)

You are **only charged for reachable, successfully analyzed pricing pages** (`$0.02` per pricing page via `pricing-page-analyzed` event). Failed or 404 pages are free.

---

## The SignalFoundry B2B Intelligence Suite

Cross-reference your leads with our full suite of automated intelligence tools:

- [SMB Ad-Pixel & Booking Tech Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher) — Enrich local business leads with ad pixels, CRM stack, and outreach angles.
- [ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals) — Detect company tech stacks (Snowflake, dbt, SOC 2, Clay) and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- [AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor) — Audit website readiness for ChatGPT, Perplexity, and Claude search crawlers.

Need high-volume REST access across all 4 products in Clay or n8n? Check out the [SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev) ($29/mo for 25,000 monthly checks).
