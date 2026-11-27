#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const SELF = fileURLToPath(import.meta.url);
const CORE_SRC = path.join(ROOT, 'packages', 'core', 'src', 'index.ts');
const CORE_DIST = path.join(ROOT, 'packages', 'core', 'dist', 'index.js');

const SMB_TARGET = 'https://calendly.com';
const PRICING_TARGET = 'https://linear.app/pricing';
const AI_SEO_TARGET = 'https://cloudflare.com';
const COMPLIANCE_TARGET = 'https://linear.app';
const ATS_TARGETS = [
  { ats: 'greenhouse', target: 'greenhouse:figma' },
  { ats: 'lever', target: 'lever:spotify' },
  { ats: 'ashby', target: 'ashby:linear' },
  { ats: 'workable', target: 'workable:doist' },
];

function log(message) {
  process.stderr.write(`[health-monitor] ${message}\n`);
}

function binPath(name) {
  return path.join(
    ROOT,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? `${name}.cmd` : name
  );
}

function newestMtime(inputs) {
  let newest = 0;
  const stack = [...inputs];

  while (stack.length > 0) {
    const target = stack.pop();
    let stat;
    try {
      stat = fs.statSync(target);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      let entries = [];
      try {
        entries = fs.readdirSync(target);
      } catch {
        continue;
      }
      for (const entry of entries) stack.push(path.join(target, entry));
      continue;
    }

    newest = Math.max(newest, stat.mtimeMs);
  }

  return newest;
}

function compiledCoreIsFresh() {
  if (!fs.existsSync(CORE_DIST)) return false;
  try {
    const distMtime = fs.statSync(CORE_DIST).mtimeMs;
    const sourceMtime = newestMtime([path.join(ROOT, 'packages', 'core', 'src')]);
    return sourceMtime === 0 || distMtime >= sourceMtime;
  } catch {
    return false;
  }
}

