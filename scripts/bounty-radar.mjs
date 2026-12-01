#!/usr/bin/env node
/**
 * Autonomous Bounty Radar & Opportunity Hunter
 *
 * Scans:
 * 1. Superteam Earn live open listings (filtered for $0-upfront)
 * 2. GitHub paid coding bounties via `gh api` (<14 days old, <8 comments, spam repos excluded)
 * 3. Slipway practice leaderboard status for `signalfoundry-bot`
 *
 * Writes ranked JSON output to:
 *   /home/david/projects/b2b-signal-suite/state/bounty_radar.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const STATE_DIR = path.join(PROJECT_ROOT, 'state');
const OUTPUT_PATH = path.join(STATE_DIR, 'bounty_radar.json');

const SUPERTEAM_API_URL = 'https://earn.superteam.fun/api/listings/';
const SLIPWAY_LEADERBOARD_URL = 'https://tradermarketcap.com/v1/slipway/practice/leaderboard';
const SLIPWAY_BOT_NAME = 'signalfoundry-bot';

const EXCLUDED_GITHUB_REPOS = new Set([
  'zhangjiayang6835-cyber/bounty-plaza',
  'unsafelabs/bounty-hunters',
  'ikalus1988/misakanet',
  'relayhop/sn-monetization-runtime'
]);

const EXCLUDED_GITHUB_REPO_PATTERNS = [
  /\/bounty-?scout$/i,
  /^relayhop\//i,
  /\/big_model_radar$/i
];

const SUBMITTED_SUPERTEAM_SLUGS = [
  'anna-ai',
  'tokenpocket',
  'capsgame'
];

const UPFRONT_COST_PATTERNS = [
  /\bdeposit required\b/i,
  /\bupfront (?:fee|payment|deposit|cost)\b/i,
  /\bentry fee\b/i,
  /\bpaid ticket\b/i,
  /\bstake .{0,20}to enter\b/i,
  /\bmust (?:buy|purchase|hold) .{0,25}(?:token|nft|pass)\b/i,
  /\bpay to enter\b/i
];

const GITHUB_NOISE_TITLE_PATTERNS = [
  /bounty alert:/i,
  /\[scout-candidate\]/i,
  /\bfinal notice\b/i,
  /\bsecurity disclosure\b/i,
  /\brequesting deposit waiver\b/i,
  /\bsuspicious package:/i,
  /\bdead external links\b/i,
  /\bdeck check:/i,
  /\bplaytest results:/i,
  /\bsecurity contact for\b/i,
  /^\[(?:bug\s*bounty|maths?\s*bounty|security|medium|high|critical)\]/i,
  /\bfindings and a fix offer\b/i
];

function isZeroUpfront(text = '') {
  return !UPFRONT_COST_PATTERNS.some((re) => re.test(text));
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Score a Superteam Earn listing (0-100) by reward, deadline runway, and competition.
 */
function scoreSuperteamListing(item, nowMs) {
  const rewardUsd = Number(item.rewardAmount || 0);
  const submissions = Number(item?._count?.Submission ?? 0);
  const deadlineMs = item.deadline ? Date.parse(item.deadline) : NaN;
  const daysLeft = Number.isFinite(deadlineMs) ? (deadlineMs - nowMs) / 86_400_000 : 14;

  // Reward component (0-45): log scale so $500-$5000+ stand out cleanly
  const rewardScore = rewardUsd > 0 ? clamp(Math.log10(rewardUsd + 10) * 11.5, 0, 45) : 0;

  // Competition component (0-35): fewer submissions = much higher EV
  const competitionScore = clamp(35 / (1 + submissions / 35), 2, 35);

  // Deadline runway component (0-20): sweet spot 3-30 days
  let deadlineScore = 10;
  if (daysLeft < 0.5) deadlineScore = 2;
  else if (daysLeft < 2) deadlineScore = 10;
  else if (daysLeft <= 21) deadlineScore = 20;
  else if (daysLeft <= 45) deadlineScore = 16;
  else deadlineScore = 12;

  // Bonus for dev/agent/build bounties vs pure social threads
  const titleLower = (item.title || '').toLowerCase();
  const buildBonus = /\b(build|agent|code|dev|sdk|api|route|solana|protocol|app)\b/.test(titleLower) ? 6 : 0;

  return Number(clamp(rewardScore + competitionScore + deadlineScore + buildBonus, 0, 100).toFixed(1));
}

