---
name: pearl-mining-audit
description: Launch pearl-pool-proxy, monitor Stratum V1 audits on GPU miners with baseline gating and Poisson luck verdicts, protect rigs from stale/duplicate rejects, audit socket-time devfee endpoints, and compare against /benchmarks.
---

# Pearl Mining Audit Playbook (`pearl-observer-local` + `pearl-observer-remote`)

## Process Safety & Explicit Consent (Required)

- **Never silently kill or background an already-visible window:** Before launching or changing anything, check for running miner or `pearl-pool-proxy` processes. Never terminate, restart, or move an already-visible miner or proxy console window to the background without asking the user first.
- **Launch in visible console windows on Windows:** When starting a new `pearl-pool-proxy.exe` or miner session on Windows, launch it in a visible console window via `Start-Process` (e.g., `Start-Process -FilePath ".\pearl-pool-proxy.exe" -ArgumentList "--listen 0.0.0.0:3333 --upstream stratum+tcp://prl.gpupool.org:3336 --wallet <EXPECTED_PRL_WALLET> --bzminer-url http://127.0.0.1:4014"`) rather than a hidden detached background job, unless the user explicitly asks for headless mode.
- **Ask before publishing receipts:** `pearl-pool-proxy` v1.2.2+ runs **local-only by default** (`--no-report`; pass `--auto-report` only for 24/7 headless rigs). **Always show the completed baseline report first** and **explicitly ask the user for permission before calling `submit_audit_receipt` (`{"dry_run": false}`) to publish to `https://pearl.observer/benchmarks`**. Only call `submit_audit_receipt` with `dry_run: true` for local saving if they have not yet approved public submission.

## Streamlined Setup Mode Selection (`rig` vs. `server`)

Before launching a new `pearl-pool-proxy` instance (unless the user already specified flags or an instance is already running):
- **Ask which deployment mode the user is running** if unclear:
  1. **`rig` mode (home miner on this PC/rig):** Binds `127.0.0.1:3333` / `127.0.0.1:3334`, polls local miner API (`--bzminer-url http://127.0.0.1:4014`), attests miner binary SHA-256, runs the local OS dev-fee socket watchdog, calibrates per-GPU TH/s against the live GPU TH/s Index, and warns if external LAN workers connect.
  2. **`server` mode (LAN farm gateway on NUC/VM):** Binds `0.0.0.0:3333` / `0.0.0.0:3334`, tracks per-worker shares, local drops, RTT, and 95% Poisson CI across all farm workers, sums matching workers from the pool API, cleanly skips local miner-API / OS socket watchdog requirements, and optionally attaches farm rigs via `--rig <worker_prefix>=http://<rig-ip>:4014` or `--agent` heartbeats (`POST /agent/heartbeat`).
- **Auto-detect running `setup_mode`:** Always inspect `setup_mode`, `worker_count`, `workers[]`, `gpus[]`, `capabilities`, and `warnings[]` returned by `check_audit_status` / `get_audit_report`:
  - In `server` mode, summarize per-worker performance from `workers[]` and do **not** report missing `binary_sha256` or disabled OS socket watchdog as faults.
  - In `rig` mode, surface any `warnings[]` immediately if external LAN workers connect to a single-rig proxy.

## Audit Procedure (Strict Tool Ordering & Baseline Gating)

1. **Launch `pearl-pool-proxy`** (after checking for existing windows) before starting or re-pointing the miner:
   ```powershell
   Start-Process -FilePath ".\pearl-pool-proxy.exe" -ArgumentList "--mode rig --upstream stratum+tcp://prl.gpupool.org:3336 --wallet <EXPECTED_PRL_WALLET> --bzminer-url http://127.0.0.1:4014"
   ```
   For multi-worker LAN gateways (`--mode server`), run on Linux/Windows host with `--mode server --listen 0.0.0.0:3333 --api-listen 0.0.0.0:3334` (optionally `--rig prefix=http://<rig-ip>:4014` or `--agent` on rigs) — see `[Docs & FAQ](https://pearl.observer/docs#server-setup)` for `systemd` and firewall rules.
   - Binary SHA-256 is auto-resolved from the running miner PID on Windows/Linux in `rig` (or `--agent`) mode, or via `--miner-bin <path>`.
   - Default baseline gates: `20 minutes` (`--min-baseline-sec 1200`), `15 accepted shares` (`--min-baseline-shares 15`), and `100 shares` (`--verified-shares 100`) for high-confidence benchmarks.
   - GPUpool workers auto-populate `pool_reported_hs` (`5m rolling`), summing all connected workers in `server` mode.
   - Local-only mode is the default — no receipts are uploaded automatically without `--auto-report` (for 24/7 headless rigs) or explicit user consent.

2. **ALWAYS call `check_audit_status` FIRST (never `get_audit_report` first)**:
   - Inspect `verdict.baseline_ready`, `verdict.progress_pct`, `verdict.estimated_remaining_sec`, `proxy_value_saved`, `devfee_watchdog` (`measurement_basis`, `devfee_status`, `devfee_note`), `devfee_destinations`, `stratum.wallet_switch_alerts`, and `hashrate_reconciliation` (window labels + `proxy_overhead_note`).
   - Note: `get_live_audit` is a widget-free alias for `check_audit_status` so premature charts never render.

