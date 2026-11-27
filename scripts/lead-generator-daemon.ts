#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { enrichSmbDomain } from '../packages/core/src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LEADS_DIR = path.join(ROOT, 'distribution', 'leads');

fs.mkdirSync(LEADS_DIR, { recursive: true });

interface RawLeadCandidate {
  source: string;
  companyName: string;
  domain?: string;
  roleTitle: string;
  jobUrl: string;
  contactEmail?: string;
  detectedNeeds: string[];
}

interface EnrichedClientLead extends RawLeadCandidate {
  enrichedDomain: string;
  companyWebsite: string;
  verifiedEmails: string[];
  phones: string[];
  adPixels: string[];
  bookingTools: string[];
  crmTools: string[];
  leadScore: number;
  pitchAngle: string;
  readyToSendPitch: string;
  foundAt: string;
}

const GENERIC_HOSTS = new Set([
  'google.com',
  'drive.google.com',
  'docs.google.com',
  'instagram.com',
  'imgix.net',
  'we-work-remotely.imgix.net',
  'twitter.com',
  'x.com',
  'youtube.com',
  'facebook.com',
  'linkedin.com',
  'github.com',
  'lever.co',
  'greenhouse.io',
  'ashbyhq.com',
  'workable.com',
  'recruitee.com',
  'notion.so',
  'zoom.us',
  'weworkremotely.com',
  'remotive.com',
  'ycombinator.com',
  'news.ycombinator.com',
  'dropbox.com',
  'bit.ly',
  'tinyurl.com',
  't.co',
]);

// Map common company names to clean domains when not in feed
const KNOWN_DOMAINS: Record<string, string> = {
  'elevenlabs': 'elevenlabs.io',
  'outmarket ai': 'outmarket.ai',
  'snowflake': 'snowflake.com',
  'tailscale': 'tailscale.com',
  'wrike': 'wrike.com',
  'abnormal': 'abnormalsecurity.com',
  'abnormal security': 'abnormalsecurity.com',
  'everpure': 'everpure.com',
  'creative force': 'creativeforce.io',
  'telus digital': 'telusdigital.com',
  'mitre media': 'mitremedia.com',
  'coalition technologies': 'coalitiontechnologies.com',
  'bonfire analytics': 'bonfireanalytics.com',
  'joulent': 'joulent.com',
  'bechtel': 'bechtel.com',
  'common prefix': 'commonprefix.com',
  'lemon.io': 'lemon.io',
  'shyftoff': 'shyftoff.com',
  'datadog': 'datadoghq.com',
  'fivetran': 'fivetran.com',
  'clickup': 'clickup.com',
  'mercury': 'mercury.com',
  'rubrik': 'rubrik.com',
  'rubrik job board': 'rubrik.com',
  'famfluence': 'famfluence.com',
  'zscaler': 'zscaler.com',
  'customer.io': 'customer.io',
  'glean': 'glean.com',
  'grafana labs': 'grafana.com',
};

