# RapidAPI Hub Integration & Listing Guide

RapidAPI is the world's largest API marketplace with over 4,000,000 developers. The **SignalFoundry Cloudflare Worker** is pre-configured with native RapidAPI proxy secret authentication (`X-RapidAPI-Proxy-Secret`).

---

## 1. 60-Second RapidAPI Studio Import

1. Log in to [RapidAPI Provider Studio](https://rapidapi.com/studio).
2. Click **Add New API** ➔ **Import OpenAPI (Swagger)**.
3. Upload or paste the contents of [`rapidapi-openapi.json`](./rapidapi-openapi.json).
4. In the **Target URL / Base URL** field, set:
   ```text
   https://signal-suite-api.signalfoundry-labs.workers.dev
   ```

---

## 2. Configure Proxy Secret Authentication

In RapidAPI Studio ➔ **Transformations & Security** ➔ **Proxy Secret**:
1. Copy the generated **RapidAPI Proxy Secret** string.
2. In your local terminal, save the secret to your live Worker:
   ```bash
   cd "/media/david/Apollo Storage/projects/b2b-signal-suite/apps/direct-api"
   npx wrangler secret put RAPIDAPI_PROXY_SECRET
   ```
   *(Paste your RapidAPI secret when prompted).*
3. Now all requests routed from RapidAPI subscribers pass directly through without requiring individual API keys, and RapidAPI handles billing and monthly payouts to you!

---

## 3. Recommended RapidAPI Marketplace Pricing Tiers

Configure these plans under **Plans & Pricing** in RapidAPI Studio:

| Plan Tier | Price | Monthly Quota | Overage Rate | Target Customer |
| :--- | :--- | :--- | :--- | :--- |
| **Basic (Free Discovery)** | **$0.00 / mo** | 50 requests / mo | None (Hard limit) | Developers evaluating endpoints |
| **Pro (Indie & SDRs)** | **$19.00 / mo** | 10,000 requests / mo | $0.003 / request | Growth hackers & cold emailers |
| **Ultra (Agencies)** | **$79.00 / mo** | 50,000 requests / mo | $0.002 / request | Lead gen agencies & RevOps |
| **Mega (Enterprise)** | **$199.00 / mo** | 200,000 requests / mo | $0.001 / request | Data platforms & SaaS enrichers |

---

## 4. Ready-to-Copy SDK Snippets for Listing Documentation

### Python (Requests)
```python
import requests

url = "https://signalfoundry-api.p.rapidapi.com/v1/enrich/domain"
headers = {
    "X-RapidAPI-Key": "YOUR_RAPIDAPI_KEY",
    "X-RapidAPI-Host": "signalfoundry-api.p.rapidapi.com",
    "Content-Type": "application/json"
}
payload = {"domain": "acmeplumbing.com", "maxInternalPages": 2}

response = requests.post(url, json=payload, headers=headers)
print(response.json())
```

### Node.js (Fetch)
```javascript
const response = await fetch("https://signalfoundry-api.p.rapidapi.com/v1/enrich/domain", {
  method: "POST",
  headers: {
    "X-RapidAPI-Key": "YOUR_RAPIDAPI_KEY",
    "X-RapidAPI-Host": "signalfoundry-api.p.rapidapi.com",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ domain: "acmeplumbing.com", maxInternalPages: 2 })
});
const data = await response.json();
console.log(data);
```
