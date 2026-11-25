import * as cheerio from 'cheerio';
import { safeFetchText } from './http.js';

export type AtsPlatform = 'greenhouse' | 'lever' | 'ashby' | 'workable';

export interface AtsBoardTarget {
  ats: AtsPlatform;
  slug: string;
}

export interface NormalizedJobSignal {
  jobId: string;
  companySlug: string;
  ats: AtsPlatform;
  title: string;
  department: string;
  location: string;
  workplaceType: 'remote' | 'hybrid' | 'onsite' | 'unspecified';
  publishedAt: string | null;
  ageDays: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  detectedTechStack: string[];
  complianceSignals: string[];
  gtmSignals: string[];
  applyUrl: string;
}

export interface CompanyHiringSummary {
  companySlug: string;
  ats: AtsPlatform;
  totalOpenRoles: number;
  matchedRolesCount: number;
  rolesPostedLast14Days: number;
  remoteRoleCount: number;
  salaryDisclosedCount: number;
  topDepartments: Record<string, number>;
  companyTechStack: string[];
  buyingSignals: string[];
  jobs: NormalizedJobSignal[];
  fetchedAt: string;
  error?: string;
}

export interface AtsQueryOptions {
  keywords?: string[];
  techFilter?: string[];
  postedWithinDays?: number;
  remoteOnly?: boolean;
  maxJobsPerCompany?: number;
  timeoutMs?: number;
}

const TECH_PATTERNS: Array<[string, RegExp]> = [
  ['Snowflake', /\bsnowflake\b/i],
  ['Databricks', /\bdatabricks\b/i],
  ['BigQuery', /\bbigquery\b/i],
  ['dbt', /\bdbt\b/],
  ['Airflow', /\bairflow\b/i],
  ['Kafka', /\bkafka\b/i],
  ['OpenAI', /\bopenai\b/i],
  ['Anthropic', /\banthropic|claude\b/i],
  ['LangChain', /\blangchain|langgraph\b/i],
  ['RAG / Vector DB', /\b(pinecone|weaviate|qdrant|pgvector|retrieval[- ]augmented)\b/i],
  ['MCP', /\bmodel context protocol\b/i],
  ['AWS', /\b(aws|amazon web services)\b/i],
  ['GCP', /\b(gcp|google cloud)\b/i],
  ['Azure', /\bazure\b/i],
  ['Kubernetes', /\b(kubernetes|k8s|eks|gke)\b/i],
  ['Terraform', /\bterraform|opentofu\b/i],
  ['Docker', /\bdocker\b/i],
  ['Datadog', /\bdatadog\b/i],
  ['Cloudflare', /\bcloudflare\b/i],
  ['TypeScript', /\btypescript\b/i],
  ['Python', /\bpython\b/i],
  ['Go', /\bgolang\b|\bgo\s+programming\b/i],
  ['Rust', /\brust\b/i],
  ['React', /\breact(?:\.js|js)?\b/i],
  ['Next.js', /\bnext\.?js\b/i],
  ['PostgreSQL', /\bpostgres(?:ql)?\b/i],
  ['GraphQL', /\bgraphql\b/i],
];

const COMPLIANCE_PATTERNS: Array<[string, RegExp]> = [
  ['SOC 2', /\bsoc\s*2\b/i],
  ['ISO 27001', /\biso\s*27001\b/i],
  ['HIPAA', /\bhipaa\b/i],
  ['FedRAMP', /\bfedramp\b/i],
  ['GDPR', /\bgdpr\b/i],
  ['Vanta / Drata', /\b(vanta|drata|secureframe)\b/i],
  ['CrowdStrike / Okta', /\b(crowdstrike|okta|snyk|wiz)\b/i],
];

const GTM_PATTERNS: Array<[string, RegExp]> = [
  ['Salesforce', /\bsalesforce|sfdc\b/i],
  ['HubSpot', /\bhubspot\b/i],
  ['Clay', /\bclay\.com\b|\bClay\b/],
  ['Gong', /\bgong\.io\b|\bgong\b/i],
  ['Outreach / Salesloft', /\b(outreach\.io|salesloft)\b/i],
  ['Marketo', /\bmarketo\b/i],
  ['NetSuite', /\bnetsuite\b/i],
  ['Stripe Billing', /\bstripe\s+billing\b/i],
];