function extractDomainFromText(text: string, fallbackName: string): string {
  const cleanName = fallbackName.toLowerCase().trim();
  if (KNOWN_DOMAINS[cleanName]) return KNOWN_DOMAINS[cleanName];

  // Try finding email domain
  const emailMatch = text.match(/[\w.-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (emailMatch && emailMatch[1]) {
    const host = emailMatch[1].replace(/^www\./, '').toLowerCase();
    if (!GENERIC_HOSTS.has(host) && !host.includes('gmail') && !host.includes('outlook') && !host.includes('yahoo')) {
      return host;
    }
  }

  // Try finding website link
  const urlMatches = text.match(/https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g) || [];
  for (const u of urlMatches) {
    try {
      const host = new URL(u).hostname.replace(/^www\./, '').toLowerCase();
      if (!GENERIC_HOSTS.has(host) && !host.endsWith('.imgix.net') && !host.includes('google.com')) {
        return host;
      }
    } catch {}
  }

  // Fallback to slugified company name
  const slug = cleanName.replace(/[^a-z0-9]/g, '');
  return slug ? `${slug}.com` : '';
}

async function fetchWwrJobs(): Promise<RawLeadCandidate[]> {
  console.log('📡 Fetching WeWorkRemotely RSS feeds...');
  const candidates: RawLeadCandidate[] = [];
  const feeds = [
    'https://weworkremotely.com/categories/remote-sales-and-marketing-jobs.rss',
    'https://weworkremotely.com/remote-jobs.rss',
  ];

  for (const feedUrl of feeds) {
    try {
      const res = await fetch(feedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SignalFoundry/1.0' },
      });
      const xml = await res.text();
      const $ = cheerio.load(xml, { xmlMode: true });

      $('item').each((_, el) => {
        const fullTitle = $(el).find('title').text() || '';
        const link = $(el).find('link').text() || '';
        const description = $(el).find('description').text() || '';

        const parts = fullTitle.split(':');
        if (parts.length >= 2) {
          const companyName = parts[0].trim();
          const roleTitle = parts.slice(1).join(':').trim();
          const lower = (roleTitle + ' ' + description).toLowerCase();

          const needs: string[] = [];
          if (lower.includes('sales') || lower.includes('sdr') || lower.includes('bdr') || lower.includes('account executive') || lower.includes('outbound')) {
            needs.push('Outbound Lead Generation & Verified Contacts');
          }
          if (lower.includes('growth') || lower.includes('acquisition') || lower.includes('demand gen') || lower.includes('marketing')) {
            needs.push('Ad-Pixel & Booking Intent Signals');
          }
          if (lower.includes('scraper') || lower.includes('data engineer') || lower.includes('pricing') || lower.includes('intelligence')) {
            needs.push('SaaS Competitor Pricing & Data Automation');
          }

          if (needs.length > 0) {
            const domain = extractDomainFromText(description + ' ' + link, companyName);
            candidates.push({
              source: 'WeWorkRemotely RSS',
              companyName,
              domain: domain || undefined,
              roleTitle,
              jobUrl: link,
              detectedNeeds: needs,
            });
          }
        }
      });
    } catch (err) {
      console.warn(`WWR fetch error (${feedUrl}):`, (err as Error).message);
    }
  }
  return candidates;
}

async function fetchRemotiveLeads(): Promise<RawLeadCandidate[]> {
  console.log('📡 Fetching Remotive Public API (Sales, Marketing & Data)...');
  const candidates: RawLeadCandidate[] = [];
  const categories = ['sales', 'marketing', 'data'];

  for (const cat of categories) {
    try {
      const res = await fetch(`https://remotive.com/api/remote-jobs?category=${cat}&limit=30`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SignalFoundry/1.0' },
      });
      if (!res.ok) continue;
      const data = await res.json() as { jobs: Array<{ title: string; company_name: string; url: string; description: string }> };

      for (const job of data.jobs || []) {
        const lower = (job.title + ' ' + job.description).toLowerCase();
        const needs: string[] = [];
        if (lower.includes('sales') || lower.includes('account executive') || lower.includes('sdr') || lower.includes('bdr') || lower.includes('outbound')) {
          needs.push('Outbound Lead Generation & Verified Contacts');
        }
        if (lower.includes('growth') || lower.includes('demand gen') || lower.includes('marketing')) {
          needs.push('Ad-Pixel & Booking Intent Signals');
        }
        if (lower.includes('data') || lower.includes('pricing') || lower.includes('scraper') || lower.includes('intelligence')) {
          needs.push('Automated B2B Intelligence APIs');
        }

        if (needs.length > 0) {
          const domain = extractDomainFromText(job.description + ' ' + job.url, job.company_name);
          candidates.push({
            source: 'Remotive API',
            companyName: job.company_name.trim(),
            domain: domain || undefined,
            roleTitle: job.title.trim(),
            jobUrl: job.url,
            detectedNeeds: needs,
          });
        }
      }
    } catch (err) {
      console.warn(`Remotive fetch error (${cat}):`, (err as Error).message);
    }
  }
  return candidates;
}

