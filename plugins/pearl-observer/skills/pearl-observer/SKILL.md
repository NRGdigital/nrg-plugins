---
name: pearl-observer
description: Master Pearl Observer skill combining live Pearl (PRL) blockchain exploration (network compute, mempool, pearls, txs, addresses, holders, pool landing pages) and baseline-gated autonomous Stratum V1 GPU mining audits via Pearl Pool Proxy.
---

# Pearl Observer — Explorer & Mining Audit Playbook

Use this plugin via two Streamable HTTP MCP endpoints:
- **`pearl-observer-remote`** (`https://mcp.pearl.observer/mcp`): 12 read-only explorer & benchmark tools (including `get_pool_details` and `get_gpu_benchmarks`) + 2 MCP App UI views (`explorer-overview.html`, `leaderboard.html`).
- **`pearl-observer-local`** (`http://127.0.0.1:3334/mcp`): local `pearl-pool-proxy` v1.3.0 auditing in `rig` or `server` mode (`check_audit_status`, widget-free `get_live_audit` alias, baseline-gated `get_audit_report` + `live-audit.html` MCP App with `setup_mode`, `workers[]`, and share-calibrated `gpus[]`, `check_devfee_bypass`, `submit_audit_receipt`).

For focused playbooks, see sibling skills `pearl-explorer` (chain lookups) and `pearl-mining-audit` (rig audits).

## Mandatory Output & Baseline Rules

1. **Process visibility & no silent kills**: Never silently kill, stop, restart, or background an already-visible miner or `pearl-pool-proxy` window without asking the user first. Launch new proxy or miner sessions in visible console windows on Windows via `Start-Process` unless the user explicitly requests headless/background mode.
2. **Setup mode detection, baseline gating & consent to publish**: On new audit setups, ask whether the user is deploying `rig` mode (home miner) or `server` mode (LAN farm gateway). When inspecting a running proxy, ALWAYS call `check_audit_status` first and detect `setup_mode`, `workers[]`, `gpus[]`, and `warnings[]`. Whenever `gpus[]` is populated, compare each GPU against `get_gpu_benchmarks`. If `verdict.baseline_ready == false`, DO NOT call `get_audit_report` and DO NOT render the chart yet (unless explicitly requested). Once baseline completes, present the full report via `get_audit_report` first and explicitly ask the user for permission before calling `submit_audit_receipt` (`{"dry_run": false}`) to publish to `https://pearl.observer/benchmarks` (`pearl-pool-proxy` defaults to local-only mode).
3. **Socket-time devfee clarity**: Always state that devfee bypass is measured in **socket time (not hashrate)**. When `active_mining_sec < 3600` (`preliminary_hourly_slice`), note that miners like BzMiner pay 1% as an upfront ~36s hourly time debt, so a single slice inside a 20m test naturally reads ~3% until amortized over 60+ minutes.
4. **Clean Markdown tables (NO Unicode block bars)**: Use clean text, ratio, and percentage columns in Markdown tables. Never place `█`/`░` block bars inside Markdown tables.
5. **Always show dev-fee endpoints**: Whenever dev-fee traffic is observed or queried, list every outbound stratum endpoint (`IP:port`, duration, `% socket time`, and verified vs unverified status) and compare against `get_benchmarks`.
6. **Clickable Markdown links** from every response's `links` object — NEVER drop URLs:
   - Pearls: `[#153500](https://pearl.observer/pearl/153500)` (or `[~153501](https://pearl.observer/pearl/~153501)` for projected mempool pearls)
   - Dedicated Pool Pages: `[GPUpool](https://pearl.observer/pool/gpupool)` (from `pool_url`, with `/mining?pool=gpupool` rankings fallback)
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
| Dedicated pool landing stats, dominance, daily history, pearls won | `pearl-observer-remote` -> `get_pool_details` |
| Emission curve, tiers, Top 100 PRL holders | `pearl-observer-remote` -> `get_supply_and_holders` |
| Pool Scores, Miner Scores, devfee endpoints consensus, or `audit_id` | `pearl-observer-remote` -> `get_benchmarks` |
| Share-calibrated GPU TH/s Index (medians, P25-P75, TH/W, top miners) | `pearl-observer-remote` -> `get_gpu_benchmarks` |
| Unknown height / hash / TXID / address / pool slug | `pearl-observer-remote` -> `search_pearl_explorer` |
| Check proxy/rig health & baseline progress (no chart widget) | `pearl-observer-local` -> `check_audit_status` |
| Full audit report, Poisson verdict & dashboard (after baseline) | `pearl-observer-local` -> `get_audit_report` |
| Check hidden devfee / skimming outbound sockets | `pearl-observer-local` -> `check_devfee_bypass` |
| Save local `audit_receipt_<id>.json` & POST signed receipt | `pearl-observer-local` -> `submit_audit_receipt` |
