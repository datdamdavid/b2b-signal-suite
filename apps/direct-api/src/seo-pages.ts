import type { Env } from './auth-billing.js';

export const SEO_USE_CASE_SLUGS: readonly string[] = [
  'clay-google-maps-enrichment',
  'builtwith-alternative-for-agencies',
  'abstractapi-alternative',
  'apollo-enrichment-alternative',
  'ats-hiring-signals-api',
  'competitor-saas-pricing-monitor-api',
  'llms-txt-ai-seo-audit-api',
];

interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

interface WorkflowStep {
  readonly label: string;
  readonly detail: string;
}

interface UseCaseContent {
  readonly navLabel: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
  readonly headline: string;
  readonly intro: string;
  readonly endpoint: string;
  readonly highlights: readonly string[];
  readonly workflow: readonly WorkflowStep[];
  readonly faqs: readonly FaqItem[];
  readonly curlBody: string;
  readonly clayBody: string;
}

const USE_CASE_CONTENT: ReadonlyMap<string, UseCaseContent> = new Map<string, UseCaseContent>([
  [
    'clay-google-maps-enrichment',
    {
      navLabel: 'Clay Google Maps Enrichment',
      title: 'Clay Google Maps Enrichment API — Ad Pixel & Booking Tech Signals',
      description:
        'Enrich Clay Google Maps rows with Meta and Google ad pixels, booking software, verified emails, phones, and cold-email pitch angles in one HTTP column.',
      badge: 'Clay HTTP Column Ready',
      headline: 'Clay Google Maps Enrichment: Turn Any Maps Listing Into a Qualified Lead',
      intro:
        'Drop a Google Maps website domain into Clay and get back the ad pixels, booking stack, contact details, and pitch angles your SDRs need — in roughly 800ms per domain.',
      endpoint: '/v1/enrich/domain',
      highlights: [
        'Detects Meta Pixel, Google Ads (AW-), GTM, TikTok, and LinkedIn tags on the live site.',
        'Identifies ServiceTitan, Jobber, Mindbody, Toast, Calendly, Podium, and GoHighLevel.',
        'Returns de-obfuscated emails, phone numbers, and auto-generated cold-email angles.',
        'Accepts a single domain or a batch of up to 10 domains per request.',
        'Unreachable sites return reachable: false and do not consume enrichment credits.',
      ],
      workflow: [
        {
          label: 'Scrape Maps rows',
          detail:
            'Pull business name, website, category, and rating into a Clay table from your Google Maps source.',
        },
        {
          label: 'Add an HTTP API column',
          detail:
            'POST each website domain to /v1/enrich/domain with your Polar license key in the X-API-Key header.',
        },
        {
          label: 'Route on signals',
          detail:
            'Filter for Meta Pixel or ServiceTitan, then send the generated pitch angle into Instantly, Smartlead, or HeyReach.',
        },
      ],
      faqs: [
        {
          question: 'How do I enrich Google Maps leads in Clay?',
          answer:
            'Add an HTTP API enrichment column, set the method to POST, point it at /v1/enrich/domain, and pass a JSON body of {"domain": "{{Website}}"} with your Polar license key in the X-API-Key header.',
        },
        {
          question: 'Does this work with rows from a Google Maps scraper?',
          answer:
            'Yes. Any row with a website domain works. Normalize the URL to a bare domain such as getjobber.com, then run the column across the table.',
        },
        {
          question: 'Will dead websites waste credits?',
          answer:
            'No. Unreachable domains come back with reachable: false and are not counted against your monthly enrichment quota.',
        },
        {
          question: 'What fields come back for each domain?',
          answer:
            'Ad pixels, analytics tags, booking and CRM platforms, de-obfuscated emails and phones, reachability, and generated sales pitch angles.',
        },
      ],
      curlBody: '{"domain": "getjobber.com", "maxInternalPages": 2}',
      clayBody: '{ "domain": "{{Website}}" }',
    },
  ],
  [
    'builtwith-alternative-for-agencies',
    {
      navLabel: 'BuiltWith Alternative for Agencies',
      title: 'BuiltWith Alternative for Agencies — Tech & Ad-Pixel Enrichment API',
      description:
        'A pay-as-you-go BuiltWith alternative for agencies: enrich prospect lists with ad pixels, booking stacks, emails, and pitch angles for about $0.001 per domain.',
      badge: 'Built for Agency Margins',
      headline: 'A BuiltWith Alternative Built for Agency Margins',
      intro:
        'Enterprise tech-install databases are priced for enterprise sales teams. This API gives agencies the SMB ad-pixel and booking-stack signals they actually pitch on, with no annual seat license.',
      endpoint: '/v1/enrich/domain',
      highlights: [
        'Pay a predictable monthly price for 25,000 credits instead of a five-figure annual data contract.',
        'Focuses on the SMB tools agencies resell: Meta Pixel, Google Ads, ServiceTitan, Jobber, Mindbody, Toast, and GoHighLevel.',
        'Returns pitch angles and contact data alongside the tech stack, not just a raw install list.',
        'Works inside Clay, n8n, Make, Zapier, or a custom Node script through one REST endpoint.',
        'Batch up to 10 domains per call to keep list enrichment fast and predictable.',
      ],
      workflow: [
        {
          label: 'Upload the prospect list',
          detail:
            'Bring domains from a Maps scrape, directory, or CRM export into your automation tool.',
        },
        {
          label: 'Enrich in batches',
          detail:
            'Send up to 10 domains per request and store the ad pixels, booking stack, and contacts.',
        },
        {
          label: 'Build the offer',
          detail:
            'Use the detected stack to pitch the matching service: ad tracking cleanup, booking migration, or local SEO.',
        },
      ],
      faqs: [
        {
          question: 'How is this different from BuiltWith?',
          answer:
            'BuiltWith is a broad, enterprise-priced install database. This API is a focused, low-cost endpoint for agency prospecting that also returns contacts, booking stacks, and cold-email angles.',
        },
        {
          question: 'Does it cover enterprise websites?',
          answer:
            'The signals are tuned for SMB and mid-market service businesses. Large enterprise sites are reachable, but the booking-stack and local-growth signals are strongest for SMBs.',
        },
        {
          question: 'Can I use the data in client-facing reports?',
          answer:
            'Yes. Enriched records are yours to use in audits, proposals, and outreach for your agency clients.',
        },
        {
          question: 'Do I need an annual contract?',
          answer:
            'No. Subscribe monthly through Polar.sh and cancel whenever you want. Apify pay-per-event is also available if you prefer no subscription.',
        },
      ],
      curlBody: '{"domain": "localroofer.com", "maxInternalPages": 2}',
      clayBody: '{ "domain": "{{Website}}" }',
    },
  ],
  [
    'ats-hiring-signals-api',
    {
      navLabel: 'ATS Hiring Signals API',
      title: 'ATS Hiring Signals API — Greenhouse, Lever, Ashby & Workable',
      description:
        'Extract normalized jobs, salary bands, remote status, and 35+ tech-stack signals from Greenhouse, Lever, Ashby, and Workable boards in one JSON call.',
      badge: 'Intent Data From Live Job Boards',
      headline: 'ATS Hiring Signals API for Intent-Based Outbound',
      intro:
        'A company hiring a Snowflake engineer or a SOC 2 auditor is telling you what it is about to buy. Pull live ATS data into one normalized JSON payload and trigger outreach the same day.',
      endpoint: '/v1/signals/hiring',
      highlights: [
        'Unifies Greenhouse, Lever, Ashby, and Workable boards behind one request shape.',
        'Extracts 35+ stack signals including Snowflake, dbt, SOC 2, OpenAI, Clay, and Salesforce.',
        'Normalizes salary bands, remote status, department, location, and posting age.',
        'Surfaces 14-day hiring velocity so you can rank accounts by urgency.',
        'Filters by keyword, tech stack, posting window, and remote-only roles.',
      ],
      workflow: [
        {
          label: 'Pick the target board',
          detail:
            'Use a shorthand such as ashby:linear or paste a full Greenhouse, Lever, Ashby, or Workable URL.',
        },
        {
          label: 'Filter for intent',
          detail:
            'Request only the roles, tech stack, or posting window that match your offer.',
        },
        {
          label: 'Trigger outreach',
          detail:
            'Send high-velocity accounts into your sequencer with the detected stack as personalization.',
        },
      ],
      faqs: [
        {
          question: 'Which ATS platforms are supported?',
          answer:
            'Greenhouse, Lever, Ashby, and Workable are supported through a unified target format and response schema.',
        },
        {
          question: 'How do I find a company board slug?',
          answer:
            'Open the company careers page and copy the board URL. You can pass the full URL or use a shorthand such as greenhouse:stripe or ashby:linear.',
        },
        {
          question: 'Does the API return salary data?',
          answer:
            'Yes, when the ATS exposes it. Salary ranges are normalized into consistent bands alongside remote status and location.',
        },
        {
          question: 'Can I filter by tech stack?',
          answer:
            'Yes. Pass techFilter with values such as Snowflake, dbt, or SOC 2, and combine it with postedWithinDays and remoteOnly.',
        },
      ],
      curlBody:
        '{"target": "ashby:linear", "techFilter": ["Snowflake", "dbt"], "postedWithinDays": 14, "remoteOnly": true}',
      clayBody: '{ "target": "ashby:{{CompanySlug}}", "remoteOnly": true }',
    },
  ],
  [
    'competitor-saas-pricing-monitor-api',
    {
      navLabel: 'SaaS Pricing Monitor API',
      title: 'Competitor SaaS Pricing Monitor API — Structured Price-Change Diffs',
      description:
        'Monitor competitor pricing pages and get structured diffs for plan names, monthly and annual prices, seat models, removed free tiers, and feature changes.',
      badge: 'Scheduled Pricing Intelligence',
      headline: 'Competitor SaaS Pricing Monitor API',
      intro:
        'Stop checking competitor pricing pages by hand. Send a pricing URL, get structured plans and prices back, and receive a clean diff the next time a plan changes.',
      endpoint: '/v1/monitor/pricing',
      highlights: [
        'Extracts plan names, monthly and annual prices, currency, and per-seat pricing models.',
        'Stores a KV baseline per domain so scheduled runs return real changes, not full pages.',
        'Flags price hikes, removed free tiers, new enterprise plans, and feature shifts.',
        'Accepts your own previous snapshot when you want stateless or client-side comparisons.',
        'Pairs with any cron, n8n schedule, or Clay table for weekly competitive alerts.',
      ],
      workflow: [
        {
          label: 'Choose the pricing pages',
          detail:
            'List the competitor pricing URLs that matter to your sales or product team.',
        },
        {
          label: 'Schedule the monitor',
          detail:
            'Call /v1/monitor/pricing on a cron or n8n schedule. The API keeps the last snapshot.',
        },
        {
          label: 'Alert on diffs',
          detail:
            'Route added, removed, or changed plans into Slack, email, or a competitive-intel dashboard.',
        },
      ],
      faqs: [
        {
          question: 'How often should I run the monitor?',
          answer:
            'Weekly is enough for most teams. Run daily during a competitive launch or a pricing-sensitive sales cycle.',
        },
        {
          question: 'Does the API store pricing history?',
          answer:
            'It stores the latest snapshot per domain in KV when PRICING_SNAPSHOTS is configured. Pass previousSnapshot yourself if you want full client-side history.',
        },
        {
          question: 'Which pricing pages work best?',
          answer:
            'Public, server-rendered pricing pages work best. If a page loads prices only in the browser, the extractor may return fewer plans.',
        },
        {
          question: 'What does a diff contain?',
          answer:
            'Added and removed plans, price changes, billing-period changes, seat-model changes, and a human-readable summary you can send to Slack.',
        },
      ],
      curlBody: '{"url": "https://linear.app/pricing"}',
      clayBody: '{ "url": "{{CompetitorPricingUrl}}" }',
    },
  ],
  [
    'llms-txt-ai-seo-audit-api',
    {
      navLabel: 'llms.txt AI SEO Audit API',
      title: 'llms.txt AI SEO Audit API — GPTBot, ClaudeBot & Perplexity Readiness',
      description:
        'Audit any site for GPTBot, ClaudeBot, PerplexityBot, and Google-Extended access, validate llms.txt and JSON-LD, and auto-generate a compliant llms.txt draft.',
      badge: 'AI Search Readiness',
      headline: 'llms.txt and AI Search Readiness Audit API',
      intro:
        'AI answer engines are the new front page. Audit crawler access, llms.txt, JSON-LD, and OpenGraph in one request, then hand clients a ready-to-ship llms.txt draft.',
      endpoint: '/v1/audit/ai-readiness',
      highlights: [
        'Checks robots.txt rules for GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and other AI crawlers.',
        'Validates /llms.txt and /llms-full.txt presence, structure, and discoverability.',
        'Audits JSON-LD, OpenGraph, canonical tags, and other machine-readable signals.',
        'Auto-generates a spec-compliant suggestedLlmsTxt draft for each audited site.',
        'Batches up to 10 URLs per call for fast agency or portfolio audits.',
      ],
      workflow: [
        {
          label: 'Submit the URL',
          detail:
            'Send one URL or up to 10 URLs from a client portfolio or prospect list.',
        },
        {
          label: 'Review the audit',
          detail:
            'Get crawler access results, llms.txt validation, structured-data findings, and prioritized fixes.',
        },
        {
          label: 'Ship the draft',
          detail:
            'Publish the generated suggestedLlmsTxt at /llms.txt and re-run the audit to confirm.',
        },
      ],
      faqs: [
        {
          question: 'What is llms.txt?',
          answer:
            'llms.txt is a proposed plain-text file that gives large language models a curated map of a site, similar to robots.txt but aimed at AI answer engines.',
        },
        {
          question: 'Which AI crawlers are checked?',
          answer:
            'GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, and Google-Extended are checked, along with general robots.txt access rules.',
        },
        {
          question: 'Does the API write the llms.txt file for me?',
          answer:
            'It generates a spec-compliant suggestedLlmsTxt draft. You review it and publish it at the root of the site.',
        },
        {
          question: 'Can I audit several client sites at once?',
          answer:
            'Yes. Pass a urls array with up to 10 URLs and receive a result for each site.',
        },
      ],
      curlBody: '{"url": "https://example.com", "generateDraft": true}',
      clayBody: '{ "url": "{{Website}}", "generateDraft": true }',
    },
  ],
  [
    'abstractapi-alternative',
    {
      navLabel: 'Abstract API Alternative',
      title: 'Abstract API Alternative — Live Edge Email Deliverability & Domain Intelligence',
      description:
        'A high-speed, edge-routed alternative to Abstract API. No 1 req/sec throttles, concurrent batch email verification up to 20/call, and 35% lower per-call cost.',
      badge: 'Zero Rate-Limit Throttles',
      headline: 'A Modern Abstract API Alternative Built for High-Throughput Pipelines',
      intro:
        'Abstract API enforces a hard 1 req/sec rate limit on entry tiers and locks batch processing behind a $99/mo paywall. SignalFoundry provides global Cloudflare Edge routing, sub-120ms DoH MX lookups, typo auto-correct, and 20-email concurrent batching on every plan.',
      endpoint: '/v1/validate/email',
      highlights: [
        'Cloudflare DNS-over-HTTPS live MX record resolution with hostnames and priorities.',
        '5,000+ disposable domain blacklist plus real-time domain typo auto-correction (gmai.com -> gmail.com).',
        'Multi-factor deliverability and local-part entropy scoring to catch bot-generated garbage addresses.',
        'Concurrent batch processing of up to 20 emails per request on standard tiers.',
        '35% lower per-call pricing: 25,000 monthly credits for $29/mo ($0.0011/call) vs Abstract’s $17/mo for 10k ($0.0017/call).',
      ],
      workflow: [
        {
          label: 'Submit single or batch emails',
          detail: 'POST one email or a batch of up to 20 emails to /v1/validate/email.',
        },
        {
          label: 'Inspect live DoH MX & entropy',
          detail: 'Receive structured deliverability status (DELIVERABLE, RISKY, UNDELIVERABLE), quality score (0.0-1.0), and active MX hosts.',
        },
        {
          label: 'Recover typos & route clean leads',
          detail: 'Apply suggested typo autocorrect fixes and protect your sender domain reputation before cold outreach.',
        },
      ],
      faqs: [
        {
          question: 'How is SignalFoundry different from Abstract API?',
          answer:
            'Abstract API restricts entry plans to 1 request/second and reserves batch processing for $99/mo plans. SignalFoundry offers global edge routing, concurrent batching up to 20 items per call, and full MX host diagnostics on every plan.',
        },
        {
          question: 'Can I test without creating an account?',
          answer:
            'Yes. Our landing page features an unauthenticated interactive sandbox calling /v1/demo/validate-email in real-time.',
        },
        {
          question: 'Does this check mail exchange records in real-time?',
          answer:
            'Yes. It queries Cloudflare 1.1.1.1 DoH (DNS-over-HTTPS) dynamically to return live MX exchange hosts and priority metrics.',
        },
      ],
      curlBody: '{"emails": ["alex@stripe.com", "user@gmai.com"]}',
      clayBody: '{ "email": "{{Email_Column}}" }',
    },
  ],
  [
    'apollo-enrichment-alternative',
    {
      navLabel: 'Apollo.io Alternative for Agencies',
      title: 'Apollo.io Alternative for Agencies — Real-Time Live Web Inspection vs Stale Data',
      description:
        'Ditch stale 6-month-old Apollo database caches. Inspect live target websites directly in <180ms for active Meta ad pixels, booking tools, and verified contacts.',
      badge: 'Real-Time Edge Inspection',
      headline: 'Stop Paying Apollo.io for Stale 6-Month-Old Contact Caches',
      intro:
        'Legacy data providers crawl the web on 90-day cycles, leaving your SDRs pitching companies on tech they uninstalled months ago. SignalFoundry queries the live domain at the edge, returning verified ad pixels, booking tools, and current contacts in real time.',
      endpoint: '/v1/enrich/domain',
      highlights: [
        'Live website inspection (<180ms) ensures zero outdated tech signals.',
        'Detects active Meta Pixel, Google Ads (AW-), TikTok, and LinkedIn Insight tags.',
        'Identifies vertical booking stacks: ServiceTitan, Jobber, Mindbody, Toast, Calendly, GoHighLevel.',
        'Generates automated, personalized cold-outreach pitch hooks tailored to each target.',
        'Cost reduction: $29/mo for 25,000 monthly credits vs Apollo’s $99-$199/seat pricing.',
      ],
      workflow: [
        {
          label: 'Export target domains',
          detail: 'Pull target domains from Google Maps, LinkedIn searches, or client CRM lists.',
        },
        {
          label: 'Run live edge enrichment',
          detail: 'POST domains to /v1/enrich/domain via Clay, n8n, Make, or Python.',
        },
        {
          label: 'Launch personalized outreach',
          detail: 'Filter for companies with high ad spend and missing booking software, then send pre-written pitch angles.',
        },
      ],
      faqs: [
        {
          question: 'Why choose live edge inspection over Apollo.io?',
          answer:
            'Apollo sells cached database records that are often months out of date. SignalFoundry inspects the actual live website at runtime, ensuring 100% current ad pixel and booking tech signals.',
        },
        {
          question: 'How much can our agency save?',
          answer:
            'A 3-seat Apollo plan costs $300-$600/month. SignalFoundry Pro gives you 25,000 credits for $29/month — saving over 90% on data infrastructure.',
        },
      ],
      curlBody: '{"domain": "laseraway.com", "maxInternalPages": 2}',
      clayBody: '{ "domain": "{{Website}}" }',
    },
  ],
]);

