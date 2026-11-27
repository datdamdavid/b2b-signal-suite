// src/main.ts
import { Actor, log } from "apify";
import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

// ../../packages/core/src/http.ts
var USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
];
var BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^\[?fc00:/i,
  /^\[?fe80:/i,
  /\.internal$/i,
  /\.local$/i
];
function normalizeUrl(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Empty URL or domain input");
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (!host.includes(".") || BLOCKED_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error(`Disallowed or invalid target hostname: ${host}`);
  }
  return parsed;
}
async function safeFetchText(targetUrl, options = {}) {
  const timeoutMs = options.timeoutMs ?? 12e3;
  const maxBytes = options.maxBytes ?? 15e5;
  const start = Date.now();
  const parsed = normalizeUrl(targetUrl);
  const ua = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": ua,
        Accept: options.accept ?? "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
        "Accept-Language": "en-US,en;q=0.9"
      }
    });
    if (res.url) {
      normalizeUrl(res.url);
    }
    const contentType = res.headers.get("content-type") ?? "";
    const reader = res.body?.getReader();
    let body = "";
    if (reader) {
      const decoder = new TextDecoder("utf-8", { fatal: false });
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        body += decoder.decode(value, { stream: true });
        if (received >= maxBytes) {
          await reader.cancel();
          break;
        }
      }
      body += decoder.decode();
    } else {
      body = (await res.text()).slice(0, maxBytes);
    }
    return {
      ok: res.ok,
      status: res.status,
      finalUrl: res.url || parsed.toString(),
      contentType,
      body,
      latencyMs: Date.now() - start
    };
  } catch (err) {
    if (parsed.protocol === "https:" && !rawHasExplicitHttps(targetUrl)) {
      try {
        const httpUrl = new URL(parsed.toString());
        httpUrl.protocol = "http:";
        const fallbackRes = await fetch(httpUrl.toString(), {
          method: "GET",
          redirect: "follow",
          headers: { "User-Agent": ua },
          signal: AbortSignal.timeout(Math.min(timeoutMs, 8e3))
        });
        if (fallbackRes.url) normalizeUrl(fallbackRes.url);
        const text = (await fallbackRes.text()).slice(0, maxBytes);
        return {
          ok: fallbackRes.ok,
          status: fallbackRes.status,
          finalUrl: fallbackRes.url || httpUrl.toString(),
          contentType: fallbackRes.headers.get("content-type") ?? "",
          body: text,
          latencyMs: Date.now() - start
        };
      } catch {
      }
    }
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 0,
      finalUrl: parsed.toString(),
      contentType: "",
      body: "",
      latencyMs: Date.now() - start,
      error: message
    };
  } finally {
    clearTimeout(timer);
  }
}
function rawHasExplicitHttps(input) {
  return /^https:\/\//i.test(input.trim());
}
async function mapConcurrent(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  const runners = Array.from(
    { length: Math.max(1, Math.min(concurrency, items.length)) },
    () => next()
  );
  await Promise.all(runners);
  return results;
}

// ../../packages/core/src/smb-enricher.ts
import * as cheerio from "cheerio";

// ../../packages/core/src/ats-hiring.ts
import * as cheerio2 from "cheerio";

// ../../packages/core/src/pricing-monitor.ts
import * as cheerio3 from "cheerio";

