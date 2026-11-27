# AI SEO, llms.txt & GEO Readiness Auditor (Clay, n8n, Make & MCP)

Audit any website's visibility in AI answer engines such as **ChatGPT, Perplexity, Claude, Gemini, and Copilot** in one fast pass. Turn missing `llms.txt` files, blocked AI crawlers, and weak structured data into **ready-to-send agency sales triggers**.

---

## What You Get Per Site

- **`llms.txt` & `llms-full.txt` checks:** Existence, URL, byte length, H1 title, blockquote summary, markdown link count, and a generated spec-compliant `llms.txt` draft based on the site's top internal links and sitemap URLs.
- **AI Crawler Policies (`aiCrawlers`):** Parses `robots.txt` groups accurately and reports `allowed`, `disallowed`, or `unspecified` for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`, and `CCBot`.
- **GEO & Structured Data:** Title, meta description, canonical URL, `sitemap.xml`, JSON-LD `@type` values, and Open Graph completeness.
- **AI Readiness Score (`aiReadinessScore`):** A deterministic 0-100 score covering crawl access, `llms.txt`, structured data, sitemap, and metadata.
- **Agency Pitch Angles (`agencyPitchAngles`):** Plain-English gaps such as *"No /llms.txt found"*, *"robots.txt blocks AI crawlers: GPTBot, ClaudeBot"*, or *"No JSON-LD structured data detected"*.

---

## Modes Supported

1. **Batch Mode:** Drop 10 to 50,000 URLs into `urls` via the Apify UI, Clay, n8n, or Make.com.
2. **Standby REST + Native MCP Server (`/mcp`):** Connect directly to Claude, Cursor, or custom AI agents via `https://mcp.apify.com` or the Standby URL. REST endpoint: `POST /api/audit { "url": "https://example.com" }`. MCP tool: `audit_ai_search_readiness`.

---

## Pricing (Pay-Per-Event)

You are **only charged for reachable, successfully audited sites** (`$0.006` per site via `site-ai-audited` event). Failed or dead URLs are free.

---

## The SignalFoundry B2B Intelligence Suite

Cross-reference your leads with our full suite of automated intelligence tools:

- [SMB Ad-Pixel & Booking Tech Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher) — Enrich local business leads with ad pixels, CRM stack, and outreach angles.
- [ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals) — Detect company tech stacks (Snowflake, dbt, SOC 2, Clay) and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- [SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor) — Monitor competitor SaaS pricing plans, price hikes, and free tier removals.

Need high-volume REST access across all 4 products in Clay or n8n? Check out the [SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev) ($29/mo for 25,000 monthly checks).
