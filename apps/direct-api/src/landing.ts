import { resolveCardCheckout, type Env } from './auth-billing.js';

const SAMPLE_INSPECT_JSON = JSON.stringify(
  {
    domain: 'stripe.com',
    latencyMs: 312,
    enrichment: {
      reachable: true,
      httpStatus: 200,
      title: 'Stripe | Financial Infrastructure to Grow Your Revenue',
      adPixels: {
        googleAds: true,
        metaPixel: true,
        linkedInInsight: true,
        gtm: true,
      },
      techStack: {
        cms: 'Custom',
        analytics: ['Segment', 'GA4'],
        verticalSmbTools: [],
        chatWidgets: ['Intercom'],
      },
      socials: {
        linkedin: 'https://www.linkedin.com/company/stripe',
        twitter: 'https://x.com/stripe',
      },
      salesSignals: {
        runningPaidAds: true,
        leadScore: 94,
      },
    },
    mx: {
      deliverability: 'DELIVERABLE',
      qualityScore: 0.96,
      hasMxRecords: true,
      mxRecords: [{ priority: 1, exchange: 'aspmx.l.google.com' }],
      isDisposable: false,
      isFreeProvider: false,
    },
    geo: {
      aiReadinessScore: 92,
      llmsTxtExists: true,
      hasSitemapXml: true,
      aiCrawlers: {
        GPTBot: 'allowed',
        ClaudeBot: 'allowed',
        PerplexityBot: 'allowed',
      },
      jsonLdTypes: ['Organization', 'WebSite'],
    },
  },
  null,
  2
);

const SAMPLE_EMAIL_JSON = JSON.stringify(
  {
    email: 'alex@stripe.com',
    deliverability: 'DELIVERABLE',
    qualityScore: 0.96,
    isValidFormat: { value: true },
    isDisposableEmail: { value: false },
    isFreeEmail: { value: false },
    isRoleEmail: { value: false },
    isMxFound: { value: true },
    mxRecords: [
      { priority: 1, exchange: 'aspmx.l.google.com' },
      { priority: 5, exchange: 'alt1.aspmx.l.google.com' },
    ],
    didYouMean: null,
  },
  null,
  2
);

const SAMPLE_DOMAIN_JSON = JSON.stringify(
  {
    domain: 'calendly.com',
    reachable: true,
    httpStatus: 200,
    adPixels: {
      googleAds: true,
      metaPixel: true,
      linkedInInsight: true,
      gtm: true,
    },
    techStack: {
      verticalSmbTools: ['Calendly'],
      analytics: ['GA4', 'Segment'],
    },
    salesSignals: {
      runningPaidAds: true,
      missingRetargetingPixel: false,
      leadScore: 91,
    },
  },
  null,
  2
);