3. **Handle `verdict.baseline_ready == false` (Zero False Alarms)**:
   - **DO NOT call `get_audit_report` and DO NOT render the visual dashboard widget** unless the user explicitly asks for an early preview (`{"force_preview": true}`).
   - Reassure the user calmly: confirm their rig and `pearl-pool-proxy` are connected cleanly and note that the proxy adds **`<1 ms`** local forwarding overhead while passing **100%** of valid shares upstream.
   - Highlight **Proxy Value Saved** (`proxy_value_saved.stales_dropped_local` stale + `duplicates_dropped_local` duplicates dropped locally before reaching the pool = `total_rejects_prevented` rejects prevented).
   - Explain clearly that short-window `pool hr` vs `miner hr` gaps reflect normal Poisson share-luck variance plus measurement-window lag (live Miner GPU API vs cumulative session Proxy work vs GPUpool `5m rolling`) and typically converge closely over 2–6 hour runs.
   - Explain socket-time devfee measurement (`measurement_basis: "socket_time_not_hashrate"`): when `active_mining_sec < 3600` (`preliminary_hourly_slice`), note that miners like BzMiner pay `1%` as an upfront ~36s hourly time debt, so catching one 36–40s slice in a 20-minute window reads ~3% until amortized over 60+ minutes.
   - State that the proxy stays running for the 20-minute / 15-share baseline (include `progress_pct` and `estimated_remaining_sec`), and **offer to schedule a follow-up check** (using Codex automations if available, or giving the exact check-back time).

4. **Call `get_audit_report` once `verdict.baseline_ready == true`** (or when explicitly previewing):
   - Surfaces the interactive `ui://pearl-observer/live-audit.html` dashboard, signed `pearl.audit.v1` receipt, 95% Poisson CI verdict (`normal_within_luck` vs `investigate_gap` after advertised devfee + 2% job-switch overhead), 3-way hashrate comparison with explicit window labels, per-worker stats (`server` mode), share-calibrated `gpus[]`, and won pearls.
   - Cross-check observed `devfee_destinations` against community consensus using `pearl-observer-remote` -> `get_benchmarks`.
   - **Compare local GPUs against the live GPU TH/s Index:** Whenever `gpus[]` is populated, call `pearl-observer-remote` -> `get_gpu_benchmarks` (or `get_benchmarks`) and report each GPU's calibrated TH/s and TH/W efficiency relative to the community median and P25–P75 range.
   - **Consent before publishing:** Present the full baseline report and results table first, then explicitly ask the user if they want to publish to `https://pearl.observer/benchmarks` before invoking `submit_audit_receipt` (`{"dry_run": false}`).

## Required Presentation

- Always state explicitly:
  - **Proxy overhead**: `<1 ms` local Stratum forwarding with `100%` of valid shares passed upstream.
  - **Window lag & convergence**: cite each source's measurement window (`proxy_window_label`, `miner_window_label`, `pool_window_label`) and note how 2–6 hour runs converge.
  - **Socket-time devfee**: clarify bypass % is measured in **socket time (not hashrate)** and note `preliminary_hourly_slice` amortization when active time is under 60 minutes.
- Use **clean text and percentage columns** in Markdown tables — **never** use mixed Unicode `█`/`░` block bars in Markdown tables.
- Include a concise summary table: Setup Mode (`rig` vs `server`), Pool, Miner + Version + Binary SHA-256 prefix (when `rig`), Active Time, Baseline Stage / 95% Poisson CI Verdict, Proxy vs Miner vs Pool Hashrate (with window labels), Proxy Value Saved (`stale + dup` prevented), Avg/P95 RTT, and Won Pearls.
- When `gpus[]` is present, include a clean **Per-GPU Share-Calibrated Performance vs. Community Index** table (`GPU Model | Calibrated TH/s | Power | TH/W | Community Median & P25-P75`).
- When `setup_mode == "server"` and `workers[]` has multiple entries, include a **Connected Farm Workers** table instead of expecting local OS socket watchdog results.
- Whenever OS socket watchdog telemetry is active (`rig` mode or `--agent`), display observed outbound dev-fee stratum endpoints in a dedicated Markdown table showing `Remote Endpoint (IP:port)`, `Observed Duration`, `% Socket Time`, and `Classification` (`known_devfee` verified vs `unverified_external`).
- Link pools directly to their dedicated `pearl.observer` pool page `[Pool](<links.pool_url>)` (falling back to `links.pool_mining_url`), plus `[Wallet](<links.wallet_url>)`, `[Benchmarks](<links.benchmarks_url>)`, `[GPU TH/s Index](https://pearl.observer/benchmarks#gpu-index)`, `[Docs & FAQ](https://pearl.observer/docs)`, and `[Pearl #<h>](<pearl_url>)`.
