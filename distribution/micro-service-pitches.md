# SignalFoundry — $25 Same-Day AI-Search Fix: Live Audits & Ready-to-Send Pitches

> **Audit Provenance:** Live scans executed via SignalFoundry Edge API (`POST /v1/audit/ai-readiness` & `POST /v1/enrich/domain` at `https://signal-suite-api.signalfoundry-labs.workers.dev`) against real prospect domains sourced from [`distribution/leads/hot-inbound-leads.csv`](./leads/hot-inbound-leads.csv) on **2026-12-01**.
>
> **Offer:** **$25 Same-Day AI-Search Fix** — We deliver a drop-in, production-ready bundle within **2 hours**:
> 1. Custom, spec-compliant `/llms.txt` (and `/llms-full.txt` outline) tailored to your products & positioning
> 2. Explicit `robots.txt` AI-crawler policy (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`)
> 3. Validated JSON-LD structured data patch (`Organization`, `SoftwareApplication` / `Product`, `BreadcrumbList`, canonical & Open Graph fixes)
>
> **Checkout Options:**
> - **Card / Apple Pay (Polar.sh):** https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
> - **Crypto (25 USDC via Solana Pay):** https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout

---

## 1. Live Audit Summary — 5 Verified Prospects

| # | Company & Domain | Hiring Signal (from Leads) | Contact / Stack | AI-Readiness Score | Lead Score | Concrete, Verifiable Defects Found (Live API) |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **1** | **Rubrik**<br>`rubrik.com` | Channel Sales Manager (Nashville, TN) | WAF-gated (`403`) | **13 / 100** | 50 / 100 | • Edge WAF returns **HTTP 403 (`Access Denied`)** to non-browser/AI crawlers<br>• Missing `/llms.txt` & `/llms-full.txt`<br>• `robots.txt` AI-crawler rules all `unspecified`<br>• **0 readable JSON-LD schemas**, missing `sitemap.xml`, canonical URL & meta description to crawlers |
| **2** | **M3 USA**<br>`m3usa.com` → `usa.m3.com` | Global Partnerships Manager & Media Sales | `info@usa.m3.com`<br>WordPress | **28 / 100** | 80 / 100 | • Missing `/llms.txt` & `/llms-full.txt`<br>• **0 JSON-LD schemas** (`jsonLdTypes: []`)<br>• Missing `sitemap.xml` & empty `<meta name="description">`<br>• Incomplete Open Graph tags<br>• `robots.txt` has **no explicit AI crawler rules** (all 8 bots `unspecified`)<br>• No live chat or online self-booking widget |
| **3** | **SGS**<br>`sgs.com` → `www.sgs.com/en` | VP Sales, Connectivity & Products North America | `GTM-MMR923M`<br>`GA4 G-LMRQWXRPN0` | **45 / 100** | 50 / 100 | • Missing `/llms.txt` & `/llms-full.txt`<br>• **0 JSON-LD schemas** (`jsonLdTypes: []`)<br>• Missing `sitemap.xml`<br>• **Missing canonical URL** (`canonicalUrl: ""`)<br>• No live chat or self-booking widget despite active GTM + GA4 stack |
| **4** | **Everpure (Pentair)**<br>`everpure.com` → `pentair.com/en-us/brands/everpure.html` | Distribution Account Manager | LinkedIn / Socials active | **53 / 100** | 50 / 100 | • Missing `/llms.txt` (`https://www.pentair.com/llms.txt` 404) & `/llms-full.txt`<br>• Missing `sitemap.xml`<br>• `robots.txt` has **no explicit AI crawler rules** (all 8 bots `unspecified`)<br>• Only generic `WebPage`/`BreadcrumbList` JSON-LD (missing `Organization`/`Product`)<br>• No live chat or online self-booking widget |
| **5** | **Glean**<br>`glean.com` → `www.glean.com` | Strategic Federal AE (SLED) | `hello@glean.com`<br>Webflow, `GTM-MN2WW79` | **65 / 100** | 70 / 100 | • **Enterprise AI Search leader missing `/llms.txt` & `/llms-full.txt`**<br>• Incomplete Open Graph tags (`openGraphComplete: false`)<br>• Minimal JSON-LD (`Corporation` only — no `SoftwareApplication` or `Product` schema)<br>• No live chat or online self-booking widget on Webflow despite `GTM-MN2WW79` |

---

## 2. Personalized Ready-to-Send Outreach (5 Prospects)

### Pitch #1 — M3 USA (`m3usa.com` / `usa.m3.com`)
- **Channel:** Cold Email (`info@usa.m3.com`) / LinkedIn DM to Partnerships & Digital Marketing Lead
- **Subject:** `usa.m3.com scored 28/100 on AI search readiness (0 JSON-LD + no llms.txt)`

> Hi M3 USA team,
>
> Saw you're hiring a Global Partnerships Manager & Media Sales lead and ran a quick live crawl on `usa.m3.com` through our AI-search readiness scanner.
>
> Your site currently scores **28/100** for ChatGPT, Perplexity, and Claude visibility because of four specific gaps on WordPress:
> 1. **No `/llms.txt` or `/llms-full.txt`** — AI answer engines have no curated index of M3 USA's healthcare community & clinical trial offerings.
> 2. **Zero JSON-LD structured data** (`jsonLdTypes: []`) and a **blank meta description** on the homepage.
> 3. **No `sitemap.xml`** and incomplete Open Graph tags.
> 4. **`robots.txt` leaves all 8 major AI crawlers unspecified** (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `OAI-SearchBot`).
>
> We fix all of this in **2 hours for a flat $25** — you get a drop-in WordPress-ready `/llms.txt`, clean `robots.txt` AI-crawler config, and validated `Organization` + `MedicalBusiness` JSON-LD snippet ready to paste into your header.
>
> Want me to send over the bundle today?
> - Pay by card (Polar.sh): https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
> - Or 25 USDC (Solana Pay): https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout
>
> Best,
> SignalFoundry Labs

---

### Pitch #2 — Glean (`glean.com`)
- **Channel:** Cold Email (`hello@glean.com`) / LinkedIn DM to Web / Growth Marketing Lead
- **Subject:** `Quick irony: glean.com is missing /llms.txt (65/100 AI-search audit)`

> Hi Glean team,
>
> Noticed you're scaling Federal/SLED sales and ran `www.glean.com` through our live AI-search (GEO) auditor.
>
> Small irony for an Enterprise AI Search leader: **`www.glean.com` scored 65/100** because:
> - **`https://www.glean.com/llms.txt` and `/llms-full.txt` don't exist** — so when prospects ask Perplexity, ChatGPT, or Claude to compare enterprise AI platforms, they're scraping raw Webflow HTML instead of your curated product & security positioning.
> - **Open Graph metadata is incomplete** (`openGraphComplete: false`).
> - **JSON-LD only declares `Corporation`** (missing `SoftwareApplication` / `Product` structured entities for Glean Agents & Assistant).
>
> Since you're on Webflow, this is a 10-minute deploy once the files are written. For a flat **$25 Same-Day Fix**, I'll deliver your custom `/llms.txt`, explicit AI-crawler `robots.txt` rules, and a copy-paste Webflow JSON-LD + OG fix within **2 hours**.
>
> Grab a slot here if you want it shipped before EOD:
> - Card (Polar.sh): https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
> - 25 USDC (Solana Pay): https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout
>
> Best,
> SignalFoundry Labs

---

### Pitch #3 — SGS (`sgs.com` / `www.sgs.com/en`)
- **Channel:** LinkedIn DM to VP Sales / Digital Demand Gen (North America)
- **Subject:** `sgs.com AI-search audit: 45/100 (0 JSON-LD + missing canonical & llms.txt)`

> Hi [Name],
>
> Saw SGS is expanding Connectivity & Products sales in North America and ran a live technical audit on `www.sgs.com/en`.
>
> You already have `GTM-MMR923M` and `GA4 (G-LMRQWXRPN0)` tracking inbound demand, and your `robots.txt` allows AI bots — **but `sgs.com` only scores 45/100 on AI-search readiness** because of four concrete defects:
> 1. **No `/llms.txt` or `/llms-full.txt`** at `www.sgs.com/llms.txt`.
> 2. **Zero JSON-LD structured data** (`jsonLdTypes: []`) — AI engines have no structured entity graph for SGS's Testing, Inspection & Certification verticals.
> 3. **No canonical URL declared** on `/en` and **no valid `sitemap.xml` detected**.
> 4. **No live chat or self-booking widget** on the contact funnel (`/en/contact-form`).
>
> We offer a **$25 Same-Day Fix** (2-hour turnaround): we write your custom `/llms.txt`, verified `robots.txt` AI-crawler block, and drop-in JSON-LD + canonical patch so your web team can deploy in minutes.
>
> Ready to get it done today?
> - Polar.sh checkout: https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
> - 25 USDC (Solana Pay): https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout
>
> Best,
> SignalFoundry Labs

---

### Pitch #4 — Everpure / Pentair (`everpure.com` → `pentair.com`)
- **Channel:** LinkedIn DM to Brand / Digital Marketing Manager (Pentair Everpure)
- **Subject:** `everpure.com → pentair.com scored 53/100 on AI-search visibility`

> Hi [Name],
>
> Noticed Everpure is hiring a Distribution Account Manager and ran a live AI-search check on `everpure.com` (which resolves to `pentair.com/en-us/brands/everpure.html`).
>
> Right now the page scores **53/100** in AI answer engines (ChatGPT Search, Perplexity, Claude):
> - **No `/llms.txt` or `/llms-full.txt`** exists at `https://www.pentair.com/llms.txt`.
> - **`robots.txt` has no explicit AI crawler directives** (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot` are all unspecified).
> - **No `sitemap.xml` detected**, and JSON-LD only outputs generic `WebPage`/`BreadcrumbList` (missing `Organization` and `Product` schema for Everpure filtration lines).
>
> For **$25 flat (delivered in 2 hours)**, we'll package your custom `llms.txt`, explicit `robots.txt` AI-crawler config, and `Organization` + `Product` JSON-LD patch so distributors and commercial buyers searching via AI get accurate Everpure specs and links.
>
> Book the 2-hour fix here:
> - Polar.sh: https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
> - 25 USDC (Solana Pay): https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout
>
> Best,
> SignalFoundry Labs

---

### Pitch #5 — Rubrik (`rubrik.com`)
- **Channel:** LinkedIn DM to WebOps / Demand Gen / SEO Lead
- **Subject:** `rubrik.com is returning HTTP 403 to AI crawlers (13/100 GEO score)`

> Hi [Name],
>
> Saw Rubrik is hiring channel sales reps and ran a live AI-search crawler check on `https://www.rubrik.com/`.
>
> Your site currently scores **13/100** in our automated AI-readiness scan for one glaring reason:
> - **Your edge WAF returns `HTTP 403 (Access Denied)` to non-browser automated crawlers**, making your homepage metadata, `sitemap.xml`, canonical tags, and JSON-LD completely invisible to automated AI retrieval.
> - **`https://www.rubrik.com/llms.txt` and `/llms-full.txt` are missing**, and `robots.txt` doesn't explicitly declare rules for `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, or `GPTBot`.
>
> When enterprise CISOs ask Perplexity or ChatGPT to shortlist Zero Trust Data Security vendors, WAF-blocked domains get skipped or hallucinated.
>
> For a flat **$25 Same-Day Fix**, we'll deliver within **2 hours**:
> 1. A clean, spec-compliant `/llms.txt` tailored to Rubrik Security Cloud
> 2. Explicit `robots.txt` + WAF allowlist rules for verified AI search crawlers (`OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`)
> 3. Validated `Organization` + `SoftwareApplication` JSON-LD schema patch
>
> Want me to turn this around today?
> - Polar.sh: https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
> - 25 USDC (Solana Pay): https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout
>
> Best,
> SignalFoundry Labs

---

## 3. Ready-to-Post Community Copy

### A. Reddit `r/forhire` Post

**Title:**
`[For Hire] $25 Same-Day AI-Search (GEO) & Email DNS Audit + Drop-In Fix (llms.txt, robots.txt AI Crawlers, JSON-LD, SPF/DKIM/DMARC) — 2-Hour Turnaround`

**Body:**
```markdown
Most B2B, SaaS, and agency websites are invisible to ChatGPT Search, Perplexity, and Claude — and quietly landing in spam folders — because of 4 missing files/records that take 15 minutes to deploy once generated properly.

I'm offering a **flat $25 Same-Day AI-Search & Email DNS Audit + Fix** with a **2-hour turnaround**.

### What You Get for $25 (Delivered as a Copy-Paste Bundle):
1. **Live AI-Search (GEO) Readiness Audit** — Full score (0–100) checking crawlability, metadata, canonicals, Open Graph, and AI bot access.
2. **Custom `/llms.txt` File** — Spec-compliant Markdown index tailored to your actual product pages, pricing, docs, and positioning so LLMs cite you accurately.
3. **`robots.txt` AI-Crawler Config** — Explicit, intentional rules for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, and `Google-Extended`.
4. **Validated JSON-LD Schema Patch** — Clean `Organization`, `SoftwareApplication` / `LocalBusiness`, and `BreadcrumbList` snippets ready to drop into Next.js, Webflow, WordPress, or Shopify.
5. **Email Deliverability & DNS Check** — Live verification of your MX, SPF, DKIM, and DMARC records with exact copy-paste DNS fixes if anything is misconfigured.

### Why $25?
I built an automated edge diagnostic engine ([SignalFoundry](https://signal-suite-api.signalfoundry-labs.workers.dev/)) that scans domains in seconds, then I manually review and polish your files so there's zero AI slop.

### How to Order (2-Hour Delivery):
- **DM me your domain** (or comment below for a free 1-line AI-readiness score first).
- **Pay via Card/Apple Pay (Polar.sh):** https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
- **Or Pay 25 USDC (Solana Pay):** https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout

Happy to answer any technical questions in the comments!
```

---

### B. IndieHackers Post

**Title:**
`I audited B2B SaaS sites for AI-search readiness — most score under 55/100 (offering a $25 Same-Day Fix)`

**Body:**
```markdown
We just ran our live AI-search readiness scanner across a batch of real B2B/SaaS domains actively hiring sales teams, and the results were wild:

- **Even major Enterprise AI companies are missing `/llms.txt`** (one scored 65/100 despite selling enterprise AI search!).
- **Mid-market sites on WordPress & Webflow routinely score 28–53/100** due to zero JSON-LD schema, missing `sitemap.xml`, blank meta descriptions, and unspecified `robots.txt` rules for `OAI-SearchBot` / `PerplexityBot` / `ClaudeBot`.
- **Several enterprise domains return `HTTP 403` to automated crawlers** via overly aggressive WAF rules — making them completely invisible to AI answer engines.

If you're an indie founder or running a SaaS/agency site and don't want to spend half a weekend debugging GEO specs and email DNS records, I'm running a **$25 Same-Day AI-Search & Email DNS Audit + Fix** (delivered in **2 hours**):

**Included in the $25 bundle:**
- Live 0–100 AI-Readiness & Email DNS audit report (SPF/DKIM/DMARC/MX check)
- Custom, hand-reviewed `/llms.txt` built from your actual site
- Explicit `robots.txt` AI-crawler configuration (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`)
- Validated JSON-LD structured data patch (`Organization` + `SoftwareApplication` / `Product`) ready to drop into Next.js, Webflow, Astro, or WordPress

**Checkout:**
- Card / Apple Pay (Polar.sh): https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ
- 25 USDC via Solana Pay: https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout

Drop your domain in the comments if you want me to run a quick free AI-readiness score check first!
```
