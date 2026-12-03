# B2B Security, Trust Center & Compliance Auditor (SOC 2, ISO 27001, HIPAA & MCP)

**Audit B2B company websites for SOC 2 Type II, ISO 27001, HIPAA & GDPR certifications, public Trust Centers (Vanta, Drata, SafeBase, Conveyor, OneTrust), and RFC 9116 `security.txt` in one fast HTTP pass — from $25.00 per 1,000 audited domains.**

> **Pay-Per-Event Pricing:** **$0.025 per accessible domain** (`$25.00 / 1,000 domains`). Dead, unreachable, or 403-blocked domains are **$0**. Apify's **$5 free monthly credit** audits **200 B2B domains free**.

---

## Why Use This for Enterprise Sales, Compliance SaaS & Vendor Due Diligence?

Enterprise deals stall in security review, and fast-growing SaaS companies without SOC 2 or a public Trust Center are prime buyers for compliance automation, pen-testing, and vCISO services. This Actor inspects each company's website and `/.well-known/security.txt` in parallel and extracts:

- **Compliance Certifications (`complianceBadges`):** Detects public declarations for **SOC 2 Type II**, **ISO 27001**, **HIPAA Compliant**, **GDPR Compliant**, **PCI-DSS**, **FedRAMP**, and **CCPA**.
- **Trust Center Portals (`trustCenter`):** Identifies public customer assurance portals hosted on **Vanta** (`vanta.com/trust`), **Drata** (`drata.com/trust`), **SafeBase** (`safebase.io`), **Conveyor** (`conveyor.com/trust`), **OneTrust**, or custom `/trust` & `/security` portals — including provider name and exact URL.
- **RFC 9116 Vulnerability Disclosure (`securityTxt`):** Checks `/.well-known/security.txt` and extracts `contact`, `expires`, `encryption` (PGP key URL), and `preferredLanguages`.
- **Deterministic Security Posture Score (`securityScore`, 0–100):** Instantly rank prospects or third-party vendors by public compliance maturity.
- **Ready-to-Merge Outreach Gaps (`complianceGaps[]`):** Plain-English buying triggers such as *"No public Trust Center or security portal detected (Vanta, Drata, SafeBase opportunity)"* or *"No public SOC 2, ISO 27001, or HIPAA compliance certifications showcased"*.

---

## Transparent Pricing (`$25.00 / 1,000 Audited Domains`)

You are billed **only** when a domain returns a valid 2xx response and is successfully audited (`domain-compliance-audited` event = `$0.025`). Unreachable, timed-out, or 403/5xx-blocked domains are **$0** and automatically excluded when `onlyAccessible: true` (default).

| Audit Volume | Total Cost | Cost per Domain | Typical Alternative (SecurityRatings / Manual Due Diligence) |
| :--- | :---: | :---: | :--- |
| **100 domains** | **$2.50** | $0.025 | $250 – $500+ analyst hours |
| **200 domains** | **$5.00** *(Free Apify credit)* | $0.025 | $500+ / mo TPRM tool |
| **1,000 domains** | **$25.00** | $0.025 | $1,000 – $2,500+ / mo enterprise platform |
| **10,000 domains** | **$250.00** | $0.025 | $15,000+ / yr security rating subscription |

- **No annual contract or subscription** — pay strictly per accessible domain audited.
- **Hard spending cap supported** — set your Max Total Charge in Apify Console and the Actor stops cleanly when reached.
- **Fast concurrent HTTP** — audits up to 25 domains in parallel without slow headless browser sessions.

---

## Sample Output (Table View)

Export directly to **CSV, Excel, JSON, or Google Sheets**, or pipe into Clay, n8n, Make.com, Salesforce, or HubSpot:

