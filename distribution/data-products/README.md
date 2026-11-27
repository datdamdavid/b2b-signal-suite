# SignalFoundry Curated B2B Data Products & Monthly Signal Drops

High-intent, pre-filtered B2B intelligence datasets for cold email agencies, SDR teams, growth hackers, and competitive intel analysts. 

Generated fresh automatically using the **SignalFoundry Zero-Browser Extraction Engine**. No code, no API configuration, and no monthly API credit limits required—just download the CSV or Parquet and drop straight into your CRM, Clay, Smartlead, Instantly, or spreadsheet.

---

## Data Product Catalog & Pricing

| Dataset Drop | Description | Target Use Case | Format | Price | Sample Download |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. B2B Tech Hiring Surge & Intent Feed** | 1,000+ high-growth tech companies hiring for AI, data infrastructure, and security on Greenhouse, Ashby & Lever. Includes tech stack, velocity, and remote %. | Outbound tech sales, recruitment agency sourcing | CSV & JSON | **$49** / drop (or **$79/mo**) | [Download Sample CSV](./datasets/b2b-tech-hiring-signals-sample.csv) |
| **2. SMB Paid Ad Spenders & Tech Gap Feed** | 2,500+ local businesses running Meta/Google/TikTok ads with vertical booking tech, verified emails, phones, and pitch angles. | Agency cold email, marketing automation sales | CSV & JSON | **$49** / drop (or **$79/mo**) | [Download Sample CSV](./datasets/smb-ad-spenders-booking-gaps-sample.csv) |
| **3. SaaS Competitor Pricing Benchmark DB** | Normalized pricing tiers, monthly vs. annual rates, seat minimums, free tier availability, and feature gates across top B2B SaaS. | Product marketing, pricing strategy, founders | CSV & JSON | **$49** / drop (or **$79/mo**) | [Download Sample CSV](./datasets/saas-pricing-benchmark-sample.csv) |
| **4. Enterprise AI-SEO (GEO) Readiness Feed** | Domain audit of AI search visibility, `llms.txt` existence, AI crawler policies (GPTBot, ClaudeBot), and structured data. | SEO agencies, content marketing consultants | CSV & JSON | **$49** / drop (or **$79/mo**) | [Download Sample CSV](./datasets/enterprise-ai-seo-readiness-sample.csv) |
| **⚡ All-Access SignalFoundry Data Pass** | All 4 monthly drops updated continuously + raw API key access (25k credits/mo). | Full-stack agency operators & outbound teams | All Formats + API | **$129/mo** (or **$149 one-off**) | [Get Instant Access](https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ) |

---

## Automated Dataset Generation & CI/CD

To refresh and compile new monthly or weekly drops from live web sources:

```bash
# Generate all 4 production datasets + public samples in seconds:
npm run data:generate
```

This runs the zero-browser core extractor across all target cohorts and regenerates the `.csv` and `.json` files in `distribution/data-products/datasets/`.

---

## License & Commercial Use

All purchased datasets include a full commercial use license:
- Unlimited CRM and outbound campaign usage.
- Resell or package enriched lead lists for client deliverables.
- No per-seat or per-export restrictions.
