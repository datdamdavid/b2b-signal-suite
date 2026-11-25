#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const API_DIR = path.join(ROOT, 'apps', 'direct-api');
const WRANGLER_PATH = path.join(API_DIR, 'wrangler.jsonc');
const WORKER_URL = 'https://signal-suite-api.signalfoundry-labs.workers.dev';

const token = (process.env.POLAR_ACCESS_TOKEN || process.argv[2] || '').trim();
if (!token) {
  console.error(
    'Usage: POLAR_ACCESS_TOKEN=polar_pat_xxx npm run setup:polar\n' +
      'Create a Personal Access Token (with organizations, products, benefits, checkout_links, webhooks scopes) at:\n' +
      '  https://polar.sh/settings'
  );
  process.exit(1);
}

async function polarRequest(method, endpoint, body) {
  const res = await fetch(`https://api.polar.sh${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Polar API ${method} ${endpoint} failed (${res.status}): ${text}`);
  }
  return json;
}

function putWranglerSecret(name, value) {
  const res = spawnSync('npx', ['wrangler', 'secret', 'put', name], {
    cwd: API_DIR,
    input: value,
    encoding: 'utf8',
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  if (res.status !== 0) {
    throw new Error(`Failed to upload Wrangler secret ${name}`);
  }
}

async function main() {
  console.log('1. Checking or creating Polar Organization...');
  const orgs = await polarRequest('GET', '/v1/organizations/?limit=10');
  let org = (orgs.items || [])[0];
  if (!org) {
    const suffix = Math.random().toString(36).slice(2, 6);
    try {
      org = await polarRequest('POST', '/v1/organizations/', {
        name: 'SignalFoundry Labs',
        slug: 'signalfoundry-labs',
        email: 'dkifer19@gmail.com',
        website: WORKER_URL,
      });
    } catch {
      org = await polarRequest('POST', '/v1/organizations/', {
        name: 'SignalFoundry Labs',
        slug: `signalfoundry-${suffix}`,
        email: 'dkifer19@gmail.com',
        website: WORKER_URL,
      });
    }
  }
  console.log(`   ✓ Organization: ${org.name} (${org.id})`);

  console.log('2. Checking or creating License Keys Benefit...');
  const existingBenefits = await polarRequest(
    `GET`,
    `/v1/benefits/?organization_id=${encodeURIComponent(org.id)}&limit=20`
  );
  let benefit = (existingBenefits.items || []).find((b) => b.type === 'license_keys');
  if (!benefit) {
    benefit = await polarRequest('POST', '/v1/benefits/', {
      type: 'license_keys',
      description: 'SignalFoundry Pro API Key (25,000 Credits/Mo)',
      organization_id: org.id,
      properties: { prefix: 'SF' },
    });
  }
  console.log(`   ✓ License Keys Benefit: ${benefit.id}`);

  console.log('3. Checking or creating $29/mo SignalFoundry Pro API Product...');
  const existingProducts = await polarRequest(
    'GET',
    `/v1/products/?organization_id=${encodeURIComponent(org.id)}&limit=20`
  );
  let product = (existingProducts.items || []).find(
    (p) => !p.is_archived && p.name === 'SignalFoundry Pro API'
  );
  if (!product) {
    product = await polarRequest('POST', '/v1/products/', {
      name: 'SignalFoundry Pro API',
      description:
        '25,000 monthly credits across all 4 B2B Signal APIs: SMB Ad-Pixel & Booking Enricher, Multi-ATS Hiring Signals, SaaS Pricing Diff Monitor, and AI-SEO llms.txt Auditor.',
      recurring_interval: 'month',
      organization_id: org.id,
      prices: [
        {
          amount_type: 'fixed',
          price_amount: 2900,
          price_currency: 'usd',
        },
      ],
    });
  }
  await polarRequest('POST', `/v1/products/${product.id}/benefits`, {
    benefits: [benefit.id],
  });
  console.log(`   ✓ Product attached to License Keys benefit: ${product.id}`);

  console.log('4. Creating Checkout Link redirecting to /welcome...');
  const existingLinks = await polarRequest(
    'GET',
    `/v1/checkout-links/?organization_id=${encodeURIComponent(org.id)}&product_id=${encodeURIComponent(product.id)}&limit=10`
  );
  let checkoutLink = (existingLinks.items || [])[0];
  if (!checkoutLink) {
    checkoutLink = await polarRequest('POST', '/v1/checkout-links/', {
      payment_processor: 'stripe',
      product_id: product.id,
      label: 'SignalFoundry Pro $29/mo',
      allow_discount_codes: true,
      success_url: `${WORKER_URL}/welcome?checkout_id={CHECKOUT_ID}`,
    });
  }
  console.log(`   ✓ Checkout URL: ${checkoutLink.url}`);

  console.log('5. Registering Polar Standard Webhook endpoint...');
  const webhookUrl = `${WORKER_URL}/webhooks/polar`;
  const existingHooks = await polarRequest(
    'GET',
    `/v1/webhooks/endpoints?organization_id=${encodeURIComponent(org.id)}&limit=20`
  );
  let hook = (existingHooks.items || []).find((h) => h.url === webhookUrl);
  if (!hook) {
    hook = await polarRequest('POST', '/v1/webhooks/endpoints', {
      url: webhookUrl,
      format: 'raw',
      organization_id: org.id,
      events: [
        'benefit_grant.created',
        'benefit_grant.updated',
        'benefit_grant.cycled',
        'benefit_grant.revoked',
        'subscription.revoked',
      ],
    });
  }
  console.log(`   ✓ Webhook Endpoint active: ${hook.id}`);

  console.log('6. Updating wrangler.jsonc, uploading secrets, and deploying Worker...');
  const wranglerConfig = {
    $schema: '../../node_modules/wrangler/config-schema.json',
    name: 'signal-suite-api',
    main: 'src/index.ts',
    compatibility_date: '2026-11-01',
    vars: {
      PUBLIC_BRAND_NAME: 'SignalFoundry API',
      MONTHLY_PRICE_USD: '29',
      POLAR_CHECKOUT_URL: checkoutLink.url,
      APIFY_STORE_PROFILE_URL: 'https://apify.com/appropriate_xenolith',
    },
    kv_namespaces: [
      { binding: 'API_KEYS', id: '2c0bd6f65fde4b0784757b40b9df13e9' },
      { binding: 'PRICING_SNAPSHOTS', id: 'f668db46a97f4802b67e9b39d43e2fa6' },
    ],
  };
  fs.writeFileSync(WRANGLER_PATH, `${JSON.stringify(wranglerConfig, null, 2)}\n`);

  putWranglerSecret('POLAR_ORG_ID', org.id);
  if (hook.secret) {
    putWranglerSecret('POLAR_WEBHOOK_SECRET', hook.secret);
  }

  const deploy = spawnSync('npx', ['wrangler', 'deploy'], {
    cwd: API_DIR,
    stdio: 'inherit',
  });
  if (deploy.status !== 0) {
    throw new Error('wrangler deploy failed');
  }

  console.log('\n✓ Polar.sh + Cloudflare Worker 100% wired and LIVE!');
  console.log(`  Landing Page: ${WORKER_URL}`);
  console.log(`  Checkout URL: ${checkoutLink.url}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
