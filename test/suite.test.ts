import { describe, expect, it } from 'vitest';
import {
  buildJobSignal,
  diffPricingSnapshots,
  evaluateAiReadiness,
  extractPricingFromHtml,
  extractSignalsFromHtml,
  normalizeUrl,
  parseAtsTarget,
} from '../packages/core/src/index.js';
import worker from '../apps/direct-api/src/index.js';
import {
  authenticateRequest,
  timingSafeEqual,
  type Env,
  type KvLike,
} from '../apps/direct-api/src/auth-billing.js';

class MemoryKv implements KvLike {
  private store = new Map<string, string>();
  private blobs = new Map<string, ArrayBuffer>();

  async get(key: string): Promise<string | null>;
  async get(key: string, type: 'text'): Promise<string | null>;
  async get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  async get(key: string, type?: 'text' | 'arrayBuffer'): Promise<string | ArrayBuffer | null> {
    if (type === 'arrayBuffer') {
      const blob = this.blobs.get(key);
      if (blob) return blob;
      const str = this.store.get(key);
      return str !== undefined ? new TextEncoder().encode(str).buffer : null;
    }
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  putBlob(key: string, value: Uint8Array): void {
    const copy = new Uint8Array(value.byteLength);
    copy.set(value);
    this.blobs.set(key, copy.buffer);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
    this.blobs.delete(key);
  }
}

async function signStripePayload(secret: string, timestamp: number, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${body}`));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `t=${timestamp},v1=${hex}`;
}

describe('Core Security & URL Normalization', () => {
  it('normalizes bare domains and blocks SSRF private/loopback hosts', () => {
    expect(normalizeUrl('getjobber.com').toString()).toBe('https://getjobber.com/');
    expect(() => normalizeUrl('http://127.0.0.1:8080')).toThrow();
    expect(() => normalizeUrl('http://localhost:3000')).toThrow();
    expect(() => normalizeUrl('http://169.254.169.254/latest/meta-data')).toThrow();
    expect(() => normalizeUrl('https://internal.local')).toThrow();
  });
});

describe('Product #1: SMB Ad-Pixel, Tech Stack & Contact Enricher', () => {
  it('detects ad pixels, vertical SMB tools, obfuscated emails, JSON-LD, and pitch angles', () => {
    const sampleHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Apex HVAC & Plumbing | Austin TX</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="24/7 Emergency HVAC and Plumbing in Austin.">
        <script>
          gtag('config', 'AW-987654321');
          gtag('config', 'G-ABC123XYZ9');
        </script>
        <script src="https://go.servicetitan.com/widget.js"></script>
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "HVACBusiness",
            "name": "Apex HVAC & Plumbing",
            "telephone": "(512) 555-0199",
            "aggregateRating": { "ratingValue": "4.9", "reviewCount": "312" }
          }
        </script>
      </head>
      <body>
        <a href="mailto:dispatch@apexhvac.com">Email Dispatch</a>
        <p>Owner contact: founder [at] apexhvac [dot] com</p>
        <p>Ignore junk: noreply@apexhvac.com and u003e@sentry.wixpress.com and icon@2x.png</p>
        <a href="https://www.instagram.com/apexhvacaustin">Instagram</a>
        <a href="https://www.linkedin.com/company/apex-hvac-austin">LinkedIn</a>
      </body>
      </html>
    `;

    const signals = extractSignalsFromHtml([sampleHtml], 'apexhvac.com', {
      finalUrl: 'https://apexhvac.com/',
      hasLlmsTxt: false,
    });

    expect(signals.adPixels.googleAds).toBe(true);
    expect(signals.adPixels.googleAdsIds).toContain('AW-987654321');
    expect(signals.adPixels.metaPixel).toBe(false);
    expect(signals.techStack.verticalSmbTools).toContain('ServiceTitan');
    expect(signals.emails).toEqual(['dispatch@apexhvac.com', 'founder@apexhvac.com']);
    expect(signals.phones).toContain('+1-512-555-0199');
    expect(signals.socials.instagram).toBe('https://www.instagram.com/apexhvacaustin');
    expect(signals.localBusiness?.aggregateRating).toBe(4.9);
    expect(signals.salesSignals.runningPaidAds).toBe(true);
    expect(signals.salesSignals.missingRetargetingPixel).toBe(true);
    expect(signals.salesSignals.missingChatWidget).toBe(true);
    expect(signals.salesSignals.leadScore).toBeGreaterThanOrEqual(80);
    expect(signals.salesSignals.pitchAngles.some((p) => p.includes('without Meta retargeting'))).toBe(true);
  });
});

