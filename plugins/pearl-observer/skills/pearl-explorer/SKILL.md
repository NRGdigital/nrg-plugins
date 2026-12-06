---
name: pearl-explorer
description: Query live Pearl (PRL) mainnet state, mempool queue, confirmed pearls, transactions, prl1 addresses, Top 100 holders, pool share rankings, halving countdown, and FP8 readiness via pearl-observer-remote.
---

# Pearl Explorer Playbook (`pearl-observer-remote`)

All 10 explorer tools are read-only (`readOnlyHint: true`) and return canonical `https://pearl.observer/...` URLs inside `links`.

## Workflows

1. **Chain & Mempool Health**:
   - Call `get_network_overview` for compute (`EH/s` + 24h delta), difficulty, 100-pearl cadence vs `194s` target, issued supply (`M / 2.1B PRL`, `%`, subsidy), and mempool summary.
   - Call `get_mempool_status` for next projected pearl (`~height`, ETA, tx count, kB, PRL out), fee tiers, and pending transactions.
2. **Pearls, TXs & Addresses**:
   - Use `search_pearl_explorer` when the query type is ambiguous (height, 64-hex pearl hash, 64-hex TXID, `prl1...` address, or pool slug).
   - Use `get_recent_pearls`, `get_pearl_details`, `get_transaction`, or `get_address_info` directly when the type is known.
3. **Mining, Halving & FP8 Readiness**:
   - Call `get_mining_stats` (`period: "1w" | "1m" | "1y"`) for 24h/1w pool rankings (linking every pool to `/mining?pool=<slug>`), difficulty history, next subsidy halving milestone, and FP8 status (currently unscheduled under V3 certificate rules).
4. **Supply & Top Holders**:
   - Call `get_supply_and_holders` (`top_holders_limit: 1..100`) for emission curve, balance tiers, and Top 100 PRL holder addresses.

## Required Presentation

- Present tabular results in clean Markdown tables with explicit numeric and percentage columns (e.g. `Pool | Pearls | Share % | Hashrate`), never mixed `█`/`░` block bars in tables.
- Keep trend summaries concise with numeric min/avg/max deltas or inline percentages.
- Hyperlink every `#height` (`/pearl/<h>`), `TXID` (`/tx/<id>`), `prl1...` address (`/address/<addr>`), pool (`/mining?pool=<slug>`), and `/benchmarks`.