export function renderLandingHtml(env: Env, origin: string): string {
  const brand = escapeHtml(env.PUBLIC_BRAND_NAME || 'SignalFoundry API');
  const price = escapeHtml(env.MONTHLY_PRICE_USD || '29');
  const cardCheckout = resolveCardCheckout(env);
  const cardUrl = escapeHtml(cardCheckout.url);
  const apifyUrl = escapeHtml(env.APIFY_STORE_PROFILE_URL || 'https://apify.com/signalfoundry-labs');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${brand} — Real-Time B2B Data Validation &amp; Intelligence API</title>
  <meta name="description" content="Validate emails with live DoH MX &amp; typo autocorrect, enrich SMB domains with ad pixels &amp; booking tech, and monitor ATS hiring intent via high-speed Edge REST API.">
  <style>
    :root {
      color-scheme: dark;
      --bg: #0b0f17;
      --surface: #121826;
      --surface-elevated: #182133;
      --border: #26324a;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-strong: #0ea5e9;
      --success: #34d399;
      --warning: #f59e0b;
      --danger: #ef4444;
      --radius: 12px;
      --font-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    *, *::before, *::after { box-sizing: border-box; }

    html { scroll-behavior: smooth; }

    body {
      margin: 0;
      font-family: var(--font-sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
    }

    .container {
      inline-size: min(1140px, 100% - 2.5rem);
      margin-inline: auto;
    }

    header.site-header {
      position: sticky;
      top: 0;
      z-index: 50;
      background: rgba(11, 15, 23, 0.92);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-block-end: 1px solid var(--border);
    }

    .nav-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding-block: 0.7rem;
    }

    .brand {
      font-weight: 700;
      font-size: 1.08rem;
      color: var(--text);
      text-decoration: none;
      letter-spacing: -0.02em;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .brand-dot {
      inline-size: 8px;
      block-size: 8px;
      border-radius: 9999px;
      background: var(--success);
      box-shadow: 0 0 8px rgba(52, 211, 153, 0.65);
      display: inline-block;
    }

    .nav-right {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1.25rem;
    }

    nav ul {
      display: flex;
      flex-wrap: wrap;
      list-style: none;
      margin: 0;
      padding: 0;
      gap: 1.15rem;
    }

    nav a {
      color: var(--muted);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
    }

    nav a:hover, nav a:focus-visible {
      color: var(--accent);
    }

    .btn-nav {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.45rem 0.95rem;
      border-radius: 8px;
      background: var(--accent-strong);
      color: #04101c;
      font-weight: 700;
      font-size: 0.85rem;
      text-decoration: none;
      white-space: nowrap;
      transition: background 0.15s ease;
    }

    .btn-nav:hover, .btn-nav:focus-visible {
      background: var(--accent);
    }

    .trust-bar {
      border-block-start: 1px solid rgba(38, 50, 74, 0.7);
      background: rgba(18, 24, 38, 0.75);
      padding-block: 0.38rem;
    }

    .trust-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 1.25rem;
      font-size: 0.78rem;
      color: var(--muted);
      font-family: var(--font-mono);
    }

    .trust-items {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 0.85rem;
    }

    .trust-live {
      color: var(--success);
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }

    .trust-sep {
      color: #475569;
    }

    .trust-link {
      color: var(--muted);
      text-decoration: none;
      border-bottom: 1px dotted rgba(148, 163, 184, 0.45);
    }

    .trust-link:hover, .trust-link:focus-visible {
      color: var(--accent);
      border-bottom-color: var(--accent);
    }

    .hero-trust-note {
      font-size: 0.82rem;
      color: var(--muted);
      margin: 0;
      font-family: var(--font-mono);
    }

    .trial-card {
      display: none;
      margin-block-start: 0.5rem;
      padding: 1.1rem 1.25rem;
      border-radius: var(--radius);
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(52, 211, 153, 0.08));
      border: 1px solid rgba(52, 211, 153, 0.45);
      gap: 0.75rem;
    }

    .trial-card.visible {
      display: grid;
    }

    .trial-card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--success);
    }

    .trial-key-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
      align-items: center;
    }

    .trial-key-box {
      flex: 1 1 280px;
      background: #05080f;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.55rem 0.85rem;
      font-family: var(--font-mono);
      font-size: 0.84rem;
      color: var(--success);
      word-break: break-all;
    }

    .trial-btn-sm {
      padding: 0.48rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface-elevated);
      color: var(--text);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }

    .trial-btn-sm:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    .hero {
      padding-block: 1.75rem 1.15rem;
      display: grid;
      gap: 0.85rem;
      max-inline-size: 920px;
    }

    .badge {
      display: inline-block;
      inline-size: fit-content;
      padding-block: 0.22rem;
      padding-inline: 0.7rem;
      background: rgba(56, 189, 248, 0.12);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.28);
      border-radius: 9999px;
      font-size: 0.76rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    h1 {
      font-size: clamp(1.9rem, 3.8vw, 2.75rem);
      line-height: 1.12;
      letter-spacing: -0.03em;
      margin: 0;
    }

    p.lead {
      font-size: 1.05rem;
      color: var(--muted);
      margin: 0;
      max-inline-size: 70ch;
    }

    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.85rem;
      align-items: center;
      margin-block-start: 0.35rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding-block: 0.7rem;
      padding-inline: 1.35rem;
      border-radius: 10px;
      font-weight: 700;
      font-size: 0.94rem;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
      transition: background 0.15s ease, border-color 0.15s ease;
    }

    .btn-primary {
      background: var(--accent-strong);
      color: #04101c;
    }

    .btn-primary:hover, .btn-primary:focus-visible {
      background: var(--accent);
    }

    .btn-secondary {
      background: var(--surface-elevated);
      color: var(--text);
      border-color: var(--border);
    }

    .btn-secondary:hover, .btn-secondary:focus-visible {
      border-color: var(--accent);
    }

    .subtle-link {
      color: var(--muted);
      font-size: 0.88rem;
      font-weight: 500;
      text-decoration: none;
      padding-inline-start: 0.25rem;
    }

    .subtle-link:hover, .subtle-link:focus-visible {
      color: var(--accent);
      text-decoration: underline;
    }

    .demo-header-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .demo-meta {
      font-size: 0.8rem;
      color: var(--muted);
      font-family: var(--font-mono);
    }

    .upgrade-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.95rem 1.2rem;
      border-radius: var(--radius);
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(56, 189, 248, 0.05));
      border: 1px solid rgba(56, 189, 248, 0.35);
    }

    .upgrade-banner-copy strong {
      display: block;
      font-size: 0.96rem;
      color: var(--text);
    }

    .upgrade-banner-copy span {
      font-size: 0.84rem;
      color: var(--muted);
    }

    .upgrade-banner-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: center;
    }

    section {
      padding-block: 2.5rem;
      border-block-start: 1px solid var(--border);
    }

    h2 {
      font-size: 1.65rem;
      letter-spacing: -0.02em;
      margin-block-start: 0;
      margin-block-end: 1.25rem;
    }

    .section-sub {
      color: var(--muted);
      margin-block: -0.85rem 1.35rem;
      font-size: 0.96rem;
    }

    .sandbox-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.15rem 1.25rem;
      display: grid;
      gap: 0.85rem;
    }

    .sandbox-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.6rem;
    }

    .sandbox-tab-btn {
      background: transparent;
      border: none;
      color: var(--muted);
      font-weight: 600;
      font-size: 0.86rem;
      padding: 0.4rem 0.85rem;
      border-radius: 6px;
      cursor: pointer;
    }

    .sandbox-tab-btn.active {
      background: rgba(56, 189, 248, 0.15);
      color: var(--accent);
    }

    .sandbox-form {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .sandbox-form input[type="text"] {
      flex: 1 1 280px;
      padding-block: 0.65rem;
      padding-inline: 0.95rem;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 0.92rem;
      font-family: var(--font-mono);
    }

    .sandbox-form input[type="text"]:focus {
      outline: 2px solid var(--accent);
      outline-offset: -1px;
    }

    .preset-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      align-items: center;
      font-size: 0.82rem;
      color: var(--muted);
    }

    .chip-btn {
      background: var(--surface-elevated);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 0.22rem 0.6rem;
      border-radius: 5px;
      font-size: 0.78rem;
      cursor: pointer;
      font-family: var(--font-mono);
    }

    .chip-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    pre {
      background: #05080f;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1rem 1.15rem;
      overflow-x: auto;
      font-family: var(--font-mono);
      font-size: 0.8rem;
      line-height: 1.48;
      color: #cbd5e1;
      margin: 0;
      max-height: 310px;
    }

    /* Extracted Fields Proof Table */
    .fields-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.25rem;
    }

    @media (max-width: 820px) {
      .fields-grid {
        grid-template-columns: 1fr;
      }
    }

    .fields-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }

    .fields-card-header {
      padding: 0.8rem 1.1rem;
      background: var(--surface-elevated);
      border-block-end: 1px solid var(--border);
      font-weight: 700;
      font-size: 0.92rem;
      color: var(--text);
    }

    .fields-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
    }

    .fields-table tr {
      border-block-end: 1px solid rgba(38, 50, 74, 0.7);
    }

    .fields-table tr:last-child {
      border-block-end: none;
    }

    .fields-table td {
      padding: 0.65rem 1.1rem;
      vertical-align: top;
    }

    .fields-table td.field-key {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--accent);
      white-space: nowrap;
      width: 42%;
    }

    .fields-table td.field-desc {
      color: var(--muted);
    }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 1.35rem;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.4rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1rem;
    }

    .card h3 {
      margin: 0;
      font-size: 1.15rem;
      color: var(--text);
    }

    .card ul {
      margin: 0;
      padding-inline-start: 1.2rem;
      color: var(--muted);
      font-size: 0.9rem;
    }

    .card footer {
      border-block-start: 1px solid var(--border);
      padding-block-start: 0.75rem;
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: var(--accent);
    }

    .price-tag {
      font-size: 2.15rem;
      font-weight: 800;
      color: var(--text);
      margin: 0 0 0.35rem;
      line-height: 1;
    }

    .price-tag span {
      font-size: 0.9rem;
      font-weight: 400;
      color: var(--muted);
    }

    .price-unit {
      font-size: 0.82rem;
      font-family: var(--font-mono);
      color: var(--success);
      margin: 0 0 0.85rem;
    }

    /* Tabs Component */
    .tabs {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }

    .tablist {
      display: flex;
      border-block-end: 1px solid var(--border);
      background: var(--surface-elevated);
    }

    .tablist button {
      background: transparent;
      border: none;
      color: var(--muted);
      padding: 0.75rem 1.25rem;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      border-block-end: 2px solid transparent;
    }

    .tablist button[aria-selected="true"] {
      color: var(--accent);
      border-block-end-color: var(--accent);
      background: var(--surface);
    }

    .tabpanel-inner {
      padding: 1rem;
    }

    footer.site-footer {
      border-block-start: 1px solid var(--border);
      padding-block: 2.25rem;
      font-size: 0.875rem;
      color: var(--muted);
    }

    details[name="faq"] {
      border-block-end: 1px solid var(--border);
      padding-block: 1rem;
    }

    details[name="faq"] summary {
      cursor: pointer;
      font-weight: 600;
      color: var(--text);
    }

    details[name="faq"] p {
      margin-block-start: 0.5rem;
      margin-block-end: 0;
      color: var(--muted);
    }

    .visually-hidden {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="container nav-bar">
      <a class="brand" href="/"><span class="brand-dot" aria-hidden="true"></span>${brand}</a>
      <div class="nav-right">
        <nav aria-label="Main Navigation">
          <ul>
            <li><a href="#sandbox">Live Playground</a></li>
            <li><a href="#fields">Extracted Fields</a></li>
            <li><a href="#endpoints">Endpoints</a></li>
            <li><a href="#quickstart">Quickstart</a></li>
            <li><a href="#pricing">Pricing</a></li>
            <li><a href="/openapi.json">OpenAPI 3.1</a></li>
          </ul>
        </nav>
        <a class="btn-nav" href="#free-trial" id="nav-trial-cta" onclick="issueFreeTrialKey()">Get Free API Key</a>
      </div>
    </div>
    <div class="trust-bar">
      <div class="container trust-strip">
        <div class="trust-items">
          <a class="trust-live" href="/health" style="text-decoration: none;">● Live Edge Health (/health)</a>
          <span class="trust-sep">·</span>
          <a class="trust-link" href="https://github.com/datdamdavid/b2b-signal-suite" target="_blank" rel="noopener">Open-Source MIT (GitHub)</a>
          <span class="trust-sep">·</span>
          <a class="trust-link" href="${apifyUrl}" target="_blank" rel="noopener">5 Live Actors on Apify Store</a>
          <span class="trust-sep">·</span>
          <span>Cloudflare Global Edge · &lt;500ms avg</span>
        </div>
      </div>
    </div>
  </header>

  <main class="container">
    <div class="hero" id="free-trial">
      <span class="badge">B2B Data Validation &amp; Enrichment API · Built for Clay, n8n, Make &amp; AI Agents</span>
      <h1>Replace $500/mo Data Subscriptions With One Fast Edge API.</h1>
      <p class="lead">
        Enrich any B2B domain with live ad pixels, booking stack, Cloudflare DoH MX deliverability, ATS hiring intent, and AI-Search (GEO) readiness in &lt;500ms.
      </p>
      <div class="cta-row">
        <button type="button" class="btn btn-primary" id="hero-trial-btn" onclick="issueFreeTrialKey()">Get Free API Key (25 Live Calls)</button>
        <a class="btn btn-secondary" id="hero-pro-btn" href="${cardUrl}" target="_blank" rel="noopener">Start Pro — $${price}/mo (25k calls)</a>
      </div>
      <p class="hero-trust-note">Secure Card Billing (Polar.sh / Stripe) · 7-Day Refund Guarantee · <a class="trust-link" href="mailto:support@signalfoundry.dev">support@signalfoundry.dev</a></p>

      <div class="trial-card" id="trial-key-card" aria-live="polite">
        <div class="trial-card-head">
          <span id="trial-status-title">Generating your 25-call Free Trial API Key...</span>
          <span style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--muted);" id="trial-status-sub">All 6 endpoints · 30-day validity</span>
        </div>
        <div class="trial-key-row" id="trial-key-controls" style="display: none;">
          <div class="trial-key-box" id="trial-key-value"></div>
          <button type="button" class="trial-btn-sm" id="copy-trial-key" onclick="copyTrialText('key')">Copy API Key</button>
          <button type="button" class="trial-btn-sm" id="copy-trial-header" onclick="copyTrialText('header')">Copy Clay/n8n Header</button>
          <button type="button" class="trial-btn-sm" id="copy-trial-curl" onclick="copyTrialText('curl')">Copy cURL</button>
        </div>
        <pre id="trial-curl-pre" style="display: none; max-height: 140px;"><code id="trial-curl-code"></code></pre>
      </div>
    </div>

    <!-- Live Interactive Playground (Above the Fold, Pre-Populated) -->
    <section id="sandbox" aria-labelledby="sandbox-heading" style="padding-block-start: 0.75rem; padding-block-end: 2rem; border-block-start: none;">
      <div class="demo-header-row" style="margin-block-end: 0.75rem;">
        <h2 id="sandbox-heading" style="margin: 0; font-size: 1.3rem;">⚡ Try It Live — Free (No Signup)</h2>
        <span class="demo-meta" id="demo-status-pill">Pre-loaded: stripe.com (312ms) · 3 free live checks / day · No API key required</span>
      </div>
      <div class="sandbox-box">
        <div class="sandbox-tabs">
          <button type="button" class="sandbox-tab-btn active" id="mode-inspect" onclick="setSandboxMode('inspect')">🔍 Full Domain Inspect (Enrich + MX + GEO)</button>
          <button type="button" class="sandbox-tab-btn" id="mode-email" onclick="setSandboxMode('email')">✉️ Email Deliverability &amp; MX</button>
          <button type="button" class="sandbox-tab-btn" id="mode-domain" onclick="setSandboxMode('domain')">🌐 SMB Ad Pixels</button>
        </div>

        <!-- Presets -->
        <div class="preset-chips" id="inspect-presets">
          <span>Quick test:</span>
          <button type="button" class="chip-btn" onclick="testInspect('stripe.com')">stripe.com</button>
          <button type="button" class="chip-btn" onclick="testInspect('linear.app')">linear.app</button>
          <button type="button" class="chip-btn" onclick="testInspect('calendly.com')">calendly.com</button>
          <button type="button" class="chip-btn" onclick="testInspect('getjobber.com')">getjobber.com</button>
        </div>
        <div class="preset-chips" id="email-presets" style="display: none;">
          <span>Quick test:</span>
          <button type="button" class="chip-btn" onclick="testEmail('alex@stripe.com')">alex@stripe.com (Valid)</button>
          <button type="button" class="chip-btn" onclick="testEmail('user@gmai.com')">user@gmai.com (Typo Fix)</button>
          <button type="button" class="chip-btn" onclick="testEmail('temp@mailinator.com')">temp@mailinator.com (Disposable)</button>
          <button type="button" class="chip-btn" onclick="testEmail('support@github.com')">support@github.com (Role)</button>
        </div>
        <div class="preset-chips" id="domain-presets" style="display: none;">
          <span>Quick test:</span>
          <button type="button" class="chip-btn" onclick="testDomain('calendly.com')">calendly.com</button>
          <button type="button" class="chip-btn" onclick="testDomain('getjobber.com')">getjobber.com</button>
          <button type="button" class="chip-btn" onclick="testDomain('servicetitan.com')">servicetitan.com</button>
        </div>

        <form id="demo-form" class="sandbox-form">
          <label for="demo-input" class="visually-hidden">Target to inspect</label>
          <input id="demo-input" name="target" type="text" value="stripe.com" placeholder="Enter any domain (e.g. stripe.com, linear.app)" required>
          <button type="submit" class="btn btn-primary" id="demo-btn">Run Live Check</button>
        </form>

        <pre role="region" aria-label="Live JSON API output" tabindex="0"><code id="demo-output">${escapeHtml(SAMPLE_INSPECT_JSON)}</code></pre>

        <div class="upgrade-banner" id="demo-upgrade-cta">
          <div class="upgrade-banner-copy">
            <strong>Ready for production volume? Instant API key delivery.</strong>
            <span>Pro Plan: $${price}/mo ($1.16 / 1,000 calls, 25,000 calls) · Secure Card Billing (Polar.sh / Stripe) · 7-Day Refund Guarantee</span>
          </div>
          <div class="upgrade-banner-actions">
            <a class="btn btn-primary" href="${cardUrl}" target="_blank" rel="noopener">Start Pro — $${price}/mo (25k calls)</a>
            <button type="button" class="btn btn-secondary" onclick="issueFreeTrialKey(); document.getElementById('free-trial').scrollIntoView({ behavior: 'smooth' });">Generate Free 25-Call Key</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Exact Fields Extracted Proof Table -->
    <section id="fields" aria-labelledby="fields-heading">
      <h2 id="fields-heading">Exact Fields Extracted (Every Call)</h2>
      <p class="section-sub">Typed, deterministic JSON outputs ready for Clay HTTP columns, n8n workflows, CRM enrichment, and AI agent tool calls.</p>
      <div class="fields-grid">
        <div class="fields-card">
          <div class="fields-card-header">Domain Enrichment, Contacts &amp; Email MX</div>
          <table class="fields-table">
            <tbody>
              <tr>
                <td class="field-key">mx.deliverability<br>mx.mxRecords[]</td>
                <td class="field-desc">Live Cloudflare DoH MX hostnames, priorities &amp; 0.00–1.00 deliverability score</td>
              </tr>
              <tr>
                <td class="field-key">mx.isDisposable<br>mx.didYouMean</td>
                <td class="field-desc">5,000+ disposable domain blocklist, role-account flag &amp; typo autocorrect</td>
              </tr>
              <tr>
                <td class="field-key">enrichment.adPixels</td>
                <td class="field-desc">Google Ads (<code>AW-</code>), Meta Pixel, LinkedIn Insight, TikTok &amp; GTM container IDs</td>
              </tr>
              <tr>
                <td class="field-key">enrichment.techStack</td>
                <td class="field-desc">Booking &amp; vertical SMB stack (Calendly, ServiceTitan, Jobber, Mindbody, Toast, Podium)</td>
              </tr>
              <tr>
                <td class="field-key">enrichment.emails[]<br>phones[] / socials</td>
                <td class="field-desc">De-obfuscated emails, normalized phones, LinkedIn/X/IG links &amp; sales pitch angles</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="fields-card">
          <div class="fields-card-header">Hiring Intent, SaaS Pricing &amp; AI-Search (GEO)</div>
          <table class="fields-table">
            <tbody>
              <tr>
                <td class="field-key">hiring.openRoles[]<br>detectedTechStack[]</td>
                <td class="field-desc">Greenhouse, Lever, Ashby &amp; Workable roles + 35+ stack signals (Snowflake, dbt, SOC 2)</td>
              </tr>
              <tr>
                <td class="field-key">hiring.salaryMin<br>hiring.salaryMax</td>
                <td class="field-desc">Normalized compensation bands, workplace type (remote/hybrid) &amp; 14-day velocity</td>
              </tr>
              <tr>
                <td class="field-key">pricing.plans[]<br>diff.events[]</td>
                <td class="field-desc">Monthly/annual SaaS tiers, per-seat billing &amp; KV baseline price-change diffs</td>
              </tr>
              <tr>
                <td class="field-key">geo.aiReadinessScore<br>geo.llmsTxtExists</td>
                <td class="field-desc"><code>/llms.txt</code> validation, GPTBot/ClaudeBot/PerplexityBot rules &amp; auto-generated draft</td>
              </tr>
              <tr>
                <td class="field-key">compliance.certs[]<br>trustCenterUrl</td>
                <td class="field-desc">SOC 2 Type II, ISO 27001, HIPAA, Vanta/Drata Trust Centers &amp; RFC 9116 <code>security.txt</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Endpoints Grid -->
    <section id="endpoints" aria-labelledby="endpoints-heading">
      <h2 id="endpoints-heading">Six Production-Grade B2B Endpoints Under One Key</h2>
      <div class="card-grid">
        <article class="card">
          <h3>1. Email Deliverability &amp; MX Verification</h3>
          <div>
            <p>Sub-150ms email verification with zero blackbox booleans.</p>
            <ul>
              <li>DNS-over-HTTPS live MX record resolution with hostnames &amp; priorities</li>
              <li>5,000+ disposable domain blacklist &amp; free provider detector</li>
              <li>Domain typo auto-correction (e.g. <code>gmai.com -&gt; gmail.com</code>)</li>
              <li>Local-part entropy scoring to catch random bot addresses</li>
            </ul>
          </div>
          <footer><code>POST /v1/validate/email</code></footer>
        </article>

        <article class="card">
          <h3>2. SMB Ad-Pixel &amp; Tech Enricher</h3>
          <div>
            <p>Turn Google Maps URLs into qualified agency leads in ~800ms.</p>
            <ul>
              <li>Meta Pixel, Google Ads (AW-), GTM, TikTok &amp; LinkedIn Insight tags</li>
              <li>ServiceTitan, Jobber, Mindbody, Toast, Calendly, Podium, GoHighLevel</li>
              <li>De-obfuscated emails, phones &amp; auto-generated sales pitch angles</li>
            </ul>
          </div>
          <footer><code>POST /v1/enrich/domain</code></footer>
        </article>

        <article class="card">
          <h3>3. ATS Tech &amp; Hiring Intent Feed</h3>
          <div>
            <p>Spot funded companies actively investing in new infrastructure or compliance.</p>
            <ul>
              <li>Greenhouse, Lever, Ashby &amp; Workable unified JSON</li>
              <li>35+ stack signals (Snowflake, dbt, SOC 2, OpenAI, Clay, Salesforce)</li>
              <li>Normalized salary bands, remote status &amp; 14-day velocity</li>
            </ul>
          </div>
          <footer><code>POST /v1/signals/hiring</code></footer>
        </article>

        <article class="card">
          <h3>4. SaaS Pricing &amp; Diff Monitor</h3>
          <div>
            <p>Track competitor pricing pages and get structured plan-change events.</p>
            <ul>
              <li>Extracts plan names, monthly/annual prices &amp; per-seat models</li>
              <li>Persistent KV baseline diffing across scheduled runs</li>
              <li>Flags price hikes, removed free tiers &amp; feature shifts</li>
            </ul>
          </div>
          <footer><code>POST /v1/monitor/pricing</code></footer>
        </article>

        <article class="card">
          <h3>5. AI-Search (GEO) &amp; llms.txt Auditor</h3>
          <div>
            <p>Audit AI search visibility and generate ready-to-send <code>llms.txt</code> deliverables.</p>
            <ul>
              <li>Checks GPTBot, ClaudeBot, PerplexityBot &amp; Google-Extended rules</li>
              <li>Validates <code>/llms.txt</code>, <code>/llms-full.txt</code>, JSON-LD &amp; OpenGraph</li>
              <li>Auto-generates a spec-compliant <code>suggestedLlmsTxt</code> draft</li>
            </ul>
          </div>
          <footer><code>POST /v1/audit/ai-readiness</code></footer>
        </article>

        <article class="card">
          <h3>6. B2B Security &amp; Compliance Auditor</h3>
          <div>
            <p>Audit vendor trust centers and compliance security policies.</p>
            <ul>
              <li>Detects SOC 2 Type II, ISO 27001, HIPAA, GDPR &amp; CCPA badges</li>
              <li>Scans Trust Centers (Vanta, Drata, SafeBase, Conveyor)</li>
              <li>Parses RFC 9116 <code>/.well-known/security.txt</code> policies</li>
            </ul>
          </div>
          <footer><code>POST /v1/audit/compliance</code></footer>
        </article>
      </div>
    </section>

    <!-- Quickstart Snippets -->
    <section id="quickstart" aria-labelledby="quickstart-heading">
      <h2 id="quickstart-heading">Quickstart Integration</h2>
      <div class="tabs">
        <div class="tablist" role="tablist" aria-label="Code integration examples">
          <button type="button" role="tab" id="tab-curl" aria-selected="true">cURL</button>
          <button type="button" role="tab" id="tab-ts" aria-selected="false">TypeScript / Node</button>
          <button type="button" role="tab" id="tab-py" aria-selected="false">Python</button>
          <button type="button" role="tab" id="tab-clay" aria-selected="false">Clay / n8n</button>
        </div>

        <div role="tabpanel" id="panel-curl" aria-labelledby="tab-curl" tabindex="0">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="cURL snippet" tabindex="0"><code>curl -X POST "${escapeHtml(origin)}/v1/validate/email" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "alex@stripe.com"}'</code></pre>
          </div>
        </div>

        <div role="tabpanel" id="panel-ts" aria-labelledby="tab-ts" hidden="until-found">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="TypeScript snippet" tabindex="0"><code>const res = await fetch("${escapeHtml(origin)}/v1/validate/email", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.SIGNAL_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ email: "alex@stripe.com" }),
});
const validation = await res.json();
console.log(validation.deliverability, validation.qualityScore);</code></pre>
          </div>
        </div>

        <div role="tabpanel" id="panel-py" aria-labelledby="tab-py" hidden="until-found">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="Python snippet" tabindex="0"><code>import requests