describe('Product #2: ATS Hiring-Signal & Tech Stack Feed', () => {
  it('parses ATS URLs/shorthands and extracts tech, compliance, GTM & salary signals', () => {
    expect(parseAtsTarget('https://jobs.ashbyhq.com/linear')).toEqual({
      ats: 'ashby',
      slug: 'linear',
    });
    expect(parseAtsTarget('greenhouse:cloudflare')).toEqual({
      ats: 'greenhouse',
      slug: 'cloudflare',
    });

    const job = buildJobSignal({
      jobId: 'job-101',
      companySlug: 'acme-ai',
      ats: 'ashby',
      title: 'Senior Data & Security Engineer (Remote)',
      department: 'Engineering',
      location: 'United States - Remote',
      publishedAt: new Date().toISOString(),
      applyUrl: 'https://jobs.ashbyhq.com/acme-ai/job-101',
      descriptionText:
        'We run Snowflake, dbt, OpenAI, and TypeScript on AWS, maintain SOC 2 compliance with Vanta, and sync RevOps signals into Salesforce and Clay. Base compensation: $165,000 - $210,000.',
    });

    expect(job.workplaceType).toBe('remote');
    expect(job.salaryMin).toBe(165000);
    expect(job.salaryMax).toBe(210000);
    expect(job.detectedTechStack).toEqual(
      expect.arrayContaining(['Snowflake', 'dbt', 'OpenAI', 'TypeScript', 'AWS'])
    );
    expect(job.complianceSignals).toEqual(expect.arrayContaining(['SOC 2', 'Vanta / Drata']));
    expect(job.gtmSignals).toEqual(expect.arrayContaining(['Salesforce', 'Clay']));
  });
});

describe('Product #3: SaaS Pricing Extractor & Stateful Plan-Diff Monitor', () => {
  it('extracts structured tiers and detects price hikes & plan additions', () => {
    const v1Html = `
      <html><head><title>Pricing - AcmeCloud</title></head>
      <body>
        <p>Save 20% with annual billing</p>
        <div class="grid">
          <div class="card"><h3>Free</h3><p>$0 / month</p><ul><li>Up to 3 users</li></ul><a href="/signup">Start free</a></div>
          <div class="card"><h3>Pro Most Popular</h3><p>$29 per user / month</p><ul><li>Unlimited projects</li><li>API access</li></ul><a href="/trial">Start 14-day trial</a></div>
          <div class="card"><h3>Enterprise</h3><p>Contact sales for custom pricing</p><ul><li>SSO & SAML</li></ul><a href="/contact">Talk to sales</a></div>
        </div>
      </body></html>
    `;

    const v2Html = `
      <html><head><title>Pricing - AcmeCloud</title></head>
      <body>
        <p>Save 20% with annual billing</p>
        <div class="grid">
          <div class="card"><h3>Pro</h3><p>$39 per user / month</p><ul><li>Unlimited projects</li><li>API access</li><li>Audit logs</li></ul><a href="/trial">Start 14-day trial</a></div>
          <div class="card"><h3>Scale</h3><p>$99 / month</p><ul><li>Dedicated worker</li></ul><a href="/scale">Upgrade</a></div>
          <div class="card"><h3>Enterprise</h3><p>Contact sales for custom pricing</p><ul><li>SSO & SAML</li></ul><a href="/contact">Talk to sales</a></div>
        </div>
      </body></html>
    `;

    const snap1 = extractPricingFromHtml('https://acmecloud.io/pricing', v1Html);
    expect(snap1.hasFreeTier).toBe(true);
    expect(snap1.maxAnnualDiscountPercent).toBe(20);
    expect(snap1.plans.map((p) => p.name)).toEqual(['Free', 'Pro', 'Enterprise']);
    expect(snap1.plans[1].monthlyPrice).toBe(29);
    expect(snap1.plans[1].billingModel).toBe('per_seat');

    const snap2 = extractPricingFromHtml('https://acmecloud.io/pricing', v2Html);
    const diff = diffPricingSnapshots(snap1, snap2);

    expect(diff.changed).toBe(true);
    const types = diff.events.map((e) => e.type);
    expect(types).toContain('monthly_price_changed');
    expect(types).toContain('plan_added');
    expect(types).toContain('plan_removed');
    expect(types).toContain('free_tier_changed');
  });
});

