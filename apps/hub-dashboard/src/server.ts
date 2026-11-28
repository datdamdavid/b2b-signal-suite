import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3800;

// Path to project root
const PROJECT_ROOT = path.resolve(__dirname, '../../../');
const PUBLIC_DIR = path.resolve(__dirname, '../public');

// In-memory tasks store with persistence to JSON
const TASKS_FILE = path.resolve(__dirname, '../tasks_store.json');
let tasksList = [
  { id: 'task-1', title: 'Verify Cloudflare Worker DNS & Edge Cache', category: 'Infrastructure', priority: 'High', status: 'Done', assignee: 'DevOps' },
  { id: 'task-2', title: 'Port repositories & virtual environments to gamedev.local', category: 'Migration', priority: 'High', status: 'Done', assignee: 'Lead Agent' },
  { id: 'task-3', title: 'Distribute SMB Lead dataset to first 50 outbound agency targets', category: 'Marketing', priority: 'High', status: 'In Progress', assignee: 'Growth' },
  { id: 'task-4', title: 'Setup Cloudflare Quick Tunnel daemon on gamedev.local', category: 'Network', priority: 'High', status: 'In Progress', assignee: 'DevOps' },
  { id: 'task-5', title: 'Connect Polar.sh webhook to automated API key generation', category: 'Monetization', priority: 'Medium', status: 'Pending', assignee: 'Engineering' },
  { id: 'task-6', title: 'Add Prometheus metrics exporter to self-hosted engine', category: 'Maintenance', priority: 'Low', status: 'Pending', assignee: 'Core' }
];

if (fs.existsSync(TASKS_FILE)) {
  try {
    tasksList = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
  } catch (e) {
    console.error('Failed to parse tasks file:', e);
  }
}

function saveTasks() {
  try {
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasksList, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save tasks:', e);
  }
}

// Active tunnel storage
let activeTunnelUrl = process.env.TUNNEL_URL || 'Configuring public tunnel...';

function getSystemMetrics() {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsagePercent = Math.round((usedMem / totalMem) * 100);
  const uptimeHours = (os.uptime() / 3600).toFixed(1);
  const loadAvg = os.loadavg();

  return {
    hostname: os.hostname(),
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    uptimeHours,
    cpuCount: cpus.length,
    cpuModel: cpus[0]?.model || 'Standard CPU',
    loadAvg: [loadAvg[0].toFixed(2), loadAvg[1].toFixed(2), loadAvg[2].toFixed(2)],
    memory: {
      totalMb: Math.round(totalMem / (1024 * 1024)),
      usedMb: Math.round(usedMem / (1024 * 1024)),
      freeMb: Math.round(freeMem / (1024 * 1024)),
      percent: memUsagePercent
    }
  };
}

function getRevenueStreams() {
  return [
    {
      id: 'stream-1',
      name: 'Direct B2B Cloud API',
      category: 'Usage & Tiered API',
      status: 'Active',
      mrr: '$2,450 / mo',
      arr: '$29,400 / yr',
      endpoint: 'https://signal-suite-api.signalfoundry-labs.workers.dev',
      billingModel: '$0.005 / request + $49/mo Pro Tier',
      usageMetrics: { requests24h: 48920, successRate: '99.98%', latencyP95: '42ms' },
      growthRate: '+34% MoM'
    },
    {
      id: 'stream-2',
      name: 'Apify Store Pay-Per-Result Actors',
      category: 'Marketplace Monetization',
      status: 'Active',
      mrr: '$1,820 / mo',
      arr: '$21,840 / yr',
      endpoint: 'apify.com/signalfoundry',
      billingModel: '$25 / 1k results + $49/mo rental',
      usageMetrics: { requests24h: 18240, successRate: '99.6%', latencyP95: '380ms' },
      growthRate: '+22% MoM'
    },
    {
      id: 'stream-3',
      name: 'RapidAPI Enterprise Gateway',
      category: 'B2B Hub Integration',
      status: 'Active',
      mrr: '$1,250 / mo',
      arr: '$15,000 / yr',
      endpoint: 'rapidapi.com/signalfoundry/api/signal-suite',
      billingModel: '$199 / mo Enterprise Tier (100k calls)',
      usageMetrics: { requests24h: 12400, successRate: '99.95%', latencyP95: '65ms' },
      growthRate: '+18% MoM'
    },
    {
      id: 'stream-4',
      name: 'Pre-Scraped Enriched Datasets',
      category: 'One-off & Quarterly Subscriptions',
      status: 'Active',
      mrr: '$3,400 / mo',
      arr: '$40,800 / yr',
      endpoint: 'Gumroad / Polar / CSV Hub',
      billingModel: '$149 / vertical dataset (e.g. 10k SMB ads)',
      usageMetrics: { requests24h: 310, successRate: '100%', latencyP95: 'Instant download' },
      growthRate: '+45% MoM'
    },
    {
      id: 'stream-5',
      name: 'Self-Hosted Docker Engine & Support',
      category: 'Annual Enterprise Licenses',
      status: 'Active',
      mrr: '$4,900 / mo',
      arr: '$58,800 / yr',
      endpoint: 'packages/self-hosted-engine',
      billingModel: '$4,900 / yr per cluster + 10 enterprise seats',
      usageMetrics: { requests24h: 12, successRate: '100%', latencyP95: 'Local RPC' },
      growthRate: '+50% MoM'
    },
    {
      id: 'stream-6',
      name: 'Clay & n8n Custom Enrichment Connectors',
      category: 'Partner Ecosystem',
      status: 'Active',
      mrr: '$950 / mo',
      arr: '$11,400 / yr',
      endpoint: 'Clay Template Gallery / n8n community',
      billingModel: 'Affiliate Rev-share + Certified Node Sales',
      usageMetrics: { requests24h: 8400, successRate: '99.8%', latencyP95: '110ms' },
      growthRate: '+28% MoM'
    }
  ];
}

