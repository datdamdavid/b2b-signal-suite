# Clay HTTP API Columns + AI Cold-Email Prompts

Copy-paste setup for turning a Clay table into a B2B signal machine using the SignalFoundry Worker API.

## 0. Before You Start

You need:

- A Clay table with at least a `Website` column (company URL or domain).
- Your Worker base URL: `https://signal-suite-api.signalfoundry-labs.workers.dev`
- Your API key from Polar.sh, Stripe, or your admin master key.

All paid routes accept either header:

```http
X-API-Key: YOUR_API_KEY
```

or:

```http
Authorization: Bearer YOUR_API_KEY
```

The examples below use `X-API-Key`.

> The current `apps/direct-api/src/openapi.ts` defines four paid routes: `/v1/enrich/domain`, `/v1/signals/hiring`, `/v1/monitor/pricing`, and `/v1/audit/ai-readiness`. The audit route accepts `url` or `urls` (max 10) and returns `suggestedLlmsTxt` when `generateDraft` is true. If you are on an older deployment that returns `404`, use the fallback in **Step 5B**.

---

## 1. Column: Domain Enrichment

In Clay: **Add column -> Enrichment -> HTTP API**.

Use these settings:

| Field | Value |
|---|---|
| Name | `Domain Enrichment` |
| Method | `POST` |
| URL | `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/enrich/domain` |
| Headers | `X-API-Key: YOUR_API_KEY` |
| Headers | `Content-Type: application/json` |
| Body | JSON (see below) |

Body:

```json
{
  "domain": "{{Website}}",
  "maxInternalPages": 2
}
```

Notes:

- `domain` accepts either a bare domain or a full URL, so `{{Website}}` works as-is.
- For batches, send `"domains": ["a.com", "b.com"]` with up to 10 domains.
- Single-domain requests return one object. Batch requests return `{ "count": N, "results": [...] }`.
- Unreachable domains return `reachable: false`. Filter them out before spending AI credits. On the Apify Actor, only reachable domains are charged.

### Map these response fields

Add response fields in the Clay HTTP API column using these paths:

| Clay field name | JSON path | Type |
|---|---|---|
| `reachable` | `reachable` | boolean |
| `httpStatus` | `httpStatus` | number |
| `companyTitle` | `title` | string |
| `companyDescription` | `metaDescription` | string |
| `firstEmail` | `emails.0` | string |
| `firstPhone` | `phones.0` | string |
| `allEmails` | `emails` | array |
| `allPhones` | `phones` | array |
| `leadScore` | `salesSignals.leadScore` | number |
| `pitchAngles` | `salesSignals.pitchAngles` | array |
| `runningPaidAds` | `salesSignals.runningPaidAds` | boolean |
| `missingRetargetingPixel` | `salesSignals.missingRetargetingPixel` | boolean |
| `missingChatWidget` | `salesSignals.missingChatWidget` | boolean |
| `missingOnlineBooking` | `salesSignals.missingOnlineBooking` | boolean |
| `hasLlmsTxt` | `salesSignals.hasLlmsTxt` | boolean |
| `usesHttps` | `salesSignals.usesHttps` | boolean |
| `metaPixel` | `adPixels.metaPixel` | boolean |
| `metaPixelIds` | `adPixels.metaPixelIds` | array |
| `googleAds` | `adPixels.googleAds` | boolean |
| `googleAdsIds` | `adPixels.googleAdsIds` | array |
| `googleTagManager` | `adPixels.googleTagManager` | boolean |
| `gtmIds` | `adPixels.gtmIds` | array |
| `googleAnalytics4` | `adPixels.googleAnalytics4` | boolean |
| `ga4Ids` | `adPixels.ga4Ids` | array |
| `tiktokPixel` | `adPixels.tiktokPixel` | boolean |
| `linkedinInsight` | `adPixels.linkedinInsight` | boolean |
| `bookingAndScheduling` | `techStack.bookingAndScheduling` | array |
| `verticalSmbTools` | `techStack.verticalSmbTools` | array |
| `crmAndMarketing` | `techStack.crmAndMarketing` | array |
| `chatAndSupport` | `techStack.chatAndSupport` | array |
| `ecommerceAndPos` | `techStack.ecommerceAndPos` | array |
| `cms` | `techStack.cms` | array |
| `localBusinessName` | `localBusiness.name` | string |
| `localBusinessType` | `localBusiness.type` | string |
| `enrichedAt` | `enrichedAt` | string |

