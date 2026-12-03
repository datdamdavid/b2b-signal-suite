# SignalFoundry n8n + Clay B2B Enrichment & Hiring-Intent Pack (v1)

Import-ready **n8n workflows** and **Clay.com HTTP API column templates** for live B2B ad-pixel detection, multi-ATS hiring velocity monitoring (Greenhouse, Lever, Ashby, Workable), and Cloudflare DoH MX email deliverability cleaning.

---

## What's Included

| File | What It Does |
| :--- | :--- |
| `01-smb-ad-pixel-lead-enricher.n8n.json` | Webhook/Manual trigger → `POST /v1/enrich/domain` → IF `leadScore >= 60` → formats Hot Lead vs. Nurture CRM fields (ad pixels, pitch angles, emails, LinkedIn). |
| `02-ats-hiring-revops-intent-monitor.n8n.json` | Daily 9 AM Schedule → `POST /v1/signals/hiring` across your ATS watchlist → flags `rolesPostedLast14Days >= 5` or HubSpot/Salesforce/Clay job-spec signals → formats Slack/CRM SDR alert. |
| `03-email-mx-deliverability-cleaner.n8n.json` | Webhook/List → `POST /v1/validate/email` → Switch node routing `DELIVERABLE` (send to sequencer), `RISKY` (quarantine/catch-all review), and `UNDELIVERABLE` (suppress + typo autocorrect). |
| `clay-http-enrichment-template.json` | Copy-paste Clay HTTP API column configs + response field mappings for `/v1/enrich/domain` and `/v1/validate/email`. |

---

## Step 1: Grab a Free API Key (30 Seconds)

Pick whichever auth method fits your stack:

### Option A — Free 25-Call SignalFoundry Trial Key (No Card Needed)
```bash
curl -s -X POST https://signal-suite-api.signalfoundry-labs.workers.dev/v1/trial/issue \
  -H "Content-Type: application/json" \
  -d '{"email":"you@yourcompany.com"}'
```
You'll receive a live `SF_trial_...` key immediately. Use it as `Authorization: Bearer SF_trial_...`.

### Option B — RapidAPI Hub (Free 50 Calls/Mo, Pro $9/Mo)
1. Subscribe on RapidAPI: **https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence**
2. Copy your `X-RapidAPI-Key` and swap the HTTP node URL host to `signalfoundry-b2b-intelligence.p.rapidapi.com` (headers are already documented in `clay-http-enrichment-template.json`).

---

## Step 2: Import into n8n (60 Seconds)

1. Open your n8n workspace and click **Add Workflow** → **⋮ (Menu)** → **Import from File...**
2. Select any of the `.n8n.json` files from this folder.
3. Set your API key in one of two ways:
   - **Recommended:** Add `SIGNALFOUNDRY_API_KEY=SF_...` to your n8n environment variables, **or**
   - Click the HTTP Request node (or `Normalize Domain & Key` node in Workflow 01) and replace `YOUR_SIGNALFOUNDRY_TRIAL_OR_PRO_KEY` with your key.
4. Click **Test Workflow** to run live immediately, then connect your final node to HubSpot, Pipedrive, Slack, Airtable, or Google Sheets.

---

## Step 3: Import into Clay.com (60 Seconds)

1. Open your Clay table with a `Company Domain` or `Work Email` column.
2. Click **Add Column → Add Enrichment → HTTP API**.
3. Open `clay-http-enrichment-template.json` and copy the `method`, `endpoint`, `headers`, and `body` for either `/v1/enrich/domain` or `/v1/validate/email`.
4. Run on 1 test row, then click any JSON field (e.g., `salesSignals.leadScore`, `adPixels.googleAds`, `deliverability`) to **Add as column**.

---

## Need Higher Volume or Custom Actors?
- **RapidAPI Hub (Free 50/mo, Pro $9/mo):** https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence
- **Apify Store Actors (Pay-Per-Event):** https://apify.com/signalfoundry-labs
- **Unified Direct API & Docs:** https://signal-suite-api.signalfoundry-labs.workers.dev
- **Open-Source MCP Server (MIT):** `npx -y signalfoundry-mcp`
