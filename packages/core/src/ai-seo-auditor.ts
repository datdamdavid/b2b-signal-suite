import * as cheerio from 'cheerio';
import { normalizeUrl, safeFetchText } from './http.js';

export type AiBotPolicyStatus = 'allowed' | 'disallowed' | 'unspecified';

export interface AiCrawlerPolicies {
  GPTBot: AiBotPolicyStatus;
  'OAI-SearchBot': AiBotPolicyStatus;
  'ChatGPT-User': AiBotPolicyStatus;
  ClaudeBot: AiBotPolicyStatus;
  PerplexityBot: AiBotPolicyStatus;
  'Google-Extended': AiBotPolicyStatus;
  'Applebot-Extended': AiBotPolicyStatus;
  CCBot: AiBotPolicyStatus;
}

export interface LlmsTxtCheck {
  exists: boolean;
  url: string;
  byteLength: number;
  hasH1Title: boolean;
  hasBlockquoteSummary: boolean;
  markdownLinkCount: number;
}

export interface AiSeoAuditResult {
  input: string;
  domain: string;
  finalUrl: string;
  reachable: boolean;
  httpStatus: number;
  title: string;
  metaDescription: string;
  canonicalUrl: string;
  hasSitemapXml: boolean;
  jsonLdTypes: string[];
  openGraphComplete: boolean;
  llmsTxt: LlmsTxtCheck;
  llmsFullTxtExists: boolean;
  aiCrawlers: AiCrawlerPolicies;
  aiReadinessScore: number;
  agencyPitchAngles: string[];
  suggestedLlmsTxt: string;
  auditedAt: string;
  error?: string;
}

export interface EvaluateAiReadinessParams {
  domain: string;
  finalUrl: string;
  httpStatus: number;
  html: string;
  robotsTxt: string | null;
  llmsTxtBody: string | null;
  llmsFullTxtExists: boolean;
  sitemapXmlBody: string | null;
  generateDraft?: boolean;
}

export interface AuditAiSearchReadinessOptions {
  generateDraft?: boolean;
  timeoutMs?: number;
}

const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
] as const;

type AiBotName = (typeof AI_BOTS)[number];

const ASSET_EXT_PATTERN =
  /\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|map|woff2?|ttf|eot|mp4|webm|mp3|pdf|zip|gz)$/i;

const KEY_PAGE_RULES: Array<{ re: RegExp; score: number }> = [
  { re: /\/(?:about|about-us|company|team|our-story)\b/i, score: 95 },
  { re: /\/(?:product|products|features|solutions|platform|why-us)\b/i, score: 92 },
  { re: /\/(?:pricing|plans)\b/i, score: 90 },
  { re: /\/(?:docs|documentation|api|developers|reference|guides?|integrations)\b/i, score: 88 },
  { re: /\/(?:blog|news|resources|insights|articles|learn)\b/i, score: 84 },
  { re: /\/(?:services|use-cases|customers|case-studies|testimonials)\b/i, score: 82 },
  { re: /\/(?:contact|contact-us|support|help|faq)\b/i, score: 78 },
  { re: /\/(?:security|trust|legal|privacy|terms)\b/i, score: 60 },
];

interface RobotsGroup {
  agents: string[];
  disallow: string[];
  allow: string[];
}

interface KeyPage {
  url: string;
  label: string;
  score: number;
}

interface FetchLikeResult {
  ok: boolean;
  status: number;
  contentType: string;
  body: string;
}

interface PitchAngleContext {
  llmsTxt: LlmsTxtCheck;
  llmsFullTxtExists: boolean;
  hasSitemapXml: boolean;
  jsonLdTypes: string[];
  openGraphComplete: boolean;
  metaDescription: string;
  canonicalUrl: string;
  aiCrawlers: AiCrawlerPolicies;
}

