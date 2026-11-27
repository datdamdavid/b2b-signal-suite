import * as cheerio from 'cheerio';
import { safeFetchText, normalizeUrl } from './http.js';

export interface SecurityTxtInfo {
  exists: boolean;
  url?: string;
  contact?: string;
  expires?: string;
  encryption?: string;
  preferredLanguages?: string;
}

export interface TrustCenterInfo {
  hasTrustCenter: boolean;
  provider?: 'vanta' | 'drata' | 'safebase' | 'conveyor' | 'onetrust' | 'custom';
  url?: string;
}

export interface ComplianceAuditResult {
  domain: string;
  url: string;
  accessible: boolean;
  error?: string;
  complianceBadges: string[];
  trustCenter: TrustCenterInfo;
  securityTxt: SecurityTxtInfo;
  securityScore: number;
  complianceGaps: string[];
  extractedAt: string;
}

const COMPLIANCE_PATTERNS: Array<{ badge: string; regex: RegExp }> = [
  { badge: 'SOC 2 Type II', regex: /\bSOC\s*2\b|\bsoc\s*ii\b|\bsoc2\s*type\s*(?:ii|2)\b/i },
  { badge: 'ISO 27001', regex: /\bISO\s*27001\b|\bISO\/IEC\s*27001\b/i },
  { badge: 'HIPAA Compliant', regex: /\bHIPAA\b|\bHealth Insurance Portability and Accountability\b/i },
  { badge: 'GDPR Compliant', regex: /\bGDPR\b|\bGeneral Data Protection Regulation\b/i },
  { badge: 'PCI-DSS', regex: /\bPCI[- ]?DSS\b|\bPayment Card Industry Data Security\b/i },
  { badge: 'FedRAMP', regex: /\bFedRAMP\b/i },
  { badge: 'CCPA', regex: /\bCCPA\b|\bCalifornia Consumer Privacy Act\b/i },
];

const TRUST_CENTER_PATTERNS: Array<{ provider: TrustCenterInfo['provider']; regex: RegExp }> = [
  { provider: 'vanta', regex: /trust\.vanta\.com|vanta\.com\/trust/i },
  { provider: 'drata', regex: /trust\.drata\.com|drata\.com\/trust/i },
  { provider: 'safebase', regex: /safebase\.io|trust\.safebase\.com/i },
  { provider: 'conveyor', regex: /app\.conveyor\.com|conveyor\.com\/trust/i },
  { provider: 'onetrust', regex: /onetrust\.com/i },
];

export async function auditCompanyCompliance(
  target: string,
  options: { timeoutMs?: number } = {}
): Promise<ComplianceAuditResult> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const parsed = normalizeUrl(target);
  const targetUrl = parsed.href;
  const domain = parsed.hostname.replace(/^www\./, '');

  let html = '';
  let accessible = false;
  let fetchError: string | undefined;

  try {
    const res = await safeFetchText(targetUrl, { timeoutMs });
    if (res.ok) {
      html = res.body;
      accessible = true;
    } else {
      fetchError = `HTTP ${res.status}`;
    }
  } catch (err) {
    fetchError = (err as Error).message;
  }

  if (!accessible) {
    return {
      domain,
      url: targetUrl,
      accessible: false,
      error: fetchError || 'Website unreachable',
      complianceBadges: [],
      trustCenter: { hasTrustCenter: false },
      securityTxt: { exists: false },
      securityScore: 0,
      complianceGaps: ['Website unreachable or blocking automated verification'],
      extractedAt: new Date().toISOString(),
    };
  }

  const $ = cheerio.load(html);
  const textContent = $('body').text() + ' ' + $('footer').text();

  // 1. Detect Compliance Badges
  const complianceBadges: string[] = [];
  for (const { badge, regex } of COMPLIANCE_PATTERNS) {
    if (regex.test(textContent) || regex.test(html)) {
      complianceBadges.push(badge);
    }
  }

  // 2. Detect Trust Center links
  const trustCenter: TrustCenterInfo = { hasTrustCenter: false };
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    for (const { provider, regex } of TRUST_CENTER_PATTERNS) {
      if (regex.test(href)) {
        trustCenter.hasTrustCenter = true;
        trustCenter.provider = provider;
        trustCenter.url = href.startsWith('http') ? href : new URL(href, targetUrl).href;
        return false;
      }
    }
    if (/\btrust\b|\bsecurity\b/i.test($(el).text()) && /trust|security/i.test(href)) {
      trustCenter.hasTrustCenter = true;
      trustCenter.provider = 'custom';
      trustCenter.url = href.startsWith('http') ? href : new URL(href, targetUrl).href;
    }
  });

  // 3. Detect RFC 9116 security.txt
  const securityTxt: SecurityTxtInfo = { exists: false };
  try {
    const secRes = await safeFetchText(`https://${domain}/.well-known/security.txt`, { timeoutMs: 5000 });
    if (secRes.ok && secRes.body.includes('Contact:')) {
      securityTxt.exists = true;
      securityTxt.url = `https://${domain}/.well-known/security.txt`;

      for (const line of secRes.body.split('\n')) {
        const trimmed = line.trim();
        if (/^contact:/i.test(trimmed)) securityTxt.contact = trimmed.replace(/^contact:\s*/i, '');
        if (/^expires:/i.test(trimmed)) securityTxt.expires = trimmed.replace(/^expires:\s*/i, '');
        if (/^encryption:/i.test(trimmed)) securityTxt.encryption = trimmed.replace(/^encryption:\s*/i, '');
        if (/^preferred-languages:/i.test(trimmed)) securityTxt.preferredLanguages = trimmed.replace(/^preferred-languages:\s*/i, '');
      }
    }
  } catch {
    // Ignore security.txt fetch error
  }

  // 4. Score calculation (0 - 100)
  let score = 30; // Base score for reachable HTTPS site
  if (securityTxt.exists) score += 25;
  if (trustCenter.hasTrustCenter) score += 25;
  if (complianceBadges.length > 0) score += Math.min(20, complianceBadges.length * 7);
  const securityScore = Math.min(100, score);

  // 5. Actionable sales & pitch gaps
  const complianceGaps: string[] = [];
  if (!trustCenter.hasTrustCenter) {
    complianceGaps.push('No public Trust Center or security portal detected (Vanta, Drata, SafeBase opportunity)');
  }
  if (!securityTxt.exists) {
    complianceGaps.push('Missing RFC 9116 security.txt vulnerability disclosure file');
  }
  if (complianceBadges.length === 0) {
    complianceGaps.push('No public SOC 2, ISO 27001, or HIPAA compliance certifications showcased');
  }

  return {
    domain,
    url: targetUrl,
    accessible: true,
    complianceBadges,
    trustCenter,
    securityTxt,
    securityScore,
    complianceGaps,
    extractedAt: new Date().toISOString(),
  };
}
