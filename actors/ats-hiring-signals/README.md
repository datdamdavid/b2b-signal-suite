# ATS Hiring Intent & Tech-Stack Scraper (Greenhouse, Lever, Ashby, Workable)

Extract structured **B2B sales intent**, **company tech stacks**, **salary bands**, and **department hiring velocity** straight from public ATS boards—with zero proxy overhead.

---

## Supported Platforms

- **Greenhouse** (`boards.greenhouse.io/<slug>` or `greenhouse:<slug>`)
- **Lever** (`jobs.lever.co/<slug>` or `lever:<slug>`)
- **Ashby** (`jobs.ashbyhq.com/<slug>` or `ashby:<slug>`)
- **Workable** (`apply.workable.com/<slug>` or `workable:<slug>`)

---

## Why Outbound Teams & Recruiters Use This

- **Instant Tech-Stack Discovery:** Detects 35+ engineering, data, compliance, and GTM tools in job specs (`Snowflake`, `Databricks`, `dbt`, `OpenAI`, `SOC 2`, `HIPAA`, `Vanta`, `Salesforce`, `HubSpot`, `Clay`, `Gong`).
- **Actionable SDR Buying Triggers:** Flags velocity spikes, active security/compliance hiring windows, and AI/data infrastructure buildouts.
- **Roles Posted in Last 14 Days:** Instantly filter for companies actively hiring right now vs stale listings.
- **Native MCP Support:** Query live company hiring signals directly inside Claude, Cursor, or custom AI SDR agents.

---

## Pricing (Pay-Per-Event)

You are **only charged for reachable, successfully analyzed company boards** (`$0.015` per company board via `company-board-analyzed` event). Empty or invalid boards are free.

---

## The SignalFoundry B2B Intelligence Suite

Cross-reference your leads with our full suite of automated intelligence tools:

- [SMB Ad-Pixel & Booking Tech Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher) — Enrich local business leads with ad pixels, CRM stack, and outreach angles.
- [SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor) — Monitor competitor SaaS pricing plans, price hikes, and free tier removals.
- [AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor) — Audit website readiness for ChatGPT, Perplexity, and Claude search crawlers.

Need high-volume REST access across all 4 products in Clay or n8n? Check out the [SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev) ($29/mo for 25,000 monthly checks).