// ../../packages/core/src/ai-seo-auditor.ts
import * as cheerio4 from "cheerio";
var AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot"
];
var ASSET_EXT_PATTERN = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|map|woff2?|ttf|eot|mp4|webm|mp3|pdf|zip|gz)$/i;
var KEY_PAGE_RULES = [
  { re: /\/(?:about|about-us|company|team|our-story)\b/i, score: 95 },
  { re: /\/(?:product|products|features|solutions|platform|why-us)\b/i, score: 92 },
  { re: /\/(?:pricing|plans)\b/i, score: 90 },
  { re: /\/(?:docs|documentation|api|developers|reference|guides?|integrations)\b/i, score: 88 },
  { re: /\/(?:blog|news|resources|insights|articles|learn)\b/i, score: 84 },
  { re: /\/(?:services|use-cases|customers|case-studies|testimonials)\b/i, score: 82 },
  { re: /\/(?:contact|contact-us|support|help|faq)\b/i, score: 78 },
  { re: /\/(?:security|trust|legal|privacy|terms)\b/i, score: 60 }
];
function evaluateAiReadiness(params) {
  const {
    domain,
    finalUrl,
    httpStatus,
    html,
    robotsTxt,
    llmsTxtBody,
    llmsFullTxtExists,
    sitemapXmlBody,
    generateDraft
  } = params;
  const $ = cheerio4.load(html || "");
  const title = (cleanText($("title").first().text()) || cleanText($('meta[property="og:title"]').attr("content") ?? "")).slice(0, 240);
  const metaDescription = (cleanText($('meta[name="description"]').attr("content") ?? "") || cleanText($('meta[property="og:description"]').attr("content") ?? "")).slice(0, 500);
  const canonicalHref = ($('link[rel~="canonical"]').attr("href") ?? "").trim();
  let canonicalUrl = "";
  if (canonicalHref) {
    try {
      canonicalUrl = new URL(canonicalHref, finalUrl).toString();
    } catch {
      canonicalUrl = canonicalHref;
    }
  }
  const ogTitle = ($('meta[property="og:title"]').attr("content") ?? "").trim();
  const ogDescription = ($('meta[property="og:description"]').attr("content") ?? "").trim();
  const ogImage = ($('meta[property="og:image"]').attr("content") ?? "").trim();
  const ogUrl = ($('meta[property="og:url"]').attr("content") ?? "").trim();
  const ogType = ($('meta[property="og:type"]').attr("content") ?? "").trim();
  const openGraphComplete = Boolean(
    ogTitle && ogImage && ogUrl && (ogDescription || ogType)
  );
  const jsonLdTypes = extractJsonLdTypes($);
  const hasSitemapXml = Boolean(
    sitemapXmlBody && /<(?:urlset|sitemapindex)[\s/>]/i.test(sitemapXmlBody)
  );
  const llmsBody = llmsTxtBody ?? "";
  const llmsTxt = {
    exists: llmsBody.trim().length > 0,
    url: resolveLlmsUrl(finalUrl, domain),
    byteLength: utf8ByteLength(llmsBody),
    hasH1Title: /^#\s+\S/m.test(llmsBody),
    hasBlockquoteSummary: /^>\s+\S/m.test(llmsBody),
    markdownLinkCount: countMarkdownLinks(llmsBody)
  };
  const robotsGroups = robotsTxt ? parseRobotsGroups(robotsTxt) : [];
  const aiCrawlers = {
    GPTBot: getBotPolicy(robotsGroups, "GPTBot"),
    "OAI-SearchBot": getBotPolicy(robotsGroups, "OAI-SearchBot"),
    "ChatGPT-User": getBotPolicy(robotsGroups, "ChatGPT-User"),
    ClaudeBot: getBotPolicy(robotsGroups, "ClaudeBot"),
    PerplexityBot: getBotPolicy(robotsGroups, "PerplexityBot"),
    "Google-Extended": getBotPolicy(robotsGroups, "Google-Extended"),
    "Applebot-Extended": getBotPolicy(robotsGroups, "Applebot-Extended"),
    CCBot: getBotPolicy(robotsGroups, "CCBot")
  };
  const agencyPitchAngles = buildPitchAngles({
    llmsTxt,
    llmsFullTxtExists,
    hasSitemapXml,
    jsonLdTypes,
    openGraphComplete,
    metaDescription,
    canonicalUrl,
    aiCrawlers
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
    aiCrawlers
  });
  const suggestedLlmsTxt = generateDraft === false ? "" : buildSuggestedLlmsTxt({
    title,
    metaDescription,
    finalUrl,
    html,
    sitemapXmlBody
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
    suggestedLlmsTxt
  };
}
async function auditAiSearchReadiness(rawUrl, options = {}) {
  const generateDraft = options.generateDraft ?? true;
  const timeoutMs = options.timeoutMs ?? 12e3;
  let parsed;
  try {
    parsed = normalizeUrl(rawUrl);
  } catch (err) {
    return emptyAuditResult(rawUrl, err instanceof Error ? err.message : String(err));
  }
  const domain = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  const origin = parsed.origin;
  const secondaryTimeout = Math.min(timeoutMs, 8e3);
  const [homeRes, robotsRes, llmsRes, llmsFullRes, sitemapRes] = await Promise.all([
    safeFetchText(parsed.toString(), { timeoutMs }),
    safeFetchText(`${origin}/robots.txt`, { timeoutMs: secondaryTimeout, maxBytes: 1e5 }),
    safeFetchText(`${origin}/llms.txt`, { timeoutMs: secondaryTimeout, maxBytes: 1e5 }),
    safeFetchText(`${origin}/llms-full.txt`, { timeoutMs: secondaryTimeout, maxBytes: 1e5 }),
    safeFetchText(`${origin}/sitemap.xml`, { timeoutMs: secondaryTimeout, maxBytes: 5e5 })
  ]);
  const reachable = homeRes.ok || homeRes.body.trim().length > 0;
  const robotsTxt = pickPlainText(robotsRes);
  const llmsTxtBody = pickPlainText(llmsRes);
  const llmsFullTxtExists = Boolean(pickPlainText(llmsFullRes));
  const sitemapXmlBody = sitemapRes.ok && sitemapRes.status === 200 && !sitemapRes.contentType.toLowerCase().includes("text/html") && /<(?:urlset|sitemapindex)[\s/>]/i.test(sitemapRes.body) ? sitemapRes.body : null;
  const evaluated = evaluateAiReadiness({
    domain,
    finalUrl: homeRes.finalUrl || parsed.toString(),
    httpStatus: homeRes.status,
    html: homeRes.body,
    robotsTxt,
    llmsTxtBody,
    llmsFullTxtExists,
    sitemapXmlBody,
    generateDraft
  });
  const result = {
    input: rawUrl,
    reachable,
    ...evaluated,
    auditedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (!reachable) {
    result.error = homeRes.error ?? `HTTP ${homeRes.status}`;
  }
  return result;
}
function parseRobotsGroups(robotsTxt) {
  const groups = [];
  let current = null;
  let lastLineWasAgent = false;
  const normalized = robotsTxt.replace(/^\uFEFF/, "");
  for (const rawLine of normalized.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const separator = line.indexOf(":");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (key === "user-agent") {
      if (!current || !lastLineWasAgent) {
        current = { agents: [], disallow: [], allow: [] };
        groups.push(current);
      }
      if (value) current.agents.push(value.toLowerCase());
      lastLineWasAgent = true;
      continue;
    }
    if (key === "allow" || key === "disallow") {
      if (!current) {
        lastLineWasAgent = false;
        continue;
      }
      if (key === "allow") current.allow.push(value);
      else current.disallow.push(value);
      lastLineWasAgent = false;
      continue;
    }
    lastLineWasAgent = false;
  }
  return groups;
}
function getBotPolicy(groups, botName) {
  const bot = botName.toLowerCase();
  const specific = groups.filter((group) => group.agents.includes(bot));
  if (specific.length > 0) return evaluateRobotsGroups(specific);
  const wildcard = groups.filter((group) => group.agents.includes("*"));
  if (wildcard.length > 0) return evaluateRobotsGroups(wildcard);
  return "unspecified";
}
function evaluateRobotsGroups(groups) {
  const allowsRoot = groups.some((group) => group.allow.some((path) => isRootPath(path)));
  if (allowsRoot) return "allowed";
  const blocksRoot = groups.some((group) => group.disallow.some((path) => isRootPath(path)));
  return blocksRoot ? "disallowed" : "allowed";
}
function isRootPath(path) {
  const clean = path.trim();
  return clean === "/" || clean === "/*";
}
function buildPitchAngles(ctx) {
  const angles = [];
  if (!ctx.llmsTxt.exists) {
    angles.push(
      "No /llms.txt found \u2014 ChatGPT, Perplexity, Claude, and Gemini have no curated source to cite."
    );
  } else {
    if (!ctx.llmsTxt.hasH1Title) {
      angles.push("/llms.txt is missing an H1 site title, weakening machine-readable context.");
    }
    if (!ctx.llmsTxt.hasBlockquoteSummary) {
      angles.push("/llms.txt is missing a blockquote summary that AI answer engines can quote.");
    }
    if (ctx.llmsTxt.markdownLinkCount === 0) {
      angles.push("/llms.txt contains no markdown links to key pages.");
    }
  }
  if (!ctx.llmsFullTxtExists) {
    angles.push(
      "No /llms-full.txt found \u2014 deeper AI retrieval lacks a consolidated full-content index."
    );
  }
  if (!ctx.hasSitemapXml) {
    angles.push("No valid sitemap.xml detected \u2014 AI crawlers have a harder time discovering pages.");
  }
  if (ctx.jsonLdTypes.length === 0) {
    angles.push("No JSON-LD structured data detected \u2014 entity understanding for AI search is weak.");
  }
  if (!ctx.openGraphComplete) {
    angles.push("Open Graph tags are incomplete \u2014 AI and social previews may render poorly.");
  }
  if (!ctx.metaDescription) {
    angles.push("Missing meta description \u2014 AI snippets and search previews lack a concise summary.");
  }
  if (!ctx.canonicalUrl) {
    angles.push("No canonical URL declared \u2014 AI indexes may treat duplicate URLs as separate pages.");
  }
  const blockedBots = AI_BOTS.filter((bot) => ctx.aiCrawlers[bot] === "disallowed");
  if (blockedBots.length > 0) {
    angles.push(
      `robots.txt blocks AI crawlers: ${blockedBots.join(", ")} \u2014 content is invisible to those engines.`
    );
  }
  const unspecifiedBots = AI_BOTS.filter((bot) => ctx.aiCrawlers[bot] === "unspecified");
  if (unspecifiedBots.length === AI_BOTS.length) {
    angles.push(
      "robots.txt has no explicit AI crawler rules \u2014 declare GPTBot, ClaudeBot, PerplexityBot, and Google-Extended access."
    );
  }
  return angles;
}
function computeReadinessScore(ctx) {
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
    if (status === "allowed") crawlerCredit += 1;
    else if (status === "unspecified") crawlerCredit += 0.5;
  }
  score += Math.round(crawlerCredit / AI_BOTS.length * 15);
  return Math.max(0, Math.min(100, Math.round(score)));
}
function buildSuggestedLlmsTxt(input) {
  const siteTitle = input.title.trim() || hostnameFromUrl(input.finalUrl) || "Website";
  const summary = input.metaDescription.trim() || `Official website for ${siteTitle}, with key pages, products, and contact information.`;
  const pages = collectKeyPages(input.html, input.finalUrl, input.sitemapXmlBody).slice(0, 12);
  const lines = [`# ${siteTitle}`, "", `> ${summary}`, "", "## Key Pages"];
  if (pages.length === 0) {
    lines.push(`- [Home](${rootUrl(input.finalUrl)})`);
  } else {
    for (const page of pages) {
      lines.push(`- [${page.label}](${page.url})`);
    }
  }
  return `${lines.join("\n")}
`;
}
function collectKeyPages(html, finalUrl, sitemapXmlBody) {
  let origin = "";
  try {
    origin = new URL(finalUrl).origin;
  } catch {
    origin = "";
  }
  const pages = /* @__PURE__ */ new Map();
  const addPage = (rawUrl, rawLabel, baseScore) => {
    try {
      const resolved = new URL(rawUrl, finalUrl || void 0);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
      if (origin && resolved.origin !== origin) return;
      resolved.hash = "";
      const path = resolved.pathname;
      if (path === "/" || path === "") return;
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
    }
  };
  if (html) {
    const $ = cheerio4.load(html);
    $("a[href]").each((_, element) => {
      const href = ($(element).attr("href") ?? "").trim();
      if (!href || href.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(href)) return;
      addPage(href, $(element).text(), 50);
    });
  }
  if (sitemapXmlBody) {
    for (const match of sitemapXmlBody.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
      const loc = decodeXmlEntities(match[1] ?? "").trim();
      if (loc) addPage(loc, "", 40);
    }
  }
  return Array.from(pages.values()).sort((a, b) => b.score - a.score || a.url.localeCompare(b.url)).slice(0, 12);
}
function extractJsonLdTypes($) {
  const types = /* @__PURE__ */ new Set();
  $("script").each((_, element) => {
    const type = ($(element).attr("type") ?? "").toLowerCase();
    if (!type.startsWith("application/ld+json")) return;
    const raw = $(element).html();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      collectJsonLdTypes(parsed, types);
    } catch {
    }
  });
  return Array.from(types);
}
function collectJsonLdTypes(value, out) {
  if (!value) return;
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdTypes(item, out);
    return;
  }
  if (typeof value !== "object") return;
  const node = value;
  const type = node["@type"];
  if (typeof type === "string" && type.trim()) {
    out.add(type.trim());
  } else if (Array.isArray(type)) {
    for (const entry of type) {
      if (typeof entry === "string" && entry.trim()) out.add(entry.trim());
    }
  }
  if (Array.isArray(node["@graph"])) {
    collectJsonLdTypes(node["@graph"], out);
  }
}
function resolveLlmsUrl(finalUrl, domain) {
  try {
    return new URL("/llms.txt", finalUrl).toString();
  } catch {
    const host = domain.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    return host ? `https://${host}/llms.txt` : "/llms.txt";
  }
}
function hostnameFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}
function rootUrl(url) {
  try {
    return new URL("/", url).toString();
  } catch {
    return url;
  }
}
function labelFromPath(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1] ?? "";
  if (!last) return "Home";
  let decoded = last;
  try {
    decoded = decodeURIComponent(last);
  } catch {
  }
  const cleaned = decoded.replace(/\.(?:html?|php|aspx?|md)$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Home";
  return cleaned.replace(/\b[a-z]/g, (char) => char.toUpperCase()).slice(0, 80);
}
function sanitizeLabel(value) {
  return cleanText(value).replace(/[\[\]]/g, "").slice(0, 100).trim();
}
function cleanText(value) {
  return value.replace(/\s+/g, " ").trim();
}
function decodeXmlEntities(value) {
  return value.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'");
}
function utf8ByteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}
function countMarkdownLinks(markdown) {
  const matches = markdown.match(/\[[^\]]+\]\([^)]+\)/g);
  return matches ? matches.length : 0;
}
function pickPlainText(result) {
  if (!result.ok || result.status !== 200) return null;
  if (result.contentType.toLowerCase().includes("text/html")) return null;
  return result.body.trim() ? result.body : null;
}
function emptyAuditResult(rawUrl, error) {
  return {
    input: rawUrl,
    domain: rawUrl.trim(),
    finalUrl: rawUrl.trim(),
    reachable: false,
    httpStatus: 0,
    title: "",
    metaDescription: "",
    canonicalUrl: "",
    hasSitemapXml: false,
    jsonLdTypes: [],
    openGraphComplete: false,
    llmsTxt: {
      exists: false,
      url: "",
      byteLength: 0,
      hasH1Title: false,
      hasBlockquoteSummary: false,
      markdownLinkCount: 0
    },
    llmsFullTxtExists: false,
    aiCrawlers: {
      GPTBot: "unspecified",
      "OAI-SearchBot": "unspecified",
      "ChatGPT-User": "unspecified",
      ClaudeBot: "unspecified",
      PerplexityBot: "unspecified",
      "Google-Extended": "unspecified",
      "Applebot-Extended": "unspecified",
      CCBot: "unspecified"
    },
    aiReadinessScore: 0,
    agencyPitchAngles: [],
    suggestedLlmsTxt: "",
    auditedAt: (/* @__PURE__ */ new Date()).toISOString(),
    error
  };
}

