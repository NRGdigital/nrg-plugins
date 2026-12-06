# Pearl Observer Remote MCP Server (`mcp.pearl.observer`)

Zero-dependency Node.js 24+ TypeScript Streamable HTTP MCP server (`POST /mcp`) backed by `https://api.pearl.observer`.

## Exposed MCP Tools

| Tool | Upstream Endpoint(s) | Purpose |
| --- | --- | --- |
| `get_pool_leaderboard` | `GET /v1/audits/leaderboard` | Ranked Pool Scores (Payout Honesty, Job Speed, Stability, Transparency) |
| `get_miner_leaderboard` | `GET /v1/audits/leaderboard` | Ranked Miner Software Scores (DevFee Honesty, Hashrate Honesty, Job-Switch Efficiency) |
| `get_audit_receipt` | `GET /v1/audits/{receipt_id}` | Retrieve a submitted `pearl.audit.v1` receipt and its on-chain verification status |
| `get_network_overview` | `GET /api/state`, `/api/mining/summary`, `/api/supply/summary` | Live Pearl mainnet height, compute, mempool, rewards, and supply summary |

## Run Locally (Node 24+)

```sh
PORT=3335 PEARL_API_BASE=https://api.pearl.observer node server.ts
```

## Run Tests

```sh
node --test server.test.ts
```

## Docker Deployment

```sh
docker build -t pearl-observer-mcp .
docker run -d --name pearl-observer-mcp -p 127.0.0.1:3335:3335 \
  -e PEARL_API_BASE=https://api.pearl.observer pearl-observer-mcp
```

## Systemd Deployment

```sh
sudo install -d /opt/pearl-observer-mcp
sudo install -m 644 server.ts /opt/pearl-observer-mcp/
sudo install -m 644 pearl-observer-mcp.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now pearl-observer-mcp
```

Front `127.0.0.1:3335` with TLS (Nginx / Caddy / Cloudflare Tunnel) for `https://mcp.pearl.observer/mcp`.
