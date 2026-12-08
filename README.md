# NRG Digital Plugin Marketplace (`nrg-plugins`)

Official Codex plugin marketplace maintained by **NRG Digital**.

## Registered Plugins

| Plugin | Path | Description |
| --- | --- | --- |
| **Pearl Observer** (`pearl-observer` v1.3.1) | [`./plugins/pearl-observer`](./plugins/pearl-observer) | Full Pearl (PRL) mainnet explorer (12 read-only MCP tools + 2 MCP App dashboards via `pearl-observer-remote`, including `get_gpu_benchmarks`) and baseline-gated autonomous GPU mining auditing in `rig` or `server` mode via `pearl-pool-proxy` v1.3.1 (`pearl-observer-local` + `check_audit_status` / `get_audit_report` MCP App). |

## Repository Structure

```text
.
â”œâ”€â”€ .agents/
â”‚   â””â”€â”€ plugins/
â”‚       â””â”€â”€ marketplace.json                   # Codex marketplace registry ("NRG Digital")
â”œâ”€â”€ plugins/
â”‚   â””â”€â”€ pearl-observer/
â”‚       â”œâ”€â”€ .codex-plugin/
â”‚       â”‚   â””â”€â”€ plugin.json                    # Pearl Observer plugin manifest
â”‚       â”œâ”€â”€ .mcp.json                          # pearl-observer-local + pearl-observer-remote MCP endpoints
â”‚       â”œâ”€â”€ assets/
â”‚       â”‚   â””â”€â”€ icon.svg                       # Monochrome + rose Pearl Observer emblem
â”‚       â””â”€â”€ skills/
â”‚           â”œâ”€â”€ pearl-observer/SKILL.md        # Master Explorer + Mining Audit routing & formatting guide
â”‚           â”œâ”€â”€ pearl-explorer/SKILL.md        # Pearl mainnet explorer lookup playbook
â”‚           â””â”€â”€ pearl-mining-audit/SKILL.md    # Autonomous pearl-pool-proxy audit playbook
â””â”€â”€ mcp-remote/
    â”œâ”€â”€ server.ts                              # Zero-dep Node 24 Streamable HTTP MCP server (2026-07-28 + 2025-11-25)
    â”œâ”€â”€ ui-apps.ts                             # Zero-CDN monochrome + rose MCP App HTML/SVG views
    â”œâ”€â”€ server.test.ts                         # Automated node:test suite covering all 11 tools + UI apps
    â”œâ”€â”€ Dockerfile                             # Container image
    â”œâ”€â”€ pearl-observer-mcp.service             # Hardened systemd unit
    â””â”€â”€ README.md
```

## Links

- **Pearl Observer**: https://pearl.observer
- **Pearl Benchmarks**: https://pearl.observer/benchmarks
- **Pearl Pool Proxy**: https://github.com/NRGdigital/pearl-pool-proxy
- **Marketplace Repo**: https://github.com/NRGdigital/nrg-plugins
