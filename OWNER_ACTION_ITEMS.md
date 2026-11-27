# Owner Operations Dashboard & Runbook (`OWNER_ACTION_ITEMS.md`)

**Production Status:** 🟢 **100% LIVE IN PRODUCTION**  
All infrastructure, billing, store listings, and packages are fully deployed, verified, and generating signals.

---

## 1. Live Production Assets & Credentials Map

### A. Cloudflare Worker API & Edge KV
* **Production URL:** `https://signal-suite-api.signalfoundry-labs.workers.dev`
* **Account ID:** `d0996ce7e2daa8008440b61be3817d77` (`dkifer19@gmail.com`)
* **KV Namespace `API_KEYS`:** `2c0bd6f65fde4b0784757b40b9df13e9`
* **KV Namespace `PRICING_SNAPSHOTS`:** `f668db46a97f4802b67e9b39d43e2fa6`
* **Configured Secrets:** `ADMIN_MASTER_KEY`, `POLAR_ORG_ID`, `POLAR_WEBHOOK_SECRET`
* **Redeploy Command:**
  ```bash
  cd "/media/david/Apollo Storage/projects/b2b-signal-suite/apps/direct-api"
  npx wrangler deploy
  ```

### B. Polar.sh Merchant-of-Record (Direct Billing)
* **Organization:** `SignalFoundry Labs` (`signalfoundry-labs`, ID: `a546be00-600b-4297-97b2-0d229210ba27`)
* **Live Product ($29/mo):** `SignalFoundry Pro API (25,000 Credits / Month)` (ID: `bab96955-5f04-4770-bc88-b1dd33d3cbc4`)
* **Benefit (License Keys):** Prefix `SF` (ID: `9689893c-20a0-464c-b983-88dd9a06e958`)
* **Live Checkout Link:** `https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ`
* **Live Webhook Endpoint:** `https://signal-suite-api.signalfoundry-labs.workers.dev/webhooks/polar` (ID: `3403741e-f047-4512-825b-66231737e922`)
* **Payout Account:** Connected directly to your Wells Fargo account via Stripe Express.

### C. Apify Store Cloud Actors (Pay-Per-Event)
* **Account:** `SignalFoundry-Labs` / `signalfoundry-labs` (`xZNJHoM0LWfIUfxCQ`, creator billing connected to Wells Fargo)
* **Actor 1 (SMB Enricher):** [apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher) (`$0.004` / domain)
* **Actor 2 (ATS Signals):** [apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals) (`$0.015` / board)
* **Actor 3 (Pricing Monitor):** [apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor) (`$0.020` / page)
* **Actor 4 (AI SEO Auditor):** [apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor) (`$0.006` / site)
* **Actor 5 (Compliance Auditor):** [apify.com/signalfoundry-labs/b2b-security-compliance-auditor](https://apify.com/signalfoundry-labs/b2b-security-compliance-auditor) (`$0.025` / audit)

### D. Alternate Automated Revenue Streams
1. **Programmatic Data Products (`distribution/data-products/`):** Automated weekly CSV/JSON data drops ($49/drop or $79/mo) with 1-command generation via `npm run data:generate` and scheduled Monday GitHub Actions.
2. **Self-Hosted Docker Engine (`packages/self-hosted-engine/`):** Turnkey private container deployment for enterprise compliance ($49 one-off / $19/mo via Polar license keys).
3. **RapidAPI Hub Gateway (LIVE ON HUB):** Public listing at [rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence](https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence) with Basic ($0), Pro ($19/mo), Ultra ($79/mo), and Mega ($199/mo) plans live, `RAPIDAPI_PROXY_SECRET` verified on Cloudflare, and PayPal payout account connected.
4. **Growth & Outbound CLI (`packages/cli/`):** Published CLI tool (`signalfoundry-cli@1.0.1` on npm with permanent token in `~/.npmrc`) driving users to the $29/mo Pro API.
5. **Apify Actor 5 (Security & Compliance):** Live on Apify Store charging `$0.025` per audit event.

### E. npm Registry & MCP Ecosystem
* **Package Name:** `signalfoundry-mcp` (Version `1.0.0`, published by `dkifer`)
* **Install Command:** `npx -y signalfoundry-mcp`
* **GitHub Repository:** [github.com/datdamdavid/b2b-signal-suite](https://github.com/datdamdavid/b2b-signal-suite)
* **Glama Integration:** Configured via `glama.json` (`maintainers: ["datdamdavid"]`) + Glama GitHub App.

---

## 2. Daily Operations & Health Monitoring

### Automated Synthetic Health Check
The repo runs an automated daily health monitor in GitHub Actions at `11:15 UTC`. To run it locally:
```bash
cd "/media/david/Apollo Storage/projects/b2b-signal-suite"
npm run monitor
```
This tests all 4 extraction engines live against production websites (`calendly.com`, `greenhouse:figma`, `lever:spotify`, `ashby:linear`, `linear.app/pricing`, `cloudflare.com`) and outputs structured latency and health diagnostics.

---

## 3. Customer & Key Management

### How to Manually Issue an API Key
If an agency or partner requests a custom trial key, you can issue one instantly using your `ADMIN_MASTER_KEY` (saved in `apps/direct-api/.env` and Cloudflare Secrets):

```bash
curl -X POST https://signal-suite-api.signalfoundry-labs.workers.dev/v1/account/issue-key \
  -H "Authorization: Bearer YOUR_ADMIN_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{"keyPrefix": "SF_VIP", "monthlyQuota": 50000, "customerEmail": "client@agency.com"}'
```

### How to Inspect Active Subscriptions & Keys in KV
```bash
cd "/media/david/Apollo Storage/projects/b2b-signal-suite/apps/direct-api"
npx wrangler kv key list --namespace-id=2c0bd6f65fde4b0784757b40b9df13e9
```

---

## 4. Growth & Traffic Playbook (Next Steps)

1. **Submit Workflows to n8n Community Library:**
   - Go to [n8n.io/creators](https://n8n.io) or the n8n community forum.
   - Share the 3 pre-built workflow JSONs in `distribution/n8n-workflows/`.
2. **Publish the Cold Email Stack Breakdown:**
   - Post Section 5.1 from `distribution/launch-copy/apify-and-community-launch-pack.md` to `r/coldemail`.
3. **Share the Free n8n Workflows:**
   - Post Section 5.2 from `distribution/launch-copy/apify-and-community-launch-pack.md` to `r/n8n`.
4. **IndieHackers Launch Post:**
   - Post Section 5.4 from `distribution/launch-copy/apify-and-community-launch-pack.md` to IndieHackers.