// ../../packages/core/src/compliance-auditor.ts
import * as cheerio5 from "cheerio";

// src/main.ts
var PPE_EVENT_SITE_AI_AUDITED = "site-ai-audited";
var DEFAULT_URLS = ["https://cloudflare.com", "https://calendly.com"];
async function chargeSafely(eventName, count = 1) {
  try {
    const res = await Actor.charge({ eventName, count });
    return Boolean(res?.eventChargeLimitReached);
  } catch (err) {
    log.debug(`PPE charge skipped/non-fatal: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}
async function runBatchMode() {
  const input = await Actor.getInput() ?? {};
  const rawUrls = Array.isArray(input.urls) && input.urls.length > 0 ? input.urls : DEFAULT_URLS;
  const uniqueUrls = Array.from(new Set(rawUrls.map((url) => url.trim()).filter(Boolean)));
  const concurrency = Math.min(Math.max(input.concurrency ?? 8, 1), 25);
  const onlyReachable = input.onlyReachable ?? true;
  const generateDraft = input.generateDraft ?? true;
  log.info(
    `Auditing ${uniqueUrls.length} URL(s) for AI search readiness with concurrency=${concurrency}`
  );
  let limitReached = false;
  await mapConcurrent(uniqueUrls, concurrency, async (url) => {
    if (limitReached) return;
    const result = await auditAiSearchReadiness(url, { generateDraft });
    if (onlyReachable && !result.reachable) {
      log.warning(`Skipping unreachable URL: ${url} (${result.error ?? "unreachable"})`);
      return;
    }
    await Actor.pushData(result);
    if (result.reachable) {
      const hitCap = await chargeSafely(PPE_EVENT_SITE_AI_AUDITED, 1);
      if (hitCap) {
        log.warning("User max Pay-Per-Event spending cap reached; stopping remaining queue.");
        limitReached = true;
      }
    }
  });
  log.info("Batch AI SEO audit completed.");
}
function createMcpServer() {
  const server = new McpServer({
    name: "ai-seo-llms-txt-geo-auditor",
    version: "1.0.0"
  });
  server.tool(
    "audit_ai_search_readiness",
    "Audit a website for AI search (GEO) readiness: /llms.txt and /llms-full.txt, AI crawler robots.txt policies (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended, CCBot), JSON-LD, Open Graph, sitemap.xml, a 0-100 readiness score, agency pitch angles, and a suggested llms.txt draft.",
    {
      url: z.string().describe('Website URL or bare domain (e.g., "https://cloudflare.com" or "calendly.com")'),
      generateDraft: z.boolean().default(true).describe("Generate a suggested llms.txt markdown draft from discovered pages.")
    },
    async ({ url, generateDraft }) => {
      const result = await auditAiSearchReadiness(url, { generateDraft });
      if (result.reachable) {
        await chargeSafely(PPE_EVENT_SITE_AI_AUDITED, 1);
      }
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );
  return server;
}
async function runStandbyMode() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.get("/", (req, res) => {
    if (req.headers["x-apify-container-server-readiness-probe"]) {
      res.status(200).send("Readiness probe OK");
      return;
    }
    res.json({
      actor: "ai-seo-llms-txt-geo-auditor",
      mode: "STANDBY",
      endpoints: {
        audit: 'POST /api/audit { "url": "https://example.com" }',
        mcp: "POST /mcp (Streamable HTTP MCP)"
      }
    });
  });
  app.post("/api/audit", async (req, res) => {
    const url = typeof req.body?.url === "string" ? req.body.url : "";
    if (!url) {
      res.status(400).json({ error: 'Provide "url" string in JSON body.' });
      return;
    }
    const generateDraft = req.body?.generateDraft === void 0 ? true : Boolean(req.body.generateDraft);
    const result = await auditAiSearchReadiness(url, { generateDraft });
    if (result.reachable) {
      await chargeSafely(PPE_EVENT_SITE_AI_AUDITED, 1);
    }
    res.json(result);
  });
  app.all("/mcp", async (req, res) => {
    try {
      const server = createMcpServer();
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: void 0
      });
      res.on("close", () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      log.error(`MCP error: ${err instanceof Error ? err.message : String(err)}`);
      if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
    }
  });
  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4323);
  app.listen(port, () => {
    log.info(`AI SEO LLMs.txt GEO Auditor Standby + MCP server listening on port ${port}`);
  });
}
await Actor.init();
if (Actor.getEnv().metaOrigin === "STANDBY" || process.env.APIFY_META_ORIGIN === "STANDBY") {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
