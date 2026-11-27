# Apify Store + Community Launch Pack

Complete copy for publishing the Apify Actors (three core signal Actors plus the AI SEO auditor), submitting the three n8n workflows to the Creator Hub, and launching value-first posts in the communities where Clay, n8n, and cold-email operators already hang out.

Replace every `YOUR_*` placeholder before publishing.

---

## 1. Positioning

### One-liner

> Four B2B signal APIs for the price of one: SMB ad-pixel and booking-tech enrichment, ATS hiring intent, SaaS pricing diffs, and AI-search readiness audits, built for Clay, n8n, Make, and AI SDR agents.

### Ideal customer

- Cold-email agencies selling to local service businesses.
- Clay and n8n operators building outbound lists.
- SDR and RevOps teams that need buying triggers, not another static database.
- Competitive-intel and product-marketing teams tracking SaaS pricing changes.
- AI agent builders who want structured B2B signals through REST or MCP.

### Proof points

- No browser automation. Fast HTTP-first enrichment.
- Only charge for reachable, successfully enriched results on the SMB Actor.
- Native MCP Standby mode on all four Actors.
- One unified Worker API with 25,000 monthly credits on the $29/mo plan.
- Real fields, not vanity scores: `salesSignals.pitchAngles`, `techStack.verticalSmbTools`, `rolesPostedLast14Days`, `changed`, `events`, `aiReadinessScore`, `suggestedLlmsTxt`, and more.

### Pricing ladder

| Channel | Offer | Price |
|---|---|---|
| Apify Store | Pay per event | $0.004 to $0.02 per successful result |
| Direct API | Pro plan | $29/mo, 25,000 credits |
| MCP | Standby server | Included with Actor usage |
| n8n templates | Free | Lead magnet for the paid API |

---

## 2. Apify Store SEO

Set these in the Apify Console Store listing. The Actor package names stay the same; only the public Store title, description, categories, and tags change.

### 2.1 Actor 1: SMB Lead Enricher

**Actor name:** `smb-lead-pixel-tech-enricher`

**Recommended Store title (51 chars):**

```text
SMB Lead Enricher: Ad Pixels, Booking Tech & Emails
```

**Alternate SEO titles:**

```text
Google Maps SMB Lead Enricher: Pixels, Tech Stack, Emails
SMB Ad Pixel & Booking Tech Scraper for Clay and MCP
```

**Short description (under 160 chars):**

```text
Enrich SMB domains with Meta/Google/TikTok ad pixels, ServiceTitan/Jobber/Mindbody booking tech, emails, phones, and cold-email pitch angles.
```

**Long description:**

```text
Turn Google Maps websites, Yelp links, or CSV domains into agency-ready leads in one fast HTTP pass.

This Actor detects the paid-ad and operations stack behind local service businesses, then returns verified contact details and ready-to-use cold-email angles. It is built for cold-email agencies, Clay operators, n8n builders, and AI SDR teams that need buying signals instead of another static lead list.

What you get per domain:
- Meta Pixel IDs, Google Ads AW- IDs, GTM IDs, GA4 IDs, TikTok Pixel, LinkedIn Insight Tag, Hotjar, and Microsoft Clarity.
- Vertical booking and operations tools: ServiceTitan, Jobber, Housecall Pro, Workiz, Mindbody, Boulevard, Vagaro, Zenoti, Jane App, NexHealth, Zocdoc, Toast POS, OpenTable, Resy.
- CRM and chat stack: GoHighLevel, HubSpot, Podium, Birdeye, Intercom, Drift, Crisp, Tidio, LiveChat, Zendesk.
- De-obfuscated business emails, normalized phones, social links, and LocalBusiness JSON-LD metadata.
- A 0-100 lead score and plain-English pitch angles such as "Running Google Ads without Meta retargeting pixel."

Modes:
- Batch mode for 10 to 50,000 domains.
- Standby REST and native MCP server for Claude, Cursor, and custom agents.

You are only charged for reachable, successfully enriched domains.
```

**Primary category:** `LEAD_GENERATION` (Lead generation)

**Additional categories:** `AUTOMATION` (Automation), `MCP_SERVERS` (MCP servers)

**Tags:**

```text
google maps, smb leads, ad pixels, meta pixel, google ads, booking software, email finder, clay, mcp, sales intelligence
```

**Best keywords to repeat in the README:**