async function fetchSuperteamOpportunities(errors) {
  const nowMs = Date.now();
  try {
    const res = await fetch(`${SUPERTEAM_API_URL}?take=50`, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SignalFoundry-BountyRadar/1.0'
      },
      signal: AbortSignal.timeout(15_000)
    });
    if (!res.ok) {
      throw new Error(`Superteam Earn HTTP ${res.status}`);
    }
    const listings = await res.json();
    if (!Array.isArray(listings)) {
      throw new Error('Superteam Earn returned non-array payload');
    }

    const results = [];
    for (const item of listings) {
      if (item.status !== 'OPEN' || item.isWinnersAnnounced || item.isPro) continue;
      if (item.deadline && Date.parse(item.deadline) < nowMs) continue;

      const textBlob = `${item.title || ''} ${item.slug || ''}`;
      if (!isZeroUpfront(textBlob)) continue;

      const slug = item.slug || item.id;
      const alreadySubmitted = SUBMITTED_SUPERTEAM_SLUGS.some((s) =>
        slug.toLowerCase().includes(s) || (item.title || '').toLowerCase().includes(s.replace('-', ' '))
      );

      const rewardAmount = Number(item.rewardAmount || 0);
      const token = item.token || 'USDC';
      const submissions = Number(item?._count?.Submission ?? 0);
      const score = scoreSuperteamListing(item, nowMs);

      results.push({
        id: `superteam:${item.id}`,
        source: 'superteam',
        title: item.title || 'Untitled Superteam Listing',
        url: `https://earn.superteam.fun/listing/${slug}`,
        repoOrSponsor: item?.sponsor?.name || 'Superteam Sponsor',
        rewardUsd: token === 'USDC' || token === 'USDT' ? rewardAmount : rewardAmount,
        rewardDisplay: `${rewardAmount.toLocaleString('en-US')} ${token}`,
        currency: token,
        zeroUpfront: true,
        alreadySubmitted,
        competitionCount: submissions,
        competitionLabel: `${submissions} submissions`,
        deadline: item.deadline || null,
        createdAt: null,
        score,
        tags: [
          item.type || 'bounty',
          item.isFeatured ? 'featured' : null,
          alreadySubmitted ? 'submitted' : 'new'
        ].filter(Boolean)
      });
    }

    return results;
  } catch (err) {
    errors.push(`Superteam Earn: ${err.message}`);
    return [];
  }
}

/**
 * Extract an estimated USD reward and display string from GitHub issue title + reward lines in body.
 */
