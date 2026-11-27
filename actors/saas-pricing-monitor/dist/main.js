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
var KNOWN_TIER_NAMES = /^(free|hobby|starter|basic|lite|personal|solo|indie|plus|standard|essential|essentials|core|pro|professional|team|teams|growth|scale|business|company|organization|premium|advanced|enterprise|custom|ultimate)$/i;
var CURRENCY_MAP = {
  $: "USD",
  "\u20AC": "EUR",
  "\xA3": "GBP",
  "CA$": "CAD",
  "A$": "AUD"
};
function extractPricingFromHtml(url, html, status = 200) {
  const parsedUrl = new URL(url);
  const domain = parsedUrl.hostname.replace(/^www\./i, "").toLowerCase();
  const $ = cheerio3.load(html);
  $('script:not([type="application/ld+json"]), style, noscript, svg').remove();
  const pageTitle = $("title").first().text().replace(/\s+/g, " ").trim();
  const fullText = $("body").text().replace(/\s+/g, " ");
  const currenciesDetected = detectCurrencies(fullText);
  const primaryCurrency = currenciesDetected[0] ?? "USD";
  const discountMatch = fullText.match(/save\s+(?:up\s+to\s+)?(\d{1,2})%/i) ?? fullText.match(/(\d{1,2})%\s+(?:off|discount)/i);
  const maxAnnualDiscountPercent = discountMatch ? Number(discountMatch[1]) : null;
  const hasAnnualDiscount = maxAnnualDiscountPercent !== null || /\b(billed annually|annual billing|yearly)\b/i.test(fullText);
  const hasUsageBasedPricing = /\b(pay[- ]as[- ]you[- ]go|per\s+1,?000|per\s+request|per\s+credit|usage[- ]based|metered)\b/i.test(
    fullText
  );
  const plans = extractTierCards($, primaryCurrency);
  if (plans.length === 0) {
    plans.push(...extractJsonLdOffers($, primaryCurrency));
  }
  const hasFreeTier = plans.some((p) => p.billingModel === "free" || p.monthlyPrice === 0) || /\bfree\s+forever\b|\bstart\s+for\s+free\b/i.test(fullText);
  const hasEnterpriseCustomTier = plans.some((p) => p.billingModel === "custom_enterprise") || /\bcontact\s+sales\b|\bcustom\s+pricing\b/i.test(fullText);
  const fingerprint = computePricingFingerprint({
    plans,
    hasFreeTier,
    hasAnnualDiscount,
    maxAnnualDiscountPercent,
    hasEnterpriseCustomTier
  });
  return {
    url,
    domain,
    reachable: true,
    httpStatus: status,
    pageTitle,
    hasFreeTier,
    hasAnnualDiscount,
    maxAnnualDiscountPercent,
    hasEnterpriseCustomTier,
    hasUsageBasedPricing,
    currenciesDetected,
    plans,
    fingerprint,
    capturedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function extractTierCards($, defaultCurrency) {
  const seenNames = /* @__PURE__ */ new Set();
  const tiers = [];
  $('h1, h2, h3, h4, [data-plan], [class*="plan-name"], [class*="tier-name"]').each((_, headingEl) => {
    const rawName = $(headingEl).text().replace(/\s+/g, " ").trim();
    if (!rawName || rawName.length > 32) return;
    const cleanedName = rawName.replace(/\s*(most popular|recommended|best value|popular|new)$/i, "").trim();
    if (!KNOWN_TIER_NAMES.test(cleanedName)) return;
    const key = cleanedName.toLowerCase();
    if (seenNames.has(key)) return;
    let card = $(headingEl).parent();
    for (let depth = 0; depth < 3; depth++) {
      const parent = card.parent();
      if (!parent.length) break;
      const siblingHeadings = parent.find("h2, h3, h4").toArray().filter((el) => KNOWN_TIER_NAMES.test($(el).text().replace(/\s*(most popular|recommended|best value|popular|new)$/i, "").trim()));
      if (siblingHeadings.length > 1) break;
      card = parent;
    }
    const cardText = card.text().replace(/\s+/g, " ").trim();
    const priceInfo = parseCardPrice(cardText, cleanedName, defaultCurrency);
    const features = card.find("li").toArray().map((li) => $(li).text().replace(/\s+/g, " ").trim()).filter((t) => t.length >= 3 && t.length <= 140).slice(0, 12);
    const ctaEl = card.find("a, button").first();
    const ctaText = ctaEl.text().replace(/\s+/g, " ").trim().slice(0, 60);
    const hasFreeTrial = /\bfree\s+trial\b|\btry\s+free\b|\b\d+[- ]day\s+trial\b/i.test(cardText);
    seenNames.add(key);
    tiers.push({
      name: cleanedName,
      monthlyPrice: priceInfo.monthlyPrice,
      annualMonthlyEquivalent: priceInfo.annualPrice,
      currency: priceInfo.currency,
      billingModel: priceInfo.billingModel,
      hasFreeTrial,
      ctaText,
      features
    });
  });
  return tiers;
}
function parseCardPrice(cardText, planName, defaultCurrency) {
  const isEnterpriseName = /^(enterprise|custom)$/i.test(planName);
  const hasCustomText = /\b(contact\s+sales|custom\s+pricing|talk\s+to\s+sales|let'?s\s+talk|get\s+a\s+quote)\b/i.test(
    cardText
  );
  const moneyMatches = Array.from(
    cardText.matchAll(/(CA\$|A\$|\$|€|£)\s*(\d{1,5}(?:,\d{3})*(?:\.\d{1,2})?)/g)
  );
  if (moneyMatches.length === 0) {
    if (isEnterpriseName || hasCustomText) {
      return {
        monthlyPrice: null,
        annualPrice: null,
        currency: defaultCurrency,
        billingModel: "custom_enterprise"
      };
    }
    if (/^free$/i.test(planName) || /\bfree\b/i.test(cardText)) {
      return { monthlyPrice: 0, annualPrice: 0, currency: defaultCurrency, billingModel: "free" };
    }
    return { monthlyPrice: null, annualPrice: null, currency: defaultCurrency, billingModel: "flat" };
  }
  const currency = CURRENCY_MAP[moneyMatches[0][1]] ?? defaultCurrency;
  const amounts = moneyMatches.map((m) => Number(m[2].replace(/,/g, ""))).filter((n) => Number.isFinite(n));
  const primaryAmount = amounts[0] ?? null;
  const secondaryAmount = amounts.length > 1 && amounts[1] !== primaryAmount ? amounts[1] : null;
  let monthlyPrice = primaryAmount;
  let annualPrice = null;
  if (primaryAmount !== null && secondaryAmount !== null && secondaryAmount < primaryAmount * 2) {
    monthlyPrice = Math.max(primaryAmount, secondaryAmount);
    annualPrice = Math.min(primaryAmount, secondaryAmount);
  }
  let billingModel = "flat";
  if (monthlyPrice === 0) billingModel = "free";
  else if (/\bper\s+(user|seat|member|editor|agent)\b|\/\s*(user|seat|member)\b/i.test(cardText)) {
    billingModel = "per_seat";
  } else if (/\bper\s+(1,?000|request|credit|event|gb)\b/i.test(cardText)) {
    billingModel = "usage_based";
  }
  return { monthlyPrice, annualPrice, currency, billingModel };
}
function extractJsonLdOffers($, defaultCurrency) {
  const tiers = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const offers = Array.isArray(parsed.offers) ? parsed.offers : [];
      for (const offer of offers) {
        if (!offer || typeof offer !== "object") continue;
        const o = offer;
        const name = typeof o.name === "string" ? o.name.trim() : "";
        const price = typeof o.price === "number" ? o.price : Number(o.price);
        if (!name) continue;
        tiers.push({
          name,
          monthlyPrice: Number.isFinite(price) ? price : null,
          annualMonthlyEquivalent: null,
          currency: typeof o.priceCurrency === "string" ? o.priceCurrency : defaultCurrency,
          billingModel: price === 0 ? "free" : "flat",
          hasFreeTrial: false,
          ctaText: "",
          features: []
        });
      }
    } catch {
    }
  });
  return tiers;
}
function detectCurrencies(text) {
  const found = [];
  if (/\$/.test(text)) found.push("USD");
  if (/€/.test(text)) found.push("EUR");
  if (/£/.test(text)) found.push("GBP");
  return found.length > 0 ? found : ["USD"];
}
function computePricingFingerprint(payload) {
  const str = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
async function analyzePricingPage(targetUrl, options = {}) {
  const res = await safeFetchText(targetUrl, { timeoutMs: options.timeoutMs ?? 12e3 });
  if (!res.ok && !res.body) {
    return {
      url: targetUrl,
      domain: targetUrl,
      reachable: false,
      httpStatus: res.status,
      pageTitle: "",
      hasFreeTier: false,
      hasAnnualDiscount: false,
      maxAnnualDiscountPercent: null,
      hasEnterpriseCustomTier: false,
      hasUsageBasedPricing: false,
      currenciesDetected: [],
      plans: [],
      fingerprint: "00000000",
      capturedAt: (/* @__PURE__ */ new Date()).toISOString(),
      error: res.error ?? `HTTP ${res.status}`
    };
  }
  return extractPricingFromHtml(res.finalUrl, res.body, res.status);
}
function diffPricingSnapshots(previous, current) {
  if (!previous) {
    return {
      url: current.url,
      changed: false,
      changeCount: 0,
      events: [],
      current
    };
  }
  const events = [];
  const prevMap = new Map(previous.plans.map((p) => [p.name.toLowerCase(), p]));
  const currMap = new Map(current.plans.map((p) => [p.name.toLowerCase(), p]));
  for (const [key, currPlan] of currMap) {
    const prevPlan = prevMap.get(key);
    if (!prevPlan) {
      events.push({
        type: "plan_added",
        planName: currPlan.name,
        before: null,
        after: currPlan.monthlyPrice,
        summary: `Added new plan "${currPlan.name}" (${currPlan.monthlyPrice !== null ? `${currPlan.currency} ${currPlan.monthlyPrice}/mo` : currPlan.billingModel})`
      });
      continue;
    }
    if (prevPlan.monthlyPrice !== currPlan.monthlyPrice) {
      events.push({
        type: "monthly_price_changed",
        planName: currPlan.name,
        before: prevPlan.monthlyPrice,
        after: currPlan.monthlyPrice,
        summary: `Plan "${currPlan.name}" monthly price changed from ${prevPlan.monthlyPrice ?? "custom"} to ${currPlan.monthlyPrice ?? "custom"} ${currPlan.currency}`
      });
    }
    if (prevPlan.annualMonthlyEquivalent !== currPlan.annualMonthlyEquivalent) {
      events.push({
        type: "annual_price_changed",
        planName: currPlan.name,
        before: prevPlan.annualMonthlyEquivalent,
        after: currPlan.annualMonthlyEquivalent,
        summary: `Plan "${currPlan.name}" annual monthly-equivalent price changed from ${prevPlan.annualMonthlyEquivalent ?? "N/A"} to ${currPlan.annualMonthlyEquivalent ?? "N/A"} ${currPlan.currency}`
      });
    }
    if (prevPlan.features.join("|") !== currPlan.features.join("|")) {
      events.push({
        type: "features_changed",
        planName: currPlan.name,
        before: prevPlan.features.length,
        after: currPlan.features.length,
        summary: `Plan "${currPlan.name}" feature bullets updated (${prevPlan.features.length} -> ${currPlan.features.length} items)`
      });
    }
  }
  for (const [key, prevPlan] of prevMap) {
    if (!currMap.has(key)) {
      events.push({
        type: "plan_removed",
        planName: prevPlan.name,
        before: prevPlan.monthlyPrice,
        after: null,
        summary: `Removed plan "${prevPlan.name}"`
      });
    }
  }
  if (previous.hasFreeTier !== current.hasFreeTier) {
    events.push({
      type: "free_tier_changed",
      before: previous.hasFreeTier,
      after: current.hasFreeTier,
      summary: current.hasFreeTier ? "Free tier introduced" : "Free tier removed"
    });
  }
  if (previous.hasEnterpriseCustomTier !== current.hasEnterpriseCustomTier) {
    events.push({
      type: "enterprise_tier_changed",
      before: previous.hasEnterpriseCustomTier,
      after: current.hasEnterpriseCustomTier,
      summary: current.hasEnterpriseCustomTier ? "Custom Enterprise tier added" : "Custom Enterprise tier removed"
    });
  }
  return {
    url: current.url,
    changed: events.length > 0,
    changeCount: events.length,
    events,
    current
  };
}

// ../../packages/core/src/ai-seo-auditor.ts
import * as cheerio4 from "cheerio";

// ../../packages/core/src/compliance-auditor.ts
import * as cheerio5 from "cheerio";

// src/main.ts
var PPE_EVENT_PRICING_ANALYZED = "pricing-page-analyzed";
function storeKeyForUrl(url) {
  return url.toLowerCase().replace(/^https?:\/\//, "").replace(/[^a-z0-9._-]/g, "_").slice(0, 120);
}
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
  const urls = Array.isArray(input.pricingUrls) && input.pricingUrls.length > 0 ? input.pricingUrls : ["https://linear.app/pricing"];
  const kvStore = await Actor.openKeyValueStore(input.stateStoreName || "saas-pricing-snapshots");
  const onlyEmitChanges = input.onlyEmitChanges ?? false;
  let capHit = false;
  await mapConcurrent(urls, 4, async (url) => {
    if (capHit) return;
    const current = await analyzePricingPage(url);
    if (!current.reachable) {
      log.warning(`Pricing page unreachable: ${url} (${current.error ?? "error"})`);
      return;
    }
    const key = storeKeyForUrl(current.url);
    const previous = await kvStore.getValue(key);
    const report = diffPricingSnapshots(previous, current);
    await kvStore.setValue(key, current);
    if (report.changed && input.webhookUrl) {
      try {
        await fetch(input.webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `Pricing change detected on ${current.domain}: ${report.events.map((e) => e.summary).join("; ")}`,
            report
          })
        });
      } catch (err) {
        log.warning(`Webhook delivery failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    if (!onlyEmitChanges || report.changed) {
      await Actor.pushData(report);
    }
    const hit = await chargeSafely(PPE_EVENT_PRICING_ANALYZED, 1);
    if (hit) capHit = true;
  });
}
function createMcpServer() {
  const server = new McpServer({
    name: "saas-pricing-tier-diff-monitor",
    version: "1.0.0"
  });
  server.tool(
    "analyze_saas_pricing_page",
    "Extract structured SaaS pricing plans, monthly/annual prices, billing models (per-seat, flat, usage, enterprise), free-tier availability, and feature lists from any pricing URL.",
    {
      url: z.string().url().describe("Full URL of the SaaS pricing page")
    },
    async ({ url }) => {
      const snapshot = await analyzePricingPage(url);
      if (snapshot.reachable) {
        await chargeSafely(PPE_EVENT_PRICING_ANALYZED, 1);
      }
      return {
        content: [{ type: "text", text: JSON.stringify(snapshot, null, 2) }]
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
      actor: "saas-pricing-tier-diff-monitor",
      mode: "STANDBY",
      endpoints: {
        pricing: 'POST /api/pricing { "url": "https://linear.app/pricing" }',
        mcp: "POST /mcp (Streamable HTTP MCP)"
      }
    });
  });
  app.post("/api/pricing", async (req, res) => {
    const url = typeof req.body?.url === "string" ? req.body.url : "";
    if (!url) {
      res.status(400).json({ error: 'Provide "url" string in JSON body.' });
      return;
    }
    const snapshot = await analyzePricingPage(url);
    if (snapshot.reachable) {
      await chargeSafely(PPE_EVENT_PRICING_ANALYZED, 1);
    }
    res.json(snapshot);
  });
  app.all("/mcp", async (req, res) => {
    try {
      const server = createMcpServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: void 0 });
      res.on("close", () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
    }
  });
  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4323);
  app.listen(port, () => {
    log.info(`SaaS Pricing Monitor Standby + MCP server listening on port ${port}`);
  });
}
await Actor.init();
if (Actor.getEnv().metaOrigin === "STANDBY" || process.env.APIFY_META_ORIGIN === "STANDBY") {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