Then add a **Formula** column named `First Pitch Angle` and select the first item from the `pitchAngles` array. This is the value you will reference in email prompts as `{{salesSignals.pitchAngles}}`.

---

## 2. Column: ATS Hiring Signals

In Clay: **Add column -> Enrichment -> HTTP API**.

| Field | Value |
|---|---|
| Name | `ATS Hiring Signals` |
| Method | `POST` |
| URL | `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/signals/hiring` |
| Headers | `X-API-Key: YOUR_API_KEY` |
| Headers | `Content-Type: application/json` |
| Body | JSON (see below) |

Body:

```json
{
  "target": "{{ATS Target}}",
  "postedWithinDays": 30,
  "remoteOnly": false
}
```

`{{ATS Target}}` must be one of:

- `greenhouse:<slug>` (for example `greenhouse:stripe`)
- `lever:<slug>` (for example `lever:netflix`)
- `ashby:<slug>` (for example `ashby:linear`)
- `workable:<slug>`
- A full public ATS board URL such as `https://jobs.ashbyhq.com/linear`

If your Clay table only has a company domain, create a text column `ATS Target` and paste the correct shorthand. Do not send a bare company domain.

Optional body filters:

```json
{
  "target": "{{ATS Target}}",
  "keywords": ["engineer", "sales"],
  "techFilter": ["Snowflake", "dbt", "OpenAI"],
  "postedWithinDays": 14,
  "remoteOnly": true
}
```

### Map these response fields

| Clay field name | JSON path | Type |
|---|---|---|
| `companySlug` | `companySlug` | string |
| `ats` | `ats` | string |
| `totalOpenRoles` | `totalOpenRoles` | number |
| `matchedRolesCount` | `matchedRolesCount` | number |
| `rolesPostedLast14Days` | `rolesPostedLast14Days` | number |
| `remoteRoleCount` | `remoteRoleCount` | number |
| `salaryDisclosedCount` | `salaryDisclosedCount` | number |
| `companyTechStack` | `companyTechStack` | array |
| `buyingSignals` | `buyingSignals` | array |
| `topDepartments` | `topDepartments` | object |
| `jobs` | `jobs` | array |
| `fetchedAt` | `fetchedAt` | string |

---

## 3. Column: Competitor Pricing Monitor

In Clay: **Add column -> Enrichment -> HTTP API**.

| Field | Value |
|---|---|
| Name | `Pricing Monitor` |
| Method | `POST` |
| URL | `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/monitor/pricing` |
| Headers | `X-API-Key: YOUR_API_KEY` |
| Headers | `Content-Type: application/json` |
| Body | JSON (see below) |

Body:

```json
{
  "url": "{{Competitor Pricing URL}}"
}
```

Notes:

- The Worker stores a per-domain snapshot in Cloudflare KV.
- The first run creates the baseline. Later runs return real diffs.
- You can also pass a previous snapshot manually:

```json
{
  "url": "{{Competitor Pricing URL}}",
  "previousSnapshot": {{Previous Snapshot JSON}}
}
```

### Map these response fields

| Clay field name | JSON path | Type |
|---|---|---|
| `changed` | `changed` | boolean |
| `changeCount` | `changeCount` | number |
| `events` | `events` | array |
| `firstChangeSummary` | `events.0.summary` | string |
| `firstChangeType` | `events.0.type` | string |
| `firstChangePlan` | `events.0.planName` | string |
| `firstChangeBefore` | `events.0.before` | string/number |
| `firstChangeAfter` | `events.0.after` | string/number |
| `currentPageTitle` | `current.pageTitle` | string |
| `currentPlans` | `current.plans` | array |
| `hasFreeTier` | `current.hasFreeTier` | boolean |
| `hasAnnualDiscount` | `current.hasAnnualDiscount` | boolean |
| `hasEnterpriseCustomTier` | `current.hasEnterpriseCustomTier` | boolean |
| `hasUsageBasedPricing` | `current.hasUsageBasedPricing` | boolean |
| `fingerprint` | `current.fingerprint` | string |
| `capturedAt` | `current.capturedAt` | string |