export function parseAtsTarget(raw: string | AtsBoardTarget): AtsBoardTarget {
  if (typeof raw !== 'string') {
    return { ats: raw.ats, slug: raw.slug.trim().replace(/^\/+|\/+$/g, '') };
  }
  const input = raw.trim();

  // Shorthand "greenhouse:stripe" or "ashby:linear"
  const shorthand = input.match(/^(greenhouse|lever|ashby|workable):([a-zA-Z0-9._-]+)$/i);
  if (shorthand) {
    return { ats: shorthand[1].toLowerCase() as AtsPlatform, slug: shorthand[2] };
  }

  if (/^https?:\/\//i.test(input)) {
    const u = new URL(input);
    const host = u.hostname.toLowerCase();
    const firstSeg = u.pathname.split('/').filter(Boolean)[0] ?? '';
    if (host.includes('greenhouse.io')) {
      const seg = firstSeg === 'v1' ? u.pathname.split('/').filter(Boolean)[2] : firstSeg;
      if (seg) return { ats: 'greenhouse', slug: seg };
    }
    if (host.includes('lever.co') && firstSeg) {
      return { ats: 'lever', slug: firstSeg };
    }
    if (host.includes('ashbyhq.com') && firstSeg) {
      const seg = firstSeg === 'posting-api' ? u.pathname.split('/').filter(Boolean)[2] : firstSeg;
      if (seg) return { ats: 'ashby', slug: seg };
    }
    if (host.includes('workable.com') && firstSeg) {
      return { ats: 'workable', slug: firstSeg };
    }
  }

  throw new Error(
    `Unrecognized ATS target "${input}". Use "greenhouse:<slug>", "lever:<slug>", "ashby:<slug>", "workable:<slug>", or a public ATS board URL.`
  );
}