async function fetchHnHiringLeads(): Promise<RawLeadCandidate[]> {
  console.log('📡 Fetching Hacker News monthly "Who is Hiring" thread...');
  const candidates: RawLeadCandidate[] = [];
  try {
    const searchRes = await fetch('https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&query=Who%20is%20hiring&hitsPerPage=1');
    const searchData = await searchRes.json() as { hits: Array<{ objectID: string; title: string }> };
    const latestStory = searchData.hits?.[0];

    if (!latestStory) {
      console.warn('Could not locate latest HN Who is hiring thread');
      return candidates;
    }

    console.log(`   Found thread: "${latestStory.title}" (ID: ${latestStory.objectID})`);

    const res = await fetch(`https://hn.algolia.com/api/v1/search?tags=comment,story_${latestStory.objectID}&hitsPerPage=100`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    const data = await res.json() as { hits: Array<{ comment_text?: string; parent_id?: number }> };

    for (const hit of data.hits || []) {
      const text = hit.comment_text || '';
      const lower = text.toLowerCase();

      const isSalesOrData = ['sales', 'growth', 'data engineer', 'scraper', 'scraping', 'lead', 'marketing', 'pipeline'].some(k => lower.includes(k));
      if (!isSalesOrData) continue;

      const emails = text.match(/[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/g) || [];
      const clean = text.replace(/<[^>]+>/g, ' ').trim();
      const firstLine = clean.split('\n')[0].slice(0, 100);
      const companyName = firstLine.split('|')[0]?.trim() || 'Tech Startup';

      const domain = extractDomainFromText(text, companyName);

      candidates.push({
        source: `Hacker News ("${latestStory.title.replace('Ask HN: ', '')}")`,
        companyName,
        domain: domain || undefined,
        roleTitle: firstLine,
        jobUrl: `https://news.ycombinator.com/item?id=${latestStory.objectID}`,
        contactEmail: emails[0],
        detectedNeeds: ['B2B Sales Intelligence & Data Feeds'],
      });
    }
  } catch (err) {
    console.warn('HN fetch error:', (err as Error).message);
  }
  return candidates;
}

function generatePitchEmail(lead: {
  companyName: string;
  roleTitle: string;
  domain: string;
  adPixels: string[];
  bookingTools: string[];
  pitchAngle: string;
}): string {
  const adContext = lead.adPixels.length > 0 
    ? `I noticed ${lead.companyName} is actively running ad campaigns (${lead.adPixels.join(', ')} detected on your domain).`
    : `I saw you're currently hiring for "${lead.roleTitle}".`;

  return `Subject: Automated outbound intelligence for ${lead.companyName} (${lead.roleTitle})

Hi ${lead.companyName} Team,

${adContext} As your team scales outbound and pipeline generation, one of the biggest bottlenecks is burning rep hours on stale Apollo contact lists or manually researching prospect tech stacks.

We run SignalFoundry — an open B2B intelligence engine that inspects target domains in real time:
• Detects high-intent ad spenders missing vertical booking tools
• Tracks 14-day ATS hiring velocity spikes across Greenhouse, Lever & Ashby
• Monitors competitor SaaS pricing tier adjustments

Because you're expanding your team, I'd love to generate a free custom dataset of 250 verified high-intent accounts tailored specifically to ${lead.companyName}'s ICP.

You can also test our free live terminal tool or self-serve API here:
• Free CLI: npx signalfoundry-cli enrich ${lead.domain || 'calendly.com'}
• RapidAPI Hub: https://rapidapi.com/dkifer19/api/signalfoundry-b2b-intelligence

Would you be open to seeing the sample dataset for your target accounts?

Best,
David Kifer
Founder, SignalFoundry Labs
dkifer19@gmail.com`;
}

async function run() {
  console.log('🚀 SignalFoundry Autonomous Lead Prospecting Engine Starting...\n');

  const [wwrLeads, remotiveLeads, hnLeads] = await Promise.all([
    fetchWwrJobs(),
    fetchRemotiveLeads(),
    fetchHnHiringLeads(),
  ]);

  const rawCandidates = [...wwrLeads, ...remotiveLeads, ...hnLeads];
  console.log(`\n✔ Aggregated ${rawCandidates.length} high-intent lead candidates from public feeds.`);

  // Pick top 15 distinct companies with clean domains to enrich live
  const seenDomains = new Set<string>();
  const distinctCandidates: RawLeadCandidate[] = [];
  for (const c of rawCandidates) {
    if (!c.domain || GENERIC_HOSTS.has(c.domain)) continue;
    const key = c.domain.toLowerCase();
    if (!seenDomains.has(key)) {
      seenDomains.add(key);
      distinctCandidates.push(c);
    }
    if (distinctCandidates.length >= 15) break;
  }

  console.log(`\n🔍 Running live enrichment across ${distinctCandidates.length} target accounts...`);

  const enrichedLeads: EnrichedClientLead[] = [];

  for (const c of distinctCandidates) {
    const domain = c.domain!;
    console.log(`  Enriching ${c.companyName} (${domain})...`);
    try {
      const enrichment = await enrichSmbDomain(domain, { maxInternalPages: 2, timeoutMs: 8000 });
      
      const detectedPixels: string[] = [];
      if (enrichment.adPixels?.metaPixel) detectedPixels.push('Meta Pixel');
      if (enrichment.adPixels?.googleAds) detectedPixels.push('Google Ads');
      if (enrichment.adPixels?.googleTagManager) detectedPixels.push('GTM');
      if (enrichment.adPixels?.tiktokPixel) detectedPixels.push('TikTok Pixel');
      if (enrichment.adPixels?.linkedinInsight) detectedPixels.push('LinkedIn Insight');

      const booking = [
        ...(enrichment.techStack?.bookingAndScheduling || []),
        ...(enrichment.techStack?.verticalSmbTools || []),
      ];

      const crm = [
        ...(enrichment.techStack?.crmAndMarketing || []),
        ...(enrichment.techStack?.chatAndSupport || []),
      ];

      const emails = [
        ...(c.contactEmail ? [c.contactEmail] : []),
        ...(enrichment.emails || []),
      ];

      const pitch = generatePitchEmail({
        companyName: c.companyName,
        roleTitle: c.roleTitle,
        domain,
        adPixels: detectedPixels,
        bookingTools: booking,
        pitchAngle: enrichment.salesSignals?.pitchAngles?.[0] || 'High-growth outbound data pipeline',
      });

      enrichedLeads.push({
        ...c,
        enrichedDomain: domain,
        companyWebsite: enrichment.finalUrl || `https://${domain}`,
        verifiedEmails: Array.from(new Set(emails)),
        phones: enrichment.phones || [],
        adPixels: detectedPixels,
        bookingTools: booking,
        crmTools: crm,
        leadScore: enrichment.salesSignals?.leadScore ?? 75,
        pitchAngle: enrichment.salesSignals?.pitchAngles?.[0] || 'Scaling outbound sales automation',
        readyToSendPitch: pitch,
        foundAt: new Date().toISOString(),
      });
      console.log(`    ✅ Enriched! Score: ${enrichment.salesSignals?.leadScore ?? 75}/100 | Pixels: ${detectedPixels.length} | Contacts: ${emails.length}`);
    } catch (err) {
      console.warn(`    ⚠️ Failed enriching ${domain}: ${(err as Error).message}`);
    }
  }

  console.log(`\n✔ Successfully generated ${enrichedLeads.length} enriched client prospects with custom pitches!`);

  // Write JSON
  const jsonPath = path.join(LEADS_DIR, 'hot-inbound-leads.json');
  fs.writeFileSync(jsonPath, JSON.stringify(enrichedLeads, null, 2));

  // Write CSV
  const csvHeaders = [
    'Company Name',
    'Domain',
    'Hiring Role',
    'Source',
    'Verified Emails',
    'Ad Pixels',
    'Tech Stack',
    'Lead Score',
    'Pitch Angle',
    'Job URL',
  ];

  function escapeCsv(val: unknown): string {
    const s = Array.isArray(val) ? val.join('; ') : String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  }

  const csvRows = enrichedLeads.map(l => [
    escapeCsv(l.companyName),
    escapeCsv(l.enrichedDomain),
    escapeCsv(l.roleTitle),
    escapeCsv(l.source),
    escapeCsv(l.verifiedEmails.join(', ')),
    escapeCsv(l.adPixels.join(', ')),
    escapeCsv([...l.bookingTools, ...l.crmTools].join(', ')),
    escapeCsv(l.leadScore),
    escapeCsv(l.pitchAngle),
    escapeCsv(l.jobUrl),
  ].join(','));

  const csvContent = [csvHeaders.join(','), ...csvRows].join('\n');
  const csvPath = path.join(LEADS_DIR, 'hot-inbound-leads.csv');
  fs.writeFileSync(csvPath, csvContent);

  // Write Interactive HTML Dashboard
  const htmlPath = path.join(LEADS_DIR, 'LEAD_PROSPECT_PIPELINE.html');
  const htmlCards = enrichedLeads.map((l, i) => `
    <div class="lead-card">
      <div class="lead-header">
        <div>
          <h3>${l.companyName} <span class="score-badge">Score: ${l.leadScore}/100</span></h3>
          <div class="role-title">Hiring: ${l.roleTitle}</div>
          <div class="meta-row">
            <span>🌐 <a href="${l.companyWebsite}" target="_blank">${l.enrichedDomain}</a></span>
            <span>📍 Source: ${l.source}</span>
          </div>
        </div>
        <div>
          ${l.verifiedEmails.length > 0 
            ? `<a href="mailto:${l.verifiedEmails[0]}?subject=${encodeURIComponent(`Automated outbound intelligence for ${l.companyName}`)}&body=${encodeURIComponent(l.readyToSendPitch)}" class="btn-email">✉ Send 1-Click Email (${l.verifiedEmails[0]})</a>`
            : `<a href="${l.jobUrl}" target="_blank" class="btn-view">View Job Post & Apply &rarr;</a>`
          }
        </div>
      </div>

      <div class="signals-grid">
        <div class="signal-tag"><strong>Ad Pixels:</strong> ${l.adPixels.length ? l.adPixels.join(', ') : 'None detected'}</div>
        <div class="signal-tag"><strong>Tools:</strong> ${[...l.bookingTools, ...l.crmTools].join(', ') || 'Standard Tech'}</div>
        <div class="signal-tag"><strong>Contacts:</strong> ${l.verifiedEmails.join(', ') || 'Apply via Job Link'}</div>
      </div>

      <div class="pitch-container">
        <div class="pitch-header">
          <span>Personalized Pitch Email</span>
          <button class="btn-copy" onclick="navigator.clipboard.writeText(document.getElementById('pitch-${i}').innerText); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy Pitch', 2000)">Copy Pitch</button>
        </div>
        <div class="pitch-body" id="pitch-${i}">${l.readyToSendPitch}</div>
      </div>
    </div>
  `).join('');

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SignalFoundry — Live Inbound Prospect Pipeline</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0b0f19; color: #f9fafb; padding: 40px 20px; margin: 0; }
    .container { max-width: 1040px; margin: 0 auto; }
    header { margin-bottom: 30px; border-bottom: 1px solid #1f2937; padding-bottom: 24px; }
    h1 { font-size: 26px; font-weight: 800; display: flex; align-items: center; gap: 12px; margin: 0 0 8px 0; }
    .badge { background: #10b981; color: #042f2e; font-size: 11px; font-weight: 700; padding: 4px 8px; border-radius: 6px; text-transform: uppercase; }
    .subtitle { color: #9ca3af; font-size: 14px; margin-top: 6px; line-height: 1.5; }
    .stats-bar { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin: 24px 0; }
    .stat-box { background: #111827; border: 1px solid #1f2937; border-radius: 8px; padding: 14px 18px; }
    .stat-label { font-size: 11px; text-transform: uppercase; color: #9ca3af; font-weight: 600; }
    .stat-val { font-size: 22px; font-weight: 800; color: #f9fafb; margin-top: 4px; }
    .lead-card { background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 22px; margin-bottom: 24px; transition: border-color 0.15s; }
    .lead-card:hover { border-color: #374151; }
    .lead-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; flex-wrap: wrap; gap: 12px; }
    .lead-header h3 { font-size: 19px; font-weight: 700; display: flex; align-items: center; gap: 10px; margin: 0; }
    .score-badge { font-size: 11px; background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid #3b82f6; padding: 2px 8px; border-radius: 4px; }
    .role-title { font-size: 14px; font-weight: 600; color: #d1d5db; margin-top: 6px; }
    .meta-row { display: flex; gap: 16px; font-size: 12px; color: #9ca3af; margin-top: 6px; }
    .meta-row a { color: #3b82f6; text-decoration: none; font-weight: 500; }
    .signals-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin: 16px 0; font-size: 12px; }
    .signal-tag { background: #1f2937; padding: 8px 12px; border-radius: 6px; border: 1px solid #374151; }
    .pitch-container { background: #030712; border: 1px solid #1f2937; border-radius: 8px; padding: 14px; margin-top: 12px; }
    .pitch-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #9ca3af; }
    .pitch-body { font-size: 12px; white-space: pre-wrap; color: #e5e7eb; line-height: 1.5; font-family: ui-monospace, SFMono-Regular, monospace; }
    .btn-email { background: #10b981; color: white; text-decoration: none; padding: 8px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; }
    .btn-email:hover { background: #059669; }
    .btn-view { background: #1f2937; color: white; text-decoration: none; padding: 8px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; border: 1px solid #374151; }
    .btn-copy { background: #374151; color: white; border: none; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer; }
    .btn-copy:hover { background: #4b5563; }
    .quick-links { display: flex; gap: 14px; margin-top: 16px; }
    .quick-link { color: #60a5fa; text-decoration: none; font-size: 13px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>🎯 SignalFoundry Outbound Prospect Pipeline <span class="badge">Live Enriched</span></h1>
      <div class="subtitle">Real-time prospects aggregated from public hiring RSS & job feeds (WeWorkRemotely, Remotive API, Hacker News Who is Hiring), automatically enriched with live ad pixel tracking & 1-click tailored outreach pitches.</div>
      <div class="stats-bar">
        <div class="stat-box">
          <div class="stat-label">Total Prospects</div>
          <div class="stat-val">${enrichedLeads.length}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Running Paid Ads</div>
          <div class="stat-val">${enrichedLeads.filter(l => l.adPixels.length > 0).length}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Direct Contacts Found</div>
          <div class="stat-val">${enrichedLeads.filter(l => l.verifiedEmails.length > 0).length}</div>
        </div>
      </div>
      <div class="quick-links">
        <a href="hot-inbound-leads.csv" download class="quick-link">📥 Download CSV Feed</a>
        <a href="hot-inbound-leads.json" download class="quick-link">📦 Download JSON Feed</a>
      </div>
    </header>
    ${htmlCards}
  </div>
</body>
</html>`;

  fs.writeFileSync(htmlPath, htmlContent);

  console.log(`\n🎉 Pipeline Generated Successfully!`);
  console.log(`  • CSV Feed:    ${csvPath}`);
  console.log(`  • JSON Feed:   ${jsonPath}`);
  console.log(`  • Dashboard:   ${htmlPath}\n`);
}

run().catch(err => {
  console.error('Fatal lead daemon error:', err);
  process.exit(1);
});
