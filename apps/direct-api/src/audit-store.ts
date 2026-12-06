import { auditAiSearchReadiness, type AiSeoAuditResult } from '@signal-suite/core';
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

export const AUDIT_FIX_PACK_PRICE_USDC = 9;
export const AUDIT_FIX_PACK_PRICE_FIAT_USD = 15;
export const PAYPAL_AUDIT_URL = 'https://paypal.me/davidkifer93/15';

const JSON_CORS_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, X-Payment-Tx',
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeAuditDomain(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 253) return null;
  const withoutScheme = trimmed.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(withoutScheme)) {
    return null;
  }
  return withoutScheme;
}

export function gradeFromScore(score: number): { letter: string; color: string; label: string } {
  if (score >= 85) return { letter: 'A', color: '#22c55e', label: 'AI-Search Ready' };
  if (score >= 70) return { letter: 'B', color: '#84cc16', label: 'Good, Minor Gaps' };
  if (score >= 50) return { letter: 'C', color: '#f59e0b', label: 'Needs AI Optimization' };
  if (score >= 30) return { letter: 'D', color: '#f97316', label: 'Low AI Visibility' };
  return { letter: 'F', color: '#ef4444', label: 'Invisible to AI Search' };
}

export function buildRobotsTxtPatch(domain: string): string {
  return [
    `# AI Search & LLM Crawler Allow Rules for ${domain}`,
    '# Append to https://' + domain + '/robots.txt',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    `Sitemap: https://${domain}/sitemap.xml`,
    `# AI Directory: https://${domain}/llms.txt`,
  ].join('\n');
}

export function buildJsonLdSnippet(audit: Pick<AiSeoAuditResult, 'domain' | 'finalUrl' | 'title' | 'metaDescription'>): string {
  const siteUrl = audit.finalUrl || `https://${audit.domain}/`;
  const orgName = (audit.title || audit.domain).split(/\s*[|\-–—:]\s*/)[0]?.trim() || audit.domain;
  const payload = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl.replace(/\/$/, '')}/#organization`,
        name: orgName,
        url: siteUrl,
        description: audit.metaDescription || `${orgName} official website.`,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl.replace(/\/$/, '')}/#website`,
        url: siteUrl,
        name: orgName,
        publisher: {
          '@id': `${siteUrl.replace(/\/$/, '')}/#organization`,
        },
      },
    ],
  };
  return `<script type="application/ld+json">\n${JSON.stringify(payload, null, 2)}\n</script>`;
}

export function buildDeployChecklist(domain: string): string {
  return [
    `# 3-Minute AI Search (GEO) Deployment Checklist for ${domain}`,
    '',
    `1. Upload \`llms.txt\` to your web root so it resolves at \`https://${domain}/llms.txt\` (Content-Type: text/plain; charset=utf-8).`,
    `   - Next.js / Vercel / Vite: save to \`public/llms.txt\``,
    `   - Cloudflare Pages / Netlify: save to \`public/llms.txt\` or \`dist/llms.txt\``,
    `   - WordPress: upload to site root via File Manager / SFTP`,
    `2. Append the \`robots.txt\` AI crawler allow block to \`https://${domain}/robots.txt\`.`,
    `3. Paste the JSON-LD \`<script type="application/ld+json">\` block inside \`<head>\` on your homepage layout.`,
    `4. Re-verify your live score at: https://signal-suite-api.signalfoundry-labs.workers.dev/audit?domain=${domain}`,
  ].join('\n');
}