export async function fetchCompanyHiringSignals(
  rawTarget: string | AtsBoardTarget,
  options: AtsQueryOptions = {}
): Promise<CompanyHiringSummary> {
  let target: AtsBoardTarget;
  try {
    target = parseAtsTarget(rawTarget);
  } catch (err: unknown) {
    return emptyHiringSummary('unknown', 'greenhouse', err instanceof Error ? err.message : String(err));
  }

  const timeoutMs = options.timeoutMs ?? 15_000;
  try {
    const rawJobs = await fetchRawBoardJobs(target, timeoutMs);
    const maxJobs = options.maxJobsPerCompany ?? 200;

    const filtered = rawJobs.filter((job) => {
      if (options.remoteOnly && job.workplaceType !== 'remote') return false;
      if (
        options.postedWithinDays !== undefined &&
        job.ageDays !== null &&
        job.ageDays > options.postedWithinDays
      ) {
        return false;
      }
      if (options.keywords && options.keywords.length > 0) {
        const hay = `${job.title} ${job.department} ${job.detectedTechStack.join(' ')}`.toLowerCase();
        if (!options.keywords.some((kw) => hay.includes(kw.toLowerCase()))) return false;
      }
      if (options.techFilter && options.techFilter.length > 0) {
        const lowerStack = job.detectedTechStack.map((t) => t.toLowerCase());
        if (
          !options.techFilter.some((tf) =>
            lowerStack.some((s) => s.includes(tf.toLowerCase()))
          )
        ) {
          return false;
        }
      }
      return true;
    });

    const topDepartments: Record<string, number> = {};
    const stackSet = new Set<string>();
    const complianceSet = new Set<string>();
    const gtmSet = new Set<string>();
    let rolesPostedLast14Days = 0;
    let remoteRoleCount = 0;
    let salaryDisclosedCount = 0;

    for (const j of rawJobs) {
      const dept = j.department || 'General';
      topDepartments[dept] = (topDepartments[dept] ?? 0) + 1;
      j.detectedTechStack.forEach((t) => stackSet.add(t));
      j.complianceSignals.forEach((c) => complianceSet.add(c));
      j.gtmSignals.forEach((g) => gtmSet.add(g));
      if (j.ageDays !== null && j.ageDays <= 14) rolesPostedLast14Days++;
      if (j.workplaceType === 'remote') remoteRoleCount++;
      if (j.salaryMin !== null || j.salaryMax !== null) salaryDisclosedCount++;
    }

    const buyingSignals: string[] = [];
    if (rolesPostedLast14Days >= 5) {
      buyingSignals.push(
        `High hiring velocity: ${rolesPostedLast14Days} roles opened in the past 14 days`
      );
    }
    if (complianceSet.size > 0) {
      buyingSignals.push(
        `Active security/compliance requirements (${Array.from(complianceSet).join(', ')})`
      );
    }
    if (gtmSet.size > 0) {
      buyingSignals.push(
        `GTM/RevOps stack signals in job specs (${Array.from(gtmSet).join(', ')})`
      );
    }
    if (stackSet.has('Snowflake') || stackSet.has('Databricks') || stackSet.has('dbt')) {
      buyingSignals.push('Modern data warehouse investment (Snowflake/Databricks/dbt roles active)');
    }
    if (stackSet.has('OpenAI') || stackSet.has('Anthropic') || stackSet.has('LangChain') || stackSet.has('RAG / Vector DB')) {
      buyingSignals.push('Active AI/LLM engineering buildout');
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
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    return emptyHiringSummary(
      target.slug,
      target.ats,
      err instanceof Error ? err.message : String(err)
    );
  }
}

async function fetchRawBoardJobs(
  target: AtsBoardTarget,
  timeoutMs: number
): Promise<NormalizedJobSignal[]> {
  switch (target.ats) {
    case 'greenhouse': {
      const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(target.slug)}/jobs?content=true`;
      const res = await safeFetchText(url, { timeoutMs, accept: 'application/json', maxBytes: 8_000_000 });
      if (!res.ok) throw new Error(`Greenhouse HTTP ${res.status}`);
      const data = JSON.parse(res.body) as { jobs?: Array<Record<string, unknown>> };
      return (data.jobs ?? []).map((j) => {
        const htmlContent = decodeEntities(String(j.content ?? ''));
        const plain = stripHtml(htmlContent);
        const depts = Array.isArray(j.departments) ? (j.departments as Array<{ name?: string }>) : [];
        const locObj = (j.location && typeof j.location === 'object' ? j.location : {}) as { name?: string };
        const location = String(locObj.name ?? '');
        const title = String(j.title ?? '');
        const publishedAt = typeof j.updated_at === 'string' ? j.updated_at : null;
        return buildJobSignal({
          jobId: String(j.id ?? ''),
          companySlug: target.slug,
          ats: 'greenhouse',
          title,
          department: depts[0]?.name ?? 'General',
          location,
          publishedAt,
          applyUrl: String(j.absolute_url ?? ''),
          descriptionText: plain,
        });
      });
    }

    case 'lever': {
      const url = `https://api.lever.co/v0/postings/${encodeURIComponent(target.slug)}?mode=json`;
      const res = await safeFetchText(url, { timeoutMs, accept: 'application/json', maxBytes: 8_000_000 });
      if (!res.ok) throw new Error(`Lever HTTP ${res.status}`);
      const items = JSON.parse(res.body) as Array<Record<string, unknown>>;
      return (Array.isArray(items) ? items : []).map((j) => {
        const cats = (j.categories && typeof j.categories === 'object' ? j.categories : {}) as Record<string, unknown>;
        const salaryRange = (j.salaryRange && typeof j.salaryRange === 'object' ? j.salaryRange : null) as Record<string, unknown> | null;
        const createdAt = typeof j.createdAt === 'number' ? new Date(j.createdAt).toISOString() : null;
        const plain = `${String(j.descriptionPlain ?? '')}\n${String(j.additionalPlain ?? '')}`;
        return buildJobSignal({
          jobId: String(j.id ?? ''),
          companySlug: target.slug,
          ats: 'lever',
          title: String(j.text ?? ''),
          department: String(cats.department ?? cats.team ?? 'General'),
          location: String(cats.location ?? ''),
          workplaceHint: String(j.workplaceType ?? ''),
          publishedAt: createdAt,
          applyUrl: String(j.hostedUrl ?? ''),
          descriptionText: plain,
          explicitSalary: salaryRange
            ? {
                min: typeof salaryRange.min === 'number' ? salaryRange.min : null,
                max: typeof salaryRange.max === 'number' ? salaryRange.max : null,
                currency: typeof salaryRange.currency === 'string' ? salaryRange.currency : 'USD',
              }
            : undefined,
        });
      });
    }

    case 'ashby': {
      const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(target.slug)}?includeCompensation=true`;
      const res = await safeFetchText(url, { timeoutMs, accept: 'application/json', maxBytes: 8_000_000 });
      if (!res.ok) throw new Error(`Ashby HTTP ${res.status}`);
      const data = JSON.parse(res.body) as { jobs?: Array<Record<string, unknown>> };
      return (data.jobs ?? []).map((j) => {
        const plain = String(j.descriptionPlain ?? stripHtml(String(j.descriptionHtml ?? '')));
        const comp = extractAshbyComp(j.compensation);
        return buildJobSignal({
          jobId: String(j.id ?? ''),
          companySlug: target.slug,
          ats: 'ashby',
          title: String(j.title ?? ''),
          department: String(j.department ?? j.team ?? 'General'),
          location: String(j.location ?? ''),
          workplaceHint: j.isRemote === true ? 'remote' : String(j.workplaceType ?? ''),
          publishedAt: typeof j.publishedAt === 'string' ? j.publishedAt : null,
          applyUrl: String(j.jobUrl ?? j.applyUrl ?? ''),
          descriptionText: plain,
          explicitSalary: comp,
        });
      });
    }

    case 'workable': {
      const url = `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(target.slug)}?details=true`;
      const res = await safeFetchText(url, { timeoutMs, accept: 'application/json', maxBytes: 8_000_000 });
      if (!res.ok) throw new Error(`Workable HTTP ${res.status}`);
      const data = JSON.parse(res.body) as { jobs?: Array<Record<string, unknown>> };
      return (data.jobs ?? []).map((j) => {
        const plain = stripHtml(String(j.description ?? ''));
        return buildJobSignal({
          jobId: String(j.shortcode ?? j.id ?? ''),
          companySlug: target.slug,
          ats: 'workable',
          title: String(j.title ?? ''),
          department: String(j.department ?? 'General'),
          location: [j.city, j.state, j.country].filter(Boolean).join(', '),
          workplaceHint: j.telecommuting === true ? 'remote' : '',
          publishedAt: typeof j.published_on === 'string' ? j.published_on : null,
          applyUrl: String(j.url ?? ''),
          descriptionText: plain,
        });
      });
    }
  }
}

export function buildJobSignal(params: {
  jobId: string;
  companySlug: string;
  ats: AtsPlatform;
  title: string;
  department: string;
  location: string;
  workplaceHint?: string;
  publishedAt: string | null;
  applyUrl: string;
  descriptionText: string;
  explicitSalary?: { min: number | null; max: number | null; currency: string | null };
}): NormalizedJobSignal {
  const combinedText = `${params.title}\n${params.descriptionText}`;
  const detectedTechStack = matchLabels(combinedText, TECH_PATTERNS);
  const complianceSignals = matchLabels(combinedText, COMPLIANCE_PATTERNS);
  const gtmSignals = matchLabels(combinedText, GTM_PATTERNS);

  const workplaceType = inferWorkplaceType(
    params.location,
    params.title,
    params.workplaceHint ?? ''
  );

  const salary = params.explicitSalary?.min || params.explicitSalary?.max
    ? params.explicitSalary
    : parseSalaryFromText(params.descriptionText);

  let ageDays: number | null = null;
  if (params.publishedAt) {
    const ts = Date.parse(params.publishedAt);
    if (!Number.isNaN(ts)) {
      ageDays = Math.max(0, Math.round((Date.now() - ts) / 86_400_000));
    }
  }

  return {
    jobId: params.jobId,
    companySlug: params.companySlug,
    ats: params.ats,
    title: params.title,
    department: params.department || 'General',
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
    applyUrl: params.applyUrl,
  };
}

function inferWorkplaceType(
  location: string,
  title: string,
  hint: string
): 'remote' | 'hybrid' | 'onsite' | 'unspecified' {
  const hay = `${hint} ${location} ${title}`.toLowerCase();
  if (/\bhybrid\b/.test(hay)) return 'hybrid';
  if (/\bremote\b|\banywhere\b|\bdistributed\b/.test(hay)) return 'remote';
  if (/\bonsite\b|\bon-site\b|\bin-office\b/.test(hay)) return 'onsite';
  return 'unspecified';
}

function parseSalaryFromText(text: string): {
  min: number | null;
  max: number | null;
  currency: string | null;
} | null {
  const rangeMatch = text.match(
    /\$\s*(\d{2,3}(?:,\d{3})+|\d{2,3}k)\s*(?:-|–|—|to)\s*\$\s*(\d{2,3}(?:,\d{3})+|\d{2,3}k)/i
  );
  if (!rangeMatch) return null;
  const min = parseDollarToken(rangeMatch[1]);
  const max = parseDollarToken(rangeMatch[2]);
  if (!min || !max || min < 25_000 || max > 1_500_000 || min > max) return null;
  return { min, max, currency: 'USD' };
}

function parseDollarToken(tok: string): number | null {
  const clean = tok.toLowerCase().replace(/,/g, '').trim();
  if (clean.endsWith('k')) {
    return Number(clean.slice(0, -1)) * 1000;
  }
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

function extractAshbyComp(comp: unknown): {
  min: number | null;
  max: number | null;
  currency: string | null;
} | undefined {
  if (!comp || typeof comp !== 'object') return undefined;
  const obj = comp as Record<string, unknown>;
  const summary = typeof obj.compensationTierSummary === 'string' ? obj.compensationTierSummary : '';
  if (summary) {
    const parsed = parseSalaryFromText(summary);
    if (parsed) return parsed;
  }
  return undefined;
}

function matchLabels(text: string, rules: Array<[string, RegExp]>): string[] {
  const out: string[] = [];
  for (const [label, re] of rules) {
    if (re.test(text)) out.push(label);
  }
  return out;
}

function decodeEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripHtml(html: string): string {
  if (!html) return '';
  const $ = cheerio.load(html);
  return $.text().replace(/\s+/g, ' ').trim();
}

function emptyHiringSummary(
  companySlug: string,
  ats: AtsPlatform,
  error: string
): CompanyHiringSummary {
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
    fetchedAt: new Date().toISOString(),
    error,
  };
}
