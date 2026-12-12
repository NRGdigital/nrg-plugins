#!/usr/bin/env python3
"""Deterministic PreToolUse secret guard for the nrg-rune-minter plugin."""

import json
import os
import re
import sys

SECRET_PATTERNS = (
    ("private_wif", re.compile(r"(^|[^a-z0-9_])private_wif([^a-z0-9_]|$)", re.IGNORECASE)),
    ("telegram_bot_token", re.compile(r"telegram_bot_token", re.IGNORECASE)),
    (".env", re.compile(r"(?<![\w.-])\.env(?:\.[\w.-]+)?(?![\w.-])", re.IGNORECASE)),
    ("RPC credentials", re.compile(r"\b(?:RPC_PASSWORD|rpcpassword)\b", re.IGNORECASE)),
    ("*.wif", re.compile(r"(^|[\s\"'=:/\\])[^\s\"'=:/\\]+\.wif($|[\s\"':;,)}])", re.IGNORECASE)),
    (".cookie", re.compile(r"(^|[\s\"'=:/\\])\.cookie($|[\s\"':;,)}])", re.IGNORECASE)),
    ("bitcoin.conf", re.compile(r"(^|[\s\"'=:/\\])bitcoin\.conf($|[\s\"':;,)}])", re.IGNORECASE)),
    ("wallet.dat", re.compile(r"(^|[\s\"'=:/\\])wallet\.dat($|[\s\"':;,)}])", re.IGNORECASE)),
    ("config.json", re.compile(r"(^|[\s\"'=:/\\])config\.json($|[\s\"':;,)}])", re.IGNORECASE)),
    ("*core-test*.json", re.compile(r"(^|[\s\"'=:/\\])[^\s\"'=:/\\]*core-test[^\s\"'=:/\\]*\.json($|[\s\"':;,)}])", re.IGNORECASE)),
)


def emit(decision: str, reason: str) -> None:
    if "--codex" in sys.argv[1:]:
        output = {} if decision == "allow" else {
            "hookSpecificOutput": {
                "hookEventName": "PreToolUse",
                "permissionDecision": "deny",
                "permissionDecisionReason": reason,
            }
        }
    else:
        output = {"decision": decision, "reason": reason}
    print(json.dumps(output, ensure_ascii=True))
    sys.exit(0)


def collect_strings(value, out: list[str]) -> None:
    if isinstance(value, str):
        out.append(value)
    elif isinstance(value, list):
        for item in value:
            collect_strings(item, out)
    elif isinstance(value, dict):
        for v in value.values():
            collect_strings(v, out)


def normalize_candidate(text: str) -> str:
    return text.strip().replace("\\", "/")


def main() -> None:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        if not isinstance(payload, dict):
            emit("deny", "Malformed PreToolUse hook payload: expected JSON object.")
    except Exception:
        emit("deny", "Malformed PreToolUse hook payload: invalid JSON.")

    tool_call = payload.get("toolCall") or payload.get("tool_call") or {}
    if not isinstance(tool_call, dict):
        tool_call = {}

    tool_name = str(tool_call.get("name") or payload.get("tool_name") or "").strip()
    args = tool_call.get("args") or payload.get("tool_input") or payload.get("args") or {}

    strings: list[str] = []
    collect_strings(args, strings)
    if not strings and isinstance(payload.get("command"), str):
        strings.append(payload["command"])

    for raw_val in strings:
        norm = normalize_candidate(raw_val)
        basename = os.path.basename(norm)
        for label, pattern in SECRET_PATTERNS:
            if pattern.search(norm) or pattern.search(basename):
                emit(
                    "deny",
                    f"Blocked by nrg-secret-guard ({tool_name or 'tool'}): access to {label} is prohibited by the non-custodial secret boundary.",
                )

    emit("allow", "No protected secret paths or credentials matched.")


if __name__ == "__main__":
    main()
