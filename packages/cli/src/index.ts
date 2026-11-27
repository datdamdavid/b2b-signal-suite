#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const API_BASE = (process.env.SIGNALFOUNDRY_API_URL || 'https://signal-suite-api.signalfoundry-labs.workers.dev').replace(/\/+$/, '');
const API_KEY = (process.env.SIGNALFOUNDRY_API_KEY || '').trim();
const UPGRADE_URL = 'https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ';

const HELP_TEXT = `
SignalFoundry CLI — Outbound B2B Intelligence, Hiring & Pricing Signals

USAGE:
  npx signalfoundry-cli <command> [arguments] [options]

COMMANDS:
  enrich <domain>             Enrich SMB domain with ad pixels, booking tech & contacts
  hiring <target>             Extract hiring velocity & tech stack from Greenhouse/Lever/Ashby
  pricing <url>               Extract normalized SaaS pricing tiers & detect plan changes
  audit <url>                 Audit website AI-search (GEO) readiness, robots.txt & llms.txt
  compliance <domain>         Audit enterprise compliance (SOC2, ISO27001, HIPAA, trust centers)
  usage                       Inspect active API key status, quotas and remaining credits
  help                        Show this help text

OPTIONS:
  --key <api-key>             SignalFoundry Pro API key (or set SIGNALFOUNDRY_API_KEY)
  --out <output.csv>          Output file path for batch commands (default: enriched.csv)
  --json                      Output raw JSON instead of human-formatted summary

EXAMPLES:
  npx signalfoundry-cli enrich acmeplumbing.com
  npx signalfoundry-cli hiring ashby:linear
  npx signalfoundry-cli pricing https://linear.app/pricing
  npx signalfoundry-cli audit https://cloudflare.com
  npx signalfoundry-cli batch leads.csv --out scored-leads.csv

Get an unlimited API key with 25,000 monthly credits: ${UPGRADE_URL}
`;

function getArg(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx < process.argv.length - 1) {
    return process.argv[idx + 1];
  }
  return null;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

async function apiRequest(endpoint: string, body?: Record<string, unknown>, key?: string) {
  const activeKey = key || getArg('--key') || API_KEY;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'signalfoundry-cli/1.0.1',
  };
  if (activeKey) {
    headers['X-API-Key'] = activeKey;
  }

  const url = `${API_BASE}${endpoint}`;
  try {
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const txt = await res.text();
    let data: Record<string, unknown>;
    try { data = JSON.parse(txt); } catch { data = { error: res.status === 429 ? 'Rate limited. Get an API key: ' + UPGRADE_URL : 'Unexpected non-JSON response (HTTP ' + res.status + ')' }; }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: { error: (err as Error).message } };
  }
}

async function handleEnrich(domain: string, isJson: boolean) {
  if (!domain) {
    console.error('Error: Please specify a domain to enrich (e.g., npx signalfoundry-cli enrich acmeplumbing.com)');
    process.exit(1);
  }

  const activeKey = getArg('--key') || API_KEY;
  const endpoint = activeKey ? '/v1/enrich/domain' : '/v1/demo/enrich';

  if (!activeKey) {
    console.log('\x1b[33m%s\x1b[0m', 'ℹ Free Demo Mode: No API key provided. Using rate-limited sandbox.');
  }

  console.log(`Analyzing ${domain}...`);
  const res = await apiRequest(endpoint, { domain, maxInternalPages: 2 });

  if (isJson) {
    console.log(JSON.stringify(res.data, null, 2));
    return;
  }

  if (!res.ok) {
    console.error(`\x1b[31mError (${res.status}):\x1b[0m`, res.data.error || res.data);
    return;
  }

  const raw = res.data as Record<string, any>;
  const d = (raw.result || raw) as Record<string, any>;
  const pixels = Object.entries({ 'Meta Pixel': d.adPixels?.metaPixel, 'Google Ads': d.adPixels?.googleAds, GTM: d.adPixels?.googleTagManager, GA4: d.adPixels?.googleAnalytics4, TikTok: d.adPixels?.tiktokPixel, LinkedIn: d.adPixels?.linkedinInsight }).filter(([, v]) => v).map(([k]) => k);
  const t = d.techStack || {};
  const join = (a?: string[]) => (a && a.length ? a.join(', ') : 'None detected');
  console.log('\n\x1b[32m✔ Enrichment Complete\x1b[0m');
  console.log(`\x1b[1mDomain:\x1b[0m           ${d.domain || domain}`);
  console.log(`\x1b[1mTitle:\x1b[0m            ${d.title || 'N/A'}`);
  console.log(`\x1b[1mOutbound Score:\x1b[0m   ${d.salesSignals?.leadScore ?? 'N/A'}/100`);
  console.log(`\x1b[1mAd Pixels:\x1b[0m        ${join(pixels)}`);
  console.log(`\x1b[1mBooking Stack:\x1b[0m    ${join([...(t.bookingAndScheduling || []), ...(t.verticalSmbTools || [])])}`);
  console.log(`\x1b[1mCRM & Chat:\x1b[0m       ${join([...(t.crmAndMarketing || []), ...(t.chatAndSupport || [])])}`);
  console.log(`\x1b[1mPitch Angle:\x1b[0m      ${d.salesSignals?.pitchAngles?.[0] || 'Standard Tech Outreach'}`);
  console.log(`\x1b[1mEmails:\x1b[0m           ${join(d.emails)}`);
  console.log(`\x1b[1mPhones:\x1b[0m           ${join(d.phones)}`);

  if (!activeKey) {
    console.log(`\n\x1b[36mUpgrade for 25,000 monthly checks across all APIs: ${UPGRADE_URL}\x1b[0m`);
  }
}

