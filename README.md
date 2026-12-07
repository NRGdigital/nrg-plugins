# NRG Digital Plugin Marketplace (`nrg-plugins`)

Official Codex plugin marketplace maintained by **NRG Digital**.

## Registered Plugins

| Plugin | Path | Description |
| --- | --- | --- |
| **Pearl Observer** (`pearl-observer` v1.3.0) | [`./plugins/pearl-observer`](./plugins/pearl-observer) | Full Pearl (PRL) mainnet explorer (12 read-only MCP tools + 2 MCP App dashboards via `pearl-observer-remote`, including `get_gpu_benchmarks`) and baseline-gated autonomous GPU mining auditing in `rig` or `server` mode via `pearl-pool-proxy` v1.3.0 (`pearl-observer-local` + `check_audit_status` / `get_audit_report` MCP App). |

## Repository Structure

```text
.
├── .agents/
│   └── plugins/
│       └── marketplace.json                   # Codex marketplace registry ("NRG Digital")
├── plugins/
│   └── pearl-observer/
│       ├── .codex-plugin/
│       │   └── plugin.json                    # Pearl Observer plugin manifest
│       ├── .mcp.json                          # pearl-observer-local + pearl-observer-remote MCP endpoints
│       ├── assets/
│       │   └── icon.svg                       # Monochrome + rose Pearl Observer emblem
│       └── skills/
│           ├── pearl-observer/SKILL.md        # Master Explorer + Mining Audit routing & formatting guide
│           ├── pearl-explorer/SKILL.md        # Pearl mainnet explorer lookup playbook
│           └── pearl-mining-audit/SKILL.md    # Autonomous pearl-pool-proxy audit playbook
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
- **Marketplace Repo**: https://github.com/NRGdigital/nrg-plugins
