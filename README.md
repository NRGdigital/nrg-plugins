# NRG Digital Plugin Marketplace (`nrg-plugins`)

Official Google Antigravity and OpenAI Codex plugin marketplace maintained by **NRG Digital**.

## Registered Plugins

| Plugin | Path | Description |
| --- | --- | --- |
| **Pearl Observer** (`pearl-observer` v1.3.1) | [`./plugins/pearl-observer`](./plugins/pearl-observer) | Full Pearl (PRL) mainnet explorer (12 read-only MCP tools + 2 MCP App dashboards via `pearl-observer-remote`, including `get_gpu_benchmarks`) and baseline-gated autonomous GPU mining auditing in `rig` or `server` mode via `pearl-pool-proxy` v1.3.1 (`pearl-observer-local` + `check_audit_status` / `get_audit_report` MCP App). |
| **NRG Rune Minter** (`nrg-rune-minter` v0.1.0) | [`./plugins/nrg-rune-minter`](./plugins/nrg-rune-minter) | Dual Antigravity + Codex bundle for `UNCOMMON•GOODS` (`1:0`) `125 vB` (`15-sat`) batch minting via Bitcoin Core RPC (`Mode 1`): verified Linux/WSL installation (`install-minter`), worker UTXO sizing (`600 + 360 * W` sats) & Patience Guide (`ops-report`), self-contained `AGENTS.md` guardrails, and `PreToolUse` secret-guard hook (`scripts/block-secrets.py`). Local `stdio` MCP support arrives in `v0.2.0`. |

## Repository Structure

```text
.
├── .agents/
│   └── plugins/
│       └── marketplace.json                   # Codex marketplace registry ("NRG Digital")
├── plugins/
│   ├── pearl-observer/
│   │   ├── .codex-plugin/
│   │   │   └── plugin.json                    # Pearl Observer plugin manifest
│   │   ├── .mcp.json                          # pearl-observer-local + pearl-observer-remote MCP endpoints
│   │   ├── assets/
│   │   │   └── icon.svg                       # Monochrome + rose Pearl Observer emblem
│   │   └── skills/
│   │       ├── pearl-observer/SKILL.md        # Master Explorer + Mining Audit routing & formatting guide
│   │       ├── pearl-explorer/SKILL.md        # Pearl mainnet explorer lookup playbook
│   │       └── pearl-mining-audit/SKILL.md    # Autonomous pearl-pool-proxy audit playbook
│   └── nrg-rune-minter/
│       ├── plugin.json                        # Antigravity native plugin manifest (v0.1.0)
│       ├── .codex-plugin/
│       │   └── plugin.json                    # Codex plugin manifest (v0.1.0)
│       ├── hooks.json                         # Antigravity PreToolUse secret guard
│       ├── hooks/hooks.json                   # Codex PreToolUse secret guard
│       ├── assets/
│       │   └── icon.svg                       # NRG orange/dark geometric Rune emblem
│       ├── rules/
│       │   └── AGENTS.md                      # Self-contained custody, protocol & vault-sweep rules
│       ├── scripts/
│       │   └── block-secrets.py               # Deterministic PreToolUse secret guard
│       ├── skills/
│       │   ├── install-minter/SKILL.md        # Linux/WSL verified install & 615-sat smoke test
│       │   └── ops-report/SKILL.md            # Worker sizing (600 + 360*W), Patience Guide & sweep safety
│       └── README.md                          # Antigravity & Codex install + hook verification guide
└── mcp-remote/
    ├── server.ts                              # Zero-dep Node 24 Streamable HTTP MCP server (2026-07-28 + 2025-11-25)
    ├── ui-apps.ts                             # Zero-CDN monochrome + rose MCP App HTML/SVG views
    ├── server.test.ts                         # Automated node:test suite covering all 11 tools + UI apps
    ├── Dockerfile                             # Container image
    ├── pearl-observer-mcp.service             # Hardened systemd unit
    └── README.md
```

## Links

- **Pearl Observer**: https://pearl.observer
- **Pearl Benchmarks**: https://pearl.observer/benchmarks
- **Pearl Pool Proxy**: https://github.com/NRGdigital/pearl-pool-proxy
- **NRG Rune Minter**: https://github.com/NRGdigital/nrg-rune-minter (https://nrg.monster)
- **Marketplace Repo**: https://github.com/NRGdigital/nrg-plugins
