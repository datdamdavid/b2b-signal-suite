# Production n8n Outbound & Intelligence Workflows

Ready-to-import, production-tested n8n workflow templates powered by the **SignalFoundry API** and **Apify Store Actors**. 

Every workflow is pre-configured with the live production endpoint (`https://signal-suite-api.signalfoundry-labs.workers.dev`). You can import them directly into any self-hosted or cloud n8n instance in seconds.

---

## 1-Click Import Catalog

| Workflow | 1-Click Import URL (Copy & Paste in n8n) | Target Audience | Key Integrations |
| :--- | :--- | :--- | :--- |
| **1. Google Maps to Scored Cold Email Signals** | `https://raw.githubusercontent.com/datdamdavid/b2b-signal-suite/main/distribution/n8n-workflows/google-maps-to-cold-email-signals.json` | Cold email agencies, lead gen operators | Apify Google Maps Scraper, SignalFoundry SMB Enricher, HubSpot/Sheets |
| **2. Multi-ATS Hiring Intent & SDR Alerts** | `https://raw.githubusercontent.com/datdamdavid/b2b-signal-suite/main/distribution/n8n-workflows/ats-hiring-intent-sdr-alerts.json` | B2B SDRs, recruiting agencies, sales teams | Greenhouse, Lever, Ashby, Workable, Slack, Teams |
| **3. Competitor SaaS Pricing Diff Monitor** | `https://raw.githubusercontent.com/datdamdavid/b2b-signal-suite/main/distribution/n8n-workflows/competitor-saas-pricing-slack-monitor.json` | Founders, Product Managers, Growth teams | SignalFoundry Pricing Monitor, Cloudflare KV, Slack Webhooks |

---

## How to Import Into n8n (30 Seconds)

1. Open your n8n workspace.
2. In the top-right corner of the canvas, click **... (Workflow menu)** ➔ **Import from URL** (or **Import from File**).
3. Paste one of the raw GitHub URLs from the table above (or download and drag-and-drop the JSON file).
4. Click **Import**. The complete canvas with error handling, branching, and formatting will load immediately.

---

## Workflow Details & Node Guides

### Workflow 1: Google Maps to Scored Cold Email Signals (`google-maps-to-cold-email-signals.json`)

Transforms raw local business search results into highly personalized, high-converting outbound outreach campaigns.

```mermaid
flowchart LR
    A["Apify Google Maps Dataset"] --> B["Split In Batches (50)"]
    B --> C["SignalFoundry SMB Enricher"]
    C --> D{"Filter: Lead Score >= 70"}
    D -- Yes --> E["Format CRM / Cold Email Row"]
    D -- No --> F["Discard Unqualified"]
    E --> G["Google Sheets / HubSpot / Clay"]
```

* **What it checks per domain:**
  * Active Meta, Google, TikTok, or LinkedIn ad tracking pixels (verifies they are actively spending money on advertising).
  * Booking & CRM software (ServiceTitan, Jobber, GoHighLevel, Mindbody, Toast, Calendly).
  * Verified public contact emails, telephone numbers, and social profiles.
  * Deterministic Outbound Lead Score (0–100) and ready-to-paste cold email pitch angles.
* **Setup:**
  1. In the **Enrich Domain via SignalFoundry** HTTP Request node, add header `X-API-Key: YOUR_POLAR_OR_ADMIN_KEY`. *(Leave empty to test against the free rate-limited demo sandbox!)*
  2. In the **Apify Google Maps Dataset** node, set your Apify `datasetId` and `token` (or enable the included **Sample Domain List** fallback node to test immediately with zero external accounts).

---

### Workflow 2: Multi-ATS Hiring Intent & SDR Alerts (`ats-hiring-intent-sdr-alerts.json`)

Monitors your target prospect accounts across Greenhouse, Lever, Ashby, and Workable to catch high-intent hiring surges before competitors.

```mermaid
flowchart LR
    A["Schedule: Daily / Weekly"] --> B["SignalFoundry Hiring API"]
    B --> C{"Any roles posted in last 14 days?"}
    C -- Yes --> D["Format Slack Markdown Block"]
    D --> E["Incoming Webhook (Slack / Discord / Teams)"]
    C -- No --> F["Silent Finish"]
```

* **Target format examples:**
  * `ashby:linear`
  * `greenhouse:figma`
  * `lever:spotify`
  * `workable:doist`
  * Or any full board URL (`https://boards.greenhouse.io/...`).
* **Triggers emitted:**
  * Detected tech stack tools (`Snowflake`, `Databricks`, `dbt`, `OpenAI`, `SOC 2`, `Clay`, `Salesforce`, `HubSpot`).
  * Velocity surge: open role count, remote percentage, and roles posted in the last 14 days.

---

### Workflow 3: Competitor SaaS Pricing Diff Monitor (`competitor-saas-pricing-slack-monitor.json`)

Tracks competitor pricing pages weekly and notifies your team only when meaningful changes occur.

* **Detections:**
  * Price increases or decreases (e.g. $20/mo ➔ $25/mo).
  * New pricing tiers launched or grandfathered plans retired.
  * Free plan removed or restricted.
  * Feature gate or seat minimum modifications.
* **Built-in State Storage:**
  * Backed by Cloudflare Workers KV. The first run saves a baseline fingerprint; subsequent runs compare against the previous snapshot and emit structured diff events.

---

## Authentication & API Keys

All workflows work with:
1. **Free Demo Sandbox:** Omit `X-API-Key` to run up to 5 free domain enrichments per hour.
2. **Pro Unlimited API ($29/mo):** Subscribe at [buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ](https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ) for 25,000 monthly checks across all endpoints.
3. **Pay-Per-Event (Apify Store):** If running inside Apify's cloud ecosystem, use our Pay-Per-Event Actors at [apify.com/signalfoundry-labs](https://apify.com/signalfoundry-labs) ($0.004–$0.02 per check).
