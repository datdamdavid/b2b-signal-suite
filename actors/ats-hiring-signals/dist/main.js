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
var TECH_PATTERNS = [
  ["Snowflake", /\bsnowflake\b/i],
  ["Databricks", /\bdatabricks\b/i],
  ["BigQuery", /\bbigquery\b/i],
  ["dbt", /\bdbt\b/],
  ["Airflow", /\bairflow\b/i],
  ["Kafka", /\bkafka\b/i],
  ["OpenAI", /\bopenai\b/i],
  ["Anthropic", /\banthropic|claude\b/i],
  ["LangChain", /\blangchain|langgraph\b/i],
  ["RAG / Vector DB", /\b(pinecone|weaviate|qdrant|pgvector|retrieval[- ]augmented)\b/i],
  ["MCP", /\bmodel context protocol\b/i],
  ["AWS", /\b(aws|amazon web services)\b/i],
  ["GCP", /\b(gcp|google cloud)\b/i],
  ["Azure", /\bazure\b/i],
  ["Kubernetes", /\b(kubernetes|k8s|eks|gke)\b/i],
  ["Terraform", /\bterraform|opentofu\b/i],
  ["Docker", /\bdocker\b/i],
  ["Datadog", /\bdatadog\b/i],
  ["Cloudflare", /\bcloudflare\b/i],
  ["TypeScript", /\btypescript\b/i],
  ["Python", /\bpython\b/i],
  ["Go", /\bgolang\b|\bgo\s+programming\b/i],
  ["Rust", /\brust\b/i],
  ["React", /\breact(?:\.js|js)?\b/i],
  ["Next.js", /\bnext\.?js\b/i],
  ["PostgreSQL", /\bpostgres(?:ql)?\b/i],
  ["GraphQL", /\bgraphql\b/i]
];
var COMPLIANCE_PATTERNS = [
  ["SOC 2", /\bsoc\s*2\b/i],
  ["ISO 27001", /\biso\s*27001\b/i],
  ["HIPAA", /\bhipaa\b/i],
  ["FedRAMP", /\bfedramp\b/i],
  ["GDPR", /\bgdpr\b/i],
  ["Vanta / Drata", /\b(vanta|drata|secureframe)\b/i],
  ["CrowdStrike / Okta", /\b(crowdstrike|okta|snyk|wiz)\b/i]
];
var GTM_PATTERNS = [
  ["Salesforce", /\bsalesforce|sfdc\b/i],
  ["HubSpot", /\bhubspot\b/i],
  ["Clay", /\bclay\.com\b|\bClay\b/],
  ["Gong", /\bgong\.io\b|\bgong\b/i],
  ["Outreach / Salesloft", /\b(outreach\.io|salesloft)\b/i],
  ["Marketo", /\bmarketo\b/i],
  ["NetSuite", /\bnetsuite\b/i],
  ["Stripe Billing", /\bstripe\s+billing\b/i]
];
function parseAtsTarget(raw) {
  if (typeof raw !== "string") {
    return { ats: raw.ats, slug: raw.slug.trim().replace(/^\/+|\/+$/g, "") };
  }
  const input = raw.trim();
  const shorthand = input.match(/^(greenhouse|lever|ashby|workable):([a-zA-Z0-9._-]+)$/i);
  if (shorthand) {
    return { ats: shorthand[1].toLowerCase(), slug: shorthand[2] };
  }
  if (/^https?:\/\//i.test(input)) {
    const u = new URL(input);
    const host = u.hostname.toLowerCase();
    const firstSeg = u.pathname.split("/").filter(Boolean)[0] ?? "";
    if (host.includes("greenhouse.io")) {
      const seg = firstSeg === "v1" ? u.pathname.split("/").filter(Boolean)[2] : firstSeg;
      if (seg) return { ats: "greenhouse", slug: seg };
    }
    if (host.includes("lever.co") && firstSeg) {
      return { ats: "lever", slug: firstSeg };
    }
    if (host.includes("ashbyhq.com") && firstSeg) {
      const seg = firstSeg === "posting-api" ? u.pathname.split("/").filter(Boolean)[2] : firstSeg;
      if (seg) return { ats: "ashby", slug: seg };
    }
    if (host.includes("workable.com") && firstSeg) {
      return { ats: "workable", slug: firstSeg };
    }
  }
  throw new Error(
    `Unrecognized ATS target "${input}". Use "greenhouse:<slug>", "lever:<slug>", "ashby:<slug>", "workable:<slug>", or a public ATS board URL.`
  );
}
async function fetchCompanyHiringSignals(rawTarget, options = {}) {
  let target;
  try {
    target = parseAtsTarget(rawTarget);
  } catch (err) {
    return emptyHiringSummary("unknown", "greenhouse", err instanceof Error ? err.message : String(err));
  }
  const timeoutMs = options.timeoutMs ?? 15e3;
  try {
    const rawJobs = await fetchRawBoardJobs(target, timeoutMs);
    const maxJobs = options.maxJobsPerCompany ?? 200;
    const filtered = rawJobs.filter((job) => {
      if (options.remoteOnly && job.workplaceType !== "remote") return false;
      if (options.postedWithinDays !== void 0 && job.ageDays !== null && job.ageDays > options.postedWithinDays) {
        return false;
      }
      if (options.keywords && options.keywords.length > 0) {
        const hay = `${job.title} ${job.department} ${job.detectedTechStack.join(" ")}`.toLowerCase();
        if (!options.keywords.some((kw) => hay.includes(kw.toLowerCase()))) return false;
      }
      if (options.techFilter && options.techFilter.length > 0) {
        const lowerStack = job.detectedTechStack.map((t) => t.toLowerCase());
        if (!options.techFilter.some(
          (tf) => lowerStack.some((s) => s.includes(tf.toLowerCase()))
        )) {
          return false;
        }
      }
      return true;
    });
    const topDepartments = {};
    const stackSet = /* @__PURE__ */ new Set();
    const complianceSet = /* @__PURE__ */ new Set();
    const gtmSet = /* @__PURE__ */ new Set();
    let rolesPostedLast14Days = 0;
    let remoteRoleCount = 0;
    let salaryDisclosedCount = 0;
    for (const j of rawJobs) {
      const dept = j.department || "General";
      topDepartments[dept] = (topDepartments[dept] ?? 0) + 1;
      j.detectedTechStack.forEach((t) => stackSet.add(t));
      j.complianceSignals.forEach((c) => complianceSet.add(c));
      j.gtmSignals.forEach((g) => gtmSet.add(g));
      if (j.ageDays !== null && j.ageDays <= 14) rolesPostedLast14Days++;
      if (j.workplaceType === "remote") remoteRoleCount++;
      if (j.salaryMin !== null || j.salaryMax !== null) salaryDisclosedCount++;
    }
    const buyingSignals = [];
    if (rolesPostedLast14Days >= 5) {
      buyingSignals.push(
        `High hiring velocity: ${rolesPostedLast14Days} roles opened in the past 14 days`
      );
    }
    if (complianceSet.size > 0) {
      buyingSignals.push(
        `Active security/compliance requirements (${Array.from(complianceSet).join(", ")})`
      );
    }
    if (gtmSet.size > 0) {
      buyingSignals.push(
        `GTM/RevOps stack signals in job specs (${Array.from(gtmSet).join(", ")})`
      );
    }
    if (stackSet.has("Snowflake") || stackSet.has("Databricks") || stackSet.has("dbt")) {
      buyingSignals.push("Modern data warehouse investment (Snowflake/Databricks/dbt roles active)");
    }
    if (stackSet.has("OpenAI") || stackSet.has("Anthropic") || stackSet.has("LangChain") || stackSet.has("RAG / Vector DB")) {
      buyingSignals.push("Active AI/LLM engineering buildout");
    }
    return {
      companySlug: target.slug,
      ats: target.ats,
      totalOpenRoles: rawJobs.length,
      matchedRolesCount: filtered.length,
      rolesPostedLast14Days,
      remoteRoleCount,
      salaryDisclosedCount,
      topDepartments,
      companyTechStack: Array.from(stackSet).sort(),
      buyingSignals,
      jobs: filtered.slice(0, maxJobs),
      fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  } catch (err) {
    return emptyHiringSummary(
      target.slug,
      target.ats,
      err instanceof Error ? err.message : String(err)
    );
  }
}
async function fetchRawBoardJobs(target, timeoutMs) {
  switch (target.ats) {
    case "greenhouse": {
      const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(target.slug)}/jobs?content=true`;
      const res = await safeFetchText(url, { timeoutMs, accept: "application/json", maxBytes: 8e6 });
      if (!res.ok) throw new Error(`Greenhouse HTTP ${res.status}`);
      const data = JSON.parse(res.body);
      return (data.jobs ?? []).map((j) => {
        const htmlContent = decodeEntities(String(j.content ?? ""));
        const plain = stripHtml(htmlContent);
        const depts = Array.isArray(j.departments) ? j.departments : [];
        const locObj = j.location && typeof j.location === "object" ? j.location : {};
        const location = String(locObj.name ?? "");
        const title = String(j.title ?? "");
        const publishedAt = typeof j.updated_at === "string" ? j.updated_at : null;
        return buildJobSignal({
          jobId: String(j.id ?? ""),
          companySlug: target.slug,
          ats: "greenhouse",
          title,
          department: depts[0]?.name ?? "General",
          location,
          publishedAt,
          applyUrl: String(j.absolute_url ?? ""),
          descriptionText: plain
        });
      });
    }
    case "lever": {
      const url = `https://api.lever.co/v0/postings/${encodeURIComponent(target.slug)}?mode=json`;
      const res = await safeFetchText(url, { timeoutMs, accept: "application/json", maxBytes: 8e6 });
      if (!res.ok) throw new Error(`Lever HTTP ${res.status}`);
      const items = JSON.parse(res.body);
      return (Array.isArray(items) ? items : []).map((j) => {
        const cats = j.categories && typeof j.categories === "object" ? j.categories : {};
        const salaryRange = j.salaryRange && typeof j.salaryRange === "object" ? j.salaryRange : null;
        const createdAt = typeof j.createdAt === "number" ? new Date(j.createdAt).toISOString() : null;
        const plain = `${String(j.descriptionPlain ?? "")}
${String(j.additionalPlain ?? "")}`;
        return buildJobSignal({
          jobId: String(j.id ?? ""),
          companySlug: target.slug,
          ats: "lever",
          title: String(j.text ?? ""),
          department: String(cats.department ?? cats.team ?? "General"),
          location: String(cats.location ?? ""),
          workplaceHint: String(j.workplaceType ?? ""),
          publishedAt: createdAt,
          applyUrl: String(j.hostedUrl ?? ""),
          descriptionText: plain,
          explicitSalary: salaryRange ? {
            min: typeof salaryRange.min === "number" ? salaryRange.min : null,
            max: typeof salaryRange.max === "number" ? salaryRange.max : null,
            currency: typeof salaryRange.currency === "string" ? salaryRange.currency : "USD"
          } : void 0
        });
      });
    }
    case "ashby": {
      const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(target.slug)}?includeCompensation=true`;
      const res = await safeFetchText(url, { timeoutMs, accept: "application/json", maxBytes: 8e6 });
      if (!res.ok) throw new Error(`Ashby HTTP ${res.status}`);
      const data = JSON.parse(res.body);
      return (data.jobs ?? []).map((j) => {
        const plain = String(j.descriptionPlain ?? stripHtml(String(j.descriptionHtml ?? "")));
        const comp = extractAshbyComp(j.compensation);
        return buildJobSignal({
          jobId: String(j.id ?? ""),
          companySlug: target.slug,
          ats: "ashby",
          title: String(j.title ?? ""),
          department: String(j.department ?? j.team ?? "General"),
          location: String(j.location ?? ""),
          workplaceHint: j.isRemote === true ? "remote" : String(j.workplaceType ?? ""),
          publishedAt: typeof j.publishedAt === "string" ? j.publishedAt : null,
          applyUrl: String(j.jobUrl ?? j.applyUrl ?? ""),
          descriptionText: plain,
          explicitSalary: comp
        });
      });
    }
    case "workable": {
      const url = `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(target.slug)}?details=true`;
      const res = await safeFetchText(url, { timeoutMs, accept: "application/json", maxBytes: 8e6 });
      if (!res.ok) throw new Error(`Workable HTTP ${res.status}`);
      const data = JSON.parse(res.body);
      return (data.jobs ?? []).map((j) => {
        const plain = stripHtml(String(j.description ?? ""));
        return buildJobSignal({
          jobId: String(j.shortcode ?? j.id ?? ""),
          companySlug: target.slug,
          ats: "workable",
          title: String(j.title ?? ""),
          department: String(j.department ?? "General"),
          location: [j.city, j.state, j.country].filter(Boolean).join(", "),
          workplaceHint: j.telecommuting === true ? "remote" : "",
          publishedAt: typeof j.published_on === "string" ? j.published_on : null,
          applyUrl: String(j.url ?? ""),
          descriptionText: plain
        });
      });
    }
  }
}
function buildJobSignal(params) {
  const combinedText = `${params.title}
${params.descriptionText}`;
  const detectedTechStack = matchLabels(combinedText, TECH_PATTERNS);
  const complianceSignals = matchLabels(combinedText, COMPLIANCE_PATTERNS);
  const gtmSignals = matchLabels(combinedText, GTM_PATTERNS);
  const workplaceType = inferWorkplaceType(
    params.location,
    params.title,
    params.workplaceHint ?? ""
  );
  const salary = params.explicitSalary?.min || params.explicitSalary?.max ? params.explicitSalary : parseSalaryFromText(params.descriptionText);
  let ageDays = null;
  if (params.publishedAt) {
    const ts = Date.parse(params.publishedAt);
    if (!Number.isNaN(ts)) {
      ageDays = Math.max(0, Math.round((Date.now() - ts) / 864e5));
    }
  }
  return {
    jobId: params.jobId,
    companySlug: params.companySlug,
    ats: params.ats,
    title: params.title,
    department: params.department || "General",
    location: params.location,
    workplaceType,
    publishedAt: params.publishedAt,
    ageDays,
    salaryMin: salary?.min ?? null,
    salaryMax: salary?.max ?? null,
    salaryCurrency: salary?.currency ?? null,
    detectedTechStack,
    complianceSignals,
    gtmSignals,
    applyUrl: params.applyUrl
  };
}
function inferWorkplaceType(location, title, hint) {
  const hay = `${hint} ${location} ${title}`.toLowerCase();
  if (/\bhybrid\b/.test(hay)) return "hybrid";
  if (/\bremote\b|\banywhere\b|\bdistributed\b/.test(hay)) return "remote";
  if (/\bonsite\b|\bon-site\b|\bin-office\b/.test(hay)) return "onsite";
  return "unspecified";
}
function parseSalaryFromText(text) {
  const rangeMatch = text.match(
    /\$\s*(\d{2,3}(?:,\d{3})+|\d{2,3}k)\s*(?:-|–|—|to)\s*\$\s*(\d{2,3}(?:,\d{3})+|\d{2,3}k)/i
  );
  if (!rangeMatch) return null;
  const min = parseDollarToken(rangeMatch[1]);
  const max = parseDollarToken(rangeMatch[2]);
  if (!min || !max || min < 25e3 || max > 15e5 || min > max) return null;
  return { min, max, currency: "USD" };
}
function parseDollarToken(tok) {
  const clean = tok.toLowerCase().replace(/,/g, "").trim();
  if (clean.endsWith("k")) {
    return Number(clean.slice(0, -1)) * 1e3;
  }
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}
function extractAshbyComp(comp) {
  if (!comp || typeof comp !== "object") return void 0;
  const obj = comp;
  const summary = typeof obj.compensationTierSummary === "string" ? obj.compensationTierSummary : "";
  if (summary) {
    const parsed = parseSalaryFromText(summary);
    if (parsed) return parsed;
  }
  return void 0;
}
function matchLabels(text, rules) {
  const out = [];
  for (const [label, re] of rules) {
    if (re.test(text)) out.push(label);
  }
  return out;
}
function decodeEntities(input) {
  return input.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}
function stripHtml(html) {
  if (!html) return "";
  const $ = cheerio2.load(html);
  return $.text().replace(/\s+/g, " ").trim();
}
function emptyHiringSummary(companySlug, ats, error) {
  return {
    companySlug,
    ats,
    totalOpenRoles: 0,
    matchedRolesCount: 0,
    rolesPostedLast14Days: 0,
    remoteRoleCount: 0,
    salaryDisclosedCount: 0,
    topDepartments: {},
    companyTechStack: [],
    buyingSignals: [],
    jobs: [],
    fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
    error
  };
}

// ../../packages/core/src/pricing-monitor.ts
import * as cheerio3 from "cheerio";

// ../../packages/core/src/ai-seo-auditor.ts
import * as cheerio4 from "cheerio";

// ../../packages/core/src/compliance-auditor.ts
import * as cheerio5 from "cheerio";

// src/main.ts
var PPE_EVENT_BOARD_ANALYZED = "company-board-analyzed";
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
  const targets = Array.isArray(input.targets) && input.targets.length > 0 ? input.targets : ["https://jobs.ashbyhq.com/linear"];
  const outputMode = input.outputMode ?? "company_summary";
  let capHit = false;
  await mapConcurrent(targets, 5, async (target) => {
    if (capHit) return;
    const summary = await fetchCompanyHiringSignals(target, {
      keywords: input.keywords,
      techFilter: input.techFilter,
      postedWithinDays: input.postedWithinDays,
      remoteOnly: input.remoteOnly
    });
    if (summary.error) {
      log.warning(`Target failed (${target}): ${summary.error}`);
      return;
    }
    if (outputMode === "jobs") {
      if (summary.jobs.length > 0) {
        await Actor.pushData(summary.jobs);
      }
    } else {
      await Actor.pushData(summary);
    }
    const hit = await chargeSafely(PPE_EVENT_BOARD_ANALYZED, 1);
    if (hit) capHit = true;
  });
}
function createMcpServer() {
  const server = new McpServer({
    name: "ats-tech-hiring-intent-signals",
    version: "1.0.0"
  });
  server.tool(
    "analyze_company_hiring_signals",
    "Fetch live job postings, tech stack signals (Snowflake, dbt, AWS, SOC 2, OpenAI, Salesforce, Clay), salary ranges, and B2B buying intent from a Greenhouse, Lever, Ashby, or Workable board.",
    {
      target: z.string().describe('Board URL or shorthand like "ashby:linear" or "greenhouse:cloudflare"'),
      keywords: z.array(z.string()).optional(),
      remoteOnly: z.boolean().default(false)
    },
    async ({ target, keywords, remoteOnly }) => {
      const summary = await fetchCompanyHiringSignals(target, {
        keywords,
        remoteOnly,
        maxJobsPerCompany: 50
      });
      if (!summary.error) {
        await chargeSafely(PPE_EVENT_BOARD_ANALYZED, 1);
      }
      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }]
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
      actor: "ats-tech-hiring-intent-signals",
      mode: "STANDBY",
      endpoints: {
        signals: 'POST /api/signals { "target": "ashby:linear" }',
        mcp: "POST /mcp (Streamable HTTP MCP)"
      }
    });
  });
  app.post("/api/signals", async (req, res) => {
    const target = typeof req.body?.target === "string" ? req.body.target : "";
    if (!target) {
      res.status(400).json({ error: 'Provide "target" string in JSON body.' });
      return;
    }
    const summary = await fetchCompanyHiringSignals(target, {
      keywords: req.body?.keywords,
      techFilter: req.body?.techFilter,
      postedWithinDays: req.body?.postedWithinDays,
      remoteOnly: Boolean(req.body?.remoteOnly)
    });
    if (!summary.error) {
      await chargeSafely(PPE_EVENT_BOARD_ANALYZED, 1);
    }
    res.json(summary);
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
  const port = Number(process.env.ACTOR_WEB_SERVER_PORT || process.env.APIFY_CONTAINER_PORT || 4322);
  app.listen(port, () => {
    log.info(`ATS Hiring Signals Standby + MCP server listening on port ${port}`);
  });
}
await Actor.init();
if (Actor.getEnv().metaOrigin === "STANDBY" || process.env.APIFY_META_ORIGIN === "STANDBY") {
  await runStandbyMode();
} else {
  await runBatchMode();
  await Actor.exit();
}
