#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ACTORS_DIR = path.join(ROOT, 'actors');
const WRANGLER_DIR = path.join(ROOT, 'apps', 'direct-api');
const WRANGLER_CONFIG = path.join(WRANGLER_DIR, 'wrangler.jsonc');

const COLOR_ENABLED =
  !process.env.NO_COLOR &&
  process.env.FORCE_COLOR !== '0' &&
  (process.stdout.isTTY || process.env.FORCE_COLOR === '1');

const ansi = (code) => (text) => (COLOR_ENABLED ? `\x1b[${code}m${text}\x1b[0m` : text);
const bold = ansi('1');
const dim = ansi('2');
const red = ansi('31');
const green = ansi('32');
const yellow = ansi('33');
const cyan = ansi('36');

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: options.cwd ?? ROOT,
    env: process.env,
    encoding: 'utf8',
    stdio: options.capture ? 'pipe' : 'inherit',
    timeout: options.timeoutMs,
    shell: process.platform === 'win32',
  });
}

function runStep(label, command, args, options = {}) {
  console.log(cyan(`\n→ ${label}`));
  console.log(dim(`${command} ${args.join(' ')}`));
  const result = run(command, args, options);
  if (result.error) {
    throw new Error(`${label} could not run: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status ?? 'unknown'}`);
  }
}

function findActorDirs() {
  if (!fs.existsSync(ACTORS_DIR)) return [];
  return fs
    .readdirSync(ACTORS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(ACTORS_DIR, entry.name))
    .sort();
}

function isPushableActor(dir) {
  return (
    fs.existsSync(path.join(dir, 'package.json')) &&
    fs.existsSync(path.join(dir, '.actor', 'actor.json'))
  );
}

function stripJsonc(text) {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inString) {
      out += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }

    if (char === '"') {
      inString = true;
      out += char;
      continue;
    }

    if (char === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
      continue;
    }

    if (char === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i++;
      continue;
    }

    out += char;
  }

  return out;
}

