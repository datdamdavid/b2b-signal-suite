import * as cheerio from 'cheerio';
import { normalizeUrl, safeFetchText } from './http.js';

export interface AdPixelSignals {
  metaPixel: boolean;
  metaPixelIds: string[];
  googleAds: boolean;
  googleAdsIds: string[];
  googleTagManager: boolean;
  gtmIds: string[];
  googleAnalytics4: boolean;
  ga4Ids: string[];
  tiktokPixel: boolean;
  linkedinInsight: boolean;
  microsoftClarity: boolean;
  hotjar: boolean;
}

export interface TechStackSignals {
  cms: string[];
  bookingAndScheduling: string[];
  crmAndMarketing: string[];
  chatAndSupport: string[];
  ecommerceAndPos: string[];
  verticalSmbTools: string[];
}

export interface SocialLinks {
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  youtube?: string;
  x?: string;
}

export interface LocalBusinessMetadata {
  name?: string;
  type?: string;
  telephone?: string;
  streetAddress?: string;
  locality?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  aggregateRating?: number;
  reviewCount?: number;
  priceRange?: string;
}

export interface SalesSignals {
  runningPaidAds: boolean;
  missingRetargetingPixel: boolean;
  missingChatWidget: boolean;
  missingOnlineBooking: boolean;
  hasLlmsTxt: boolean;
  usesHttps: boolean;
  hasMobileViewport: boolean;
  leadScore: number;
  pitchAngles: string[];
}

export interface SmbDomainEnrichment {
  input: string;
  domain: string;
  finalUrl: string;
  reachable: boolean;
  httpStatus: number;
  latencyMs: number;
  title: string;
  metaDescription: string;
  emails: string[];
  phones: string[];
  socials: SocialLinks;
  adPixels: AdPixelSignals;
  techStack: TechStackSignals;
  localBusiness: LocalBusinessMetadata | null;
  salesSignals: SalesSignals;
  pagesCrawled: string[];
  enrichedAt: string;
  error?: string;
}

interface TechRule {
  name: string;
  category: keyof TechStackSignals;
  patterns: RegExp[];
}

