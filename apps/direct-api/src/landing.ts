import type { Env } from './auth-billing.js';

export function renderLandingHtml(env: Env, origin: string): string {
  const brand = escapeHtml(env.PUBLIC_BRAND_NAME || 'SignalFoundry API');
  const price = escapeHtml(env.MONTHLY_PRICE_USD || '29');
  const checkoutUrl = escapeHtml(
    env.POLAR_CHECKOUT_URL || env.STRIPE_CHECKOUT_URL || '#pricing'
  );
  const apifyUrl = escapeHtml(env.APIFY_STORE_PROFILE_URL || 'https://apify.com/store');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${brand} — B2B Ad-Pixel, Hiring & Pricing Intelligence API</title>
  <meta name="description" content="Enrich SMB leads with Meta/Google ad pixels & booking tech stacks, track ATS hiring intent, and monitor SaaS pricing changes via REST API or MCP.">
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
      padding-block: 4rem 3rem;
      display: grid;
      gap: 1.5rem;
      max-inline-size: 780px;
    }

    .badge {
      display: inline-block;
      inline-size: fit-content;
      padding-block: 0.25rem;
      padding-inline: 0.75rem;
      border-radius: 999px;
      background: var(--surface-elevated);
      border: 1px solid var(--border);
      color: var(--accent);
      font-size: 0.825rem;
      font-weight: 600;
    }

    h1 {
      margin: 0;
      font-size: clamp(2rem, 4.5vw, 3.1rem);
      line-height: 1.15;
      letter-spacing: -0.03em;
    }

    .lead {
      margin: 0;
      color: var(--muted);
      font-size: 1.125rem;
    }

    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.875rem;
      padding-block-start: 0.5rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding-block: 0.7rem;
      padding-inline: 1.25rem;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.95rem;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
    }

    .btn-primary {
      background: var(--accent);
      color: #06121d;
    }

    .btn-primary:hover, .btn-primary:focus-visible {
      background: var(--accent-strong);
    }

    .btn-secondary {
      background: var(--surface);
      color: var(--text);
      border-color: var(--border);
    }

    section {
      padding-block: 2.75rem;
      border-block-start: 1px solid var(--border);
    }

    h2 {
      margin-block: 0 1.25rem;
      font-size: 1.65rem;
      letter-spacing: -0.02em;
    }

    .sandbox-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      display: grid;
      gap: 1rem;
    }

    .sandbox-form {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .sandbox-form input {
      flex: 1 1 260px;
      padding-block: 0.65rem;
      padding-inline: 0.9rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 0.95rem;
    }

    pre {
      margin: 0;
      padding: 1rem;
      border-radius: 8px;
      background: #070a10;
      border: 1px solid var(--border);
      overflow-x: auto;
      scrollbar-gutter: stable;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      max-block-size: 380px;
      overflow-y: auto;
    }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
    }

    article.card {
      container-type: inline-size;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      display: grid;
      grid-row: span 3;
      grid-template-rows: auto 1fr auto;
      grid-template-rows: subgrid;
      gap: 0.85rem;
    }

    article.card h3 {
      margin: 0;
      font-size: 1.2rem;
    }

    article.card p, article.card ul {
      margin: 0;
      color: var(--muted);
      font-size: 0.95rem;
    }

    article.card ul {
      padding-inline-start: 1.2rem;
      display: grid;
      gap: 0.35rem;
    }

    .price-tag {
      font-size: 2rem;
      font-weight: 700;
      color: var(--text);
    }

    .price-tag span {
      font-size: 0.95rem;
      font-weight: 400;
      color: var(--muted);
    }

    .tablist {
      display: flex;
      overflow-x: auto;
      border-block-end: 1px solid var(--border);
      gap: 0.5rem;
    }

    .tablist button {
      flex: none;
      position: relative;
      background: transparent;
      border: none;
      color: var(--muted);
      padding-block: 0.65rem;
      padding-inline: 1rem;
      font-size: 0.925rem;
      cursor: pointer;
    }

    .tablist button[aria-selected="true"] {
      color: var(--accent);
    }

    .tablist button[aria-selected="true"]::after {
      content: "";
      position: absolute;
      inset: auto 0 0;
      border-block-end: 3px solid var(--accent);
    }

    .tabpanel-inner {
      padding-block-start: 1rem;
    }

    details {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding-block: 0.85rem;
      padding-inline: 1.1rem;
    }

    details + details {
      margin-block-start: 0.75rem;
    }

    summary {
      font-weight: 600;
      cursor: pointer;
    }

    details p {
      margin-block: 0.65rem 0;
      color: var(--muted);
    }

    footer.site-footer {
      border-block-start: 1px solid var(--border);
      padding-block: 2rem;
      color: var(--muted);
      font-size: 0.875rem;
    }

    .visually-hidden {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: clip;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="container nav-bar">
      <a href="/" class="brand">${brand}</a>
      <nav aria-label="Primary">
        <ul>
          <li><a href="#sandbox">Live Sandbox</a></li>
          <li><a href="#endpoints">4 APIs Included</a></li>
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
      <span class="badge">Built for Clay, n8n, Make &amp; MCP Agents</span>
      <h1>Replace $500/mo Enrichment Subscriptions With One Fast B2B Signal API.</h1>
      <p class="lead">
        Detect SMB paid-ad pixels &amp; vertical booking stacks (ServiceTitan, Jobber, Mindbody, GoHighLevel), extract ATS tech-hiring signals, and monitor SaaS competitor pricing—with one API key.
      </p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${checkoutUrl}">Get Pro API Key — $${price}/mo</a>
        <a class="btn btn-secondary" href="${apifyUrl}">Pay-Per-Event on Apify Store</a>
      </div>
    </div>

    <section id="sandbox" aria-labelledby="sandbox-heading">
      <h2 id="sandbox-heading">Try Live SMB Domain Enrichment</h2>
      <div class="sandbox-box">
        <form id="demo-form" class="sandbox-form">
          <label for="domain-input" class="visually-hidden">Business domain to enrich</label>
          <input id="domain-input" name="domain" type="text" value="calendly.com" placeholder="e.g. getjobber.com or localroofer.com" required>
          <button type="submit" class="btn btn-primary" id="demo-btn">Enrich Live Domain</button>
        </form>
        <pre role="region" aria-label="Live JSON API output" tabindex="0"><code id="demo-output">// Click "Enrich Live Domain" to inspect ad pixels, booking stack, emails &amp; sales pitch angles.</code></pre>
      </div>
    </section>

    <section id="endpoints" aria-labelledby="endpoints-heading">
      <h2 id="endpoints-heading">Four High-Intent B2B Endpoints Under One Key</h2>
      <div class="card-grid">
        <article class="card">
          <h3>1. SMB Ad-Pixel &amp; Tech Enricher</h3>
          <div>
            <p>Turn Google Maps URLs into qualified agency leads in ~800ms.</p>
            <ul>
              <li>Meta Pixel, Google Ads (AW-), GTM, TikTok &amp; LinkedIn tags</li>
              <li>ServiceTitan, Jobber, Mindbody, Toast, Calendly, Podium, GoHighLevel</li>
              <li>De-obfuscated emails, phones &amp; auto-generated cold-email pitch angles</li>
            </ul>
          </div>
          <footer><code>POST /v1/enrich/domain</code></footer>
        </article>

        <article class="card">
          <h3>2. ATS Tech &amp; Hiring Intent Feed</h3>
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
          <h3>3. SaaS Pricing &amp; Diff Monitor</h3>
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
          <h3>4. AI-Search (GEO) &amp; llms.txt Auditor</h3>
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
      </div>
    </section>

    <section id="quickstart" aria-labelledby="quickstart-heading">
      <h2 id="quickstart-heading">Quickstart Integration</h2>
      <div class="tabs">
        <div class="tablist" role="tablist" aria-label="Code integration examples">
          <button type="button" role="tab" id="tab-curl" aria-selected="true">cURL</button>
          <button type="button" role="tab" id="tab-ts" aria-selected="false">TypeScript / Node</button>
          <button type="button" role="tab" id="tab-clay" aria-selected="false">Clay / n8n HTTP</button>
        </div>

        <div role="tabpanel" id="panel-curl" aria-labelledby="tab-curl" tabindex="0">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="cURL snippet" tabindex="0"><code>curl -X POST "${escapeHtml(origin)}/v1/enrich/domain" \\
  -H "Authorization: Bearer YOUR_POLAR_LICENSE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"domain": "getjobber.com", "maxInternalPages": 2}'</code></pre>
          </div>
        </div>

        <div role="tabpanel" id="panel-ts" aria-labelledby="tab-ts" hidden="until-found">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="TypeScript snippet" tabindex="0"><code>const res = await fetch("${escapeHtml(origin)}/v1/signals/hiring", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SIGNAL_API_KEY!,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ target: "ashby:linear", remoteOnly: true }),
});
const signals = await res.json();</code></pre>
          </div>
        </div>

        <div role="tabpanel" id="panel-clay" aria-labelledby="tab-clay" hidden="until-found">
          <div class="tabpanel-inner">
            <pre role="region" aria-label="Clay HTTP column setup" tabindex="0"><code>Method: POST