function withTimeout(promise, timeoutMs, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${timeoutMs}ms`)),
      timeoutMs
    );
    if (typeof timer.unref === 'function') timer.unref();
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function loadCore() {
  if (fs.existsSync(CORE_DIST) && !compiledCoreIsFresh()) {
    log('compiled core is older than packages/core/src; preferring TypeScript source');
  } else if (compiledCoreIsFresh()) {
    try {
      return { core: await import(pathToFileURL(CORE_DIST).href), source: 'compiled' };
    } catch (err) {
      log(
        `compiled core import failed: ${err instanceof Error ? err.message : String(err)}; ` +
          'trying TypeScript source'
      );
    }
  }

  try {
    return { core: await import(pathToFileURL(CORE_SRC).href), source: 'source' };
  } catch (err) {
    if (process.env.B2B_HEALTH_MONITOR_TSX === '1') {
      throw err;
    }
    return null;
  }
}

function reexecWithTsx() {
  if (process.env.B2B_HEALTH_MONITOR_REEXEC === '1') {
    throw new Error('Unable to load packages/core after fallback re-exec. Run npm ci and retry.');
  }

  const tsx = binPath('tsx');
  if (fs.existsSync(tsx)) {
    log('re-launching under local tsx loader');
    const result = spawnSync(tsx, [SELF, ...process.argv.slice(2)], {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        B2B_HEALTH_MONITOR_TSX: '1',
        B2B_HEALTH_MONITOR_REEXEC: '1',
      },
    });
    process.exit(result.status ?? 1);
  }

  const tsup = binPath('tsup');
  if (fs.existsSync(tsup)) {
    log('tsx unavailable; compiling packages/core with local tsup');
    const build = spawnSync(
      tsup,
      [
        'packages/core/src/index.ts',
        '--format',
        'esm',
        '--target',
        'node22',
        '--out-dir',
        'packages/core/dist',
        '--clean',
      ],
      { cwd: ROOT, stdio: 'inherit', env: process.env }
    );

    if (build.status === 0) {
      const result = spawnSync(process.execPath, [SELF, ...process.argv.slice(2)], {
        cwd: ROOT,
        stdio: 'inherit',
        env: { ...process.env, B2B_HEALTH_MONITOR_REEXEC: '1' },
      });
      process.exit(result.status ?? 1);
    }
  }

  log('local tsx/tsup unavailable; trying npx --yes tsx');
  const result = spawnSync('npx', ['--yes', 'tsx', SELF, ...process.argv.slice(2)], {
    cwd: ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      B2B_HEALTH_MONITOR_TSX: '1',
      B2B_HEALTH_MONITOR_REEXEC: '1',
    },
    shell: process.platform === 'win32',
  });
  process.exit(result.status ?? 1);
}

async function runSmb(core) {
  const started = Date.now();
  const result = await withTimeout(
    core.enrichSmbDomain(SMB_TARGET, { maxInternalPages: 1, timeoutMs: 20_000 }),
    45_000,
    'SMB extractor'
  );
  const latencyMs = Date.now() - started;
  const ok = Boolean(
    result.reachable &&
      result.httpStatus > 0 &&
      result.httpStatus < 400 &&
      typeof result.title === 'string' &&
      result.title.length > 3
  );

  return [
    {
      name: 'enrichSmbDomain',
      target: SMB_TARGET,
      ok,
      latencyMs,
      detail: ok
        ? `HTTP ${result.httpStatus}; "${result.title.slice(0, 60)}"; leadScore ${
            result.salesSignals?.leadScore ?? 'n/a'
          }; ${result.pagesCrawled.length} page(s)`
        : `reachable=${result.reachable}; status=${result.httpStatus}; ${
            result.error ?? 'unexpected response'
          }`,
    },
  ];
}

async function runAts(core) {
  return Promise.all(
    ATS_TARGETS.map(async ({ ats, target }) => {
      const started = Date.now();
      try {
        const summary = await withTimeout(
          core.fetchCompanyHiringSignals(target, {
            maxJobsPerCompany: 25,
            timeoutMs: 20_000,
          }),
          40_000,
          `ATS ${ats} extractor`
        );
        const latencyMs = Date.now() - started;
        const ok = !summary.error && summary.ats === ats;
        return {
          name: `fetchCompanyHiringSignals:${ats}`,
          target,
          ok,
          latencyMs,
          detail: ok
            ? `${summary.totalOpenRoles} open roles; ${
                summary.companyTechStack?.length ?? 0
              } tech signal(s)`
            : summary.error ?? `unexpected ATS "${summary.ats}"`,
        };
      } catch (err) {
        return {
          name: `fetchCompanyHiringSignals:${ats}`,
          target,
          ok: false,
          latencyMs: Date.now() - started,
          detail: err instanceof Error ? err.message : String(err),
        };
      }
    })
  );
}

async function runPricing(core) {
  const started = Date.now();
  const snapshot = await withTimeout(
    core.analyzePricingPage(PRICING_TARGET, { timeoutMs: 20_000 }),
    45_000,
    'Pricing extractor'
  );
  const latencyMs = Date.now() - started;
  const ok = Boolean(
    snapshot.reachable && !snapshot.error && Array.isArray(snapshot.plans) && snapshot.plans.length > 0
  );

  return [
    {
      name: 'analyzePricingPage',
      target: PRICING_TARGET,
      ok,
      latencyMs,
      detail: ok
        ? `${snapshot.plans.length} plan(s); freeTier=${snapshot.hasFreeTier}; fingerprint=${snapshot.fingerprint}`
        : `reachable=${snapshot.reachable}; status=${snapshot.httpStatus}; ${
            snapshot.error ?? 'no plans extracted'
          }`,
    },
  ];
}

async function runAiSeo(core) {
  const started = Date.now();
  const audit = await withTimeout(
    core.auditAiSearchReadiness(AI_SEO_TARGET, { generateDraft: true, timeoutMs: 20_000 }),
    45_000,
    'AI SEO extractor'
  );
  const latencyMs = Date.now() - started;
  const ok = Boolean(
    audit.reachable &&
      !audit.error &&
      typeof audit.aiReadinessScore === 'number' &&
      audit.suggestedLlmsTxt.length > 20
  );

  return [
    {
      name: 'auditAiSearchReadiness',
      target: AI_SEO_TARGET,
      ok,
      latencyMs,
      detail: ok
        ? `score=${audit.aiReadinessScore}; llmsTxt=${audit.llmsTxt?.exists}; GPTBot=${audit.aiCrawlers?.GPTBot}`
        : `reachable=${audit.reachable}; status=${audit.httpStatus}; ${audit.error ?? 'audit failed'}`,
    },
  ];
}

async function runCompliance(core) {
  const started = Date.now();
  const audit = await withTimeout(
    core.auditCompanyCompliance(COMPLIANCE_TARGET, { timeoutMs: 20_000 }),
    45_000,
    'Compliance auditor'
  );
  const latencyMs = Date.now() - started;
  const ok = Boolean(audit.accessible && !audit.error && typeof audit.securityScore === 'number');

  return [
    {
      name: 'auditCompanyCompliance',
      target: COMPLIANCE_TARGET,
      ok,
      latencyMs,
      detail: ok
        ? `score=${audit.securityScore}; trustCenter=${audit.trustCenter?.hasTrustCenter}; securityTxt=${audit.securityTxt?.exists}`
        : `accessible=${audit.accessible}; error=${audit.error ?? 'audit failed'}`,
    },
  ];
}

const PRODUCT_DEFS = [
  { product: 'smb-lead-enricher', run: runSmb },
  { product: 'ats-hiring-signals', run: runAts },
  { product: 'saas-pricing-monitor', run: runPricing },
  { product: 'ai-seo-llms-auditor', run: runAiSeo },
  { product: 'b2b-compliance-auditor', run: runCompliance },
];

async function runProduct(definition, core) {
  const started = Date.now();
  try {
    const checks = await definition.run(core);
    const ok = checks.length > 0 && checks.every((check) => check.ok);
    return {
      product: definition.product,
      status: ok ? 'healthy' : 'failed',
      latencyMs: Date.now() - started,
      checks,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      product: definition.product,
      status: 'failed',
      latencyMs: Date.now() - started,
      error: message,
      checks: [
        {
          name: definition.product,
          ok: false,
          latencyMs: Date.now() - started,
          detail: message,
        },
      ],
    };
  }
}

async function main() {
  const started = Date.now();
  const loaded = await loadCore();

  if (!loaded) {
    reexecWithTsx();
    return;
  }

  log(`using ${loaded.source} core via ${loaded.source === 'compiled' ? 'dist' : 'tsx loader'}`);
  log('running live synthetic checks for all products');

  const products = await Promise.all(
    PRODUCT_DEFS.map((definition) => runProduct(definition, loaded.core))
  );

  const failed = products.filter((product) => product.status !== 'healthy');
  const healthy = products.length - failed.length;
  const summary = {
    status: failed.length === 0 ? 'healthy' : 'unhealthy',
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    runtime: {
      node: process.version,
      core: loaded.source,
    },
    summary: {
      total: products.length,
      healthy,
      failed: failed.length,
    },
    products,
  };

  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  const summary = {
    status: 'unhealthy',
    checkedAt: new Date().toISOString(),
    error: message,
    summary: { total: 0, healthy: 0, failed: 0 },
    products: [],
  };
  log(message);
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  process.exit(1);
});
