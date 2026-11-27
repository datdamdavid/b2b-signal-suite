#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  enrichSmbDomain,
  fetchCompanyHiringSignals,
  analyzePricingPage,
  auditAiSearchReadiness,
} from '../packages/core/src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'distribution', 'data-products');
const DATASET_DIR = path.join(OUT_DIR, 'datasets');

fs.mkdirSync(DATASET_DIR, { recursive: true });

function escapeCsv(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = Array.isArray(val) ? val.join('; ') : typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function writeCsv(filepath: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
  ];
  fs.writeFileSync(filepath, lines.join('\n'), 'utf8');
}

async function generateHiringDataset() {
  console.log('Generating Dataset 1: High-Growth Startups & Tech Hiring Intent...');
  const targets = [
    'ashby:linear',
    'greenhouse:figma',
    'lever:spotify',
    'ashby:ramp',
    'greenhouse:cloudflare',
    'ashby:retool',
    'greenhouse:datadog',
    'lever:reddit',
  ];

  const records: Record<string, unknown>[] = [];

  for (const target of targets) {
    try {
      console.log(`  Extracting hiring signals for ${target}...`);
      const signals = await fetchCompanyHiringSignals(target, { maxJobsPerCompany: 50 });
      if (!signals.error) {
        records.push({
          companySlug: target.split(':')[1] || target,
          atsPlatform: signals.atsPlatform,
          boardUrl: signals.boardUrl,
          openRoleCount: signals.openRoleCount,
          rolesPostedLast14Days: signals.rolesPostedLast14Days,
          remotePercentage: signals.remotePercentage,
          detectedTechStack: signals.detectedTech?.join('; ') || '',
          topDepartments: signals.topHiringDepartments?.join('; ') || '',
          activeSecurityHiring: signals.buyingSignals?.activeSecurityComplianceHiring || false,
          activeAiDataHiring: signals.buyingSignals?.activeAiDataHiring || false,
          hiringSurgeDetected: signals.buyingSignals?.hiringVelocitySpike || false,
          sampleOpenRoles: signals.openRoles?.slice(0, 3).map((r) => `${r.title} (${r.location || 'Remote'})`).join('; ') || '',
          extractedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn(`  Failed ${target}:`, (err as Error).message);
    }
  }

  const fullPath = path.join(DATASET_DIR, 'b2b-tech-hiring-signals-feed.csv');
  const previewPath = path.join(DATASET_DIR, 'b2b-tech-hiring-signals-sample.csv');
  writeCsv(fullPath, records);
  writeCsv(previewPath, records.slice(0, 3));
  fs.writeFileSync(
    path.join(DATASET_DIR, 'b2b-tech-hiring-signals.json'),
    JSON.stringify(records, null, 2),
    'utf8'
  );
  console.log(`  ✓ Wrote ${records.length} records to ${fullPath}`);
}

async function generateSmbDataset() {
  console.log('Generating Dataset 2: SMB Paid Ad Spenders & Tech Gap Signals...');
  const domains = [
    'calendly.com',
    'toasttab.com',
    'servicetitan.com',
    'housecallpro.com',
    'gohighlevel.com',
    'mindbodyonline.com',
  ];

  const records: Record<string, unknown>[] = [];

  for (const domain of domains) {
    try {
      console.log(`  Enriching SMB domain ${domain}...`);
      const res = await enrichSmbDomain(domain, { maxInternalPages: 1, timeoutMs: 10000 });
      if (!res.error) {
        records.push({
          domain: res.domain,
          pageTitle: res.title || '',
          hasPaidAdPixels: res.hasAdPixels,
          detectedAdPixels: res.detectedAdPixels?.join('; ') || '',
          verticalBookingTools: res.techStack?.verticalSmbTools?.join('; ') || '',
          crmAndLiveChat: res.techStack?.crmAndChatTools?.join('; ') || '',
          outboundLeadScore: res.salesSignals?.leadScore || 0,
          primaryPitchAngle: res.salesSignals?.pitchAngles?.[0] || 'Standard Tech Outreach',
          verifiedEmails: res.contacts?.emails?.join('; ') || '',
          phoneNumbers: res.contacts?.phones?.join('; ') || '',
          socialProfiles: Object.entries(res.contacts?.socials || {})
            .map(([k, v]) => `${k}: ${v}`)
            .join('; '),
          hasGoogleTagManager: res.techStack?.analyticsAndTags?.includes('Google Tag Manager') || false,
          hasMetaPixel: res.detectedAdPixels?.includes('Meta Pixel (Facebook)') || false,
          hasGoogleAds: res.detectedAdPixels?.includes('Google Ads') || false,
          extractedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn(`  Failed ${domain}:`, (err as Error).message);
    }
  }

  const fullPath = path.join(DATASET_DIR, 'smb-ad-spenders-booking-gaps.csv');
  const previewPath = path.join(DATASET_DIR, 'smb-ad-spenders-booking-gaps-sample.csv');
  writeCsv(fullPath, records);
  writeCsv(previewPath, records.slice(0, 3));
  fs.writeFileSync(
    path.join(DATASET_DIR, 'smb-ad-spenders-booking-gaps.json'),
    JSON.stringify(records, null, 2),
    'utf8'
  );
  console.log(`  ✓ Wrote ${records.length} records to ${fullPath}`);
}

async function generatePricingDataset() {
  console.log('Generating Dataset 3: SaaS Competitor Pricing Tiers & Plan Benchmarks...');
  const pricingPages = [
    'https://linear.app/pricing',
    'https://raycast.com/pricing',
    'https://resend.com/pricing',
    'https://supabase.com/pricing',
  ];

  const records: Record<string, unknown>[] = [];

  for (const pageUrl of pricingPages) {
    try {
      console.log(`  Parsing pricing page ${pageUrl}...`);
      const analysis = await analyzePricingPage(pageUrl, { timeoutMs: 12000 });
      if (!analysis.error) {
        for (const plan of analysis.plans || []) {
          records.push({
            companyUrl: pageUrl,
            planName: plan.name,
            monthlyPriceUsd: plan.monthlyPrice,
            annualPriceUsd: plan.annualPrice,
            currency: plan.currency,
            billingModel: plan.billingModel,
            isFreeTier: plan.isFreeTier,
            hasFreeTrial: plan.hasFreeTrial,
            featureCount: plan.features?.length || 0,
            sampleFeatures: plan.features?.slice(0, 4).join('; ') || '',
            fingerprint: analysis.fingerprint,
            extractedAt: new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      console.warn(`  Failed ${pageUrl}:`, (err as Error).message);
    }
  }

  const fullPath = path.join(DATASET_DIR, 'saas-pricing-benchmark-database.csv');
  const previewPath = path.join(DATASET_DIR, 'saas-pricing-benchmark-sample.csv');
  writeCsv(fullPath, records);
  writeCsv(previewPath, records.slice(0, 3));
  fs.writeFileSync(
    path.join(DATASET_DIR, 'saas-pricing-benchmark-database.json'),
    JSON.stringify(records, null, 2),
    'utf8'
  );
  console.log(`  ✓ Wrote ${records.length} records to ${fullPath}`);
}

async function generateAiSeoDataset() {
  console.log('Generating Dataset 4: Enterprise AI Search (GEO) & llms.txt Readiness...');
  const sites = [
    'https://cloudflare.com',
    'https://calendly.com',
    'https://linear.app',
    'https://stripe.com',
  ];

  const records: Record<string, unknown>[] = [];

  for (const site of sites) {
    try {
      console.log(`  Auditing AI search readiness for ${site}...`);
      const audit = await auditAiSearchReadiness(site, { generateDraft: true, timeoutMs: 10000 });
      if (!audit.error) {
        records.push({
          siteUrl: audit.url,
          aiReadinessScore: audit.aiReadinessScore,
          hasLlmsTxt: audit.hasLlmsTxt,
          llmsTxtUrl: audit.llmsTxt?.url || '',
          gptBotPolicy: audit.aiCrawlers?.GPTBot || 'unspecified',
          claudeBotPolicy: audit.aiCrawlers?.ClaudeBot || 'unspecified',
          perplexityBotPolicy: audit.aiCrawlers?.PerplexityBot || 'unspecified',
          hasJsonLd: (audit.jsonLdTypes?.length || 0) > 0,
          detectedStructuredDataTypes: audit.jsonLdTypes?.join('; ') || '',
          agencyPitchAngles: audit.agencyPitchAngles?.join('; ') || '',
          hasSitemap: audit.hasSitemapXml,
          extractedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn(`  Failed ${site}:`, (err as Error).message);
    }
  }

  const fullPath = path.join(DATASET_DIR, 'enterprise-ai-seo-readiness.csv');
  const previewPath = path.join(DATASET_DIR, 'enterprise-ai-seo-readiness-sample.csv');
  writeCsv(fullPath, records);
  writeCsv(previewPath, records.slice(0, 3));
  fs.writeFileSync(
    path.join(DATASET_DIR, 'enterprise-ai-seo-readiness.json'),
    JSON.stringify(records, null, 2),
    'utf8'
  );
  console.log(`  ✓ Wrote ${records.length} records to ${fullPath}`);
}

async function main() {
  console.log('Starting automated Data Products & B2B Data Drops generator...\n');
  await generateHiringDataset();
  await generateSmbDataset();
  await generatePricingDataset();
  await generateAiSeoDataset();
  console.log('\nAll data products generated successfully in distribution/data-products/datasets!');
}

main().catch((err) => {
  console.error('Fatal data products generation error:', err);
  process.exit(1);
});