```text
SMB lead enricher, Google Maps lead enrichment, ad pixel detector, Meta Pixel scraper, Google Ads tag detector, ServiceTitan detection, Jobber detection, Mindbody detection, booking tech stack, cold email pitch angles, Clay enrichment, n8n lead enrichment, MCP lead enricher
```

**Input example:**

```json
{
  "domains": [
    "calendly.com",
    "getjobber.com"
  ],
  "maxInternalPages": 2,
  "concurrency": 8,
  "onlyReachable": true
}
```

**Output highlights:**

```text
domain, title, emails, phones, adPixels, techStack, localBusiness, salesSignals.leadScore, salesSignals.pitchAngles
```

**README outline:**

```text
H1: SMB Lead Enricher: Ad Pixels, Booking Tech & Contact Finder
H2: What you get per domain
H2: Supported ad pixels and tech stack
H2: How to use with Google Maps Scraper
H2: How to use with Clay
H2: How to use with n8n
H2: MCP and Standby API
H2: Pricing and PPE event
H2: FAQ
```

---

### 2.2 Actor 2: ATS Hiring Signals

**Actor name:** `ats-tech-hiring-intent-signals`

**Recommended Store title (49 chars):**

```text
ATS Hiring Signals: Tech Stack & Job Post Scraper
```

**Alternate SEO titles:**

```text
Greenhouse, Lever, Ashby Hiring Intent & Tech Stack Scraper
ATS Job Post Scraper: Tech Stack, Salary Bands, Buying Signals
```

**Short description (under 160 chars):**

```text
Extract company tech stacks, salary bands, 14-day hiring velocity, and buying signals from Greenhouse, Lever, Ashby, and Workable boards.
```

**Long description:**

```text
Turn public ATS job boards into B2B buying-intent data.

This Actor reads Greenhouse, Lever, Ashby, and Workable boards and returns one normalized company summary per target. It detects the tools a company is hiring for, the departments growing fastest, salary transparency, remote policy, compliance requirements, and the GTM stack mentioned in job specs.

Use it for:
- SDR and outbound teams looking for high-velocity hiring triggers.
- Recruiters and talent-intel teams mapping tech stacks.
- RevOps teams spotting companies investing in Snowflake, dbt, OpenAI, SOC 2, Salesforce, Clay, or Gong.
- AI agents that need structured company hiring signals through MCP.

What you get per company:
- Total open roles, matched roles, roles posted in the last 14 days, remote role count, and salary-disclosed count.
- Company tech stack across 35+ engineering, data, AI, compliance, and GTM tools.
- Buying signals such as high hiring velocity, active security/compliance hiring, modern data warehouse investment, and AI/LLM buildout.
- Normalized job rows with title, department, location, workplace type, salary range, apply URL, and detected stack.

No proxies. No browser. Public ATS endpoints only.
```

**Primary category:** `LEAD_GENERATION` (Lead generation)

**Additional categories:** `JOBS` (Jobs), `MCP_SERVERS` (MCP servers)

**Tags:**

```text
ats, hiring signals, greenhouse, lever, ashby, workable, job scraper, tech stack, sales intelligence, mcp
```

**Best keywords to repeat in the README:**

```text
ATS hiring signals, Greenhouse job scraper, Lever job scraper, Ashby job scraper, Workable job scraper, company tech stack detector, hiring velocity, salary band extractor, buying intent signals, Clay hiring signals, n8n hiring alerts, MCP hiring signals
```

**Input example:**

```json
{
  "targets": [
    "https://jobs.ashbyhq.com/linear",
    "https://boards.greenhouse.io/cloudflare"
  ],
  "postedWithinDays": 14,
  "remoteOnly": false,
  "outputMode": "company_summary"
}
```

**Output highlights:**

```text
companySlug, ats, totalOpenRoles, rolesPostedLast14Days, companyTechStack, buyingSignals, jobs
```

**README outline:**

```text
H1: ATS Hiring Signals: Greenhouse, Lever, Ashby & Workable
H2: Why hiring data is a buying signal
H2: Supported ATS platforms
H2: Company summary fields
H2: Job-level fields
H2: How to use with Clay
H2: How to use with n8n
H2: MCP and Standby API
H2: Pricing and PPE event
H2: FAQ
```

---

### 2.3 Actor 3: SaaS Pricing Monitor

**Actor name:** `saas-pricing-tier-diff-monitor`

