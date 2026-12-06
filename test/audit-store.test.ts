import { describe, expect, it } from 'vitest';
import {
  buildDeployChecklist,
  buildJsonLdSnippet,
  buildRobotsTxtPatch,
  gradeFromScore,
  sanitizeAuditDomain,
} from '../apps/direct-api/src/audit-store.js';

describe('AI Search & llms.txt Fix-Pack Storefront', () => {
  it('sanitizes valid domains and rejects malformed inputs', () => {
    expect(sanitizeAuditDomain('https://Calendly.com/pricing?x=1')).toBe('calendly.com');
    expect(sanitizeAuditDomain('sub.example.io')).toBe('sub.example.io');
    expect(sanitizeAuditDomain('localhost')).toBeNull();
    expect(sanitizeAuditDomain('not a domain')).toBeNull();
    expect(sanitizeAuditDomain('')).toBeNull();
  });

  it('maps scores to expected letter grades', () => {
    expect(gradeFromScore(92).letter).toBe('A');
    expect(gradeFromScore(75).letter).toBe('B');
    expect(gradeFromScore(55).letter).toBe('C');
    expect(gradeFromScore(35).letter).toBe('D');
    expect(gradeFromScore(15).letter).toBe('F');
  });

  it('builds complete robots.txt, JSON-LD, and deployment checklist artifacts', () => {
    const robots = buildRobotsTxtPatch('acme.io');
    expect(robots).toContain('User-agent: GPTBot');
    expect(robots).toContain('User-agent: ClaudeBot');
    expect(robots).toContain('User-agent: PerplexityBot');
    expect(robots).toContain('Sitemap: https://acme.io/sitemap.xml');

    const jsonLd = buildJsonLdSnippet({
      domain: 'acme.io',
      finalUrl: 'https://acme.io/',
      title: 'Acme Analytics | Real-time BI',
      metaDescription: 'Fast BI for modern teams.',
    });
    expect(jsonLd).toContain('<script type="application/ld+json">');
    expect(jsonLd).toContain('"name": "Acme Analytics"');
    expect(jsonLd).toContain('"@type": "Organization"');

    const checklist = buildDeployChecklist('acme.io');
    expect(checklist).toContain('https://acme.io/llms.txt');
    expect(checklist).toContain('/audit?domain=acme.io');
  });
});
