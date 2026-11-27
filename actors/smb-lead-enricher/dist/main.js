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
var TECH_RULES = [
  // CMS & Builders
  { name: "WordPress", category: "cms", patterns: [/wp-content\//i, /wp-includes\//i, /generator"\s+content="WordPress/i] },
  { name: "Webflow", category: "cms", patterns: [/data-wf-site=/i, /assets\.website-files\.com/i, /webflow\.js/i] },
  { name: "Squarespace", category: "cms", patterns: [/static1\.squarespace\.com/i, /squarespace-cdn\.com/i] },
  { name: "Wix", category: "cms", patterns: [/static\.wixstatic\.com/i, /wix-code-sdk/i] },
  { name: "Framer", category: "cms", patterns: [/framerusercontent\.com/i, /name="generator"\s+content="Framer/i] },
  { name: "Ghost", category: "cms", patterns: [/content="Ghost\s/i, /ghost-sdk/i] },
  { name: "Duda", category: "cms", patterns: [/irp\.cdn-website\.com/i, /dudaone\.com/i] },
  // Booking & Scheduling
  { name: "Calendly", category: "bookingAndScheduling", patterns: [/assets\.calendly\.com/i, /calendly\.com\/[a-z0-9_-]+/i] },
  { name: "Cal.com", category: "bookingAndScheduling", patterns: [/app\.cal\.com/i, /cal\.com\/embed/i] },
  { name: "Acuity Scheduling", category: "bookingAndScheduling", patterns: [/acuityscheduling\.com/i, /squarespacescheduling\.com/i] },
  { name: "OnceHub", category: "bookingAndScheduling", patterns: [/go\.oncehub\.com/i] },
  { name: "Chili Piper", category: "bookingAndScheduling", patterns: [/chilipiper\.com/i] },
  // Vertical SMB Operations (Trades, Medspa, Dental, Fitness, Hospitality)
  { name: "ServiceTitan", category: "verticalSmbTools", patterns: [/servicetitan\.com/i, /go\.servicetitan/i, /scheduleengine\.com/i] },
  { name: "Jobber", category: "verticalSmbTools", patterns: [/clienthub\.getjobber\.com/i, /getjobber\.com/i] },
  { name: "Housecall Pro", category: "verticalSmbTools", patterns: [/housecallpro\.com/i, /book\.housecallpro\.com/i] },
  { name: "Workiz", category: "verticalSmbTools", patterns: [/workiz\.com/i] },
  { name: "Mindbody", category: "verticalSmbTools", patterns: [/mindbodyonline\.com/i, /healcode\.com/i] },
  { name: "Boulevard", category: "verticalSmbTools", patterns: [/joinblvd\.com/i, /blvd\.co/i] },
  { name: "Vagaro", category: "verticalSmbTools", patterns: [/vagaro\.com/i] },
  { name: "Zenoti", category: "verticalSmbTools", patterns: [/zenoti\.com/i] },
  { name: "Jane App", category: "verticalSmbTools", patterns: [/janeapp\.com/i] },
  { name: "NexHealth", category: "verticalSmbTools", patterns: [/nexhealth\.com/i] },
  { name: "Zocdoc", category: "verticalSmbTools", patterns: [/zocdoc\.com/i] },
  { name: "OpenTable", category: "verticalSmbTools", patterns: [/opentable\.com/i] },
  { name: "Resy", category: "verticalSmbTools", patterns: [/resy\.com/i] },
  // Ecommerce & POS
  { name: "Shopify", category: "ecommerceAndPos", patterns: [/cdn\.shopify\.com/i, /Shopify\.theme/i] },
  { name: "WooCommerce", category: "ecommerceAndPos", patterns: [/woocommerce/i, /wc-blocks/i] },
  { name: "Toast POS", category: "ecommerceAndPos", patterns: [/toasttab\.com/i] },
  { name: "Square Online", category: "ecommerceAndPos", patterns: [/square\.site/i, /squareup\.com\/appointments/i] },
  { name: "ChowNow", category: "ecommerceAndPos", patterns: [/chownow\.com/i] },
  { name: "Stripe", category: "ecommerceAndPos", patterns: [/js\.stripe\.com/i, /checkout\.stripe\.com/i] },
  // CRM & Marketing Automation
  { name: "GoHighLevel", category: "crmAndMarketing", patterns: [/leadconnectorhq\.com/i, /msgsndr\.com/i, /highlevel/i] },
  { name: "HubSpot", category: "crmAndMarketing", patterns: [/js\.hs-scripts\.com/i, /hsforms\.net/i, /hbspt\.forms/i] },
  { name: "Klaviyo", category: "crmAndMarketing", patterns: [/static\.klaviyo\.com/i] },
  { name: "Mailchimp", category: "crmAndMarketing", patterns: [/chimpstatic\.com/i, /list-manage\.com/i] },
  { name: "ActiveCampaign", category: "crmAndMarketing", patterns: [/trackcmp\.net/i, /activehosted\.com/i] },
  // Chat, SMS & Reputation Widgets
  { name: "Intercom", category: "chatAndSupport", patterns: [/widget\.intercom\.io/i, /intercomSettings/i] },
  { name: "Podium", category: "chatAndSupport", patterns: [/connect\.podium\.com/i, /podium\.com/i] },
  { name: "Birdeye", category: "chatAndSupport", patterns: [/birdeye\.com/i] },
  { name: "Drift", category: "chatAndSupport", patterns: [/js\.driftt\.com/i] },
  { name: "Crisp", category: "chatAndSupport", patterns: [/client\.crisp\.chat/i] },
  { name: "Tidio", category: "chatAndSupport", patterns: [/code\.tidio\.co/i] },
  { name: "LiveChat", category: "chatAndSupport", patterns: [/cdn\.livechatinc\.com/i] },
  { name: "Zendesk", category: "chatAndSupport", patterns: [/static\.zdassets\.com/i] }
];
var JUNK_EMAIL_DOMAINS = /* @__PURE__ */ new Set([
  "example.com",
  "domain.com",
  "email.com",
  "yoursite.com",
  "yourdomain.com",
  "sentry.io",
  "sentry.wixpress.com",
  "wixpress.com",
  "w3.org",
  "schema.org",
  "wordpress.org",
  "latofonts.com"
]);
var JUNK_EMAIL_PREFIXES = /^(noreply|no-reply|donotreply|postmaster|mailer-daemon|hostmaster|abuse|sentry)@/i;
var ASSET_EXT_PATTERN = /\.(png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|eot|mp4|pdf)$/i;
function extractSignalsFromHtml(htmlBundles, domain, meta) {
  const combinedHtml = htmlBundles.join("\n");
  const $ = cheerio.load(htmlBundles[0] || "");
  const title = $("title").first().text().replace(/\s+/g, " ").trim().slice(0, 240);
  const metaDescription = ($('meta[name="description"]').attr("content") || $('meta[property="og:description"]').attr("content") || "").replace(/\s+/g, " ").trim().slice(0, 500);
  const hasMobileViewport = $('meta[name="viewport"]').length > 0;
  const usesHttps = meta.finalUrl.startsWith("https://");
  const adPixels = detectAdPixels(combinedHtml);
  const techStack = detectTechStack(combinedHtml);
  const localBusiness = extractLocalBusinessSchema(htmlBundles);
  const emails = extractCleanEmails(htmlBundles, domain);
  const phones = extractCleanPhones(htmlBundles, localBusiness?.telephone);
  const socials = extractSocialLinks(htmlBundles);
  const hasBooking = techStack.bookingAndScheduling.length > 0 || techStack.verticalSmbTools.length > 0;
  const hasChat = techStack.chatAndSupport.length > 0 || techStack.crmAndMarketing.includes("GoHighLevel");
  const runningPaidAds = adPixels.metaPixel || adPixels.googleAds || adPixels.tiktokPixel || adPixels.linkedinInsight;
  const missingRetargetingPixel = (adPixels.googleAds || hasBooking) && !adPixels.metaPixel;
  const pitchAngles = [];
  if (adPixels.googleAds && !adPixels.metaPixel) {
    pitchAngles.push(
      `Running Google Ads (${adPixels.googleAdsIds[0] ?? "tag detected"}) without Meta retargeting pixel`
    );
  }
  if (adPixels.metaPixel && !adPixels.googleAds) {
    pitchAngles.push(
      `Active Meta Pixel (${adPixels.metaPixelIds[0] ?? "detected"}) \u2014 spending on paid social, candidate for Google Search capture`
    );
  }
  if (!hasChat) {
    pitchAngles.push("No live chat or AI web-chat widget detected \u2014 high-converting speed-to-lead angle");
  }
  if (!hasBooking) {
    pitchAngles.push("No online self-booking widget detected \u2014 friction in appointment conversion");
  }
  if (!meta.hasLlmsTxt) {
    pitchAngles.push("Missing /llms.txt AI search visibility file");
  }
  if (!usesHttps) {
    pitchAngles.push("Site does not enforce HTTPS \u2014 immediate trust & SEO issue");
  }
  let leadScore = 35;
  if (emails.length > 0) leadScore += 20;
  if (phones.length > 0) leadScore += 10;
  if (runningPaidAds) leadScore += 20;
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
      pitchAngles
    }
  };
}
function detectAdPixels(html) {
  const metaPixelIds = uniqueMatches(html, /fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/g);
  const metaPixel = metaPixelIds.length > 0 || /connect\.facebook\.net\/[^"']*fbevents\.js/i.test(html);
  const googleAdsIds = uniqueMatches(html, /\b(AW-\d{6,14})\b/g);
  const googleAds = googleAdsIds.length > 0 || /googleadservices\.com\/pagead\/conversion/i.test(html);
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
    hotjar
  };
}
function detectTechStack(html) {
  const stack = {
    cms: [],
    bookingAndScheduling: [],
    crmAndMarketing: [],
    chatAndSupport: [],
    ecommerceAndPos: [],
    verticalSmbTools: []
  };
  for (const rule of TECH_RULES) {
    if (rule.patterns.some((re) => re.test(html))) {
      stack[rule.category].push(rule.name);
    }
  }
  return stack;
}
function extractCleanEmails(htmlBundles, targetDomain) {
  const candidates = /* @__PURE__ */ new Set();
  const cleanRoot = targetDomain.replace(/^www\./i, "").toLowerCase();
  for (const html of htmlBundles) {
    const deobfuscated = html.replace(/&#64;/g, "@").replace(/&#46;/g, ".").replace(/\s*\[\s*at\s*\]\s*|\s*\(\s*at\s*\)\s*/gi, "@").replace(/\s*\[\s*dot\s*\]\s*|\s*\(\s*dot\s*\)\s*/gi, ".");
    const matches = deobfuscated.match(/[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{2,120}\.[a-zA-Z]{2,12}/g) ?? [];
    for (const raw of matches) {
      const email = raw.toLowerCase().replace(/[.,;:)\]}>'"]+$/, "");
      const parts = email.split("@");
      if (parts.length !== 2) continue;
      const [local, host] = parts;
      if (!local || !host || host.startsWith(".") || host.endsWith(".")) continue;
      if (ASSET_EXT_PATTERN.test(email)) continue;
      if (JUNK_EMAIL_PREFIXES.test(email)) continue;
      if (JUNK_EMAIL_DOMAINS.has(host)) continue;
      if (/^\d+x\./.test(host)) continue;
      candidates.add(email);
    }
  }
  return Array.from(candidates).sort((a, b) => {
    const aOwn = a.endsWith(`@${cleanRoot}`) || a.endsWith(`.${cleanRoot}`) ? 0 : 1;
    const bOwn = b.endsWith(`@${cleanRoot}`) || b.endsWith(`.${cleanRoot}`) ? 0 : 1;
    if (aOwn !== bOwn) return aOwn - bOwn;
    return a.localeCompare(b);
  }).slice(0, 15);
}
function extractCleanPhones(htmlBundles, schemaPhone) {
  const phones = /* @__PURE__ */ new Set();
  if (schemaPhone) {
    const cleaned = normalizePhone(schemaPhone);
    if (cleaned) phones.add(cleaned);
  }
  for (const html of htmlBundles) {
    const $ = cheerio.load(html);
    $('a[href^="tel:"]').each((_, el) => {
      const href = $(el).attr("href") ?? "";
      const raw = decodeURIComponent(href.replace(/^tel:/i, "")).trim();
      const cleaned = normalizePhone(raw);
      if (cleaned) phones.add(cleaned);
    });
    const visibleText = $("body").text();
    const matches = visibleText.match(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g) ?? [];
    for (const m of matches) {
      const cleaned = normalizePhone(m);
      if (cleaned) phones.add(cleaned);
    }
  }
  return Array.from(phones).slice(0, 8);
}
function normalizePhone(raw) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+1-${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1-${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.length >= 10 && digits.length <= 15 && raw.trim().startsWith("+")) {
    return `+${digits}`;
  }
  return null;
}
function extractSocialLinks(htmlBundles) {
  const socials = {};
  const rules = [
    {
      key: "linkedin",
      re: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._%-]+/gi,
      block: /\/share|\/sharing/i
    },
    {
      key: "instagram",
      re: /https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9._]{2,40}/gi,
      block: /\/(?:p|reel|explore|accounts|stories)\b/i
    },
    {
      key: "facebook",
      re: /https?:\/\/(?:www\.)?facebook\.com\/[a-zA-Z0-9._-]{2,60}/gi,
      block: /\/(?:sharer|dialog|tr|plugins|groups\/?$)/i
    },
    {
      key: "tiktok",
      re: /https?:\/\/(?:www\.)?tiktok\.com\/@[a-zA-Z0-9._]{2,40}/gi,
      block: /\/video\//i
    },
    {
      key: "youtube",
      re: /https?:\/\/(?:www\.)?youtube\.com\/(?:@[a-zA-Z0-9._-]+|channel\/[a-zA-Z0-9_-]+|c\/[a-zA-Z0-9_-]+)/gi,
      block: /\/watch/i
    },
    {
      key: "x",
      re: /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[a-zA-Z0-9_]{2,30}/gi,
      block: /\/(?:intent|share|home|hashtag|search|status)\b/i
    }
  ];
  const joined = htmlBundles.join("\n");
  for (const { key, re, block } of rules) {
    const matches = joined.match(re) ?? [];
    for (const candidate of matches) {
      if (!block.test(candidate)) {
        socials[key] = candidate.replace(/\/+$/, "");
        break;
      }
    }
  }
  return socials;
}
function extractLocalBusinessSchema(htmlBundles) {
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
          const rawType = Array.isArray(node["@type"]) ? node["@type"].join(",") : String(node["@type"] ?? "");
          if (/Organization|LocalBusiness|MedicalBusiness|Dentist|Plumber|HVACBusiness|Attorney|Restaurant|Store|ProfessionalService|RealEstateAgent|AutoRepair|HealthAndBeautyBusiness/i.test(
            rawType
          )) {
            const addr = node.address && typeof node.address === "object" ? node.address : {};
            const rating = node.aggregateRating && typeof node.aggregateRating === "object" ? node.aggregateRating : {};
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
              priceRange: strOrUndef(node.priceRange)
            };
          }
        }
      } catch {
      }
    }
  }
  return null;
}
function flattenJsonLdNodes(input) {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.flatMap((item) => flattenJsonLdNodes(item));
  }
  if (typeof input === "object") {
    const obj = input;
    if (Array.isArray(obj["@graph"])) {
      return [obj, ...flattenJsonLdNodes(obj["@graph"])];
    }
    return [obj];
  }
  return [];
}
function strOrUndef(val) {
  return typeof val === "string" && val.trim() ? val.trim() : void 0;
}
function numOrUndef(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return void 0;
}
function uniqueMatches(text, re) {
  const out = /* @__PURE__ */ new Set();
  for (const m of text.matchAll(re)) {
    if (m[1]) out.add(m[1]);
  }
  return Array.from(out);
}
async function enrichSmbDomain(rawInput, options = {}) {
  const maxInternalPages = Math.min(Math.max(options.maxInternalPages ?? 2, 0), 4);
  const timeoutMs = options.timeoutMs ?? 12e3;
  const checkLlmsTxt = options.checkLlmsTxt ?? true;
  let parsed;
  try {
    parsed = normalizeUrl(rawInput);
  } catch (err) {
    return emptyEnrichment(rawInput, err instanceof Error ? err.message : String(err));
  }
  const domain = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  const homeRes = await safeFetchText(parsed.toString(), { timeoutMs });
  if (!homeRes.ok && !homeRes.body) {
    return {
      ...emptyEnrichment(rawInput, homeRes.error ?? `HTTP ${homeRes.status}`),
      domain,
      finalUrl: homeRes.finalUrl,
      httpStatus: homeRes.status,
      latencyMs: homeRes.latencyMs
    };
  }
  const origin = new URL(homeRes.finalUrl).origin;
  const pagesCrawled = [homeRes.finalUrl];
  const htmlBundles = [homeRes.body];
  const candidateSubpages = discoverHighSignalLinks(homeRes.body, origin, homeRes.finalUrl).slice(
    0,
    maxInternalPages
  );
  const [subpageResults, llmsRes] = await Promise.all([
    Promise.all(
      candidateSubpages.map((url) => safeFetchText(url, { timeoutMs: Math.min(timeoutMs, 8e3) }))
    ),
    checkLlmsTxt ? safeFetchText(`${origin}/llms.txt`, { timeoutMs: 5e3, maxBytes: 5e4 }) : Promise.resolve(null)
  ]);
  for (const sub of subpageResults) {
    if (sub.ok && sub.body && sub.contentType.includes("html")) {
      pagesCrawled.push(sub.finalUrl);
      htmlBundles.push(sub.body);
    }
  }
  const hasLlmsTxt = Boolean(
    llmsRes && llmsRes.ok && llmsRes.status === 200 && !llmsRes.contentType.includes("html") && llmsRes.body.trim().length > 20
  );
  const extracted = extractSignalsFromHtml(htmlBundles, domain, {
    finalUrl: homeRes.finalUrl,
    hasLlmsTxt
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
    enrichedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function discoverHighSignalLinks(html, origin, homeUrl) {
  const $ = cheerio.load(html);
  const scored = /* @__PURE__ */ new Map();
  $("a[href]").each((_, el) => {
    const rawHref = ($(el).attr("href") ?? "").trim();
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
      return;
    }
    try {
      const resolved = new URL(rawHref, origin);
      if (resolved.origin !== origin) return;
      resolved.hash = "";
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
    }
  });
  return Array.from(scored.entries()).sort((a, b) => b[1] - a[1]).map(([url]) => url);
}
function emptyEnrichment(rawInput, error) {
  return {
    input: rawInput,
    domain: rawInput.trim(),
    finalUrl: rawInput.trim(),
    reachable: false,
    httpStatus: 0,
    latencyMs: 0,
    title: "",
    metaDescription: "",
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
      hotjar: false
    },
    techStack: {
      cms: [],
      bookingAndScheduling: [],
      crmAndMarketing: [],
      chatAndSupport: [],
      ecommerceAndPos: [],
      verticalSmbTools: []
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
      pitchAngles: []
    },
    pagesCrawled: [],
    enrichedAt: (/* @__PURE__ */ new Date()).toISOString(),
    error
  };
}

// ../../packages/core/src/ats-hiring.ts
import * as cheerio2 from "cheerio";

// ../../packages/core/src/pricing-monitor.ts
import * as cheerio3 from "cheerio";

// ../../packages/core/src/ai-seo-auditor.ts
import * as cheerio4 from "cheerio";

// ../../packages/core/src/compliance-auditor.ts
import * as cheerio5 from "cheerio";

// src/main.ts
var PPE_EVENT_DOMAIN_ENRICHED = "domain-enriched";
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
  const rawDomains = Array.isArray(input.domains) && input.domains.length > 0 ? input.domains : ["calendly.com", "getjobber.com"];
  const uniqueDomains = Array.from(
    new Set(rawDomains.map((d) => d.trim()).filter(Boolean))
  );
  const maxInternalPages = input.maxInternalPages ?? 2;
  const concurrency = Math.min(Math.max(input.concurrency ?? 8, 1), 25);
  const onlyReachable = input.onlyReachable ?? true;
  log.info(`Enriching ${uniqueDomains.length} domain(s) with concurrency=${concurrency}`);
  let limitReached = false;
  await mapConcurrent(uniqueDomains, concurrency, async (domain) => {
    if (limitReached) return;
    const result = await enrichSmbDomain(domain, { maxInternalPages });
    if (onlyReachable && !result.reachable) {
      log.warning(`Skipping unreachable domain: ${domain} (${result.error ?? "unreachable"})`);
      return;
    }
    await Actor.pushData(result);
    if (result.reachable) {
      const hitCap = await chargeSafely(PPE_EVENT_DOMAIN_ENRICHED, 1);
      if (hitCap) {
        log.warning("User max Pay-Per-Event spending cap reached; stopping remaining queue.");
        limitReached = true;
      }
    }
  });
  log.info("Batch enrichment completed.");
}
function createMcpServer() {
  const server = new McpServer({
    name: "smb-lead-pixel-tech-enricher",
    version: "1.0.0"
  });
  server.tool(
    "enrich_smb_domain",
    "Enrich a business domain with Meta/Google/TikTok ad pixels, booking/CRM/chat stack (ServiceTitan, Jobber, Mindbody, Calendly, GoHighLevel, Podium), verified emails, phones, and cold-email pitch angles.",
    {
      domain: z.string().describe('Target domain or URL (e.g., "acmeplumbing.com")'),
      maxInternalPages: z.number().int().min(0).max(4).default(2)
    },
    async ({ domain, maxInternalPages }) => {
      const result = await enrichSmbDomain(domain, { maxInternalPages });
      if (result.reachable) {
        await chargeSafely(PPE_EVENT_DOMAIN_ENRICHED, 1);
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
      actor: "smb-lead-pixel-tech-enricher",
      mode: "STANDBY",
      endpoints: {
        enrich: 'POST /api/enrich { "domain": "example.com" }',
        mcp: "POST /mcp (Streamable HTTP MCP)"
      }
    });
  });
  app.post("/api/enrich", async (req, res) => {
    const domain = typeof req.body?.domain === "string" ? req.body.domain : "";
    if (!domain) {
      res.status(400).json({ error: 'Provide "domain" string in JSON body.' });
      return;
    }
    const result = await enrichSmbDomain(domain, {
      maxInternalPages: Number(req.body?.maxInternalPages ?? 2)
    });
    if (result.reachable) {
      await chargeSafely(PPE_EVENT_DOMAIN_ENRICHED, 1);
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
  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4321);
  app.listen(port, () => {
    log.info(`Standby REST + MCP server listening on port ${port}`);
  });
}
await Actor.init();
if (Actor.getEnv().metaOrigin === "STANDBY" || process.env.APIFY_META_ORIGIN === "STANDBY") {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
