# Owner Setup & Account Blockers Handoff (`OWNER_ACTION_ITEMS.md`)

Everything that can be built, tested, bundled, and validated locally without human credentials/KYC is **100% complete and passing**.

Run `npm run preflight` anytime to see live readiness status. Below is the **complete list of human-only account blockers** needed to take all revenue channels live.

---

## Blocker 1: Apify Creator Account & CLI Login (~5 mins)
Required to publish all **4 Pay-Per-Event + MCP Server Actors** to the Apify Store (80% revenue share, $0 hosting cost).

1. Sign up / log in at `https://console.apify.com` and complete creator payout verification under **Settings -> Billing / Payouts** (connect **Wise** or **Bank Transfer**).
2. Authenticate the CLI on this machine:
   ```bash
   cd "/media/david/Apollo Storage/projects/b2b-signal-suite"
   npx apify-cli login
   ```

---

## Blocker 2: Polar.sh Merchant-of-Record Product & License Keys (~5 mins)
Required for collecting **$29/month** direct API subscriptions with automatic global VAT/sales-tax handling and zero-maintenance API key issuance.

1. Sign up at `https://polar.sh` and complete Stripe Express payout KYC.
2. Create a recurring product:
   - **Name:** `SignalFoundry Pro API (25,000 Credits / Month)`
   - **Price:** `$29 / month`
   - **Success Redirect URL:** `https://<your-worker-or-domain>/welcome`
3. Attach a **License Keys** Benefit to that product (Polar will automatically generate and email keys to subscribers).
4. Copy two values from Polar:
   - Your **Checkout Link** (`https://buy.polar.sh/polar_cl_...`) -> paste into `POLAR_CHECKOUT_URL` in `apps/direct-api/wrangler.jsonc`.
   - Your **Organization ID** (UUID) -> save via `npx wrangler secret put POLAR_ORG_ID` in Step 3 below.
   - *(Optional)* Create a Polar Webhook pointing to `https://<your-worker-or-domain>/webhooks/polar` for events `benefit_grant.created`, `benefit_grant.updated`, `benefit_grant.cycled`, `benefit_grant.revoked`, and `subscription.revoked`, then save the secret via `npx wrangler secret put POLAR_WEBHOOK_SECRET`.

---

## Blocker 3: Cloudflare Account Login & KV Namespace Binding (~4 mins)
Required to deploy `apps/direct-api` (REST API + Live Sandbox + 5 SEO Pages + `/welcome` Onboarding + OpenAPI + `llms.txt`).

1. Authenticate Wrangler:
   ```bash
   cd "/media/david/Apollo Storage/projects/b2b-signal-suite/apps/direct-api"
   npx wrangler login
   ```
2. Create the two free KV namespaces:
   ```bash
   npx wrangler kv namespace create API_KEYS
   npx wrangler kv namespace create PRICING_SNAPSHOTS
   ```
3. Uncomment `kv_namespaces` in `apps/direct-api/wrangler.jsonc` and paste the two returned namespace `id` strings, plus your `POLAR_CHECKOUT_URL` and Apify profile URL.
4. Set your secrets:
   ```bash
   npx wrangler secret put POLAR_ORG_ID
   npx wrangler secret put ADMIN_MASTER_KEY
   # Optional if Polar webhook enabled:
   npx wrangler secret put POLAR_WEBHOOK_SECRET
   ```

---

## One-Command Full Deployment (Once Blockers 1–3 Are Done)

From `/media/david/Apollo Storage/projects/b2b-signal-suite`:

```bash
# 1. Verify all 6 preflight checks show READY:
npm run preflight

# 2. Build, test, push all 4 Apify Actors, and deploy the Cloudflare Worker:
npm run deploy:all
```

---

## Post-Deploy Monetization Toggles (~5 mins)

1. **Set Pay-Per-Event (PPE) Prices in Apify Console** (`Actors -> <Actor> -> Publication -> Monetization -> Pay per event`):
   | Actor Folder | Actor Name | Event Name | Recommended Price |
   | :--- | :--- | :--- | :--- |
   | `actors/smb-lead-enricher` | `smb-lead-pixel-tech-enricher` | `domain-enriched` | **`$0.004`** ($4 / 1k) |
   | `actors/ats-hiring-signals` | `ats-tech-hiring-intent-signals` | `company-board-analyzed` | **`$0.015`** ($15 / 1k) |
   | `actors/saas-pricing-monitor` | `saas-pricing-tier-diff-monitor` | `pricing-page-analyzed` | **`$0.020`** ($20 / 1k) |
   | `actors/ai-seo-llms-auditor` | `ai-seo-llms-txt-geo-auditor` | `site-ai-audited` | **`$0.006`** ($6 / 1k) |

2. **(Optional Bonus Channel #3) Publish Standalone `npx` MCP Server to npm & MCP Registries:**
   ```bash
   npm login
   cd packages/mcp-server
   # Update SIGNALFOUNDRY_API_URL default in src/index.ts if using a custom domain, then:
   npm run build && npm publish --access public
   ```
   Then submit `packages/mcp-server/server.json` to Smithery.ai, Glama.ai, and the Official MCP Registry for free organic Cursor/Claude Desktop installs.

3. **(Optional Bonus Channel #4) Publish Free Workflow Funnels:**
   - Upload the 3 JSON workflows in `distribution/n8n-workflows/` to **n8n Creator Hub**.
   - Post the value-first templates in `distribution/launch-copy/apify-and-community-launch-pack.md` to `r/coldemail`, `r/n8n`, `r/clay`, and Indie Hackers.
