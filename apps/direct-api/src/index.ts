import {
  analyzePricingPage,
  auditAiSearchReadiness,
  auditCompanyCompliance,
  diffPricingSnapshots,
  enrichSmbDomain,
  fetchCompanyHiringSignals,
  mapConcurrent,
  normalizeUrl,
  validateEmail,
  type PricingPageSnapshot,
} from '@signal-suite/core';
import {
  authenticateRequest,
  checkDailyDemoRateLimit,
  checkDemoIpRateLimit,
  extractBearerOrHeaderKey,
  handleStripeWebhook,
  handleTrialKeyIssue,
  resolveCardCheckout,
  verifyRapidApiProxySecret,
  type Env,
} from './auth-billing.js';
import { handleAccountUsage, handlePolarWebhook } from './polar-webhook.js';
import {
  buildX402Manifest,
  buildX402PaymentRequiredBody,
  handleSolanaUsdcVerify,
  renderCryptoCheckoutHtml,
  verifyX402PaymentTx,
} from './crypto-billing.js';
import {
  handleKitDownload,
  handleKitVerify,
  renderKitsStoreHtml,
} from './kits-store.js';
import {
  handleVerifyAuditFixPack,
  renderAuditStorePage,
} from './audit-store.js';
import { renderLandingHtml } from './landing.js';
import { buildLlmsTxt, buildOpenApiSpec } from './openapi.js';
import {
  buildRobotsTxt,
  buildSitemapXml,
  renderUseCasePageHtml,
  renderWelcomePageHtml,
} from './seo-pages.js';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, X-API-Key, X-RapidAPI-Proxy-Secret, X-RapidAPI-User, X-RapidAPI-Subscription, X-Payment-Tx, X-Payment',
};

function hasAnyAuthOrPayment(req: Request, env: Env): boolean {
  if (verifyRapidApiProxySecret(req, env)) return true;
  if (extractBearerOrHeaderKey(req)) return true;
  if (req.headers.get('x-payment-tx')?.trim()) return true;
  return false;
}

type PaidAuthOutcome =
  | { ok: true; extraHeaders: Record<string, string> }
  | { ok: false; response: Response };

async function authorizePaidRequest(
  req: Request,
  env: Env,
  pathname: string,
  description: string,
  unitsCost = 1
): Promise<PaidAuthOutcome> {
  const hasRapidApiHeader = req.headers.get('x-rapidapi-proxy-secret') !== null;
  const hasApiKey = Boolean(extractBearerOrHeaderKey(req));

  if (hasRapidApiHeader || hasApiKey) {
    const auth = await authenticateRequest(req, env, unitsCost);
    if (!auth.authorized) {
      return { ok: false, response: jsonResponse({ error: auth.reason }, 401) };
    }
    const extraHeaders: Record<string, string> = {};
    if (auth.remainingQuota !== undefined) {
      extraHeaders['X-RateLimit-Remaining'] = String(auth.remainingQuota);
    }
    if (auth.source === 'rapidapi') {
      extraHeaders['X-Auth-Source'] = 'rapidapi';
      if (auth.rapidApiUser) {
        extraHeaders['X-RapidAPI-User'] = auth.rapidApiUser;
      }
      if (auth.rapidApiSubscription) {
        extraHeaders['X-RapidAPI-Subscription'] = auth.rapidApiSubscription;
      }
    }
    return { ok: true, extraHeaders };
  }

  const paymentTx = req.headers.get('x-payment-tx')?.trim();
  if (paymentTx) {
    const payment = await verifyX402PaymentTx(paymentTx, env, unitsCost);
    if (!payment.valid) {
      if (payment.status === 402) {
        return {
          ok: false,
          response: jsonResponse(
            {
              ...buildX402PaymentRequiredBody(env, pathname, description, unitsCost),
              error: payment.error,
              ...(payment.detectedUsdc !== undefined ? { detectedUsdc: payment.detectedUsdc } : {}),
            },
            402
          ),
        };
      }
      return { ok: false, response: jsonResponse({ error: payment.error }, payment.status) };
    }
    return {
      ok: true,
      extraHeaders: {
        'X-Payment-Verified': 'true',
        'X-Payment-Tx': payment.txSignature,
        'X-Payment-Amount-USDC': String(payment.paidUsdc),
      },
    };
  }

  return {
    ok: false,
    response: jsonResponse(
      buildX402PaymentRequiredBody(env, pathname, description, unitsCost),
      402
    ),
  };
}

