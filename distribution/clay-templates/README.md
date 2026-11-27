# Clay HTTP Column Recipes & AI Prompts

Ready-to-copy integration templates for **Clay.com** tables. Turn any company domain or job board URL in your Clay table into enriched ad-spend, tech stack, and hiring intelligence without paying $1.00/credit for expensive legacy data providers.

---

## 1. Quick Setup in Clay (60 Seconds)

1. Open your Clay table.
2. Click **Add Column** ➔ search for **HTTP API** (or **Enrich data** ➔ **HTTP API**).
3. Set the Method to **POST**.
4. In the Headers section, add:
   - `Content-Type: application/json`
   - `X-API-Key: YOUR_SIGNALFOUNDRY_API_KEY` *(or use the free demo sandbox without a key)*
5. Pick any of the 4 recipes below.

---

## 2. Clay Recipes Catalog

### Recipe A: SMB Lead Tech, Pixel & Contact Enricher
* **URL:** `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/enrich/domain`
* **Method:** `POST`
* **Body (JSON):**
  ```json
  {
    "domain": "/Company Domain",
    "maxInternalPages": 2
  }
  ```
* **Useful Columns to Extract in Clay:**
  * `response.hasAdPixels` *(boolean)*
  * `response.detectedAdPixels` *(list of pixels: Meta, Google, TikTok, LinkedIn)*
  * `response.detectedTech` *(ServiceTitan, Jobber, GoHighLevel, Toast, Calendly, etc.)*
  * `response.salesSignals.leadScore` *(0-100)*
  * `response.salesSignals.pitchAngles` *(array of high-converting outreach angles)*
  * `response.contacts.emails` *(verified company emails)*
  * `response.contacts.phones` *(phone numbers)*

---

### Recipe B: Multi-ATS Hiring Intent & Tech Stack Scraper
* **URL:** `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/signals/hiring`
* **Method:** `POST`
* **Body (JSON):**
  ```json
  {
    "target": "/ATS Slug Or URL"
  }
  ```
  *(Accepts shorthand like `greenhouse:figma`, `lever:spotify`, `ashby:linear`, or `workable:doist`)*
* **Useful Columns to Extract in Clay:**
  * `response.openRoleCount` *(total open roles)*
  * `response.rolesPostedLast14Days` *(recent hiring surge)*
  * `response.detectedTech` *(Snowflake, dbt, OpenAI, SOC 2, Clay, Salesforce, HubSpot)*
  * `response.topHiringDepartments` *(departments aggressively hiring)*

---

### Recipe C: SaaS Pricing Page Extractor & Diff Monitor
* **URL:** `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/monitor/pricing`
* **Method:** `POST`
* **Body (JSON):**
  ```json
  {
    "url": "/Pricing Page URL"
  }
  ```
* **Useful Columns to Extract in Clay:**
  * `response.plans` *(array of normalized plans with monthly & annual pricing)*
  * `response.hasFreeTier` *(boolean)*
  * `response.diff.hasChanges` *(boolean - detected price hike or plan modifications)*

---

### Recipe D: AI-SEO, llms.txt & GEO Readiness Auditor
* **URL:** `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/audit/ai-readiness`
* **Method:** `POST`
* **Body (JSON):**
  ```json
  {
    "url": "/Website URL",
    "generateDraft": true
  }
  ```
* **Useful Columns to Extract in Clay:**
  * `response.aiReadinessScore` *(0-100)*
  * `response.hasLlmsTxt` *(boolean)*
  * `response.agencyPitchAngles` *(array of GEO / AI crawler audit angles)*
  * `response.suggestedLlmsTxt` *(ready-to-deploy markdown draft)*

---

## 3. High-Converting Clay AI Prompt Formula

After adding the HTTP column, create an **AI Formula Column** to write an individualized, highly specific icebreaker:

```text
Write a 2-sentence conversational cold email icebreaker to the founder of {{/Domain}}.

Use the enriched data below:
- Lead Score: {{/Enrichment/response/salesSignals/leadScore}}
- Detected Ad Pixels: {{/Enrichment/response/detectedAdPixels}}
- Detected Tech: {{/Enrichment/response/detectedTech}}
- Pitch Angles: {{/Enrichment/response/salesSignals/pitchAngles}}

Rules:
1. If they have Meta or Google ad pixels, compliment their active customer acquisition but reference their {{/Enrichment/response/detectedTech}} booking workflow.
2. If they have pitch angles, weave the first pitch angle naturally into the second sentence.
3. Keep it under 40 words, no buzzwords ("unleash", "skyrocket", "game changer"), no greeting.
```

---

## 4. API Keys & Upgrades

* **Live Demo Mode:** Test for free without an API key (up to 5 checks/hour).
* **Pro API ($29/mo):** 25,000 monthly credits across all endpoints. Get your license key at [buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ](https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ).
