---
name: pearl-mining-audit
description: Launch pearl-pool-proxy, run live Stratum V1 audits on GPU miners, eliminate stale/duplicate pool penalties, reconcile 3-way hashrate, detect hidden devfee socket bypasses, track won pearls, and compare against /benchmarks.
---

# Pearl Mining Audit Playbook (`pearl-observer-local` + `pearl-observer-remote`)

## Audit Procedure

1. **Launch `pearl-pool-proxy`** before starting or re-pointing the miner:
   ```sh
   ./pearl-pool-proxy --listen 0.0.0.0:3333 --upstream stratum+tcp://prl.gpupool.org:3336 --wallet <EXPECTED_PRL_WALLET> --bzminer-url http://127.0.0.1:4014
   ```
   - Binary SHA-256 is auto-attested from the running miner PID on Windows/Linux (or pass `--miner-bin <path>` explicitly).
   - Default BzMiner Pearl `advertised_devfee_pct` is `1.0%`.
   - Point miner at `stratum+tcp://127.0.0.1:3333` with HTTP API on `127.0.0.1:4014`.
2. **Inspect Live Audit (`get_live_audit`)**:
   - Verify `active_mining_sec > 0` (exact denominator for `proxy_verified_hs`, `diff_per_sec`, `bypass_pct`, excluding idle pre-connect time).
   - Check `stratum.shares_accepted`, `shares_dropped_stale_local`, `shares_dropped_duplicate_local`, `ack_rtt_ms` (`min/avg/max/p95`), `wallet_switch_alerts`, `timeseries[]`, and `pearls_won[]`.
   - Compare 3-way hashrate: `hashrate_reconciliation.proxy_verified_hs` vs `miner_reported_hs` (`miner_vs_proxy_ratio`, `miner_inflation_pct`) vs optional `pool_reported_hs`.
3. **Inspect DevFee Socket Bypass (`check_devfee_bypass`)**:
   - Call with `{"scan_now": true}` to audit non-local outbound sockets from the miner process (e.g. `:1200`, `:443`, `:3333`) and compare `bypass_pct` against `miner.advertised_devfee_pct`.
4. **Persist & Submit Receipt (`submit_audit_receipt`)**:
   - Use `{"dry_run": true}` to write canonical `audit_receipt_<id>.json` locally, or `{"dry_run": false}` to POST to `https://api.pearl.observer/v1/audits`.
5. **Compare on `/benchmarks`**:
   - Call `pearl-observer-remote` -> `get_benchmarks` to compare the audited pool & miner against verified Pool Scores and Miner Software Scores.

## Required Presentation

Always output:
- A concise Markdown audit table (Pool, Miner + Version + SHA-256 prefix, Active Time, Proxy vs Miner Hashrate & Ratio, Avg/P95 RTT, Local Stale/Dup Drops, Bypass % + Destinations, Won Pearls).
- Compact text bars for 3-way hashrate parity and an ASCII sparkline over `timeseries[].avg_rtt_ms`.
- Clickable Markdown links from `links`: `[Pool on /mining](<links.pool_mining_url>)`, `[Wallet](<links.wallet_url>)`, `[Benchmarks](<links.benchmarks_url>)`, and `[Pearl #<h>](<pearl_url>)` for every won pearl.