describe('Direct API Cloudflare Worker Gateway, Auth & Stripe Provisioning', () => {
  it('serves landing page, OpenAPI 3.1, llms.txt, enforces API keys, and provisions keys via Stripe webhook', async () => {
    const kv = new MemoryKv();
    const env: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry Test',
      MONTHLY_PRICE_USD: '29',
      ADMIN_MASTER_KEY: 'admin_secret_123',
      STRIPE_WEBHOOK_SECRET: 'whsec_test_secret',
      RAPIDAPI_PROXY_SECRET: 'rapid_secret_xyz',
      API_KEYS: kv,
    };

    // 1. Landing page HTML
    const homeRes = await worker.fetch(new Request('https://api.example.com/'), env);
    expect(homeRes.status).toBe(200);
    const html = await homeRes.text();
    expect(html).toContain('SignalFoundry Test');
    expect(html).toContain('POST /v1/enrich/domain');

    // 2. OpenAPI + llms.txt
    const openApiRes = await worker.fetch(new Request('https://api.example.com/openapi.json'), env);
    expect(openApiRes.status).toBe(200);
    const spec = (await openApiRes.json()) as { openapi: string };
    expect(spec.openapi).toBe('3.1.0');

    const llmsRes = await worker.fetch(new Request('https://api.example.com/llms.txt'), env);
    expect(llmsRes.status).toBe(200);

    const sitemapRes = await worker.fetch(new Request('https://api.example.com/sitemap.xml'), env);
    expect(sitemapRes.status).toBe(200);
    expect(await sitemapRes.text()).toContain('/use-cases/clay-google-maps-enrichment');

    const robotsRes = await worker.fetch(new Request('https://api.example.com/robots.txt'), env);
    expect(robotsRes.status).toBe(200);
    expect(await robotsRes.text()).toContain('GPTBot');

    const seoRes = await worker.fetch(
      new Request('https://api.example.com/use-cases/builtwith-alternative-for-agencies'),
      env
    );
    expect(seoRes.status).toBe(200);
    expect(await seoRes.text()).toContain('application/ld+json');

    const welcomeRes = await worker.fetch(new Request('https://api.example.com/welcome'), env);
    expect(welcomeRes.status).toBe(200);
    expect(await welcomeRes.text()).toContain('/v1/account/usage');

    // 3. Unauthenticated call without API key or X-Payment-Tx returns HTTP 402 (x402), invalid API key returns 401
    const unauthRes = await worker.fetch(
      new Request('https://api.example.com/v1/enrich/domain', {
        method: 'POST',
        body: JSON.stringify({ domain: 'example.com' }),
      }),
      env
    );
    expect(unauthRes.status).toBe(402);

    const badKeyRes = await worker.fetch(
      new Request('https://api.example.com/v1/enrich/domain', {
        method: 'POST',
        headers: { 'X-API-Key': 'sf_invalid_key' },
        body: JSON.stringify({ domain: 'example.com' }),
      }),
      env
    );
    expect(badKeyRes.status).toBe(401);

    // 4. Stripe checkout.session.completed webhook provisions active subscription key in KV
    const webhookBody = JSON.stringify({
      type: 'checkout.session.completed',
      data: {
        object: {
          subscription: 'sub_999',
          customer_details: { email: 'buyer@agency.io' },
        },
      },
    });
    const ts = Math.floor(Date.now() / 1000);
    const sig = await signStripePayload('whsec_test_secret', ts, webhookBody);

    const whRes = await worker.fetch(
      new Request('https://api.example.com/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': sig },
        body: webhookBody,
      }),
      env
    );
    expect(whRes.status).toBe(200);
    const provisionedKey = await kv.get('sub:sub_999');
    expect(provisionedKey).toMatch(/^sf_live_/);

    // 5. Subscription cancellation revokes key immediately
    const cancelBody = JSON.stringify({
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_999' } },
    });
    const cancelSig = await signStripePayload('whsec_test_secret', ts, cancelBody);
    const cancelRes = await worker.fetch(
      new Request('https://api.example.com/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': cancelSig },
        body: cancelBody,
      }),
      env
    );
    expect(cancelRes.status).toBe(200);
    const revokedRecord = JSON.parse((await kv.get(`key:${provisionedKey}`)) ?? '{}') as {
      active: boolean;
    };
    expect(revokedRecord.active).toBe(false);
  });

  it('verifies Polar Standard Webhooks lifecycle (provision, cycle quota reset, revoke) and /v1/account/usage', async () => {
    const kv = new MemoryKv();
    const rawSecretBytes = new TextEncoder().encode('polar_super_secret_32_bytes_key!');
    const base64Secret = btoa(String.fromCharCode(...rawSecretBytes));
    const polarWebhookSecret = `polar_whs_${base64Secret}`;

    const env: Env = {
      POLAR_WEBHOOK_SECRET: polarWebhookSecret,
      API_KEYS: kv,
    };

    async function sendPolarEvent(payloadObj: unknown): Promise<Response> {
      const body = JSON.stringify(payloadObj);
      const msgId = 'msg_polar_123';
      const ts = String(Math.floor(Date.now() / 1000));
      const cryptoKey = await crypto.subtle.importKey(
        'raw',
        rawSecretBytes,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sigBuf = await crypto.subtle.sign(
        'HMAC',
        cryptoKey,
        new TextEncoder().encode(`${msgId}.${ts}.${body}`)
      );
      const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));

      return worker.fetch(
        new Request('https://api.example.com/webhooks/polar', {
          method: 'POST',
          headers: {
            'webhook-id': msgId,
            'webhook-timestamp': ts,
            'webhook-signature': `v1,${sigB64}`,
          },
          body,
        }),
        env
      );
    }

    const licenseKey = 'polar_lk_test_subscriber_001';

    // 1. Grant created
    const createRes = await sendPolarEvent({
      type: 'benefit_grant.created',
      data: { properties: { key: licenseKey } },
    });
    expect(createRes.status).toBe(200);

    // Simulate 420 used credits this month
    const ym = new Date().toISOString().slice(0, 7);
    await kv.put(`usage:${ym}:${licenseKey}`, '420');

    // 2. Check /v1/account/usage
    const usageRes = await worker.fetch(
      new Request('https://api.example.com/v1/account/usage', {
        headers: { 'X-API-Key': licenseKey },
      }),
      env
    );
    expect(usageRes.status).toBe(200);
    const usage = (await usageRes.json()) as {
      active: boolean;
      usedCredits: number;
      remainingCredits: number;
    };
    expect(usage.active).toBe(true);
    expect(usage.usedCredits).toBe(420);
    expect(usage.remainingCredits).toBe(24580);

    // 3. Renewal cycle resets usage
    const cycleRes = await sendPolarEvent({
      type: 'benefit_grant.cycled',
      data: { properties: { key: licenseKey } },
    });
    expect(cycleRes.status).toBe(200);
    expect(await kv.get(`usage:${ym}:${licenseKey}`)).toBeNull();

    // 4. Revocation disables key
    const revokeRes = await sendPolarEvent({
      type: 'subscription.revoked',
      data: { properties: { key: licenseKey } },
    });
    expect(revokeRes.status).toBe(200);
    const finalRec = JSON.parse((await kv.get(`key:${licenseKey}`)) ?? '{}') as { active: boolean };
    expect(finalRec.active).toBe(false);
  });
});

