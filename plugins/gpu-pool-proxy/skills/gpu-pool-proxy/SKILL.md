---
name: gpu-pool-proxy
description: Launch and manage multi-algorithm GPU Pool Proxy (RVN, XNA, PRL, QUANTUS, QTC, EPIC, ZANO, NOID, XTM, ERG, ETC, KAS, ALPH), configure live pool hashrate splitting, monitor high-latency 4G/satellite share savings, audit devfee sockets, and access the LAN Web UI without overriding Pearl Pool Proxy.
---

# GPU Pool Proxy Playbook (`gpu-pool-proxy-local`)

This plugin connects to `gpu-pool-proxy` at `http://127.0.0.1:3334/mcp` (sibling to `pearl-observer` — it does **not** override `pearl-pool-proxy`).

## Safety, Transparency & Consent Rules

1. **Upfront Hourly Telemetry Disclosure**: Always inform the user upfront that `gpu-pool-proxy` **automatically submits anonymized `gpupool.audit.v1` benchmark, share-saving, latency, and devfee audit samples after an initial 30-minute / 20-share baseline, reporting fresh samples every hour after that** to `https://benchmarks-api.gpupool.org/v1/audits` while mining is running (no raw wallet addresses or local LAN IPs are published). Mention that passing `--no-report` opts out.
2. **Visible Console Windows & No Silent Kills**: On Windows, launch new `gpu-pool-proxy.exe` instances in a visible console via `Start-Process`. Never silently kill or background an already-visible miner or proxy window.
3. **1% Opt-In Donation is OFF by Default**: Remind users the 1% (36s/hr) dev donation button in the LAN Web UI is strictly OFF by default and never enabled unless they explicitly turn it on.
4. **Side-by-Side Coexistence with `pearl-pool-proxy`**: If `pearl-pool-proxy` is already bound to `:3333`/`:3334`, pass distinct ports to `gpu-pool-proxy` (e.g., `--listen 0.0.0.0:4333 --api-listen 0.0.0.0:4334`).
5. **No Pool Payout Scoring**: `gpu-pool-proxy` reports pool-side latency (`ack_rtt_ms` avg/p95/max) and accepts/rejects only — never fabricate payout scores.

## Common Workflows

- **Zero-config start**: `Start-Process -FilePath ".\gpu-pool-proxy.exe"` (listens `0.0.0.0:3333` -> `rvn.gpupool.org:3333`, LAN Web UI on `http://<lan-ip>:3334/`).
- **Live Pool Hashrate Split**: Call `get_pool_split` to inspect current routes, or `set_pool_split` to change weights, failover pools, or per-pool wallet overrides without restarting miners. Users can also drag sliders directly in the LAN Web UI (`http://<lan-ip>:3334/`).
- **High-Latency 4G/Satellite Share Savings**: Call `check_proxy_status` and highlight `share_savings.total_shares_saved`, `stales_dropped_local`, `duplicates_dropped_local`, `estimated_bytes_saved`, and `high_latency_link` (`p95_rtt_ms >= 150 ms`).
- **Connected Workers & GPUs**: Call `list_workers` or `get_benchmark_report` (links `ui://gpupool-proxy/live-dashboard.html`).
- **DevFee Socket Check**: Call `check_devfee_bypass` to list outbound TCP sockets bypassing the proxy, clearly noting bypass % is measured in **socket time (not hashrate)**.
- **MiniPC / NUC Multi-Coin Farm Setup**: Use `--mode server --routes-file /etc/gpupool-proxy/proxy-routes.json` and point rigs at `stratum+tcp://<nuc-lan-ip>:<port>` (never name config files `config.json`).
- **Benchmarks, Releases & Guides**: Link users to [GPUPool Benchmarks](https://gpupool.org/benchmarks/), [Install Guide & FAQ](https://gpupool.org/benchmarks/proxy), and [GitHub Releases](https://github.com/NRGdigital/gpu-pool-proxy/releases).
