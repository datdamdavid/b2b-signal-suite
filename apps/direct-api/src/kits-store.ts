import type { Env } from './auth-billing.js';
import {
  DEFAULT_SOLANA_RPC,
  DEFAULT_SOLANA_TREASURY,
  SOLANA_SIG_RE,
  SOLANA_USDC_MINT,
  buildSolanaPayUri,
  extractUsdcReceived,
  type SolanaTxResponse,
} from './crypto-billing.js';
import { renderQrSvg } from './qr-svg.js';

export interface DigitalKitProduct {
  id: 'ccxt-atr-bot' | 'x402-solana-paywall' | 'b2b-enrichment-mcp';
  name: string;
  priceUsdc: number;
  filename: string;
  kvBlobKey: string;
  badge: string;
  featured?: boolean;
  tagline: string;
  description: string;
  techStack: string;
  features: string[];
}

export const DIGITAL_KITS: DigitalKitProduct[] = [
  {
    id: 'ccxt-atr-bot',
    name: 'CCXT ATR Crypto Bot Kit',
    priceUsdc: 9,
    filename: 'ccxt-atr-crypto-bot-kit.zip',
    kvBlobKey: 'kit_blob:ccxt-atr-bot',
    badge: 'Algorithmic Trading',
    tagline:
      'Production-structured TypeScript + Python crypto trading bot kit with Wilder ATR trailing stops, Bollinger/RSI mean-reversion, funding-rate arbitrage scanner, and Coinbase Advanced live guardrails.',
    description:
      'Skip weeks of boilerplate and fragile exchange glue code. Modular TypeScript + Python algorithmic trading foundation built on CCXT with backtesting, stateful paper trading, funding scanner, Python grid-search optimizer, and a safety-first Coinbase Advanced CDP executor.',
    techStack: 'TypeScript · Node.js 20+ · CCXT · Python 3 · MIT License',
    features: [
      'Pure TypeScript Signal Engine (src/strategy.ts): EMA crossover, Wilder ATR volatility sizing, Bollinger Bands, and RSI mean-reversion filters.',
      'Realistic Backtester (src/backtest.ts): Simulates taker fees, slippage, ATR trailing stops, and take-profit targets over live CCXT OHLCV candles.',
      'Stateful Paper Trader (src/paper-trader.ts): Test strategies in real time with zero capital at risk and a daily drawdown kill-switch.',
      'Perpetual Funding-Rate Scanner (src/funding-scanner.ts): Spot high-yield funding-rate spreads across major exchanges.',
      'Coinbase Advanced Live Executor (src/coinbase-live.ts): Defaults to dry-run (LIVE_TRADING=false), maker postOnly entries, and hard risk circuit breakers.',
      'Python Grid-Search Optimizer (scripts/optimize.py): Sweep ATR multipliers, Bollinger standard deviations, and RSI thresholds automatically.',
    ],
  },
  {
    id: 'x402-solana-paywall',
    name: 'x402 Solana Paywall Worker Kit',
    priceUsdc: 15,
    filename: 'x402-solana-paywall-worker-kit.zip',
    kvBlobKey: 'kit_blob:x402-solana-paywall',
    badge: 'Most Popular · HTTP 402',
    featured: true,
    tagline:
      'Zero-dependency Cloudflare Worker boilerplate for HTTP 402 (x402) Solana USDC API micropayments, on-chain verification, and inline ISO/IEC 18004 Solana Pay QR SVGs.',
    description:
      'Monetize any API for AI agents and developers with zero Stripe fees, zero KYC, and instant USDC settlement on Solana. Implements HTTP 402 (x402) micropayments, on-chain SPL USDC balance-delta verification, KV replay protection, API key minting, and pure-TS QR SVGs.',
    techStack: 'TypeScript · Cloudflare Workers · KV · Solana JSON-RPC · MIT License',
    features: [
      'HTTP 402 / x402 Agent Discovery (/.well-known/x402.json): Machine-readable manifest so autonomous AI agents discover pricing, USDC mint, and treasury automatically.',
      'Per-Call Micropayment Gate (X-Payment-Tx): Queries Solana JSON-RPC (getTransaction) and verifies exact SPL USDC balance deltas in milliseconds.',
      'Double-Spend Replay Protection: Records redeemed transaction signatures in Cloudflare KV so no signature can ever be reused.',
      'Zero-Dependency QR Code SVG Encoder (src/qr-svg.ts): Full ISO/IEC 18004 Byte-mode QR generator (Versions 1-14, GF(256) Reed-Solomon EC) with zero npm packages.',
      'Hosted Solana Pay Checkout UI (/crypto-checkout): Dark-mode checkout page with crisp inline QR codes for Phantom, Solflare, and Backpack.',
      'Plug-and-Play Config: Drop your wallet into wrangler.jsonc, bind a KV namespace, and npm run deploy.',
    ],
  },
  {
    id: 'b2b-enrichment-mcp',
    name: 'B2B Enrichment & Signal Intelligence MCP Kit',
    priceUsdc: 19,
    filename: 'b2b-enrichment-mcp-kit.zip',
    kvBlobKey: 'kit_blob:b2b-enrichment-mcp',
    badge: 'Full Monorepo + MCP',
    tagline:
      'Full TypeScript monorepo with 6 lightweight B2B enrichment & signal-intelligence engines + a ready-to-run Model Context Protocol (MCP) server for Claude Desktop, Cursor, and AI agents.',
    description:
      'Build your own B2B lead-enrichment SaaS, internal sales-intelligence pipeline, or AI agent toolset without heavy headless browsers. Bundles 6 battle-tested TypeScript + Cheerio enrichment engines alongside a Zod-validated MCP stdio server.',
    techStack: 'TypeScript · Node.js 22+ · @modelcontextprotocol/sdk · Zod · Cheerio · MIT License',
    features: [
      'SMB Domain Enricher (smb-enricher.ts): Detects ad pixels (Meta, Google Ads, TikTok, LinkedIn), booking/POS stacks, contacts, and pitch angles.',
      'ATS Hiring Signals (ats-hiring.ts): Pulls live job postings, tech-stack mentions, salary ranges, and buying intent from Greenhouse, Lever, Ashby, and Workable.',
      'SaaS Pricing Monitor (pricing-monitor.ts): Extracts structured pricing tiers and computes plan-level diffs against historical snapshots.',
      'AI-Search (GEO) Readiness Auditor (ai-seo-auditor.ts): Audits robots.txt AI crawler rules (GPTBot, ClaudeBot, PerplexityBot), checks llms.txt, and generates a draft.',
      'Compliance & Security Auditor (compliance-auditor.ts): Detects SOC 2, ISO 27001, HIPAA/GDPR claims, Trust Centers, and RFC 9116 security.txt.',
      'Email Deliverability Validator (email-validator.ts) + Ready-to-Run MCP Server (packages/mcp-server) for Claude Desktop & Cursor.',
    ],
  },
];