interface ReadinessScoreContext {
  httpStatus: number;
  title: string;
  metaDescription: string;
  canonicalUrl: string;
  hasSitemapXml: boolean;
  jsonLdTypes: string[];
  openGraphComplete: boolean;
  llmsTxt: LlmsTxtCheck;
  llmsFullTxtExists: boolean;
  aiCrawlers: AiCrawlerPolicies;
}

export function evaluateAiReadiness(
  params: EvaluateAiReadinessParams
): Omit<AiSeoAuditResult, 'input' | 'reachable' | 'auditedAt' | 'error'> {
  const {
    domain,
    finalUrl,
    httpStatus,
    html,
    robotsTxt,
    llmsTxtBody,
    llmsFullTxtExists,
    sitemapXmlBody,
    generateDraft,
  } = params;

  const $ = cheerio.load(html || '');

  const title = (
    cleanText($('title').first().text()) ||
    cleanText($('meta[property="og:title"]').attr('content') ?? '')
  ).slice(0, 240);

  const metaDescription = (
    cleanText($('meta[name="description"]').attr('content') ?? '') ||
    cleanText($('meta[property="og:description"]').attr('content') ?? '')
  ).slice(0, 500);

  const canonicalHref = ($('link[rel~="canonical"]').attr('href') ?? '').trim();
  let canonicalUrl = '';
  if (canonicalHref) {
    try {
      canonicalUrl = new URL(canonicalHref, finalUrl).toString();
    } catch {
      canonicalUrl = canonicalHref;
    }
  }

  const ogTitle = ($('meta[property="og:title"]').attr('content') ?? '').trim();
  const ogDescription = ($('meta[property="og:description"]').attr('content') ?? '').trim();
  const ogImage = ($('meta[property="og:image"]').attr('content') ?? '').trim();
  const ogUrl = ($('meta[property="og:url"]').attr('content') ?? '').trim();
  const ogType = ($('meta[property="og:type"]').attr('content') ?? '').trim();
  const openGraphComplete = Boolean(
    ogTitle && ogImage && ogUrl && (ogDescription || ogType)
  );

  const jsonLdTypes = extractJsonLdTypes($);
  const hasSitemapXml = Boolean(
    sitemapXmlBody && /<(?:urlset|sitemapindex)[\s/>]/i.test(sitemapXmlBody)
  );

  const llmsBody = llmsTxtBody ?? '';
  const llmsTxt: LlmsTxtCheck = {
    exists: llmsBody.trim().length > 0,
    url: resolveLlmsUrl(finalUrl, domain),
    byteLength: utf8ByteLength(llmsBody),
    hasH1Title: /^#\s+\S/m.test(llmsBody),
    hasBlockquoteSummary: /^>\s+\S/m.test(llmsBody),
    markdownLinkCount: countMarkdownLinks(llmsBody),
  };

  const robotsGroups = robotsTxt ? parseRobotsGroups(robotsTxt) : [];
  const aiCrawlers: AiCrawlerPolicies = {
    GPTBot: getBotPolicy(robotsGroups, 'GPTBot'),
    'OAI-SearchBot': getBotPolicy(robotsGroups, 'OAI-SearchBot'),
    'ChatGPT-User': getBotPolicy(robotsGroups, 'ChatGPT-User'),
    ClaudeBot: getBotPolicy(robotsGroups, 'ClaudeBot'),
    PerplexityBot: getBotPolicy(robotsGroups, 'PerplexityBot'),
    'Google-Extended': getBotPolicy(robotsGroups, 'Google-Extended'),
    'Applebot-Extended': getBotPolicy(robotsGroups, 'Applebot-Extended'),
    CCBot: getBotPolicy(robotsGroups, 'CCBot'),
  };

  const agencyPitchAngles = buildPitchAngles({
    llmsTxt,
    llmsFullTxtExists,
    hasSitemapXml,
    jsonLdTypes,
    openGraphComplete,
    metaDescription,
    canonicalUrl,
    aiCrawlers,
  });

  const aiReadinessScore = computeReadinessScore({
    httpStatus,
    title,
    metaDescription,
    canonicalUrl,
    hasSitemapXml,
    jsonLdTypes,
    openGraphComplete,
    llmsTxt,
    llmsFullTxtExists,
    aiCrawlers,
  });

  const suggestedLlmsTxt =
    generateDraft === false
      ? ''
      : buildSuggestedLlmsTxt({
          title,
          metaDescription,
          finalUrl,
          html,
          sitemapXmlBody,
        });

  return {
    domain,
    finalUrl,
    httpStatus,
    title,
    metaDescription,
    canonicalUrl,
    hasSitemapXml,
    jsonLdTypes,
    openGraphComplete,
    llmsTxt,
    llmsFullTxtExists,
    aiCrawlers,
    aiReadinessScore,
    agencyPitchAngles,
    suggestedLlmsTxt,
  };
}

