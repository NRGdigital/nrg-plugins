---
name: ops-report
description: Calculate worker UTXO sizing (600 + 360 * W sats), explain the 0.12 sat/vB Patience Guide and UniSat 0/1 display, summarize sanitized local-only telemetry, and enforce safe Rune-aware vault sweeping.
---

# NRG Rune Minter Operations, Sizing & Safe Sweeping (`v0.1.0`)

Provide strictly **local-only** operational guidance (`local_only: true`) for **NRG Rune Minter `v0.1.0`**. Never read `config.json`, `*.wif`, `.cookie`, `bitcoin.conf`, or `wallet.dat`, and never upload operator telemetry, addresses, txids, or IPs remotely.

---

## 1. Worker UTXO Sizing Formula (`600 + 360 * W` sats)

Each confirmed worker UTXO reserves `600 sats` at the floor (`>= 546 sats` dust protection) and fires up to `24` chained `15-sat` (`125 vB` / `0.120 sat/vB`) transactions per confirmed wave (`24 * 15 = 360 sats` per wave):

```text
Sats per Worker UTXO = 600 + 360 * W
```

| Full `24-tx` Waves (`W`) | Total Mints | Exact Sats per Worker UTXO | `4` Parallel Workers Total |
| :---: | :---: | :---: | :---: |
| `1` | `24` | `960 sats` | `3,840 sats` (`96` mints) |
| `5` | `120` | `2,400 sats` | `9,600 sats` (`480` mints) |
| `10` | `240` | `4,200 sats` | `16,800 sats` (`960` mints) |
| `25` | `600` | `9,600 sats` | `38,400 sats` (`2,400` mints) |
| `100` | `2,400` | `36,600 sats` | `146,400 sats` (`9,600` mints) |

- Funding tx network fees are separate from worker UTXO outputs.
- Splitting a budget across `2–6` confirmed `bc1q` UTXOs enables parallel 24-tx waves per block.

---

## 2. The Patience Guide (`0.12 sat/vB` & UniSat `0/1`)

When an operator asks why mints look stuck or unconfirmed, explain:

1. **`0.12 sat/vB` Real-World Wait Times:** Average 10-minute blocks are **not** a confirmation guarantee. At `0.120 sat/vB` (`15 sats` / `125 vB`), waves can wait **hours or days**, fail to propagate across higher-floor peers, or drop from mempools if demand rises.
2. **Why UniSat Shows `0/1` Confirmations:** Active 24-tx chained worker UTXOs remain unconfirmed in the mempool until mined, so UniSat and block explorers display `0/1` confirmations on the tip UTXO. That is normal—**do not panic-fund or double-spend** while `IN-FLIGHT MEMPOOL QUEUE` is active.
3. **Circuit Breaker (`0.15 sat/vB`):** When `MempoolMinSatV > 0.15 sat/vB`, `FEE CIRCUIT BREAKER` pauses new waves cleanly and resumes automatically when the floor cools.
4. **Hotkeys & Restarts:** `[P]` pauses future waves safely without cancelling mempool chains; `[T]` refreshes immediately; `[Q]` quits cleanly. Session counters reset on restart—verify confirmed txids in Bitcoin Core or an explorer.

---

## 3. Local-Only Operational Summary (`local_only: true`)

When summarizing dashboard telemetry pasted by the operator (or `get_status` / `export_report` once `v0.2.0` MCP launches):
- Highlight `BlockHeight`, `MempoolMinSatV` vs. `0.15 sat/vB` gate, `TorVerified` / `LeakedIPs` (alert immediately if `LeakedIPs > 0`), worker UTXO count/runway, and any workers near the `600-sat` `RESERVE FLOOR`.
- Keep all output strictly in the local conversation/file (`local_only: true`).

---

## 4. Safe Vault Sweeping (Prevent Permanent Rune Burns)

Whenever the operator prepares to move or consolidate minted `UNCOMMON•GOODS`:

- **DO:** Sweep Rune-bearing UTXOs **only** using a dedicated **Rune-aware Native SegWit wallet** (such as dedicated **UniSat** or **Xverse**) that constructs valid Runestone Edict outputs.
- **DO NOT:** Spend Rune-bearing UTXOs with standard Bitcoin Core sends (`sendtoaddress`) or plain BTC-only wallets (such as **Bitkey**). Non-Rune-aware spends destroy/burn accumulated Runes on that UTXO.
- **Service Fee:** `0 sats` taken by NRG Digital. Voluntary BTC/Runes donation: `bc1qt0yfse6tx9d2zsnqedsklpwp5dxa742v2eymyd`.
