import { resolveCardCheckout, type ApiKeyRecord, type Env } from './auth-billing.js';
import { renderQrSvg } from './qr-svg.js';

export const SOLANA_USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const DEFAULT_SOLANA_TREASURY = 'FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX';
export const X402_PRICE_USDC = 0.005;
export const X402_PRICE_BASE_UNITS = 5000;
export const DEFAULT_SOLANA_RPC = 'https://api.mainnet-beta.solana.com';
export const SOLANA_SIG_RE = /^[1-9A-HJ-NP-Za-km-z]{64,96}$/;

export interface PaidEndpointMeta {
  path: string;
  method: string;
  description: string;
  priceUsdc: number;
  maxAmountRequired: string;
}

export const PAID_ENDPOINTS: PaidEndpointMeta[] = [
  {
    path: '/v1/enrich/domain',
    method: 'POST',
    description:
      'Enrich SMB domain(s) with ad pixels, vertical booking/POS stack, contacts & cold-email pitch angles',
    priceUsdc: X402_PRICE_USDC,
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
  },
  {
    path: '/v1/signals/hiring',
    method: 'POST',
    description:
      'Extract live tech stack, salary bands & buying intent signals from Greenhouse, Lever, Ashby, or Workable',
    priceUsdc: X402_PRICE_USDC,
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
  },
  {
    path: '/v1/monitor/pricing',
    method: 'POST',
    description:
      'Extract SaaS pricing tiers and compute plan-level diffs against saved or supplied snapshots',
    priceUsdc: X402_PRICE_USDC,
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
  },
  {
    path: '/v1/audit/ai-readiness',
    method: 'POST',
    description:
      'Audit domain(s) for AI-search (GEO) readiness, AI crawler robots.txt rules, llms.txt & auto-generate suggested llms.txt',
    priceUsdc: X402_PRICE_USDC,
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
  },
  {
    path: '/v1/audit/compliance',
    method: 'POST',
    description:
      'Audit company website for SOC 2, ISO 27001, HIPAA certs, Trust Centers & security.txt',
    priceUsdc: X402_PRICE_USDC,
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
  },
  {
    path: '/v1/validate/email',
    method: 'POST',
    description:
      'Validate email syntax, check 5,000+ disposable domains, verify Cloudflare DoH MX records, detect typos & score deliverability',
    priceUsdc: X402_PRICE_USDC,
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
  },
];

export function buildX402Manifest(env: Env, origin: string) {
  const brand = env.PUBLIC_BRAND_NAME || 'SignalFoundry API';
  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;

  return {
    x402Version: 1,
    service: brand,
    description:
      'Autonomous agent micropayment manifest (HTTP 402 / x402-compatible) for Solana Mainnet USDC per-call API execution and prepaid credit packs.',
    network: 'solana-mainnet',
    asset: SOLANA_USDC_MINT,
    assetSymbol: 'USDC',
    assetDecimals: 6,
    payTo: treasury,
    paymentHeader: 'X-Payment-Tx',
    pricePerCallUsdc: String(X402_PRICE_USDC),
    maxAmountRequired: String(X402_PRICE_BASE_UNITS),
    checkoutUrl: `${origin}/crypto-checkout`,
    verifyEndpoint: `${origin}/v1/billing/crypto/verify`,
    prepaidPacks: [
      {
        name: 'Starter Micro-Pack',
        amountUsdc: 1,
        credits: 1000,
        checkoutUrl: `${origin}/crypto-checkout`,
        verifyEndpoint: `${origin}/v1/billing/crypto/verify`,
      },
      {
        name: 'Pro Pack',
        amountUsdc: 29,
        credits: 25000,
        checkoutUrl: `${origin}/crypto-checkout`,
        verifyEndpoint: `${origin}/v1/billing/crypto/verify`,
      },
    ],
    endpoints: PAID_ENDPOINTS.map((ep) => ({
      path: ep.path,
      method: ep.method,
      resource: `${origin}${ep.path}`,
      description: ep.description,
      accepts: [
        {
          scheme: 'exact',
          network: 'solana-mainnet',
          maxAmountRequired: ep.maxAmountRequired,
          asset: SOLANA_USDC_MINT,
          payTo: treasury,
          resource: ep.path,
          description: ep.description,
        },
      ],
    })),
    discovery: {
      openapi: `${origin}/openapi.json`,
      llmsTxt: `${origin}/llms.txt`,
    },
  };
}

