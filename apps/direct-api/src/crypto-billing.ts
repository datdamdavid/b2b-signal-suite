import type { ApiKeyRecord, Env } from './auth-billing.js';

export const SOLANA_USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const DEFAULT_SOLANA_TREASURY = 'FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX';
const DEFAULT_SOLANA_RPC = 'https://api.mainnet-beta.solana.com';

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

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pay with USDC (Solana) — ${brand}</title>
  <style>
    body { margin:0; background:#090b10; color:#eef2f7; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; padding:2rem 1rem; }
    .wrap { max-width:680px; margin:0 auto; background:#111520; border:1px solid #242b3d; border-radius:14px; padding:2rem; }
    h1 { font-size:1.6rem; margin:0 0 0.5rem; }
    p { color:#9aa6bd; line-height:1.6; }
    .tiers { display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin:1.25rem 0; }
    .tier { background:#0b0e16; border:1px solid #253047; border-radius:10px; padding:1rem; }
    .tier h3 { margin:0 0 0.35rem; font-size:1rem; color:#38bdf8; }
    .tier .price { font-size:1.4rem; font-weight:700; color:#fff; }
    .box { background:#06080d; border:1px solid #28334a; border-radius:8px; padding:0.9rem; font-family:monospace; word-break:break-all; color:#34d399; margin:0.75rem 0; }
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
    <h1>Pay with USDC on Solana</h1>
    <p>Zero card fees, instant on-chain verification, and automatic API key provisioning for <strong>${brand}</strong>.</p>

    <div class="tiers">
      <div class="tier">
        <h3>Starter Micro-Pack</h3>
        <div class="price">1 USDC</div>
        <p style="font-size:0.85rem;margin:0.35rem 0 0;">1,000 API credits (great for agents &amp; quick tests)</p>
      </div>
      <div class="tier">
        <h3>Pro Monthly Pack</h3>
        <div class="price">29 USDC</div>
        <p style="font-size:0.85rem;margin:0.35rem 0 0;">25,000 API credits across all 6 endpoints</p>
      </div>
    </div>

    <div style="font-size:0.85rem;color:#cbd5e1;margin-top:1rem;"><strong>Step 1:</strong> Send USDC (Solana SPL) to this address:</div>
    <div class="box" id="wallet">${treasury}</div>
    <button type="button" style="background:#1e293b;color:#e2e8f0;margin-top:0.25rem;" onclick="navigator.clipboard.writeText('${treasury}'); this.innerText='Copied Wallet Address ✓';">Copy Solana Address</button>

    <div style="font-size:0.85rem;color:#cbd5e1;margin-top:1.25rem;"><strong>Step 2:</strong> Paste your confirmed Solana transaction signature:</div>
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
