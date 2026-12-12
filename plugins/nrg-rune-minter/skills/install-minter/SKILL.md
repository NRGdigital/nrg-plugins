---
name: install-minter
description: Check Linux/WSL prerequisites, install SHA256- and SLSA-verified NRG Rune Minter v0.1.0 (Bitcoin Core RPC mode), configure Tor peer privacy, and run the empty-wallet plus 615-sat single-mint smoke test.
---

# Install & Verify NRG Rune Minter (`v0.1.0`, Bitcoin Core RPC Mode)

Guide the operator safely through installing **NRG Rune Minter `v0.1.0`** on **Linux (`amd64` / `arm64`)** or **Windows 11 Ubuntu WSL**.

> **Custody Boundary:** `v0.1.0` supports **Bitcoin Core RPC (`Mode 1`) only**. Never read, print, or ask for `.env`, `config.json`, `*.wif`, `.cookie` contents, `bitcoin.conf`, `wallet.dat`, or RPC passwords. Never send BTC or broadcast transactions on the user's behalf.

---

## Step 1 — Preflight Environment Check

Inspect the operator's host without touching sensitive files:

1. Confirm OS and CPU architecture (`uname -s`, `uname -m`, or `wsl --status` on Windows). Native Windows builds are **unsupported**; recommend Ubuntu WSL (`wsl --install -d Ubuntu`).
2. Check available disk space (`df -h`) and verify whether `bitcoind`, `bitcoin-cli`, and `tor` (`127.0.0.1:9050`) are installed and running (`ss -ltn | grep 9050` or service status).
3. Check Bitcoin Core sync state (no secrets printed):
   ```bash
   bitcoin-cli getblockchaininfo
   ```
   Require `"chain": "main"` and `"initialblockdownload": false` before wallet creation.

---

## Step 2 — Verified Binary Installation (`NRGdigital/nrg-rune-minter`)

Install from verified GitHub Releases (never unverified mirrors):

```bash
curl -fsSL https://raw.githubusercontent.com/NRGdigital/nrg-rune-minter/main/scripts/install.sh | bash
```

Or verify manually before running:

```bash
sha256sum -c SHA256SUMS.txt --ignore-missing
gh attestation verify nrg-rune-minter_v0.1.0_linux_amd64.tar.gz --repo NRGdigital/nrg-rune-minter
```

Stop immediately if either checksum or SLSA provenance verification fails.

---

## Step 3 — Bitcoin Core RPC & Optional Tor Setup

1. Ensure `server=1` is enabled in `bitcoin.conf` (operator edits privately; never print `bitcoin.conf` or `rpcpassword`). Prefer local `.cookie` authentication on `127.0.0.1:8332`. Never expose wallet RPC to the public internet.
2. **Optional Tor Privacy (`127.0.0.1:9050`):**
   - Tor peer routing is configured in Bitcoin Core (`doc/tor.md`), not in `nrg-rune-minter`.
   - Explain outbound SOCKS5 (`proxy=127.0.0.1:9050`) vs. `onlynet=onion` (and note `onlynet=onion` does not block manual `addnode`/`connect`).
   - Verify via `bitcoin-cli getnetworkinfo` (`networks` onion reachable + empty `localaddresses` → `TOR ON | LEAKED IPs: 0`) and `bitcoin-cli getpeerinfo`.
3. Create a dedicated Core wallet (never watch-only, never primary cold storage) and generate an **unfunded** `bc1q` address:
   ```bash
   bitcoin-cli -named createwallet wallet_name=runes_minter load_on_startup=true
   bitcoin-cli -rpcwallet=runes_minter getnewaddress "mint-test" "bech32"
   ```
   Remind the operator to back up `runes_minter` via Bitcoin Core.

---

## Step 4 — Empty-Wallet Check & `615-sat` Single-Mint Smoke Test

1. Operator launches the interactive TUI wizard themselves:
   ```bash
   nrg-rune-minter --config ~/.nrg-rune-minter/core-test.json
   ```
2. Enter `http://127.0.0.1:8332`, wallet `runes_minter`, the new `bc1q` address, Flat Fee `15`, and Max Mempool `0.15`. With cookie authentication, leave username/password blank and enter an absolute `.cookie` path such as `/home/<user>/.bitcoin/.cookie`. With username/password authentication, leave the cookie path completely blank because it takes precedence.
3. **Empty-wallet check:** Verify mainnet tip height, `TOR ON | LEAKED IPs: 0` (if Tor enabled), and `AWAITING WORKER FUNDING` with zero connection errors. Quit (`Q`) and reopen to verify persistence.
4. **Optional `615-sat` live smoke test:** Operator sends **one single output of `615 sats` (`0.00000615 BTC`)** to the worker `bc1q` address (`15 sats` pays one `125 vB` / `0.120 sat/vB` `6a5d0414011400` mint, leaving the `600-sat` reserve floor). Wait for `>= 1` confirmation; remind them `0.12 sat/vB` confirmation can take hours or days.

### HTTP 401 from Bitcoin Core

An HTTP 401 on `getblockchaininfo` means the minter reached the RPC endpoint and authentication was rejected. Ask the operator to reopen the wizard with **`W`** and check which authentication method their node uses. For Docker `.env` or host configuration, direct them to the [human-only local terminal steps](https://github.com/NRGdigital/nrg-rune-minter/blob/main/docs/TESTING.md#troubleshoot-http-401-rpc-authentication). Do not execute credential lookups. Remind the operator to enter credentials directly in the wizard and keep RPC passwords and terminal output out of AI chats.
