# GPU Pool Proxy Plugin (`gpu-pool-proxy` v1.0.0)

Dual **Google Antigravity + OpenAI Codex** plugin for **GPU Pool Proxy** ([`NRGdigital/gpu-pool-proxy`](https://github.com/NRGdigital/gpu-pool-proxy) · [GPUPool Benchmarks](https://gpupool.org/benchmarks/)). Installs cleanly alongside `pearl-observer` without overriding it.

## Capabilities
- Multi-algorithm Stratum V1 & EthProxy (`RVN`, `XNA`, `PRL`, `QUANTUS`, `QTC`, `EPIC`, `ZANO`, `NOID`, `XTM`, `ERG`, `ETC`, `KAS`, `ALPH`, generic)
- Live weighted **Pool Hashrate Splitting** with per-pool wallet rewriting and automatic failover (LAN Web UI + MCP `set_pool_split`)
- **Share Saving** diagnostics for high-latency 4G/cellular/satellite connections (`estimated_bytes_saved` + rejects prevented)
- **DevFee Socket Watchdog** (socket time, not hashrate) & miner binary SHA-256 attestation
- **LAN Web Dashboard** at `http://<lan-ip>:3334/`
- **Upfront Notice**: `gpu-pool-proxy` defaults to submitting anonymized benchmark/devfee samples after an initial **30-minute / 20-share baseline**, then hourly (`--no-report` to opt out). The 1% dev donation toggle is **OFF by default**.

## Quick Install

1. Download the verified binary from [GitHub Releases](https://github.com/NRGdigital/gpu-pool-proxy/releases) or follow the 60-second Windows / Linux / MiniPC farm guide at [gpupool.org/benchmarks/proxy](https://gpupool.org/benchmarks/proxy).
2. Enable the `gpu-pool-proxy` plugin from the `nrg-plugins` marketplace in Antigravity or Codex (`gpu-pool-proxy-local` connects to `http://127.0.0.1:3334/mcp`).
3. **Coexistence with `pearl-pool-proxy`**: If `pearl-pool-proxy` is already bound to `:3333` / `:3334`, run `gpu-pool-proxy` on distinct ports (e.g. `--listen 0.0.0.0:4333 --api-listen 0.0.0.0:4334`).