URL: ${escapeHtml(origin)}/v1/enrich/domain
Headers:
  X-API-Key: YOUR_POLAR_LICENSE_KEY
  Content-Type: application/json
Body:
  { "domain": "{{Website}}" }</code></pre>
          </div>
        </div>
      </div>
    </section>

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

        <article class="card">
          <h3>Pro Direct API</h3>
          <div>
            <p class="price-tag">$${price} <span>/ month</span></p>
            <ul>
              <li><strong>25,000 credits/month</strong> (~$0.0011/call — save 70%)</li>
              <li>Unlocks all 3 endpoints (SMB, ATS Hiring, SaaS Pricing)</li>
              <li>Instant Polar.sh license key + global VAT/tax receipts</li>
            </ul>
          </div>
          <footer><a class="btn btn-primary" href="${checkoutUrl}">Subscribe &amp; Get Instant Key</a></footer>
        </article>
      </div>
    </section>

    <section aria-labelledby="faq-heading">
      <h2 id="faq-heading">Frequently Asked Questions</h2>
      <details name="faq">
        <summary>How fast do I get my API key after subscribing?</summary>
        <p>Instantly. Polar.sh generates your license key immediately on checkout—pass that exact key in <code>X-API-Key</code> or <code>Authorization: Bearer</code>.</p>
      </details>
      <details name="faq">
        <summary>Do dead or unreachable SMB websites consume credits?</summary>
        <p>No. Unreachable domains return <code>reachable: false</code> and are not counted against your monthly enrichment quota.</p>
      </details>
      <details name="faq">
        <summary>Can AI agents (Claude, Cursor, Custom GPTs) call this directly?</summary>
        <p>Yes—import <code>/openapi.json</code> into Custom GPT Actions or Dify, or connect via our native MCP Server Actors on Apify.</p>
      </details>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>${brand} — Edge-deployed B2B signal infrastructure. <a href="/openapi.json" style="color: var(--accent);">OpenAPI Spec</a> · <a href="/llms.txt" style="color: var(--accent);">llms.txt</a> · <a href="/sitemap.xml" style="color: var(--accent);">Sitemap</a></p>
      <p style="margin-block-start: 0.5rem;">
        Guides:
        <a href="/use-cases/clay-google-maps-enrichment" style="color: var(--muted);">Clay Google Maps Enrichment</a> ·
        <a href="/use-cases/builtwith-alternative-for-agencies" style="color: var(--muted);">BuiltWith Alternative</a> ·
        <a href="/use-cases/ats-hiring-signals-api" style="color: var(--muted);">ATS Hiring Signals API</a> ·
        <a href="/use-cases/competitor-saas-pricing-monitor-api" style="color: var(--muted);">SaaS Pricing Monitor</a> ·
        <a href="/use-cases/llms-txt-ai-seo-audit-api" style="color: var(--muted);">llms.txt GEO Audit API</a>
      </p>
    </div>
  </footer>

  <script>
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

    panels.forEach((panel, idx) => {
      panel.addEventListener('beforematch', () => selectTab(tabs[idx]));
    });

    const form = document.getElementById('demo-form');
    const input = document.getElementById('domain-input');
    const output = document.getElementById('demo-output');
    const btn = document.getElementById('demo-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const domain = input.value.trim();
      if (!domain) return;
      btn.disabled = true;
      btn.textContent = 'Enriching...';
      output.textContent = '// Fetching live HTML, pixels, booking stack & contacts...';
      try {
        const res = await fetch('/v1/demo/enrich', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain }),
        });
        const data = await res.json();
        output.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        output.textContent = JSON.stringify({ error: String(err) }, null, 2);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Enrich Live Domain';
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