export async function auditAiSearchReadiness(
  rawUrl: string,
  options: AuditAiSearchReadinessOptions = {}
): Promise<AiSeoAuditResult> {
  const generateDraft = options.generateDraft ?? true;
  const timeoutMs = options.timeoutMs ?? 12_000;

  let parsed: URL;
  try {
    parsed = normalizeUrl(rawUrl);
  } catch (err: unknown) {
    return emptyAuditResult(rawUrl, err instanceof Error ? err.message : String(err));
  }

  const domain = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const origin = parsed.origin;
  const secondaryTimeout = Math.min(timeoutMs, 8_000);

  const [homeRes, robotsRes, llmsRes, llmsFullRes, sitemapRes] = await Promise.all([
    safeFetchText(parsed.toString(), { timeoutMs }),
    safeFetchText(`${origin}/robots.txt`, { timeoutMs: secondaryTimeout, maxBytes: 100_000 }),
    safeFetchText(`${origin}/llms.txt`, { timeoutMs: secondaryTimeout, maxBytes: 100_000 }),
    safeFetchText(`${origin}/llms-full.txt`, { timeoutMs: secondaryTimeout, maxBytes: 100_000 }),
    safeFetchText(`${origin}/sitemap.xml`, { timeoutMs: secondaryTimeout, maxBytes: 500_000 }),
  ]);

  const reachable = homeRes.ok || homeRes.body.trim().length > 0;
  const robotsTxt = pickPlainText(robotsRes);
  const llmsTxtBody = pickPlainText(llmsRes);
  const llmsFullTxtExists = Boolean(pickPlainText(llmsFullRes));
  const sitemapXmlBody =
    sitemapRes.ok &&
    sitemapRes.status === 200 &&
    !sitemapRes.contentType.toLowerCase().includes('text/html') &&
    /<(?:urlset|sitemapindex)[\s/>]/i.test(sitemapRes.body)
      ? sitemapRes.body
      : null;

  const evaluated = evaluateAiReadiness({
    domain,
    finalUrl: homeRes.finalUrl || parsed.toString(),
    httpStatus: homeRes.status,
    html: homeRes.body,
    robotsTxt,
    llmsTxtBody,
    llmsFullTxtExists,
    sitemapXmlBody,
    generateDraft,
  });

  const result: AiSeoAuditResult = {
    input: rawUrl,
    reachable,
    ...evaluated,
    auditedAt: new Date().toISOString(),
  };

  if (!reachable) {
    result.error = homeRes.error ?? `HTTP ${homeRes.status}`;
  }

  return result;
}

