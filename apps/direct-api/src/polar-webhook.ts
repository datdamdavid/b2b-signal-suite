import {
  extractBearerOrHeaderKey,
  type ApiKeyRecord,
  type Env,
  type KvLike,
} from './auth-billing.js';

const POLAR_MONTHLY_QUOTA = 25_000;
const WEBHOOK_TOLERANCE_SECONDS = 300;

export async function verifyStandardWebhookSignature(
  secret: string,
  webhookId: string,
  webhookTimestamp: string,
  rawBody: string,
  signatureHeader: string,
  skipTimestampCheck = false
): Promise<boolean> {
  if (!skipTimestampCheck) {
    const timestamp = Number(webhookTimestamp);
    if (!Number.isFinite(timestamp)) return false;
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - timestamp) > WEBHOOK_TOLERANCE_SECONDS) return false;
  }

  const secretBytes = decodeSecret(secret);
  if (!secretBytes) return false;

  const encoder = new TextEncoder();
  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(signedContent));
  const expected = new Uint8Array(signature);

  let matched = false;
  for (const token of signatureHeader.split(/\s+/)) {
    if (!token.startsWith('v1,')) continue;
    let candidate: Uint8Array;
    try {
      candidate = base64ToBytes(token.slice(3));
    } catch {
      continue;
    }
    if (timingSafeEqualBytes(expected, candidate)) matched = true;
  }
  return matched;
}

export async function handlePolarWebhook(req: Request, env: Env): Promise<Response> {
  if (!env.POLAR_WEBHOOK_SECRET || !env.API_KEYS) {
    return Response.json({ error: 'Polar webhook not configured' }, { status: 501 });
  }

  const webhookId = req.headers.get('webhook-id');
  const webhookTimestamp = req.headers.get('webhook-timestamp');
  const signatureHeader = req.headers.get('webhook-signature');
  if (!webhookId || !webhookTimestamp || !signatureHeader) {
    return Response.json({ error: 'Missing Polar webhook headers' }, { status: 400 });
  }

  const rawBody = await req.text();
  const valid = await verifyStandardWebhookSignature(
    env.POLAR_WEBHOOK_SECRET,
    webhookId,
    webhookTimestamp,
    rawBody,
    signatureHeader
  );
  if (!valid) {
    return Response.json({ error: 'Invalid Polar webhook signature' }, { status: 401 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: 'Invalid Polar webhook payload' }, { status: 400 });
  }
  if (!isRecord(parsed)) {
    return Response.json({ error: 'Invalid Polar webhook payload' }, { status: 400 });
  }

  const type = typeof parsed.type === 'string' ? parsed.type : '';
  const data = isRecord(parsed.data) ? parsed.data : {};
  const licenseKey = readLicenseKey(data);

  if (type === 'benefit_grant.created' || type === 'benefit_grant.updated') {
    if (licenseKey) await upsertActiveKey(env.API_KEYS, licenseKey);
    return Response.json({ received: true, provisioned: Boolean(licenseKey) });
  }

  if (type === 'benefit_grant.cycled') {
    if (licenseKey) {
      await upsertActiveKey(env.API_KEYS, licenseKey);
      await env.API_KEYS.delete(`usage:${currentYearMonth()}:${licenseKey}`);
    }
    return Response.json({ received: true, reset: Boolean(licenseKey) });
  }

  if (type === 'benefit_grant.revoked' || type === 'subscription.revoked') {
    const deactivated = licenseKey ? await deactivateKey(env.API_KEYS, licenseKey) : false;
    return Response.json({ received: true, deactivated });
  }

  return Response.json({ received: true });
}

export async function handleAccountUsage(req: Request, env: Env): Promise<Response> {
  const apiKey = extractBearerOrHeaderKey(req);
  if (!apiKey) {
    return Response.json(
      { error: 'Missing API key. Pass Authorization: Bearer <KEY> or X-API-Key header.' },
      { status: 401 }
    );
  }

  const isAdmin = Boolean(env.ADMIN_MASTER_KEY && timingSafeEqualStr(apiKey, env.ADMIN_MASTER_KEY));
  const kv = env.API_KEYS;

  let record: ApiKeyRecord | null = null;
  if (kv) {
    const raw = await kv.get(`key:${apiKey}`);
    if (raw) record = parseRecord(raw);
  }

  if (!record && !isAdmin) {
    return Response.json({ error: 'Invalid or expired API key.' }, { status: 401 });
  }

  const month = currentYearMonth();
  const usedCredits = kv ? Number((await kv.get(`usage:${month}:${apiKey}`)) ?? '0') : 0;
  const monthlyQuota = record?.monthlyQuota ?? POLAR_MONTHLY_QUOTA;
  const active = isAdmin ? true : Boolean(record?.active);
  const source: ApiKeyRecord['source'] = isAdmin ? 'admin' : record?.source ?? 'admin';
  const remainingCredits = Math.max(0, monthlyQuota - usedCredits);

  return Response.json({
    active,
    source,
    month,
    usedCredits,
    monthlyQuota,
    remainingCredits,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readLicenseKey(data: Record<string, unknown>): string | null {
  const properties = isRecord(data.properties) ? data.properties : undefined;
  const candidate = properties?.key ?? properties?.license_key;
  return typeof candidate === 'string' && candidate.length > 0 ? candidate : null;
}

async function upsertActiveKey(kv: KvLike, licenseKey: string): Promise<void> {
  const existingRaw = await kv.get(`key:${licenseKey}`);
  const existing = existingRaw ? parseRecord(existingRaw) : null;
  const record: ApiKeyRecord = {
    key: licenseKey,
    source: 'polar',
    active: true,
    monthlyQuota: POLAR_MONTHLY_QUOTA,
    updatedAt: new Date().toISOString(),
  };
  if (existing?.customerEmail) record.customerEmail = existing.customerEmail;
  if (existing?.subscriptionId) record.subscriptionId = existing.subscriptionId;
  await kv.put(`key:${licenseKey}`, JSON.stringify(record));
}

async function deactivateKey(kv: KvLike, licenseKey: string): Promise<boolean> {
  const existingRaw = await kv.get(`key:${licenseKey}`);
  const record: ApiKeyRecord = existingRaw
    ? parseRecord(existingRaw) ?? createInactiveRecord(licenseKey)
    : createInactiveRecord(licenseKey);
  record.active = false;
  record.updatedAt = new Date().toISOString();
  await kv.put(`key:${licenseKey}`, JSON.stringify(record));
  return true;
}

function createInactiveRecord(licenseKey: string): ApiKeyRecord {
  return {
    key: licenseKey,
    source: 'polar',
    active: false,
    monthlyQuota: POLAR_MONTHLY_QUOTA,
    updatedAt: new Date().toISOString(),
  };
}

function parseRecord(raw: string): ApiKeyRecord | null {
  try {
    const value: unknown = JSON.parse(raw);
    return isRecord(value) ? (value as unknown as ApiKeyRecord) : null;
  } catch {
    return null;
  }
}

function currentYearMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function decodeSecret(secret: string): Uint8Array<ArrayBuffer> | null {
  const prefix = secret.startsWith('whsec_')
    ? 'whsec_'
    : secret.startsWith('polar_whs_')
      ? 'polar_whs_'
      : '';
  if (!prefix) return new TextEncoder().encode(secret);
  try {
    return base64ToBytes(secret.slice(prefix.length));
  } catch {
    return null;
  }
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