Change event types: `plan_added`, `plan_removed`, `monthly_price_changed`, `annual_price_changed`, `free_tier_changed`, `enterprise_tier_changed`, `features_changed`.

---

## 4. Column: AI Readiness Audit

In Clay: **Add column -> Enrichment -> HTTP API**.

| Field | Value |
|---|---|
| Name | `AI Readiness Audit` |
| Method | `POST` |
| URL | `https://signal-suite-api.signalfoundry-labs.workers.dev/v1/audit/ai-readiness` |
| Headers | `X-API-Key: YOUR_API_KEY` |
| Headers | `Content-Type: application/json` |
| Body | JSON (see below) |

Body:

```json
{
  "url": "{{Website}}",
  "generateDraft": true
}
```

For batches, send `"urls": ["https://a.com", "https://b.com"]` with up to 10 URLs. Single-URL requests return one audit object. Batch requests return `{ "count": N, "results": [...] }`.

Actual response shape:

```json
{
  "input": "https://example.com",
  "domain": "example.com",
  "finalUrl": "https://example.com/",
  "reachable": true,
  "httpStatus": 200,
  "title": "Example Co",
  "metaDescription": "What we do...",
  "canonicalUrl": "https://example.com/",
  "hasSitemapXml": true,
  "jsonLdTypes": ["Organization", "WebSite"],
  "openGraphComplete": true,
  "llmsTxt": {
    "exists": false,
    "url": "https://example.com/llms.txt",
    "byteLength": 0,
    "hasH1Title": false,
    "hasBlockquoteSummary": false,
    "markdownLinkCount": 0
  },
  "llmsFullTxtExists": false,
  "aiCrawlers": {
    "GPTBot": "unspecified",
    "OAI-SearchBot": "unspecified",
    "ChatGPT-User": "unspecified",
    "ClaudeBot": "unspecified",
    "PerplexityBot": "unspecified",
    "Google-Extended": "unspecified",
    "Applebot-Extended": "unspecified",
    "CCBot": "unspecified"
  },
  "aiReadinessScore": 62,
  "agencyPitchAngles": [
    "No /llms.txt found — ChatGPT, Perplexity, Claude, and Gemini have no curated source to cite."
  ],
  "suggestedLlmsTxt": "# Example Co\n\n> What we do...\n\n## Key Pages\n- [Services](https://example.com/services)\n- [Contact](https://example.com/contact)\n",
  "auditedAt": "2026-01-01T00:00:00.000Z"
}
```

### Map these response fields

| Clay field name | JSON path | Type |
|---|---|---|
| `aiReadinessScore` | `aiReadinessScore` | number |
| `hasLlmsTxt` | `llmsTxt.exists` | boolean |
| `llmsTxtUrl` | `llmsTxt.url` | string |
| `llmsTxtByteLength` | `llmsTxt.byteLength` | number |
| `llmsTxtHasH1` | `llmsTxt.hasH1Title` | boolean |
| `llmsTxtHasSummary` | `llmsTxt.hasBlockquoteSummary` | boolean |
| `llmsTxtLinkCount` | `llmsTxt.markdownLinkCount` | number |
| `llmsFullTxtExists` | `llmsFullTxtExists` | boolean |
| `hasSitemapXml` | `hasSitemapXml` | boolean |
| `jsonLdTypes` | `jsonLdTypes` | array |
| `openGraphComplete` | `openGraphComplete` | boolean |
| `gptBotPolicy` | `aiCrawlers.GPTBot` | string |
| `claudeBotPolicy` | `aiCrawlers.ClaudeBot` | string |
| `perplexityBotPolicy` | `aiCrawlers.PerplexityBot` | string |
| `agencyPitchAngles` | `agencyPitchAngles` | array |
| `suggestedLlmsTxt` | `suggestedLlmsTxt` | string |
| `auditedAt` | `auditedAt` | string |

