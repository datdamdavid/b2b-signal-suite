export interface KvLike {
  get(key: string): Promise<string | null>;
  get(key: string, type: 'text'): Promise<string | null>;
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  PUBLIC_BRAND_NAME?: string;
  MONTHLY_PRICE_USD?: string;
  POLAR_CHECKOUT_URL?: string;
  POLAR_STARTER_CHECKOUT_URL?: string;
  POLAR_STARTER_PRICE_USD?: string;
  STRIPE_CHECKOUT_URL?: string;
  APIFY_STORE_PROFILE_URL?: string;
  POLAR_ORG_ID?: string;
  POLAR_WEBHOOK_SECRET?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  RAPIDAPI_PROXY_SECRET?: string;
  ADMIN_MASTER_KEY?: string;
  SOLANA_TREASURY_WALLET?: string;
  SOLANA_RPC_URL?: string;
  API_KEYS?: KvLike;
  PRICING_SNAPSHOTS?: KvLike;
}

export interface ApiKeyRecord {
  key: string;
  source: 'polar' | 'stripe' | 'admin' | 'rapidapi' | 'solana-usdc' | 'trial';
  tier?: 'trial' | 'starter' | 'pro';
  trial?: boolean;
  active: boolean;
  customerEmail?: string;
  subscriptionId?: string;
  monthlyQuota: number;
  updatedAt: string;
}

export interface AuthResult {
  authorized: boolean;
  reason?: string;
  source?: ApiKeyRecord['source'];
  remainingQuota?: number;
  rapidApiUser?: string;
  rapidApiSubscription?: string;
}

export function verifyRapidApiProxySecret(req: Request, env: Env): boolean {
  const configured = env.RAPIDAPI_PROXY_SECRET?.trim() ?? '';
  if (!configured) return false;
  const provided = req.headers.get('x-rapidapi-proxy-secret');
  if (!provided) return false;
  return timingSafeEqual(provided, configured);
}

const DEFAULT_MONTHLY_QUOTA = 25_000;

export function extractBearerOrHeaderKey(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? '';
  if (/^bearer\s+/i.test(auth)) {
    return auth.replace(/^bearer\s+/i, '').trim();
  }
  const xKey = req.headers.get('x-api-key')?.trim();
  return xKey || null;
}

