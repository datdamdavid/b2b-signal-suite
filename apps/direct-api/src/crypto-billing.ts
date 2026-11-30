import type { ApiKeyRecord, Env } from './auth-billing.js';
import { renderQrSvg } from './qr-svg.js';

export const SOLANA_USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const DEFAULT_SOLANA_TREASURY = 'FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX';
const DEFAULT_SOLANA_RPC = 'https://api.mainnet-beta.solana.com';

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

interface SolanaTxResponse {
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
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,96}$/.test(txSignature)) {
    return new Response(
      JSON.stringify({ error: 'Invalid Solana transaction signature format.' }),
      { status: 400, headers: cors }
    );
  }

  if (env.API_KEYS) {
    const existing = await env.API_KEYS.get(`tx:${txSignature}`);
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
  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;

  const starterUri = buildSolanaPayUri(treasury, 1, brand, '1000 API Credits');
  const proUri = buildSolanaPayUri(treasury, 29, brand, '25000 API Credits');
  const starterQrSvg = renderQrSvg(starterUri, {
    pixelSize: 184,
    label: 'Solana Pay QR Code for 1 USDC Starter Pack',
  });
  const proQrSvg = renderQrSvg(proUri, {
    pixelSize: 184,
    label: 'Solana Pay QR Code for 29 USDC Pro Pack',
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pay with USDC (Solana) — ${brand}</title>
  <style>
    body { margin:0; background:#090b10; color:#eef2f7; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; padding:2rem 1rem; }
    .wrap { max-width:740px; margin:0 auto; background:#111520; border:1px solid #242b3d; border-radius:16px; padding:2rem; }
    h1 { font-size:1.65rem; margin:0 0 0.5rem; }
    p { color:#9aa6bd; line-height:1.6; }
    .badge { display:inline-block; font-size:0.75rem; font-weight:700; letter-spacing:0.04em; text-transform:uppercase; color:#14f195; background:rgba(20,241,149,0.1); border:1px solid rgba(20,241,149,0.3); padding:0.25rem 0.6rem; border-radius:999px; margin-bottom:0.75rem; }
    .tiers { display:grid; grid-template-columns:1fr 1fr; gap:1.15rem; margin:1.35rem 0; }
    @media (max-width: 640px) { .tiers { grid-template-columns:1fr; } }
    .tier { background:#0b0e16; border:1px solid #253047; border-radius:12px; padding:1.15rem; display:flex; flex-direction:column; align-items:center; text-align:center; }
    .tier.featured { border-color:#14f195; box-shadow:0 0 0 1px rgba(20,241,149,0.18); }
    .tier h3 { margin:0 0 0.25rem; font-size:1rem; color:#38bdf8; }
    .tier .price { font-size:1.5rem; font-weight:800; color:#fff; }
    .tier .desc { font-size:0.84rem; margin:0.3rem 0 0.85rem; color:#9aa6bd; }
    .qr-card { background:#fff; padding:10px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center; margin-bottom:0.85rem; }
    .qr-card svg { display:block; width:184px; height:184px; }
    .pay-btn { display:inline-block; width:100%; box-sizing:border-box; text-align:center; text-decoration:none; padding:0.72rem 0.9rem; border-radius:8px; font-weight:700; font-size:0.9rem; background:linear-gradient(135deg,#14f195,#9945ff); color:#050810; transition:opacity 0.15s ease; }
    .pay-btn:hover { opacity:0.92; }
    .wallet-hint { font-size:0.76rem; color:#7c8aa5; margin-top:0.5rem; }
    .box { background:#06080d; border:1px solid #28334a; border-radius:8px; padding:0.9rem; font-family:monospace; word-break:break-all; color:#34d399; margin:0.65rem 0; font-size:0.88rem; }
    label { display:block; font-size:0.85rem; color:#cbd5e1; margin-top:1rem; margin-bottom:0.35rem; }
    input { width:100%; box-sizing:border-box; padding:0.7rem 0.85rem; background:#06080d; border:1px solid #2e3b55; border-radius:8px; color:#fff; font-family:monospace; }
    button { margin-top:1rem; width:100%; padding:0.8rem 1rem; background:#0ea5e9; color:#041018; font-weight:700; border:none; border-radius:8px; cursor:pointer; font-size:0.95rem; }
    button:hover { background:#38bdf8; }
    .out { margin-top:1rem; padding:1rem; border-radius:8px; background:#06080d; border:1px solid #28334a; display:none; font-family:monospace; white-space:pre-wrap; font-size:0.85rem; }
    a { color:#7dd3fc; }
  </style>
</head>
<body>
  <div class="wrap">
    <span class="badge">Solana Pay · Instant USDC Provisioning</span>
    <h1>Pay with USDC on Solana</h1>
    <p>Zero card fees, zero KYC, instant on-chain verification, and automatic API key provisioning for <strong>${brand}</strong>. Scan a Solana Pay QR code or tap directly with Phantom / Solflare.</p>

    <div class="tiers">
      <div class="tier featured">
        <h3>Starter Micro-Pack</h3>
        <div class="price">1 USDC</div>
        <p class="desc">1,000 API credits — ideal for AI agents &amp; quick tests</p>
        <div class="qr-card">${starterQrSvg}</div>
        <a class="pay-btn" id="solana-pay-starter" href="${starterUri}">Pay 1 USDC with Solana Pay</a>
        <div class="wallet-hint">Scan or tap in Phantom, Solflare &amp; Backpack</div>
      </div>
      <div class="tier">
        <h3>Pro Monthly Pack</h3>
        <div class="price">29 USDC</div>
        <p class="desc">25,000 API credits across all 6 B2B signal endpoints</p>
        <div class="qr-card">${proQrSvg}</div>
        <a class="pay-btn" id="solana-pay-pro" href="${proUri}">Pay 29 USDC with Solana Pay</a>
        <div class="wallet-hint">Scan or tap in Phantom, Solflare &amp; Backpack</div>
      </div>
    </div>

    <div style="font-size:0.85rem;color:#cbd5e1;margin-top:1rem;"><strong>Step 1 (Manual Transfer Option):</strong> Or send USDC (Solana SPL) directly to this treasury address:</div>
    <div class="box" id="wallet">${treasury}</div>
    <button type="button" style="background:#1e293b;color:#e2e8f0;margin-top:0.25rem;" onclick="navigator.clipboard.writeText('${treasury}'); this.innerText='Copied Wallet Address ✓';">Copy Solana Address</button>

    <div style="font-size:0.85rem;color:#cbd5e1;margin-top:1.25rem;"><strong>Step 2:</strong> Paste your confirmed Solana transaction signature to mint your API key instantly:</div>
    <label for="sig">Solana Tx Signature</label>
    <input id="sig" placeholder="e.g. 5xK9..." />
    <label for="email">Optional Email (for receipts)</label>
    <input id="email" type="email" placeholder="you@company.com" />
    <button type="button" onclick="verifyTx()">Verify On-Chain &amp; Issue API Key</button>

    <div class="out" id="out"></div>
    <p style="margin-top:1.5rem;font-size:0.85rem;"><a href="${origin}/">← Back to ${brand}</a></p>
  </div>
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
