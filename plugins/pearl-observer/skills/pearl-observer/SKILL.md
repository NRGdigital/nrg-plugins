---
name: pearl-observer
description: Launch Pearl Pool Proxy, run live Stratum V1 audits on Pearl (PRL) mining rigs, reconcile 3-way hashrate, detect hidden devfee bypass sockets, submit SHA-256 attested pearl.audit.v1 receipts, and query Pearl Observer leaderboards.
---

# Pearl Observer — Autonomous Mining & Pool Audit Skill

Use this skill whenever the user wants to audit a Pearl (PRL) mining pool or GPU miner (such as BzMiner or SRBMiner), verify whether reported hashrate and devfee claims match reality, eliminate stale/duplicate share penalties locally, submit signed audit receipts to **Pearl Observer**, or inspect live pool and miner benchmark scores.

## Configured MCP Servers

This plugin registers two Streamable HTTP MCP endpoints in `.mcp.json`:

1. **`pearl-observer-local`** (`http://127.0.0.1:3334/mcp`) — served by `pearl-pool-proxy` running on the mining rig:
   - `get_live_audit`
   - `check_devfee_bypass`
   - `submit_audit_receipt`
2. **`pearl-observer-remote`** (`https://mcp.pearl.observer/mcp`) — hosted Pearl Observer leaderboard & chain overview server:
   - `get_pool_leaderboard`
   - `get_miner_leaderboard`
   - `get_audit_receipt`
   - `get_network_overview`

---

## End-to-End Autonomous Audit Workflow

### Step 1 — Launch `pearl-pool-proxy`

Obtain or build `pearl-pool-proxy` from `https://github.com/NRGdigital/pearl-pool-proxy` (zero-dependency Go 1.22+ single binary) and start it **before** starting or re-pointing the miner:

**Windows (PowerShell):**
```powershell
.\pearl-pool-proxy.exe `
  --listen 0.0.0.0:3333 `
  --upstream stratum+tcp://prl.gpupool.org:3336 `
  --wallet prl1ppdrg3kh7226w5ttlrnj3jhxhwxl4arewhvgsjxu5d63vahudkneq4phzun `
  --bzminer-url http://127.0.0.1:4014 `
  --miner-proc bzminer
```

**Linux:**
```sh
./pearl-pool-proxy \
  --listen 0.0.0.0:3333 \
  --upstream stratum+tcp://prl.gpupool.org:3336 \
  --wallet prl1ppdrg3kh7226w5ttlrnj3jhxhwxl4arewhvgsjxu5d63vahudkneq4phzun \
  --bzminer-url http://127.0.0.1:4014 \
  --miner-proc bzminer
```

Key optional flags:
- `--upstream stratum+ssl://prl.gpupool.org:4445` for TLS pools.
- `--miner-bin <path>` to explicitly attest the miner executable SHA-256 (if omitted, `pearl-pool-proxy` automatically resolves and hashes the running miner executable on Windows/Linux).
- `--miner-devfee-pct 1.0` (default `1.0` for BzMiner on Pearl; override for other miners).
- `--block-unauthorized-wallet` to actively reject unauthorized `mining.authorize` wallet switches instead of observing and flagging them.
- `--audit-duration 1h` to automatically persist and POST a receipt after a fixed window.

Confirm liveness before proceeding:
```sh
curl -fsS http://127.0.0.1:3334/health
```

### Step 2 — Point the Miner at the Local Proxy

Configure the miner to connect to `stratum+tcp://127.0.0.1:3333` with its local HTTP API enabled on `127.0.0.1:4014` (matching `--bzminer-url`). Example for BzMiner on Pearl:

```sh
bzminer -a pearl -p stratum+tcp://127.0.0.1:3333 \
  -w prl1ppdrg3kh7226w5ttlrnj3jhxhwxl4arewhvgsjxu5d63vahudkneq4phzun \
  --worker rig01 --pass x \
  --set http_address=127.0.0.1 --set http_port=4014
```

Allow at least several accepted shares (ideally 10–60 minutes for statistically tight variance) before judging hashrate ratios or devfee percentages.

### Step 3 — Run Live Telemetry Inspection (`get_live_audit`)