export async function handleVerifyAuditFixPack(req: Request, env: Env): Promise<Response> {
  let body: { signature?: string; domain?: string };
  try {
    body = (await req.json()) as { signature?: string; domain?: string };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), {
      status: 400,
      headers: JSON_CORS_HEADERS,
    });
  }

  const signature = String(body.signature ?? '').trim();
  const domain = sanitizeAuditDomain(String(body.domain ?? ''));

  if (!domain) {
    return new Response(JSON.stringify({ error: 'Valid domain is required (e.g. example.com).' }), {
      status: 400,
      headers: JSON_CORS_HEADERS,
    });
  }
  if (!SOLANA_SIG_RE.test(signature)) {
    return new Response(
      JSON.stringify({ error: 'Invalid Solana transaction signature format.' }),
      { status: 400, headers: JSON_CORS_HEADERS }
    );
  }

  if (env.API_KEYS) {
    const existing =
      (await env.API_KEYS.get(`audit_tx:${signature}`)) ||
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
  if (paidUsdc < AUDIT_FIX_PACK_PRICE_USDC) {
    return new Response(
      JSON.stringify({
        error: `No qualifying USDC transfer (>= ${AUDIT_FIX_PACK_PRICE_USDC} USDC) to ${treasury} found in this transaction.`,
        requiredUsdc: AUDIT_FIX_PACK_PRICE_USDC,
        detectedUsdc: paidUsdc,
      }),
      { status: 402, headers: JSON_CORS_HEADERS }
    );
  }

  const audit = await auditAiSearchReadiness(`https://${domain}`, {
    generateDraft: true,
    timeoutMs: 8_000,
  });

  if (env.API_KEYS) {
    await env.API_KEYS.put(
      `audit_tx:${signature}`,
      JSON.stringify({
        domain,
        paidUsdc,
        aiReadinessScore: audit.aiReadinessScore,
        redeemedAt: new Date().toISOString(),
      })
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      domain: audit.domain || domain,
      paidUsdc,
      aiReadinessScore: audit.aiReadinessScore,
      files: {
        llmsTxt: audit.suggestedLlmsTxt,
        robotsTxtPatch: buildRobotsTxtPatch(audit.domain || domain),
        jsonLdHtml: buildJsonLdSnippet(audit),
        deployChecklist: buildDeployChecklist(audit.domain || domain),
      },
    }),
    { status: 200, headers: JSON_CORS_HEADERS }
  );
}

