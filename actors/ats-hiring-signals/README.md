# ATS Hiring Intent & Tech-Stack Scraper (Greenhouse, Lever, Ashby, Workable)

**Extract live company tech stacks (Snowflake, dbt, SOC 2, OpenAI, Salesforce, Clay), salary bands, and 14-day hiring velocity straight from public ATS boards — from $15.00 per 1,000 company boards.**

> **Pay-Per-Event Pricing:** **$0.015 per analyzed company board** (`$15.00 / 1,000 boards`). Invalid, unreachable, or 404 boards are **$0**. Apify's **$5 free monthly credit** analyzes **333 company boards free**.

---

## Why Scrape Public ATS Boards Directly?

Job descriptions reveal a company's real tech stack and active budget **months before technographic databases update.** Instead of burning proxies on LinkedIn or Indeed, this Actor queries the official public JSON endpoints of **Greenhouse, Lever, Ashby, and Workable** in parallel and extracts:

- **42+ Tech, Compliance & GTM Signals:** Detects data/AI infrastructure (`Snowflake`, `Databricks`, `BigQuery`, `dbt`, `Airflow`, `Kafka`, `OpenAI`, `Anthropic`, `LangChain`, `RAG / Vector DB`, `MCP`), cloud/eng (`AWS`, `GCP`, `Azure`, `Kubernetes`, `Terraform`, `Datadog`, `TypeScript`, `Python`, `Rust`), security/compliance (`SOC 2`, `ISO 27001`, `HIPAA`, `FedRAMP`, `GDPR`, `Vanta / Drata`, `CrowdStrike / Okta`), and GTM/RevOps (`Salesforce`, `HubSpot`, `Clay`, `Gong`, `Outreach / Salesloft`, `Marketo`, `NetSuite`, `Stripe Billing`).
- **Auto-Generated SDR Buying Signals:** Instantly flags high hiring velocity (`>= 5` roles opened in the last 14 days), active security/compliance windows, modern data warehouse investments, GTM stack signals, and AI/LLM engineering buildouts.
- **Disclosed Salary Bands & Workplace Type:** Parses structured compensation ranges (plus text-extracted `$min–$max` bands), `remote` / `hybrid` / `onsite` classification, and exact `ageDays` per posting.
- **Company Summary or Job-Level Output:** Emit one rich `CompanyHiringSummary` per target (default) or explode into one row per matched job (`outputMode: "jobs"`).

---

## Supported ATS Platforms

Pass full board URLs or fast `platform:slug` shorthands in `targets`:

| ATS Platform | Public Board URL Format | Shorthand Format |
| :--- | :--- | :--- |
| **Greenhouse** | `https://boards.greenhouse.io/<slug>` | `greenhouse:<slug>` |
| **Lever** | `https://jobs.lever.co/<slug>` | `lever:<slug>` |
| **Ashby** | `https://jobs.ashbyhq.com/<slug>` | `ashby:<slug>` |
| **Workable** | `https://apply.workable.com/<slug>` | `workable:<slug>` |

---

## Transparent Pricing (`$15.00 / 1,000 Company Boards`)

You are billed **only** when a company board is reachable and successfully analyzed (`company-board-analyzed` event = `$0.015`, regardless of whether the company has 3 or 300 open roles). Unrecognized targets, timeouts, and HTTP 404/error boards are skipped and never charged.

| Board Volume | Total Cost | Cost per Company Board | Typical Alternative (Job-Board Intent / Clay Waterfall) |
| :--- | :---: | :---: | :--- |
| **100 boards** | **$1.50** | $0.015 | $15 – $40 |
| **333 boards** | **$5.00** *(Free Apify credit)* | $0.015 | $50 – $120 |
| **1,000 boards** | **$15.00** | $0.015 | $150 – $400 |
| **10,000 boards** | **$150.00** | $0.015 | $1,000+ / mo enterprise intent data |