const KIT_BY_ID = new Map<string, DigitalKitProduct>(DIGITAL_KITS.map((k) => [k.id, k]));
const DOWNLOAD_TOKEN_TTL_SECONDS = 86_400; // 24 hours
const TOKEN_RE = /^[a-f0-9]{40,64}$/;

const JSON_CORS_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
};

function generateDownloadToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function handleKitVerify(req: Request, env: Env, origin: string): Promise<Response> {
  let body: { kitId?: string; signature?: string; txSignature?: string };
  try {
    body = (await req.json()) as { kitId?: string; signature?: string; txSignature?: string };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), {
      status: 400,
      headers: JSON_CORS_HEADERS,
    });
  }

  const kitId = (body.kitId ?? '').trim();
  const kit = KIT_BY_ID.get(kitId);
  if (!kit) {
    return new Response(
      JSON.stringify({
        error: `Unknown kitId. Choose one of: ${DIGITAL_KITS.map((k) => k.id).join(', ')}`,
      }),
      { status: 400, headers: JSON_CORS_HEADERS }
    );
  }

  const signature = (body.signature ?? body.txSignature ?? '').trim();
  if (!SOLANA_SIG_RE.test(signature)) {
    return new Response(
      JSON.stringify({ error: 'Invalid Solana transaction signature format.' }),
      { status: 400, headers: JSON_CORS_HEADERS }
    );
  }

  if (env.API_KEYS) {
    const existing =
      (await env.API_KEYS.get(`kit_tx:${signature}`)) ||
      (await env.API_KEYS.get(`tx:${signature}`)) ||
      (await env.API_KEYS.get(`x402tx:${signature}`));
    if (existing) {
      return new Response(
        JSON.stringify({ error: 'This transaction signature has already been redeemed.' }),
        { status: 409, headers: JSON_CORS_HEADERS }
      );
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
          signature,
          { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
        ],
      }),
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Unable to reach Solana RPC. Please retry in a few seconds.' }),
      { status: 502, headers: JSON_CORS_HEADERS }
    );
  }

  if (!rpcRes.ok) {
    return new Response(
      JSON.stringify({ error: 'Unable to reach Solana RPC. Please retry in a few seconds.' }),
      { status: 502, headers: JSON_CORS_HEADERS }
    );
  }

  const rpcJson = (await rpcRes.json()) as SolanaTxResponse;
  if (!rpcJson.result) {
    return new Response(
      JSON.stringify({ error: 'Transaction not found or not yet confirmed on Solana mainnet.' }),
      { status: 404, headers: JSON_CORS_HEADERS }
    );
  }

  const paidUsdc = extractUsdcReceived(rpcJson.result, treasury);
  if (paidUsdc < kit.priceUsdc) {
    return new Response(
      JSON.stringify({
        error: `No qualifying USDC transfer (>= ${kit.priceUsdc} USDC) to ${treasury} found in this transaction.`,
        requiredUsdc: kit.priceUsdc,
        detectedUsdc: paidUsdc,
      }),
      { status: 402, headers: JSON_CORS_HEADERS }
    );
  }

  const token = generateDownloadToken();
  if (env.API_KEYS) {
    await env.API_KEYS.put(
      `kit_tx:${signature}`,
      JSON.stringify({
        kitId: kit.id,
        paidUsdc,
        redeemedAt: new Date().toISOString(),
      })
    );
    await env.API_KEYS.put(`kit_dl:${token}`, kit.id, {
      expirationTtl: DOWNLOAD_TOKEN_TTL_SECONDS,
    });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      kitId: kit.id,
      filename: kit.filename,
      paidUsdc,
      downloadUrl: `${origin}/v1/kits/download/${token}`,
      expiresInSeconds: DOWNLOAD_TOKEN_TTL_SECONDS,
    }),
    { status: 200, headers: JSON_CORS_HEADERS }
  );
}

