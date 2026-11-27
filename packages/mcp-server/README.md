# SignalFoundry MCP Server

Official stdio MCP server for the SignalFoundry B2B intelligence API. It exposes SMB domain enrichment, live hiring signals, SaaS pricing diffs, AI-search readiness audits, and API credit usage to Claude Desktop, Cursor, Windsurf, VS Code, OpenCode, and any other MCP-compatible client.

## Install

Run directly with `npx`:

```bash
npx -y signalfoundry-mcp
```

Or install globally:

```bash
npm install -g signalfoundry-mcp
```

The published package is standalone. It has no workspace runtime dependencies and only requires Node.js 22 or newer.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `SIGNALFOUNDRY_API_KEY` | No | Polar.sh license key for the paid API. Optional for the free demo enrichment tool. |
| `SIGNALFOUNDRY_API_URL` | No | Base URL of the SignalFoundry API. Defaults to `https://signal-suite-api.signalfoundry-labs.workers.dev`. |

Get a key with 25,000 monthly credits across all endpoints at <https://buy.polar.sh/polar_cl_GRyBbyH83H9dHUTOB3oemZZZVwOGV2OFZEjpl4Wk9tQ>.

## Tools

| Tool | API call | Notes |
| --- | --- | --- |
| `enrich_smb_domain` | `POST /v1/enrich/domain` | Falls back to `POST /v1/demo/enrich` when no API key is set and appends the Polar upgrade URL. |
| `get_company_hiring_signals` | `POST /v1/signals/hiring` | Returns setup instructions when `SIGNALFOUNDRY_API_KEY` is missing. |
| `monitor_saas_pricing` | `POST /v1/monitor/pricing` | Requires an API key. |
| `audit_ai_search_readiness` | `POST /v1/audit/ai-readiness` | Requires an API key. Accepts `url` or `urls` (max 10). |
| `check_api_credit_usage` | `GET /v1/account/usage` | Requires an API key. |

## Claude Desktop

Add this to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "your_polar_license_key"
      }
    }
  }
}
```

## Cursor

Add this to `~/.cursor/mcp.json` or to `.cursor/mcp.json` in your project:

```json
{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "your_polar_license_key"
      }
    }
  }
}
```

## Windsurf

Add this to `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "your_polar_license_key"
      }
    }
  }
}
```

## VS Code

Add this to `.vscode/mcp.json` in your workspace:

```json
{
  "servers": {
    "signalfoundry": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "your_polar_license_key"
      }
    }
  }
}
```

To configure it globally instead, add the same `servers` object under the `"mcp"` key in your VS Code `settings.json`.

## OpenCode

Add this to `opencode.json` in your project or to `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "signalfoundry": {
      "type": "local",
      "command": ["npx", "-y", "signalfoundry-mcp"],
      "enabled": true,
      "environment": {
        "SIGNALFOUNDRY_API_KEY": "your_polar_license_key"
      }
    }
  }
}
```

## Free Demo Mode

You can omit `SIGNALFOUNDRY_API_KEY` to try `enrich_smb_domain` against the rate-limited demo endpoint. The response includes a note with the remaining free quota and the Polar upgrade URL. The other tools return setup instructions until an API key is configured.

## Custom API Deployment

Set `SIGNALFOUNDRY_API_URL` to point the server at your own SignalFoundry API deployment:

```json
{
  "mcpServers": {
    "signalfoundry": {
      "command": "npx",
      "args": ["-y", "signalfoundry-mcp"],
      "env": {
        "SIGNALFOUNDRY_API_KEY": "your_polar_license_key",
        "SIGNALFOUNDRY_API_URL": "https://your-worker.workers.dev"
      }
    }
  }
}
```

## Build From Source

```bash
npm install
npm run build
node dist/index.js
```