**Recommended Store title (52 chars):**

```text
SaaS Pricing Monitor: Tier Extractor & Change Alerts
```

**Alternate SEO titles:**

```text
Competitor Pricing Page Scraper & Price Change Monitor
SaaS Pricing Tier Extractor with Snapshot Diff Alerts
```

**Short description (under 160 chars):**

```text
Extract SaaS pricing tiers into clean JSON and detect price hikes, new plans, removed free tiers, and feature changes on a schedule.
```

**Long description:**

```text
Track competitor SaaS pricing without manual screenshots.

This Actor parses pricing pages into normalized plan tiers, saves a snapshot in a named Apify Key-Value Store, and emits exact before/after change events on later runs. It is built for competitive-intel teams, product marketers, founders, and RevOps operators who need to know when a competitor changes price, packaging, or free-tier limits.

What you get:
- Plan names, monthly prices, annual monthly-equivalent prices, currencies, and billing models.
- Free-tier, free-trial, enterprise-custom, and usage-based pricing flags.
- Feature bullets and call-to-action text per plan.
- A stable fingerprint per page.
- Change events: plan added, plan removed, monthly price changed, annual price changed, free tier changed, enterprise tier changed, features changed.
- Optional webhook alert when a diff is detected.

Run it weekly on autopilot and send diffs to Slack, Teams, Discord, HubSpot, or your CRM.
```

**Primary category:** `AUTOMATION` (Automation)

**Additional categories:** `LEAD_GENERATION` (Lead generation), `MCP_SERVERS` (MCP servers)

**Tags:**

```text
pricing intelligence, competitor monitoring, price tracking, saas pricing, pricing page scraper, competitive intelligence, mcp
```

**Best keywords to repeat in the README:**

```text
SaaS pricing monitor, competitor pricing tracker, pricing page scraper, price change alert, plan diff monitor, pricing tier extractor, free tier tracker, competitive intelligence, Clay pricing monitor, n8n pricing alerts, MCP pricing monitor
```

**Input example:**

```json
{
  "pricingUrls": [
    "https://linear.app/pricing",
    "https://www.notion.so/pricing"
  ],
  "stateStoreName": "saas-pricing-snapshots",
  "onlyEmitChanges": true,
  "webhookUrl": "https://hooks.slack.com/services/REPLACE/WITH/YOUR/WEBHOOK"
}
```

**Output highlights:**

```text
url, changed, changeCount, events, current.plans, current.hasFreeTier, current.fingerprint
```

**README outline:**

```text
H1: SaaS Pricing Monitor: Tier Extractor & Plan Diff Alerts
H2: What counts as a pricing change
H2: Normalized plan schema
H2: How snapshot diffing works
H2: Slack and webhook alerts
H2: How to schedule weekly runs
H2: How to use with Clay
H2: MCP and Standby API
H2: Pricing and PPE event
H2: FAQ
```

---

### 2.4 Actor 4: AI SEO & llms.txt GEO Auditor

**Actor name:** `ai-seo-llms-txt-geo-auditor`

**Recommended Store title (59 chars):**

```text
AI SEO & llms.txt GEO Auditor (ChatGPT, Perplexity, Claude)
```

**Alternate SEO titles:**

```text
AI Search Readiness Auditor: llms.txt, Robots & Schema
AI SEO & llms.txt GEO Auditor for ChatGPT & Perplexity
```

**Short description (under 160 chars):**

```text
Audit AI-search readiness: llms.txt, AI crawler robots.txt rules, JSON-LD, sitemap, Open Graph, a 0-100 score, and a generated llms.txt draft.
```

**Long description:**

```text
Find out whether AI answer engines can find, read, and cite a website.

This Actor audits a site's AI-search readiness in one pass: /llms.txt and /llms-full.txt presence, AI crawler policies in robots.txt, JSON-LD types, Open Graph completeness, sitemap.xml, canonical URL, and metadata. It returns a deterministic 0-100 readiness score, plain-English agency pitch angles, and a ready-to-deploy llms.txt draft generated from the site's top internal links and sitemap.

Built for SEO agencies, AI-visibility consultants, Clay and n8n operators, and AI agent builders who need a concrete GEO audit instead of a vague score.
```

**Primary category:** `SEO_TOOLS` (SEO tools)

**Additional categories:** `AI` (AI), `MCP_SERVERS` (MCP servers)

