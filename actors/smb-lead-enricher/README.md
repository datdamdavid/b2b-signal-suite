# SMB Ad-Pixel, Booking Tech & Contact Enricher (Clay, n8n, Make & MCP)

Turn raw local business websites (from **Google Maps Scraper**, Yelp, or CSV lists) into **ready-to-send agency sales triggers** in one fast HTTP pass—at a fraction of BuiltWith or Wappalyzer pricing.

## What You Get Per Domain
- **Paid Ad Spend Signals (with IDs):** Meta Pixel (`fbq` Pixel IDs), Google Ads Conversion Tags (`AW-...`), Google Tag Manager (`GTM-...`), GA4 (`G-...`), TikTok Pixel, LinkedIn Insight Tag, Hotjar, Microsoft Clarity.
- **Vertical SMB & Booking Tech Stack:** ServiceTitan, Jobber, Housecall Pro, Workiz, Mindbody, Boulevard, Vagaro, Zenoti, Jane App, NexHealth, Zocdoc, Toast POS, OpenTable, Resy, Calendly, Acuity, Square, Shopify, WooCommerce.
- **CRM & AI Receptionist / Chat Detection:** GoHighLevel (`leadconnectorhq`), Podium, Birdeye, Intercom, HubSpot, Drift, Crisp, Tidio, LiveChat, Zendesk.
- **Verified Contact Details:** De-obfuscated business emails (filtered against `sentry@`, `wixpress@`, `noreply@`, and asset false positives), normalized phone numbers, social links (LinkedIn, Instagram, Facebook, TikTok, YouTube, X), and `LocalBusiness` JSON-LD metadata.
- **Ready-Made Cold Email Pitch Angles (`salesSignals.pitchAngles`):** Automatically flags high-converting gaps like *"Running Google Ads without Meta retargeting pixel"* or *"No live chat or AI web-chat widget detected."*

## Modes Supported
1. **Batch Mode:** Drop 10 to 50,000 domains into `domains` via Apify UI, Clay, n8n, or Make.com.
2. **Standby REST + Native MCP Server (`/mcp`):** Connect directly to Claude, Cursor, or custom AI agents via `https://mcp.apify.com` or Standby URL.

## Pricing (Pay-Per-Event)
You are **only charged for reachable, successfully enriched domains** (`domain-enriched` event). Failed/dead domains are free.