export function renderUseCasePageHtml(
  slug: string,
  env: Env,
  origin: string
): string | null {
  const content = USE_CASE_CONTENT.get(slug);
  if (!content) return null;

  const brand = env.PUBLIC_BRAND_NAME || 'SignalFoundry API';
  const price = env.MONTHLY_PRICE_USD || '29';
  const base = trimTrailingSlash(origin);
  const canonicalUrl = `${base}/use-cases/${slug}`;
  const checkoutUrl = resolveCheckoutUrl(env, base);
  const endpointUrl = `${base}${content.endpoint}`;

  const highlights = content.highlights
    .map((item) => `          <li>${escapeHtml(item)}</li>`)
    .join('\n');

  const workflow = content.workflow
    .map(
      (step) => `          <li><strong>${escapeHtml(step.label)}.</strong> ${escapeHtml(step.detail)}</li>`
    )
    .join('\n');

  const faqs = content.faqs
    .map(
      (faq) => `        <details name="faq">
          <summary>${escapeHtml(faq.question)}</summary>
          <p>${escapeHtml(faq.answer)}</p>
        </details>`
    )
    .join('\n');

  const curlExample = `curl -X POST "${escapeHtml(endpointUrl)}" \\
  -H "Authorization: Bearer YOUR_POLAR_LICENSE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${escapeHtml(content.curlBody)}'`;

  const clayExample = `Method: POST
URL: ${escapeHtml(endpointUrl)}
Headers:
  X-API-Key: YOUR_POLAR_LICENSE_KEY
  Content-Type: application/json
Body:
  ${escapeHtml(content.clayBody)}`;

  const softwareApplicationJsonLd: Readonly<Record<string, unknown>> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: content.title,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Cloud',
    description: content.description,
    url: canonicalUrl,
    featureList: content.highlights,
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: 'USD',
      description: `${price} USD per month for 25,000 API credits`,
    },
    provider: {
      '@type': 'Organization',
      name: brand,
      url: base,
    },
  };

  const faqJsonLd: Readonly<Record<string, unknown>> = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: content.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const body = `<main class="container">
    <article class="use-case" aria-labelledby="use-case-title">
      <div class="hero">
        <span class="badge">${escapeHtml(content.badge)}</span>
        <h1 id="use-case-title">${escapeHtml(content.headline)}</h1>
        <p class="lead">${escapeHtml(content.intro)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(checkoutUrl)}">Get Pro API Key — $${escapeHtml(price)}/mo</a>
          <a class="btn btn-secondary" href="${escapeHtml(base)}/openapi.json">Read OpenAPI 3.1</a>
        </div>
      </div>

      <section aria-labelledby="why-heading">
        <h2 id="why-heading">Why teams choose this endpoint</h2>
        <ul class="check-list">
${highlights}
        </ul>
      </section>

      <section aria-labelledby="workflow-heading">
        <h2 id="workflow-heading">How it works</h2>
        <ol class="steps">
${workflow}
        </ol>
      </section>

      <section aria-labelledby="examples-heading">
        <h2 id="examples-heading">Copy-paste cURL and Clay examples</h2>
        <div class="grid-2">
          <div class="card">
            <h3>cURL</h3>
            <pre role="region" aria-label="cURL example" tabindex="0"><code>${curlExample}</code></pre>
          </div>
          <div class="card">
            <h3>Clay HTTP column</h3>
            <pre role="region" aria-label="Clay HTTP column example" tabindex="0"><code>${clayExample}</code></pre>
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading">
        <h2 id="faq-heading">Frequently asked questions</h2>
${faqs}
      </section>

      <section class="cta-panel" aria-labelledby="cta-heading">
        <h2 id="cta-heading">Start with 25,000 monthly credits</h2>
        <p>Subscribe on Polar.sh, copy your license key, and send your first request in under a minute.</p>
        <a class="btn btn-primary" href="${escapeHtml(checkoutUrl)}">Subscribe &amp; Get Instant Key</a>
      </section>
    </article>
  </main>`;

  return renderDocument({
    title: content.title,
    description: content.description,
    canonicalUrl,
    brand,
    origin: base,
    body,
    jsonLd: [softwareApplicationJsonLd, faqJsonLd],
  });
}