**Tags:**

```text
ai seo, llms.txt, geo, chatgpt, perplexity, claude, robots.txt, schema, structured data, mcp
```

**Input example:**

```json
{
  "urls": [
    "https://cloudflare.com",
    "https://calendly.com"
  ],
  "concurrency": 8,
  "onlyReachable": true,
  "generateDraft": true
}
```

**Output highlights:**

```text
aiReadinessScore, llmsTxt, llmsFullTxtExists, aiCrawlers, jsonLdTypes, openGraphComplete, hasSitemapXml, agencyPitchAngles, suggestedLlmsTxt
```

**README outline:**

```text
H1: AI SEO & llms.txt GEO Readiness Auditor
H2: What AI search readiness means
H2: llms.txt and llms-full.txt checks
H2: AI crawler robots.txt policies
H2: Readiness score and pitch angles
H2: How to use with Clay
H2: How to use with n8n
H2: MCP and Standby API
H2: Pricing and PPE event
H2: FAQ
```

---

## 3. Apify PPE Pricing Settings

Set these in **Apify Console -> Actor -> Publication -> Monetization -> Pay per event**.

### Actor 1: SMB Lead Enricher

| Setting | Value |
|---|---|
| Pricing model | Pay per event |
| Event name | `domain-enriched` |
| Price per event | `$0.004` |
| Charge condition | One successful, reachable enriched domain |
| Free results | Optional: 10 to 20 results to improve trial conversion |
| Max charge per run | Optional guardrail: `$5.00` |

### Actor 2: ATS Hiring Signals

| Setting | Value |
|---|---|
| Pricing model | Pay per event |
| Event name | `company-board-analyzed` |
| Price per event | `$0.015` |
| Charge condition | One successfully analyzed company ATS board |
| Free results | Optional: 5 to 10 boards |
| Max charge per run | Optional guardrail: `$7.50` |

### Actor 3: SaaS Pricing Monitor

| Setting | Value |
|---|---|
| Pricing model | Pay per event |
| Event name | `pricing-page-analyzed` |
| Price per event | `$0.02` |
| Charge condition | One successfully parsed pricing page |
| Free results | Optional: 5 pages |
| Max charge per run | Optional guardrail: `$10.00` |

### Actor 4: AI SEO & llms.txt GEO Auditor

| Setting | Value |
|---|---|
| Pricing model | Pay per event |
| Event name | `site-ai-audited` |
| Price per event | `$0.01` suggested; confirm in Apify Console |
| Charge condition | One successfully audited reachable site |
| Free results | Optional: 10 sites |
| Max charge per run | Optional guardrail: `$5.00` |

### Store pricing copy

```text
Pay only for successful results. No monthly minimum.

SMB Lead Enricher: $0.004 per reachable enriched domain ($4 per 1,000).
ATS Hiring Signals: $0.015 per analyzed company board ($15 per 1,000).
SaaS Pricing Monitor: $0.02 per analyzed pricing page ($20 per 1,000).
AI SEO & llms.txt GEO Auditor: $0.01 per audited site ($10 per 1,000).

Failed or unreachable pages are not charged. Apify handles billing and receipts.
```

### Payout settings

- Connect Wise or bank transfer under **Apify Settings -> Billing / Payouts**.
- Confirm tax details before the first payout.
- Keep the same payout entity across all four Actors.

---

## 4. n8n Creator Hub Submission Copy

Submit each workflow separately. Attach or link the matching JSON file from `distribution/n8n-workflows/`:

- `google-maps-to-cold-email-signals.json`
- `competitor-saas-pricing-slack-monitor.json`
- `ats-hiring-intent-sdr-alerts.json`

### 4.1 Submission: Google Maps to Cold Email Signals

**Template name:**

```text
Google Maps to Cold Email Signals with SMB Lead Enrichment
```

**Short description:**

```text
Turn an Apify Google Maps dataset into CRM-ready cold-email rows with ad pixels, emails, phones, lead scores, and pitch angles.
```

**Categories:** `Sales`, `Marketing`, `Data & Analytics`

**Nodes used:** Manual Trigger, Schedule Trigger, HTTP Request, Code, Split In Batches, IF, Set, NoOp

**How it works:**

