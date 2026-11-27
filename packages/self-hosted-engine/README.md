# SignalFoundry Self-Hosted Docker Engine

Run the complete SignalFoundry B2B intelligence, ad-pixel detection, hiring signals, and SaaS pricing extraction engine inside your own private cloud, VPC, or on-premise infrastructure.

Zero third-party telemetry, 100% GDPR/SOC-2 privacy compliant, and zero outbound network dependency other than target websites.

---

## 30-Second Docker Quickstart

### Run with Docker CLI
```bash
docker run -d \
  --name signalfoundry-engine \
  -p 8080:8080 \
  -e SIGNALFOUNDRY_LICENSE_KEY=SF_your_license_key_here \
  signalfoundry-engine:latest
```

### Run with Docker Compose
```bash
docker compose up -d
```

Verify the service is up:
```bash
curl http://localhost:8080/health
```

---

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Port to bind the HTTP server. |
| `HOST` | `0.0.0.0` | Network interface to bind. |
| `SIGNALFOUNDRY_LICENSE_KEY` | *(empty)* | Polar.sh license key. Unlocks unlimited concurrent requests. If omitted, runs in Community Evaluation mode (50 req/day). |

---

## Available Endpoints

All endpoints match the public SignalFoundry Cloud API:

1. **`POST /v1/enrich/domain`** — Enrich SMB domains with Meta/Google ad pixels, booking software, verified emails, and pitch angles.
2. **`POST /v1/signals/hiring`** — Extract real-time hiring intent and tech stacks from Greenhouse, Lever, Ashby, and Workable boards.
3. **`POST /v1/monitor/pricing`** — Extract normalized SaaS pricing tiers and compare against historical snapshots.
4. **`POST /v1/audit/ai-readiness`** — Audit websites for AI search (GEO) visibility, AI crawler policies, and `llms.txt`.

---

## Licensing & Upgrades

- **Community Evaluation Mode:** Free forever, capped at 50 requests per day per container.
- **Commercial Self-Hosted License ($49 one-time or $19/mo):** Unlocks unlimited local concurrency, custom internal deployments, and priority security patches.
  - License keys can be purchased at [buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ](https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ).