export function buildX402PaymentRequiredBody(
  env: Env,
  resourcePath: string,
  description: string,
  units = 1
) {
  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;
  const safeUnits = Math.max(1, Math.floor(units));
  const maxAmountRequired = String(X402_PRICE_BASE_UNITS * safeUnits);
  const priceUsdc = Math.round(X402_PRICE_USDC * safeUnits * 1_000_000) / 1_000_000;

  return {
    x402Version: 1,
    error:
      'Payment Required. Send USDC on Solana Mainnet and pass the confirmed transaction signature in the X-Payment-Tx header, or authenticate with an API key (Authorization: Bearer <KEY> or X-API-Key).',
    paymentHeader: 'X-Payment-Tx',
    checkoutUrl: '/crypto-checkout',
    verifyEndpoint: '/v1/billing/crypto/verify',
    manifestUrl: '/.well-known/x402.json',
    accepts: [
      {
        scheme: 'exact',
        network: 'solana-mainnet',
        maxAmountRequired,
        asset: SOLANA_USDC_MINT,
        payTo: treasury,
        resource: resourcePath,
        description,
        mimeType: 'application/json',
        extra: {
          assetSymbol: 'USDC',
          priceUsdc,
          paymentHeader: 'X-Payment-Tx',
        },
      },
    ],
  };
}

export type X402VerifyResult =
  | { valid: true; paidUsdc: number; txSignature: string }
  | { valid: false; status: 402 | 409 | 502; error: string; detectedUsdc?: number };

export async function verifyX402PaymentTx(
  rawSignature: string,
  env: Env,
  units = 1
): Promise<X402VerifyResult> {
  const txSignature = rawSignature.trim();
  if (!SOLANA_SIG_RE.test(txSignature)) {
    return {
      valid: false,
      status: 402,
      error: 'Invalid Solana transaction signature format in X-Payment-Tx header.',
    };
  }

  if (env.API_KEYS) {
    const existing =
      (await env.API_KEYS.get(`x402tx:${txSignature}`)) ||
      (await env.API_KEYS.get(`tx:${txSignature}`));
    if (existing) {
      return {
        valid: false,
        status: 409,
        error: 'This X-Payment-Tx signature has already been redeemed.',
      };
    }
  }

  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;
  const rpcUrl = env.SOLANA_RPC_URL || DEFAULT_SOLANA_RPC;

  let rpcRes: Response;
  try {
    rpcRes = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getTransaction',
        params: [
          txSignature,
          { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
        ],
      }),
    });
  } catch {
    return {
      valid: false,
      status: 502,
      error: 'Unable to reach Solana RPC. Please retry in a few seconds.',
    };
  }

  if (!rpcRes.ok) {
    return {
      valid: false,
      status: 502,
      error: 'Unable to reach Solana RPC. Please retry in a few seconds.',
    };
  }

  const rpcJson = (await rpcRes.json()) as SolanaTxResponse;
  if (!rpcJson.result) {
    return {
      valid: false,
      status: 402,
      error: 'Transaction not found or not yet confirmed on Solana mainnet.',
    };
  }

  const safeUnits = Math.max(1, Math.floor(units));
  const requiredUsdc = Math.round(X402_PRICE_USDC * safeUnits * 1_000_000) / 1_000_000;
  const paidUsdc = extractUsdcReceived(rpcJson.result, treasury);

  if (paidUsdc < requiredUsdc) {
    return {
      valid: false,
      status: 402,
      error: `No qualifying USDC transfer (>= ${requiredUsdc} USDC) to ${treasury} found in X-Payment-Tx.`,
      detectedUsdc: paidUsdc,
    };
  }

  if (env.API_KEYS) {
    await env.API_KEYS.put(
      `x402tx:${txSignature}`,
      JSON.stringify({ paidUsdc, units: safeUnits, redeemedAt: new Date().toISOString() })
    );
  }

  return { valid: true, paidUsdc, txSignature };
}

export function buildSolanaPayUri(
  treasury: string,
  amountUsdc: number,
  label: string,
  message: string
): string {
  return `solana:${treasury}?amount=${amountUsdc}&spl-token=${SOLANA_USDC_MINT}&label=${encodeURIComponent(label)}&message=${encodeURIComponent(message)}`;
}

