#!/usr/bin/env node
/**
 * SignalFoundry AI Search Fix-Pack Prospecting Scanner
 * Scans target B2B SaaS / Web3 / AI domains via the live /audit storefront,
 * identifies domains with low AI Search / llms.txt readiness, and generates
 * personalized, value-first outreach cards with live scorecard URLs.
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://signal-suite-api.signalfoundry-labs.workers.dev';
const OUT_MD = '/home/david/projects/b2b-signal-suite/bounties/audit-fix-pack-prospects.md';

const DEFAULT_TARGETS = [
  'cal.com',
  'dub.co',
  'posthog.com',
  'plausible.io',
  'resend.com',
  'turso.tech',
  'fly.io',
  'railway.com',
  'trigger.dev',
  'inngest.com',
  'jup.ag',
  'phantom.com',
  'helius.dev',
  'drift.trade',
  'meteora.ag',
];

async function probeDomain(domain) {
  const url = `${ORIGIN}/audit?domain=${encodeURIComponent(domain)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  const html = await res.text();
  const scoreMatch = html.match(/class="grade-score">(\d+)\/100</);
  const gradeMatch = html.match(/class="grade-letter">([A-F])</);
  const missingLlms = html.includes('Missing — AI agents cannot read your canonical product map');
  const score = scoreMatch ? Number(scoreMatch[1]) : null;
  const grade = gradeMatch ? gradeMatch[1] : null;
  return { domain, url, score, grade, missingLlms };
}

async function main() {
  const args = process.argv.slice(2);
  const targets = args.length > 0 ? args : DEFAULT_TARGETS;
  const results = [];

  for (const domain of targets) {
    try {
      const r = await probeDomain(domain);
      if (r.score !== null) {
        results.push(r);
        console.log(`${r.domain.padEnd(18)} Grade ${r.grade} (${String(r.score).padStart(3)}/100) llms.txt=${r.missingLlms ? 'MISSING' : 'ok'}`);
      } else {
        console.log(`${domain.padEnd(18)} unreachable/blocked`);
      }
    } catch (err) {
      console.log(`${domain.padEnd(18)} error: ${err.message}`);
    }
  }

  const hot = results
    .filter((r) => r.missingLlms || r.score < 65)
    .sort((a, b) => (a.score ?? 100) - (b.score ?? 100));

  const lines = [
    `# AI Search & llms.txt Fix-Pack Hot Prospects`,
    ``,
    `> Generated: ${new Date().toISOString()} | Storefront: ${ORIGIN}/audit`,
    `> Pricing: **$9 USDC** (instant Solana Pay self-serve unlock) or **$15 PayPal** (\`paypal.me/davidkifer93/15\`).`,
    ``,
    `| Domain | Grade | Score | /llms.txt | Live Personalized Audit URL |`,
    `| :--- | :---: | :---: | :---: | :--- |`,
    ...hot.map(
      (r) =>
        `| \`${r.domain}\` | **${r.grade}** | ${r.score}/100 | ${r.missingLlms ? 'MISSING' : 'Present'} | ${r.url} |`
    ),
    ``,
    `## Ready-to-Send Value-First Outreach Templates (Top 5)`,
    ``,
    ...hot.slice(0, 5).flatMap((r, i) => [
      `### ${i + 1}. ${r.domain} (Grade ${r.grade} — ${r.score}/100)`,
      `> Ran a quick live AI Search (ChatGPT/Claude/Perplexity) check on \`${r.domain}\` — it scored **${r.score}/100 (Grade ${r.grade})**${r.missingLlms ? ' and is missing `/llms.txt`' : ''}. Free live scorecard here: ${r.url} (if you want the pre-built \`llms.txt\` + AI crawler \`robots.txt\` + JSON-LD fix pack, there's a 1-click $9 USDC / $15 unlock right on the report).`,
      ``,
    ]),
  ];

  fs.mkdirSync(path.dirname(OUT_MD), { recursive: true });
  fs.writeFileSync(OUT_MD, lines.join('\n'), 'utf8');
  console.log(`\nSaved ${hot.length} hot prospects to ${OUT_MD}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
