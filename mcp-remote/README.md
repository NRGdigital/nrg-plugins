# Pearl Observer Remote MCP Server (`mcp.pearl.observer`)

Zero-dependency Node.js 24+ TypeScript Streamable HTTP MCP server (`POST /mcp`, supporting MCP `2026-07-28` stateless `server/discover` and `2025-11-25` `initialize`) backed by `https://api.pearl.observer`.

## Exposed Read-Only MCP Tools (11)

All 11 tools declare `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: true` and return universal `https://pearl.observer/...` deep links.

| Tool | Backed Endpoint(s) | MCP App UI |
| --- | --- | --- |
| `get_network_overview` | `/api/state`, `/api/mining/summary`, `/api/supply/summary` | `ui://pearl-observer/explorer-overview.html` |
| `get_mempool_status` | `/api/state` | — |
| `get_recent_pearls` | `/api/state`, `/api/pearls/{height}` | `ui://pearl-observer/explorer-overview.html` |
| `get_pearl_details` | `/api/pearl/{id}` | — |
| `get_transaction` | `/api/tx/{txid}`, `/api/state` | — |
| `get_address_info` | `/api/address/{address}` | — |
| `get_mining_stats` | `/api/mining/summary`, `/api/mining/pools`, `/api/mining/difficulty-history`, `/api/pool/{id}` | — |
| `get_pool_details` | `/api/pool/{id}` | — |
| `get_supply_and_holders` | `/api/supply/summary`, `/tiers`, `/holders`, `/emission` | — |
| `get_benchmarks` | `/v1/audits/leaderboard`, `/v1/audits/{id}` | `ui://pearl-observer/leaderboard.html` |
| `search_pearl_explorer` | `/api/search/{hash}`, `/api/pearl`, `/api/tx`, `/api/address`, `/api/mining/pools` | — |

## Run & Test

```sh
node --test server.test.ts
PORT=3335 PEARL_API_BASE=https://api.pearl.observer node server.ts
```

## Docker & Systemd Deployment

```sh
docker build -t pearl-observer-mcp .
docker run -d --name pearl-observer-mcp -p 127.0.0.1:3335:3335 \
  -e PEARL_API_BASE=https://api.pearl.observer pearl-observer-mcp
```

For systemd, install **both** `server.ts` and `ui-apps.ts` into `/opt/pearl-observer-mcp/`:

```sh
sudo install -d /opt/pearl-observer-mcp
sudo install -m 644 server.ts ui-apps.ts /opt/pearl-observer-mcp/
sudo install -m 644 pearl-observer-mcp.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now pearl-observer-mcp
```