function parseRobotsGroups(robotsTxt: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastLineWasAgent = false;

  const normalized = robotsTxt.replace(/^\uFEFF/, '');
  for (const rawLine of normalized.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    const separator = line.indexOf(':');
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();

    if (key === 'user-agent') {
      if (!current || !lastLineWasAgent) {
        current = { agents: [], disallow: [], allow: [] };
        groups.push(current);
      }
      if (value) current.agents.push(value.toLowerCase());
      lastLineWasAgent = true;
      continue;
    }

    if (key === 'allow' || key === 'disallow') {
      if (!current) {
        lastLineWasAgent = false;
        continue;
      }
      if (key === 'allow') current.allow.push(value);
      else current.disallow.push(value);
      lastLineWasAgent = false;
      continue;
    }

    lastLineWasAgent = false;
  }

  return groups;
}

function getBotPolicy(groups: RobotsGroup[], botName: AiBotName): AiBotPolicyStatus {
  const bot = botName.toLowerCase();
  const specific = groups.filter((group) => group.agents.includes(bot));
  if (specific.length > 0) return evaluateRobotsGroups(specific);

  const wildcard = groups.filter((group) => group.agents.includes('*'));
  if (wildcard.length > 0) return evaluateRobotsGroups(wildcard);

  return 'unspecified';
}

function evaluateRobotsGroups(groups: RobotsGroup[]): AiBotPolicyStatus {
  const allowsRoot = groups.some((group) => group.allow.some((path) => isRootPath(path)));
  if (allowsRoot) return 'allowed';

  const blocksRoot = groups.some((group) => group.disallow.some((path) => isRootPath(path)));
  return blocksRoot ? 'disallowed' : 'allowed';
}

function isRootPath(path: string): boolean {
  const clean = path.trim();
  return clean === '/' || clean === '/*';
}

function buildPitchAngles(ctx: PitchAngleContext): string[] {
  const angles: string[] = [];

  if (!ctx.llmsTxt.exists) {
    angles.push(
      'No /llms.txt found — ChatGPT, Perplexity, Claude, and Gemini have no curated source to cite.'
    );
  } else {
    if (!ctx.llmsTxt.hasH1Title) {
      angles.push('/llms.txt is missing an H1 site title, weakening machine-readable context.');
    }
    if (!ctx.llmsTxt.hasBlockquoteSummary) {
      angles.push('/llms.txt is missing a blockquote summary that AI answer engines can quote.');
    }
    if (ctx.llmsTxt.markdownLinkCount === 0) {
      angles.push('/llms.txt contains no markdown links to key pages.');
    }
  }

  if (!ctx.llmsFullTxtExists) {
    angles.push(
      'No /llms-full.txt found — deeper AI retrieval lacks a consolidated full-content index.'
    );
  }
  if (!ctx.hasSitemapXml) {
    angles.push('No valid sitemap.xml detected — AI crawlers have a harder time discovering pages.');
  }
  if (ctx.jsonLdTypes.length === 0) {
    angles.push('No JSON-LD structured data detected — entity understanding for AI search is weak.');
  }
  if (!ctx.openGraphComplete) {
    angles.push('Open Graph tags are incomplete — AI and social previews may render poorly.');
  }
  if (!ctx.metaDescription) {
    angles.push('Missing meta description — AI snippets and search previews lack a concise summary.');
  }
  if (!ctx.canonicalUrl) {
    angles.push('No canonical URL declared — AI indexes may treat duplicate URLs as separate pages.');
  }

  const blockedBots = AI_BOTS.filter((bot) => ctx.aiCrawlers[bot] === 'disallowed');
  if (blockedBots.length > 0) {
    angles.push(
      `robots.txt blocks AI crawlers: ${blockedBots.join(', ')} — content is invisible to those engines.`
    );
  }

  const unspecifiedBots = AI_BOTS.filter((bot) => ctx.aiCrawlers[bot] === 'unspecified');
  if (unspecifiedBots.length === AI_BOTS.length) {
    angles.push(
      'robots.txt has no explicit AI crawler rules — declare GPTBot, ClaudeBot, PerplexityBot, and Google-Extended access.'
    );
  }

  return angles;
}

