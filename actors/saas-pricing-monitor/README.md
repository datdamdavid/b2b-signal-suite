# SaaS Pricing Page Extractor & Stateful Plan-Diff Monitor

Automatically extract competitor SaaS pricing tiers into clean JSON and detect **price hikes, new plans, removed free tiers, and feature gate changes** on daily or weekly schedules.

## Key Capabilities
- **Normalized Plan Schema:** Plan name, monthly vs. annual price, currency (`USD`, `EUR`, `GBP`), billing model (`per_seat`, `flat`, `usage_based`, `custom_enterprise`, `free`), trial badges, CTAs, and feature bullets.
- **Persistent Snapshot Diffing:** Uses a named Apify Key-Value Store (`saas-pricing-snapshots`) across scheduled runs so you receive exact before/after change events (`monthly_price_changed`, `plan_added`, `free_tier_changed`).
- **Instant Slack / Webhook Alerts:** Optional `webhookUrl` fires the moment a competitor changes pricing.
- **Native MCP Server (`/mcp`):** Let Claude, Cursor, or competitive-intel agents inspect live SaaS pricing pages in real time.