| Domain | Security Score | Compliance Badges | Trust Center | `security.txt` | Top Actionable Compliance Gap |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `acmedata.io` | **94** | `SOC 2 Type II`, `GDPR Compliant` | Vanta (`trust.vanta.com/...`) | Yes | — *(Mature public posture)* |
| `payflow-cloud.com` | **75** | `SOC 2 Type II`, `ISO 27001`, `PCI-DSS` | Drata (`trust.drata.com/...`) | No | Missing RFC 9116 `security.txt` vulnerability disclosure file |
| `meridian-hr.io` | **37** | `GDPR Compliant` | *None* | No | No public Trust Center or security portal detected (Vanta, Drata, SafeBase opportunity) |
| `kestrel-ops.ai` | **30** | *None* | *None* | No | No public Trust Center; Missing `security.txt`; No public SOC 2, ISO 27001, or HIPAA certifications |

### Sample JSON Record

```json
{
  "domain": "payflow-cloud.com",
  "url": "https://payflow-cloud.com/",
  "accessible": true,
  "complianceBadges": [
    "SOC 2 Type II",
    "ISO 27001",
    "PCI-DSS"
  ],
  "trustCenter": {
    "hasTrustCenter": true,
    "provider": "drata",
    "url": "https://trust.drata.com/payflow-cloud"
  },
  "securityTxt": {
    "exists": false
  },
  "securityScore": 75,
  "complianceGaps": [
    "Missing RFC 9116 security.txt vulnerability disclosure file"
  ],
  "extractedAt": "2026-12-03T18:00:00.000Z"
}
```

When a site publishes a valid `/.well-known/security.txt`, `securityTxt` includes the parsed RFC 9116 fields (`exists`, `url`, `contact`, `expires`, `encryption`, `preferredLanguages`).

---

## What Data Does It Extract?

| Category | Extracted Signals & Fields |
| :--- | :--- |
| **Compliance Certifications** | `complianceBadges[]` — `SOC 2 Type II`, `ISO 27001`, `HIPAA Compliant`, `GDPR Compliant`, `PCI-DSS`, `FedRAMP`, `CCPA` |
| **Trust Center Detection** | `trustCenter.hasTrustCenter`, `trustCenter.provider` (`vanta`, `drata`, `safebase`, `conveyor`, `onetrust`, `custom`), `trustCenter.url` |
| **RFC 9116 `security.txt`** | `securityTxt.exists`, `securityTxt.url`, `securityTxt.contact`, `securityTxt.expires`, `securityTxt.encryption`, `securityTxt.preferredLanguages` |
| **Scoring & Buying Triggers** | `securityScore` (0–100), `complianceGaps[]`, `accessible`, `domain`, `url`, `extractedAt` |

---

## Who Uses This & ROI

- **Compliance SaaS & GRC Sales Teams (Vanta / Drata / Sprinto Partners & Competitors):** Run 1,000 Series A/B B2B SaaS domains for **$25** and immediately isolate companies with `trustCenter.hasTrustCenter: false` and `complianceBadges: []` — or identify competitive Trust Center displacements by filtering on `trustCenter.provider`. One closed $10,000 ACV deal pays for **400,000 domain audits**.
- **Cybersecurity MSPs, Pen-Testing Firms & vCISOs:** Target growing B2B companies missing `security.txt` or SOC 2 certifications with concrete, verifiable gap reports.
- **Enterprise Procurement & TPRM Analysts:** Run fast pre-screening across hundreds of vendor domains to collect Trust Center URLs, security contact emails, and public certification claims in seconds.
- **Clay, n8n & AI SDR Workflows:** Enrich target accounts on the fly via Standby REST API or native MCP before personalizing enterprise outbound sequences.

---

## Input Parameters

| Field | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `domains` *(required)* | `string[]` | `["https://cloudflare.com", "https://linear.app", "https://calendly.com"]` | List of company domains or URLs (e.g., `linear.app` or `https://cloudflare.com`). Accepts 1 to 50,000+ domains per run. |
| `concurrency` | `integer` (1–25) | `10` | Number of domains audited in parallel. Increase up to `25` for large enterprise lists. |
| `onlyAccessible` | `boolean` | `true` | Skips unreachable, timed-out, or non-2xx domains from the dataset so you are only charged for accessible, audited companies. |