export async function renderAuditStorePage(
  origin: string,
  env: Env,
  rawDomain: string | null
): Promise<string> {
  const treasury = env.SOLANA_TREASURY_WALLET || DEFAULT_SOLANA_TREASURY;
  const domain = rawDomain ? sanitizeAuditDomain(rawDomain) : null;

  let audit: AiSeoAuditResult | null = null;
  if (domain) {
    try {
      audit = await auditAiSearchReadiness(`https://${domain}`, {
        generateDraft: false,
        timeoutMs: 6_000,
      });
    } catch {
      audit = null;
    }
  }

  const payUri = domain
    ? buildSolanaPayUri(
        treasury,
        AUDIT_FIX_PACK_PRICE_USDC,
        `SignalFoundry AI Fix Pack: ${domain}`,
        `AI Search + llms.txt Fix Pack for ${domain}`
      )
    : buildSolanaPayUri(
        treasury,
        AUDIT_FIX_PACK_PRICE_USDC,
        'SignalFoundry AI Search Fix Pack',
        'Custom llms.txt + robots.txt + JSON-LD Fix Pack'
      );
  const qrSvg = renderQrSvg(payUri, { pixelSize: 196, label: 'Solana Pay USDC QR Code' });

  const reportHtml = (() => {
    if (!rawDomain) {
      return `
        <div class="card empty-state">
          <h2>Run a Free Live AI Search Audit</h2>
          <p>Enter any website above to check whether <strong>ChatGPT, Claude, and Perplexity</strong> can read, index, and recommend your product — in 3 seconds.</p>
          <div class="sample-links">
            <span>Try live examples:</span>
            <a href="/audit?domain=calendly.com">calendly.com</a>
            <a href="/audit?domain=linear.app">linear.app</a>
            <a href="/audit?domain=signal-suite-api.signalfoundry-labs.workers.dev">signalfoundry</a>
          </div>
        </div>
      `;
    }
    if (!domain) {
      return `<div class="card error-box">Invalid domain format: <code>${escapeHtml(rawDomain)}</code>. Try a clean hostname like <code>stripe.com</code>.</div>`;
    }
    if (!audit || !audit.reachable) {
      return `<div class="card error-box">Could not reach <code>https://${escapeHtml(domain)}</code> (HTTP ${audit?.httpStatus ?? 0}). Verify the domain is publicly accessible and try again.</div>`;
    }

    const grade = gradeFromScore(audit.aiReadinessScore);
    const blockedBots = Object.entries(audit.aiCrawlers)
      .filter(([, status]) => status === 'disallowed')
      .map(([bot]) => bot);

    const checks = [
      {
        label: '/llms.txt Standard File',
        ok: audit.llmsTxt.exists,
        detail: audit.llmsTxt.exists
          ? `Found (${audit.llmsTxt.byteLength} bytes, ${audit.llmsTxt.markdownLinkCount} links)`
          : 'Missing — AI agents cannot read your canonical product map',
      },
      {
        label: '/llms-full.txt Extended Docs',
        ok: audit.llmsFullTxtExists,
        detail: audit.llmsFullTxtExists ? 'Present' : 'Missing',
      },
      {
        label: 'AI Crawler Access (robots.txt)',
        ok: blockedBots.length === 0,
        detail:
          blockedBots.length === 0
            ? 'No major AI crawlers explicitly blocked'
            : `Blocking: ${blockedBots.join(', ')}`,
      },
      {
        label: 'Structured Data (JSON-LD)',
        ok: audit.jsonLdTypes.length > 0,
        detail:
          audit.jsonLdTypes.length > 0
            ? `Detected: ${audit.jsonLdTypes.slice(0, 5).join(', ')}`
            : 'No JSON-LD Organization/WebSite schema detected',
      },
      {
        label: 'XML Sitemap (/sitemap.xml)',
        ok: audit.hasSitemapXml,
        detail: audit.hasSitemapXml ? 'Detected' : 'Missing or unreachable',
      },
      {
        label: 'OpenGraph & Meta Description',
        ok: audit.openGraphComplete && audit.metaDescription.length > 20,
        detail:
          audit.openGraphComplete && audit.metaDescription.length > 20
            ? 'Complete'
            : 'Incomplete social / LLM snippet metadata',
      },
    ];

    const issuesHtml =
      audit.agencyPitchAngles.length > 0
        ? `<ul class="issues">${audit.agencyPitchAngles.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>`
        : `<p class="muted">Strong baseline! Unlock the Fix Pack to harden your <code>llms.txt</code>, AI crawler policy, and JSON-LD schema.</p>`;

    return `
      <div class="grid">
        <div class="card score-card">
          <div class="score-header">
            <div>
              <div class="eyebrow">LIVE AI SEARCH REPORT</div>
              <h2>${escapeHtml(audit.domain)}</h2>
              <div class="muted">${escapeHtml(audit.title || audit.finalUrl)}</div>
            </div>
            <div class="grade-badge" style="border-color:${grade.color};color:${grade.color}">
              <div class="grade-letter">${grade.letter}</div>
              <div class="grade-score">${audit.aiReadinessScore}/100</div>
            </div>
          </div>
          <div class="grade-label" style="color:${grade.color}">${grade.label}</div>

          <div class="checks">
            ${checks
              .map(
                (c) => `
              <div class="check-row">
                <span class="pill ${c.ok ? 'pass' : 'fail'}">${c.ok ? 'PASS' : 'FIX'}</span>
                <div>
                  <div class="check-title">${escapeHtml(c.label)}</div>
                  <div class="check-detail">${escapeHtml(c.detail)}</div>
                </div>
              </div>`
              )
              .join('')}
          </div>

          <h3>Priority Issues Detected</h3>
          ${issuesHtml}
        </div>

        <div class="card checkout-card">
          <div class="eyebrow">INSTANT SELF-SERVE FIX PACK</div>
          <h2>Fix ${escapeHtml(audit.domain)} in 3 Minutes</h2>
          <p class="muted">Get all 4 custom, ready-to-deploy files generated specifically for <strong>${escapeHtml(audit.domain)}</strong>:</p>
          <ul class="deliverables">
            <li><code>llms.txt</code> — auto-built from your live site &amp; key routes</li>
            <li><code>robots.txt</code> — GPTBot, ClaudeBot &amp; PerplexityBot allow rules</li>
            <li><code>json-ld.html</code> — Organization + WebSite schema snippet</li>
            <li><code>DEPLOY.md</code> — 3-minute Vercel / Cloudflare / WP guide</li>
          </ul>

          <div class="pay-box">
            <div class="pay-top">
              <div>
                <div class="price">$${AUDIT_FIX_PACK_PRICE_USDC} USDC</div>
                <div class="muted">Instant Solana Pay unlock · Zero subscription</div>
              </div>
              <div class="qr">${qrSvg}</div>
            </div>
            <div class="wallet-line">
              Treasury: <code>${escapeHtml(treasury)}</code><br/>
              Mint (USDC): <code>${escapeHtml(SOLANA_USDC_MINT)}</code>
            </div>
            <a class="btn-secondary" href="${escapeHtml(payUri)}">Open in Solana Wallet</a>

            <div class="verify-form">
              <label for="txSig">Paste Solana Tx Signature to Unlock Immediately:</label>
              <input id="txSig" type="text" placeholder="5xK9... (Solana mainnet signature)" />
              <button id="verifyBtn" type="button" onclick="verifyFixPack()">Verify &amp; Unlock Fix Pack</button>
              <div id="verifyMsg" class="verify-msg"></div>
            </div>
          </div>

          <div class="fiat-box">
            <strong>Prefer Card / PayPal?</strong>
            <p class="muted">Pay <strong>$${AUDIT_FIX_PACK_PRICE_FIAT_USD}</strong> via PayPal and include <code>${escapeHtml(audit.domain)}</code> in the note for same-day delivery:</p>
            <a class="btn-paypal" href="${PAYPAL_AUDIT_URL}" target="_blank" rel="noopener">Pay $${AUDIT_FIX_PACK_PRICE_FIAT_USD} via PayPal</a>
          </div>
        </div>
      </div>

      <div id="unlockedPack" class="card unlocked-card" style="display:none;">
        <div class="eyebrow">UNLOCKED · READY TO DEPLOY</div>
        <h2>Your Custom AI Search Fix Pack for ${escapeHtml(audit.domain)}</h2>
        <div class="pack-section">
          <h3>1. /llms.txt</h3>
          <pre id="outLlms"></pre>
        </div>
        <div class="pack-section">
          <h3>2. robots.txt AI Crawler Patch</h3>
          <pre id="outRobots"></pre>
        </div>
        <div class="pack-section">
          <h3>3. JSON-LD Schema (&lt;head&gt; snippet)</h3>
          <pre id="outJsonLd"></pre>
        </div>
        <div class="pack-section">
          <h3>4. 3-Minute Deployment Checklist</h3>
          <pre id="outChecklist"></pre>
        </div>
      </div>

      <script>
        async function verifyFixPack() {
          const sig = document.getElementById('txSig').value.trim();
          const msg = document.getElementById('verifyMsg');
          const btn = document.getElementById('verifyBtn');
          if (!sig) { msg.textContent = 'Please paste your Solana transaction signature.'; msg.className = 'verify-msg err'; return; }
          btn.disabled = true;
          btn.textContent = 'Verifying on Solana Mainnet...';
          msg.textContent = '';
          try {
            const res = await fetch('/v1/audit/fix-pack/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ signature: sig, domain: ${JSON.stringify(audit.domain)} })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              msg.textContent = data.error || 'Verification failed.';
              msg.className = 'verify-msg err';
            } else {
              msg.textContent = 'Verified! (' + data.paidUsdc + ' USDC) — Fix Pack unlocked below.';
              msg.className = 'verify-msg ok';
              document.getElementById('outLlms').textContent = data.files.llmsTxt;
              document.getElementById('outRobots').textContent = data.files.robotsTxtPatch;
              document.getElementById('outJsonLd').textContent = data.files.jsonLdHtml;
              document.getElementById('outChecklist').textContent = data.files.deployChecklist;
              const box = document.getElementById('unlockedPack');
              box.style.display = 'block';
              box.scrollIntoView({ behavior: 'smooth' });
            }
          } catch (e) {
            msg.textContent = 'Network error verifying transaction. Please retry.';
            msg.className = 'verify-msg err';
          } finally {
            btn.disabled = false;
            btn.textContent = 'Verify & Unlock Fix Pack';
          }
        }
      </script>
    `;
  })();

  const pageTitle = domain
    ? `AI Search & llms.txt Audit for ${domain} — SignalFoundry`
    : 'Free AI Search & llms.txt Readiness Audit — SignalFoundry';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="Instant live AI Search & llms.txt readiness scorecard for ChatGPT, Claude, and Perplexity, plus 1-click ready-to-deploy Fix Pack." />
  <style>
    :root { --bg:#090d16; --card:#111827; --border:#1f2937; --text:#f3f4f6; --muted:#9ca3af; --accent:#38bdf8; --green:#22c55e; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--text); line-height:1.5; }
    .wrap { max-width:1100px; margin:0 auto; padding:28px 18px 64px; }
    nav { display:flex; justify-content:space-between; align-items:center; margin-bottom:24px; flex-wrap:wrap; gap:12px; }
    nav a { color:var(--muted); text-decoration:none; margin-left:16px; font-size:14px; }
    nav a:hover { color:#fff; }
    .brand { font-weight:700; color:#fff; font-size:18px; margin-left:0 !important; }
    .hero { text-align:center; margin-bottom:28px; }
    .hero h1 { font-size:clamp(26px,4vw,40px); margin:0 0 10px; }
    .hero p { color:var(--muted); max-width:680px; margin:0 auto 20px; }
    .search-bar { display:flex; gap:10px; max-width:560px; margin:0 auto; }
    .search-bar input { flex:1; padding:12px 14px; border-radius:10px; border:1px solid var(--border); background:#0f172a; color:#fff; font-size:15px; }
    .search-bar button { padding:12px 20px; border-radius:10px; border:0; background:var(--accent); color:#04111d; font-weight:700; cursor:pointer; font-size:15px; }
    .grid { display:grid; grid-template-columns:1.15fr 0.85fr; gap:20px; align-items:start; }
    @media (max-width:860px) { .grid { grid-template-columns:1fr; } }
    .card { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:22px; }
    .eyebrow { font-size:11px; letter-spacing:0.08em; font-weight:700; color:var(--accent); margin-bottom:6px; }
    .muted { color:var(--muted); font-size:14px; }
    .score-header { display:flex; justify-content:space-between; align-items:center; gap:16px; }
    .score-header h2 { margin:0 0 4px; font-size:24px; word-break:break-all; }
    .grade-badge { min-width:84px; text-align:center; border:2px solid; border-radius:12px; padding:8px 10px; }
    .grade-letter { font-size:32px; font-weight:800; line-height:1; }
    .grade-score { font-size:13px; font-weight:600; margin-top:4px; }
    .grade-label { font-weight:700; margin:10px 0 18px; font-size:15px; }
    .checks { display:flex; flex-direction:column; gap:10px; margin-bottom:20px; }
    .check-row { display:flex; gap:12px; align-items:flex-start; background:#0b1220; border:1px solid var(--border); border-radius:10px; padding:10px 12px; }
    .pill { font-size:11px; font-weight:800; padding:3px 8px; border-radius:999px; margin-top:2px; }
    .pill.pass { background:rgba(34,197,94,.16); color:#4ade80; }
    .pill.fail { background:rgba(239,68,68,.16); color:#f87171; }
    .check-title { font-weight:600; font-size:14px; }
    .check-detail { color:var(--muted); font-size:13px; }
    .issues { margin:8px 0 0; padding-left:18px; color:#fca5a5; font-size:14px; }
    .issues li { margin-bottom:6px; }
    .deliverables { padding-left:18px; font-size:14px; margin:10px 0 16px; }
    .deliverables li { margin-bottom:6px; }
    .pay-box { background:#0b1220; border:1px solid #1e3a5f; border-radius:12px; padding:16px; margin-bottom:14px; }
    .pay-top { display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap; }
    .price { font-size:28px; font-weight:800; color:#4ade80; }
    .qr { background:#fff; padding:6px; border-radius:8px; line-height:0; }
    .wallet-line { font-size:11px; color:var(--muted); word-break:break-all; margin:10px 0; }
    .btn-secondary { display:inline-block; width:100%; text-align:center; padding:10px; border-radius:8px; border:1px solid var(--accent); color:var(--accent); text-decoration:none; font-weight:600; font-size:14px; margin-bottom:12px; }
    .verify-form label { display:block; font-size:13px; margin-bottom:6px; color:#d1d5db; }
    .verify-form input { width:100%; padding:10px; border-radius:8px; border:1px solid var(--border); background:#111827; color:#fff; font-size:13px; margin-bottom:8px; }
    .verify-form button { width:100%; padding:11px; border-radius:8px; border:0; background:var(--green); color:#04200e; font-weight:800; cursor:pointer; font-size:14px; }
    .verify-msg { margin-top:8px; font-size:13px; }
    .verify-msg.err { color:#f87171; }
    .verify-msg.ok { color:#4ade80; }
    .fiat-box { background:#0b1220; border:1px solid var(--border); border-radius:12px; padding:14px; font-size:14px; }
    .btn-paypal { display:inline-block; width:100%; text-align:center; padding:10px; border-radius:8px; background:#0070ba; color:#fff; text-decoration:none; font-weight:700; margin-top:8px; }
    .empty-state { text-align:center; max-width:680px; margin:0 auto; }
    .sample-links { margin-top:16px; display:flex; gap:10px; justify-content:center; flex-wrap:wrap; font-size:14px; }
    .sample-links a { color:var(--accent); }
    .error-box { border-color:#ef4444; color:#fca5a5; max-width:680px; margin:0 auto; }
    .unlocked-card { margin-top:24px; border-color:#22c55e; }
    .pack-section { margin-top:16px; }
    .pack-section pre { background:#020617; border:1px solid var(--border); border-radius:10px; padding:14px; overflow-x:auto; font-size:12px; color:#e2e8f0; white-space:pre-wrap; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav>
      <a class="brand" href="/">SignalFoundry</a>
      <div>
        <a href="/audit">AI Audit</a>
        <a href="/kits">Dev Kits</a>
        <a href="/crypto-checkout">API Credits ($1 USDC)</a>
        <a href="/llms.txt">llms.txt</a>
      </div>
    </nav>

    <div class="hero">
      <h1>Is Your Site Invisible to ChatGPT, Claude &amp; Perplexity?</h1>
      <p>Run a free live AI Search &amp; <code>llms.txt</code> diagnostic on any domain — then unlock a custom, ready-to-deploy Fix Pack in 1 click.</p>
      <form class="search-bar" method="GET" action="/audit">
        <input type="text" name="domain" value="${escapeHtml(domain ?? '')}" placeholder="Enter domain (e.g. yourcompany.com)" required />
        <button type="submit">Audit Live</button>
      </form>
    </div>

    ${reportHtml}
  </div>
</body>
</html>`;
}
