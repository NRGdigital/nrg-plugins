# NRG Digital Plugin Marketplace (`nrg-plugins`)

Official Codex plugin marketplace maintained by **NRG Digital**.

## Registered Plugins

| Plugin | Path | Description |
| --- | --- | --- |
| **Pearl Observer** (`pearl-observer`) | [`./plugins/pearl-observer`](./plugins/pearl-observer) | Autonomous Pearl (PRL) mining pool & miner auditing via `pearl-pool-proxy` (`pearl-observer-local`) and live Pearl Observer benchmarks (`pearl-observer-remote`). |

## Repository Structure

```text
.
├── .agents/
│   └── plugins/
│       └── marketplace.json               # Codex marketplace registry ("NRG Digital")
├── plugins/
│   └── pearl-observer/
│       ├── .codex-plugin/
│       │   └── plugin.json                # Pearl Observer plugin manifest
│       ├── .mcp.json                      # pearl-observer-local + pearl-observer-remote MCP endpoints
│       ├── assets/
│       │   └── icon.svg                   # Monochrome + rose Pearl Observer emblem
│       └── skills/
│           └── pearl-observer/
│               └── SKILL.md               # Autonomous auditing & 3-way reconciliation playbook
└── mcp-remote/
    ├── server.ts                          # Zero-dep Node 24 Streamable HTTP MCP server for mcp.pearl.observer
    ├── server.test.ts                     # Automated node:test suite
    ├── Dockerfile                         # Container image
    ├── pearl-observer-mcp.service         # Hardened systemd unit
    └── README.md
```

## Links

- **Pearl Observer**: https://pearl.observer
- **Pearl Pool Proxy**: https://github.com/NRGdigital/pearl-pool-proxy
- **Marketplace Repo**: https://github.com/NRGdigital/nrg-plugins