interface TokenBalanceEntry {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount?: {
    uiAmount?: number | null;
    uiAmountString?: string;
  };
}

export interface SolanaTxResponse {
  result?: {
    meta?: {
      err: unknown;
      preTokenBalances?: TokenBalanceEntry[];
      postTokenBalances?: TokenBalanceEntry[];
    };
  } | null;
  error?: { message?: string };
}

function generateCryptoApiKey(): string {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `sf_usdc_${hex}`;
}

export function extractUsdcReceived(
  tx: SolanaTxResponse['result'],
  treasuryOwner: string
): number {
  if (!tx?.meta || tx.meta.err !== null) return 0;

  const preMap = new Map<number, number>();
  for (const entry of tx.meta.preTokenBalances ?? []) {
    if (entry.mint === SOLANA_USDC_MINT && entry.owner === treasuryOwner) {
      const val = Number(entry.uiTokenAmount?.uiAmountString ?? entry.uiTokenAmount?.uiAmount ?? 0);
      preMap.set(entry.accountIndex, Number.isFinite(val) ? val : 0);
    }
  }

  let received = 0;
  for (const entry of tx.meta.postTokenBalances ?? []) {
    if (entry.mint === SOLANA_USDC_MINT && entry.owner === treasuryOwner) {
      const postVal = Number(entry.uiTokenAmount?.uiAmountString ?? entry.uiTokenAmount?.uiAmount ?? 0);
      const preVal = preMap.get(entry.accountIndex) ?? 0;
      if (Number.isFinite(postVal) && postVal > preVal) {
        received += postVal - preVal;
      }
    }
  }

  return Math.round(received * 1_000_000) / 1_000_000;
}

export async function handleSolanaUsdcVerify(req: Request, env: Env): Promise<Response> {
  const cors = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  };

  let body: { txSignature?: string; email?: string };
  try {
    body = (await req.json()) as { txSignature?: string; email?: string };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400, headers: cors });
  }

  const txSignature = (body.txSignature ?? '').trim();
  if (!SOLANA_SIG_RE.test(txSignature)) {
    return new Response(
      JSON.stringify({ error: 'Invalid Solana transaction signature format.' }),
      { status: 400, headers: cors }
    );
  }

  if (env.API_KEYS) {
    const existing =
      (await env.API_KEYS.get(`tx:${txSignature}`)) ||
      (await env.API_KEYS.get(`x402tx:${txSignature}`));
    if (existing) {
      return new Response(
        JSON.stringify({ error: 'This transaction signature has already been redeemed.' }),
        { status: 409, headers: cors }
      );
    }
  }

  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;
  const rpcUrl = env.SOLANA_RPC_URL || DEFAULT_SOLANA_RPC;

  const rpcRes = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTransaction',
      params: [
        txSignature,
        { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
      ],
    }),
  });

  if (!rpcRes.ok) {
    return new Response(
      JSON.stringify({ error: 'Unable to reach Solana RPC. Please retry in a few seconds.' }),
      { status: 502, headers: cors }
    );
  }

  const rpcJson = (await rpcRes.json()) as SolanaTxResponse;
  if (!rpcJson.result) {
    return new Response(
      JSON.stringify({ error: 'Transaction not found or not yet confirmed on Solana mainnet.' }),
      { status: 404, headers: cors }
    );
  }

  const paidUsdc = extractUsdcReceived(rpcJson.result, treasury);
  if (paidUsdc < 1) {
    return new Response(
      JSON.stringify({
        error: `No qualifying USDC transfer (>= 1.00 USDC) to ${treasury} found in this transaction.`,
        detectedUsdc: paidUsdc,
      }),
      { status: 402, headers: cors }
    );
  }

  const monthlyQuota = paidUsdc >= 29 ? 25_000 : Math.floor(paidUsdc * 1_000);
  const apiKey = generateCryptoApiKey();
  const record: ApiKeyRecord = {
    key: apiKey,
    source: 'solana-usdc',
    active: true,
    customerEmail: body.email?.trim() || undefined,
    subscriptionId: txSignature,
    monthlyQuota,
    updatedAt: new Date().toISOString(),
  };

  if (env.API_KEYS) {
    await env.API_KEYS.put(`key:${apiKey}`, JSON.stringify(record));
    await env.API_KEYS.put(`tx:${txSignature}`, apiKey);
  }

  return new Response(
    JSON.stringify({
      status: 'ok',
      apiKey,
      paidUsdc,
      monthlyQuota,
      txSignature,
      headerUsage: `Authorization: Bearer ${apiKey}`,
    }),
    { status: 200, headers: cors }
  );
}