describe('Product #4: AI-Search (GEO) & llms.txt Auditor', () => {
  it('parses AI crawler robots.txt policies, audits missing llms.txt, and generates a spec-compliant draft', () => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>BrightSmile Dental — Family Dentistry</title>
        <meta name="description" content="Modern cosmetic and family dentistry in Denver, CO.">
        <meta property="og:title" content="BrightSmile Dental">
        <meta property="og:description" content="Modern dentistry">
        <link rel="canonical" href="https://brightsmiledental.com/">
        <script type="application/ld+json">{"@type":"Dentist","name":"BrightSmile Dental"}</script>
      </head>
      <body>
        <a href="/services">Dental Services</a>
        <a href="/pricing">Membership Plans</a>
        <a href="/contact">Book Appointment</a>
      </body>
      </html>
    `;
    const robotsTxt = `
      User-agent: GPTBot
      Disallow: /

      User-agent: PerplexityBot
      Allow: /
    `;

    const audit = evaluateAiReadiness({
      domain: 'brightsmiledental.com',
      finalUrl: 'https://brightsmiledental.com/',
      httpStatus: 200,
      html,
      robotsTxt,
      llmsTxtBody: null,
      llmsFullTxtExists: false,
      sitemapXmlBody: null,
      generateDraft: true,
    });

    expect(audit.aiCrawlers.GPTBot).toBe('disallowed');
    expect(audit.aiCrawlers.PerplexityBot).toBe('allowed');
    expect(audit.llmsTxt.exists).toBe(false);
    expect(audit.jsonLdTypes).toContain('Dentist');
    expect(audit.suggestedLlmsTxt).toContain('# BrightSmile Dental');
    expect(audit.suggestedLlmsTxt).toContain('https://brightsmiledental.com/pricing');
    expect(audit.agencyPitchAngles.length).toBeGreaterThan(0);
  });
});

describe('Crypto Checkout: Solana Pay Deep Links & QR Codes', () => {
  it('renders /crypto-checkout with 1 USDC and 29 USDC Solana Pay URIs and inline QR SVGs', async () => {
    const req = new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout');
    const env: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
    };
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain(
      'solana:FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX?amount=1&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&label=SignalFoundry%20API&message=1000%20API%20Credits'
    );
    expect(html).toContain(
      'solana:FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX?amount=29&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&label=SignalFoundry%20API&message=25000%20API%20Credits'
    );
    expect(html).toContain('aria-label="Solana Pay QR Code for 1 USDC Starter Pack"');
    expect(html).toContain('aria-label="Solana Pay QR Code for 29 USDC Pro Pack"');
    expect((html.match(/<svg /g) ?? []).length).toBe(2);
  });
});

describe('x402 Agent Micropayments (HTTP 402 & /.well-known/x402.json)', () => {
  it('serves /.well-known/x402.json advertising all 6 paid endpoints, Solana USDC & prepaid packs', async () => {
    const env: Env = { PUBLIC_BRAND_NAME: 'SignalFoundry API' };
    const res = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/.well-known/x402.json'),
      env
    );
    expect(res.status).toBe(200);
    const manifest = (await res.json()) as {
      x402Version: number;
      network: string;
      asset: string;
      payTo: string;
      pricePerCallUsdc: string;
      maxAmountRequired: string;
      checkoutUrl: string;
      verifyEndpoint: string;
      endpoints: Array<{ path: string; accepts: Array<{ maxAmountRequired: string; payTo: string }> }>;
    };

    expect(manifest.x402Version).toBe(1);
    expect(manifest.network).toBe('solana-mainnet');
    expect(manifest.asset).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
    expect(manifest.payTo).toBe('FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX');
    expect(manifest.pricePerCallUsdc).toBe('0.005');
    expect(manifest.maxAmountRequired).toBe('5000');
    expect(manifest.checkoutUrl).toContain('/crypto-checkout');
    expect(manifest.verifyEndpoint).toContain('/v1/billing/crypto/verify');
    expect(manifest.endpoints).toHaveLength(6);
    expect(manifest.endpoints.map((e) => e.path)).toEqual([
      '/v1/enrich/domain',
      '/v1/signals/hiring',
      '/v1/monitor/pricing',
      '/v1/audit/ai-readiness',
      '/v1/audit/compliance',
      '/v1/validate/email',
    ]);
  });

  it('returns x402-compatible HTTP 402 Payment Required on unauthenticated /v1/* calls and blocks replayed X-Payment-Tx', async () => {
    const kv = new MemoryKv();
    const env: Env = { PUBLIC_BRAND_NAME: 'SignalFoundry API', API_KEYS: kv };

    const res = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/email/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'founder@stripe.com' }),
      }),
      env
    );
    expect(res.status).toBe(402);

    const payload = (await res.json()) as {
      x402Version: number;
      checkoutUrl: string;
      accepts: Array<{
        scheme: string;
        network: string;
        maxAmountRequired: string;
        asset: string;
        payTo: string;
        resource: string;
        description: string;
      }>;
    };

    expect(payload.x402Version).toBe(1);
    expect(payload.checkoutUrl).toBe('/crypto-checkout');
    expect(payload.accepts).toHaveLength(1);
    expect(payload.accepts[0]).toMatchObject({
      scheme: 'exact',
      network: 'solana-mainnet',
      maxAmountRequired: '5000',
      asset: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      payTo: 'FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX',
      resource: '/v1/email/validate',
    });
    expect(payload.accepts[0].description.length).toBeGreaterThan(10);

    // Replay protection check for X-Payment-Tx
    const usedSig = '5'.repeat(88);
    await kv.put(`x402tx:${usedSig}`, JSON.stringify({ paidUsdc: 0.005 }));
    const replayRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/validate/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Payment-Tx': usedSig,
        },
        body: JSON.stringify({ email: 'founder@stripe.com' }),
      }),
      env
    );
    expect(replayRes.status).toBe(409);

    // /llms.txt documents x402 + X-Payment-Tx + $1 USDC Starter Pack
    const llmsRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/llms.txt'),
      env
    );
    expect(llmsRes.status).toBe(200);
    const llmsTxt = await llmsRes.text();
    expect(llmsTxt).toContain('X-Payment-Tx');
    expect(llmsTxt).toContain('/.well-known/x402.json');
    expect(llmsTxt).toContain('Starter Pack ($1 USDC)');
  });

  it('serves /kits storefront with 3 kits + Solana Pay QR SVGs, validates /v1/kits/verify, and streams .zip on /v1/kits/download/:token', async () => {
    const kv = new MemoryKv();
    const env: Env = { PUBLIC_BRAND_NAME: 'SignalFoundry API', API_KEYS: kv };

    // 1. Storefront HTML
    const kitsRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/kits'),
      env
    );
    expect(kitsRes.status).toBe(200);
    const html = await kitsRes.text();
    expect(html).toContain('CCXT ATR Crypto Bot Kit');
    expect(html).toContain('x402 Solana Paywall Worker Kit');
    expect(html).toContain('B2B Enrichment &amp; Signal Intelligence MCP Kit');
    expect(html).toContain('amount=9&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&label=SignalFoundry');
    expect(html).toContain('amount=15&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&label=SignalFoundry');
    expect(html).toContain('amount=19&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&label=SignalFoundry');
    expect((html.match(/<svg /g) ?? []).length).toBe(3);

    // 2. Invalid signature returns 400
    const badSigRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/kits/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kitId: 'x402-solana-paywall', signature: 'not-a-valid-sig' }),
      }),
      env
    );
    expect(badSigRes.status).toBe(400);

    // 3. Replay protection returns 409
    const usedSig = '4'.repeat(88);
    await kv.put(`kit_tx:${usedSig}`, JSON.stringify({ kitId: 'x402-solana-paywall', paidUsdc: 15 }));
    const replayRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/kits/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kitId: 'x402-solana-paywall', signature: usedSig }),
      }),
      env
    );
    expect(replayRes.status).toBe(409);

    // 4. Download endpoint rejects invalid token and streams zip for valid token
    const missingRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/kits/download/deadbeef'),
      env
    );
    expect(missingRes.status).toBe(404);

    const validToken = 'a'.repeat(48);
    const fakeZipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    await kv.put(`kit_dl:${validToken}`, 'x402-solana-paywall');
    kv.putBlob('kit_blob:x402-solana-paywall', fakeZipBytes);

    const dlRes = await worker.fetch(
      new Request(`https://signal-suite-api.signalfoundry-labs.workers.dev/v1/kits/download/${validToken}`),
      env
    );
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers.get('Content-Type')).toBe('application/zip');
    expect(dlRes.headers.get('Content-Disposition')).toBe(
      'attachment; filename="x402-solana-paywall-worker-kit.zip"'
    );
    const downloaded = new Uint8Array(await dlRes.arrayBuffer());
    expect(Array.from(downloaded)).toEqual(Array.from(fakeZipBytes));
  });
});