export async function handleKitDownload(rawToken: string, env: Env): Promise<Response> {
  const token = rawToken.trim();
  if (!TOKEN_RE.test(token) || !env.API_KEYS) {
    return new Response(JSON.stringify({ error: 'Download token is invalid or expired.' }), {
      status: 404,
      headers: JSON_CORS_HEADERS,
    });
  }

  const kitId = await env.API_KEYS.get(`kit_dl:${token}`);
  if (!kitId) {
    return new Response(JSON.stringify({ error: 'Download token is invalid or expired.' }), {
      status: 404,
      headers: JSON_CORS_HEADERS,
    });
  }

  const kit = KIT_BY_ID.get(kitId);
  if (!kit) {
    return new Response(JSON.stringify({ error: 'Kit product not found.' }), {
      status: 404,
      headers: JSON_CORS_HEADERS,
    });
  }

  const archive = await env.API_KEYS.get(kit.kvBlobKey, 'arrayBuffer');
  if (!archive) {
    return new Response(
      JSON.stringify({ error: 'Kit archive is temporarily unavailable. Please contact support.' }),
      { status: 500, headers: JSON_CORS_HEADERS }
    );
  }

  return new Response(archive, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${kit.filename}"`,
      'Cache-Control': 'private, no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

export function renderKitsStoreHtml(env: Env, origin: string): string {
  const brand = env.PUBLIC_BRAND_NAME || 'SignalFoundry API';
  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;

  const cardsHtml = DIGITAL_KITS.map((kit) => {
    const payUri = buildSolanaPayUri(treasury, kit.priceUsdc, 'SignalFoundry', kit.name);
    const qrSvg = renderQrSvg(payUri, {
      pixelSize: 176,
      label: `Solana Pay QR Code for ${kit.name} (${kit.priceUsdc} USDC)`,
    });
    const featuresHtml = kit.features
      .map((f) => `<li>${escapeHtml(f)}</li>`)
      .join('\n          ');

    return `<article class="card${kit.featured ? ' featured' : ''}" data-kit-id="${kit.id}">
        <div class="card-top">
          <span class="pill">${escapeHtml(kit.badge)}</span>
          <div class="price">$${kit.priceUsdc} <span>USDC</span></div>
        </div>
        <h2>${escapeHtml(kit.name)}</h2>
        <p class="tagline">${escapeHtml(kit.tagline)}</p>
        <ul class="features">
          ${featuresHtml}
        </ul>
        <div class="stack">${escapeHtml(kit.techStack)}</div>
        <div class="pay-panel">
          <div class="qr-box">${qrSvg}</div>
          <a class="pay-btn" href="${payUri}">Pay $${kit.priceUsdc} USDC with Solana Pay</a>
          <button type="button" class="select-btn" onclick="selectKit('${kit.id}')">Already Paid? Verify &amp; Download .zip</button>
          <div class="meta-hint">Instant on-chain verification · <code>${escapeHtml(kit.filename)}</code></div>
        </div>
      </article>`;
  }).join('\n      ');

  const optionsHtml = DIGITAL_KITS.map(
    (kit) => `<option value="${kit.id}">${escapeHtml(kit.name)} — $${kit.priceUsdc} USDC</option>`
  ).join('\n          ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Developer Starter Kits — Instant Solana USDC Checkout | ${escapeHtml(brand)}</title>
  <meta name="description" content="Production-ready TypeScript, Cloudflare Worker, MCP, and CCXT crypto trading starter kits with instant on-chain Solana USDC checkout and verified .zip delivery." />
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body { margin:0; background:#070a10; color:#eef2f7; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; padding:2rem 1rem 4rem; line-height:1.55; }
    .container { max-width:1180px; margin:0 auto; }
    .topbar { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:2rem; font-size:0.9rem; }
    .topbar a { color:#7dd3fc; text-decoration:none; }
    .topbar a:hover { text-decoration:underline; }
    .hero { text-align:center; max-width:780px; margin:0 auto 2.5rem; }
    .badge { display:inline-block; font-size:0.76rem; font-weight:700; letter-spacing:0.05em; text-transform:uppercase; color:#14f195; background:rgba(20,241,149,0.1); border:1px solid rgba(20,241,149,0.3); padding:0.28rem 0.72rem; border-radius:999px; margin-bottom:0.85rem; }
    h1 { font-size:2.2rem; margin:0 0 0.75rem; letter-spacing:-0.02em; }
    .hero p { color:#9aa6bd; margin:0; font-size:1.02rem; }
    .grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:1.35rem; align-items:stretch; }
    @media (max-width: 980px) { .grid { grid-template-columns:1fr; } }
    .card { background:#101521; border:1px solid #222c42; border-radius:16px; padding:1.45rem; display:flex; flex-direction:column; }
    .card.featured { border-color:#14f195; box-shadow:0 0 0 1px rgba(20,241,149,0.22), 0 12px 32px rgba(0,0,0,0.35); }
    .card-top { display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem; }
    .pill { font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#38bdf8; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.28); padding:0.2rem 0.55rem; border-radius:999px; }
    .card.featured .pill { color:#14f195; background:rgba(20,241,149,0.12); border-color:rgba(20,241,149,0.35); }
    .price { font-size:1.65rem; font-weight:800; color:#fff; white-space:nowrap; }
    .price span { font-size:0.82rem; font-weight:700; color:#14f195; }
    .card h2 { margin:0 0 0.5rem; font-size:1.22rem; color:#f8fafc; }
    .tagline { color:#a4b0c7; font-size:0.88rem; margin:0 0 0.9rem; }
    .features { margin:0 0 1rem; padding-left:1.15rem; color:#cbd5e1; font-size:0.84rem; flex:1; }
    .features li { margin-bottom:0.45rem; }
    .stack { font-size:0.76rem; color:#7c8aa5; border-top:1px solid #1e273b; padding-top:0.75rem; margin-bottom:1rem; }
    .pay-panel { background:#090d16; border:1px solid #1f2a40; border-radius:12px; padding:1rem; text-align:center; }
    .qr-box { background:#fff; padding:9px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center; margin-bottom:0.85rem; }
    .qr-box svg { display:block; width:176px; height:176px; }
    .pay-btn { display:block; width:100%; text-align:center; text-decoration:none; padding:0.75rem 0.9rem; border-radius:8px; font-weight:700; font-size:0.9rem; background:linear-gradient(135deg,#14f195,#9945ff); color:#050810; margin-bottom:0.55rem; }
    .pay-btn:hover { opacity:0.92; }
    .select-btn { width:100%; padding:0.62rem 0.85rem; border-radius:8px; background:#162033; color:#cbd5e1; border:1px solid #2b3a57; font-weight:600; font-size:0.84rem; cursor:pointer; }
    .select-btn:hover { background:#1e2c45; color:#fff; }
    .meta-hint { font-size:0.74rem; color:#7c8aa5; margin-top:0.55rem; }
    .meta-hint code { color:#93c5fd; }
    .verify-wrap { max-width:760px; margin:2.5rem auto 0; background:#101521; border:1px solid #24304a; border-radius:16px; padding:1.75rem; }
    .verify-wrap h2 { margin:0 0 0.4rem; font-size:1.35rem; }
    .verify-wrap p { color:#9aa6bd; margin:0 0 1rem; font-size:0.92rem; }
    .wallet-row { display:flex; gap:0.65rem; align-items:center; flex-wrap:wrap; margin-bottom:1.15rem; }
    .wallet-box { flex:1; min-width:260px; background:#06080d; border:1px solid #28334a; border-radius:8px; padding:0.7rem 0.85rem; font-family:monospace; font-size:0.84rem; color:#34d399; word-break:break-all; }
    .copy-btn { padding:0.7rem 1rem; border-radius:8px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-weight:600; cursor:pointer; }
    .copy-btn:hover { background:#273549; }
    label { display:block; font-size:0.85rem; color:#cbd5e1; margin:0.85rem 0 0.35rem; }
    select, input { width:100%; padding:0.75rem 0.85rem; background:#06080d; border:1px solid #2e3b55; border-radius:8px; color:#fff; font-size:0.92rem; }
    input { font-family:monospace; }
    .submit-btn { margin-top:1.1rem; width:100%; padding:0.85rem 1rem; background:#0ea5e9; color:#041018; font-weight:800; border:none; border-radius:8px; cursor:pointer; font-size:0.95rem; }
    .submit-btn:hover { background:#38bdf8; }
    .out { margin-top:1rem; padding:1rem; border-radius:8px; background:#06080d; border:1px solid #28334a; display:none; font-family:monospace; white-space:pre-wrap; font-size:0.85rem; }
    .dl-link { display:inline-block; margin-top:0.75rem; padding:0.65rem 1rem; background:#14f195; color:#041018; border-radius:8px; text-decoration:none; font-weight:800; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <a href="${origin}/">← Back to ${escapeHtml(brand)}</a>
      <div>
        <a href="${origin}/crypto-checkout" style="margin-right:1rem;">API Credit Packs</a>
        <a href="${origin}/.well-known/x402.json">x402 Manifest</a>
      </div>
    </div>

    <header class="hero">
      <span class="badge">Solana Mainnet USDC · Instant Verified .zip Delivery</span>
      <h1>SignalFoundry Developer Starter Kits</h1>
      <p>Zero Stripe fees, zero account signup, MIT-licensed source archives. Scan a Solana Pay QR code with Phantom, Solflare, or Backpack, then paste your transaction signature below for instant on-chain verification and direct <code>.zip</code> download.</p>
    </header>

    <section class="grid">
      ${cardsHtml}
    </section>

    <section class="verify-wrap" id="verify-section">
      <h2>Verify On-Chain Payment &amp; Download</h2>
      <p>Send the exact USDC (SPL Mint <code>${SOLANA_USDC_MINT}</code>) amount to our Solana treasury address via Solana Pay above or manual transfer, then paste your confirmed transaction signature:</p>

      <div class="wallet-row">
        <div class="wallet-box" id="treasury-wallet">${treasury}</div>
        <button type="button" class="copy-btn" onclick="navigator.clipboard.writeText('${treasury}'); this.textContent='Copied ✓';">Copy Treasury</button>
      </div>

      <form id="verify-form" onsubmit="verifyKitPurchase(event)">
        <label for="kitId">Selected Kit</label>
        <select id="kitId" name="kitId">
          ${optionsHtml}
        </select>

        <label for="signature">Solana Transaction Signature</label>
        <input id="signature" name="signature" placeholder="Paste confirmed Solana mainnet tx signature (e.g. 5xK9...)" required />

        <button type="submit" class="submit-btn" id="verify-btn">Verify USDC Transfer &amp; Download .zip</button>
      </form>

      <div class="out" id="verify-out"></div>
    </section>
  </div>

  <script>
    function selectKit(id) {
      const sel = document.getElementById('kitId');
      if (sel) sel.value = id;
      const section = document.getElementById('verify-section');
      if (section) section.scrollIntoView({ behavior: 'smooth' });
      const input = document.getElementById('signature');
      if (input) input.focus();
    }

    async function verifyKitPurchase(ev) {
      ev.preventDefault();
      const out = document.getElementById('verify-out');
      const btn = document.getElementById('verify-btn');
      const kitId = document.getElementById('kitId').value;
      const signature = document.getElementById('signature').value.trim();

      out.style.display = 'block';
      out.style.color = '#93c5fd';
      out.textContent = 'Verifying Solana mainnet SPL USDC transfer...';
      btn.disabled = true;

      try {
        const res = await fetch('/v1/kits/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kitId, signature })
        });
        const data = await res.json();
        if (res.ok && data.ok && data.downloadUrl) {
          out.style.color = '#34d399';
          out.textContent = 'Payment verified (' + data.paidUsdc + ' USDC)! Starting download for ' + data.filename + '...';
          const a = document.createElement('a');
          a.href = data.downloadUrl;
          a.className = 'dl-link';
          a.textContent = 'Download ' + data.filename + ' (valid 24h)';
          out.appendChild(document.createElement('br'));
          out.appendChild(a);
          window.location.href = data.downloadUrl;
        } else {
          out.style.color = '#f87171';
          out.textContent = JSON.stringify(data, null, 2);
        }
      } catch (err) {
        out.style.color = '#f87171';
        out.textContent = 'Verification request failed: ' + (err && err.message ? err.message : String(err));
      } finally {
        btn.disabled = false;
      }
    }
  </script>
</body>
</html>`;
}