```text
1. Pulls a Google Maps Scraper dataset from Apify, or uses the included sample domain list.
2. Normalizes website fields into clean domains.
3. Loops through domains one at a time.
4. Calls POST /v1/enrich/domain with the X-API-Key header.
5. Keeps only leads where salesSignals.leadScore is 70 or higher.
6. Formats email, phone, adPixels, pitch angle, booking stack, and vertical SMB tools into a CRM/Sheets-ready row.
```

**Setup:**

```text
1. Replace YOUR_WORKER with your Cloudflare Worker host.
2. Replace YOUR_API_KEY with your SignalFoundry API key.
3. Replace YOUR_DATASET_ID and YOUR_APIFY_TOKEN, or enable the sample domain list.
4. Connect the formatted output to HubSpot, Salesforce, Google Sheets, Airtable, or Clay.
5. Optional: enable the daily Schedule Trigger.
```

**Customize:**

```text
- Change the lead-score threshold in the IF node.
- Change maxInternalPages in the enrich request body.
- Add a Google Sheets append node after "Format Outreach Row".
- Swap the Apify dataset for any CSV or CRM source that outputs a website field.
```

**Need help:**

```text
Open an issue in the repository or reply to the template comments with the exact node that failed. Include the HTTP status code and response body, but never paste your API key.
```

**Author bio:**

```text
Building practical B2B signal infrastructure for Clay, n8n, and AI SDR teams.
```

**Tags:**

```text
cold email, google maps, lead enrichment, smb, clay, apify, sales
```

---

### 4.2 Submission: Competitor SaaS Pricing Slack Monitor

**Template name:**

```text
Competitor SaaS Pricing Monitor with Slack Alerts
```

**Short description:**

```text
Check competitor pricing pages weekly, detect plan and price changes, and post a formatted diff summary to Slack.
```

**Categories:** `Marketing`, `Sales`, `Data & Analytics`

**Nodes used:** Schedule Trigger, Code, HTTP Request, IF, NoOp

**How it works:**

```text
1. Runs every Monday at 09:00.
2. Builds a list of competitor pricing URLs.
3. Calls POST /v1/monitor/pricing for each URL.
4. Checks whether changed is true.
5. Sends a Slack webhook message with the URL, change count, and every diff summary.
```

**Setup:**

```text
1. Replace YOUR_WORKER and YOUR_API_KEY.
2. Edit the Competitor URLs Code node with your real competitors.
3. Replace the Slack webhook URL with your incoming webhook.
4. Run once to create the KV baseline, then let the weekly schedule handle the rest.
```

**Customize:**

```text
- Change the schedule to daily or monthly.
- Swap Slack for Teams, Discord, HubSpot, Pipedrive, or any webhook.
- Add an IF condition for monthly_price_changed only.
- Send high-priority changes to a different channel.
```

**Need help:**

```text
Include the pricing URL, the HTTP status, and the events array in your question. Do not paste your API key or Slack webhook secret.
```

**Tags:**

```text
pricing, competitor monitoring, slack, saas, alerts, competitive intelligence
```

---

### 4.3 Submission: ATS Hiring Intent SDR Alerts

**Template name:**

```text
Daily ATS Hiring Intent Alerts for SDR Teams
```

**Short description:**

```text
Check an ATS board daily, detect new roles in the last 14 days, and send a hiring-intent alert to Slack or your CRM.
```

**Categories:** `Sales`, `Data & Analytics`, `Communication`

**Nodes used:** Schedule Trigger, HTTP Request, IF, NoOp

**How it works:**

```text
1. Runs daily at 08:00.
2. Calls POST /v1/signals/hiring with a Greenhouse, Lever, Ashby, or Workable target.
3. Checks rolesPostedLast14Days.
4. Sends an alert with the company, new-role count, total open roles, tech stack, and buying signals.
```

**Setup:**

```text
1. Replace YOUR_WORKER and YOUR_API_KEY.
2. Set target to a valid ATS shorthand such as ashby:linear or greenhouse:stripe.
3. Replace the Slack webhook URL with your Slack or CRM webhook.
4. Optional: enable the multiple-target Code node for a list of companies.
```

**Customize:**

```text
- Change the 14-day trigger to a different threshold in the IF node.
- Add techFilter or keywords to narrow the signal.
- Route high-velocity companies to a dedicated SDR channel.
- Add a HubSpot or Pipedrive node instead of Slack.
```

**Need help:**

```text
Include the ATS target, HTTP status, and response body. Never share your API key.
```