function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(req.url);
    const brandName = env.PUBLIC_BRAND_NAME || 'SignalFoundry API';
    const priceUsd = env.MONTHLY_PRICE_USD || '29';

    if (req.method === 'GET' && url.pathname === '/') {
      return new Response(renderLandingHtml(env, url.origin), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (req.method === 'GET' && url.pathname === '/health') {
      return jsonResponse({ status: 'ok', service: brandName, timestamp: new Date().toISOString() });
    }

    if (req.method === 'GET' && url.pathname === '/openapi.json') {
      return jsonResponse(buildOpenApiSpec(url.origin, brandName));
    }

    if (req.method === 'GET' && url.pathname === '/.well-known/x402.json') {
      return jsonResponse(buildX402Manifest(env, url.origin));
    }

    if (req.method === 'GET' && url.pathname === '/llms.txt') {
      return new Response(buildLlmsTxt(url.origin, brandName, priceUsd), {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CORS_HEADERS },
      });
    }

    if (req.method === 'GET' && url.pathname === '/robots.txt') {
      return new Response(buildRobotsTxt(url.origin), {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CORS_HEADERS },
      });
    }

    if (req.method === 'GET' && url.pathname === '/sitemap.xml') {
      return new Response(buildSitemapXml(url.origin), {
        status: 200,
        headers: { 'Content-Type': 'application/xml; charset=utf-8', ...CORS_HEADERS },
      });
    }

    if (req.method === 'GET' && url.pathname === '/welcome') {
      return new Response(renderWelcomePageHtml(env, url.origin), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (req.method === 'GET' && url.pathname.startsWith('/use-cases/')) {
      const slug = url.pathname.slice('/use-cases/'.length).replace(/\/+$/, '');
      const pageHtml = renderUseCasePageHtml(slug, env, url.origin);
      if (pageHtml) {
        return new Response(pageHtml, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
    }

    if (req.method === 'POST' && url.pathname === '/webhooks/stripe') {
      return handleStripeWebhook(req, env);
    }

    if (req.method === 'POST' && url.pathname === '/webhooks/polar') {
      return handlePolarWebhook(req, env);
    }

    if (req.method === 'GET' && url.pathname === '/crypto-checkout') {
      return new Response(renderCryptoCheckoutHtml(env, url.origin), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (req.method === 'POST' && url.pathname === '/v1/billing/crypto/verify') {
      return handleSolanaUsdcVerify(req, env);
    }

    if (req.method === 'GET' && url.pathname === '/kits') {
      return new Response(renderKitsStoreHtml(env, url.origin), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (req.method === 'GET' && url.pathname === '/audit') {
      const html = await renderAuditStorePage(url.origin, env, url.searchParams.get('domain'));
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    if (req.method === 'POST' && url.pathname === '/v1/audit/fix-pack/verify') {
      return handleVerifyAuditFixPack(req, env);
    }

    if (req.method === 'POST' && url.pathname === '/v1/kits/verify') {
      return handleKitVerify(req, env, url.origin);
    }

    if (req.method === 'GET' && url.pathname.startsWith('/v1/kits/download/')) {
      const token = url.pathname.slice('/v1/kits/download/'.length);
      return handleKitDownload(token, env);
    }

    if (req.method === 'GET' && url.pathname === '/v1/account/usage') {
      return handleAccountUsage(req, env);
    }

    if (req.method === 'POST' && url.pathname === '/v1/trial/issue') {
      return handleTrialKeyIssue(req, env, url.origin);
    }

    // Zero-signup live domain inspector (3 free calls/day per IP, KV demo_rl:<ip>:<YYYY-MM-DD>)
    if ((req.method === 'GET' || req.method === 'POST') && url.pathname === '/v1/demo/inspect') {
      let rawDomain: string | null | undefined = url.searchParams.get('domain');
      if (!rawDomain && req.method === 'POST') {
        const body = (await safeJson(req)) as { domain?: string };
        rawDomain = body?.domain;
      }
      if (!rawDomain || typeof rawDomain !== 'string' || !rawDomain.trim()) {
        return jsonResponse(
          { error: 'Provide a domain via ?domain=stripe.com or JSON body { "domain": "stripe.com" }.' },
          400
        );
      }

      let normalized: URL;
      try {
        normalized = normalizeUrl(rawDomain.trim());
      } catch (err: unknown) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Invalid or disallowed domain.' },
          400
        );
      }

      const cardCheckout = resolveCardCheckout(env);
      const rate = await checkDailyDemoRateLimit(req, env.API_KEYS, 3);
      if (!rate.allowed) {
        return jsonResponse(
          {
            error:
              'Daily free demo limit reached (3/day). Unlock 1,000 live calls for $1 USDC or instant Card checkout.',
            demo: { remainingToday: 0, dailyLimit: rate.limit },
            upgrade: {
              solanaUsdcUrl: `${url.origin}/crypto-checkout`,
              cardCheckoutUrl: cardCheckout.url,
              cardLabel: cardCheckout.label,
            },
          },
          429,
          { 'X-Demo-Remaining': '0', 'X-Demo-Limit': String(rate.limit) }
        );
      }

      const startedAt = Date.now();
      const hostname = normalized.hostname.replace(/^www\./i, '');
      const [enrichSettled, mxSettled, geoSettled] = await Promise.allSettled([
        enrichSmbDomain(hostname, { maxInternalPages: 0, checkLlmsTxt: false, timeoutMs: 4_500 }),
        validateEmail(`hello@${hostname}`),
        auditAiSearchReadiness(hostname, { generateDraft: false, timeoutMs: 4_500 }),
      ]);

      const enrichment =
        enrichSettled.status === 'fulfilled'
          ? {
              reachable: enrichSettled.value.reachable,
              httpStatus: enrichSettled.value.httpStatus,
              title: enrichSettled.value.title,
              adPixels: enrichSettled.value.adPixels,
              techStack: enrichSettled.value.techStack,
              emails: enrichSettled.value.emails,
              phones: enrichSettled.value.phones,
              socials: enrichSettled.value.socials,
              salesSignals: enrichSettled.value.salesSignals,
            }
          : { reachable: false, error: 'Enrichment probe timed out' };

      const mx =
        mxSettled.status === 'fulfilled'
          ? {
              deliverability: mxSettled.value.deliverability,
              qualityScore: mxSettled.value.qualityScore,
              hasMxRecords: mxSettled.value.isMxFound.value,
              mxRecords: mxSettled.value.mxRecords,
              isDisposable: mxSettled.value.isDisposableEmail.value,
              isFreeProvider: mxSettled.value.isFreeEmail.value,
            }
          : { hasMxRecords: false, error: 'MX lookup unavailable' };

      const geo =
        geoSettled.status === 'fulfilled'
          ? {
              aiReadinessScore: geoSettled.value.aiReadinessScore,
              llmsTxtExists: geoSettled.value.llmsTxt.exists,
              llmsFullTxtExists: geoSettled.value.llmsFullTxtExists,
              hasSitemapXml: geoSettled.value.hasSitemapXml,
              aiCrawlers: geoSettled.value.aiCrawlers,
              jsonLdTypes: geoSettled.value.jsonLdTypes,
            }
          : { error: 'GEO audit timed out' };

      return jsonResponse(
        {
          domain: hostname,
          latencyMs: Date.now() - startedAt,
          demo: {
            remainingToday: rate.remaining,
            dailyLimit: rate.limit,
          },
          enrichment,
          mx,
          geo,
          upgrade: {
            offer: 'Unlock 1,000 API calls for $1 USDC (Solana Pay) or instant Card checkout',
            solanaUsdcUrl: `${url.origin}/crypto-checkout`,
            cardCheckoutUrl: cardCheckout.url,
            cardLabel: cardCheckout.label,
          },
        },
        200,
        {
          'X-Demo-Remaining': String(rate.remaining),
          'X-Demo-Limit': String(rate.limit),
        }
      );
    }

    // Live rate-limited demo endpoint for landing page conversion
    if (req.method === 'POST' && url.pathname === '/v1/demo/enrich') {
      const rate = await checkDemoIpRateLimit(req, env.API_KEYS);
      if (!rate.allowed) {
        return jsonResponse(
          {
            error: 'Free sandbox hourly limit reached (5/hr). Subscribe for 25,000 monthly credits.',
          },
          429
        );
      }
      const body = (await safeJson(req)) as { domain?: string };
      if (!body?.domain || typeof body.domain !== 'string') {
        return jsonResponse({ error: 'Provide { "domain": "example.com" }' }, 400);
      }
      const result = await enrichSmbDomain(body.domain, { maxInternalPages: 1, timeoutMs: 8_000 });
      return jsonResponse({ demoRemainingThisHour: rate.remaining, result });
    }

    // Live rate-limited demo endpoint for email validation
    if ((req.method === 'POST' || req.method === 'GET') && url.pathname === '/v1/demo/validate-email') {
      const rate = await checkDemoIpRateLimit(req, env.API_KEYS);
      if (!rate.allowed) {
        return jsonResponse(
          {
            error: 'Free sandbox hourly limit reached (5/hr). Subscribe for 25,000 monthly credits.',
          },
          429
        );
      }
      let targetEmail: string | null | undefined = url.searchParams.get('email');
      if (!targetEmail && req.method === 'POST') {
        const body = (await safeJson(req)) as { email?: string };
        targetEmail = body?.email;
      }
      if (!targetEmail || typeof targetEmail !== 'string') {
        return jsonResponse({ error: 'Provide email via query param ?email=... or JSON body { "email": "..." }' }, 400);
      }
      const result = await validateEmail(targetEmail);
      return jsonResponse({ demoRemainingThisHour: rate.remaining, result });
    }

    // Paid Endpoint #1: SMB Lead Signal Enricher
    if (req.method === 'POST' && url.pathname === '/v1/enrich/domain') {
      const desc =
        'Enrich SMB domain(s) with ad pixels, vertical booking/POS stack, contacts & cold-email pitch angles';
      const body = (await safeJson(req)) as {
        domain?: string;
        domains?: string[];
        maxInternalPages?: number;
      };
      const targets = Array.isArray(body?.domains)
        ? body.domains.slice(0, 10)
        : typeof body?.domain === 'string'
          ? [body.domain]
          : [];

      if (targets.length === 0) {
        if (!hasAnyAuthOrPayment(req, env)) {
          return jsonResponse(buildX402PaymentRequiredBody(env, url.pathname, desc, 1), 402);
        }
        return jsonResponse(
          { error: 'Provide "domain" (string) or "domains" (string[], max 10).' },
          400
        );
      }

      const auth = await authorizePaidRequest(req, env, url.pathname, desc, targets.length);
      if (!auth.ok) {
        return auth.response;
      }

      const maxInternalPages = Math.min(Math.max(Number(body?.maxInternalPages ?? 2), 0), 4);
      const results = await mapConcurrent(targets, 5, (d) =>
        enrichSmbDomain(d, { maxInternalPages })
      );

      return jsonResponse(
        Array.isArray(body?.domains) ? { count: results.length, results } : results[0],
        200,
        auth.extraHeaders
      );
    }

    // Paid Endpoint #2: Multi-ATS Tech & Hiring Intent Signals
    if (req.method === 'POST' && url.pathname === '/v1/signals/hiring') {
      const desc =
        'Extract live tech stack, salary bands & buying intent signals from Greenhouse, Lever, Ashby, or Workable';
      const auth = await authorizePaidRequest(req, env, url.pathname, desc, 1);
      if (!auth.ok) {
        return auth.response;
      }

      const body = (await safeJson(req)) as {
        target?: string;
        keywords?: string[];
        techFilter?: string[];
        postedWithinDays?: number;
        remoteOnly?: boolean;
      };

      if (!body?.target || typeof body.target !== 'string') {
        return jsonResponse(
          { error: 'Provide "target" (e.g., "ashby:linear" or Greenhouse/Lever/Ashby/Workable URL).' },
          400
        );
      }

      const summary = await fetchCompanyHiringSignals(body.target, {
        keywords: body.keywords,
        techFilter: body.techFilter,
        postedWithinDays: body.postedWithinDays,
        remoteOnly: Boolean(body.remoteOnly),
      });

      return jsonResponse(summary, 200, auth.extraHeaders);
    }

    // Paid Endpoint #3: SaaS Pricing Extractor & Diff Monitor
    if (req.method === 'POST' && url.pathname === '/v1/monitor/pricing') {
      const desc =
        'Extract SaaS pricing tiers and compute plan-level diffs against saved or supplied snapshots';
      const auth = await authorizePaidRequest(req, env, url.pathname, desc, 1);
      if (!auth.ok) {
        return auth.response;
      }

      const body = (await safeJson(req)) as {
        url?: string;
        previousSnapshot?: PricingPageSnapshot;
      };
      if (!body?.url || typeof body.url !== 'string') {
        return jsonResponse({ error: 'Provide "url" (e.g., "https://linear.app/pricing").' }, 400);
      }

      const current = await analyzePricingPage(body.url);
      let previous: PricingPageSnapshot | null = body.previousSnapshot ?? null;
      const snapshotKey = `snap:${current.domain}`;

      if (!previous && env.PRICING_SNAPSHOTS && current.reachable) {
        const stored = await env.PRICING_SNAPSHOTS.get(snapshotKey);
        if (stored) previous = JSON.parse(stored) as PricingPageSnapshot;
      }

      const report = diffPricingSnapshots(previous, current);

      if (env.PRICING_SNAPSHOTS && current.reachable) {
        await env.PRICING_SNAPSHOTS.put(snapshotKey, JSON.stringify(current));
      }

      return jsonResponse(report, 200, auth.extraHeaders);
    }

    // Paid Endpoint #4: AI-Search (GEO) & llms.txt Auditor + Draft Generator
    if (req.method === 'POST' && url.pathname === '/v1/audit/ai-readiness') {
      const desc =
        'Audit domain(s) for AI-search (GEO) readiness, AI crawler robots.txt rules, llms.txt & auto-generate suggested llms.txt';
      const body = (await safeJson(req)) as {
        url?: string;
        urls?: string[];
        generateDraft?: boolean;
      };
      const targets = Array.isArray(body?.urls)
        ? body.urls.slice(0, 10)
        : typeof body?.url === 'string'
          ? [body.url]
          : [];

      if (targets.length === 0) {
        if (!hasAnyAuthOrPayment(req, env)) {
          return jsonResponse(buildX402PaymentRequiredBody(env, url.pathname, desc, 1), 402);
        }
        return jsonResponse(
          { error: 'Provide "url" (string) or "urls" (string[], max 10).' },
          400
        );
      }

      const auth = await authorizePaidRequest(req, env, url.pathname, desc, targets.length);
      if (!auth.ok) {
        return auth.response;
      }

      const generateDraft = body?.generateDraft === undefined ? true : Boolean(body.generateDraft);
      const results = await mapConcurrent(targets, 5, (u) =>
        auditAiSearchReadiness(u, { generateDraft })
      );

      return jsonResponse(
        Array.isArray(body?.urls) ? { count: results.length, results } : results[0],
        200,
        auth.extraHeaders
      );
    }

    // Paid Endpoint #5: B2B Security, Trust Center & Compliance Auditor
    if (req.method === 'POST' && url.pathname === '/v1/audit/compliance') {
      const desc =
        'Audit company website for SOC 2, ISO 27001, HIPAA certs, Trust Centers & security.txt';
      const auth = await authorizePaidRequest(req, env, url.pathname, desc, 1);
      if (!auth.ok) {
        return auth.response;
      }

      const body = (await safeJson(req)) as {
        domain?: string;
        url?: string;
      };
      const target = body?.domain || body?.url;
      if (!target || typeof target !== 'string') {
        return jsonResponse({ error: 'Provide "domain" or "url" (e.g., "https://linear.app").' }, 400);
      }

      const audit = await auditCompanyCompliance(target);
      return jsonResponse(audit, 200, auth.extraHeaders);
    }

    // Paid Endpoint #6: Email Deliverability, Typo Autocorrect & MX Verification
    if (
      (req.method === 'POST' || req.method === 'GET') &&
      (url.pathname === '/v1/validate/email' || url.pathname === '/v1/email/validate')
    ) {
      const desc =
        'Validate email syntax, check 5,000+ disposable domains, verify Cloudflare DoH MX records, detect typos & score deliverability';
      let targets: string[] = [];
      const queryEmail = url.searchParams.get('email');
      let body: { email?: string; emails?: string[] } | null = null;

      if (req.method === 'POST') {
        body = (await safeJson(req)) as { email?: string; emails?: string[] };
      }

      if (Array.isArray(body?.emails)) {
        targets = body.emails
          .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
          .slice(0, 20);
      } else if (body?.email && typeof body.email === 'string') {
        targets = [body.email];
      } else if (queryEmail) {
        targets = [queryEmail];
      }

      if (targets.length === 0) {
        if (!hasAnyAuthOrPayment(req, env)) {
          return jsonResponse(buildX402PaymentRequiredBody(env, url.pathname, desc, 1), 402);
        }
        return jsonResponse(
          { error: 'Provide "email" (string) or "emails" (array up to 20).' },
          400
        );
      }

      const auth = await authorizePaidRequest(req, env, url.pathname, desc, targets.length);
      if (!auth.ok) {
        return auth.response;
      }

      const results = await mapConcurrent(targets, 5, (e) => validateEmail(e));
      return jsonResponse(
        Array.isArray(body?.emails) ? { count: results.length, results } : results[0],
        200,
        auth.extraHeaders
      );
    }

    return jsonResponse({ error: `Route not found: ${req.method} ${url.pathname}` }, 404);
  },
};

async function safeJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
