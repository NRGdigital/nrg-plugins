---
name: pearl-observer
description: Master Pearl Observer skill combining live Pearl (PRL) blockchain exploration (network compute, mempool, pearls, txs, addresses, holders, FP8, halving, pool shares) and baseline-gated autonomous Stratum V1 GPU mining audits via Pearl Pool Proxy.
---

# Pearl Observer — Explorer & Mining Audit Playbook

Use this plugin via two Streamable HTTP MCP endpoints:
- **`pearl-observer-remote`** (`https://mcp.pearl.observer/mcp`): 10 read-only explorer & benchmark tools + 2 MCP App UI views (`explorer-overview.html`, `leaderboard.html`).
- **`pearl-observer-local`** (`http://127.0.0.1:3334/mcp`): local `pearl-pool-proxy` auditing (`check_audit_status`, widget-free `get_live_audit` alias, baseline-gated `get_audit_report` + `live-audit.html` MCP App, `check_devfee_bypass`, `submit_audit_receipt`).

For focused playbooks, see sibling skills `pearl-explorer` (chain lookups) and `pearl-mining-audit` (rig audits).

## Mandatory Output & Baseline Rules

1. **Audit baseline gating**: When auditing a rig, ALWAYS call `check_audit_status` first. If `verdict.baseline_ready == false`, DO NOT call `get_audit_report` and DO NOT render the chart yet (unless explicitly requested). Confirm proxy/rig health, cite `proxy_value_saved` and devfee status, explain short-window share-luck variance calmly, note the 20-minute / 15-share baseline plan, and offer to schedule a follow-up check (or say when to check back).
2. **Clean Markdown tables (NO Unicode block bars)**: Use clean text, ratio, and percentage columns in Markdown tables. Never place `█`/`░` block bars inside Markdown tables.
3. **Always show dev-fee endpoints**: Whenever dev-fee traffic is observed or queried, list every outbound stratum endpoint (`IP:port`, duration, `% active`, and verified vs unverified status) and compare against `get_benchmarks`.
4. **Clickable Markdown links** from every response's `links` object — NEVER drop URLs:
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
| Pool Scores, Miner Scores, devfee endpoints consensus, or `audit_id` | `pearl-observer-remote` -> `get_benchmarks` |
| Unknown height / hash / TXID / address / pool slug | `pearl-observer-remote` -> `search_pearl_explorer` |
| Check proxy/rig health & baseline progress (no chart widget) | `pearl-observer-local` -> `check_audit_status` |
| Full audit report, Poisson verdict & dashboard (after baseline) | `pearl-observer-local` -> `get_audit_report` |
| Check hidden devfee / skimming outbound sockets | `pearl-observer-local` -> `check_devfee_bypass` |
| Save local `audit_receipt_<id>.json` & POST signed receipt | `pearl-observer-local` -> `submit_audit_receipt` |