function parseGithubReward(title, body) {
  const rewardLines = (body || '')
    .split('\n')
    .filter((line) => /\b(bounty|reward|prize|payout|pays|pool|usdc|usdt|sol|reset|sats)\b/i.test(line))
    .slice(0, 12)
    .join('\n');

  const searchBlocks = [title || '', rewardLines];

  for (const block of searchBlocks) {
    if (!block) continue;

    // 1. Explicit USDC / USDT
    const usdcMatches = [...block.matchAll(/(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(USDC|USDT)\b/gi)]
      .map((m) => ({ amount: Number(m[1].replace(/,/g, '')), currency: m[2].toUpperCase() }))
      .filter((x) => Number.isFinite(x.amount) && x.amount >= 5 && x.amount <= 50_000);
    if (usdcMatches.length > 0) {
      const best = usdcMatches.sort((a, b) => b.amount - a.amount)[0];
      return {
        rewardUsd: best.amount,
        rewardDisplay: `${best.amount.toLocaleString('en-US')} ${best.currency}`,
        currency: best.currency
      };
    }

    // 2. Explicit USD dollar amounts like $500, $250, $1,000, $100
    const dollarMatches = [...block.matchAll(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\b/g)]
      .map((m) => Number(m[1].replace(/,/g, '')))
      .filter((n) => Number.isFinite(n) && n >= 10 && n <= 25_000);
    if (dollarMatches.length > 0) {
      const best = Math.max(...dollarMatches);
      return {
        rewardUsd: best,
        rewardDisplay: `$${best.toLocaleString('en-US')}`,
        currency: 'USD'
      };
    }

    // 3. SOL amounts
    const solMatch = block.match(/\b(\d+(?:\.\d+)?)\s*SOL\b/i);
    if (solMatch) {
      const sol = Number(solMatch[1]);
      if (Number.isFinite(sol) && sol > 0 && sol <= 200) {
        return {
          rewardUsd: Math.round(sol * 150),
          rewardDisplay: `${sol} SOL`,
          currency: 'SOL'
        };
      }
    }

    // 4. RESET token (e.g. Slipway / tradermarketcap)
    const resetMatch = block.match(/\b(\d+(?:\.\d+)?)\s*RESET\b/i);
    if (resetMatch) {
      const amt = Number(resetMatch[1]);
      if (Number.isFinite(amt) && amt > 0) {
        return {
          rewardUsd: Math.round(amt * 50),
          rewardDisplay: `${amt} RESET`,
          currency: 'RESET'
        };
      }
    }

    // 5. sats
    const satsMatch = block.match(/\b(\d{1,3}(?:,\d{3})*|\d+)\s*sats?\b/i);
    if (satsMatch) {
      const sats = Number(satsMatch[1].replace(/,/g, ''));
      if (Number.isFinite(sats) && sats >= 1000) {
        const approxUsd = Math.max(1, Math.round(sats * 0.0009));
        return {
          rewardUsd: approxUsd,
          rewardDisplay: `${sats.toLocaleString('en-US')} sats (~$${approxUsd})`,
          currency: 'sats'
        };
      }
    }
  }

  return {
    rewardUsd: 0,
    rewardDisplay: 'Paid (see issue)',
    currency: 'TBD'
  };
}

/**
 * Score a GitHub bounty issue (0-100) by reward, freshness, low comment count, and bounty signal strength.
 */
function scoreGithubIssue(issue, rewardUsd, ageDays) {
  const comments = Number(issue.comments || 0);
  const labels = (issue.labels || []).map((l) => (typeof l === 'string' ? l : l.name || '').toLowerCase());
  const titleLower = (issue.title || '').toLowerCase();

  // Reward component (0-42)
  const rewardScore = rewardUsd > 0 ? clamp(Math.log10(rewardUsd + 10) * 14, 0, 42) : 8;

  // Competition component (0-28): <8 comments required; 0-2 comments is prime
  const competitionScore = clamp(28 - comments * 3.5, 2, 28);

  // Freshness component (0-18): <14 days old
  const freshnessScore = clamp(18 * (1 - ageDays / 14), 1, 18);

  // Signal quality bonus (0-12): explicit bounty label or title tag
  let qualityBonus = 0;
  if (labels.some((l) => l.includes('bounty') || l.includes('reward') || l.includes('paid'))) qualityBonus += 6;
  if (/\[.*bounty.*\]|\bbounty\b|\$\d+|\b(usdc|sol|reset|sats)\b/i.test(titleLower)) qualityBonus += 6;

  return Number(clamp(rewardScore + competitionScore + freshnessScore + qualityBonus, 0, 100).toFixed(1));
}

async function fetchGithubBounties(errors) {
  const nowMs = Date.now();
  const cutoffDate = new Date(nowMs - 14 * 86_400_000).toISOString().slice(0, 10);

  // Split queries to stay well under GitHub's 5 boolean operator limit
  const queries = [
    `is:issue is:open bounty USDC created:>=${cutoffDate}`,
    `is:issue is:open bounty SOL created:>=${cutoffDate}`,
    `is:issue is:open bounty RESET created:>=${cutoffDate}`,
    `is:issue is:open bounty sats created:>=${cutoffDate}`,
    `is:issue is:open bounty "$100" created:>=${cutoffDate}`,
    `is:issue is:open bounty "$250" created:>=${cutoffDate}`,
    `is:issue is:open bounty "$500" created:>=${cutoffDate}`
  ];

  const byUrl = new Map();

  for (const q of queries) {
    try {
      const { stdout } = await execFileAsync(
        'gh',
        [
          'api',
          '-X', 'GET',
          'search/issues',
          '-f', `q=${q}`,
          '-f', 'sort=created',
          '-f', 'order=desc',
          '-f', 'per_page=20'
        ],
        { timeout: 15_000, maxBuffer: 5 * 1024 * 1024 }
      );

      const parsed = JSON.parse(stdout);
      const items = Array.isArray(parsed.items) ? parsed.items : [];

      for (const issue of items) {
        if (!issue?.html_url || byUrl.has(issue.html_url)) continue;

        const repoFullName = (issue.repository_url || '').replace('https://api.github.com/repos/', '');
        const repoLower = repoFullName.toLowerCase();

        // Exclude specified spam repos & known aggregator bots
        if (EXCLUDED_GITHUB_REPOS.has(repoLower)) continue;
        if (EXCLUDED_GITHUB_REPO_PATTERNS.some((re) => re.test(repoLower))) continue;

        // Only keep maintainer-posted bounties (OWNER/MEMBER/COLLABORATOR/CONTRIBUTOR) to filter out hunter-filed bug disclosures
        const assoc = String(issue.author_association || '').toUpperCase();
        if (assoc === 'NONE' || assoc === 'FIRST_TIME_CONTRIBUTOR' || assoc === 'FIRST_TIMER') continue;

        // Enforce < 8 comments
        const comments = Number(issue.comments ?? 0);
        if (comments >= 8) continue;

        // Enforce < 14 days old
        const createdMs = Date.parse(issue.created_at || '');
        if (!Number.isFinite(createdMs)) continue;
        const ageDays = (nowMs - createdMs) / 86_400_000;
        if (ageDays > 14) continue;

        const title = issue.title || '';
        const body = issue.body || '';

        // Exclude obvious non-bounty noise
        if (GITHUB_NOISE_TITLE_PATTERNS.some((re) => re.test(title))) continue;

        // Enforce $0-upfront
        if (!isZeroUpfront(`${title}\n${body.slice(0, 1500)}`)) continue;

        // Require at least a clear payment signal in title or body
        const reward = parseGithubReward(title, body);
        const hasBountyContext =
          /\b(bounty|reward|prize|payout|usdc|reset|sats|\$\d{2,})\b/i.test(title) ||
          (issue.labels || []).some((l) => /bounty|reward|paid/i.test(typeof l === 'string' ? l : l.name || ''));

        if (reward.rewardUsd === 0 && !hasBountyContext) continue;

        const score = scoreGithubIssue(issue, reward.rewardUsd, ageDays);
        const labels = (issue.labels || [])
          .map((l) => (typeof l === 'string' ? l : l.name))
          .filter(Boolean)
          .slice(0, 4);

        byUrl.set(issue.html_url, {
          id: `github:${repoFullName}#${issue.number}`,
          source: 'github',
          title,
          url: issue.html_url,
          repoOrSponsor: repoFullName,
          rewardUsd: reward.rewardUsd,
          rewardDisplay: reward.rewardDisplay,
          currency: reward.currency,
          zeroUpfront: true,
          alreadySubmitted: false,
          competitionCount: comments,
          competitionLabel: `${comments} comment${comments === 1 ? '' : 's'}`,
          deadline: null,
          createdAt: issue.created_at,
          score,
          tags: ['github', ...labels]
        });
      }
    } catch (err) {
      errors.push(`GitHub query (${q}): ${err.message}`);
    }
  }

  return Array.from(byUrl.values());
}

async function fetchSlipwayStatus(errors) {
  const fallback = {
    botName: SLIPWAY_BOT_NAME,
    exchangeOpen: false,
    opens: null,
    closes: null,
    botsTraded: 0,
    foundOnLeaderboard: false,
    profitRank: null,
    profitUsd: null,
    makerVolumeRank: null,
    makerVolumeUsd: null,
    status: 'UNAVAILABLE',
    updated: null,
    checked: new Date().toISOString(),
    leaderboardUrl: SLIPWAY_LEADERBOARD_URL
  };

  try {
    const res = await fetch(SLIPWAY_LEADERBOARD_URL, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SignalFoundry-BountyRadar/1.0'
      },
      signal: AbortSignal.timeout(15_000)
    });
    if (!res.ok) {
      throw new Error(`Slipway HTTP ${res.status}`);
    }
    const data = await res.json();
    const board = data.board || {};
    const profitList = Array.isArray(board.profit) ? board.profit : [];
    const makerList = Array.isArray(board.maker_volume) ? board.maker_volume : [];

    const matchBot = (entry) => {
      const name = String(entry?.name || entry?.bot || entry?.handle || '').toLowerCase();
      return name === SLIPWAY_BOT_NAME.toLowerCase();
    };

    const profitIdx = profitList.findIndex(matchBot);
    const makerIdx = makerList.findIndex(matchBot);
    const found = profitIdx !== -1 || makerIdx !== -1;

    const profitEntry = profitIdx !== -1 ? profitList[profitIdx] : null;
    const makerEntry = makerIdx !== -1 ? makerList[makerIdx] : null;

    let status = 'NOT_ON_LEADERBOARD';
    if (found) {
      status = 'ACTIVE_ON_LEADERBOARD';
    } else if (!data.open) {
      status = 'EXCHANGE_NOT_OPEN_YET';
    } else {
      status = 'AWAITING_FIRST_TRADE';
    }

    return {
      botName: SLIPWAY_BOT_NAME,
      exchangeOpen: Boolean(data.open),
      opens: data.opens || null,
      closes: data.closes || null,
      botsTraded: Number(board.bots_traded ?? 0),
      foundOnLeaderboard: found,
      profitRank: profitIdx !== -1 ? profitIdx + 1 : null,
      profitUsd: profitEntry?.profit_usd ?? profitEntry?.profit ?? null,
      makerVolumeRank: makerIdx !== -1 ? makerIdx + 1 : null,
      makerVolumeUsd: makerEntry?.maker_volume_usd ?? makerEntry?.maker_volume ?? null,
      status,
      updated: board.updated || null,
      checked: board.checked || new Date().toISOString(),
      leaderboardUrl: SLIPWAY_LEADERBOARD_URL
    };
  } catch (err) {
    errors.push(`Slipway leaderboard: ${err.message}`);
    return fallback;
  }
}