Call `pearl-observer-local` -> **`get_live_audit`** and check:

1. **Session & Active Mining Window**:
   - `active_sessions >= 1`
   - `active_mining_sec` (used as the exact denominator for `proxy_verified_hs`, `diff_per_sec`, and `bypass_pct`, excluding pre-connection idle `uptime_sec`).
2. **Share Hygiene & Latency**:
   - `stratum.shares_accepted` vs `stratum.shares_rejected_by_pool`
   - `stratum.shares_dropped_stale_local` and `stratum.shares_dropped_duplicate_local` (shows shares stopped locally before hitting the pool).
   - `stratum.ack_rtt_ms` (`min`, `avg`, `max`, `p95` ms).
3. **Wallet Integrity**:
   - Inspect `stratum.wallet_switch_alerts`. Any entry indicates the miner attempted `mining.authorize` or `mining.submit` to a wallet different from `--wallet`.
4. **Binary & Miner Identification**:
   - Confirm `miner.software_name`, `miner.software_version`, and `miner.binary_sha256` are populated.

### Step 4 — Reconcile 3-Way Hashrate

Compare all three independent hashrate sources:

1. **Miner Reported** (`hashrate_reconciliation.miner_reported_hs`): averaged from BzMiner's `/api/snapshot` + `/status` API.
2. **Proxy Verified** (`hashrate_reconciliation.proxy_verified_hs`): exact Pearl share work `sum(floor(2^256 / (target + 1))) / active_mining_sec` across accepted shares.
3. **Pool / On-Chain Reported** (`hashrate_reconciliation.pool_reported_hs` when `--pool-api-url` is configured, plus Pearl Observer's post-submission on-chain payout verification).

Evaluate `hashrate_reconciliation.miner_vs_proxy_ratio` and `miner_inflation_pct`:
- Short windows (<15 minutes) naturally experience Poisson share variance; verify sample size (`stratum.shares_accepted >= 50`) before concluding sustained hashrate inflation.
- Persistent `miner_inflation_pct > +5%` over `>= 100` accepted shares warrants investigation (either undisclosed devfee diversion, stale waste, or inflated miner UI reporting).

### Step 5 — Audit Hidden DevFee Bypass (`check_devfee_bypass`)

Call `pearl-observer-local` -> **`check_devfee_bypass`** with `{"scan_now": true}`:

- Inspect `verdict` (`"clean"` vs `"bypass_detected"`), `active_bypass_sockets`, and `watchdog_stats.destinations` (`remote_addr`, `observed_sec`, `hits`).
- Compare `watchdog_stats.bypass_pct` against `miner.advertised_devfee_pct` (1% for BzMiner on Pearl).
- Note that `pearl-pool-proxy` flags **every** non-local outbound TCP socket opened by the miner process, including direct connections to remote devfee servers on ports like `:1200`, `:443`, or `:3333`.

### Step 6 — Persist & Submit Signed `pearl.audit.v1` Receipt

1. For local inspection without uploading, call `pearl-observer-local` -> **`submit_audit_receipt`** with `{"dry_run": true}`. This writes `audit_receipt_<id>.json` with a canonical `receipt_sha256`.
2. To submit to the public **Pearl Observer** benchmark database, call **`submit_audit_receipt`** with `{"dry_run": false}` (POSTs to `https://api.pearl.observer/v1/audits`).
3. Record the returned `receipt_id` and `receipt_sha256`.

### Step 7 — Compare Against Global Benchmarks (`pearl-observer-remote`)

Use **`pearl-observer-remote`** tools to contextualize the rig's audit:

- `get_pool_leaderboard`: compare Pool Scores (`payout_honesty`, `job_speed`, `stability`, `transparency`), `effective_pool_take_pct`, and median RTT across Pearl pools.
- `get_miner_leaderboard`: compare Miner Software Scores (`devfee_honesty`, `hashrate_honesty`, `job_switch_efficiency`) across miner versions.
- `get_audit_receipt`: retrieve a submitted receipt by `receipt_id` and check whether `onchain_verified` has flipped to `true` after payouts settle on-chain.
- `get_network_overview`: inspect live Pearl height, difficulty, network compute, and block rewards.
