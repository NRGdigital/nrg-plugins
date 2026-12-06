import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const SERVER_NAME = "pearl-observer-remote";
const SERVER_VERSION = "1.0.0";
const DEFAULT_PROTOCOL = "2025-03-26";
const MAX_BODY_BYTES = 256 * 1024;

export type RemoteConfig = {
  apiBase: string;
  timeoutMs: number;
};

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "get_pool_leaderboard",
    description:
      "Fetch aggregated Pearl Observer Pool Scores (Payout Honesty, Job Speed, Stability, Transparency), effective pool take %, RTT, and receipt counts from api.pearl.observer.",
    inputSchema: {
      type: "object",
      properties: {
        pool_host: {
          type: "string",
          description: "Optional case-insensitive filter on pool hostname (e.g. prl.gpupool.org).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          default: 25,
          description: "Maximum number of ranked pools to return.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_miner_leaderboard",
    description:
      "Fetch aggregated Pearl Observer Miner Software Scores (DevFee Honesty, Hashrate Honesty, Job-Switch Efficiency), observed devfee bypass %, and miner-vs-proxy hashrate ratios.",
    inputSchema: {
      type: "object",
      properties: {
        software: {
          type: "string",
          description: "Optional case-insensitive filter on miner software name (e.g. BzMiner).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          default: 25,
          description: "Maximum number of ranked miner versions to return.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_audit_receipt",
    description:
      "Retrieve a specific SHA-256 attested pearl.audit.v1 receipt by receipt_id along with its on-chain payout verification status and effective pool take %.",
    inputSchema: {
      type: "object",
      properties: {
        receipt_id: {
          type: "string",
          description: "The 16-to-64 character receipt_id returned when the audit receipt was submitted.",
        },
      },
      required: ["receipt_id"],
      additionalProperties: false,
    },
  },
  {
    name: "get_network_overview",
    description:
      "Fetch live Pearl mainnet overview combining chain tip state (/api/state), mining summary (/api/mining/summary), and supply snapshot (/api/supply/summary).",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
] as const;

async function fetchJson(base: string, path: string, timeoutMs: number): Promise<unknown> {
  const url = base.replace(/\/$/, "") + path;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": `${SERVER_NAME}/${SERVER_VERSION}`,
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Upstream ${path} returned non-JSON HTTP ${res.status}`);
  }
  if (!res.ok) {
    const msg =
      typeof parsed === "object" && parsed !== null && "error" in parsed
        ? String((parsed as { error: unknown }).error)
        : `HTTP ${res.status}`;
    throw new Error(`Upstream ${path} failed (${res.status}): ${msg}`);
  }
  return parsed;
}

async function runTool(
  cfg: RemoteConfig,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case "get_pool_leaderboard": {
      const data = (await fetchJson(
        cfg.apiBase,
        "/v1/audits/leaderboard",
        cfg.timeoutMs,
      )) as {
        generated_at?: number;
        totals?: unknown;
        pools?: Array<Record<string, unknown>>;
      };
      let pools = Array.isArray(data.pools) ? data.pools : [];
      const hostFilter =
        typeof args.pool_host === "string" ? args.pool_host.trim().toLowerCase() : "";
      if (hostFilter) {
        pools = pools.filter((p) =>
          String(p.pool_host ?? "").toLowerCase().includes(hostFilter),
        );
      }
      const limit = Math.max(1, Math.min(100, Number(args.limit ?? 25) || 25));
      return {
        source: cfg.apiBase,
        generated_at: data.generated_at ?? Math.floor(Date.now() / 1000),
        totals: data.totals ?? null,
        pools: pools.slice(0, limit),
      };
    }

    case "get_miner_leaderboard": {
      const data = (await fetchJson(
        cfg.apiBase,
        "/v1/audits/leaderboard",
        cfg.timeoutMs,
      )) as {
        generated_at?: number;
        totals?: unknown;
        miners?: Array<Record<string, unknown>>;
      };
      let miners = Array.isArray(data.miners) ? data.miners : [];
      const swFilter =
        typeof args.software === "string" ? args.software.trim().toLowerCase() : "";
      if (swFilter) {
        miners = miners.filter((m) =>
          String(m.software_name ?? "").toLowerCase().includes(swFilter),
        );
      }
      const limit = Math.max(1, Math.min(100, Number(args.limit ?? 25) || 25));
      return {
        source: cfg.apiBase,
        generated_at: data.generated_at ?? Math.floor(Date.now() / 1000),
        totals: data.totals ?? null,
        miners: miners.slice(0, limit),
      };
    }

    case "get_audit_receipt": {
      const id = typeof args.receipt_id === "string" ? args.receipt_id.trim() : "";
      if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
        throw new Error("Invalid receipt_id: expected 8-64 alphanumeric/hex characters");
      }
      return await fetchJson(
        cfg.apiBase,
        "/v1/audits/" + encodeURIComponent(id),
        cfg.timeoutMs,
      );
    }

    case "get_network_overview": {
      const [stateRes, miningRes, supplyRes] = await Promise.allSettled([
        fetchJson(cfg.apiBase, "/api/state", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/mining/summary", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/supply/summary", cfg.timeoutMs),
      ]);
      const state =
        stateRes.status === "fulfilled"
          ? (stateRes.value as Record<string, unknown>)
          : null;
      const mining =
        miningRes.status === "fulfilled"
          ? (miningRes.value as Record<string, unknown>)
          : null;
      const supply =
        supplyRes.status === "fulfilled"
          ? (supplyRes.value as Record<string, unknown>)
          : null;
      if (!state && !mining && !supply) {
        throw new Error("All Pearl Observer upstream endpoints are unreachable");
      }
      const recent = Array.isArray(state?.recent)
        ? (state.recent as Array<Record<string, unknown>>)
        : [];
      return {
        source: cfg.apiBase,
        live: state ? !state.sim : false,
        height: state?.headers ?? recent[0]?.height ?? null,
        tip_hash: recent[0]?.hash ?? null,
        peers: state?.peers ?? null,
        network_hashrate_hs: state?.rate ?? null,
        hashrate_24h_delta_pct: state?.delta ?? null,
        mempool_txs: state?.count ?? null,
        mempool_bytes: state?.bytes ?? null,
        mining_summary: mining,
        supply_summary: supply,
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function setCors(res: ServerResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
  );
}

function writeJson(res: ServerResponse, status: number, value: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(value));
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error("PAYLOAD_TOO_LARGE");
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function createRemoteMcpServer(
  cfg: RemoteConfig = {
    apiBase: process.env.PEARL_API_BASE || "https://api.pearl.observer",
    timeoutMs: Number(process.env.UPSTREAM_TIMEOUT_MS || 12000),
  },
) {
  const sessionId = randomBytes(12).toString("hex");
  const startedAt = Math.floor(Date.now() / 1000);

  return createServer(async (req, res) => {
    setCors(res);
    const url = new URL(req.url || "/", "http://127.0.0.1");

    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }

    if (url.pathname === "/healthz" || url.pathname === "/health") {
      if (req.method !== "GET") {
        res.writeHead(405).end();
        return;
      }
      return writeJson(res, 200, {
        status: "ok",
        service: SERVER_NAME,
        version: SERVER_VERSION,
        api_base: cfg.apiBase,
        uptime_sec: Math.floor(Date.now() / 1000) - startedAt,
      });
    }

    if (url.pathname !== "/mcp") {
      return writeJson(res, 404, { error: "Not found" });
    }

    res.setHeader("Mcp-Session-Id", sessionId);

    if (req.method === "DELETE") {
      res.writeHead(204).end();
      return;
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST, DELETE, OPTIONS");
      return writeJson(res, 405, { error: "Method not allowed" });
    }

    let rawBody = "";
    try {
      rawBody = await readBody(req);
    } catch (e) {
      if (e instanceof Error && e.message === "PAYLOAD_TOO_LARGE") {
        return writeJson(res, 413, {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: "Request payload too large" },
        });
      }
      return writeJson(res, 400, {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Failed to read request body" },
      });
    }

    let rpc: JsonRpcRequest;
    try {
      rpc = JSON.parse(rawBody) as JsonRpcRequest;
    } catch {
      return writeJson(res, 400, {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      });
    }

    if (!rpc || typeof rpc !== "object" || typeof rpc.method !== "string" || !rpc.method.trim()) {
      return writeJson(res, 400, {
        jsonrpc: "2.0",
        id: rpc?.id ?? null,
        error: { code: -32600, message: "Invalid Request" },
      });
    }

    if (rpc.id === undefined) {
      res.writeHead(202).end();
      return;
    }

    switch (rpc.method) {
      case "initialize": {
        const requested =
          typeof rpc.params?.protocolVersion === "string"
            ? rpc.params.protocolVersion
            : DEFAULT_PROTOCOL;
        const protocolVersion = ["2024-11-05", "2025-03-26", "2025-06-18"].includes(requested)
          ? requested
          : DEFAULT_PROTOCOL;
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            protocolVersion,
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
          },
        });
      }

      case "ping":
        return writeJson(res, 200, { jsonrpc: "2.0", id: rpc.id, result: {} });

      case "tools/list":
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          result: { tools: TOOLS },
        });

      case "tools/call": {
        const toolName = typeof rpc.params?.name === "string" ? rpc.params.name : "";
        const toolArgs =
          rpc.params?.arguments && typeof rpc.params.arguments === "object"
            ? (rpc.params.arguments as Record<string, unknown>)
            : {};
        if (!TOOLS.some((t) => t.name === toolName)) {
          return writeJson(res, 200, {
            jsonrpc: "2.0",
            id: rpc.id,
            error: { code: -32602, message: `Unknown tool: ${toolName}` },
          });
        }
        try {
          const result = await runTool(cfg, toolName, toolArgs);
          return writeJson(res, 200, {
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
              structuredContent: result,
              isError: false,
            },
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Tool execution failed";
          return writeJson(res, 200, {
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              content: [{ type: "text", text: JSON.stringify({ error: message }, null, 2) }],
              structuredContent: { error: message },
              isError: true,
            },
          });
        }
      }

      default:
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          error: { code: -32601, message: `Method not found: ${rpc.method}` },
        });
    }
  });
}

const isEntrypoint =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isEntrypoint) {
  const bind = process.env.BIND || "127.0.0.1";
  const port = Number(process.env.PORT || 3335);
  const apiBase = process.env.PEARL_API_BASE || "https://api.pearl.observer";
  const server = createRemoteMcpServer({
    apiBase,
    timeoutMs: Number(process.env.UPSTREAM_TIMEOUT_MS || 12000),
  });
  server.listen(port, bind, () => {
    console.log(
      `[${SERVER_NAME}] listening on http://${bind}:${port}/mcp -> ${apiBase}`,
    );
  });
}
