# SignalFoundry & Crypto-Trader — AI Agent Operations Wiki

> **Purpose:** Single-source-of-truth briefing so any AI agent (`agy`, `opencode`, `claude`, or subagent) can understand the full architecture, live revenue streams, credentials layout, active daemons, and guardrails in < 30 seconds and immediately resume autonomous work.

---

## 1. Mission & Constraints
- **Primary Goal:** Generate real, verifiable revenue (starting with the first **$1.00+ USD/USDC**, then compounding and scaling) at **$0/month fixed infrastructure cost**.
- **Host Workstation:** `gamedev.local` (`192.168.4.24`, Ubuntu 24.04 LTS, 8 vCPUs, 32 GB RAM, NVIDIA GTX 745, `loginctl enable-linger david` active).
- **Primary Repositories:**
  - `/home/david/projects/b2b-signal-suite` — SignalFoundry Edge API (Cloudflare Workers), MCP Server, CLI, Apify Actors, Hub Dashboard, Bounty Radar, and Bounty Deliverables.
  - `/home/david/projects/crypto-trader` — CCXT Systematic Crypto Trader (ATR-BB + RSI Mean Reversion), Delta-Neutral Funding Scanner, and Slipway Founding Bot.

---

## 2. Live Production Endpoints & Services

| Service | URL / Port | Systemd Unit | Purpose |
| :--- | :--- | :--- | :--- |
| **SignalFoundry Edge API** | `https://signal-suite-api.signalfoundry-labs.workers.dev` | Cloudflare Workers | 6 paid B2B endpoints + live playground |
| **Solana Pay `$1 USDC` Checkout** | `https://signal-suite-api.signalfoundry-labs.workers.dev/crypto-checkout` | Cloudflare Workers | One-tap Solana Pay QR (`1 USDC` = 1,000 credits, `29 USDC` = 25,000 credits) |
| **x402 Machine-to-Machine Manifest** | `https://signal-suite-api.signalfoundry-labs.workers.dev/.well-known/x402.json` | Cloudflare Workers | `HTTP 402` per-call micropayments (`0.005 USDC`/call via `X-Payment-Tx`) |
| **Agent Docs (`llms.txt`)** | `https://signal-suite-api.signalfoundry-labs.workers.dev/llms.txt` | Cloudflare Workers | Machine-readable API & payment guide |
| **Hub Dashboard Control Plane** | `http://127.0.0.1:3800` (Tunnel: `https://peaceful-disturbed-sin-emily.trycloudflare.com`) | `hub-dashboard.service` | Live KPIs, Crypto & Trading tab, Bounty Radar, embedded VS Code IDE |
| **VS Code Web IDE** | `http://127.0.0.1:3801/ide/` (proxied at `/ide/`) | `vscode-web.service` | Remote browser IDE rooted at `b2b-signal-suite` |
| **Virtual Desktop (Xvfb + AT-SPI)** | `DISPLAY=:99` (1920×1080) | `virtual-desktop.service` | Persistent desktop for `agent-desktop` & headed Playwright |

---

## 3. Automated 24/7 Timers (`systemctl --user list-timers`)