export function renderCryptoCheckoutHtml(env: Env, origin: string): string {
  const brand = env.PUBLIC_BRAND_NAME || 'SignalFoundry API';
  const monthlyPrice = env.MONTHLY_PRICE_USD?.trim() || '29';
  const starterPrice = env.POLAR_STARTER_PRICE_USD?.trim() || '5';
  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;
  const cardCheckout = resolveCardCheckout(env);
  const apifyUrl = env.APIFY_STORE_PROFILE_URL || 'https://apify.com/signalfoundry-labs';

  const starterUri = buildSolanaPayUri(treasury, 1, brand, '1000 API Credits');
  const proUri = buildSolanaPayUri(treasury, 29, brand, '25000 API Credits');
  const starterQrSvg = renderQrSvg(starterUri, {
    pixelSize: 152,
    label: 'Solana Pay QR Code for 1 USDC Starter Pack',
  });
  const proQrSvg = renderQrSvg(proUri, {
    pixelSize: 152,
    label: 'Solana Pay QR Code for 29 USDC Pro Pack',
  });

  const cardPriceHeadline = cardCheckout.isOneTimeStarter
    ? `$${starterPrice} <span>one-time</span>`
    : `$${monthlyPrice} <span>/ month</span>`;
  const cardPriceSub = cardCheckout.isOneTimeStarter
    ? 'One-time starter pack · Instant API key delivery'
    : '25,000 API calls · $1.16 / 1,000 calls';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Checkout &amp; Instant API Key — ${brand}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin:0; background:#0b0f17; color:#f1f5f9; font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; line-height:1.5; }
    .topbar { border-bottom:1px solid #26324a; background:rgba(11,15,23,0.94); padding:0.75rem 1.25rem; }
    .topbar-inner { max-width:960px; margin:0 auto; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; }
    .brand { font-weight:700; font-size:1.05rem; color:#f1f5f9; text-decoration:none; display:inline-flex; align-items:center; gap:0.5rem; }
    .brand-dot { width:8px; height:8px; border-radius:999px; background:#34d399; box-shadow:0 0 8px rgba(52,211,153,0.6); }
    .topbar-meta { font-size:0.8rem; color:#94a3b8; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; }
    .topbar-link { font-size:0.86rem; color:#7dd3fc; text-decoration:none; font-weight:500; }
    .topbar-link:hover { text-decoration:underline; }

    .wrap { max-width:680px; margin:0 auto; padding:2rem 1.25rem 3.25rem; }
    .hero-head { text-align:center; margin-bottom:1.5rem; }
    .hero-head h1 { font-size:clamp(1.6rem, 3.2vw, 2.1rem); margin:0 0 0.4rem; letter-spacing:-0.025em; }
    .hero-head p { margin:0 auto; color:#94a3b8; font-size:0.96rem; max-width:56ch; }

    .panel { background:#121826; border:1px solid #26324a; border-radius:16px; padding:1.75rem; }
    .panel-primary { border-color:#38bdf8; box-shadow:0 12px 40px rgba(14,165,233,0.12), 0 0 0 1px rgba(56,189,248,0.22); background:linear-gradient(180deg,#141e33 0%,#121826 100%); }

    .card-header-row { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:0.75rem; }
    .pill { display:inline-block; width:fit-content; font-size:0.72rem; font-weight:700; letter-spacing:0.04em; text-transform:uppercase; padding:0.24rem 0.68rem; border-radius:999px; }
    .pill-card { color:#38bdf8; background:rgba(56,189,248,0.14); border:1px solid rgba(56,189,248,0.35); }
    .pill-guarantee { color:#34d399; background:rgba(52,211,153,0.12); border:1px solid rgba(52,211,153,0.3); }

    .panel h2 { font-size:1.35rem; margin:0 0 0.25rem; color:#f8fafc; }
    .price-big { font-size:2.55rem; font-weight:800; color:#fff; line-height:1.05; margin:0.45rem 0 0.2rem; letter-spacing:-0.03em; }
    .price-big span { font-size:1rem; font-weight:500; color:#94a3b8; }
    .price-unit { font-size:0.86rem; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; color:#34d399; margin:0 0 1.15rem; }

    .feature-list { list-style:none; padding:0; margin:0 0 1.35rem; display:grid; gap:0.55rem; font-size:0.92rem; color:#cbd5e1; }
    .feature-list li::before { content:"✓ "; color:#34d399; font-weight:700; margin-right:0.35rem; }

    .card-pay-btn { display:inline-flex; align-items:center; justify-content:center; width:100%; text-decoration:none; padding:0.95rem 1.35rem; border-radius:10px; font-weight:700; font-size:1rem; background:#0ea5e9; color:#04101c; transition:background 0.15s ease; }
    .card-pay-btn:hover { background:#38bdf8; }

    .trial-alt-row { margin-top:0.85rem; text-align:center; font-size:0.88rem; color:#94a3b8; }
    .trial-alt-row a { color:#7dd3fc; font-weight:600; text-decoration:none; }
    .trial-alt-row a:hover { text-decoration:underline; }

    .trust-grid { margin-top:1.35rem; padding-top:1.15rem; border-top:1px solid rgba(38,50,74,0.85); display:grid; grid-template-columns:1fr 1fr; gap:0.7rem 1rem; font-size:0.8rem; color:#cbd5e1; }
    @media (max-width: 560px) { .trust-grid { grid-template-columns:1fr; } }
    .trust-item { display:flex; flex-direction:column; gap:0.12rem; }
    .trust-item strong { color:#f8fafc; font-size:0.82rem; }
    .trust-item span, .trust-item a { color:#94a3b8; text-decoration:none; font-size:0.78rem; }
    .trust-item a:hover { color:#38bdf8; text-decoration:underline; }

    .crypto-disclosure { margin-top:1.4rem; background:#121826; border:1px solid #26324a; border-radius:14px; overflow:hidden; }
    .crypto-disclosure summary { list-style:none; cursor:pointer; padding:1rem 1.35rem; font-size:0.9rem; font-weight:600; color:#94a3b8; display:flex; align-items:center; justify-content:space-between; gap:0.75rem; transition:color 0.15s ease, background 0.15s ease; }
    .crypto-disclosure summary::-webkit-details-marker { display:none; }
    .crypto-disclosure summary:hover { color:#f1f5f9; background:rgba(30,41,59,0.5); }
    .crypto-disclosure[open] summary { border-bottom:1px solid #26324a; color:#34d399; }
    .crypto-body { padding:1.35rem; }

    .crypto-sub { font-size:0.84rem; color:#94a3b8; margin:0 0 1rem; }
    .tiers { display:grid; grid-template-columns:1fr 1fr; gap:0.95rem; }
    @media (max-width: 540px) { .tiers { grid-template-columns:1fr; } }
    .tier { background:#0b0f17; border:1px solid #26324a; border-radius:12px; padding:0.95rem; display:flex; flex-direction:column; align-items:center; text-align:center; }
    .tier.featured { border-color:rgba(52,211,153,0.55); }
    .tier h3 { margin:0 0 0.15rem; font-size:0.92rem; color:#e2e8f0; }
    .tier .price { font-size:1.35rem; font-weight:800; color:#fff; }
    .tier .desc { font-size:0.76rem; margin:0.2rem 0 0.65rem; color:#94a3b8; }
    .qr-card { background:#fff; padding:8px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; margin-bottom:0.65rem; }
    .qr-card svg { display:block; width:152px; height:152px; }
    .pay-btn { display:inline-block; width:100%; text-align:center; text-decoration:none; padding:0.58rem 0.75rem; border-radius:8px; font-weight:700; font-size:0.82rem; background:#1e293b; color:#f1f5f9; border:1px solid #334155; transition:border-color 0.15s ease, color 0.15s ease; }
    .pay-btn:hover { border-color:#34d399; color:#34d399; }
    .wallet-hint { font-size:0.72rem; color:#7c8aa5; margin-top:0.4rem; }

    .verify-section { margin-top:1.25rem; padding-top:1.15rem; border-top:1px solid #26324a; }
    .verify-section h3 { font-size:0.98rem; margin:0 0 0.3rem; color:#f1f5f9; }
    .verify-section p { margin:0 0 0.85rem; font-size:0.83rem; color:#94a3b8; }
    .verify-grid { display:grid; grid-template-columns:1fr 1fr; gap:1.15rem; align-items:end; }
    @media (max-width: 620px) { .verify-grid { grid-template-columns:1fr; } }
    .box { background:#06080d; border:1px solid #28334a; border-radius:8px; padding:0.65rem 0.8rem; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; word-break:break-all; color:#34d399; font-size:0.78rem; }
    label { display:block; font-size:0.8rem; color:#cbd5e1; margin-top:0.65rem; margin-bottom:0.25rem; }
    input { width:100%; padding:0.62rem 0.8rem; background:#06080d; border:1px solid #2e3b55; border-radius:8px; color:#fff; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:0.84rem; }
    button { margin-top:0.75rem; width:100%; padding:0.7rem 1rem; background:#0ea5e9; color:#04101c; font-weight:700; border:none; border-radius:8px; cursor:pointer; font-size:0.88rem; }
    button:hover { background:#38bdf8; }
    .btn-copy { background:#1e293b; color:#e2e8f0; border:1px solid #334155; margin-top:0.5rem; }
    .btn-copy:hover { background:#273549; color:#fff; }
    .out { margin-top:0.85rem; padding:0.9rem; border-radius:8px; background:#06080d; border:1px solid #28334a; display:none; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; white-space:pre-wrap; font-size:0.82rem; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="${origin}/"><span class="brand-dot" aria-hidden="true"></span>${brand}</a>
      <span class="topbar-meta"><a class="topbar-link" href="/health" style="color:#34d399;">Live Edge Health (/health)</a> · <a class="topbar-link" href="https://github.com/datdamdavid/b2b-signal-suite" target="_blank" rel="noopener">Open-Source MIT (GitHub)</a> · <a class="topbar-link" href="${apifyUrl}" target="_blank" rel="noopener">5 Live Actors on Apify Store</a></span>
      <a class="topbar-link" href="${origin}/">&larr; Back to Live Demo &amp; Docs</a>
    </div>
  </header>

  <main class="wrap">
    <div class="hero-head">
      <h1>Start Your ${brand} Subscription</h1>
      <p>Enterprise-grade B2B domain enrichment, email MX validation, and hiring signals with instant API key provisioning.</p>
    </div>

    <!-- Centered Enterprise-Trust B2B Card Checkout -->
    <section class="panel panel-primary" aria-label="B2B Credit and Debit Card Checkout">
      <div class="card-header-row">
        <span class="pill pill-card">Secure Card Billing (Polar.sh / Stripe)</span>
        <span class="pill pill-guarantee">7-Day Refund Guarantee</span>
      </div>
      <h2>${cardCheckout.isOneTimeStarter ? 'Starter Pack — Credit / Debit Card' : `Pro Plan — $${monthlyPrice}/mo`}</h2>
      <div class="price-big">${cardPriceHeadline}</div>
      <p class="price-unit">${cardPriceSub}</p>

      <ul class="feature-list">
        <li>Instant API key delivery immediately upon checkout confirmation</li>
        <li>All 6 production endpoints: Email MX, SMB Ad Pixels, ATS Hiring, Pricing Diff, AI-Search (GEO) &amp; Compliance</li>
        <li>Concurrent batch processing (up to 20 items/request) at &lt;500ms edge latency</li>
        <li>Automated global VAT / GST compliant tax receipts &amp; invoices</li>
        <li>Drop-in ready for Clay HTTP columns, n8n, Make &amp; MCP AI agents</li>
      </ul>

      <a class="card-pay-btn" id="polar-card-checkout" href="${cardCheckout.url}" target="_blank" rel="noopener">${cardCheckout.label}</a>

      <div class="trial-alt-row">
        Want to test in Clay/n8n first? <a href="${origin}/?trial=1#free-trial">Get 25 free API calls &rarr;</a>
      </div>

      <div class="trust-grid">
        <div class="trust-item">
          <strong>Secure Card Billing (Polar.sh / Stripe)</strong>
          <span>Visa, Mastercard, Apple Pay, Google Pay · Global VAT/tax receipts</span>
        </div>
        <div class="trust-item">
          <strong>7-Day Refund Guarantee</strong>
          <span>Cancel anytime in 1 click · 7-day no-questions refund guarantee</span>
        </div>
        <div class="trust-item">
          <strong>Verifiable Public Infrastructure</strong>
          <span><a href="https://github.com/datdamdavid/b2b-signal-suite" target="_blank" rel="noopener">Open-Source MIT (GitHub)</a> · <a href="${apifyUrl}" target="_blank" rel="noopener">5 Live Actors on Apify Store</a> · <a href="/health">Live Edge Health (/health)</a></span>
        </div>
        <div class="trust-item">
          <strong>Direct Engineering Support</strong>
          <span><a href="mailto:support@signalfoundry.dev">support@signalfoundry.dev</a> · <a href="https://github.com/datdamdavid/b2b-signal-suite/issues" target="_blank" rel="noopener">GitHub Issues</a></span>
        </div>
      </div>
    </section>

    <!-- Collapsible Crypto / Autonomous Agent Billing Disclosure -->
    <details class="crypto-disclosure" id="pay-tiers">
      <summary>Autonomous AI Agent or Crypto Billing? Pay with $1 USDC on Solana Pay / x402 &rarr;</summary>
      <div class="crypto-body">
        <p class="crypto-sub">Prepaid Solana Mainnet USDC packs for autonomous agents and crypto-native teams. Starter: <strong>$1 USDC</strong> (1,000 calls, $1.00 / 1k) · Pro: <strong>$29 USDC</strong> (25,000 calls). Scan or tap with Phantom, Solflare, or Backpack.</p>

        <div class="tiers">
          <div class="tier featured">
            <h3>Crypto Starter</h3>
            <div class="price">1 USDC</div>
            <p class="desc">1,000 calls · $1.00 / 1k</p>
            <div class="qr-card">${starterQrSvg}</div>
            <a class="pay-btn" id="solana-pay-starter" href="${starterUri}">Pay 1 USDC</a>
            <div class="wallet-hint">Solana Pay · Phantom / Solflare</div>
          </div>
          <div class="tier">
            <h3>Crypto Pro Pack</h3>
            <div class="price">29 USDC</div>
            <p class="desc">25,000 calls · $1.16 / 1k</p>
            <div class="qr-card">${proQrSvg}</div>
            <a class="pay-btn" id="solana-pay-pro" href="${proUri}">Pay 29 USDC</a>
            <div class="wallet-hint">Solana Pay · Phantom / Solflare</div>
          </div>
        </div>

        <div class="verify-section" aria-label="Verify Solana USDC Transaction">
          <h3>Paid with Solana USDC? Mint Your API Key On-Chain</h3>
          <p>After sending 1 USDC or 29 USDC to the treasury wallet below, paste your confirmed Solana transaction signature to mint your API key immediately.</p>
          <div class="verify-grid">
            <div>
              <label for="wallet" style="margin-top:0;">Solana USDC Treasury Address (SPL)</label>
              <div class="box" id="wallet">${treasury}</div>
              <button type="button" class="btn-copy" onclick="navigator.clipboard.writeText('${treasury}'); this.innerText='Copied Wallet Address ✓';">Copy Solana Address</button>
            </div>
            <div>
              <label for="sig" style="margin-top:0;">Solana Tx Signature</label>
              <input id="sig" placeholder="e.g. 5xK9..." />
              <label for="email">Optional Email (for receipts)</label>
              <input id="email" type="email" placeholder="you@company.com" />
              <button type="button" onclick="verifyTx()">Verify On-Chain &amp; Issue API Key</button>
            </div>
          </div>
          <div class="out" id="out"></div>
        </div>
      </div>
    </details>
  </main>

  <script>
    async function verifyTx() {
      const out = document.getElementById('out');
      out.style.display = 'block';
      out.style.color = '#93c5fd';
      out.textContent = 'Verifying transaction on Solana Mainnet...';
      try {
        const res = await fetch('/v1/billing/crypto/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            txSignature: document.getElementById('sig').value.trim(),
            email: document.getElementById('email').value.trim()
          })
        });
        const data = await res.json();
        out.style.color = res.ok ? '#34d399' : '#f87171';
        out.textContent = JSON.stringify(data, null, 2);
      } catch (e) {
        out.style.color = '#f87171';
        out.textContent = 'Request failed: ' + e.message;
      }
    }
  </script>
</body>
</html>`;
}
