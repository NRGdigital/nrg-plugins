---
name: pearl-observer
description: Master Pearl Observer skill combining live Pearl (PRL) blockchain exploration (network compute, mempool, pearls, txs, addresses, holders, FP8, halving, pool shares) and autonomous Stratum V1 GPU mining audits via Pearl Pool Proxy.
---

# Pearl Observer — Explorer & Mining Audit Playbook

Use this plugin via two Streamable HTTP MCP endpoints:
- **`pearl-observer-remote`** (`https://mcp.pearl.observer/mcp`): 10 read-only explorer & benchmark tools + 2 MCP App UI views (`explorer-overview.html`, `leaderboard.html`).
- **`pearl-observer-local`** (`http://127.0.0.1:3334/mcp`): local `pearl-pool-proxy` auditing (`get_live_audit` + `live-audit.html` MCP App, `check_devfee_bypass`, `submit_audit_receipt`).

For focused playbooks, see sibling skills `pearl-explorer` (chain lookups) and `pearl-mining-audit` (rig audits).

## Mandatory Output Formatting (Codex & Text-First Agents)

Always render responses so users can scan numbers and click straight to `pearl.observer` in one glance:
1. **Clean Markdown tables** for metrics, pool rankings, pearl lists, tx inputs/outputs, and audit scores.
2. **Compact text bar / sparkline summaries** when summarizing hashrate parity, share rates, RTT series, or pool shares (e.g. `████████░░ 80.0%` or `▁▂▃▅▆▇`).
3. **Clickable Markdown links** from every response's `links` object — NEVER drop URLs:
   - Pearls: `[#153500](https://pearl.observer/pearl/153500)` (or `[~153501](https://pearl.observer/pearl/~153501)` for projected mempool pearls)
   - Pools: `[GPUpool](https://pearl.observer/mining?pool=gpupool)`
   - Transactions: `[<short-txid>](https://pearl.observer/tx/<txid>)`
   - Wallets: `[<short-addr>](https://pearl.observer/address/<prl1...>)`
   - Benchmarks: `[Pearl Observer Benchmarks](https://pearl.observer/benchmarks)`

## Tool Routing Quick Reference

| User intent | MCP server & tool |
| --- | --- |
| Network compute, cadence, supply, mempool snapshot | `pearl-observer-remote` -> `get_network_overview` |
| Next projected pearl (`~height`), fee tiers, pending txs | `pearl-observer-remote` -> `get_mempool_status` |
| Latest confirmed pearls + 100-pearl activity series | `pearl-observer-remote` -> `get_recent_pearls` |
| Inspect pearl `#height` / hash / proof commitment | `pearl-observer-remote` -> `get_pearl_details` |
| Inspect TXID inputs, outputs, fee `PRL/kB`, confirmations | `pearl-observer-remote` -> `get_transaction` |
| Inspect `prl1...` balance, payouts, history | `pearl-observer-remote` -> `get_address_info` |
| Pool rankings, difficulty history, halving, FP8 readiness | `pearl-observer-remote` -> `get_mining_stats` |
| Emission curve, tiers, Top 100 PRL holders | `pearl-observer-remote` -> `get_supply_and_holders` |
| Pool Scores, Miner Scores, or specific `audit_id` receipt | `pearl-observer-remote` -> `get_benchmarks` |
| Unknown height / hash / TXID / address / pool slug | `pearl-observer-remote` -> `search_pearl_explorer` |
| Live rig hashrate, RTT, stale drops, won pearls, timeseries | `pearl-observer-local` -> `get_live_audit` |
| Check hidden devfee / skimming outbound sockets | `pearl-observer-local` -> `check_devfee_bypass` |
| Save local `audit_receipt_<id>.json` & POST signed receipt | `pearl-observer-local` -> `submit_audit_receipt` |