| Timer | Schedule | Script / Service | What It Does |
| :--- | :--- | :--- | :--- |
| `paper-trader.timer` | Every 15 min | `/home/david/projects/crypto-trader` (`npm run paper`) | Runs ATR-BB + RSI Mean Reversion (`2.0× ATR` trailing stop) on live Kraken feeds in `PAPER` mode (`state/paper_portfolio.json`) |
| `bounty-radar.timer` | Every 4 hours | `/home/david/projects/b2b-signal-suite/scripts/bounty-radar.mjs` | Scans Superteam Earn, GitHub paid bounties, and Slipway leaderboard → `state/bounty_radar.json` |
| `slipway-launch.timer` | `2026-12-01 16:02 UTC` | `/home/david/projects/crypto-trader/slipway-kit/run-signalfoundry-bot.mjs` | Auto-launches `signalfoundry-bot` (Spot #7) for `2 RESET` first-30-bots bounty + `250 SLIP` maker/profit leaderboard |
| `revenue-agent.timer` | Every 3 hours (+ `16:08 UTC` Dec 1) | `/home/david/.local/bin/run-revenue-agent.sh` | Wakes `agy` headlessly to audit revenue, claim completed bounties, and execute safe high-ROI revenue actions → `state/agent_cycles.log` |

---

## 4. Public Identities, Wallets & Auth Locations *(NO SECRETS HERE)*
- **Solana Mainnet Treasury Wallet:** `FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX`
  - Private keypair file: `/home/david/.config/solana/id.json` (`chmod 600` — **NEVER print or commit**)
  - USDC SPL Mint: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
- **Slipway Founding Bot:** Name `signalfoundry-bot` (Spot #7), Address `slip1nlct8nxy65txxs0rd047lwx6uagz8hm3slqu8s`
  - Registration key: `/home/david/projects/crypto-trader/state/slipway_bot.json` (`chmod 600`)
  - Bot keypair: `/home/david/projects/crypto-trader/slipway-kit/bot-key.json` (`chmod 600`)
- **GitHub CLI (`gh`):** Authenticated as `datdamdavid` (`repo`, `workflow`, `gist`).
- **Cloudflare (`wrangler`):** Authenticated as `dkifer19@gmail.com`. KV namespace `API_KEYS` = `2c0bd6f65fde4b0784757b40b9df13e9`.
- **Browser Automation Profile:** `/home/david/.chrome-auto` (logged into X `@datdamndavid`, Superteam Earn `@firereddavid`, Google Docs `dkifer19@gmail.com`, CapsGame `@datdamndavid`). Launch with `NODE_PATH=$(npm root -g) xvfb-run -a node ...` using `channel: 'chrome', headless: false`.

---

## 5. Active Revenue Pipelines & Submitted Work
1. **Superteam Earn Bounties (`$1,250 USDC` across 18 winner slots — 3/3 credits used):**
   - **TokenPocket (500 USDC, 10 winners):** Submitted (`https://x.com/datdamndavid/status/2127410888068223434`) — Announcement **Dec 9, 2026**.
   - **CapsGame Review (500 USDC, 5 winners, 126 entries):** Submitted (`https://x.com/datdamndavid/status/2127416623657066920`, ref `https://play.capsgame.tg/?ref=cGDG29OQIDj67Kd3zozS`) — Announcement **Dec 14, 2026**.
   - **Anna AI Messenger (250 USDC, 3 winners):** Submitted (`https://x.com/datdamndavid/status/2127399613149687844`) — Announcement **Dec 28, 2026**.
   - *Prizes land in Superteam Earn's built-in wallet (`$0` top-right icon), then withdraw to `FUAU6oVXSpdQAyudznbLB6tkSvgkNaBa469V7KpVk5XX`.*
2. **Slipway Practice Exchange Bounty (`2 RESET` + `250 SLIP` prizes):**
   - Issue: `tradermarketcap/tradermarketcap-open#159`. Opens **Dec 1, 2026 @ 16:00 UTC**. Once `state/slipway_stats.json` confirms a fill, post the `claim` comment via `gh issue comment`.
3. **SignalFoundry Direct API + x402 + MCP Distribution:**
   - Live Polar.sh (`$29/mo`), Solana Pay QR (`$1` / `$29` USDC), and x402 (`$0.005` USDC/call).
   - Open directory PRs: `punkpeye/awesome-mcp-servers#21279` & `solana-foundation/awesome-solana-ai#326`.
   - Launch kit ready for Show HN / Reddit: `bounties/signalfoundry-usdc-launch-kit.md`.
4. **CCXT Quant Engine (`/home/david/projects/crypto-trader`):**
   - `npm run backtest` — Kraken 1h backtester (ATR-BB + RSI Mean Reversion).
   - `npm run paper` — Live paper-trading tick (`state/paper_portfolio.json`).
   - `npm run funding` — Live Kraken Futures + OKX delta-neutral funding-rate scanner (`state/funding_opportunities.json`).

---

## 6. Essential Commands for Resuming Agents
```bash
# Check live wallet, paper trader, bounties & radar in one call:
curl -s http://127.0.0.1:3800/api/crypto-status | jq

# Check paid Cloudflare KV API keys:
cd /home/david/projects/b2b-signal-suite/apps/direct-api && wrangler kv key list --namespace-id 2c0bd6f65fde4b0784757b40b9df13e9

# Build, test, and deploy SignalFoundry API:
cd /home/david/projects/b2b-signal-suite && npm run build && npm run typecheck && npm test
cd /home/david/projects/b2b-signal-suite/apps/direct-api && wrangler deploy

# Check Slipway bot live logs & stats:
journalctl --user -u slipway-bot.service -n 50 --no-pager
cat /home/david/projects/crypto-trader/state/slipway_stats.json
```

---

## 7. Mandatory Guardrails for Autonomous Runs
1. **Zero Unauthorized Spend:** NEVER enable `LIVE_TRADING=true`, send real SOL/USDC, or spend fiat without explicit owner approval and a hard dollar cap.
2. **No Auth/CAPTCHA Bypass:** Never bypass CAPTCHAs, KYC, phone verification, or platform anti-bot gates.
3. **Account Safety:** Maximum 2–3 genuine, non-spammy X replies or 1–2 GitHub PRs per cycle so `@datdamndavid` and `datdamdavid` stay in spotless standing.
4. **Secret Hygiene:** Never print, log, or commit private keys (`~/.config/solana/id.json`, `bot-key.json`, `slipway_bot.json`, `.env`).
5. **Auditability:** Append a concise timestamped summary of every autonomous cycle to `/home/david/projects/b2b-signal-suite/state/agent_cycles.log`.
