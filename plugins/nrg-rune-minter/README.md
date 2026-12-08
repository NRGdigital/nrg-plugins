# NRG Rune Minter Plugin (`v0.1.0`)

Dual-platform plugin bundle for **Google Antigravity** and **OpenAI Codex** supporting **NRG Rune Minter (`v0.1.0`, Bitcoin Core RPC mode)** — `UNCOMMON•GOODS` (`1:0`) `125 vB` (`15-sat`) batch minter by **NRG Digital ([nrg.monster](https://nrg.monster))** under **Apache-2.0**.

- **Zero service fees (`0 sats`).**
- **Voluntary BTC / Runes donation:** `bc1qt0yfse6tx9d2zsnqedsklpwp5dxa742v2eymyd`
- **Core binary repo:** https://github.com/NRGdigital/nrg-rune-minter

---

## Scope: Day-1 `v0.1.0` vs. Upcoming `v0.2.0`

| Version | Included Capabilities |
| :--- | :--- |
| **`v0.1.0` (Current)** | Skills (`install-minter`, `ops-report`), self-contained `rules/AGENTS.md`, and deterministic `PreToolUse` secret guard (`hooks.json` + `scripts/block-secrets.py`). Connects to Bitcoin Core RPC (`Mode 1`). |
| **`v0.2.0` (Upcoming)** | Adds in-binary local `stdio` MCP server (`nrg-rune-minter mcp`: `check_preflight`, `install_or_update_minter`, `get_status`, `set_pause_state`, `export_report`) + Mode 2 Standalone API + Tor (`/v1/fees/precise`). |

---

## Installation

### Google Antigravity
Install directly from the plugin directory or `NRGdigital/nrg-plugins`:

```bash
agy plugin install https://github.com/NRGdigital/nrg-plugins/tree/main/plugins/nrg-rune-minter
agy plugin validate --strict ./plugins/nrg-rune-minter
```

### OpenAI Codex
Register the **NRG Digital** marketplace and install the plugin:

```bash
codex plugin marketplace add NRGdigital/nrg-plugins
codex plugin add nrg-rune-minter@nrg-plugins
```

Review and trust the `PreToolUse` secret-guard hook via `/hooks` inside Codex.

---

## Security & `PreToolUse` Secret Guard (`scripts/block-secrets.py`)

This plugin enforces a strict non-custodial boundary: AI agents never read, print, or transmit `config.json`, `*core-test*.json`, `*.wif`, `.cookie`, `bitcoin.conf`, `wallet.dat`, `private_wif`, or `telegram_bot_token`.

Run deterministic hook smoke tests from the `nrg-plugins` repo root:

```bash
# Must return {"decision": "deny", ...} and exit 0
printf '%s\n' '{"hookEventName":"PreToolUse","toolCall":{"name":"read_file","args":{"Path":"~/.nrg-rune-minter/config.json"}}}' \
  | python3 ./plugins/nrg-rune-minter/scripts/block-secrets.py

printf '%s\n' '{"hookEventName":"PreToolUse","toolCall":{"name":"run_command","args":{"CommandLine":"cat ~/.bitcoin/.cookie"}}}' \
  | python3 ./plugins/nrg-rune-minter/scripts/block-secrets.py

# Must return {"decision": "allow", ...} and exit 0
printf '%s\n' '{"hookEventName":"PreToolUse","toolCall":{"name":"read_file","args":{"Path":"README.md"}}}' \
  | python3 ./plugins/nrg-rune-minter/scripts/block-secrets.py
```

---

## Custody & Rune-Sweeping Warning

Sweep finished `UNCOMMON•GOODS` **only** to dedicated **Rune-aware Native SegWit vaults** (dedicated **UniSat** or **Xverse**). **Never** send Rune-bearing UTXOs with standard Bitcoin Core sends or plain BTC-only wallets (such as **Bitkey**), as doing so can permanently burn accumulated Runes.