**Tags:**

```text
ats, hiring, sdr, greenhouse, lever, ashby, workable, sales alerts
```

---

## 5. Community Launch Posts

Use these as starting drafts. Replace bracketed numbers with your real results. Do not invent stats. Disclose that you built the tool. Read each community's self-promotion rules before posting.

### 5.1 r/coldemail

**Title:**

```text
I enriched local service business sites for ad-pixel gaps. Here is the exact signal stack I used.
```

**Body:**

```text
Most local service businesses are running some kind of paid traffic, but the follow-up stack is usually broken. I have been testing a simple enrichment pass on SMB websites before writing any cold email.

The signals I check first:

1. Google Ads tag present but no Meta Pixel. That usually means they are buying search traffic without retargeting the people who bounce.
2. Booking or vertical ops tool present (ServiceTitan, Jobber, Mindbody, Calendly, Boulevard). This tells you the sales motion and the likely integration pain.
3. No chat or AI receptionist widget. Speed-to-lead is usually the easiest angle.
4. No llms.txt and weak AI-search visibility. This is a newer angle, but it is getting replies from owners who care about being found in ChatGPT and Perplexity.

I turned this into a repeatable workflow: domain in, lead score and plain-English pitch angle out. Example output:

- Lead score: 87
- Pitch angle: "Running Google Ads without Meta retargeting pixel"
- Stack: ServiceTitan, Calendly, GoHighLevel
- Email: first verified business email on the site

I am not saying the score is magic. The useful part is that the pitch angle is specific enough to write the first line without guessing.

For anyone doing SMB outbound: what signal would you add to this list? I am especially curious whether hiring data or booking-stack data has produced better replies for you.

Disclosure: I built the enrichment API behind this workflow. Happy to share the exact field mapping or the n8n JSON if useful.
```

**First comment:**

```text
Here is the workflow JSON and the Clay column setup: [LINK]. No email gate. If you run it, I would love to see which pitch angle gets the best reply rate.
```

---

### 5.2 r/n8n

**Title:**

```text
Built 3 n8n workflows for SMB lead signals, ATS hiring intent, and competitor pricing diffs. Free JSON inside.
```

**Body:**

```text
I have been building a small B2B signal stack and turned the three main use cases into importable n8n workflows.

Workflow 1: Google Maps -> Cold Email Signals
- Apify Google Maps dataset or sample domain list
- SplitInBatches
- HTTP Request to /v1/enrich/domain
- IF salesSignals.leadScore >= 70
- Set node formats email, phone, adPixels, and salesSignals.pitchAngles[0]

Workflow 2: Competitor SaaS Pricing -> Slack
- Weekly Schedule Trigger
- Code node with competitor URLs
- HTTP Request to /v1/monitor/pricing
- IF changed === true
- Slack webhook with a formatted diff summary

Workflow 3: ATS Hiring Intent -> SDR Alerts
- Daily Schedule Trigger
- HTTP Request to /v1/signals/hiring
- IF rolesPostedLast14Days > 0
- Slack/CRM alert with tech stack and buying signals

The JSON is here: [LINK]

A few n8n-specific notes:
- The HTTP Request nodes use `X-API-Key` and `Content-Type: application/json`.
- The SMB workflow loops with SplitInBatches and falls back to a sample domain list if you do not have an Apify dataset yet.
- The pricing workflow relies on server-side KV snapshots, so the first run is a baseline and later runs return diffs.
- All webhook URLs are placeholders. Swap them for Slack, Teams, Discord, or your CRM.

What would you change? I am considering adding a Google Sheets append node and a dedupe step before the enrichment call.
```

**First comment:**

```text
Direct links to the three JSON files and setup notes: [LINK]. If you hit an import error, tell me which n8n version you are on and I will fix the JSON.
```

---

### 5.3 r/clay

**Title:**

```text
Clay HTTP API recipe: 3 enrichment columns + 3 cold-email prompts (copy-paste)
```

**Body:**

