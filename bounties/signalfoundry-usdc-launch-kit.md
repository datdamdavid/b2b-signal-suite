# SignalFoundry $1 USDC Launch Kit

**Live Checkout:** `https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout`  
**API & Docs:** `https://signal-suite-api.signalfoundry-labs.workers.dev/`  
**OpenAPI / Agent Spec:** `https://signal-suite-api.signalfoundry-labs.workers.dev/llms.txt`  
**Launch Visual:** `bounties/signalfoundry-usdc-card.png` (2400×1350)

---

## 1. X / Twitter Launch Thread (4 Posts — All < 260 chars)

### Post 1 *(198 chars — attach `signalfoundry-usdc-card.png`)*
AI agents shouldn't need a credit card to buy B2B data.

Pay $1 USDC on Solana → get 1,000 API credits & an instant key. Zero KYC, zero subscriptions.

One-tap Solana Pay + QR checkout is live 🧵👇

### Post 2 *(233 chars)*
What your agent gets for $1 USDC (1,000 calls):
• Email MX & deliverability validation
• SMB ad-pixel, booking & contact enrichment
• Live ATS hiring signals (Greenhouse/Lever/Ashby)
• SaaS pricing page diffing & GEO audits

### Post 3 *(241 chars)*
Built for autonomous workflows:
1. Scan QR or tap Solana Pay in Phantom / Solflare ($1 Starter or $29 Pro)
2. POST your tx signature to /v1/billing/crypto/verify
3. Receive your Bearer API key in seconds

OpenAPI + /llms.txt included.

### Post 4 *(241 chars)*
Try the $1 USDC Solana Pay checkout right now (or grab 25,000 credits for $29 USDC):

https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout

Docs & live endpoints: https://signal-suite-api.signalfoundry-labs.workers.dev/

---

## 2. Show HN Copy

**Title:**
`Show HN: SignalFoundry – Agent-native B2B data API you can unlock with $1 USDC on Solana`

**Body:**
Hi HN,

I built SignalFoundry, an edge-hosted B2B intelligence API (Cloudflare Workers) designed for outbound pipelines and autonomous AI agents—with a $1 USDC Solana Pay checkout so developers and agents can provision an API key without a credit card, KYC, or monthly commitment.

What's behind a single API key:
- **Email MX & Deliverability Validator:** DNS/MX verification, disposable domain detection, role-account tagging.
- **SMB Ad-Pixel & Tech Enricher:** Detects Google Ads/Meta pixels, booking widgets (ServiceTitan, Mindbody, Calendly, etc.), emails, phones, and lead-scoring pitch angles.
- **ATS Hiring Signals:** Pulls live openings from Greenhouse, Lever, and Ashby and extracts tech stack, compliance, and GTM intent signals.
- **SaaS Pricing Page Diffs:** Snapshots competitor pricing pages and flags tier/price changes.
- **AI-Search (GEO) & `llms.txt` Auditor:** Checks AI crawler policies (`robots.txt`), structured data, and generates a draft `llms.txt`.

How the $1 USDC flow works:
1. Visit `/crypto-checkout`, scan the Solana Pay QR (or click the `solana:` deep link in Phantom/Solflare) to send 1 USDC (1,000 credits) or 29 USDC (25,000 credits).
2. Submit the Solana transaction signature to `POST /v1/billing/crypto/verify`.
3. The Worker verifies the SPL USDC transfer directly against Solana Mainnet RPC (with replay protection in KV) and returns a `Bearer sf_usdc_...` API key immediately.

Live checkout: https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout  
API & OpenAPI docs: https://signal-suite-api.signalfoundry-labs.workers.dev/  
Machine-readable agent guide: https://signal-suite-api.signalfoundry-labs.workers.dev/llms.txt

Would love feedback on the endpoints, pricing, and agent self-provisioning flow!

---

## 3. Reddit Copy — r/solana

**Title:**
`Built a $1 USDC Solana Pay checkout for an Agent-Native B2B Data API (zero KYC, instant on-chain API key)`

**Body:**
We just shipped native **Solana Pay** support (one-tap `solana:` deep links + scannable QR codes) for **SignalFoundry API** — a B2B data & enrichment API built for developers and autonomous AI agents.

Why Solana USDC?
Credit card processors make $1 micro-packs painful, and AI agents can't easily pass KYC or manage corporate cards. With SPL USDC on Solana:
- **Starter Micro-Pack:** 1 USDC = 1,000 API credits
- **Pro Pack:** 29 USDC = 25,000 API credits
- **Instant On-Chain Provisioning:** Scan or tap in Phantom / Solflare, paste your tx signature (or POST it programmatically to `/v1/billing/crypto/verify`), and the Cloudflare Worker verifies the SPL token balance delta on Solana Mainnet and mints your API key on the spot.

Endpoints included:
- Email MX & deliverability validation
- SMB ad-pixel, booking widget & contact enrichment
- Live ATS hiring signals (Greenhouse / Lever / Ashby)
- SaaS pricing page diffs & AI-search (`llms.txt`) audits

Try it here: https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout

Happy to answer questions about implementing zero-dependency Solana Pay QR + SPL balance verification on Cloudflare Workers!

---

## 4. Reddit Copy — r/AI_Agents

**Title:**
`Tired of credit cards & $99/mo minimums for agent tools — we launched a $1 USDC B2B Data API (1,000 calls, instant key)`

**Body:**
One of the biggest friction points when building outbound or research agents is data APIs locking everything behind $99+/mo subscriptions, sales calls, and credit cards.

We just launched a **$1 USDC Starter Pack (1,000 API credits)** on **SignalFoundry API** with programmatic on-chain key provisioning on Solana:

- **Email MX Validation** — verify MX records, catch disposables & role addresses before sending
- **SMB Ad-Pixel & Tech Enrichment** — detect Google/Meta ads, booking tools, emails, phones, and auto-generated pitch angles
- **ATS Hiring Signals** — structured job + tech-stack intent from Greenhouse, Lever, and Ashby
- **SaaS Pricing Diffs** — track competitor pricing tier changes automatically
- **GEO / `llms.txt` Audits** — audit AI crawler readiness for any domain

Agent-friendly out of the box:
- Machine-readable `/llms.txt` and `/openapi.json`
- Pay 1 USDC via Solana Pay (Phantom/Solflare QR or deep link) → `POST /v1/billing/crypto/verify` → get a `Bearer` API key in seconds. No KYC, no credit card.

Checkout: https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout  
Docs: https://signal-suite-api.signalfoundry-labs.workers.dev/