res = requests.post(
    "${escapeHtml(origin)}/v1/validate/email",
    headers={"Authorization": "Bearer YOUR_API_KEY"},
    json={"email": "alex@stripe.com"}
)
data = res.json()
print(f"Status: {data['deliverability']} | Score: {data['qualityScore']}")</code></pre>
          </div>
        </div>

        <div role="tabpanel" id="panel-clay" aria-labelledby="tab-clay" hidden="until-found">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="Clay HTTP column setup" tabindex="0"><code>Method: POST
URL: ${escapeHtml(origin)}/v1/validate/email
Headers:
  Authorization: Bearer YOUR_API_KEY
  Content-Type: application/json
Body:
  { "email": "{{Email_Column}}" }</code></pre>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing Tiers -->
    <section id="pricing" aria-labelledby="pricing-heading">
      <h2 id="pricing-heading">Simple, Transparent Pricing</h2>
      <p class="section-sub">Start with a free 25-call API key, upgrade to Pro Direct API for production volume, or pay per event on Apify &amp; RapidAPI.</p>
      <div class="card-grid">
        <article class="card">
          <div>
            <span class="badge" style="margin-bottom: 0.65rem; color: var(--success); border-color: rgba(52, 211, 153, 0.3); background: rgba(52, 211, 153, 0.1);">Free Trial</span>
            <h3>Developer Sandbox Key</h3>
            <p class="price-tag">$0 <span>/ 30 days</span></p>
            <p class="price-unit">25 live API calls · Instant 1-click key</p>
            <ul>
              <li>Works across all 6 production endpoints immediately</li>
              <li>Drop-in ready for Clay HTTP columns, n8n, Make &amp; MCP</li>
              <li>No credit card required to generate your key</li>
              <li>Upgrade anytime to 25,000 monthly calls</li>
            </ul>
          </div>
          <footer><button type="button" class="btn btn-secondary" style="width: 100%;" onclick="issueFreeTrialKey(); document.getElementById('free-trial').scrollIntoView({ behavior: 'smooth' });">Generate Free 25-Call Key</button></footer>
        </article>

        <article class="card" style="border-color: var(--accent);">
          <div>
            <span class="badge" style="margin-bottom: 0.65rem;">Recommended · Card Pro</span>
            <h3>Pro Direct API</h3>
            <p class="price-tag">$${price} <span>/ month</span></p>
            <p class="price-unit">$1.16 / 1,000 calls · 25,000 calls/mo</p>
            <ul>
              <li>Unlocks all 6 endpoints (Email MX, SMB Pixels, ATS Hiring, Pricing, GEO, Compliance)</li>
              <li>Concurrent batch processing up to 20 items/request</li>
              <li>Secure Card Billing (Polar.sh / Stripe) + global VAT/tax invoices</li>
              <li>7-Day Refund Guarantee · Cancel anytime in 1 click</li>
            </ul>
          </div>
          <footer><a class="btn btn-primary" style="width: 100%;" href="${cardUrl}" target="_blank" rel="noopener">Start Pro — $${price}/mo (25k calls)</a></footer>
        </article>

        <article class="card">
          <div>
            <span class="badge" style="margin-bottom: 0.65rem;">Pay-Per-Event &amp; Enterprise</span>
            <h3>Apify Store &amp; RapidAPI</h3>
            <p class="price-tag">$0.004 <span>/ event</span></p>
            <p class="price-unit">Or $79–$199/mo RapidAPI SLA tiers</p>
            <ul>
              <li>5 Live Actors on Apify Store with zero monthly commitment</li>
              <li>Native Apify MCP Server &amp; Actor integrations</li>
              <li>Ultra ($79/mo) &amp; Mega ($199/mo) overage tiers on RapidAPI</li>
            </ul>
          </div>
          <footer style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
            <a class="btn btn-secondary" style="flex: 1;" href="${apifyUrl}" target="_blank" rel="noopener">Apify Store</a>
            <a class="btn btn-secondary" style="flex: 1;" href="https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence" target="_blank" rel="noopener">RapidAPI &rarr;</a>
          </footer>
        </article>
      </div>
      <p style="margin-block: 1rem 0; font-size: 0.85rem; color: var(--muted);">Programmatic on-chain billing for AI agents: <a class="trust-link" href="/crypto-checkout">Autonomous Agent / Crypto Billing ($1 USDC) &rarr;</a></p>
    </section>

    <!-- Production Operational Specification -->
    <section id="specs" aria-labelledby="specs-heading">
      <h2 id="specs-heading">📐 Production Specifications &amp; Operational Contracts</h2>
      <div class="card-grid">
        <article class="card">
          <h3>Authentication &amp; Key Lifecycle</h3>
          <div>
            <p>Every subscribed customer receives a high-entropy API key immediately upon checkout.</p>
            <ul>
              <li><strong>Headers:</strong> Pass in <code>Authorization: Bearer &lt;KEY&gt;</code> or <code>X-API-Key: &lt;KEY&gt;</code>.</li>
              <li><strong>Quota Telemetry:</strong> Responses return <code>X-RateLimit-Remaining</code> detailing remaining monthly credits.</li>
              <li><strong>Usage Endpoint:</strong> Query <code>GET /v1/account/usage</code> at any time to verify key active status, plan tier, and renewal date.</li>
            </ul>
          </div>
        </article>

        <article class="card">
          <h3>Error Codes &amp; Retry Semantics</h3>
          <div>
            <p>Predictable HTTP status codes designed for automated resilient retry loops in Clay, n8n, and backend microservices.</p>
            <ul>
              <li><code>400 Bad Request</code> — Malformed email or domain syntax; do not retry without correcting input.</li>
              <li><code>401 Unauthorized</code> — Missing, invalid, or expired subscription license key.</li>
              <li><code>429 Rate Limited</code> — Demo sandbox daily cap reached (3/day) or monthly credits exhausted.</li>
              <li><code>504 Gateway Timeout</code> — Target domain DNS or web server unresponsive within 8s; returns safe unverified status.</li>
            </ul>
          </div>
        </article>

        <article class="card">
          <h3>Classification &amp; Scoring Logic</h3>
          <div>
            <p>Multi-factor confidence scoring (0.00 – 1.00) providing clear decision boundaries for automated pipeline routing.</p>
            <ul>
              <li><code>DELIVERABLE (0.85–0.98)</code> — Valid RFC syntax, active DoH MX exchange hosts, verified domain structure.</li>
              <li><code>RISKY (0.15–0.65)</code> — Typo detected (autocorrect provided), role accounts (info@, sales@), or bot entropy.</li>
              <li><code>UNDELIVERABLE (0.00–0.10)</code> — No MX records found, null MX (0 .), or malformed syntax.</li>
            </ul>
          </div>
        </article>
      </div>
    </section>

    <!-- FAQ -->
    <section aria-labelledby="faq-heading">
      <h2 id="faq-heading">Frequently Asked Questions</h2>
      <details name="faq">
        <summary>How fast do I get my API key after subscribing?</summary>
        <p>Instantly. Card checkout issues your license key immediately upon payment confirmation—pass that exact key in <code>X-API-Key</code> or <code>Authorization: Bearer</code>.</p>
      </details>
      <details name="faq">
        <summary>How does the email validation engine work?</summary>
        <p>It executes Cloudflare DNS-over-HTTPS live MX record resolution, screens against 5,000+ disposable domains, detects typo patterns (e.g. gmai.com -&gt; gmail.com), and calculates a multi-factor deliverability confidence score in &lt;150ms.</p>
      </details>
      <details name="faq">
        <summary>Can AI agents (Claude, Cursor, Custom GPTs) call this directly?</summary>
        <p>Yes—import <code>/openapi.json</code> into Custom GPT Actions or Dify, connect via our open-source Model Context Protocol (MCP) Server, or use HTTP 402 (<code>/.well-known/x402.json</code>) micropayments.</p>
      </details>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>${brand} — Edge-deployed B2B signal infrastructure. <a href="https://github.com/datdamdavid/b2b-signal-suite" target="_blank" rel="noopener" style="color: var(--accent);">Open-Source MIT (GitHub)</a> · <a href="${apifyUrl}" target="_blank" rel="noopener" style="color: var(--accent);">5 Live Actors on Apify Store</a> · <a href="/health" style="color: var(--accent);">Live Edge Health (/health)</a> · <a href="mailto:support@signalfoundry.dev" style="color: var(--accent);">support@signalfoundry.dev</a> · <a href="/openapi.json" style="color: var(--accent);">OpenAPI Spec</a> · <a href="/llms.txt" style="color: var(--accent);">llms.txt</a> · <a href="/crypto-checkout" style="color: var(--accent);">Autonomous Agent / Crypto Billing ($1 USDC)</a> · <a href="/sitemap.xml" style="color: var(--accent);">Sitemap</a></p>
    </div>
  </footer>

  <script>
    const SAMPLE_RESPONSES = {
      inspect: ${JSON.stringify(SAMPLE_INSPECT_JSON)},
      email: ${JSON.stringify(SAMPLE_EMAIL_JSON)},
      domain: ${JSON.stringify(SAMPLE_DOMAIN_JSON)},
    };

    // Tab switching for code snippets
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

    function selectTab(selected) {
      tabs.forEach((tab, idx) => {
        const isCurrent = tab === selected;
        tab.setAttribute('aria-selected', String(isCurrent));
        const panel = panels[idx];
        if (isCurrent) {
          panel.removeAttribute('hidden');
          panel.setAttribute('tabindex', '0');
        } else {
          panel.setAttribute('hidden', 'until-found');
          panel.removeAttribute('tabindex');
        }
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => selectTab(tab));
    });

    // Sandbox Mode Switcher
    let currentMode = 'inspect';
    function setSandboxMode(mode) {
      currentMode = mode;
      const inspectBtn = document.getElementById('mode-inspect');
      const emailBtn = document.getElementById('mode-email');
      const domainBtn = document.getElementById('mode-domain');
      const inspectPresets = document.getElementById('inspect-presets');
      const emailPresets = document.getElementById('email-presets');
      const domainPresets = document.getElementById('domain-presets');
      const input = document.getElementById('demo-input');
      const output = document.getElementById('demo-output');

      inspectBtn.classList.toggle('active', mode === 'inspect');
      emailBtn.classList.toggle('active', mode === 'email');
      domainBtn.classList.toggle('active', mode === 'domain');
      inspectPresets.style.display = mode === 'inspect' ? 'flex' : 'none';
      emailPresets.style.display = mode === 'email' ? 'flex' : 'none';
      domainPresets.style.display = mode === 'domain' ? 'flex' : 'none';

      if (mode === 'inspect') {
        input.value = 'stripe.com';
        input.placeholder = 'Enter any domain (e.g. stripe.com, linear.app)';
        output.textContent = SAMPLE_RESPONSES.inspect;
      } else if (mode === 'email') {
        input.value = 'alex@stripe.com';
        input.placeholder = 'Enter email address (e.g. name@company.com)';
        output.textContent = SAMPLE_RESPONSES.email;
      } else {
        input.value = 'calendly.com';
        input.placeholder = 'e.g. getjobber.com or localroofer.com';
        output.textContent = SAMPLE_RESPONSES.domain;
      }
    }

    function testInspect(dom) {
      setSandboxMode('inspect');
      document.getElementById('demo-input').value = dom;
      document.getElementById('demo-form').dispatchEvent(new Event('submit'));
    }

    function testEmail(addr) {
      setSandboxMode('email');
      document.getElementById('demo-input').value = addr;
      document.getElementById('demo-form').dispatchEvent(new Event('submit'));
    }

    function testDomain(dom) {
      setSandboxMode('domain');
      document.getElementById('demo-input').value = dom;
      document.getElementById('demo-form').dispatchEvent(new Event('submit'));
    }

    // Sandbox Form Submission
    const form = document.getElementById('demo-form');
    const input = document.getElementById('demo-input');
    const output = document.getElementById('demo-output');
    const btn = document.getElementById('demo-btn');
    const statusPill = document.getElementById('demo-status-pill');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      btn.disabled = true;
      btn.textContent = 'Running...';

      try {
        let res;
        if (currentMode === 'inspect') {
          output.textContent = '// Running live Enrichment + Cloudflare DoH MX + AI-Search (GEO) check...';
          res = await fetch('/v1/demo/inspect?domain=' + encodeURIComponent(val));
        } else if (currentMode === 'email') {
          output.textContent = '// Querying Cloudflare DoH MX records & calculating deliverability score...';
          res = await fetch('/v1/demo/validate-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: val }),
          });
        } else {
          output.textContent = '// Fetching live HTML, pixels, booking stack & contacts...';
          res = await fetch('/v1/demo/enrich', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ domain: val }),
          });
        }
        const data = await res.json();
        output.textContent = JSON.stringify(data, null, 2);
        if (statusPill && data && data.demo && typeof data.demo.remainingToday === 'number') {
          const latency = typeof data.latencyMs === 'number' ? data.latencyMs + 'ms · ' : '';
          statusPill.textContent = latency + data.demo.remainingToday + ' of ' + data.demo.dailyLimit + ' free checks left today';
        }
      } catch (err) {
        output.textContent = JSON.stringify({ error: String(err) }, null, 2);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Run Live Check';
      }
    });

    // 1-Click Free Trial API Key Generator (25 live calls)
    let issuedTrialData = null;

    function renderTrialData(data) {
      issuedTrialData = data;
      const card = document.getElementById('trial-key-card');
      const title = document.getElementById('trial-status-title');
      const sub = document.getElementById('trial-status-sub');
      const controls = document.getElementById('trial-key-controls');
      const keyVal = document.getElementById('trial-key-value');
      const curlPre = document.getElementById('trial-curl-pre');
      const curlCode = document.getElementById('trial-curl-code');

      card.classList.add('visible');
      title.style.color = 'var(--success)';
      title.textContent = '✓ Free Trial API Key Active (' + (data.credits || 25) + ' Live Calls)';
      sub.textContent = 'Valid ' + (data.expiresInDays || 30) + ' days · Works in Clay, n8n, Make & MCP';
      keyVal.textContent = data.apiKey;
      controls.style.display = 'flex';
      curlCode.textContent = data.curlExample;
      curlPre.style.display = 'block';
    }

    async function issueFreeTrialKey() {
      const card = document.getElementById('trial-key-card');
      const title = document.getElementById('trial-status-title');
      const sub = document.getElementById('trial-status-sub');
      const controls = document.getElementById('trial-key-controls');
      const curlPre = document.getElementById('trial-curl-pre');
      const heroBtn = document.getElementById('hero-trial-btn');

      if (issuedTrialData) {
        renderTrialData(issuedTrialData);
        return;
      }

      try {
        const cached = localStorage.getItem('sf_trial_key_v1');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.apiKey) {
            renderTrialData(parsed);
            return;
          }
        }
      } catch (_) {}

      card.classList.add('visible');
      title.style.color = 'var(--accent)';
      title.textContent = 'Minting your 25-call Free Trial API Key...';
      sub.textContent = 'No credit card required';
      controls.style.display = 'none';
      curlPre.style.display = 'none';
      if (heroBtn) heroBtn.disabled = true;

      try {
        const res = await fetch('/v1/trial/issue', { method: 'POST' });
        const data = await res.json();
        if (res.ok && data.apiKey) {
          try { localStorage.setItem('sf_trial_key_v1', JSON.stringify(data)); } catch (_) {}
          renderTrialData(data);
        } else {
          title.style.color = 'var(--warning)';
          title.textContent = data.error || 'Trial key already issued for this IP.';
          sub.textContent = 'Upgrade to Pro ($29/mo, 25k calls) via Polar.sh / Stripe';
        }
      } catch (err) {
        title.style.color = 'var(--danger)';
        title.textContent = 'Unable to issue trial key: ' + String(err);
      } finally {
        if (heroBtn) heroBtn.disabled = false;
      }
    }

    function copyTrialText(kind) {
      if (!issuedTrialData) return;
      const text =
        kind === 'key'
          ? issuedTrialData.apiKey
          : kind === 'header'
            ? issuedTrialData.headerUsage
            : issuedTrialData.curlExample;
      const btnId =
        kind === 'key'
          ? 'copy-trial-key'
          : kind === 'header'
            ? 'copy-trial-header'
            : 'copy-trial-curl';
      const el = document.getElementById(btnId);
      const prev = el ? el.textContent : '';
      navigator.clipboard.writeText(text).then(() => {
        if (el) {
          el.textContent = 'Copied ✓';
          setTimeout(() => { el.textContent = prev; }, 1800);
        }
      });
    }

    if (new URLSearchParams(window.location.search).get('trial') === '1') {
      issueFreeTrialKey();
    }
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
