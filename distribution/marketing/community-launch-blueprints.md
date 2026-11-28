# SignalFoundry Community Launch Blueprints (HN, Reddit, Product Hunt)

*Battle-tested copy tailored for high-converting developer and founder communities.*

---

## 1. Reddit Post (`r/SaaS`, `r/SideProject`, `r/GrowthHacking`)

**Title:**  
`We got tired of paying $600/mo for stale Apollo & BuiltWith data, so we built an open edge signal engine (with a 0-signup CLI to test)`

**Post Body:**
```markdown
Hey everyone,

If you do any outbound sales or B2B prospecting, you’ve probably hit this wall:
- BuiltWith charges $495/mo just to look up what tech a website uses.
- Apollo charges $99+/seat, but 40%+ of the contacts and tech stacks are 6 months out of date because they crawl the web on slow batch cycles.
- Email verification tools charge $20-$100/mo and only return a blackbox "valid: true" with zero diagnostic info.

A few months ago, we decided to solve this for our own pipelines: instead of paying a vendor to read from a stale database, why not inspect target websites directly at the edge in real-time?

We built SignalFoundry — a serverless edge engine running on Cloudflare Workers that does three things in <180ms:
1. **Live Ad-Pixel & Booking Stack Detection:** Queries live domains and parses Meta Pixel, Google Ads (AW-), TikTok, and vertical booking tools (ServiceTitan, Jobber, Mindbody, Toast, Calendly, GoHighLevel).
2. **Email Deliverability & DoH MX Lookups:** Uses Cloudflare 1.1.1.1 DNS-over-HTTPS to verify live MX hostnames/priorities, catches 5,000+ disposable domains, and auto-corrects typos (e.g. gmai.com -> gmail.com).
3. **ATS Hiring Velocity Tracking:** Extracts tech stack adoption and salary bands from Greenhouse, Lever, Ashby, and Workable boards.

### Test it in 10 seconds (no signup, no email required):
Run this in your terminal:
```bash
npx signalfoundry-cli enrich calendly.com
```

Or test your own email / domain in our live interactive browser sandbox:
👉 https://signal-suite-api.signalfoundry-labs.workers.dev

### Architecture & Pricing:
- **Zero Fixed Overhead:** Runs completely on Cloudflare Workers edge nodes across 300+ cities globally.
- **Fair Pricing:** Rather than $500/mo, we offer 25,000 monthly credits for $29/mo on Polar.sh (or $19/mo on RapidAPI).
- **Native MCP Server:** For AI engineers using Claude Desktop or Cursor, we published an open-source MCP server (`npx signalfoundry-mcp`).

Would love feedback on the latency and accuracy from anyone running outbound or building data pipelines!
```

---

## 2. Hacker News (`Show HN`)

**Title:**  
`Show HN: SignalFoundry – Real-time B2B data validation and tech-stack signals at the edge`

**Post Body:**
```markdown
Hi HN,

We built SignalFoundry (https://signal-suite-api.signalfoundry-labs.workers.dev), an edge API that validates email deliverability and extracts commercial tech signals from target domains in real time.

Most B2B data providers (Apollo, ZoomInfo, BuiltWith) sell snapshots from multi-month crawl cycles. This creates freshness latency: businesses frequently swap booking software or remove ad pixels, yet cached databases continue serving stale records.

SignalFoundry runs live inspections at runtime on Cloudflare Workers:
1. Email Verification: Uses Cloudflare DNS-over-HTTPS (1.1.1.1) to resolve MX hostnames and priorities dynamically, runs local-part Shannon entropy analysis to detect bot/random strings, and applies domain typo auto-correction.
2. Web Tech Signals: Fetches live HTML across internal hops to identify ad tracking pixels (Meta, Google Ads, TikTok, LinkedIn) and vertical booking systems (ServiceTitan, Jobber, Mindbody, Toast, Calendly).
3. ATS Signals: Parses Greenhouse, Lever, Ashby, and Workable API feeds to extract tech stack hiring requirements (Snowflake, dbt, SOC 2, Clay).

You can test the CLI without creating an account:
$ npx signalfoundry-cli enrich stripe.com

We also published an MCP server on npm for AI agents:
$ npx signalfoundry-mcp

OpenAPI 3.1 specification: https://signal-suite-api.signalfoundry-labs.workers.dev/openapi.json
Machine-readable manifest: https://signal-suite-api.signalfoundry-labs.workers.dev/llms.txt

We’d love to hear your thoughts on edge-based real-time data inspection vs. traditional bulk database caching.
```

---

## 3. Product Hunt Launch Blueprint

* **Name:** SignalFoundry B2B Intelligence
* **Tagline:** Replace $500/mo B2B data tools with a real-time Edge API
* **Pricing:** Free Sandbox / $29/mo Pro (25k credits)
* **First Comment:**
```markdown
Hey Product Hunt! 👋

Most B2B enrichment databases are fundamentally broken: they charge $500+/month for data that was crawled 90 days ago.

We built SignalFoundry to bring real-time edge computing to sales intelligence:
⚡ Sub-180ms live domain inspection (Meta pixels, booking tools, emails, pitch angles)
✉️ DNS-over-HTTPS email deliverability with typo auto-correction
🤖 Native MCP server for Claude, Cursor, and AI agents
📊 Plug-and-play HTTP templates for Clay, n8n, and Make

Check out the interactive playground on our homepage — 0 signup required!
```