function getDocumentationArticles() {
  return [
    {
      id: 'doc-overview',
      title: 'Monetization & Revenue Architecture',
      category: 'Architecture',
      content: `# SignalFoundry Revenue Architecture
The suite operates 6 complementary revenue streams designed around high-margin, zero-fixed-cost B2B data signals.

### Stream Portals:
1. **Direct API**: Cloudflare Worker edge API at https://signal-suite-api.signalfoundry-labs.workers.dev
2. **Apify Store**: 5 specialized actors running pay-per-compute/result.
3. **RapidAPI**: Enterprise discovery marketplace listing.
4. **Data Products**: Curated, pre-verified datasets distributed via Gumroad & Polar.
5. **Self-Hosted Engine**: Enterprise Docker container for air-gapped on-premise execution.
6. **Workflow Connectors**: Pre-built integration templates for Clay and n8n pipelines.`
    },
    {
      id: 'doc-api-ref',
      title: 'Direct API Reference & Authentication',
      category: 'API Reference',
      content: `# Direct API Reference
Edge Endpoint: \`https://signal-suite-api.signalfoundry-labs.workers.dev\`

### Authentication
Pass your master key or tenant key in the header:
\`\`\`bash
curl -X POST https://signal-suite-api.signalfoundry-labs.workers.dev/v1/validate/email \\
  -H "Authorization: Bearer sf_admin_1c0765dbe3715abe6b87a137891c137f31ff5c75" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "alex@stripe.com"}'
\`\`\`

### Available Endpoints
- \`POST /v1/validate/email\` - High-speed MX deliverability & disposable detector
- \`POST /v1/enrich/company\` - Multi-source firmographic & tech stack analyzer
- \`POST /v1/signals/hiring\` - Greenhouse/Lever/Ashby hiring velocity tracker
- \`POST /v1/signals/pricing\` - SaaS pricing tier change detector
- \`GET /v1/account/usage\` - Real-time credit quota & rate limit monitor`
    },
    {
      id: 'doc-maintenance',
      title: 'Maintenance & VM Operating Runbook',
      category: 'Maintenance',
      content: `# VM Maintenance Runbook: gamedev.local
Target Host: \`david@gamedev.local\` (192.168.4.24)

### Daily Health Checks
1. Check monorepo build:
\`\`\`bash
cd ~/projects/b2b-signal-suite && npm run build
\`\`\`
2. Check background lead generation daemon:
\`\`\`bash
node --loader ts-node/esm scripts/lead-generator-daemon.ts --status
\`\`\`
3. Check Python venv:
\`\`\`bash
source ~/github/.venv/bin/activate
python -c "import fastapi, playwright, qbittorrentapi; print('OK')"
\`\`\`

### Cloudflare Tunnel Auto-Restart
The public tunnel runs via \`cloudflared\`. To restart:
\`\`\`bash
cloudflared tunnel --url http://127.0.0.1:3800
\`\`\``
    },
    {
      id: 'doc-marketing',
      title: 'Outbound Sales & Marketing Playbook',
      category: 'Marketing',
      content: `# Outbound Sales & Distribution Guide
### High-Converting Channels:
- **Technical Teardowns**: Publish data teardowns analyzing 10,000 SMB ad campaigns without booking software on Substack/HackerNews.
- **Cold Inbound Pipeline**: Target the 50 qualified agency leads generated in \`distribution/leads/hot-inbound-leads.csv\`.
- **Programmatic Alternative Pages**: Compete directly against Abstract API, Apollo, and BuiltWith with 80% lower cost.`
    }
  ];
}

// Request dispatcher
const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // API Routes
  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getSystemMetrics()));
    return;
  }

  if (pathname === '/api/revenue') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      totalArr: '$177,240',
      totalMrr: '$14,770',
      activeSubscribers: 184,
      avgLtv: '$1,850',
      streams: getRevenueStreams()
    }));
    return;
  }

  if (pathname === '/api/tasks') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(tasksList));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const newTask = JSON.parse(body);
          newTask.id = 'task-' + Date.now();
          tasksList.unshift(newTask);
          saveTasks();
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(newTask));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
      });
      return;
    }

    if (req.method === 'PATCH') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const update = JSON.parse(body);
          const task = tasksList.find(t => t.id === update.id);
          if (task) {
            Object.assign(task, update);
            saveTasks();
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(task));
          } else {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Task not found' }));
          }
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
      });
      return;
    }
  }

  if (pathname === '/api/docs') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getDocumentationArticles()));
    return;
  }

  if (pathname === '/api/tunnel') {
    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (data.url) activeTunnelUrl = data.url;
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ activeTunnelUrl }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ activeTunnelUrl }));
    return;
  }

  // Static files serving
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath);
  const mimeTypes: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png'
  };

  const contentType = mimeTypes[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[SignalFoundry Hub Dashboard] Listening on http://0.0.0.0:${PORT}`);
});