- **No monthly subscription required** — pay only for successfully analyzed company boards.
- **Hard spending cap supported** — set your Max Total Charge in Apify Console and the Actor stops cleanly when reached.
- **Zero proxy or headless browser overhead** — hits public ATS JSON APIs directly with 5x parallel concurrency.

---

## Sample Output (Table View)

Export directly to **CSV, Excel, JSON, or Google Sheets**, or stream into Clay, HubSpot, Salesforce, or n8n:

| Company | ATS | Total Open Roles | New (14d) | Remote Roles | With Salary | Detected Tech Stack | SDR Buying Signals |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| `linear` | `ashby` | 18 | 6 | 16 | 14 | `TypeScript`, `React`, `PostgreSQL`, `GraphQL`, `OpenAI` | High hiring velocity: 6 roles opened in the past 14 days; Active AI/LLM engineering buildout |
| `cloudflare` | `greenhouse` | 214 | 31 | 42 | 128 | `Rust`, `Go`, `Kubernetes`, `Terraform`, `Snowflake`, `Cloudflare` | High hiring velocity: 31 roles opened in the past 14 days; Active security/compliance requirements (SOC 2, FedRAMP); Modern data warehouse investment |
| `vanta` | `ashby` | 47 | 11 | 29 | 38 | `AWS`, `TypeScript`, `Snowflake`, `dbt`, `OpenAI`, `Anthropic` | High hiring velocity: 11 roles opened in the past 14 days; Active security/compliance requirements (SOC 2, ISO 27001, HIPAA, Vanta / Drata); GTM/RevOps stack signals in job specs (Salesforce, Clay, Gong) |
| `ramp` | `ashby` | 64 | 14 | 12 | 59 | `Python`, `TypeScript`, `Snowflake`, `dbt`, `Kafka`, `AWS` | High hiring velocity: 14 roles opened in the past 14 days; Modern data warehouse investment (Snowflake/Databricks/dbt roles active); GTM/RevOps stack signals in job specs (Salesforce, HubSpot) |

### Sample JSON Record (`outputMode: "company_summary"`)

```json
{
  "companySlug": "vanta",
  "ats": "ashby",
  "totalOpenRoles": 47,
  "matchedRolesCount": 12,
  "rolesPostedLast14Days": 11,
  "remoteRoleCount": 29,
  "salaryDisclosedCount": 38,
  "topDepartments": {
    "Engineering": 19,
    "Sales": 14,
    "Product": 6,
    "Security": 5,
    "Marketing": 3
  },
  "companyTechStack": [
    "AWS",
    "Anthropic",
    "Kubernetes",
    "OpenAI",
    "PostgreSQL",
    "Python",
    "React",
    "Snowflake",
    "TypeScript",
    "dbt"
  ],
  "buyingSignals": [
    "High hiring velocity: 11 roles opened in the past 14 days",
    "Active security/compliance requirements (SOC 2, ISO 27001, HIPAA, Vanta / Drata)",
    "GTM/RevOps stack signals in job specs (Salesforce, Clay, Gong)",
    "Modern data warehouse investment (Snowflake/Databricks/dbt roles active)",
    "Active AI/LLM engineering buildout"
  ],
  "jobs": [
    {
      "jobId": "8f2a4c10-91b3-4e2d-a8f1-1234567890ab",
      "companySlug": "vanta",
      "ats": "ashby",
      "title": "Senior Analytics Engineer",
      "department": "Engineering",
      "location": "Remote (US)",
      "workplaceType": "remote",
      "publishedAt": "2026-11-28T16:20:00.000Z",
      "ageDays": 5,
      "salaryMin": 180000,
      "salaryMax": 215000,
      "salaryCurrency": "USD",
      "detectedTechStack": ["Python", "Snowflake", "dbt"],
      "complianceSignals": ["SOC 2"],
      "gtmSignals": ["Salesforce"],
      "applyUrl": "https://jobs.ashbyhq.com/vanta/8f2a4c10-91b3-4e2d-a8f1-1234567890ab"
    }
  ],
  "fetchedAt": "2026-12-03T18:00:00.000Z"
}
```