export async function authenticateRequest(
  req: Request,
  env: Env,
  unitsCost = 1
): Promise<AuthResult> {
  // 1. RapidAPI Marketplace pass-through (constant-time proxy secret verification; RapidAPI meters billing)
  const rapidSecretHeader = req.headers.get('x-rapidapi-proxy-secret');
  if (rapidSecretHeader !== null) {
    if (verifyRapidApiProxySecret(req, env)) {
      const rapidApiUser = req.headers.get('x-rapidapi-user')?.trim() || undefined;
      const rapidApiSubscription = req.headers.get('x-rapidapi-subscription')?.trim() || undefined;
      return {
        authorized: true,
        source: 'rapidapi',
        ...(rapidApiUser ? { rapidApiUser } : {}),
        ...(rapidApiSubscription ? { rapidApiSubscription } : {}),
      };
    }
    return {
      authorized: false,
      reason: env.RAPIDAPI_PROXY_SECRET?.trim()
        ? 'Invalid X-RapidAPI-Proxy-Secret header.'
        : 'RapidAPI proxy authentication is not configured.',
    };
  }

  const apiKey = extractBearerOrHeaderKey(req);
  if (!apiKey) {
    return {
      authorized: false,
      reason: 'Missing API key. Pass Authorization: Bearer <KEY> or X-API-Key header.',
    };
  }

  // 2. Owner master key for testing & internal automation
  if (env.ADMIN_MASTER_KEY && timingSafeEqualStr(apiKey, env.ADMIN_MASTER_KEY)) {
    return { authorized: true, source: 'admin' };
  }

  // 3. Check KV store for cached Polar or Stripe subscription keys
  if (env.API_KEYS) {
    const raw = await env.API_KEYS.get(`key:${apiKey}`);
    if (raw) {
      const record = JSON.parse(raw) as ApiKeyRecord;
      if (!record.active) {
        return { authorized: false, reason: 'Subscription inactive or canceled.' };
      }
      const quotaCheck = await incrementAndCheckQuota(env.API_KEYS, apiKey, record.monthlyQuota, unitsCost);
      if (!quotaCheck.allowed) {
        return { authorized: false, reason: `Monthly quota (${record.monthlyQuota} credits) exceeded.` };
      }
      return { authorized: true, source: record.source, remainingQuota: quotaCheck.remaining };
    }
  }

  // 4. Live Polar.sh Merchant-of-Record License Key validation (zero-config subscription keys!)
  if (env.POLAR_ORG_ID) {
    const validPolar = await validatePolarLicenseKey(apiKey, env.POLAR_ORG_ID);
    if (validPolar) {
      const record: ApiKeyRecord = {
        key: apiKey,
        source: 'polar',
        active: true,
        monthlyQuota: DEFAULT_MONTHLY_QUOTA,
        updatedAt: new Date().toISOString(),
      };
      if (env.API_KEYS) {
        // Cache validated Polar key for 15 minutes at the edge
        await env.API_KEYS.put(`key:${apiKey}`, JSON.stringify(record), { expirationTtl: 900 });
        const quotaCheck = await incrementAndCheckQuota(
          env.API_KEYS,
          apiKey,
          record.monthlyQuota,
          unitsCost
        );
        if (!quotaCheck.allowed) {
          return { authorized: false, reason: 'Monthly quota exceeded.' };
        }
        return { authorized: true, source: 'polar', remainingQuota: quotaCheck.remaining };
      }
      return { authorized: true, source: 'polar' };
    }
  }

  return { authorized: false, reason: 'Invalid or expired API key.' };
}