function readWranglerConfig() {
  try {
    const raw = fs.readFileSync(WRANGLER_CONFIG, 'utf8');
    return { parsed: JSON.parse(stripJsonc(raw)) };
  } catch (err) {
    return {
      error: `cannot read wrangler.jsonc: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

function walkStrings(value, prefix, visit) {
  if (typeof value === 'string') {
    visit(prefix, value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkStrings(item, `${prefix}[${index}]`, visit));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      walkStrings(child, prefix ? `${prefix}.${key}` : key, visit);
    }
  }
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
      const base = path.basename(target);
      if (base === 'node_modules' || base === 'dist') continue;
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

function checkNode() {
  const major = Number(process.versions.node.split('.')[0]);
  return {
    ok: Number.isFinite(major) && major >= 22,
    check: 'Node.js Runtime',
    detail: `v${process.versions.node} detected (requires >= 22)`,
    command: 'nvm install 22 && nvm use 22',
  };
}

function checkBuild(deployMode) {
  if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
    return {
      ok: false,
      check: 'Dependencies & Build',
      detail: 'node_modules is missing',
      command: 'npm ci',
    };
  }

  const actors = findActorDirs().filter((dir) => fs.existsSync(path.join(dir, 'package.json')));
  const artifacts = [];
  const sourceInputs = [path.join(ROOT, 'packages', 'core', 'src')];

  for (const dir of actors) {
    sourceInputs.push(path.join(dir, 'src'));
    sourceInputs.push(path.join(dir, 'package.json'));
    artifacts.push({
      label: `${path.basename(dir)}/dist/main.js`,
      file: path.join(dir, 'dist', 'main.js'),
    });
  }

  sourceInputs.push(path.join(WRANGLER_DIR, 'src'));
  sourceInputs.push(path.join(WRANGLER_DIR, 'package.json'));
  artifacts.push({
    label: 'apps/direct-api/dist/index.js',
    file: path.join(WRANGLER_DIR, 'dist', 'index.js'),
  });

  const newestSource = newestMtime(sourceInputs);
  const missing = [];
  const stale = [];

  for (const artifact of artifacts) {
    if (!fs.existsSync(artifact.file)) {
      missing.push(artifact.label);
      continue;
    }
    try {
      if (newestSource > 0 && fs.statSync(artifact.file).mtimeMs < newestSource) {
        stale.push(artifact.label);
      }
    } catch {
      missing.push(artifact.label);
    }
  }

  if (missing.length > 0 || stale.length > 0) {
    const summarize = (labels) =>
      labels.length === 0
        ? ''
        : `${labels.length} (${labels[0]}${labels.length > 1 ? ', …' : ''})`;
    const parts = [];
    if (missing.length > 0) parts.push(`missing ${summarize(missing)}`);
    if (stale.length > 0) parts.push(`stale ${summarize(stale)}`);
    const detail = `${parts.join('; ')} artifact(s)`;

    if (deployMode) {
      return {
        ok: true,
        check: 'Dependencies & Build',
        detail: `${detail} (will rebuild during deploy)`,
        command: '—',
      };
    }

    return {
      ok: false,
      check: 'Dependencies & Build',
      detail,
      command: 'npm run build',
    };
  }

  return {
    ok: true,
    check: 'Dependencies & Build',
    detail: `${artifacts.length} build artifact(s) present and current`,
    command: '—',
  };
}

function checkApifyLogin() {
  const home = process.env.HOME || process.env.USERPROFILE || '';
  const authFile = home ? path.join(home, '.apify', 'auth.json') : '';

  if (authFile && fs.existsSync(authFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(authFile, 'utf8'));
      const token = parsed?.token ?? parsed?.apiToken ?? parsed?.apifyToken;
      if (typeof token === 'string' && token.trim().length > 0) {
        return {
          ok: true,
          check: 'Apify CLI Login',
          detail: 'credentials found in ~/.apify/auth.json',
          command: '—',
        };
      }
    } catch {}
  }

  const result = run('npx', ['--yes', 'apify-cli', 'info'], {
    capture: true,
    timeoutMs: 60_000,
  });

  const combinedApify = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (result.status === 0 && !/not logged in|not authenticated/i.test(combinedApify)) {
    return {
      ok: true,
      check: 'Apify CLI Login',
      detail: 'apify-cli info authenticated',
      command: '—',
    };
  }

  return {
    ok: false,
    check: 'Apify CLI Login',
    detail: 'not authenticated (CLI output suppressed to protect secrets)',
    command: 'npx apify-cli login',
  };
}

function checkWranglerLogin() {
  const result = run('npx', ['wrangler', 'whoami'], {
    capture: true,
    timeoutMs: 60_000,
  });

  const combined = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (result.status === 0 && !/not authenticated|please run `wrangler login`/i.test(combined)) {
    return {
      ok: true,
      check: 'Wrangler Login',
      detail: 'wrangler whoami authenticated',
      command: '—',
    };
  }

  return {
    ok: false,
    check: 'Wrangler Login',
    detail: 'not authenticated with Cloudflare',
    command: 'npx wrangler login',
  };
}

function checkWranglerPlaceholders() {
  const config = readWranglerConfig();
  if (config.error) {
    return {
      ok: false,
      check: 'Wrangler Placeholders',
      detail: config.error,
      command: '$EDITOR apps/direct-api/wrangler.jsonc',
    };
  }

  const placeholders = [];
  walkStrings(config.parsed, '', (keyPath, value) => {
    if (/REPLACE_ME|REPLACE_WITH|REPLACE_WITH_KV_ID/i.test(value)) {
      placeholders.push(keyPath);
    }
  });

  if (placeholders.length === 0) {
    return {
      ok: true,
      check: 'Wrangler Placeholders',
      detail: 'no placeholder values remain',
      command: '—',
    };
  }

  return {
    ok: false,
    check: 'Wrangler Placeholders',
    detail: `replace values at ${placeholders.join(', ')}`,
    command: '$EDITOR apps/direct-api/wrangler.jsonc',
  };
}

function checkKvNamespaces() {
  const config = readWranglerConfig();
  if (config.error) {
    return {
      ok: false,
      check: 'KV Namespaces',
      detail: 'could not parse wrangler.jsonc',
      command: '$EDITOR apps/direct-api/wrangler.jsonc',
    };
  }

  const namespaces = Array.isArray(config.parsed.kv_namespaces)
    ? config.parsed.kv_namespaces
    : [];

  const missing = ['API_KEYS', 'PRICING_SNAPSHOTS'].filter((binding) => {
    const namespace = namespaces.find(
      (entry) => entry && typeof entry === 'object' && entry.binding === binding
    );
    return (
      !namespace ||
      typeof namespace.id !== 'string' ||
      namespace.id.trim().length === 0 ||
      /REPLACE/i.test(namespace.id)
    );
  });

  if (missing.length === 0) {
    return {
      ok: true,
      check: 'KV Namespaces',
      detail: 'API_KEYS + PRICING_SNAPSHOTS are bound',
      command: '—',
    };
  }

  const createCommands = missing
    .map((binding) => `npx wrangler kv namespace create ${binding}`)
    .join(' && ');

  return {
    ok: false,
    check: 'KV Namespaces',
    detail: `missing or unconfigured: ${missing.join(', ')}`,
    command: `cd apps/direct-api && ${createCommands}`,
  };
}

function runChecks(deployMode) {
  return [
    checkNode(),
    checkBuild(deployMode),
    checkApifyLogin(),
    checkWranglerLogin(),
    checkWranglerPlaceholders(),
    checkKvNamespaces(),
  ];
}

function truncate(text, width) {
  if (text.length <= width) return text;
  return `${text.slice(0, Math.max(0, width - 1))}…`;
}

function printTable(rows) {
  const headers = ['STATUS', 'CHECK', 'DETAIL', 'NEXT COMMAND'];
  const data = rows.map((row) => [
    row.ok ? 'READY' : 'ACTION NEEDED',
    row.check,
    row.detail ?? '',
    row.ok ? '—' : row.command || '—',
  ]);

  const widths = headers.map((header, index) => {
    const natural = Math.max(header.length, ...data.map((row) => row[index].length));
    if (index === 2) return Math.min(natural, 80);
    if (index === 3) return Math.min(natural, 120);
    return natural;
  });

  const renderRow = (cells, colorStatus) => {
    const statusPlain = cells[0].padEnd(widths[0]);
    const status = colorStatus ? colorStatus(statusPlain) : statusPlain;
    const rest = cells.slice(1).map((cell, index) => {
      const widthIndex = index + 1;
      return truncate(cell, widths[widthIndex]).padEnd(widths[widthIndex]);
    });
    return [status, ...rest].join('  ');
  };

  console.log(bold(renderRow(headers)));
  console.log(dim(widths.map((width) => '─'.repeat(width)).join('  ')));
  for (const row of rows) {
    const cells = [
      row.ok ? 'READY' : 'ACTION NEEDED',
      row.check,
      row.detail ?? '',
      row.ok ? '—' : row.command || '—',
    ];
    console.log(renderRow(cells, row.ok ? green : red));
  }
}

function printUsage() {
  console.log(`${bold('B2B Signal Suite launcher')}

Usage:
  node scripts/launch.mjs --check     Non-destructive preflight diagnostics
  node scripts/launch.mjs --deploy    Build, test, push actors, then deploy the Worker

Checks:
  - Node.js >= 22
  - dependencies and fresh build artifacts
  - Apify CLI authentication (never prints secrets)
  - Wrangler authentication
  - wrangler.jsonc placeholders and KV namespace bindings

Exit codes:
  0  ready or deploy succeeded
  1  action needed or deploy failed
  2  invalid arguments`);
}

function printSummary(rows) {
  const actionCount = rows.filter((row) => !row.ok).length;
  if (actionCount === 0) {
    console.log(`\n${green(bold('READY TO LAUNCH'))} — all ${rows.length} checks passed.`);
  } else {
    console.log(
      `\n${red(bold(`${actionCount} ACTION NEEDED`))} — run the commands above, then re-run ${cyan(
        'node scripts/launch.mjs --check'
      )}.`
    );
  }
}

function deploy() {
  console.log(bold('\nLaunching build, tests, Apify actors, and Cloudflare Worker\n'));

  runStep('Build all workspaces', 'npm', ['run', 'build']);
  runStep('Run test suite', 'npm', ['test']);

  const actorDirs = findActorDirs();
  const pushable = actorDirs.filter(isPushableActor);

  if (pushable.length === 0) {
    console.log(yellow('\nNo pushable actor directories found under actors/*.'));
  } else {
    for (const dir of actorDirs) {
      if (!isPushableActor(dir)) {
        console.log(
          yellow(`\nSkipping ${path.basename(dir)} (missing package.json or .actor/actor.json)`)
        );
        continue;
      }
      runStep(
        `Push Apify actor: ${path.basename(dir)}`,
        'npx',
        ['--yes', 'apify-cli', 'push'],
        { cwd: dir }
      );
    }
  }

  runStep('Deploy Cloudflare Worker', 'npx', ['wrangler', 'deploy'], {
    cwd: WRANGLER_DIR,
  });

  console.log(green(bold('\nDeployment complete.')));
}

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printUsage();
    process.exit(0);
  }

  const allowed = new Set(['--check', '--deploy']);
  const unknown = args.filter((arg) => !allowed.has(arg));
  if (unknown.length > 0) {
    console.error(red(`Unknown option(s): ${unknown.join(', ')}`));
    printUsage();
    process.exit(2);
  }

  if (args.includes('--check') && args.includes('--deploy')) {
    console.error(red('Choose either --check or --deploy, not both.'));
    process.exit(2);
  }

  const deployMode = args.includes('--deploy');
  const rows = runChecks(deployMode);

  console.log(bold(`\nB2B Signal Suite — ${deployMode ? 'Deploy Preflight' : 'Preflight'} Diagnostics\n`));
  printTable(rows);
  printSummary(rows);

  const actionCount = rows.filter((row) => !row.ok).length;
  if (actionCount > 0) process.exit(1);

  if (deployMode) {
    deploy();
  }
}

try {
  main();
} catch (err) {
  console.error(red(`\nLaunch failed: ${err instanceof Error ? err.message : String(err)}`));
  process.exit(1);
}
