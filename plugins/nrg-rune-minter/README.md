# NRG Rune Minter Plugin (`v0.1.0`)

Dual-platform plugin bundle for **Google Antigravity** and **OpenAI Codex** supporting **NRG Rune Minter (`v0.1.0`, Bitcoin Core RPC mode)** — `UNCOMMON•GOODS` (`1:0`) `125 vB` (`15-sat`) batch minter by **NRG Digital ([nrg.monster](https://nrg.monster))** under **Apache-2.0**.

- **Zero service fees (`0 sats`).**
- **Voluntary BTC / Runes donation:** `bc1qt0yfse6tx9d2zsnqedsklpwp5dxa742v2eymyd`
- **Core binary repo:** https://github.com/NRGdigital/nrg-rune-minter

---

## Scope: Day-1 `v0.1.0` vs. Upcoming `v0.2.0`

| Version | Included Capabilities |
| :--- | :--- |
| **`v0.1.0` (Current)** | Skills (`install-minter`, `ops-report`), `rules/AGENTS.md`, and a `PreToolUse` secret guard. Connects to Bitcoin Core RPC (`Mode 1`). |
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

The hook uses Python 3 in your Linux or WSL environment. Review and trust the `PreToolUse` secret-guard hook via `/hooks` inside Codex.

---

## Security & `PreToolUse` Secret Guard (`scripts/block-secrets.py`)

The custody rules prohibit reading, printing, or transmitting `.env`, `config.json`, `*core-test*.json`, `*.wif`, `.cookie`, `bitcoin.conf`, `wallet.dat`, or RPC passwords. The `PreToolUse` guard checks tool arguments for protected paths and credential fields. Credential lookups are **human-only local terminal commands**. Keep RPC passwords and lookup output out of AI chats.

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
