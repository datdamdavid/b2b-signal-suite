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

// ../../packages/core/src/compliance-auditor.ts
import * as cheerio5 from "cheerio";
var COMPLIANCE_PATTERNS = [
  { badge: "SOC 2 Type II", regex: /\bSOC\s*2\b|\bsoc\s*ii\b|\bsoc2\s*type\s*(?:ii|2)\b/i },
  { badge: "ISO 27001", regex: /\bISO\s*27001\b|\bISO\/IEC\s*27001\b/i },
  { badge: "HIPAA Compliant", regex: /\bHIPAA\b|\bHealth Insurance Portability and Accountability\b/i },
  { badge: "GDPR Compliant", regex: /\bGDPR\b|\bGeneral Data Protection Regulation\b/i },
  { badge: "PCI-DSS", regex: /\bPCI[- ]?DSS\b|\bPayment Card Industry Data Security\b/i },
  { badge: "FedRAMP", regex: /\bFedRAMP\b/i },
  { badge: "CCPA", regex: /\bCCPA\b|\bCalifornia Consumer Privacy Act\b/i }
];
var TRUST_CENTER_PATTERNS = [
  { provider: "vanta", regex: /trust\.vanta\.com|vanta\.com\/trust/i },
  { provider: "drata", regex: /trust\.drata\.com|drata\.com\/trust/i },
  { provider: "safebase", regex: /safebase\.io|trust\.safebase\.com/i },
  { provider: "conveyor", regex: /app\.conveyor\.com|conveyor\.com\/trust/i },
  { provider: "onetrust", regex: /onetrust\.com/i }
];
async function auditCompanyCompliance(target, options = {}) {
  const timeoutMs = options.timeoutMs ?? 1e4;
  const parsed = normalizeUrl(target);
  const targetUrl = parsed.href;
  const domain = parsed.hostname.replace(/^www\./, "");
  let html = "";
  let accessible = false;
  let fetchError;
  try {
    const res = await safeFetchText(targetUrl, { timeoutMs });
    if (res.ok) {
      html = res.body;
      accessible = true;
    } else {
      fetchError = `HTTP ${res.status}`;
    }
  } catch (err) {
    fetchError = err.message;
  }
  if (!accessible) {
    return {
      domain,
      url: targetUrl,
      accessible: false,
      error: fetchError || "Website unreachable",
      complianceBadges: [],
      trustCenter: { hasTrustCenter: false },
      securityTxt: { exists: false },
      securityScore: 0,
      complianceGaps: ["Website unreachable or blocking automated verification"],
      extractedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  const $ = cheerio5.load(html);
  const textContent = $("body").text() + " " + $("footer").text();
  const complianceBadges = [];
  for (const { badge, regex } of COMPLIANCE_PATTERNS) {
    if (regex.test(textContent) || regex.test(html)) {
      complianceBadges.push(badge);
    }
  }
  const trustCenter = { hasTrustCenter: false };
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") || "";
    for (const { provider, regex } of TRUST_CENTER_PATTERNS) {
      if (regex.test(href)) {
        trustCenter.hasTrustCenter = true;
        trustCenter.provider = provider;
        trustCenter.url = href.startsWith("http") ? href : new URL(href, targetUrl).href;
        return false;
      }
    }
    if (/\btrust\b|\bsecurity\b/i.test($(el).text()) && /trust|security/i.test(href)) {
      trustCenter.hasTrustCenter = true;
      trustCenter.provider = "custom";
      trustCenter.url = href.startsWith("http") ? href : new URL(href, targetUrl).href;
    }
  });
  const securityTxt = { exists: false };
  try {
    const secRes = await safeFetchText(`https://${domain}/.well-known/security.txt`, { timeoutMs: 5e3 });
    if (secRes.ok && secRes.body.includes("Contact:")) {
      securityTxt.exists = true;
      securityTxt.url = `https://${domain}/.well-known/security.txt`;
      for (const line of secRes.body.split("\n")) {
        const trimmed = line.trim();
        if (/^contact:/i.test(trimmed)) securityTxt.contact = trimmed.replace(/^contact:\s*/i, "");
        if (/^expires:/i.test(trimmed)) securityTxt.expires = trimmed.replace(/^expires:\s*/i, "");
        if (/^encryption:/i.test(trimmed)) securityTxt.encryption = trimmed.replace(/^encryption:\s*/i, "");
        if (/^preferred-languages:/i.test(trimmed)) securityTxt.preferredLanguages = trimmed.replace(/^preferred-languages:\s*/i, "");
      }
    }
  } catch {
  }
  let score = 30;
  if (securityTxt.exists) score += 25;
  if (trustCenter.hasTrustCenter) score += 25;
  if (complianceBadges.length > 0) score += Math.min(20, complianceBadges.length * 7);
  const securityScore = Math.min(100, score);
  const complianceGaps = [];
  if (!trustCenter.hasTrustCenter) {
    complianceGaps.push("No public Trust Center or security portal detected (Vanta, Drata, SafeBase opportunity)");
  }
  if (!securityTxt.exists) {
    complianceGaps.push("Missing RFC 9116 security.txt vulnerability disclosure file");
  }
  if (complianceBadges.length === 0) {
    complianceGaps.push("No public SOC 2, ISO 27001, or HIPAA compliance certifications showcased");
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
    extractedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// src/main.ts
var PPE_EVENT_COMPLIANCE_AUDITED = "domain-compliance-audited";
var DEFAULT_DOMAINS = ["https://cloudflare.com", "https://linear.app", "https://calendly.com"];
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
  const rawDomains = Array.isArray(input.domains) && input.domains.length > 0 ? input.domains : DEFAULT_DOMAINS;
  const uniqueDomains = Array.from(new Set(rawDomains.map((d) => d.trim()).filter(Boolean)));
  const concurrency = Math.min(Math.max(input.concurrency ?? 10, 1), 25);
  const onlyAccessible = input.onlyAccessible ?? true;
  log.info(
    `Auditing ${uniqueDomains.length} domain(s) for SOC 2, Trust Centers, and security with concurrency=${concurrency}`
  );
  let limitReached = false;
  await mapConcurrent(uniqueDomains, concurrency, async (domain) => {
    if (limitReached) return;
    const result = await auditCompanyCompliance(domain);
    if (onlyAccessible && !result.accessible) {
      log.warning(`Skipping unreachable domain: ${domain} (${result.error ?? "unreachable"})`);
      return;
    }
    await Actor.pushData(result);
    if (result.accessible) {
      const hitCap = await chargeSafely(PPE_EVENT_COMPLIANCE_AUDITED, 1);
      if (hitCap) {
        log.warning("User max Pay-Per-Event spending cap reached; stopping remaining queue.");
        limitReached = true;
      }
    }
  });
  log.info("Batch compliance and security audit finished successfully.");
}
function createMcpServer() {
  const server = new McpServer({
    name: "b2b-security-compliance-auditor",
    version: "1.0.0"
  });
  server.tool(
    "audit_company_compliance",
    "Audit a company website for SOC 2 Type II, ISO 27001, HIPAA certs, Trust Center portals (Vanta, Drata, SafeBase), and RFC 9116 security.txt policies.",
    {
      domain: z.string().describe('Company domain or website URL, e.g. "https://linear.app" or "cloudflare.com"')
    },
    async ({ domain }) => {
      const audit = await auditCompanyCompliance(domain);
      if (audit.accessible) {
        await chargeSafely(PPE_EVENT_COMPLIANCE_AUDITED, 1);
      }
      return {
        content: [{ type: "text", text: JSON.stringify(audit, null, 2) }]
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
      actor: "b2b-security-compliance-auditor",
      mode: "STANDBY",
      endpoints: {
        audit: 'POST /api/audit { "domain": "linear.app" }',
        mcp: "POST /mcp (Streamable HTTP MCP)"
      }
    });
  });
  app.post("/api/audit", async (req, res) => {
    const domain = typeof req.body?.domain === "string" ? req.body.domain : "";
    if (!domain) {
      res.status(400).json({ error: 'Provide "domain" string in JSON body.' });
      return;
    }
    const audit = await auditCompanyCompliance(domain);
    if (audit.accessible) {
      await chargeSafely(PPE_EVENT_COMPLIANCE_AUDITED, 1);
    }
    res.json(audit);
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
  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4325);
  app.listen(port, () => {
    log.info(`B2B Security & Compliance Auditor Standby + MCP server listening on port ${port}`);
  });
}
await Actor.init();
if (Actor.getEnv().metaOrigin === "STANDBY" || process.env.APIFY_META_ORIGIN === "STANDBY") {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