```text
I put together a Clay recipe for teams that want buying signals in the table before writing outbound.

The setup uses three HTTP API columns:

1. Domain Enrichment -> POST /v1/enrich/domain
   Body: `{ "domain": "{{Website}}", "maxInternalPages": 2 }`
   Returns: ad pixels, booking tech, vertical SMB tools, emails, phones, lead score, and pitch angles.

2. ATS Hiring Signals -> POST /v1/signals/hiring
   Body: `{ "target": "{{ATS Target}}", "postedWithinDays": 30 }`
   Returns: rolesPostedLast14Days, companyTechStack, buyingSignals.

3. Competitor Pricing Monitor -> POST /v1/monitor/pricing
   Body: `{ "url": "{{Competitor Pricing URL}}" }`
   Returns: changed, changeCount, events, current.plans.

I also included a fourth AI-readiness column with a fallback recipe, because the dedicated `/v1/audit/ai-readiness` route is not live in every deployment yet. The fallback derives an AI-readiness score from the enrichment fields and generates a `suggestedLlmsTxt` value in Clay.

The part that matters most for reply rates is the prompt layer. Three templates that worked best so far:

- Paid-ad pixel gap: uses `{{salesSignals.pitchAngles}}` and the ad-pixel flags.
- Vertical stack upgrade: uses `{{techStack.verticalSmbTools}}` and the booking stack.
- AI search visibility: uses `{{suggestedLlmsTxt}}` and the llms.txt gap.

Full copy-paste guide with field paths and prompts: [LINK]

If you are a Clay power user, I would love feedback on the response mapping. I mapped arrays as arrays and then used a formula column for the first pitch angle. Is there a cleaner way to pick `pitchAngles[0]` in Clay?
```

**First comment:**

```text
Here is the full guide with the exact JSON paths and all three prompts: [LINK]. Disclosure: I built the API, but the column recipe works with any endpoint that returns the same fields.
```

---

### 5.4 Indie Hackers

**Title:**

```text
Launching a $29/mo B2B signal API after building 3 Apify Actors. Here is the math and what I would change.
```

**Body:**

```text
I am launching a small B2B signal business with two revenue channels:

1. Four Apify Actors on pay-per-event.
2. One unified Cloudflare Worker API at $29/mo.

The product does four things:
- Enriches SMB domains with ad pixels, booking tech, emails, phones, and pitch angles.
- Extracts hiring intent and tech stacks from Greenhouse, Lever, Ashby, and Workable boards.
- Monitors SaaS pricing pages and emits plan-level diffs.
- Audits AI-search readiness, AI crawler policies, and generates a suggested llms.txt draft.

Why this shape:
- Apify gives distribution and billing without hosting costs.
- The Worker gives recurring revenue and a single API key across all four API routes.
- The n8n and Clay templates are free lead magnets for the paid API.
- MCP support makes the same data usable inside Claude, Cursor, and custom agents.

Unit economics I am watching:
- Apify revenue share: 80% to the developer.
- SMB enrichment event: $0.004 per reachable domain.
- ATS board analysis: $0.015 per company.
- Pricing page analysis: $0.02 per page.
- Direct API: $29/mo for 25,000 credits, which is roughly $0.0011 per call at full usage.

The part I am still unsure about:
- Whether buyers want four separate signals or one bundled signal API.
- Whether the free n8n templates will drive paid API signups or just downloads.
- How much of the market cares about MCP versus REST.

I am publishing the workflows and the Clay recipes for free. The paid product is the hosted API and the maintained signal quality, not the JSON.

If you have launched a developer or data product before: what would you test first, pricing or distribution?
```

**First comment:**

```text
Links to the Apify Actors, the n8n templates, and the Clay guide: [LINK]. I will share the first 30 days of numbers in a follow-up, including signups, activation, and churn.
```

---

### 5.5 Show HN

**Title:**

```text
Show HN: B2B signal API for Clay/n8n (ad pixels, ATS hiring, pricing, AI SEO)
```

**Body:**