export function renderWelcomePageHtml(env: Env, origin: string): string {
  const brand = env.PUBLIC_BRAND_NAME || 'SignalFoundry API';
  const base = trimTrailingSlash(origin);
  const canonicalUrl = `${base}/welcome`;
  const checkoutUrl = resolveCheckoutUrl(env, base);

  const curlSnippet = `curl -X POST "${escapeHtml(base)}/v1/enrich/domain" \\
  -H "Authorization: Bearer YOUR_POLAR_LICENSE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"domain": "getjobber.com", "maxInternalPages": 2}'`;

  const claySnippet = `Method: POST
URL: ${escapeHtml(base)}/v1/enrich/domain
Headers:
  X-API-Key: YOUR_POLAR_LICENSE_KEY
  Content-Type: application/json
Body:
  { "domain": "{{Website}}" }`;

  const n8nSnippet = `Node: HTTP Request
Method: POST
URL: ${escapeHtml(base)}/v1/signals/hiring
Authentication: Generic Credential -> Header Auth
Header Name: X-API-Key
Header Value: YOUR_POLAR_LICENSE_KEY
Body Content Type: JSON
Body:
  { "target": "ashby:linear", "remoteOnly": true }`;

  const mcpSnippet = `{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "@apify/actors-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN",
        "SIGNAL_API_KEY": "YOUR_POLAR_LICENSE_KEY"
      }
    }
  }
}`;

  const welcomeJsonLd: Readonly<Record<string, unknown>> = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `Welcome to ${brand}`,
    description:
      'Post-checkout onboarding for new subscribers: find your Polar license key, verify your quota, and copy quickstart snippets.',
    url: canonicalUrl,
  };

  const body = `<main class="container">
    <article class="welcome" aria-labelledby="welcome-title">
      <div class="hero">
        <span class="badge">Subscription confirmed</span>
        <h1 id="welcome-title">Welcome aboard — your API key is ready.</h1>
        <p class="lead">Thanks for subscribing to ${escapeHtml(brand)}. Your plan includes 25,000 credits each month across every endpoint. Three quick steps and you are live.</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="#verify-heading">Verify my license key</a>
          <a class="btn btn-secondary" href="${escapeHtml(base)}/openapi.json">OpenAPI 3.1</a>
        </div>
      </div>

      <section aria-labelledby="key-heading">
        <h2 id="key-heading">1. Grab your Polar License Key</h2>
        <ol class="steps">
          <li><strong>Open the Polar customer portal.</strong> Use the link in your Polar.sh receipt email, or sign in at polar.sh with the email you used at checkout.</li>
          <li><strong>Select your ${escapeHtml(brand)} subscription.</strong> The license key is shown on the subscription and benefit details.</li>
          <li><strong>Copy the key.</strong> It is the value you pass as <code>Authorization: Bearer &lt;KEY&gt;</code> or <code>X-API-Key</code>.</li>
        </ol>
      </section>

      <section aria-labelledby="verify-heading">
        <h2 id="verify-heading">2. Verify your subscription</h2>
        <p>Paste your Polar license key to confirm it is active and see your remaining credits.</p>
        <form id="verify-form" class="verify-form">
          <label for="license-key">Polar License Key</label>
          <div class="sandbox-form">
            <input id="license-key" name="licenseKey" type="password" autocomplete="off" spellcheck="false" placeholder="polar_lic_..." required>
            <button class="btn btn-primary" type="submit">Verify Key</button>
          </div>
        </form>
        <p id="verify-status" class="status" role="status" aria-live="polite">No key checked yet.</p>
        <dl id="usage-details" class="usage-grid" hidden>
          <div><dt>Monthly quota</dt><dd id="usage-quota">—</dd></div>
          <div><dt>Used this month</dt><dd id="usage-used">—</dd></div>
          <div><dt>Remaining credits</dt><dd id="usage-remaining">—</dd></div>
          <div><dt>Billing month</dt><dd id="usage-month">—</dd></div>
        </dl>
      </section>

      <section aria-labelledby="quickstart-heading">
        <h2 id="quickstart-heading">3. Quickstart snippets</h2>
        <div class="grid-2">
          <div class="card">
            <h3>cURL</h3>
            <pre role="region" aria-label="cURL quickstart" tabindex="0"><code>${curlSnippet}</code></pre>
          </div>
          <div class="card">
            <h3>Clay HTTP column</h3>
            <pre role="region" aria-label="Clay quickstart" tabindex="0"><code>${claySnippet}</code></pre>
          </div>
          <div class="card">
            <h3>n8n HTTP Request</h3>
            <pre role="region" aria-label="n8n quickstart" tabindex="0"><code>${n8nSnippet}</code></pre>
          </div>
          <div class="card">
            <h3>Claude / Cursor MCP</h3>
            <pre role="region" aria-label="Claude and Cursor MCP configuration" tabindex="0"><code>${escapeHtml(mcpSnippet)}</code></pre>
            <p class="muted">Prefer OpenAPI? Import <code>${escapeHtml(base)}/openapi.json</code> into your MCP bridge or Custom GPT Actions.</p>
          </div>
        </div>
      </section>

      <section class="cta-panel" aria-labelledby="next-heading">
        <h2 id="next-heading">Need more headroom?</h2>
        <p>Upgrade or manage billing in the Polar customer portal. Keep your license key in a secret manager, never in client-side code.</p>
        <a class="btn btn-secondary" href="${escapeHtml(checkoutUrl)}">View Polar.sh plans</a>
      </section>
    </article>
  </main>
  <script>
    (function () {
      var form = document.getElementById('verify-form');
      var input = document.getElementById('license-key');
      var status = document.getElementById('verify-status');
      var details = document.getElementById('usage-details');
      if (!form || !input || !status || !details) return;

      function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
      }

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var key = input.value.trim();
        if (!key) {
          status.textContent = 'Enter your Polar license key first.';
          status.setAttribute('data-state', 'error');
          return;
        }
        status.textContent = 'Checking your license key...';
        status.setAttribute('data-state', 'pending');
        details.hidden = true;

        fetch('/v1/account/usage', {
          method: 'GET',
          headers: { Authorization: 'Bearer ' + key }
        })
          .then(function (res) {
            return res.json().then(function (payload) {
              return { ok: res.ok, payload: payload };
            });
          })
          .then(function (result) {
            var data = result.payload || {};
            if (!result.ok) {
              throw new Error(typeof data.error === 'string' ? data.error : 'Verification failed.');
            }
            var remaining = Number(data.remainingCredits || 0);
            var quota = Number(data.monthlyQuota || 0);
            var used = Number(data.usedCredits || 0);
            if (data.active) {
              status.textContent = 'Active — ' + remaining.toLocaleString() + ' credits ready';
              status.setAttribute('data-state', 'success');
            } else {
              status.textContent = 'Key found, but the subscription is inactive.';
              status.setAttribute('data-state', 'error');
            }
            setText('usage-quota', quota.toLocaleString());
            setText('usage-used', used.toLocaleString());
            setText('usage-remaining', remaining.toLocaleString());
            setText('usage-month', typeof data.month === 'string' ? data.month : '—');
            details.hidden = false;
          })
          .catch(function (err) {
            status.textContent = err instanceof Error ? err.message : 'Verification failed.';
            status.setAttribute('data-state', 'error');
          });
      });
    })();
  </script>`;

  return renderDocument({
    title: `Welcome — Activate your ${brand} license key`,
    description:
      'Find your Polar license key, verify your monthly API credits, and copy quickstart snippets for Clay, n8n, cURL, and Claude or Cursor MCP.',
    canonicalUrl,
    brand,
    origin: base,
    body,
    jsonLd: [welcomeJsonLd],
  });
}