async function main() {
  const errors = [];

  const [superteamOps, githubOps, slipway] = await Promise.all([
    fetchSuperteamOpportunities(errors),
    fetchGithubBounties(errors),
    fetchSlipwayStatus(errors)
  ]);

  const opportunities = [...superteamOps, ...githubOps]
    .sort((a, b) => {
      // Slightly deprioritize already-submitted bounties so fresh opportunities surface first
      if (a.alreadySubmitted !== b.alreadySubmitted) {
        return a.alreadySubmitted ? 1 : -1;
      }
      if (b.score !== a.score) return b.score - a.score;
      return (b.rewardUsd || 0) - (a.rewardUsd || 0);
    })
    .slice(0, 40);

  const freshOpportunities = opportunities.filter((o) => !o.alreadySubmitted);
  const topRewardUsd = freshOpportunities.reduce((max, o) => Math.max(max, o.rewardUsd || 0), 0);

  const payload = {
    generatedAt: new Date().toISOString(),
    summary: {
      totalOpportunities: opportunities.length,
      freshOpportunities: freshOpportunities.length,
      superteamCount: superteamOps.length,
      githubCount: githubOps.length,
      zeroUpfrontVerified: true,
      topRewardUsd,
      highestScore: freshOpportunities[0]?.score ?? 0
    },
    slipway,
    opportunities,
    errors
  };

  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf-8');

  console.log(`[bounty-radar] Saved ${opportunities.length} opportunities (${superteamOps.length} Superteam, ${githubOps.length} GitHub) to ${OUTPUT_PATH}`);
  console.log(`[bounty-radar] Slipway (${slipway.botName}): status=${slipway.status}, open=${slipway.exchangeOpen}, bots_traded=${slipway.botsTraded}`);
  if (errors.length > 0) {
    console.warn(`[bounty-radar] Non-fatal warnings (${errors.length}):`, errors.join(' | '));
  }

  console.log('\nTop 5 Fresh $0-Upfront Opportunities:');
  freshOpportunities.slice(0, 5).forEach((o, idx) => {
    console.log(
      `${idx + 1}. [${o.source.toUpperCase()} | Score ${o.score}] ${o.title} — ${o.rewardDisplay} (${o.competitionLabel}) -> ${o.url}`
    );
  });
}

main().catch((err) => {
  console.error('[bounty-radar] Fatal error:', err);
  process.exit(1);
});