---

## What Data Does It Extract?

| Category | Extracted Signals & Fields |
| :--- | :--- |
| **Hiring Velocity & Counts** | `totalOpenRoles`, `matchedRolesCount`, `rolesPostedLast14Days`, `remoteRoleCount`, `salaryDisclosedCount`, `topDepartments` |
| **Data, AI & Cloud Stack** | `Snowflake`, `Databricks`, `BigQuery`, `dbt`, `Airflow`, `Kafka`, `OpenAI`, `Anthropic`, `LangChain`, `RAG / Vector DB`, `MCP`, `AWS`, `GCP`, `Azure`, `Kubernetes`, `Terraform`, `Docker`, `Datadog`, `Cloudflare`, `TypeScript`, `Python`, `Go`, `Rust`, `React`, `Next.js`, `PostgreSQL`, `GraphQL` |
| **Compliance & Security Signals** | `SOC 2`, `ISO 27001`, `HIPAA`, `FedRAMP`, `GDPR`, `Vanta / Drata`, `CrowdStrike / Okta` |
| **GTM & RevOps Stack** | `Salesforce`, `HubSpot`, `Clay`, `Gong`, `Outreach / Salesloft`, `Marketo`, `NetSuite`, `Stripe Billing` |
| **Per-Job Compensation & Meta** | `jobId`, `title`, `department`, `location`, `workplaceType`, `publishedAt`, `ageDays`, `salaryMin`, `salaryMax`, `salaryCurrency`, `applyUrl` |
| **Buying Intent Triggers** | Pre-computed `buyingSignals[]` ready for Clay enrichment columns, CRM scoring, or outbound first-line personalization |

---

## Who Uses This & ROI

- **B2B SaaS Sales & RevOps Teams:** Monitor 500 target accounts weekly for `buyingSignals` (e.g., *"Active security/compliance requirements (SOC 2, FedRAMP)"* or *"Modern data warehouse investment"*) for **$7.50/week** — replacing $15,000+/yr intent subscriptions.
- **Technical & Executive Recruiting Agencies:** Pull every newly posted role (`postedWithinDays: 14`) with disclosed salary bands (`salaryMin` / `salaryMax`) across 1,000 VC-backed startups for **$15**.
- **Outbound & Clay Agencies:** Enrich an account list with `companyTechStack` and `rolesPostedLast14Days` to trigger hyper-relevant outbound (*"Saw you opened 6 roles in the last 14 days and are scaling Snowflake + dbt..."*).
- **VC & Private Equity Sourcing Teams:** Track department-level hiring velocity (`topDepartments`) across portfolio competitors and Series A/B prospects.

---

## Input Parameters

| Field | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `targets` *(required)* | `string[]` | `["https://jobs.ashbyhq.com/linear", "https://boards.greenhouse.io/cloudflare"]` | Public ATS board URLs or shorthands (`ashby:linear`, `greenhouse:cloudflare`, `lever:figma`, `workable:company`). |
| `keywords` | `string[]` | `[]` | Optional filter: only return jobs matching at least one keyword in `title`, `department`, or `detectedTechStack`. |
| `techFilter` | `string[]` | `[]` | Optional filter: only return jobs mentioning specific tools (e.g., `["Snowflake", "dbt", "OpenAI"]`). |
| `postedWithinDays` | `integer` (1–365) | *(none)* | Optional filter: only return roles opened or updated within the last N days. |
| `remoteOnly` | `boolean` | `false` | When `true`, restricts matched jobs to `workplaceType === "remote"`. |
| `outputMode` | `string` | `"company_summary"` | `"company_summary"` emits one aggregated company record per board (with nested `jobs[]`, up to 200 per company); `"jobs"` emits one flat row per matched job. |

---

## Instant Start: UI, API, Clay/n8n & MCP

