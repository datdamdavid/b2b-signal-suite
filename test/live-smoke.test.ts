import { describe, expect, it } from 'vitest';
import {
  analyzePricingPage,
  auditAiSearchReadiness,
  enrichSmbDomain,
  fetchCompanyHiringSignals,
} from '../packages/core/src/index.js';

const runLive = process.env.LIVE_SMOKE === '1';

describe.skipIf(!runLive)('Live Network Smoke Tests (All 4 Revenue Engines)', () => {
  it(
    'enriches a live production domain (Product #1)',
    async () => {
      const res = await enrichSmbDomain('https://calendly.com', { maxInternalPages: 1 });
      expect(res.reachable).toBe(true);
      expect(res.domain).toBe('calendly.com');
      expect(res.title.length).toBeGreaterThan(3);
      expect(res.salesSignals.usesHttps).toBe(true);
    },
    25_000
  );

  it(
    'fetches live Ashby ATS job board signals (Product #2)',
    async () => {
      const summary = await fetchCompanyHiringSignals('ashby:linear');
      expect(summary.error).toBeUndefined();
      expect(summary.ats).toBe('ashby');
      expect(summary.totalOpenRoles).toBeGreaterThanOrEqual(0);
    },
    25_000
  );

  it(
    'parses a live SaaS pricing page (Product #3)',
    async () => {
      const snap = await analyzePricingPage('https://linear.app/pricing');
      expect(snap.reachable).toBe(true);
      expect(snap.plans.length).toBeGreaterThanOrEqual(1);
    },
    25_000
  );

  it(
    'audits live AI search & llms.txt readiness (Product #4)',
    async () => {
      const audit = await auditAiSearchReadiness(
        'https://signal-suite-api.signalfoundry-labs.workers.dev',
        { generateDraft: true }
      );
      expect(audit.reachable).toBe(true);
      expect(audit.aiReadinessScore).toBeGreaterThan(0);
      expect(audit.suggestedLlmsTxt.length).toBeGreaterThan(20);
    },
    25_000
  );
});