```text
I built a small B2B signal API that returns structured sales triggers instead of static lead records.

It exposes four paid endpoints:

- POST /v1/enrich/domain: detects Meta/Google/TikTok ad pixels, booking and vertical SMB tools (ServiceTitan, Jobber, Mindbody, Calendly, GoHighLevel), de-obfuscated emails, phones, a lead score, and plain-English pitch angles.
- POST /v1/signals/hiring: reads Greenhouse, Lever, Ashby, and Workable boards and returns company tech stacks, salary bands, 14-day hiring velocity, and buying signals.
- POST /v1/monitor/pricing: parses SaaS pricing pages into plan JSON and diffs them against a stored snapshot.
- POST /v1/audit/ai-readiness: audits AI crawler rules, llms.txt, JSON-LD, sitemap, and Open Graph, scores AI-search readiness, and generates a suggested llms.txt draft.

There is also a live demo on the landing page and an OpenAPI 3.1 spec at /openapi.json. The enrichment, hiring, and pricing Actors also run on Apify with pay-per-event pricing and native MCP standby servers.

Technical notes:
- TypeScript on Cloudflare Workers.
- Shared core package for the Apify Actors and the Worker.
- SSRF-safe HTTP client, no browser automation.
- Cloudflare KV for API keys, quotas, and pricing snapshots.
- Polar.sh license keys for the $29/mo plan.

What I am looking for:
- Feedback on the response schema. Are the field names useful for Clay, n8n, and AI agents?
- Feedback on the pricing model. Is $29/mo for 25,000 credits reasonable for this data?
- Anyone using MCP in production who can tell me what the standby server should return differently.

No sign-up wall for the demo. The API key is only required for paid routes. I will be here to answer questions.
```

**First comment:**

```text
Direct links: landing page [LINK], OpenAPI spec [LINK], n8n workflows [LINK], Clay guide [LINK]. The Apify Actors are linked from the landing page. Happy to answer anything about the scraping logic or the pricing model.
```

---

## 6. Seven-Day Launch Sequence

### Day 1: Apify

- Publish all three Actors.
- Set PPE events and prices.
- Add the SEO titles, descriptions, categories, and tags.
- Run each Actor once on a public sample to generate a clean run history.
- Add a README section with a Clay example and an n8n example.

### Day 2: n8n Creator Hub

- Submit the three workflows.
- Include the JSON links and setup notes.
- Add screenshots of the IF and Set nodes.
- Reply to every comment within 24 hours.

### Day 3: r/n8n

- Post the n8n workflow thread.
- Lead with the workflow mechanics, not the paid API.
- Share the JSON directly.
- Ask for one specific piece of feedback.

### Day 4: r/coldemail

- Post the signal-stack thread.
- Share the actual signal list and one example output.
- Do not drop a link in the title.
- Put the link in the first comment and disclose that you built the tool.

### Day 5: r/clay

- Post the Clay column recipe.
- Share the field mapping and prompt templates.
- Ask a real Clay question so the thread becomes a discussion, not an ad.

### Day 6: Indie Hackers

- Post the build log and unit economics.
- Share what you are unsure about.
- Promise a 30-day follow-up with real numbers.

### Day 7: Show HN

- Post in the morning US time.
- Keep the title factual.
- Answer every technical question.
- Do not ask for upvotes or share the link in other communities on the same day.

---

## 7. UTM and Tracking

Use one UTM pattern per channel:

```text
https://signal-suite-api.signalfoundry-labs.workers.dev/?utm_source=apify&utm_medium=store&utm_campaign=smb_enricher
https://signal-suite-api.signalfoundry-labs.workers.dev/?utm_source=reddit&utm_medium=community&utm_campaign=coldemail_signal_stack
https://signal-suite-api.signalfoundry-labs.workers.dev/?utm_source=reddit&utm_medium=community&utm_campaign=n8n_workflows
https://signal-suite-api.signalfoundry-labs.workers.dev/?utm_source=reddit&utm_medium=community&utm_campaign=clay_recipe
https://signal-suite-api.signalfoundry-labs.workers.dev/?utm_source=indiehackers&utm_medium=community&utm_campaign=launch_math
https://signal-suite-api.signalfoundry-labs.workers.dev/?utm_source=hn&utm_medium=community&utm_campaign=show_hn
```

Track:

- Landing page visits.
- Demo enrichments.
- Checkout starts.
- Paid conversions.
- Apify Actor runs.
- n8n template imports, if the platform exposes them.

---

## 8. Launch Guardrails

- Do not invent customer counts, revenue, or reply-rate stats. Use real numbers or brackets.
- Disclose your affiliation in every community post.
- Read each subreddit's self-promotion rules before posting.
- Do not DM strangers with links.
- Do not scrape personal data. The Actors are built for public business and job-board data.
- Respect robots.txt and rate limits.
- Never publish API keys, webhook URLs, or customer data in screenshots.
- Keep the free templates genuinely useful even if nobody buys the paid API.
- Answer questions with specifics, not a sales pitch.
- If a community removes a post, ask the moderators what would make it acceptable instead of reposting.