async function handleHiring(target: string, isJson: boolean) {
  if (!target) {
    console.error('Error: Please specify target ATS (e.g. ashby:linear or greenhouse:figma)');
    process.exit(1);
  }

  console.log(`Extracting hiring signals for ${target}...`);
  const res = await apiRequest('/v1/signals/hiring', { target });

  if (isJson) {
    console.log(JSON.stringify(res.data, null, 2));
    return;
  }

  if (!res.ok) {
    console.error(`\x1b[31mError (${res.status}):\x1b[0m`, res.data.error || res.data);
    return;
  }

  const d = res.data as Record<string, any>;
  console.log('\n\x1b[32m✔ Hiring Intent Analyzed\x1b[0m');
  console.log(`\x1b[1mATS Platform:\x1b[0m     ${d.atsPlatform}`);
  console.log(`\x1b[1mOpen Roles:\x1b[0m       ${d.openRoleCount}`);
  console.log(`\x1b[1mRoles (14 Days):\x1b[0m  ${d.rolesPostedLast14Days}`);
  console.log(`\x1b[1mRemote %:\x1b[0m         ${d.remotePercentage}%`);
  console.log(`\x1b[1mTech Stack:\x1b[0m       ${d.detectedTech?.join(', ') || 'None detected'}`);
  console.log(`\x1b[1mBuying Signals:\x1b[0m   ${d.buyingSignals?.hiringVelocitySpike ? '⚡ Velocity Surge' : 'Normal velocity'}`);
}

async function handlePricing(url: string, isJson: boolean) {
  if (!url) {
    console.error('Error: Please specify pricing URL (e.g. https://linear.app/pricing)');
    process.exit(1);
  }

  console.log(`Parsing pricing tiers for ${url}...`);
  const res = await apiRequest('/v1/monitor/pricing', { url });

  if (isJson) {
    console.log(JSON.stringify(res.data, null, 2));
    return;
  }

  if (!res.ok) {
    console.error(`\x1b[31mError (${res.status}):\x1b[0m`, res.data.error || res.data);
    return;
  }

  const d = res.data as Record<string, any>;
  console.log('\n\x1b[32m✔ SaaS Pricing Extracted\x1b[0m');
  console.log(`\x1b[1mHas Free Tier:\x1b[0m    ${d.hasFreeTier ? 'Yes' : 'No'}`);
  console.log(`\x1b[1mPlan Count:\x1b[0m       ${d.plans?.length || 0}`);
  for (const p of d.plans || []) {
    console.log(`  • \x1b[1m${p.name}\x1b[0m: $${p.monthlyPrice ?? 'Custom'}/mo ($${p.annualPrice ?? 'Custom'}/yr) [${p.billingModel}]`);
  }
}