async function validatePolarLicenseKey(key: string, organizationId: string): Promise<boolean> {
  try {
    const res = await fetch('https://api.polar.sh/v1/customer-portal/license-keys/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, organization_id: organizationId }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { status?: string };
    return data.status === 'granted';
  } catch {
    return false;
  }
}

async function incrementAndCheckQuota(
  kv: KvLike,
  apiKey: string,
  limit: number,
  cost: number
): Promise<{ allowed: boolean; remaining: number }> {
  const ym = new Date().toISOString().slice(0, 7); // YYYY-MM
  const usageKey = `usage:${ym}:${apiKey}`;
  const current = Number((await kv.get(usageKey)) ?? '0');
  if (current + cost > limit) {
    return { allowed: false, remaining: Math.max(0, limit - current) };
  }
  const next = current + cost;
  await kv.put(usageKey, String(next), { expirationTtl: 60 * 60 * 24 * 40 });
  return { allowed: true, remaining: limit - next };
}

export async function checkDemoIpRateLimit(
  req: Request,
  kv?: KvLike
): Promise<{ allowed: boolean; remaining: number }> {
  if (!kv) return { allowed: true, remaining: 3 };
  const ip = req.headers.get('cf-connecting-ip') ?? 'anon';
  const hourBucket = new Date().toISOString().slice(0, 13);
  const key = `demo:${hourBucket}:${ip}`;
  const used = Number((await kv.get(key)) ?? '0');
  if (used >= 5) return { allowed: false, remaining: 0 };
  await kv.put(key, String(used + 1), { expirationTtl: 3600 });
  return { allowed: true, remaining: 5 - (used + 1) };
}

const memoryDailyDemoCounts = new Map<string, number>();

export async function checkDailyDemoRateLimit(
  req: Request,
  kv?: KvLike,
  dailyLimit = 3
): Promise<{ allowed: boolean; remaining: number; limit: number; key: string }> {
  const rawIp =
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'anon';
  const ip = rawIp.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'anon';
  const dayBucket = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const key = `demo_rl:${ip}:${dayBucket}`;

  if (kv) {
    const used = Number((await kv.get(key)) ?? '0');
    if (used >= dailyLimit) {
      return { allowed: false, remaining: 0, limit: dailyLimit, key };
    }
    const next = used + 1;
    await kv.put(key, String(next), { expirationTtl: 86_400 });
    return { allowed: true, remaining: Math.max(0, dailyLimit - next), limit: dailyLimit, key };
  }

  // In-memory fallback when KV binding is unavailable (e.g., local dev / unit tests)
  if (memoryDailyDemoCounts.size > 5_000) {
    memoryDailyDemoCounts.clear();
  }
  const used = memoryDailyDemoCounts.get(key) ?? 0;
  if (used >= dailyLimit) {
    return { allowed: false, remaining: 0, limit: dailyLimit, key };
  }
  const next = used + 1;
  memoryDailyDemoCounts.set(key, next);
  return { allowed: true, remaining: Math.max(0, dailyLimit - next), limit: dailyLimit, key };
}

const TRIAL_CREDITS = 25;
const TRIAL_TTL_SECONDS = 2_592_000; // 30 days
const memoryTrialIps = new Set<string>();

export async function handleTrialKeyIssue(
  req: Request,
  env: Env,
  origin: string
): Promise<Response> {
  const corsHeaders: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, X-API-Key, X-RapidAPI-Proxy-Secret, X-Payment-Tx, X-Payment',
  };

  const rawIp =
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'anon';
  const ip = rawIp.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'anon';
  const rlKey = `trial_rl:${ip}`;
  const cardCheckout = resolveCardCheckout(env);

  if (env.API_KEYS) {
    const existing = await env.API_KEYS.get(rlKey);
    if (existing) {
      return new Response(
        JSON.stringify(
          {
            error:
              'A free trial API key (25 live calls) has already been issued for this IP address in the last 30 days.',
            retryAfterDays: 30,
            upgrade: {
              cardCheckoutUrl: cardCheckout.url,
              cardLabel: cardCheckout.label,
              cryptoCheckoutUrl: `${origin}/crypto-checkout`,
            },
          },
          null,
          2
        ),
        { status: 429, headers: corsHeaders }
      );
    }
  } else {
    if (memoryTrialIps.size > 5_000) memoryTrialIps.clear();
    if (memoryTrialIps.has(rlKey)) {
      return new Response(
        JSON.stringify(
          {
            error:
              'A free trial API key (25 live calls) has already been issued for this IP address in the last 30 days.',
            retryAfterDays: 30,
            upgrade: {
              cardCheckoutUrl: cardCheckout.url,
              cardLabel: cardCheckout.label,
              cryptoCheckoutUrl: `${origin}/crypto-checkout`,
            },
          },
          null,
          2
        ),
        { status: 429, headers: corsHeaders }
      );
    }
  }

  const apiKey = generateApiKey('sf_trial_');
  const record: ApiKeyRecord = {
    key: apiKey,
    source: 'trial',
    tier: 'trial',
    trial: true,
    active: true,
    monthlyQuota: TRIAL_CREDITS,
    updatedAt: new Date().toISOString(),
  };

  if (env.API_KEYS) {
    await env.API_KEYS.put(`key:${apiKey}`, JSON.stringify(record), {
      expirationTtl: TRIAL_TTL_SECONDS,
    });
    await env.API_KEYS.put(rlKey, apiKey, {
      expirationTtl: TRIAL_TTL_SECONDS,
    });
  } else {
    memoryTrialIps.add(rlKey);
  }

  return new Response(
    JSON.stringify(
      {
        status: 'ok',
        apiKey,
        tier: 'trial',
        trial: true,
        credits: TRIAL_CREDITS,
        expiresInDays: 30,
        headerUsage: `Authorization: Bearer ${apiKey}`,
        curlExample: `curl -X POST "${origin}/v1/validate/email" \\\n  -H "Authorization: Bearer ${apiKey}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"email": "alex@stripe.com"}'`,
      },
      null,
      2
    ),
    { status: 200, headers: corsHeaders }
  );
}