function computeReadinessScore(ctx: ReadinessScoreContext): number {
  let score = 0;
  if (ctx.httpStatus >= 200 && ctx.httpStatus < 300) score += 10;
  if (ctx.title) score += 5;
  if (ctx.metaDescription) score += 10;
  if (ctx.canonicalUrl) score += 5;
  if (ctx.hasSitemapXml) score += 10;
  if (ctx.jsonLdTypes.length > 0) score += 10;
  if (ctx.openGraphComplete) score += 5;

  if (ctx.llmsTxt.exists) {
    score += 15;
    if (ctx.llmsTxt.hasH1Title) score += 3;
    if (ctx.llmsTxt.hasBlockquoteSummary) score += 2;
    if (ctx.llmsTxt.markdownLinkCount > 0) score += 5;
  }
  if (ctx.llmsFullTxtExists) score += 5;

  let crawlerCredit = 0;
  for (const bot of AI_BOTS) {
    const status = ctx.aiCrawlers[bot];
    if (status === 'allowed') crawlerCredit += 1;
    else if (status === 'unspecified') crawlerCredit += 0.5;
  }
  score += Math.round((crawlerCredit / AI_BOTS.length) * 15);

  return Math.max(0, Math.min(100, Math.round(score)));
}

function buildSuggestedLlmsTxt(input: {
  title: string;
  metaDescription: string;
  finalUrl: string;
  html: string;
  sitemapXmlBody: string | null;
}): string {
  const siteTitle = input.title.trim() || hostnameFromUrl(input.finalUrl) || 'Website';
  const summary =
    input.metaDescription.trim() ||
    `Official website for ${siteTitle}, with key pages, products, and contact information.`;
  const pages = collectKeyPages(input.html, input.finalUrl, input.sitemapXmlBody).slice(0, 12);

  const lines: string[] = [`# ${siteTitle}`, '', `> ${summary}`, '', '## Key Pages'];

  if (pages.length === 0) {
    lines.push(`- [Home](${rootUrl(input.finalUrl)})`);
  } else {
    for (const page of pages) {
      lines.push(`- [${page.label}](${page.url})`);
    }
  }

  return `${lines.join('\n')}\n`;
}

function collectKeyPages(
  html: string,
  finalUrl: string,
  sitemapXmlBody: string | null
): KeyPage[] {
  let origin = '';
  try {
    origin = new URL(finalUrl).origin;
  } catch {
    origin = '';
  }

  const pages = new Map<string, KeyPage>();

  const addPage = (rawUrl: string, rawLabel: string, baseScore: number): void => {
    try {
      const resolved = new URL(rawUrl, finalUrl || undefined);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      if (origin && resolved.origin !== origin) return;

      resolved.hash = '';
      const path = resolved.pathname;
      if (path === '/' || path === '') return;
      if (ASSET_EXT_PATTERN.test(path)) return;

      const cleanUrl = resolved.toString();
      const label = sanitizeLabel(rawLabel) || labelFromPath(path);
      if (!label) return;

      let score = baseScore;
      for (const rule of KEY_PAGE_RULES) {
        if (rule.re.test(path)) {
          score = Math.max(score, rule.score);
          break;
        }
      }

      const existing = pages.get(cleanUrl);
      if (!existing || score > existing.score) {
        pages.set(cleanUrl, { url: cleanUrl, label, score });
      }
    } catch {
      // Ignore malformed or unresolvable links.
    }
  };

  if (html) {
    const $ = cheerio.load(html);
    $('a[href]').each((_, element) => {
      const href = ($(element).attr('href') ?? '').trim();
      if (!href || href.startsWith('#') || /^(?:mailto|tel|javascript):/i.test(href)) return;
      addPage(href, $(element).text(), 50);
    });
  }

  if (sitemapXmlBody) {
    for (const match of sitemapXmlBody.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
      const loc = decodeXmlEntities(match[1] ?? '').trim();
      if (loc) addPage(loc, '', 40);
    }
  }

  return Array.from(pages.values())
    .sort((a, b) => b.score - a.score || a.url.localeCompare(b.url))
    .slice(0, 12);
}