const TECH_RULES: TechRule[] = [
  // CMS & Builders
  { name: 'WordPress', category: 'cms', patterns: [/wp-content\//i, /wp-includes\//i, /generator"\s+content="WordPress/i] },
  { name: 'Webflow', category: 'cms', patterns: [/data-wf-site=/i, /assets\.website-files\.com/i, /webflow\.js/i] },
  { name: 'Squarespace', category: 'cms', patterns: [/static1\.squarespace\.com/i, /squarespace-cdn\.com/i] },
  { name: 'Wix', category: 'cms', patterns: [/static\.wixstatic\.com/i, /wix-code-sdk/i] },
  { name: 'Framer', category: 'cms', patterns: [/framerusercontent\.com/i, /name="generator"\s+content="Framer/i] },
  { name: 'Ghost', category: 'cms', patterns: [/content="Ghost\s/i, /ghost-sdk/i] },
  { name: 'Duda', category: 'cms', patterns: [/irp\.cdn-website\.com/i, /dudaone\.com/i] },

  // Booking & Scheduling
  { name: 'Calendly', category: 'bookingAndScheduling', patterns: [/assets\.calendly\.com/i, /calendly\.com\/[a-z0-9_-]+/i] },
  { name: 'Cal.com', category: 'bookingAndScheduling', patterns: [/app\.cal\.com/i, /cal\.com\/embed/i] },
  { name: 'Acuity Scheduling', category: 'bookingAndScheduling', patterns: [/acuityscheduling\.com/i, /squarespacescheduling\.com/i] },
  { name: 'OnceHub', category: 'bookingAndScheduling', patterns: [/go\.oncehub\.com/i] },
  { name: 'Chili Piper', category: 'bookingAndScheduling', patterns: [/chilipiper\.com/i] },

  // Vertical SMB Operations (Trades, Medspa, Dental, Fitness, Hospitality)
  { name: 'ServiceTitan', category: 'verticalSmbTools', patterns: [/servicetitan\.com/i, /go\.servicetitan/i, /scheduleengine\.com/i] },
  { name: 'Jobber', category: 'verticalSmbTools', patterns: [/clienthub\.getjobber\.com/i, /getjobber\.com/i] },
  { name: 'Housecall Pro', category: 'verticalSmbTools', patterns: [/housecallpro\.com/i, /book\.housecallpro\.com/i] },
  { name: 'Workiz', category: 'verticalSmbTools', patterns: [/workiz\.com/i] },
  { name: 'Mindbody', category: 'verticalSmbTools', patterns: [/mindbodyonline\.com/i, /healcode\.com/i] },
  { name: 'Boulevard', category: 'verticalSmbTools', patterns: [/joinblvd\.com/i, /blvd\.co/i] },
  { name: 'Vagaro', category: 'verticalSmbTools', patterns: [/vagaro\.com/i] },
  { name: 'Zenoti', category: 'verticalSmbTools', patterns: [/zenoti\.com/i] },
  { name: 'Jane App', category: 'verticalSmbTools', patterns: [/janeapp\.com/i] },
  { name: 'NexHealth', category: 'verticalSmbTools', patterns: [/nexhealth\.com/i] },
  { name: 'Zocdoc', category: 'verticalSmbTools', patterns: [/zocdoc\.com/i] },
  { name: 'OpenTable', category: 'verticalSmbTools', patterns: [/opentable\.com/i] },
  { name: 'Resy', category: 'verticalSmbTools', patterns: [/resy\.com/i] },

  // Ecommerce & POS
  { name: 'Shopify', category: 'ecommerceAndPos', patterns: [/cdn\.shopify\.com/i, /Shopify\.theme/i] },
  { name: 'WooCommerce', category: 'ecommerceAndPos', patterns: [/woocommerce/i, /wc-blocks/i] },
  { name: 'Toast POS', category: 'ecommerceAndPos', patterns: [/toasttab\.com/i] },
  { name: 'Square Online', category: 'ecommerceAndPos', patterns: [/square\.site/i, /squareup\.com\/appointments/i] },
  { name: 'ChowNow', category: 'ecommerceAndPos', patterns: [/chownow\.com/i] },
  { name: 'Stripe', category: 'ecommerceAndPos', patterns: [/js\.stripe\.com/i, /checkout\.stripe\.com/i] },

  // CRM & Marketing Automation
  { name: 'GoHighLevel', category: 'crmAndMarketing', patterns: [/leadconnectorhq\.com/i, /msgsndr\.com/i, /highlevel/i] },
  { name: 'HubSpot', category: 'crmAndMarketing', patterns: [/js\.hs-scripts\.com/i, /hsforms\.net/i, /hbspt\.forms/i] },
  { name: 'Klaviyo', category: 'crmAndMarketing', patterns: [/static\.klaviyo\.com/i] },
  { name: 'Mailchimp', category: 'crmAndMarketing', patterns: [/chimpstatic\.com/i, /list-manage\.com/i] },
  { name: 'ActiveCampaign', category: 'crmAndMarketing', patterns: [/trackcmp\.net/i, /activehosted\.com/i] },

  // Chat, SMS & Reputation Widgets
  { name: 'Intercom', category: 'chatAndSupport', patterns: [/widget\.intercom\.io/i, /intercomSettings/i] },
  { name: 'Podium', category: 'chatAndSupport', patterns: [/connect\.podium\.com/i, /podium\.com/i] },
  { name: 'Birdeye', category: 'chatAndSupport', patterns: [/birdeye\.com/i] },
  { name: 'Drift', category: 'chatAndSupport', patterns: [/js\.driftt\.com/i] },
  { name: 'Crisp', category: 'chatAndSupport', patterns: [/client\.crisp\.chat/i] },
  { name: 'Tidio', category: 'chatAndSupport', patterns: [/code\.tidio\.co/i] },
  { name: 'LiveChat', category: 'chatAndSupport', patterns: [/cdn\.livechatinc\.com/i] },
  { name: 'Zendesk', category: 'chatAndSupport', patterns: [/static\.zdassets\.com/i] },
];

const JUNK_EMAIL_DOMAINS = new Set([
  'example.com',
  'domain.com',
  'email.com',
  'yoursite.com',
  'yourdomain.com',
  'sentry.io',
  'sentry.wixpress.com',
  'wixpress.com',
  'w3.org',
  'schema.org',
  'wordpress.org',
  'latofonts.com',
]);

const JUNK_EMAIL_PREFIXES = /^(noreply|no-reply|donotreply|postmaster|mailer-daemon|hostmaster|abuse|sentry)@/i;
const ASSET_EXT_PATTERN = /\.(png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|eot|mp4|pdf)$/i;

export function extractSignalsFromHtml(
  htmlBundles: string[],
  domain: string,
  meta: { finalUrl: string; hasLlmsTxt: boolean }
): Omit<
  SmbDomainEnrichment,
  'input' | 'domain' | 'finalUrl' | 'reachable' | 'httpStatus' | 'latencyMs' | 'pagesCrawled' | 'enrichedAt' | 'error'
> {
  const combinedHtml = htmlBundles.join('\n');
  const $ = cheerio.load(htmlBundles[0] || '');

  const title = $('title').first().text().replace(/\s+/g, ' ').trim().slice(0, 240);
  const metaDescription = (
    $('meta[name="description"]').attr('content') ||
    $('meta[property="og:description"]').attr('content') ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);

  const hasMobileViewport = $('meta[name="viewport"]').length > 0;
  const usesHttps = meta.finalUrl.startsWith('https://');

  const adPixels = detectAdPixels(combinedHtml);
  const techStack = detectTechStack(combinedHtml);
  const localBusiness = extractLocalBusinessSchema(htmlBundles);
  const emails = extractCleanEmails(htmlBundles, domain);
  const phones = extractCleanPhones(htmlBundles, localBusiness?.telephone);
  const socials = extractSocialLinks(htmlBundles);

  const hasBooking =
    techStack.bookingAndScheduling.length > 0 || techStack.verticalSmbTools.length > 0;
  const hasChat =
    techStack.chatAndSupport.length > 0 || techStack.crmAndMarketing.includes('GoHighLevel');
  const runningPaidAds =
    adPixels.metaPixel ||
    adPixels.googleAds ||
    adPixels.tiktokPixel ||
    adPixels.linkedinInsight;
  const missingRetargetingPixel =
    (adPixels.googleAds || hasBooking) && !adPixels.metaPixel;

  const pitchAngles: string[] = [];
  if (adPixels.googleAds && !adPixels.metaPixel) {
    pitchAngles.push(
      `Running Google Ads (${adPixels.googleAdsIds[0] ?? 'tag detected'}) without Meta retargeting pixel`
    );
  }
  if (adPixels.metaPixel && !adPixels.googleAds) {
    pitchAngles.push(
      `Active Meta Pixel (${adPixels.metaPixelIds[0] ?? 'detected'}) — spending on paid social, candidate for Google Search capture`
    );
  }
  if (!hasChat) {
    pitchAngles.push('No live chat or AI web-chat widget detected — high-converting speed-to-lead angle');
  }
  if (!hasBooking) {
    pitchAngles.push('No online self-booking widget detected — friction in appointment conversion');
  }
  if (!meta.hasLlmsTxt) {
    pitchAngles.push('Missing /llms.txt AI search visibility file');
  }
  if (!usesHttps) {
    pitchAngles.push('Site does not enforce HTTPS — immediate trust & SEO issue');
  }

  // Score from 0-100 representing B2B agency outreach readiness
  let leadScore = 35;
  if (emails.length > 0) leadScore += 20;
  if (phones.length > 0) leadScore += 10;
  if (runningPaidAds) leadScore += 20; // Proven marketing budget
  if (!hasChat) leadScore += 8;
  if (!hasBooking) leadScore += 7;
  leadScore = Math.min(100, leadScore);

  return {
    title,
    metaDescription,
    emails,
    phones,
    socials,
    adPixels,
    techStack,
    localBusiness,
    salesSignals: {
      runningPaidAds,
      missingRetargetingPixel,
      missingChatWidget: !hasChat,
      missingOnlineBooking: !hasBooking,
      hasLlmsTxt: meta.hasLlmsTxt,
      usesHttps,
      hasMobileViewport,
      leadScore,
      pitchAngles,
    },
  };
}

function detectAdPixels(html: string): AdPixelSignals {
  const metaPixelIds = uniqueMatches(html, /fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/g);
  const metaPixel =
    metaPixelIds.length > 0 || /connect\.facebook\.net\/[^"']*fbevents\.js/i.test(html);

  const googleAdsIds = uniqueMatches(html, /\b(AW-\d{6,14})\b/g);
  const googleAds =
    googleAdsIds.length > 0 || /googleadservices\.com\/pagead\/conversion/i.test(html);

  const gtmIds = uniqueMatches(html, /\b(GTM-[A-Z0-9]{5,10})\b/g);
  const googleTagManager = gtmIds.length > 0;

  const ga4Ids = uniqueMatches(html, /\b(G-[A-Z0-9]{7,12})\b/g);
  const googleAnalytics4 = ga4Ids.length > 0;

  const tiktokPixel = /analytics\.tiktok\.com\/i18n\/pixel/i.test(html) || /ttq\.load\(/i.test(html);
  const linkedinInsight = /snap\.licdn\.com\/li\.lms-analytics/i.test(html) || /_linkedin_partner_id/i.test(html);
  const microsoftClarity = /clarity\.ms\/tag\//i.test(html);
  const hotjar = /static\.hotjar\.com/i.test(html);

  return {
    metaPixel,
    metaPixelIds,
    googleAds,
    googleAdsIds,
    googleTagManager,
    gtmIds,
    googleAnalytics4,
    ga4Ids,
    tiktokPixel,
    linkedinInsight,
    microsoftClarity,
    hotjar,
  };
}

function detectTechStack(html: string): TechStackSignals {
  const stack: TechStackSignals = {
    cms: [],
    bookingAndScheduling: [],
    crmAndMarketing: [],
    chatAndSupport: [],
    ecommerceAndPos: [],
    verticalSmbTools: [],
  };

  for (const rule of TECH_RULES) {
    if (rule.patterns.some((re) => re.test(html))) {
      stack[rule.category].push(rule.name);
    }
  }
  return stack;
}

function extractCleanEmails(htmlBundles: string[], targetDomain: string): string[] {
  const candidates = new Set<string>();
  const cleanRoot = targetDomain.replace(/^www\./i, '').toLowerCase();

  for (const html of htmlBundles) {
    // 1. De-obfuscate common patterns like "info [at] example [dot] com"
    const deobfuscated = html
      .replace(/&#64;/g, '@')
      .replace(/&#46;/g, '.')
      .replace(/\s*\[\s*at\s*\]\s*|\s*\(\s*at\s*\)\s*/gi, '@')
      .replace(/\s*\[\s*dot\s*\]\s*|\s*\(\s*dot\s*\)\s*/gi, '.');

    const matches = deobfuscated.match(/[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{2,120}\.[a-zA-Z]{2,12}/g) ?? [];
    for (const raw of matches) {
      const email = raw.toLowerCase().replace(/[.,;:)\]}>'"]+$/, '');
      const parts = email.split('@');
      if (parts.length !== 2) continue;
      const [local, host] = parts;
      if (!local || !host || host.startsWith('.') || host.endsWith('.')) continue;
      if (ASSET_EXT_PATTERN.test(email)) continue;
      if (JUNK_EMAIL_PREFIXES.test(email)) continue;
      if (JUNK_EMAIL_DOMAINS.has(host)) continue;
      if (/^\d+x\./.test(host)) continue; // e.g., image@2x.png fragments
      candidates.add(email);
    }
  }

  // Sort: domain-matching emails first, then role/founder emails, then generic providers
  return Array.from(candidates)
    .sort((a, b) => {
      const aOwn = a.endsWith(`@${cleanRoot}`) || a.endsWith(`.${cleanRoot}`) ? 0 : 1;
      const bOwn = b.endsWith(`@${cleanRoot}`) || b.endsWith(`.${cleanRoot}`) ? 0 : 1;
      if (aOwn !== bOwn) return aOwn - bOwn;
      return a.localeCompare(b);
    })
    .slice(0, 15);
}

function extractCleanPhones(htmlBundles: string[], schemaPhone?: string): string[] {
  const phones = new Set<string>();
  if (schemaPhone) {
    const cleaned = normalizePhone(schemaPhone);
    if (cleaned) phones.add(cleaned);
  }

  for (const html of htmlBundles) {
    const $ = cheerio.load(html);
    $('a[href^="tel:"]').each((_, el) => {
      const href = $(el).attr('href') ?? '';
      const raw = decodeURIComponent(href.replace(/^tel:/i, '')).trim();
      const cleaned = normalizePhone(raw);
      if (cleaned) phones.add(cleaned);
    });

    const visibleText = $('body').text();
    const matches =
      visibleText.match(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g) ?? [];
    for (const m of matches) {
      const cleaned = normalizePhone(m);
      if (cleaned) phones.add(cleaned);
    }
  }

  return Array.from(phones).slice(0, 8);
}

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+1-${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1-${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.length >= 10 && digits.length <= 15 && raw.trim().startsWith('+')) {
    return `+${digits}`;
  }
  return null;
}

function extractSocialLinks(htmlBundles: string[]): SocialLinks {
  const socials: SocialLinks = {};
  const rules: Array<{ key: keyof SocialLinks; re: RegExp; block: RegExp }> = [
    {
      key: 'linkedin',
      re: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._%-]+/gi,
      block: /\/share|\/sharing/i,
    },
    {
      key: 'instagram',
      re: /https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9._]{2,40}/gi,
      block: /\/(?:p|reel|explore|accounts|stories)\b/i,
    },
    {
      key: 'facebook',
      re: /https?:\/\/(?:www\.)?facebook\.com\/[a-zA-Z0-9._-]{2,60}/gi,
      block: /\/(?:sharer|dialog|tr|plugins|groups\/?$)/i,
    },
    {
      key: 'tiktok',
      re: /https?:\/\/(?:www\.)?tiktok\.com\/@[a-zA-Z0-9._]{2,40}/gi,
      block: /\/video\//i,
    },
    {
      key: 'youtube',
      re: /https?:\/\/(?:www\.)?youtube\.com\/(?:@[a-zA-Z0-9._-]+|channel\/[a-zA-Z0-9_-]+|c\/[a-zA-Z0-9_-]+)/gi,
      block: /\/watch/i,
    },
    {
      key: 'x',
      re: /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[a-zA-Z0-9_]{2,30}/gi,
      block: /\/(?:intent|share|home|hashtag|search|status)\b/i,
    },
  ];

  const joined = htmlBundles.join('\n');
  for (const { key, re, block } of rules) {
    const matches = joined.match(re) ?? [];
    for (const candidate of matches) {
      if (!block.test(candidate)) {
        socials[key] = candidate.replace(/\/+$/, '');
        break;
      }
    }
  }
  return socials;
}

function extractLocalBusinessSchema(htmlBundles: string[]): LocalBusinessMetadata | null {
  for (const html of htmlBundles) {
    const $ = cheerio.load(html);
    const scripts = $('script[type="application/ld+json"]').toArray();
    for (const el of scripts) {
      try {
        const raw = $(el).html();
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const nodes = flattenJsonLdNodes(parsed);
        for (const node of nodes) {
          const rawType = Array.isArray(node['@type']) ? node['@type'].join(',') : String(node['@type'] ?? '');
          if (
            /Organization|LocalBusiness|MedicalBusiness|Dentist|Plumber|HVACBusiness|Attorney|Restaurant|Store|ProfessionalService|RealEstateAgent|AutoRepair|HealthAndBeautyBusiness/i.test(
              rawType
            )
          ) {
            const addr = (node.address && typeof node.address === 'object' ? node.address : {}) as Record<string, unknown>;
            const rating = (
              node.aggregateRating && typeof node.aggregateRating === 'object'
                ? node.aggregateRating
                : {}
            ) as Record<string, unknown>;

            return {
              name: strOrUndef(node.name),
              type: rawType,
              telephone: strOrUndef(node.telephone),
              streetAddress: strOrUndef(addr.streetAddress),
              locality: strOrUndef(addr.addressLocality),
              region: strOrUndef(addr.addressRegion),
              postalCode: strOrUndef(addr.postalCode),
              country: strOrUndef(addr.addressCountry),
              aggregateRating: numOrUndef(rating.ratingValue),
              reviewCount: numOrUndef(rating.reviewCount ?? rating.ratingCount),
              priceRange: strOrUndef(node.priceRange),
            };
          }
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    }
  }
  return null;
}

function flattenJsonLdNodes(input: unknown): Array<Record<string, unknown>> {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.flatMap((item) => flattenJsonLdNodes(item));
  }
  if (typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    if (Array.isArray(obj['@graph'])) {
      return [obj, ...flattenJsonLdNodes(obj['@graph'])];
    }
    return [obj];
  }
  return [];
}

function strOrUndef(val: unknown): string | undefined {
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function numOrUndef(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function uniqueMatches(text: string, re: RegExp): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(re)) {
    if (m[1]) out.add(m[1]);
  }
  return Array.from(out);
}

export interface EnrichDomainOptions {
  maxInternalPages?: number;
  timeoutMs?: number;
  checkLlmsTxt?: boolean;
}

export async function enrichSmbDomain(
  rawInput: string,
  options: EnrichDomainOptions = {}
): Promise<SmbDomainEnrichment> {
  const maxInternalPages = Math.min(Math.max(options.maxInternalPages ?? 2, 0), 4);
  const timeoutMs = options.timeoutMs ?? 12_000;
  const checkLlmsTxt = options.checkLlmsTxt ?? true;

  let parsed: URL;
  try {
    parsed = normalizeUrl(rawInput);
  } catch (err: unknown) {
    return emptyEnrichment(rawInput, err instanceof Error ? err.message : String(err));
  }

  const domain = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const homeRes = await safeFetchText(parsed.toString(), { timeoutMs });

  if (!homeRes.ok && !homeRes.body) {
    return {
      ...emptyEnrichment(rawInput, homeRes.error ?? `HTTP ${homeRes.status}`),
      domain,
      finalUrl: homeRes.finalUrl,
      httpStatus: homeRes.status,
      latencyMs: homeRes.latencyMs,
    };
  }

  const origin = new URL(homeRes.finalUrl).origin;
  const pagesCrawled = [homeRes.finalUrl];
  const htmlBundles = [homeRes.body];

  // Discover up to maxInternalPages high-signal internal links (contact, about, book, schedule)
  const candidateSubpages = discoverHighSignalLinks(homeRes.body, origin, homeRes.finalUrl).slice(
    0,
    maxInternalPages
  );

  const [subpageResults, llmsRes] = await Promise.all([
    Promise.all(
      candidateSubpages.map((url) => safeFetchText(url, { timeoutMs: Math.min(timeoutMs, 8_000) }))
    ),
    checkLlmsTxt
      ? safeFetchText(`${origin}/llms.txt`, { timeoutMs: 5_000, maxBytes: 50_000 })
      : Promise.resolve(null),
  ]);

  for (const sub of subpageResults) {
    if (sub.ok && sub.body && sub.contentType.includes('html')) {
      pagesCrawled.push(sub.finalUrl);
      htmlBundles.push(sub.body);
    }
  }

  const hasLlmsTxt = Boolean(
    llmsRes &&
      llmsRes.ok &&
      llmsRes.status === 200 &&
      !llmsRes.contentType.includes('html') &&
      llmsRes.body.trim().length > 20
  );

  const extracted = extractSignalsFromHtml(htmlBundles, domain, {
    finalUrl: homeRes.finalUrl,
    hasLlmsTxt,
  });

  return {
    input: rawInput,
    domain,
    finalUrl: homeRes.finalUrl,
    reachable: homeRes.ok || htmlBundles[0].length > 0,
    httpStatus: homeRes.status,
    latencyMs: homeRes.latencyMs,
    ...extracted,
    pagesCrawled,
    enrichedAt: new Date().toISOString(),
  };
}

function discoverHighSignalLinks(html: string, origin: string, homeUrl: string): string[] {
  const $ = cheerio.load(html);
  const scored = new Map<string, number>();

  $('a[href]').each((_, el) => {
    const rawHref = ($(el).attr('href') ?? '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      return;
    }
    try {
      const resolved = new URL(rawHref, origin);
      if (resolved.origin !== origin) return;
      resolved.hash = '';
      const clean = resolved.toString();
      if (clean === homeUrl || clean === `${origin}/`) return;

      const path = resolved.pathname.toLowerCase();
      if (ASSET_EXT_PATTERN.test(path)) return;

      let score = 0;
      if (/\/(contact|contact-us|get-in-touch|locations)\b/.test(path)) score = 100;
      else if (/\/(book|schedule|appointment|request-quote|estimate|free-consultation)\b/.test(path)) score = 90;
      else if (/\/(about|about-us|our-team|team)\b/.test(path)) score = 70;

      if (score > (scored.get(clean) ?? 0)) {
        scored.set(clean, score);
      }
    } catch {
      // Ignore invalid relative URLs
    }
  });

  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([url]) => url);
}

function emptyEnrichment(rawInput: string, error: string): SmbDomainEnrichment {
  return {
    input: rawInput,
    domain: rawInput.trim(),
    finalUrl: rawInput.trim(),
    reachable: false,
    httpStatus: 0,
    latencyMs: 0,
    title: '',
    metaDescription: '',
    emails: [],
    phones: [],
    socials: {},
    adPixels: {
      metaPixel: false,
      metaPixelIds: [],
      googleAds: false,
      googleAdsIds: [],
      googleTagManager: false,
      gtmIds: [],
      googleAnalytics4: false,
      ga4Ids: [],
      tiktokPixel: false,
      linkedinInsight: false,
      microsoftClarity: false,
      hotjar: false,
    },
    techStack: {
      cms: [],
      bookingAndScheduling: [],
      crmAndMarketing: [],
      chatAndSupport: [],
      ecommerceAndPos: [],
      verticalSmbTools: [],
    },
    localBusiness: null,
    salesSignals: {
      runningPaidAds: false,
      missingRetargetingPixel: false,
      missingChatWidget: true,
      missingOnlineBooking: true,
      hasLlmsTxt: false,
      usesHttps: false,
      hasMobileViewport: false,
      leadScore: 0,
      pitchAngles: [],
    },
    pagesCrawled: [],
    enrichedAt: new Date().toISOString(),
    error,
  };
}