describe('Conversion Funnel: Zero-Signup Live Demo & Card Checkout', () => {
  it('validates domain input, enforces 3/day demo_rl:<ip>:<YYYY-MM-DD> rate limit, and renders live demo + card CTA on / and /crypto-checkout', async () => {
    const kv = new MemoryKv();
    const env: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
      POLAR_CHECKOUT_URL: 'https://buy.polar.sh/polar_cl_example',
      API_KEYS: kv,
    };

    // 1. Missing domain returns 400 and does not consume quota
    const missingRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/demo/inspect', {
        headers: { 'cf-connecting-ip': '203.0.113.10' },
      }),
      env
    );
    expect(missingRes.status).toBe(400);

    // 2. SSRF/private host returns 400 and does not consume quota
    const ssrfRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/demo/inspect?domain=127.0.0.1', {
        headers: { 'cf-connecting-ip': '203.0.113.10' },
      }),
      env
    );
    expect(ssrfRes.status).toBe(400);

    // 3. Pre-fill 3 daily demo calls in KV using demo_rl:<ip>:<YYYY-MM-DD> and confirm 4th returns 429
    const today = new Date().toISOString().slice(0, 10);
    const rlKey = `demo_rl:203.0.113.10:${today}`;
    expect(await kv.get(rlKey)).toBeNull();
    await kv.put(rlKey, '3');

    const limitedRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/demo/inspect?domain=stripe.com', {
        headers: { 'cf-connecting-ip': '203.0.113.10' },
      }),
      env
    );
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get('X-Demo-Remaining')).toBe('0');
    const limitedJson = (await limitedRes.json()) as {
      error: string;
      upgrade: { solanaUsdcUrl: string; cardCheckoutUrl: string };
    };
    expect(limitedJson.error).toContain('3/day');
    expect(limitedJson.upgrade.solanaUsdcUrl).toContain('/crypto-checkout');
    expect(limitedJson.upgrade.cardCheckoutUrl).toBe('https://buy.polar.sh/polar_cl_example');

    // 4. Landing page / includes pre-populated live demo + Exact Fields table + strictly 2 hero CTAs + direct Polar.sh Pro CTA + verifiable proof
    const homeRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/'),
      env
    );
    expect(homeRes.status).toBe(200);
    const homeHtml = await homeRes.text();
    expect(homeHtml).toContain('Try It Live — Free (No Signup)');
    expect(homeHtml).toContain('/v1/demo/inspect');
    expect(homeHtml).toContain('aspmx.l.google.com');
    expect(homeHtml).toContain('Exact Fields Extracted (Every Call)');
    expect(homeHtml).toContain('Get Free API Key (25 Live Calls)');
    expect(homeHtml).toContain('Start Pro — $29/mo (25k calls)');
    expect(homeHtml).toContain('Generate Free 25-Call Key');
    expect(homeHtml).toContain('https://buy.polar.sh/polar_cl_example');
    expect(homeHtml).toContain('Open-Source MIT (GitHub)');
    expect(homeHtml).toContain('5 Live Actors on Apify Store');
    expect(homeHtml).toContain('https://apify.com/signalfoundry-labs');
    expect(homeHtml).toContain('Live Edge Health (/health)');
    expect(homeHtml).toContain('Secure Card Billing (Polar.sh / Stripe)');
    expect(homeHtml).toContain('7-Day Refund Guarantee');
    expect(homeHtml).toContain('support@signalfoundry.dev');
    expect(homeHtml).toContain('Autonomous Agent / Crypto Billing ($1 USDC)');
    expect(homeHtml).not.toContain('no card/KYC');
    expect(homeHtml).not.toContain('Zero Card / KYC');
    expect(homeHtml).not.toContain('Glama B-Rated');
    expect(homeHtml).not.toContain('Glama B-rated');

    // 5. /crypto-checkout puts centered B2B Card Checkout first + verifiable proof + collapses Solana QR SVGs into <details>
    const starterEnv: Env = {
      ...env,
      POLAR_STARTER_CHECKOUT_URL: 'https://buy.polar.sh/polar_cl_starter5',
      POLAR_STARTER_PRICE_USD: '5',
    };
    const checkoutRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout'),
      starterEnv
    );
    expect(checkoutRes.status).toBe(200);
    const checkoutHtml = await checkoutRes.text();
    expect(checkoutHtml).not.toContain('checkout-demo-domain');
    expect(checkoutHtml).toContain('https://buy.polar.sh/polar_cl_starter5');
    expect(checkoutHtml).toContain('Unlock with Card — $5 (One-Time)');
    expect(checkoutHtml).toContain('Secure Card Billing (Polar.sh / Stripe)');
    expect(checkoutHtml).toContain('7-Day Refund Guarantee');
    expect(checkoutHtml).toContain('Open-Source MIT (GitHub)');
    expect(checkoutHtml).toContain('5 Live Actors on Apify Store');
    expect(checkoutHtml).toContain('Live Edge Health (/health)');
    expect(checkoutHtml).toContain('support@signalfoundry.dev');
    expect(checkoutHtml).toContain('Get 25 free API calls');
    expect(checkoutHtml).toContain('<details class="crypto-disclosure" id="pay-tiers">');
    expect(checkoutHtml.indexOf('id="polar-card-checkout"')).toBeLessThan(
      checkoutHtml.indexOf('id="solana-pay-starter"')
    );
    expect((checkoutHtml.match(/<svg /g) ?? []).length).toBe(2);
  });

  it('issues a working 25-credit trial key on POST /v1/trial/issue and blocks repeat IP with 429', async () => {
    const kv = new MemoryKv();
    const env: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
      POLAR_CHECKOUT_URL: 'https://buy.polar.sh/polar_cl_example',
      API_KEYS: kv,
    };

    // 1. First request from IP issues a real sf_trial_ key with 25 credits
    const issueRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/trial/issue', {
        method: 'POST',
        headers: { 'cf-connecting-ip': '198.51.100.42' },
      }),
      env
    );
    expect(issueRes.status).toBe(200);
    const issued = (await issueRes.json()) as {
      status: string;
      apiKey: string;
      tier: string;
      trial: boolean;
      credits: number;
      headerUsage: string;
      curlExample: string;
    };
    expect(issued.status).toBe('ok');
    expect(issued.apiKey).toMatch(/^sf_trial_[0-9a-f]{48}$/);
    expect(issued.tier).toBe('trial');
    expect(issued.trial).toBe(true);
    expect(issued.credits).toBe(25);
    expect(issued.headerUsage).toBe(`Authorization: Bearer ${issued.apiKey}`);
    expect(issued.curlExample).toContain(issued.apiKey);

    // 2. Stored KV record has trial: true and tier: 'trial', and rate-limit key trial_rl:<ip> is set
    const storedRaw = await kv.get(`key:${issued.apiKey}`);
    expect(storedRaw).not.toBeNull();
    const stored = JSON.parse(storedRaw!) as {
      active: boolean;
      source: string;
      tier: string;
      trial: boolean;
      monthlyQuota: number;
    };
    expect(stored).toMatchObject({
      active: true,
      source: 'trial',
      tier: 'trial',
      trial: true,
      monthlyQuota: 25,
    });
    expect(await kv.get('trial_rl:198.51.100.42')).toBe(issued.apiKey);

    // 3. Issued key authenticates on /v1/account/usage
    const usageRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/account/usage', {
        headers: { Authorization: `Bearer ${issued.apiKey}` },
      }),
      env
    );
    expect(usageRes.status).toBe(200);
    const usage = (await usageRes.json()) as {
      active: boolean;
      source: string;
      monthlyQuota: number;
      remainingCredits: number;
    };
    expect(usage).toMatchObject({
      active: true,
      source: 'trial',
      monthlyQuota: 25,
      remainingCredits: 25,
    });

    // 4. Repeat request from same IP returns 429
    const repeatRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/trial/issue', {
        method: 'POST',
        headers: { 'cf-connecting-ip': '198.51.100.42' },
      }),
      env
    );
    expect(repeatRes.status).toBe(429);
    const repeatJson = (await repeatRes.json()) as { error: string; retryAfterDays: number };
    expect(repeatJson.error).toContain('already been issued');
    expect(repeatJson.retryAfterDays).toBe(30);

    // 5. Different IP can still claim its own trial key
    const otherIpRes = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/trial/issue', {
        method: 'POST',
        headers: { 'cf-connecting-ip': '198.51.100.99' },
      }),
      env
    );
    expect(otherIpRes.status).toBe(200);
  });
});