function extractJsonLdTypes($: cheerio.CheerioAPI): string[] {
  const types = new Set<string>();

  $('script').each((_, element) => {
    const type = ($(element).attr('type') ?? '').toLowerCase();
    if (!type.startsWith('application/ld+json')) return;

    const raw = $(element).html();
    if (!raw) return;

    try {
      const parsed: unknown = JSON.parse(raw);
      collectJsonLdTypes(parsed, types);
    } catch {
      // Ignore malformed JSON-LD blocks.
    }
  });

  return Array.from(types);
}

function collectJsonLdTypes(value: unknown, out: Set<string>): void {
  if (!value) return;

  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdTypes(item, out);
    return;
  }

  if (typeof value !== 'object') return;

  const node = value as Record<string, unknown>;
  const type = node['@type'];
  if (typeof type === 'string' && type.trim()) {
    out.add(type.trim());
  } else if (Array.isArray(type)) {
    for (const entry of type) {
      if (typeof entry === 'string' && entry.trim()) out.add(entry.trim());
    }
  }

  if (Array.isArray(node['@graph'])) {
    collectJsonLdTypes(node['@graph'], out);
  }
}

function resolveLlmsUrl(finalUrl: string, domain: string): string {
  try {
    return new URL('/llms.txt', finalUrl).toString();
  } catch {
    const host = domain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    return host ? `https://${host}/llms.txt` : '/llms.txt';
  }
}

function hostnameFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function rootUrl(url: string): string {
  try {
    return new URL('/', url).toString();
  } catch {
    return url;
  }
}

function labelFromPath(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  if (!last) return 'Home';

  let decoded = last;
  try {
    decoded = decodeURIComponent(last);
  } catch {
    // Keep the raw segment when it is not valid percent-encoding.
  }

  const cleaned = decoded
    .replace(/\.(?:html?|php|aspx?|md)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'Home';
  return cleaned.replace(/\b[a-z]/g, (char) => char.toUpperCase()).slice(0, 80);
}

function sanitizeLabel(value: string): string {
  return cleanText(value).replace(/[\[\]]/g, '').slice(0, 100).trim();
}

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'");
}

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function countMarkdownLinks(markdown: string): number {
  const matches = markdown.match(/\[[^\]]+\]\([^)]+\)/g);
  return matches ? matches.length : 0;
}

function pickPlainText(result: FetchLikeResult): string | null {
  if (!result.ok || result.status !== 200) return null;
  if (result.contentType.toLowerCase().includes('text/html')) return null;
  return result.body.trim() ? result.body : null;
}

function emptyAuditResult(rawUrl: string, error: string): AiSeoAuditResult {
  return {
    input: rawUrl,
    domain: rawUrl.trim(),
    finalUrl: rawUrl.trim(),
    reachable: false,
    httpStatus: 0,
    title: '',
    metaDescription: '',
    canonicalUrl: '',
    hasSitemapXml: false,
    jsonLdTypes: [],
    openGraphComplete: false,
    llmsTxt: {
      exists: false,
      url: '',
      byteLength: 0,
      hasH1Title: false,
      hasBlockquoteSummary: false,
      markdownLinkCount: 0,
    },
    llmsFullTxtExists: false,
    aiCrawlers: {
      GPTBot: 'unspecified',
      'OAI-SearchBot': 'unspecified',
      'ChatGPT-User': 'unspecified',
      ClaudeBot: 'unspecified',
      PerplexityBot: 'unspecified',
      'Google-Extended': 'unspecified',
      'Applebot-Extended': 'unspecified',
      CCBot: 'unspecified',
    },
    aiReadinessScore: 0,
    agencyPitchAngles: [],
    suggestedLlmsTxt: '',
    auditedAt: new Date().toISOString(),
    error,
  };
}
