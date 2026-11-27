# B2B Security, Trust Center & Compliance Auditor (SOC 2, ISO 27001, HIPAA & MCP)

Audit company websites for enterprise security posture, compliance certifications (**SOC 2 Type II, ISO 27001, HIPAA, GDPR, PCI-DSS**), public **Trust Centers** (Vanta, Drata, SafeBase, Conveyor), and RFC 9116 **security.txt** vulnerability disclosure policies.

Turn missing compliance certs and unlisted security policies into **high-converting enterprise sales triggers**.

---

## What You Get Per Domain

- **Compliance Certifications (`complianceBadges`):** Automatically scans for SOC 2 Type II, ISO 27001, HIPAA, GDPR, PCI-DSS, FedRAMP, and CCPA badges and legal trust declarations.
- **Trust Center Portals (`trustCenter`):** Identifies public customer assurance portals hosted on Vanta (`vanta.com/trust`), Drata (`drata.com/trust`), SafeBase (`safebase.io`), Conveyor, or custom security subdomains.
- **RFC 9116 Vulnerability Disclosure (`security.txt`):** Checks `/.well-known/security.txt` for security contact email, PGP encryption keys, policy URLs, and expiration dates.
- **Enterprise Security Score (`securityScore`):** A deterministic 0-100 compliance posture rating based on published certs, trust portal, disclosure policy, and HTTPS/HSTS configuration.
- **Sales & SDR Pitch Angles (`complianceGaps`):** Plain-English buying triggers for compliance SaaS vendors, cybersecurity MSPs, and enterprise SDRs (e.g., *"Selling B2B SaaS without a public Trust Center or SOC 2 badge"* or *"Missing RFC 9116 security.txt policy"*).

---

## Modes Supported

1. **Batch Mode:** Audit 10 to 50,000 domains via Apify UI, Clay, n8n, or Make.com.
2. **Standby REST + Native MCP Server (`/mcp`):** Connect directly to Claude, Cursor, or AI SDR agents via `https://mcp.apify.com` or the Standby URL. REST endpoint: `POST /api/audit { "domain": "example.com" }`. MCP tool: `audit_company_compliance`.

---

## Pricing (Pay-Per-Event)

You are **only charged for reachable, successfully audited domains** (`$0.025` per domain via `domain-compliance-audited` event). Failed or unreachable domains are free.

---

## The SignalFoundry B2B Intelligence Suite

Cross-reference your leads with our full suite of automated intelligence tools:

- [SMB Ad-Pixel & Booking Tech Enricher](https://apify.com/signalfoundry-labs/smb-lead-pixel-tech-enricher) — Enrich local business leads with ad pixels, CRM stack, and outreach angles.
- [ATS Hiring Intent & Tech-Stack Scraper](https://apify.com/signalfoundry-labs/ats-tech-hiring-intent-signals) — Detect company tech stacks (Snowflake, dbt, SOC 2, Clay) and hiring velocity from Greenhouse, Lever, Ashby & Workable.
- [SaaS Pricing Tier Diff Monitor](https://apify.com/signalfoundry-labs/saas-pricing-tier-diff-monitor) — Monitor competitor SaaS pricing plans, price hikes, and free tier removals.
- [AI SEO & llms.txt GEO Auditor](https://apify.com/signalfoundry-labs/ai-seo-llms-txt-geo-auditor) — Audit website readiness for ChatGPT, Perplexity, and Claude search crawlers.

Need high-volume REST access across all 5 products in Clay or n8n? Check out the [SignalFoundry Pro API](https://signal-suite-api.signalfoundry-labs.workers.dev) ($29/mo for 25,000 monthly checks).