export function resolveCardCheckout(env: Env): {
  url: string;
  label: string;
  shortLabel: string;
  isOneTimeStarter: boolean;
} {
  const starterUrl = env.POLAR_STARTER_CHECKOUT_URL?.trim();
  if (starterUrl) {
    const starterPrice = env.POLAR_STARTER_PRICE_USD?.trim() || '5';
    return {
      url: starterUrl,
      label: `Unlock with Card — $${starterPrice} (One-Time)`,
      shortLabel: `Unlock with Card — $${starterPrice}`,
      isOneTimeStarter: true,
    };
  }
  const monthlyPrice = env.MONTHLY_PRICE_USD?.trim() || '29';
  const polarUrl = env.POLAR_CHECKOUT_URL?.trim() || env.STRIPE_CHECKOUT_URL?.trim() || '#pricing';
  return {
    url: polarUrl,
    label: `Start Pro Plan — $${monthlyPrice}/mo (25,000 calls)`,
    shortLabel: `Get API Key — $${monthlyPrice}/mo (25k calls)`,
    isOneTimeStarter: false,
  };
}

export async function verifyHmacSha256Hex(
  secret: string,
  payload: string,
  expectedHex: string
): Promise<boolean> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(payload));
  const computedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return timingSafeEqualStr(computedHex, expectedHex.toLowerCase());
}

export async function handleStripeWebhook(req: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET || !env.API_KEYS) {
    return Response.json({ error: 'Stripe webhook not configured' }, { status: 501 });
  }
  const sigHeader = req.headers.get('stripe-signature') ?? '';
  const rawBody = await req.text();

  const parts = Object.fromEntries(
    sigHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) {
    return Response.json({ error: 'Missing Stripe signature fields' }, { status: 400 });
  }

  const valid = await verifyHmacSha256Hex(
    env.STRIPE_WEBHOOK_SECRET,
    `${timestamp}.${rawBody}`,
    v1
  );
  if (!valid) {
    return Response.json({ error: 'Invalid Stripe signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: { object: Record<string, unknown> };
  };
  const obj = event.data.object;

  if (event.type === 'checkout.session.completed') {
    const subId = String(obj.subscription ?? obj.id ?? '');
    const email = String(
      (obj.customer_details as Record<string, unknown> | undefined)?.email ?? obj.customer_email ?? ''
    );
    const existingKey = subId ? await env.API_KEYS.get(`sub:${subId}`) : null;
    const generatedKey = existingKey || generateApiKey('sf_live_');
    const record: ApiKeyRecord = {
      key: generatedKey,
      source: 'stripe',
      active: true,
      customerEmail: email,
      subscriptionId: subId,
      monthlyQuota: DEFAULT_MONTHLY_QUOTA,
      updatedAt: new Date().toISOString(),
    };
    await env.API_KEYS.put(`key:${generatedKey}`, JSON.stringify(record));
    if (subId) await env.API_KEYS.put(`sub:${subId}`, generatedKey);
    return Response.json({ received: true, provisioned: true });
  }

  if (
    event.type === 'customer.subscription.deleted' ||
    event.type === 'invoice.payment_failed'
  ) {
    const subId = String(obj.subscription ?? obj.id ?? '');
    const mappedKey = subId ? await env.API_KEYS.get(`sub:${subId}`) : null;
    if (mappedKey) {
      const existingRaw = await env.API_KEYS.get(`key:${mappedKey}`);
      if (existingRaw) {
        const parsed = JSON.parse(existingRaw) as ApiKeyRecord;
        parsed.active = false;
        parsed.updatedAt = new Date().toISOString();
        await env.API_KEYS.put(`key:${mappedKey}`, JSON.stringify(parsed));
      }
    }
    return Response.json({ received: true, deactivated: Boolean(mappedKey) });
  }

  return Response.json({ received: true });
}

export function generateApiKey(prefix = 'sf_live_'): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}${token}`;
}

export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  return timingSafeEqual(a, b);
}