`aiCrawlers` values are `allowed`, `disallowed`, or `unspecified`. The audit route does not return a `checks` object, so map `llmsTxt.exists` and the top-level fields directly.

### 5B. Optional fallback for older deployments

If your Worker predates `/v1/audit/ai-readiness`, use the live `Domain Enrichment` column and add two Clay columns:

1. **Formula column: `AI Readiness Score`**

```text
(
  IF({{Domain Enrichment.hasLlmsTxt}}, 25, 0) +
  IF({{Domain Enrichment.usesHttps}}, 20, 0) +
  IF({{Domain Enrichment.companyDescription}} != "", 15, 0) +
  IF({{Domain Enrichment.bookingAndScheduling}} != "", 15, 0) +
  IF({{Domain Enrichment.leadScore}} >= 70, 25, 0)
)
```

Function names can vary slightly by Clay workspace. If a function is renamed in your account, use Clay's formula autocomplete to pick the equivalent. The scoring weights are a starting point, not a fixed standard.

2. **AI column: `Suggested Llms.txt`**

Use this prompt:

```text
You are an AI search visibility consultant. Write a complete, valid llms.txt file for {{companyName}} at {{Website}}.

Use only these verified signals:
- Title: {{Domain Enrichment.companyTitle}}
- Description: {{Domain Enrichment.companyDescription}}
- Booking/scheduling stack: {{Domain Enrichment.bookingAndScheduling}}
- Vertical tools: {{Domain Enrichment.verticalSmbTools}}
- Pitch angles: {{Domain Enrichment.pitchAngles}}

Output plain Markdown only, starting with "# {{companyName}}", followed by a one-sentence blockquote summary, then "## Key Pages", "## Services", and "## Contact". Do not invent URLs. If a URL is unknown, omit it. Keep it under 180 words.
```

Rename the AI output column to `suggestedLlmsTxt` so the prompt templates below can reference `{{suggestedLlmsTxt}}`.

---

## 5. Recommended Derived Columns

Create these once, then reference them in prompts:

| Column | Source |
|---|---|
| `First Email` | first item of `Domain Enrichment.emails` |
| `First Phone` | first item of `Domain Enrichment.phones` |
| `First Pitch Angle` | first item of `Domain Enrichment.pitchAngles` |
| `Vertical SMB Tools` | `Domain Enrichment.verticalSmbTools` joined with `, ` |
| `Booking Stack` | `Domain Enrichment.bookingAndScheduling` joined with `, ` |
| `Ad Pixel Summary` | `Domain Enrichment.adPixels` fields |
| `Suggested Llms.txt` | `AI Readiness Audit.suggestedLlmsTxt` |
| `Hiring Trigger` | `ATS Hiring Signals.rolesPostedLast14Days` |
| `Pricing Trigger` | `Pricing Monitor.firstChangeSummary` |

---

## 6. Three AI Cold-Email Prompt Templates

Create a Clay **AI** column named `Cold Email`. Choose one prompt per campaign. Keep the output plain text so it can be pasted into Instantly, Smartlead, Lemlist, HubSpot, or your CRM.

The prompt tokens below match the API JSON paths (`{{salesSignals.pitchAngles}}`, `{{techStack.verticalSmbTools}}`, `{{suggestedLlmsTxt}}`). If your Clay workspace only resolves column names, create columns with those names or replace each token with the matching Clay column reference before running the prompt.

### Template 1: Paid-Ad Pixel Gap (agency / growth offer)

```text
You are a senior outbound strategist for a paid-media agency. Write a short cold email to {{companyName}} ({{Website}}).

Verified signals:
- Lead score: {{Domain Enrichment.leadScore}}
- Pitch angles: {{salesSignals.pitchAngles}}
- Ad pixels: {{Domain Enrichment.metaPixel}} Meta, {{Domain Enrichment.googleAds}} Google Ads, {{Domain Enrichment.tiktokPixel}} TikTok
- Booking stack: {{Domain Enrichment.bookingAndScheduling}}
- Vertical SMB tools: {{techStack.verticalSmbTools}}

Rules:
1. Open with one specific observation from the pitch angles. Do not say "I noticed" or "I hope this finds you well."
2. Connect the observation to a likely revenue leak in one sentence.
3. Offer one concrete next step, not a demo dump.
4. Keep it under 95 words.
5. Sound like a human operator, not an AI.
6. No emojis, no exclamation marks, no fake case studies.

Return:
SUBJECT: one specific subject line under 7 words
BODY: the email
FOLLOW-UP: one 25-word follow-up
```

