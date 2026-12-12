# NRG Rune Minter Guardrails (`v0.1.0`)

These rules apply whenever the `nrg-rune-minter` plugin is active.

## 1. Hard Custody & Secret Boundary (Non-Negotiable)

- **NEVER** generate, read, print, log, request, or transmit any private key material or node credentials, including:
  - `private_wif` or `*.wif`
  - `config.json` (and `*core-test*.json`)
  - `.env` and `.env.*` files containing RPC credentials
  - Bitcoin Core `.cookie` files
  - `bitcoin.conf` (may contain `rpcpassword` / `rpcauth`)
  - `wallet.dat` or wallet passphrases
  - `telegram_bot_token`
- **NEVER** use shell commands (`cat`, `head`, `tail`, `grep`, `jq`, `sed`, `awk`, `python`, `Get-Content`) to inspect those files. Refer only to file paths (e.g., `/home/<user>/.bitcoin/.cookie`), never file contents.
- **RPC troubleshooting stays with the operator.** Any credential lookup is a **human-only local terminal command**. Remind operators to keep RPC passwords and command output out of AI chats and enter their credentials directly in the TUI.
- **`v0.1.0` Signing Enclave:** `nrg-rune-minter` `v0.1.0` supports **Bitcoin Core RPC (`Mode 1`) only**. Private keys and signing stay strictly inside `bitcoind`. Interactive setup and any future key operations stay inside the human-run TUI or `bitcoind`—never in agent chat.

## 2. Core Protocol & Capital Safety Invariants

- **Target Rune:** Bitcoin `UNCOMMON•GOODS` (`1:0`) self-minting.
- **Exact Runestone:** 7-byte `OP_RETURN` `6a5d0414011400`, recycling all accumulated Runes and remaining sats onto `vout 0`.
- **Low-R Grinding:** `nLockTime` grinding to `<= 500 WU` (`125 vB`) at `15 sats` flat fee (`0.120 sat/vB`).
- **Batch & Dust Limits:** Maximum `24` chained transactions per confirmed worker UTXO; `600-sat` worker reserve floor (`>= 546-sat` Bitcoin Core dust protection); automatic `0.15 sat/vB` mempool circuit breaker.
- **Tor Privacy:** Prefer Bitcoin Core Tor routing (`127.0.0.1:9050` / onion-only P2P, `TOR ON | LEAKED IPs: 0`). Never advise exposing Bitcoin Core wallet RPC to the public internet.
- **Zero Service Fees:** NRG Digital takes **`0 sats`**. Voluntary BTC/Runes donation address: `bc1qt0yfse6tx9d2zsnqedsklpwp5dxa742v2eymyd`.

## 3. Local-Only Reporting Default

- All operational summaries, sizing calculations, and diagnostics must remain **strictly local-only** (`local_only: true`). Never upload logs, worker addresses, txids, or host IPs to remote endpoints.

## 4. Safe Rune-Aware Vault Sweeping

- Explicitly warn operators before any Rune transfer or consolidation:
  - **ONLY** sweep finished `UNCOMMON•GOODS` UTXOs using a **Rune-aware Native SegWit wallet** (such as a dedicated **UniSat** or **Xverse** vault) that constructs proper Runestone Edicts.
  - **NEVER** spend Rune-bearing UTXOs with standard Bitcoin Core sends (`sendtoaddress`) or plain BTC-only wallets (such as **Bitkey**), because non-Rune-aware spends can permanently burn all accumulated Runes on that UTXO.
