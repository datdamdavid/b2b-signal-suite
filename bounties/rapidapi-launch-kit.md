# SignalFoundry B2B Intelligence API — 3-Minute RapidAPI Studio Launch Kit

Everything below is ready to copy-paste directly into **RapidAPI Studio** (`https://rapidapi.com/studio`).

---

## 1. Studio Listing Metadata (Copy-Paste)

### API Name
```text
SignalFoundry B2B Intelligence & Enrichment API
```

### Short Description (max ~150 chars)
```text
Real-time B2B domain enrichment, email MX verification, ATS hiring signals, SaaS pricing diffs, AI-SEO (GEO/llms.txt), & SOC 2 compliance audits.
```

### Category
- **Primary:** `Data`
- **Secondary (if prompted):** `Business`

### Tags
```text
b2b, lead-enrichment, email-verification, tech-stack, ad-pixels, hiring-signals, saas-pricing, ai-seo, llms-txt, compliance, clay, n8n, sales-intelligence
```

### Base URL
```text
https://signal-suite-api.signalfoundry-labs.workers.dev
```

### OpenAPI 3.0.3 Spec File to Import
Upload this file directly in RapidAPI Studio (**Hub Listing → Definition / Import OpenAPI**):
```text
/home/david/projects/b2b-signal-suite/apps/direct-api/openapi-rapidapi.json
```

---

## 2. Long Description / README (Copy-Paste into RapidAPI "About" / Docs)

```markdown
# SignalFoundry B2B Intelligence & Enrichment API

**One fast Cloudflare Edge API for 6 high-signal B2B sales, RevOps, and GTM workflows.** Built for Clay, n8n, Make.com, Zapier, CRM enrichment pipelines, and AI SDR agents.

## Included Endpoints

| Endpoint | Method | What It Extracts |
|---|---|---|
| `/v1/enrich/domain` | `POST` | Ad pixels (Meta, Google Ads, TikTok, LinkedIn), vertical SMB booking/POS tools (Toast, ServiceTitan, Jobber, Mindbody, Calendly, GoHighLevel, Podium), verified emails, phone numbers, social links, JSON-LD ratings, lead score, & personalized cold-email pitch angles (single or batch up to 10). |
| `/v1/validate/email` | `POST` / `GET` | RFC syntax check, 5,000+ disposable domain blocklist, live Cloudflare DoH MX verification, free/role-account flags, typo autocorrection, & 0-100 deliverability score (single or batch up to 20). |
| `/v1/signals/hiring` | `POST` | Live hiring velocity, engineering & GTM tech stack (Snowflake, dbt, OpenAI, Salesforce, Clay, AWS), compliance signals (SOC 2, Vanta/Drata), & salary bands from Greenhouse, Lever, Ashby, and Workable. |
| `/v1/monitor/pricing` | `POST` | Structured SaaS pricing tiers (monthly/annual price, billing model, free tier, annual discount) plus automated plan/price change diffing against stored or supplied snapshots. |
| `/v1/audit/ai-readiness` | `POST` | Generative Engine Optimization (GEO) audit: `robots.txt` rules for GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, `/llms.txt` check, JSON-LD schema, AI readiness score, & auto-generated `llms.txt` draft. |
| `/v1/audit/compliance` | `POST` | SOC 2 Type I/II, ISO 27001, HIPAA, GDPR, PCI-DSS badges, hosted Trust Centers (Vanta, Drata, SafeBase, Secureframe), & RFC 9116 `security.txt` audit. |
| `/health` | `GET` | Edge uptime & latency check. |

## Quickstart Example

```bash
curl -X POST "https://signal-suite-api.signalfoundry-labs.workers.dev/v1/enrich/domain" \
  -H "Content-Type: application/json" \
  -d '{"domain": "toasttab.com", "maxInternalPages": 2}'
```

## Why Teams Switch to SignalFoundry
- **Global Edge Latency:** Runs on Cloudflare Workers — no cold starts, sub-second email MX checks.
- **Batch-Ready:** Enrich up to 10 domains or validate up to 20 emails in a single HTTP request.
- **Built for Automation:** Clean, flat, predictable JSON ready for Clay HTTP columns, n8n HTTP Request nodes, and LLM tool calling.
- **Support:** `support@signalfoundry.dev`
```

---

## 3. Pricing Tiers (Monetize → Plans & Pricing)

Configure the 4 RapidAPI subscription plans with **Requests** quota:

| Plan | Monthly Price | Quota | Limit Type / Overage |
|---|---|---|---|
| **Basic** | **$0 / mo** (Free) | **50 / month** | Hard Limit |
| **Pro** | **$9 / mo** | **5,000 / month** | Soft Limit ($0.0025/extra) or Hard Limit |
| **Ultra** | **$29 / mo** | **25,000 / month** | Soft Limit ($0.0015/extra) or Hard Limit |
| **Mega** | **$79 / mo** | **100,000 / month** | Soft Limit ($0.0010/extra) or Hard Limit |

> RapidAPI automatically meters quotas and injects the verified `X-RapidAPI-Proxy-Secret` header on every proxied call. SignalFoundry verifies this header in constant time and bypasses internal KV credit deduction so there is zero double-billing.

---

## 4. Wire Up the RapidAPI Proxy Secret (1 Command)

1. In RapidAPI Studio, open your API → **Gateway → Firewall Settings / Proxy Secret**.
2. Copy the **X-RapidAPI-Proxy-Secret** value.
3. Run this single command in your terminal and paste the secret when prompted:

```bash
cd /home/david/projects/b2b-signal-suite/apps/direct-api && wrangler secret put RAPIDAPI_PROXY_SECRET
```

---

## 5. 3-Minute Launch Checklist

1. **Create API in RapidAPI Studio** → Choose **OpenAPI** import → upload `apps/direct-api/openapi-rapidapi.json`.
2. **Paste Metadata & README** from Sections 1 & 2 above; confirm Base URL is `https://signal-suite-api.signalfoundry-labs.workers.dev`.
3. **Set Proxy Secret on Cloudflare** using the 1-line `wrangler secret put RAPIDAPI_PROXY_SECRET` command in Section 4.
4. **Configure the 4 Plans** (`Basic Free 50/mo`, `Pro $9/mo 5k`, `Ultra $29/mo 25k`, `Mega $79/mo 100k`) in **Monetize**.
5. **Smoke-Test in RapidAPI Playground:**
   - Run `GET /health` → expect `200 OK`.
   - Run `POST /v1/validate/email` with `{"email": "alex@stripe.com"}` → expect `200 OK` and `X-Auth-Source: rapidapi` response header.
6. **Toggle API Visibility to Public** → Done!
