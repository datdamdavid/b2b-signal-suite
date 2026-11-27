# SignalFoundry Growth & Outbound CLI (`signalfoundry-cli`)

Terminal-first B2B intelligence, ad-pixel detection, hiring signals, and SaaS pricing extraction for growth engineers, SDRs, and outbound agencies.

---

## 30-Second Quickstart

Run directly without installing:

```bash
# Enrich any company domain:
npx signalfoundry-cli enrich acmeplumbing.com

# Extract ATS hiring velocity & tech stack:
npx signalfoundry-cli hiring ashby:linear

# Parse and monitor SaaS pricing tiers:
npx signalfoundry-cli pricing https://linear.app/pricing

# Audit website AI-search (GEO) readiness & llms.txt:
npx signalfoundry-cli audit https://cloudflare.com

# Audit B2B security certifications (SOC 2, ISO 27001, HIPAA):
npx signalfoundry-cli compliance figma.com
```

---

## Global Installation (Optional)

```bash
npm install -g signalfoundry-cli
```

Once installed, use the short `signalfoundry` alias:
```bash
signalfoundry enrich calendly.com
```

---

## Commands & Usage

| Command | Arguments | Description |
| :--- | :--- | :--- |
| `enrich` | `<domain>` | Detects Meta/Google/TikTok ad pixels, vertical booking tech (ServiceTitan, Jobber, Mindbody), verified emails, and pitch angles. |
| `hiring` | `<target>` | Analyzes Greenhouse, Lever, Ashby, or Workable boards for tech stack signals and 14-day hiring spikes. |
| `pricing` | `<url>` | Normalizes SaaS pricing tiers and reports monthly vs. annual pricing. |
| `audit` | `<url>` | Audits AI search crawler rules (GPTBot, ClaudeBot), `llms.txt`, and structured data. |
| `compliance` | `<domain>` | Scans for SOC 2, ISO 27001, HIPAA, trust centers (Vanta, Drata), and RFC 9116 `security.txt`. |
| `usage` | — | Checks your active API key credit balance and monthly quota. |

---

## Upgrading to Pro (25,000 Credits / Mo)

By default, the CLI operates in Free Demo mode (rate-limited sandbox). To unlock 25,000 monthly credits across all commands:

1. Get your license key at [buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ](https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ).
2. Set the environment variable in your shell profile:
   ```bash
   export SIGNALFOUNDRY_API_KEY="SF_your_license_key_here"
   ```
   Or pass `--key SF_...` directly to any command.