async function handleAudit(url: string, isJson: boolean) {
  if (!url) {
    console.error('Error: Please specify URL to audit (e.g. https://cloudflare.com)');
    process.exit(1);
  }

  console.log(`Auditing AI search readiness for ${url}...`);
  const res = await apiRequest('/v1/audit/ai-readiness', { url, generateDraft: true });

  if (isJson) {
    console.log(JSON.stringify(res.data, null, 2));
    return;
  }

  if (!res.ok) {
    console.error(`\x1b[31mError (${res.status}):\x1b[0m`, res.data.error || res.data);
    return;
  }

  const d = res.data as Record<string, any>;
  console.log('\n\x1b[32m✔ AI-SEO (GEO) Audit Complete\x1b[0m');
  console.log(`\x1b[1mAI Readiness Score:\x1b[0m ${d.aiReadinessScore}/100`);
  console.log(`\x1b[1mHas llms.txt:\x1b[0m       ${d.hasLlmsTxt ? 'Yes' : 'No'}`);
  console.log(`\x1b[1mGPTBot Access:\x1b[0m      ${d.aiCrawlers?.GPTBot || 'unspecified'}`);
  console.log(`\x1b[1mClaudeBot Access:\x1b[0m   ${d.aiCrawlers?.ClaudeBot || 'unspecified'}`);
  console.log(`\x1b[1mStructured Data:\x1b[0m    ${d.jsonLdTypes?.join(', ') || 'None found'}`);
  console.log(`\x1b[1mGaps & Angles:\x1b[0m      ${d.agencyPitchAngles?.join('; ') || 'Fully optimized'}`);
}

async function handleCompliance(domainOrUrl: string, isJson: boolean) {
  if (!domainOrUrl) {
    console.error('Error: Please specify domain or URL to audit compliance (e.g. npx signalfoundry-cli compliance figma.com)');
    process.exit(1);
  }

  console.log(`Auditing B2B security & compliance signals for ${domainOrUrl}...`);
  const res = await apiRequest('/v1/audit/compliance', { domain: domainOrUrl });

  if (isJson) {
    console.log(JSON.stringify(res.data, null, 2));
    return;
  }

  if (!res.ok) {
    console.error(`\x1b[31mError (${res.status}):\x1b[0m`, res.data.error || res.data);
    return;
  }

  const d = res.data as Record<string, any>;
  console.log('\n\x1b[32m✔ Security & Compliance Audit Complete\x1b[0m');
  console.log(`\x1b[1mDomain:\x1b[0m              ${d.domain || domainOrUrl}`);
  console.log(`\x1b[1mTrust Score:\x1b[0m         ${d.securityScore ?? d.complianceScore ?? 0}/100`);
  console.log(`\x1b[1mCertifications:\x1b[0m      ${d.complianceBadges?.length ? d.complianceBadges.join(', ') : (d.frameworksDetected?.join(', ') || 'None detected')}`);
  console.log(`\x1b[1mTrust Center:\x1b[0m        ${d.trustCenter?.provider || d.trustCenterPlatform || 'None'}`);
  console.log(`\x1b[1msecurity.txt:\x1b[0m        ${(d.securityTxt?.exists ?? d.hasSecurityTxt) ? 'Valid (RFC 9116)' : 'Missing'}`);
  console.log(`\x1b[1mGaps & Angles:\x1b[0m       ${d.complianceGaps?.join('; ') || 'Fully compliant'}`);
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const target = args[1];
  const isJson = hasFlag('--json');

  if (!command || command === 'help' || hasFlag('-h') || hasFlag('--help')) {
    console.log(HELP_TEXT);
    return;
  }

  switch (command) {
    case 'enrich':
      await handleEnrich(target, isJson);
      break;
    case 'hiring':
      await handleHiring(target, isJson);
      break;
    case 'pricing':
      await handlePricing(target, isJson);
      break;
    case 'audit':
      await handleAudit(target, isJson);
      break;
    case 'compliance':
      await handleCompliance(target, isJson);
      break;
    case 'usage':
      console.log('Inspecting active key usage...');
      const usageRes = await apiRequest('/v1/account/usage');
      console.log(JSON.stringify(usageRes.data, null, 2));
      break;
    default:
      console.error(`Unknown command: "${command}". Run npx signalfoundry-cli help for usage.`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal CLI error:', err);
  process.exit(1);
});