### Template 2: Vertical Stack Upgrade (SaaS / integration offer)

```text
You are an outbound strategist for a vertical SaaS integration partner. Write a cold email to {{companyName}}.

Verified stack signals:
- Vertical SMB tools: {{techStack.verticalSmbTools}}
- Booking and scheduling: {{Domain Enrichment.bookingAndScheduling}}
- CRM and marketing: {{Domain Enrichment.crmAndMarketing}}
- Pitch angles: {{salesSignals.pitchAngles}}
- Hiring signal: {{ATS Hiring Signals.rolesPostedLast14Days}} new roles in the last 14 days

Rules:
1. Name one tool from {{techStack.verticalSmbTools}} or the booking stack and explain the workflow gap it usually creates.
2. Tie the gap to one measurable outcome: missed bookings, slow lead response, or manual data entry.
3. If the hiring signal is above zero, mention that growth is likely increasing the pain.
4. Ask one low-friction question that can be answered in one sentence.
5. Keep it under 110 words. No buzzwords. No emojis.

Return:
SUBJECT: under 8 words
BODY: the email
PS: one short proof-style line with no invented numbers
```

### Template 3: AI Search Visibility (llms.txt offer)

```text
You are an AI search visibility consultant. Write a cold email to {{companyName}} about their AI-readiness gap.

Verified signals:
- AI readiness score: {{AI Readiness Audit.aiReadinessScore}}
- Has llms.txt: {{AI Readiness Audit.llmsTxt.exists}}
- Suggested llms.txt draft: {{suggestedLlmsTxt}}
- Pitch angles: {{salesSignals.pitchAngles}}
- Vertical SMB tools: {{techStack.verticalSmbTools}}

Rules:
1. Open with the concrete gap: their site is invisible to AI answer engines because the llms.txt file is missing or incomplete.
2. Reference one detail from the suggested draft to prove the work is already done.
3. Explain the business impact in one sentence: buyers using ChatGPT, Claude, and Perplexity cannot find or cite them.
4. Offer to send the finished llms.txt file, not a meeting.
5. Keep it under 100 words. No emojis. No hype.

Return:
SUBJECT: under 8 words
BODY: the email
CTA: one short sentence offering the finished file
```

---

## 7. QA Checklist

- [ ] `X-API-Key` is set on every HTTP API column.
- [ ] `Content-Type: application/json` is set on every POST.
- [ ] `domain` values are bare domains or full URLs, not company names.
- [ ] `target` values are valid ATS shorthands or public ATS board URLs.
- [ ] Batch enrichment uses `domains` with no more than 10 items.
- [ ] The first pricing run is treated as a baseline, not a change.
- [ ] `reachable: false` rows are filtered out before spending AI credits.
- [ ] `leadScore >= 70` is the default outreach threshold.
- [ ] `suggestedLlmsTxt` is mapped from `AI Readiness Audit.suggestedLlmsTxt` with `generateDraft: true`.
- [ ] Every prompt references real Clay columns, not hard-coded company names.

## 8. Credit and Error Handling

- `/v1/enrich/domain` costs 1 credit per domain submitted. The Apify Actor charges only for reachable domains.
- `/v1/signals/hiring`, `/v1/monitor/pricing`, and `/v1/audit/ai-readiness` cost 1 credit per call or URL.
- `GET /v1/account/usage` is free and returns remaining monthly credits.
- `401` means missing or invalid API key.
- `429` means the monthly quota or demo rate limit was hit.
- `404` means the route is not deployed. Check `/openapi.json` and use the Step 5B fallback for the audit column if needed.
- Log `httpStatus` and `reachable` in Clay so you can retry only real failures.