---

## Instant Start: UI, API, Clay, n8n & MCP

### 1. Apify Console (No-Code + CSV/Excel Export)
1. Click **Try for free** above.
2. Paste your list of company domains into **Target Domains or URLs**.
3. Click **Start**, inspect the **Compliance & Security Overview** table, and click **Export → CSV / Excel / JSON**.

### 2. Batch API (`curl` / Clay / n8n / Make.com)

Run a batch and receive dataset items synchronously:

```bash
curl -X POST "https://api.apify.com/v2/acts/signalfoundry-labs~b2b-security-compliance-auditor/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "domains": ["https://cloudflare.com", "https://linear.app", "https://calendly.com"],
    "concurrency": 10,
    "onlyAccessible": true
  }'
```

### 3. Real-Time Single-Domain Standby REST API (Clay HTTP Column)

For instant single-account compliance checks inside Clay, n8n, or webhooks without waiting for a container cold start:

```bash
curl -X POST "https://signalfoundry-labs--b2b-security-compliance-auditor.apify.actor/api/audit" \
  -H "Authorization: Bearer YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "domain": "linear.app" }'
```

### 4. Native MCP Server (Claude Desktop, Cursor & AI Agents)

Connect this Actor directly to any MCP client via Apify's MCP server (`https://mcp.apify.com`) or the Standby `/mcp` endpoint. Exposed tool:

- **`audit_company_compliance`** — accepts `{ "domain": "linear.app" }` and returns the full `ComplianceAuditResult` JSON payload.

---

## Accuracy, Limitations & FAQ

- **Static HTTP & Homepage Scope:** This Actor uses fast concurrent HTTP requests on the target URL plus `https://<domain>/.well-known/security.txt` (without executing client-side JavaScript). Public footer links, HTML badges, and Trust Center links are detected reliably; compliance badges rendered only behind interactive JS modals or on unlinked subpages may not appear in the initial HTML.
- **How are unreachable, timed-out, or 403-blocked domains billed?** Strictly **$0**. Any non-2xx response (including `403`, `404`, `5xx`), timeout, or DNS error sets `accessible: false` and never triggers a Pay-Per-Event charge.
- **How is `securityScore` calculated?** Deterministic 0–100 points: accessible site base (+30), valid `/.well-known/security.txt` (+25), public Trust Center link (+25), and up to +20 points for detected compliance certifications (+7 per badge, capped at 20).
- **Does this verify audit reports or only public declarations?** It verifies publicly published signals (Trust Center portals, homepage/footer compliance declarations, and RFC 9116 `security.txt` files) — ideal for outbound qualification and initial vendor triage, not a substitute for reviewing a signed SOC 2 report.

---

## The SignalFoundry B2B Intelligence Suite

Combine this Actor with our full suite of Pay-Per-Event B2B intelligence tools:

- **[B2B Security & Compliance Auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor)** *(this Actor)* — Detect SOC 2 Type II, ISO 27001, HIPAA badges, Trust Centers (Vanta, Drata, SafeBase), and RFC 9116 `security.txt`.
- **[SMB Ad-Pixel, Booking Tech & Contact Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher)** — Enrich local business leads with paid ad pixels, vertical booking tech, CRM/chat stack, verified contacts, and cold-email pitch angles.
- **[ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals)** — Extract company tech stacks (Snowflake, dbt, SOC 2, Clay), salary bands, and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- **[SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor)** — Track competitor SaaS pricing tiers, price hikes, and free-tier removals over time.
- **[AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor)** — Audit website readiness for ChatGPT, Perplexity, and Claude crawlers and auto-generate `/llms.txt`.

Need high-volume REST access across the full suite in Clay or n8n? Check out the **[SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev)** ($29/mo for 25,000 monthly checks).