describe('RapidAPI Marketplace Proxy Secret Auth', () => {
  it('verifies constant-time timingSafeEqual for matching, mismatched, and UTF-8 inputs', () => {
    expect(timingSafeEqual('rapid_secret_abc123', 'rapid_secret_abc123')).toBe(true);
    expect(timingSafeEqual('rapid_secret_abc123', 'rapid_secret_abc124')).toBe(false);
    expect(timingSafeEqual('short', 'longer_secret')).toBe(false);
    expect(timingSafeEqual('', '')).toBe(true);
    expect(timingSafeEqual('secrèt-🔑', 'secrèt-🔑')).toBe(true);
    expect(timingSafeEqual('secrèt-🔑', 'secrèt-🔒')).toBe(false);
  });

  it('authenticates valid X-RapidAPI-Proxy-Secret, tags rapidapi source/headers, and bypasses KV credit deduction', async () => {
    const kv = new MemoryKv();
    const env: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
      RAPIDAPI_PROXY_SECRET: 'rapi_proxy_secret_prod_999',
      API_KEYS: kv,
    };

    const authReq = new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/validate/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Proxy-Secret': 'rapi_proxy_secret_prod_999',
        'X-RapidAPI-User': 'rapid_buyer_42',
        'X-RapidAPI-Subscription': 'PRO',
      },
      body: JSON.stringify({ email: 'not-an-email' }),
    });

    const authResult = await authenticateRequest(authReq, env, 1);
    expect(authResult).toEqual({
      authorized: true,
      source: 'rapidapi',
      rapidApiUser: 'rapid_buyer_42',
      rapidApiSubscription: 'PRO',
    });

    const res = await worker.fetch(authReq, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Auth-Source')).toBe('rapidapi');
    expect(res.headers.get('X-RapidAPI-User')).toBe('rapid_buyer_42');
    expect(res.headers.get('X-RapidAPI-Subscription')).toBe('PRO');
    expect(res.headers.get('X-RateLimit-Remaining')).toBeNull();
  });

  it('rejects wrong X-RapidAPI-Proxy-Secret with HTTP 401', async () => {
    const env: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
      RAPIDAPI_PROXY_SECRET: 'rapi_proxy_secret_prod_999',
    };

    const res = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/validate/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RapidAPI-Proxy-Secret': 'wrong_secret_value',
        },
        body: JSON.stringify({ email: 'alex@stripe.com' }),
      }),
      env
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: string };
    expect(body.error).toContain('Invalid X-RapidAPI-Proxy-Secret');
  });

  it('fails closed with HTTP 401 when RAPIDAPI_PROXY_SECRET is unset or empty', async () => {
    const unsetEnv: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
    };
    const emptyEnv: Env = {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
      RAPIDAPI_PROXY_SECRET: '   ',
    };

    const resUnset = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/validate/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RapidAPI-Proxy-Secret': 'any_secret_header',
        },
        body: JSON.stringify({ email: 'alex@stripe.com' }),
      }),
      unsetEnv
    );
    expect(resUnset.status).toBe(401);

    const resEmpty = await worker.fetch(
      new Request('https://signal-suite-api.signalfoundry-labs.workers.dev/v1/validate/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RapidAPI-Proxy-Secret': '',
        },
        body: JSON.stringify({ email: 'alex@stripe.com' }),
      }),
      emptyEnv
    );
    expect(resEmpty.status).toBe(401);
  });
});
