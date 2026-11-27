#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const ACTORS = [
  {
    id: 'Ewvgx3iHQnJEawYCr',
    slug: 'smb-lead-pixel-tech-enricher',
    seoTitle: 'SMB Ad Pixel, Booking Tech & Contact Enricher',
    seoDescription:
      'Enrich local business and Google Maps domains with Meta/Google/TikTok ad pixels, ServiceTitan/Jobber/Calendly booking tech, verified emails, phones, and cold email pitch angles.',
    categories: ['LEAD_GENERATION', 'MARKETING', 'AI'],
    eventName: 'domain-enriched',
    eventTitle: 'Domain enriched',
    eventDescription:
      'Charged per reachable domain enriched with ad pixels, booking stack, contacts, and outreach pitch angles.',
    eventPriceUsd: 0.004,
  },
  {
    id: 'KWVNKzqe7O2EWS5aO',
    slug: 'ats-tech-hiring-intent-signals',
    seoTitle: 'ATS Hiring Intent & Tech Stack Scraper',
    seoDescription:
      'Extract B2B buying intent, company tech stacks (Snowflake, dbt, SOC 2, OpenAI, Clay, Salesforce), salary bands, and hiring velocity from Greenhouse, Lever, Ashby, and Workable.',
    categories: ['LEAD_GENERATION', 'JOBS', 'AI'],
    eventName: 'company-board-analyzed',
    eventTitle: 'Company ATS board analyzed',
    eventDescription:
      'Charged per company ATS job board analyzed for open roles, tech stack, and buying signals.',
    eventPriceUsd: 0.015,
  },
  {
    id: '0D4yQMKLNvqgdlaya',
    slug: 'saas-pricing-tier-diff-monitor',
    seoTitle: 'SaaS Pricing Page Extractor & Plan-Diff Monitor',
    seoDescription:
      'Extract SaaS pricing tiers into normalized JSON and monitor competitor price hikes, plan changes, and free tier removals across scheduled runs.',
    categories: ['ECOMMERCE', 'MARKETING', 'AI'],
    eventName: 'pricing-page-analyzed',
    eventTitle: 'Pricing page analyzed',
    eventDescription:
      'Charged per reachable SaaS pricing page parsed and compared against baseline snapshot.',
    eventPriceUsd: 0.02,
  },
  {
    id: 'ElAA49Aq27PD8bi4B',
    slug: 'ai-seo-llms-txt-geo-auditor',
    seoTitle: 'AI SEO & llms.txt GEO Readiness Auditor',
    seoDescription:
      'Audit websites for AI search visibility (GPTBot, ClaudeBot, PerplexityBot robots.txt rules, llms.txt, JSON-LD) and auto-generate ready-to-deploy llms.txt drafts.',
    categories: ['SEO_TOOLS', 'MARKETING', 'AI'],
    eventName: 'site-ai-audited',
    eventTitle: 'Website AI-SEO audited',
    eventDescription:
      'Charged per reachable website audited for AI crawler policies, llms.txt, structured data, and draft generation.',
    eventPriceUsd: 0.006,
  },
  {
    id: 'yxY6HhrVUP7nwXxVp',
    slug: 'b2b-security-compliance-auditor',
    seoTitle: 'B2B Security, Trust Center & Compliance Auditor',
    seoDescription:
      'Audit company websites for SOC 2 Type II, ISO 27001, HIPAA compliance certifications, Trust Centers (Vanta, Drata, SafeBase), and RFC 9116 security.txt policies.',
    categories: ['LEAD_GENERATION', 'DEVELOPER_TOOLS', 'AI'],
    eventName: 'domain-compliance-audited',
    eventTitle: 'Domain compliance audited',
    eventDescription:
      'Charged per reachable domain audited for SOC 2, ISO 27001, HIPAA, Trust Centers, and security.txt.',
    eventPriceUsd: 0.025,
  },
];

let failures = 0;

for (const actor of ACTORS) {
  const payload = {
    isPublic: true,
    seoTitle: actor.seoTitle,
    seoDescription: actor.seoDescription,
    categories: actor.categories,
    pricingInfos: [
      {
        pricingModel: 'PAY_PER_EVENT',
        pricingPerEvent: {
          actorChargeEvents: {
            [actor.eventName]: {
              eventTitle: actor.eventTitle,
              eventDescription: actor.eventDescription,
              eventPriceUsd: actor.eventPriceUsd,
            },
          },
        },
      },
    ],
  };

  console.log(`\n→ Publishing & enabling PPE ($${actor.eventPriceUsd}) on ${actor.slug} (${actor.id})...`);
  const res = spawnSync(
    'npx',
    ['--yes', 'apify-cli', 'api', 'PUT', `/v2/actors/${actor.id}`, '-d', JSON.stringify(payload)],
    { encoding: 'utf8' }
  );

  if (res.status !== 0 || /"error"/.test(res.stdout)) {
    failures++;
    console.error(`  ✗ Failed for ${actor.slug}:`);
    console.error(res.stderr || res.stdout);
  } else {
    console.log(`  ✓ Live on Apify Store: https://apify.com/signalfoundry-labs/${actor.slug}`);
  }
}

if (failures > 0) {
  console.error(
    `\n${failures} Actor(s) could not be monetized yet. Ensure your Payout/Billing Info is saved at:\nhttps://console.apify.com/actors/Ewvgx3iHQnJEawYCr/publication\nThen re-run: npm run monetize:apify`
  );
  process.exit(1);
}

console.log('\nAll 4 Apify Store Actors are PUBLIC and MONETIZED via Pay-Per-Event!');
