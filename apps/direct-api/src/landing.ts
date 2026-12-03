import { resolveCardCheckout, type Env } from './auth-billing.js';

export function renderLandingHtml(env: Env, origin: string): string {
  const brand = escapeHtml(env.PUBLIC_BRAND_NAME || 'SignalFoundry API');
  const price = escapeHtml(env.MONTHLY_PRICE_USD || '29');
  const cardCheckout = resolveCardCheckout(env);
  const checkoutUrl = escapeHtml(
    env.POLAR_CHECKOUT_URL || env.STRIPE_CHECKOUT_URL || '#pricing'
  );
  const cardUrl = escapeHtml(cardCheckout.url);
  const cardLabel = escapeHtml(cardCheckout.label);
  const cardShortLabel = escapeHtml(cardCheckout.shortLabel);
  const apifyUrl = escapeHtml(env.APIFY_STORE_PROFILE_URL || 'https://apify.com/store');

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
      --surface-elevated: #1a2234;
      --border: #28344e;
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

    body {
      margin: 0;
      font-family: var(--font-sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
    }

    .container {
      inline-size: min(1120px, 100% - 2.5rem);
      margin-inline: auto;
    }

    header.site-header {
      border-block-end: 1px solid var(--border);
      padding-block: 1rem;
    }

    .nav-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .brand {
      font-weight: 700;
      font-size: 1.125rem;
      color: var(--text);
      text-decoration: none;
      letter-spacing: -0.02em;
    }

    nav ul {
      display: flex;
      flex-wrap: wrap;
      list-style: none;
      margin: 0;
      padding: 0;
      gap: 1.25rem;
    }

    nav a {
      color: var(--muted);
      text-decoration: none;
      font-size: 0.95rem;
    }

    nav a:hover, nav a:focus-visible {
      color: var(--accent);
    }

    .hero {
      padding-block: 2.5rem 1.75rem;
      display: grid;
      gap: 1.15rem;
      max-inline-size: 860px;
    }

    .badge {
      display: inline-block;
      inline-size: fit-content;
      padding-block: 0.25rem;
      padding-inline: 0.75rem;
      background: rgba(56, 189, 248, 0.12);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    h1 {
      font-size: clamp(2rem, 5vw, 3.25rem);
      line-height: 1.15;
      letter-spacing: -0.03em;
      margin: 0;
    }

    p.lead {
      font-size: 1.125rem;
      color: var(--muted);
      margin: 0;
      max-inline-size: 65ch;
    }

    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: center;
      margin-block-start: 0.5rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding-block: 0.75rem;
      padding-inline: 1.5rem;
      border-radius: var(--radius);
      font-weight: 600;
      font-size: 0.95rem;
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

    .btn-solana {
      background: linear-gradient(135deg, #14f195, #9945ff);
      color: #050810;
      font-weight: 700;
    }

    .btn-solana:hover, .btn-solana:focus-visible {
      opacity: 0.92;
    }

    .demo-header-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .demo-meta {
      font-size: 0.82rem;
      color: var(--muted);
      font-family: var(--font-mono);
    }

    .upgrade-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1rem 1.25rem;
      border-radius: var(--radius);
      background: linear-gradient(135deg, rgba(20, 241, 149, 0.08), rgba(56, 189, 248, 0.1));
      border: 1px solid rgba(56, 189, 248, 0.35);
    }

    .upgrade-banner-copy strong {
      display: block;
      font-size: 0.98rem;
      color: var(--text);
    }

    .upgrade-banner-copy span {
      font-size: 0.85rem;
      color: var(--muted);
    }

    .upgrade-banner-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: center;
    }

    section {
      padding-block: 3rem;
      border-block-start: 1px solid var(--border);
    }

    h2 {
      font-size: 1.75rem;
      letter-spacing: -0.02em;
      margin-block-start: 0;
      margin-block-end: 1.5rem;
    }

    .sandbox-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      display: grid;
      gap: 1.25rem;
    }

    .sandbox-tabs {
      display: flex;
      gap: 0.5rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.75rem;
    }

    .sandbox-tab-btn {
      background: transparent;
      border: none;
      color: var(--muted);
      font-weight: 600;
      font-size: 0.9rem;
      padding: 0.5rem 1rem;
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
      gap: 0.75rem;
    }

    .sandbox-form input[type="text"] {
      flex: 1 1 280px;
      padding-block: 0.75rem;
      padding-inline: 1rem;
      border-radius: var(--radius);
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 0.95rem;
      font-family: var(--font-sans);
    }

    .sandbox-form input[type="text"]:focus {
      outline: 2px solid var(--accent);
      outline-offset: -1px;
    }

    .preset-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
      font-size: 0.85rem;
      color: var(--muted);
    }

    .chip-btn {
      background: var(--surface-elevated);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 0.25rem 0.65rem;
      border-radius: 4px;
      font-size: 0.8rem;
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
      border-radius: var(--radius);
      padding: 1.25rem;
      overflow-x: auto;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      line-height: 1.5;
      color: #cbd5e1;
      margin: 0;
      max-height: 380px;
    }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 1.5rem;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1rem;
    }

    .card h3 {
      margin: 0;
      font-size: 1.2rem;
      color: var(--text);
    }

    .card ul {
      margin: 0;
      padding-inline-start: 1.25rem;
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
      font-size: 2.25rem;
      font-weight: 800;
      color: var(--text);
      margin: 0;
      line-height: 1;
    }

    .price-tag span {
      font-size: 0.9rem;
      font-weight: 400;
      color: var(--muted);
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
      padding-block: 2.5rem;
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
      <a class="brand" href="/">${brand}</a>
      <nav aria-label="Main Navigation">
        <ul>
          <li><a href="#sandbox">Live Playground</a></li>
          <li><a href="#endpoints">Endpoints</a></li>
          <li><a href="#quickstart">Quickstart</a></li>
          <li><a href="#pricing">Pricing</a></li>
          <li><a href="/openapi.json">OpenAPI 3.1</a></li>
          <li><a href="/llms.txt">llms.txt</a></li>
        </ul>
      </nav>
    </div>
  </header>

  <main class="container">
    <div class="hero">
      <span class="badge">Zero-Signup Live Demo · Built for Clay, n8n, Make &amp; AI Agents</span>
      <h1>Replace $500/mo Data Subscriptions With One Fast Edge API.</h1>
      <p class="lead">
        Run a free live domain check below—get real-time SMB ad-pixel &amp; tech enrichment, Cloudflare DoH MX deliverability, and AI-Search (GEO) readiness in &lt;2 seconds.
      </p>
      <div class="cta-row">
        <a class="btn btn-solana" href="/crypto-checkout">Unlock 1,000 Calls — $1 USDC</a>
        <a class="btn btn-primary" href="${cardUrl}">${cardLabel}</a>
        <a class="btn btn-secondary" href="${apifyUrl}">Pay-Per-Event on Apify</a>
      </div>
    </div>

    <!-- Live Interactive Playground (Above the Fold) -->
    <section id="sandbox" aria-labelledby="sandbox-heading" style="padding-block-start: 1.5rem; border-block-start: none;">
      <div class="demo-header-row" style="margin-block-end: 1rem;">
        <h2 id="sandbox-heading" style="margin: 0;">⚡ Try It Live — Free (No Signup)</h2>
        <span class="demo-meta" id="demo-status-pill">3 free live checks / day · No API key required</span>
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

        <pre role="region" aria-label="Live JSON API output" tabindex="0"><code id="demo-output">// Click "Run Live Check" to inspect any domain with real-time Enrichment + Cloudflare DoH MX + AI-Search (GEO) signals.</code></pre>

        <div class="upgrade-banner" id="demo-upgrade-cta">
          <div class="upgrade-banner-copy">
            <strong>Unlock 1,000 live API calls for $1 USDC or Card</strong>
            <span>Instant API key provisioning · Zero KYC with Solana Pay · Or instant Card checkout via Polar.sh</span>
          </div>
          <div class="upgrade-banner-actions">
            <a class="btn btn-solana" href="/crypto-checkout">Pay $1 USDC (Solana Pay)</a>
            <a class="btn btn-primary" href="${cardUrl}">${cardShortLabel}</a>
          </div>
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
              <li>Domain typo auto-correction (e.g. <code>gmai.com -> gmail.com</code>)</li>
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
  -H "Authorization: Bearer YOUR_POLAR_LICENSE_KEY" \\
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
    headers={"Authorization": "Bearer YOUR_POLAR_LICENSE_KEY"},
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
  Authorization: Bearer YOUR_POLAR_LICENSE_KEY
  Content-Type: application/json
Body:
  { "email": "{{Email_Column}}" }</code></pre>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing Tiers -->
    <section id="pricing" aria-labelledby="pricing-heading">
      <h2 id="pricing-heading">Simple, Predictable Pricing</h2>
      <div class="card-grid">
        <article class="card">
          <h3>Pay-Per-Event (Apify Store)</h3>
          <div>
            <p class="price-tag">$0.004 <span>/ enriched item</span></p>
            <ul>
              <li>Zero monthly commitment</li>
              <li>Native Apify Store &amp; MCP Server integration</li>
              <li>Only pay for reachable, successful results</li>
            </ul>
          </div>
          <footer><a class="btn btn-secondary" href="${apifyUrl}">Run on Apify Store</a></footer>
        </article>

        <article class="card" style="border-color: var(--accent);">
          <span class="badge" style="margin-bottom: 0.5rem;">Recommended</span>
          <h3>Pro Direct API</h3>
          <div>
            <p class="price-tag">$${price} <span>/ month</span></p>
            <ul>
              <li><strong>25,000 credits/month</strong> (~$0.0011/call — save 75%)</li>
              <li>Unlocks all 6 endpoints (Email, SMB, ATS Hiring, Pricing, AI-SEO, Security)</li>
              <li>Concurrent batch processing up to 20 items/request</li>
              <li>Instant Polar.sh license key + global VAT/tax receipts</li>
            </ul>
          </div>
          <footer><a class="btn btn-primary" href="${checkoutUrl}">Subscribe &amp; Get Instant Key</a></footer>
        </article>

        <article class="card">
          <h3>Scale &amp; Overage Metering</h3>
          <div>
            <p class="price-tag">$79 - $199 <span>/ month</span></p>
            <ul>
              <li><strong>Ultra ($79/mo):</strong> 20,000 calls + $0.008 overage</li>
              <li><strong>Mega ($199/mo):</strong> 75,000 calls + $0.005 overage</li>
              <li>Pay-as-you-go soft caps with automated overage metering</li>
              <li>RapidAPI Enterprise SLA &amp; global billing</li>
            </ul>
          </div>
          <footer><a class="btn btn-secondary" href="https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence" target="_blank">View RapidAPI Hub Tiers &rarr;</a></footer>
        </article>
      </div>
    </section>

    <!-- Production Operational Specification -->
    <section id="specs" aria-labelledby="specs-heading">
      <h2 id="specs-heading">📐 Production Specifications &amp; Operational Contracts</h2>
      <div class="card-grid">
        <article class="card">
          <h3>Authentication &amp; Key Lifecycle</h3>
          <div>
            <p>Every subscribed customer receives a high-entropy license key via Polar.sh immediately upon checkout.</p>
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
              <li><code>429 Rate Limited</code> — Demo sandbox hourly cap reached (5/hr) or monthly credits exhausted.</li>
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
        <p>Instantly. Polar.sh issues your license key immediately on checkout—pass that exact key in <code>X-API-Key</code> or <code>Authorization: Bearer</code>.</p>
      </details>
      <details name="faq">
        <summary>How does the email validation engine work?</summary>
        <p>It executes Cloudflare DNS-over-HTTPS live MX record resolution, screens against 5,000+ disposable domains, detects typo patterns (e.g. gmai.com -> gmail.com), and calculates a multi-factor deliverability confidence score in &lt;150ms.</p>
      </details>
      <details name="faq">
        <summary>Can AI agents (Claude, Cursor, Custom GPTs) call this directly?</summary>
        <p>Yes—import <code>/openapi.json</code> into Custom GPT Actions or Dify, or connect via our native MCP Server.</p>
      </details>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>${brand} — Edge-deployed B2B signal infrastructure. <a href="/openapi.json" style="color: var(--accent);">OpenAPI Spec</a> · <a href="/llms.txt" style="color: var(--accent);">llms.txt</a> · <a href="/sitemap.xml" style="color: var(--accent);">Sitemap</a></p>
    </div>
  </footer>

  <script>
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
        output.textContent = '// Click "Run Live Check" to inspect any domain with real-time Enrichment + Cloudflare DoH MX + AI-Search (GEO) signals.';
      } else if (mode === 'email') {
        input.value = 'alex@stripe.com';
        input.placeholder = 'Enter email address (e.g. name@company.com)';
        output.textContent = '// Click "Run Live Check" to execute real-time DoH MX lookup & deliverability scoring.';
      } else {
        input.value = 'calendly.com';
        input.placeholder = 'e.g. getjobber.com or localroofer.com';
        output.textContent = '// Click "Run Live Check" to inspect ad pixels, booking stack & contacts.';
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