export function buildSitemapXml(origin: string): string {
  const base = trimTrailingSlash(origin);
  const paths: readonly string[] = [
    '/',
    '/welcome',
    '/openapi.json',
    '/llms.txt',
    ...SEO_USE_CASE_SLUGS.map((slug) => `/use-cases/${slug}`),
  ];

  const urls = paths
    .map((path) => `  <url>\n    <loc>${escapeXml(`${base}${path}`)}</loc>\n  </url>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildRobotsTxt(origin: string): string {
  const base = trimTrailingSlash(origin);
  const paths: readonly string[] = [
    '/',
    '/welcome',
    '/openapi.json',
    '/llms.txt',
    ...SEO_USE_CASE_SLUGS.map((slug) => `/use-cases/${slug}`),
  ];
  const allowLines = paths.map((path) => `Allow: ${path}`).join('\n');
  const agents: readonly string[] = [
    '*',
    'GPTBot',
    'OAI-SearchBot',
    'ClaudeBot',
    'PerplexityBot',
    'Googlebot',
  ];
  const blocks = agents
    .map((agent) => `User-agent: ${agent}\n${allowLines}`)
    .join('\n\n');

  return `${blocks}\n\nSitemap: ${base}/sitemap.xml\n`;
}

interface RenderDocumentOptions {
  readonly title: string;
  readonly description: string;
  readonly canonicalUrl: string;
  readonly brand: string;
  readonly origin: string;
  readonly body: string;
  readonly jsonLd?: readonly unknown[];
}

function renderDocument(options: RenderDocumentOptions): string {
  const { title, description, canonicalUrl, brand, origin, body, jsonLd = [] } = options;
  const jsonLdScripts = jsonLd
    .map(
      (item) =>
        `<script type="application/ld+json">${serializeJsonLd(item)}</script>`
    )
    .join('\n  ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta name="robots" content="index,follow">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  ${jsonLdScripts}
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

    [hidden] { display: none !important; }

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
      max-inline-size: 820px;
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

    h3 {
      margin-block: 0 0.75rem;
      font-size: 1.1rem;
    }

    .check-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 0.75rem;
    }

    .check-list li {
      position: relative;
      padding-inline-start: 1.6rem;
      color: var(--muted);
    }

    .check-list li::before {
      content: "✓";
      position: absolute;
      inset-inline-start: 0;
      color: var(--success);
      font-weight: 700;
    }

    .steps {
      margin: 0;
      padding-inline-start: 1.25rem;
      display: grid;
      gap: 0.85rem;
      color: var(--muted);
    }

    .steps strong {
      color: var(--text);
    }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.25rem;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      display: grid;
      gap: 0.85rem;
      align-content: start;
    }

    .muted {
      margin: 0;
      color: var(--muted);
      font-size: 0.9rem;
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
      max-block-size: 420px;
      overflow-y: auto;
    }

    code {
      font-family: var(--font-mono);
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

    .cta-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 2rem;
      display: grid;
      gap: 1rem;
      justify-items: start;
      margin-block-end: 2.5rem;
    }

    .verify-form {
      display: grid;
      gap: 0.75rem;
    }

    .verify-form label {
      font-weight: 600;
    }

    .sandbox-form {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .sandbox-form input {
      flex: 1 1 280px;
      padding-block: 0.7rem;
      padding-inline: 0.9rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 0.95rem;
    }

    .status {
      margin-block: 1rem 0;
      padding: 0.85rem 1rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
    }

    .status[data-state="pending"] {
      border-color: var(--accent);
      color: var(--accent);
    }

    .status[data-state="success"] {
      border-color: var(--success);
      color: var(--success);
    }

    .status[data-state="error"] {
      border-color: #f87171;
      color: #f87171;
    }

    .usage-grid {
      margin: 1rem 0 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 1rem;
    }

    .usage-grid > div {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1rem;
    }

    .usage-grid dt {
      color: var(--muted);
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .usage-grid dd {
      margin: 0.25rem 0 0;
      font-size: 1.2rem;
      font-weight: 700;
    }

    footer.site-footer {
      border-block-start: 1px solid var(--border);
      padding-block: 2rem;
      color: var(--muted);
      font-size: 0.875rem;
    }

    footer.site-footer ul {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      list-style: none;
      padding: 0;
      margin: 0 0 0.75rem;
    }

    footer.site-footer a {
      color: var(--accent);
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
  ${renderSiteHeader(brand, origin)}
  ${body}
  ${renderSiteFooter(brand, origin)}
</body>
</html>`;
}

function renderSiteHeader(brand: string, origin: string): string {
  const base = escapeHtml(trimTrailingSlash(origin));
  return `<header class="site-header">
    <div class="container nav-bar">
      <a href="${base}/" class="brand">${escapeHtml(brand)}</a>
      <nav aria-label="Primary">
        <ul>
          <li><a href="${base}/#pricing">Pricing</a></li>
          <li><a href="${base}/openapi.json">OpenAPI 3.1</a></li>
          <li><a href="${base}/llms.txt">llms.txt</a></li>
          <li><a href="${base}/welcome">Buyer Onboarding</a></li>
        </ul>
      </nav>
    </div>
  </header>`;
}

function renderSiteFooter(brand: string, origin: string): string {
  const base = escapeHtml(trimTrailingSlash(origin));
  const links = SEO_USE_CASE_SLUGS.map((slug) => {
    const content = USE_CASE_CONTENT.get(slug);
    const label = content ? content.navLabel : slug;
    return `<li><a href="${base}/use-cases/${escapeHtml(slug)}">${escapeHtml(label)}</a></li>`;
  }).join('\n          ');

  return `<footer class="site-footer">
    <div class="container">
      <nav aria-label="Use cases">
        <ul>
          ${links}
        </ul>
      </nav>
      <p>${escapeHtml(brand)} — Edge-deployed B2B signal infrastructure. <a href="${base}/openapi.json">OpenAPI Spec</a> · <a href="${base}/llms.txt">llms.txt</a></p>
    </div>
  </footer>`;
}

function resolveCheckoutUrl(env: Env, base: string): string {
  return env.POLAR_CHECKOUT_URL || env.STRIPE_CHECKOUT_URL || `${base}/#pricing`;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}