### 1. Apify Console (No-Code + CSV/Excel Export)
1. Click **Try for free** above.
2. Paste your list of ATS board URLs or `platform:slug` targets into **ATS Board URLs or Shorthands**.
3. Click **Start**, inspect the **B2B Hiring Intent Overview** table, and click **Export → CSV / Excel / JSON**.

### 2. Batch API (`curl` / Clay / n8n / Make.com)

Run a batch and receive dataset items synchronously:

```bash
curl -X POST "https://api.apify.com/v2/acts/signalfoundry-labs~ats-tech-hiring-intent-signals/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "targets": ["ashby:linear", "greenhouse:cloudflare"],
    "postedWithinDays": 14,
    "outputMode": "company_summary"
  }'
```

### 3. Real-Time Single-Company Standby REST API (Clay HTTP Column)

Enrich a single target account in real time inside Clay, n8n, or webhooks without waiting for a container cold start:

```bash
curl -X POST "https://signalfoundry-labs--ats-tech-hiring-intent-signals.apify.actor/api/signals" \
  -H "Authorization: Bearer YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "target": "ashby:linear", "remoteOnly": false }'
```

### 4. Native MCP Server (Claude Desktop, Cursor & AI Agents)

Connect directly via Apify's MCP server (`https://mcp.apify.com`) or the Standby `/mcp` endpoint. Exposed tool:

- **`analyze_company_hiring_signals`** — accepts `{ "target": "ashby:linear", "keywords": ["Engineer"], "remoteOnly": false }` and returns the full JSON hiring summary (capped at 50 jobs per board for LLM context efficiency).

---

## Accuracy, Limitations & FAQ

- **How does billing work for failed or invalid boards?**
  If a target string is malformed, the ATS slug does not exist (HTTP 404), or the upstream ATS endpoint returns an HTTP error/timeout, the Actor logs a warning, skips the dataset row, and **charges `$0`**. You are only billed `$0.015` when a valid public board responds and is analyzed.
- **Does `companyTechStack` reflect all open roles or only filtered roles?**
  Company-level metrics (`totalOpenRoles`, `rolesPostedLast14Days`, `topDepartments`, `companyTechStack`, `buyingSignals`) are computed across **all** open roles on the board so you never miss account-wide signals, while `matchedRolesCount` and `jobs[]` reflect your optional `keywords`, `techFilter`, `postedWithinDays`, and `remoteOnly` filters.
- **How are salaries extracted?**
  On **Lever** and **Ashby**, structured compensation fields are read directly when provided by the employer. On **Greenhouse**, **Workable**, and unstructured descriptions, the Actor parses explicit USD salary ranges (e.g., `$150,000 - $190,000` or `$150k–$190k`). Roles without disclosed compensation return `null`.
- **What if a company uses Workday, iCIMS, or a custom career page?**
  This Actor targets the four public JSON ATS APIs (**Greenhouse, Lever, Ashby, Workable**) for 100% structured reliability without browser/proxy costs. Custom or private boards not hosted on those four platforms will return an unrecognized target error (`$0` charged).

---

## The SignalFoundry B2B Intelligence Suite

Combine this Actor with our other Pay-Per-Event B2B intelligence tools:

- **[SMB Ad-Pixel, Booking Tech & Contact Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher)** — Enrich local business websites with ad pixels, vertical booking tech, contacts, and auto-generated cold-email pitch angles (`$4 / 1,000 domains`).
- **[SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor)** — Track competitor SaaS pricing tiers, price hikes, and free-tier removals over time (`$20 / 1,000 pages`).
- **[AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor)** — Audit website readiness for ChatGPT, Perplexity, and Claude crawlers and auto-generate `/llms.txt`.
- **[B2B Security & Compliance Auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor)** — Detect SOC 2 Type II, ISO 27001, HIPAA badges, Trust Centers (Vanta, Drata, SafeBase), and `security.txt`.

Need high-volume REST access across the full suite in Clay or n8n? Check out the **[SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev)** ($29/mo for 25,000 monthly checks).
