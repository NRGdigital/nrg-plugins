import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  EXPLORER_OVERVIEW_HTML,
  EXPLORER_OVERVIEW_URI,
  LEADERBOARD_HTML,
  LEADERBOARD_URI,
  MCP_APP_MIME,
} from "./ui-apps.ts";

const SERVER_NAME = "pearl-observer-remote";
const SERVER_VERSION = "1.3.0";
const DEFAULT_PROTOCOL = "2025-11-25";
const LATEST_PROTOCOL = "2026-07-28";
const MAX_BODY_BYTES = 256 * 1024;
const PEARL_CAP = 2_100_000_000;
const PEARL_HALF = 650_226;
const PEARL_TARGET_SEC = 194;

export type RemoteConfig = {
  apiBase: string;
  webBase?: string;
  timeoutMs: number;
};

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

const RESOURCES = [
  {
    uri: EXPLORER_OVERVIEW_URI,
    name: "Pearl Observer Mainnet Explorer Overview",
    description:
      "Monochrome + rose KPI strip, recent confirmed pearl orbs, and 100-pearl interactive SVG activity chart (Compute, Difficulty, Interval).",
    mimeType: MCP_APP_MIME,
    _meta: { ui: { prefersBorder: false } },
  },
  {
    uri: LEADERBOARD_URI,
    name: "Pearl Observer Pool & Miner Benchmarks",
    description:
      "Monochrome + rose Pool Score and Miner Software Score leaderboard tables with pillar comparison bars and clickable pearl.observer links.",
    mimeType: MCP_APP_MIME,
    _meta: { ui: { prefersBorder: false } },
  },
] as const;

const TOOLS = [
  {
    name: "get_network_overview",
    description:
      "Fetch Pearl mainnet overview: network compute (EH/s + 24h delta), difficulty, 100-pearl cadence vs 194s target, supply issued (M / 2.1B PRL, %, subsidy), and mempool summary (txs, MB, median PRL/kB fee), with clickable pearl.observer links.",
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: {
      ui: { resourceUri: EXPLORER_OVERVIEW_URI },
      "ui/resourceUri": EXPLORER_OVERVIEW_URI,
    },
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_mempool_status",
    description:
      "Inspect the next projected pearl (~height, ETA, tx count, kB size, total PRL out), projected slot queue, fee tiers (PRL/kB), and live pending transaction feed with clickable tx links.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 40,
          default: 20,
          description: "Maximum pending transactions to include.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_recent_pearls",
    description:
      "List latest confirmed pearls (#height, pool/miner tag such as GPUpool/pearld/pearl-compute, tx count, size, reward PRL, age) plus 100-pearl Compute, Difficulty, and Interval activity series.",
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: {
      ui: { resourceUri: EXPLORER_OVERVIEW_URI },
      "ui/resourceUri": EXPLORER_OVERVIEW_URI,
    },
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          default: 10,
          description: "Number of recent confirmed pearls to return (up to 20).",
        },
        start_height: {
          type: "integer",
          minimum: 0,
          description: "Optional starting pearl height to browse descending from.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_pearl_details",
    description:
      "Lookup a confirmed pearl by height or 64-character block hash: header fields, coinbase tag & pool attribution, proof commitment & certificate version, reward/fees, and included transactions.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: ["string", "integer"],
          description: "Pearl height (e.g. 153500) or 64-character hex pearl hash.",
        },
        page: {
          type: "integer",
          minimum: 0,
          default: 0,
          description: "Zero-based transaction page (20 rows per page).",
        },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "get_transaction",
    description:
      "Lookup a PRL transaction by 64-character TXID: inputs, outputs, amount, fee, PRL/kB fee rate, byte/vbyte size, confirmations, and containing pearl.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        txid: {
          type: "string",
          description: "64-character hexadecimal PRL transaction ID.",
        },
      },
      required: ["txid"],
      additionalProperties: false,
    },
  },
  {
    name: "get_address_info",
    description:
      "Lookup a mainnet PRL address (prl1... or P...): confirmed balance, pending net amount, total received/sent, transaction count, and recent payouts/transfers.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        address: {
          type: "string",
          description: "Mainnet PRL address (e.g. prl1...).",
        },
        page: {
          type: "integer",
          minimum: 0,
          default: 0,
          description: "Zero-based transaction history page (20 rows per page).",
        },
      },
      required: ["address"],
      additionalProperties: false,
    },
  },
  {
    name: "get_mining_stats",
    description:
      "Fetch Pearl mining analytics: 24h & 1w pool rankings and hashrate shares (with dedicated /pool/<id> and /mining?pool=<slug> links), optional pool detail lookup, difficulty history, reward stats, next subsidy halving milestone countdown, and FP8 readiness tracking.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["1w", "1m", "1y"],
          default: "1m",
          description: "Difficulty history time range.",
        },
        pool: {
          type: "string",
          description: "Optional pool slug/name filter to highlight (e.g. gpupool).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_pool_details",
    description:
      "Fetch a dedicated Pearl mining pool landing page record via /api/pool/<id>: total pearls won, total PRL mined, 24h & 7d dominance/estimated hashrate, daily history points, and paginated pearls won.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Pool ID, display name, or Stratum host (e.g. kryptex, gpupool, pearld, prl.gpupool.org).",
        },
        page: {
          type: "integer",
          minimum: 0,
          default: 0,
          description: "Zero-based pearls-won page (20 rows per page).",
        },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "get_supply_and_holders",
    description:
      "Inspect PRL emission curve, circulating vs 2.1B max supply, balance tier distribution, and Top 100 funded PRL holder addresses with direct pearl.observer links.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        top_holders_limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          default: 25,
          description: "Number of top funded PRL holders to include (1-100).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_benchmarks",
    description:
      "Fetch verified Pearl Observer Pool Scores (Payout Honesty, Job Speed, Stability, Transparency), Miner Software Scores (DevFee Honesty, Hashrate Honesty, Job-Switch Efficiency), and optional specific audit receipt lookup by audit_id.",
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: {
      ui: { resourceUri: LEADERBOARD_URI },
      "ui/resourceUri": LEADERBOARD_URI,
    },
    inputSchema: {
      type: "object",
      properties: {
        audit_id: {
          type: "string",
          description: "Optional specific audit receipt_id to inspect in full.",
        },
        pool_host: {
          type: "string",
          description: "Optional case-insensitive pool host filter (e.g. gpupool).",
        },
        software: {
          type: "string",
          description: "Optional case-insensitive miner software filter (e.g. BzMiner).",
        },
        gpu: {
          type: "string",
          description: "Optional case-insensitive GPU model filter (e.g. RTX 4090 or R9700).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          default: 25,
          description: "Maximum rows per leaderboard table.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_gpu_benchmarks",
    description:
      "Fetch the Pearl Observer share-calibrated GPU TH/s Index (/api/audits/gpus): median verified TH/s, P25-P75 quartiles, median efficiency (TH/W), top miner software + binary SHA-256 prefix, sample counts, and audited hours per GPU model.",
    annotations: READ_ONLY_ANNOTATIONS,
    _meta: {
      ui: { resourceUri: LEADERBOARD_URI },
      "ui/resourceUri": LEADERBOARD_URI,
    },
    inputSchema: {
      type: "object",
      properties: {
        vendor: {
          type: "string",
          enum: ["all", "NVIDIA", "AMD", "Intel"],
          default: "all",
          description: "Optional GPU vendor filter.",
        },
        gpu: {
          type: "string",
          description: "Optional case-insensitive GPU model substring filter (e.g. 4090 or R9700).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          default: 25,
          description: "Maximum GPU models to return.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "search_pearl_explorer",
    description:
      "Universal Pearl Observer search auto-routing a pearl height (#153500), 64-hex block hash, 64-hex TXID, prl1... address, or pool slug/name to live chain data and canonical pearl.observer links.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Pearl height, 64-char block hash or TXID, PRL address, or pool slug/name.",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
] as const;

function webRoot(cfg: RemoteConfig): string {
  return (cfg.webBase || process.env.PEARL_WEB_BASE || "https://pearl.observer").replace(/\/$/, "");
}

export function poolSlug(raw: string): string {
  let s = raw
    .toLowerCase()
    .trim()
    .replace(/^[a-z0-9+.-]+:\/\//, "")
    .split("/")[0]
    .replace(/:\d+$/, "");
  if (s.includes("gpupool") && s.includes("solo")) return "gpupool-solo";
  if (s.includes("gpupool")) return "gpupool";
  if (s.includes("peryn")) return "peryn";
  if (s.includes("kryptex")) return "kryptex";
  if (s.includes("herominers")) return "herominers";
  if (s.includes("luckypool")) return "luckypool";
  if (s.includes("pearlhash")) return "pearlhash";
  if (s.includes("pearlfortune") || s.includes("pearl-fortune") || s.includes("pearl fortune")) {
    return "pearl-fortune";
  }
  if (s.includes("f2pool")) return "f2pool";
  if (s.includes("jetskipool")) return "jetskipool";
  if (s.includes("skypool")) return "skypool";
  if (s.includes("alphapool")) return "alphapool";
  if (
    s.includes("rabidmining") ||
    s.includes("rabidpool") ||
    s.includes("rabid-mining") ||
    s.includes("rabid mining")
  ) {
    return "rabid-mining";
  }
  if (s.includes("grandpool") || s.includes("grand-pool") || s.includes("grand pool")) {
    return "grand-pool";
  }
  if (s.includes("2miners")) return "2miners";

  for (let i = 0; i < 3; i++) {
    const next = s.replace(
      /^(?:us|eu|asia|na|sa|au|de|sg|hk|jp|ca|uk|fr|fi|ru|stratum|pool|prl|prlpool|pearl|mine|mining)\./,
      "",
    );
    if (next === s) break;
    s = next;
  }
  return s
    .replace(/\.(org|com|net|io|ai|xyz|tech|network)$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function poolNameFromTag(tag: string): string {
  const normalized = (tag || "").toLowerCase();
  if (normalized.includes("/gpupool.org solo/")) return "GPUpool Solo";
  if (normalized.includes("gpupool.org")) return "GPUpool";
  for (const name of [
    "Kryptex",
    "HeroMiners",
    "F2Pool",
    "gpupool.org",
    "pearl-compute",
    "pearl-pool",
    "NiceHash",
    "ViaBTC",
    "AntPool",
    "Luxor",
    "Solo",
  ]) {
    if (normalized.includes(name.toLowerCase())) return name;
  }
  if (tag.includes("pearld")) return "pearld";
  return tag.match(/\/([a-z][\w.-]{2,20})\//i)?.[1] || "Unknown";
}

function pearlSubsidy(height: number): number {
  if (height <= 0) return 0;
  const n = BigInt(PEARL_HALF + height);
  return Number((BigInt(PEARL_CAP) * 100000000n * BigInt(PEARL_HALF)) / (n * (n - 1n))) / 1e8;
}

function nextSubsidyMilestone(height: number) {
  const first = Math.round(pearlSubsidy(1) * 1e8);
  const current = Math.round(pearlSubsidy(Math.max(height, 1)) * 1e8);
  if (current === 0) return null;
  let level = 1;
  let threshold = Math.floor(first / 2);
  while (threshold > 0 && current <= threshold) {
    level++;
    threshold = Math.floor(first / 2 ** level);
  }
  let low = height + 1;
  let high = Math.max(2, low * 2);
  while (Math.round(pearlSubsidy(high) * 1e8) > threshold) high *= 2;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (Math.round(pearlSubsidy(mid) * 1e8) <= threshold) high = mid;
    else low = mid + 1;
  }
  const remaining = low - height;
  return {
    target_height: low,
    remaining_pearls: remaining,
    estimated_seconds: remaining * PEARL_TARGET_SEC,
    milestone_subsidy_prl: pearlSubsidy(low),
    halving_level: level,
    fraction_of_initial: `1/${2 ** level}`,
  };
}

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
  if (typeof parsed === "object" && parsed !== null && "error" in parsed) {
    throw new Error(String((parsed as { error: unknown }).error));
  }
  return parsed;
}

type StateResponse = {
  sim?: boolean;
  ready?: boolean;
  updated?: number;
  headers?: number;
  peers?: number;
  rate?: number;
  delta?: number | null;
  count?: number;
  bytes?: number;
  usage?: number;
  median?: number;
  points?: Array<{ height: number; time: number; difficulty: number; interval: number; rate: number }>;
  recent?: Array<{
    height: number;
    hash: string;
    time: number;
    difficulty: number;
    size: number;
    vsize?: number;
    tag: string;
    reward: number;
    count: number;
  }>;
  pending?: Array<{ id: string; time: number; size: number; vsize?: number; amount: number; fee?: number }>;
  slots?: Array<{ count: number; size: number; amount: number }>;
};

async function runTool(
  cfg: RemoteConfig,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const web = webRoot(cfg);
  const pearlUrl = (id: string | number) => `${web}/pearl/${encodeURIComponent(String(id))}`;
  const txUrl = (txid: string) => `${web}/tx/${encodeURIComponent(txid)}`;
  const addrUrl = (addr: string) => `${web}/address/${encodeURIComponent(addr)}`;
  const poolUrl = (hostOrName: string) => {
    const slug = poolSlug(hostOrName);
    return slug ? `${web}/pool/${encodeURIComponent(slug)}` : `${web}/mining`;
  };
  const poolMiningUrl = (hostOrName: string) => {
    const slug = poolSlug(hostOrName);
    return slug ? `${web}/mining?pool=${encodeURIComponent(slug)}` : `${web}/mining`;
  };

  switch (name) {
    case "get_network_overview": {
      const [stateRes, miningRes, supplyRes] = await Promise.allSettled([
        fetchJson(cfg.apiBase, "/api/state", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/mining/summary", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/supply/summary", cfg.timeoutMs),
      ]);
      const state = stateRes.status === "fulfilled" ? (stateRes.value as StateResponse) : null;
      const mining =
        miningRes.status === "fulfilled" ? (miningRes.value as Record<string, unknown>) : null;
      const supply =
        supplyRes.status === "fulfilled" ? (supplyRes.value as Record<string, unknown>) : null;
      if (!state && !mining && !supply) {
        throw new Error("All Pearl Observer upstream endpoints are unreachable.");
      }

      const recent = state?.recent ?? [];
      const head = recent[0];
      const height = state?.headers ?? head?.height ?? Number(supply?.height ?? 0);
      const pts = state?.points ?? [];
      const cadenceAvg = pts.length
        ? Math.round(pts.reduce((sum, p) => sum + p.interval, 0) / pts.length)
        : null;
      const rateHs = Number(state?.rate ?? 0);
      const circulatingPrl = supply?.circulating
        ? Number(supply.circulating)
        : height > 0
          ? (PEARL_CAP * height) / (PEARL_HALF + height)
          : 0;
      const issuedPct =
        supply?.percent != null ? Number(supply.percent) : (circulatingPrl / PEARL_CAP) * 100;
      const subsidyPrl = supply?.subsidy != null ? Number(supply.subsidy) : pearlSubsidy(height);
      const nowSec = Math.floor(Date.now() / 1000);

      return {
        source: cfg.apiBase,
        network: {
          live: state ? !state.sim : false,
          ready: Boolean(state?.ready),
          height,
          tip_hash: head?.hash ?? null,
          peers: state?.peers ?? null,
          compute_hs: rateHs,
          compute_ehs: Math.round((rateHs / 1e18) * 1000) / 1000,
          delta_24h_pct: state?.delta ?? null,
          difficulty: head?.difficulty ?? null,
          cadence_avg_sec: cadenceAvg,
          cadence_sample_pearls: pts.length,
          target_cadence_sec: PEARL_TARGET_SEC,
        },
        supply: {
          circulating_prl: Math.round(circulatingPrl * 1e8) / 1e8,
          circulating_millions: Math.round((circulatingPrl / 1e6) * 100) / 100,
          max_supply_prl: PEARL_CAP,
          issued_pct: Math.round(issuedPct * 100) / 100,
          subsidy_prl: Math.round(subsidyPrl * 1e8) / 1e8,
          daily_issuance_prl:
            supply?.daily != null
              ? Number(supply.daily)
              : Math.round(((subsidyPrl * 86400) / PEARL_TARGET_SEC) * 100) / 100,
          funded_addresses: supply?.funded ?? null,
        },
        mempool: {
          tx_count: state?.count ?? 0,
          bytes: state?.bytes ?? 0,
          usage_mb: Math.round(((state?.usage ?? state?.bytes ?? 0) / 1e6) * 10000) / 10000,
          median_fee_prl_per_kb: state?.median ?? 0,
        },
        recent_pearls: recent.slice(0, 8).map((p) => ({
          height: p.height,
          hash: p.hash,
          pool_name: poolNameFromTag(p.tag),
          tag: p.tag,
          tx_count: p.count,
          size_bytes: p.size,
          reward_prl: p.reward,
          age_sec: Math.max(0, nowSec - p.time),
          pearl_url: pearlUrl(p.height),
          pool_url: poolUrl(poolNameFromTag(p.tag)),
          pool_mining_url: poolMiningUrl(poolNameFromTag(p.tag)),
        })),
        activity_points: pts.map((p) => ({
          height: p.height,
          time: p.time,
          rate_hs: p.rate,
          difficulty: p.difficulty,
          interval_sec: p.interval,
        })),
        mining_summary: mining,
        links: {
          explorer_url: `${web}/`,
          network_url: `${web}/network`,
          ledger_url: `${web}/pearls`,
          mining_url: `${web}/mining`,
          supply_url: `${web}/supply`,
          benchmarks_url: `${web}/benchmarks`,
          ...(head ? { tip_pearl_url: pearlUrl(head.height) } : {}),
        },
      };
    }

    case "get_mempool_status": {
      const state = (await fetchJson(cfg.apiBase, "/api/state", cfg.timeoutMs)) as StateResponse;
      const tipHeight = state.recent?.[0]?.height ?? state.headers ?? 0;
      const limit = Math.max(1, Math.min(40, Number(args.limit ?? 20) || 20));
      const slots = (state.slots ?? []).map((s, idx) => {
        const projHeight = tipHeight + idx + 1;
        return {
          slot_index: idx,
          projected_height: projHeight,
          label: `~${projHeight}`,
          eta_sec: PEARL_TARGET_SEC * (idx + 1),
          tx_count: s.count,
          size_kb: Math.round((s.size / 1000) * 100) / 100,
          total_prl_out: Math.round(s.amount * 1e8) / 1e8,
          pearl_url: pearlUrl(`~${projHeight}`),
        };
      });
      const nextProjected = slots[0] ?? {
        slot_index: 0,
        projected_height: tipHeight + 1,
        label: `~${tipHeight + 1}`,
        eta_sec: PEARL_TARGET_SEC,
        tx_count: 0,
        size_kb: 0,
        total_prl_out: 0,
        pearl_url: pearlUrl(`~${tipHeight + 1}`),
      };

      const pending = (state.pending ?? []).slice(0, limit).map((t) => {
        const feeRate = t.size > 0 && t.fee != null ? ((t.fee * 1000) / t.size) : 0;
        return {
          txid: t.id,
          amount_prl: t.amount,
          fee_prl: t.fee ?? 0,
          fee_prl_per_kb: Math.round(feeRate * 1e8) / 1e8,
          size_bytes: t.size,
          vsize: t.vsize ?? t.size,
          time: t.time,
          tx_url: txUrl(t.id),
        };
      });

      const rates = pending.map((t) => t.fee_prl_per_kb).sort((a, b) => a - b);
      const tier = (label: string, slice: number[]) => ({
        label,
        count: slice.length,
        min_prl_per_kb: slice.length ? slice[0] : 0,
        max_prl_per_kb: slice.length ? slice[slice.length - 1] : 0,
      });
      const cut1 = Math.floor(rates.length / 3);
      const cut2 = Math.floor((rates.length * 2) / 3);

      return {
        source: cfg.apiBase,
        tx_count: state.count ?? pending.length,
        bytes: state.bytes ?? 0,
        usage_mb: Math.round(((state.usage ?? state.bytes ?? 0) / 1e6) * 10000) / 10000,
        median_fee_prl_per_kb: state.median ?? 0,
        next_projected_pearl: nextProjected,
        projected_slots: slots,
        fee_tiers: [
          tier("low", rates.slice(0, cut1)),
          tier("standard", rates.slice(cut1, cut2)),
          tier("priority", rates.slice(cut2)),
        ],
        pending_txs: pending,
        links: {
          explorer_url: `${web}/`,
          next_projected_url: nextProjected.pearl_url,
        },
      };
    }

    case "get_recent_pearls": {
      const limit = Math.max(1, Math.min(20, Number(args.limit ?? 10) || 10));
      const state = (await fetchJson(cfg.apiBase, "/api/state", cfg.timeoutMs)) as StateResponse;
      const tipHeight = state.recent?.[0]?.height ?? state.headers ?? 0;
      const startHeight =
        args.start_height !== undefined ? Number(args.start_height) : tipHeight;
      let rawPearls = state.recent ?? [];
      if (args.start_height !== undefined || limit > rawPearls.length) {
        if (Number.isInteger(startHeight) && startHeight >= 0) {
          try {
            const list = (await fetchJson(
              cfg.apiBase,
              `/api/pearls/${startHeight}`,
              cfg.timeoutMs,
            )) as StateResponse["recent"];
            if (Array.isArray(list) && list.length > 0) rawPearls = list;
          } catch {
            // Fall back to state.recent if ledger range query is unavailable.
          }
        }
      }
      const nowSec = Math.floor(Date.now() / 1000);
      const pearls = rawPearls.slice(0, limit).map((p) => {
        const poolName = poolNameFromTag(p.tag);
        return {
          height: p.height,
          hash: p.hash,
          pool_name: poolName,
          tag: p.tag,
          tx_count: p.count,
          size_bytes: p.size,
          reward_prl: p.reward,
          difficulty: p.difficulty,
          time: p.time,
          age_sec: Math.max(0, nowSec - p.time),
          pearl_url: pearlUrl(p.height),
          pool_url: poolUrl(poolName),
          pool_mining_url: poolMiningUrl(poolName),
        };
      });
      const activitySeries = (state.points ?? []).map((p) => ({
        height: p.height,
        time: p.time,
        rate_hs: p.rate,
        difficulty: p.difficulty,
        interval_sec: p.interval,
      }));
      return {
        source: cfg.apiBase,
        count: pearls.length,
        pearls,
        activity_series: activitySeries,
        links: {
          explorer_url: `${web}/`,
          ledger_url: `${web}/pearls`,
          mining_url: `${web}/mining`,
          ...(pearls[0] ? { latest_pearl_url: pearls[0].pearl_url } : {}),
        },
      };
    }

    case "get_pearl_details": {
      const id = String(args.id ?? "").trim().replace(/^#/, "");
      if (!/^(\d{1,9}|[a-fA-F0-9]{64})$/.test(id)) {
        throw new Error("Invalid pearl id: expected integer height or 64-character hex hash.");
      }
      const page = Math.max(0, Number(args.page ?? 0) || 0);
      const detail = (await fetchJson(
        cfg.apiBase,
        `/api/pearl/${encodeURIComponent(id)}?page=${page}`,
        cfg.timeoutMs,
      )) as {
        p: {
          height: number;
          hash: string;
          previousblockhash?: string;
          time: number;
          difficulty: number;
          merkleroot: string;
          bits: string;
          version: number;
          proofcommitment?: string;
          size: number;
          vsize: number;
          weight?: number;
          tag: string;
          reward: number;
          count: number;
        };
        rows: Array<{ id: string; time: number; size: number; amount: number; fee?: number }>;
        proofInspector?: Record<string, unknown>;
      };
      const poolName = poolNameFromTag(detail.p.tag);
      return {
        source: cfg.apiBase,
        pearl: {
          ...detail.p,
          pool_name: poolName,
          pearl_url: pearlUrl(detail.p.height),
          pool_url: poolUrl(poolName),
          pool_mining_url: poolMiningUrl(poolName),
        },
        proof_inspector: detail.proofInspector ?? null,
        page,
        transactions: (detail.rows ?? []).map((r) => ({
          ...r,
          tx_url: txUrl(r.id),
        })),
        links: {
          pearl_url: pearlUrl(detail.p.height),
          pearl_hash_url: pearlUrl(detail.p.hash),
          ...(detail.p.previousblockhash
            ? { previous_pearl_url: pearlUrl(detail.p.previousblockhash) }
            : {}),
          pool_url: poolUrl(poolName),
          pool_mining_url: poolMiningUrl(poolName),
        },
      };
    }

    case "get_transaction": {
      const txid = String(args.txid ?? "").trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(txid)) {
        throw new Error("Invalid txid: expected 64-character hexadecimal string.");
      }
      const [txRaw, stateRes] = await Promise.all([
        fetchJson(cfg.apiBase, `/api/tx/${txid}`, cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/state", cfg.timeoutMs).catch(() => null),
      ]);
      const tx = txRaw as {
        id: string;
        time: number;
        size: number;
        vsize: number;
        amount: number;
        fee?: number;
        height?: number;
        pearl?: string;
        inputs: Array<{ address: string; value: number | null; source?: string; index: number }>;
        outputs: Array<{ address: string; value: number | null; index: number; label?: string }>;
      };
      const tipHeight = (stateRes as StateResponse | null)?.recent?.[0]?.height;
      const confirmations =
        tx.height != null && tipHeight != null && tipHeight >= tx.height
          ? tipHeight - tx.height + 1
          : 0;
      const feePrlPerKb =
        tx.fee != null && tx.size > 0
          ? Math.round(((tx.fee * 1000) / tx.size) * 1e8) / 1e8
          : null;

      return {
        source: cfg.apiBase,
        txid: tx.id,
        time: tx.time,
        amount_prl: tx.amount,
        fee_prl: tx.fee ?? null,
        fee_prl_per_kb: feePrlPerKb,
        size_bytes: tx.size,
        vsize: tx.vsize,
        height: tx.height ?? null,
        pearl_hash: tx.pearl ?? null,
        confirmations,
        inputs: (tx.inputs ?? []).map((i) => ({
          ...i,
          ...(i.address ? { address_url: addrUrl(i.address) } : {}),
          ...(i.source ? { source_tx_url: txUrl(i.source) } : {}),
        })),
        outputs: (tx.outputs ?? []).map((o) => ({
          ...o,
          ...(o.address ? { address_url: addrUrl(o.address) } : {}),
        })),
        links: {
          tx_url: txUrl(tx.id),
          ...(tx.height != null
            ? { pearl_url: pearlUrl(tx.height) }
            : tx.pearl
              ? { pearl_url: pearlUrl(tx.pearl) }
              : {}),
        },
      };
    }

    case "get_address_info": {
      const address = String(args.address ?? "").trim();
      if (!/^(prl1[a-z0-9]{10,85}|P[1-9A-HJ-NP-Za-km-z]{24,49})$/.test(address)) {
        throw new Error("Invalid PRL address: expected mainnet prl1... or P... address.");
      }
      const page = Math.max(0, Number(args.page ?? 0) || 0);
      const w = (await fetchJson(
        cfg.apiBase,
        `/api/address/${encodeURIComponent(address)}?page=${page}`,
        cfg.timeoutMs,
      )) as {
        received: number | string;
        sent: number | string;
        balance: number | string;
        pending: number;
        total: number;
        rows: Array<{ id: string; time: number; size: number; amount: number; height?: number; net?: number }>;
      };
      return {
        source: cfg.apiBase,
        address,
        balance_prl: String(w.balance),
        pending_prl: w.pending,
        total_received_prl: String(w.received),
        total_sent_prl: String(w.sent),
        tx_total: w.total,
        page,
        transactions: (w.rows ?? []).map((r) => ({
          ...r,
          tx_url: txUrl(r.id),
          ...(r.height != null ? { pearl_url: pearlUrl(r.height) } : {}),
        })),
        links: {
          address_url: addrUrl(address),
          explorer_url: `${web}/`,
        },
      };
    }

    case "get_mining_stats": {
      const period = ["1w", "1m", "1y"].includes(String(args.period))
        ? String(args.period)
        : "1m";
      const poolFilter =
        typeof args.pool === "string" && args.pool.trim() ? poolSlug(args.pool) : "";
      const [summaryRes, poolsRes, histRes] = await Promise.all([
        fetchJson(cfg.apiBase, "/api/mining/summary", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/mining/pools", cfg.timeoutMs),
        fetchJson(
          cfg.apiBase,
          `/api/mining/difficulty-history?period=${period}`,
          cfg.timeoutMs,
        ),
      ]);
      const summary = summaryRes as {
        current: { height: number; difficulty: number; time: number };
        rewards: number;
        fees: number | null;
        txs: number;
        examined: number;
        duration: number;
        change24: number | null;
        change7: number | null;
        checkpoints: Array<Record<string, unknown>>;
      };
      const poolsMap = poolsRes as Record<
        "24h" | "1w",
        {
          total: number;
          pools: Array<{
            name: string;
            url?: string;
            pearls: number;
            share: number;
            compute: number;
            meanSize: number;
            last: number;
          }>;
        }
      >;
      const enrichPool = (p: (typeof poolsMap)["24h"]["pools"][number]) => ({
        ...p,
        pool_slug: poolSlug(p.name),
        share_pct: Math.round(p.share * 10000) / 100,
        pool_url: poolUrl(p.name),
        pool_mining_url: poolMiningUrl(p.name),
        last_pearl_url: pearlUrl(p.last),
      });

      const currentHeight = summary.current?.height ?? 0;
      const milestone = nextSubsidyMilestone(currentHeight);
      const history = Array.isArray(histRes) ? histRes : [];
      let poolDetail: unknown = null;
      if (poolFilter) {
        try {
          poolDetail = await fetchJson(
            cfg.apiBase,
            `/api/pool/${encodeURIComponent(poolFilter)}?page=0`,
            cfg.timeoutMs,
          );
        } catch {
          poolDetail = null;
        }
      }

      return {
        source: cfg.apiBase,
        current_height: currentHeight,
        current_difficulty: summary.current?.difficulty ?? null,
        difficulty_change_24h_pct: summary.change24,
        difficulty_change_7d_pct: summary.change7,
        rewards_window: {
          examined_pearls: summary.examined,
          duration_sec: summary.duration,
          total_rewards_prl: summary.rewards,
          total_fees_prl: summary.fees,
          standard_txs: summary.txs,
        },
        halving_milestone: milestone
          ? {
              ...milestone,
              target_pearl_url: pearlUrl(milestone.target_height),
            }
          : null,
        fp8_readiness: {
          active_certificate_version: currentHeight >= 99000 ? "V3" : currentHeight >= 71935 ? "V2" : "V1",
          fp8_status: "unscheduled",
          note: "FP8 certificate activation is unscheduled in pinned Pearl mainnet consensus rules; chain throughput cannot be inferred separately from V3 matrix work.",
          consensus_cutovers: {
            v2_height: 71935,
            dense_only_height: 91630,
            rank_penalty_height: 96251,
            v3_height: 99000,
          },
        },
        pools_24h: {
          total_pearls: poolsMap["24h"]?.total ?? 0,
          pools: (poolsMap["24h"]?.pools ?? []).map(enrichPool),
        },
        pools_1w: {
          total_pearls: poolsMap["1w"]?.total ?? 0,
          pools: (poolsMap["1w"]?.pools ?? []).map(enrichPool),
        },
        difficulty_history: {
          period,
          points_count: history.length,
          points: history.slice(-60),
        },
        ...(poolDetail ? { pool_detail: poolDetail } : {}),
        links: {
          mining_url: `${web}/mining`,
          ...(poolFilter
            ? {
                pool_url: poolUrl(poolFilter),
                highlighted_pool_url: poolMiningUrl(poolFilter),
              }
            : {}),
          benchmarks_url: `${web}/benchmarks`,
          ...(milestone ? { next_milestone_pearl_url: pearlUrl(milestone.target_height) } : {}),
        },
      };
    }

    case "get_pool_details": {
      const rawId = String(args.id ?? "").trim();
      const id = poolSlug(rawId).slice(0, 21);
      if (!/^[a-z0-9][a-z0-9._-]{0,20}$/.test(id)) {
        throw new Error("Invalid pool id: expected pool slug, name, or hostname.");
      }
      const page = Math.max(0, Number(args.page ?? 0) || 0);
      try {
        const detail = (await fetchJson(
          cfg.apiBase,
          `/api/pool/${encodeURIComponent(id)}?page=${page}`,
          cfg.timeoutMs,
        )) as {
          name: string;
          url?: string;
          total: number;
          reward: string;
          from: number;
          daily: { pearls: number; share: number; compute: number };
          weekly: { pearls: number; share: number; compute: number };
          history: Array<{ time: number; pearls: number; share: number; compute: number }>;
          rows: Array<{ height: number; hash: string; time: number; size: number; reward: number; count: number; tag: string }>;
        };
        return {
          source: cfg.apiBase,
          found: true,
          pool_id: id,
          name: detail.name,
          website_url: detail.url ?? null,
          total_pearls_won: detail.total,
          total_reward_prl: detail.reward,
          indexed_from_height: detail.from,
          daily: {
            ...detail.daily,
            share_pct: Math.round(detail.daily.share * 10000) / 100,
          },
          weekly: {
            ...detail.weekly,
            share_pct: Math.round(detail.weekly.share * 10000) / 100,
          },
          history_points: (detail.history ?? []).slice(-30),
          page,
          pearls_won: (detail.rows ?? []).map((p) => ({
            ...p,
            pearl_url: pearlUrl(p.height),
          })),
          links: {
            pool_url: poolUrl(id),
            pool_mining_url: poolMiningUrl(id),
            mining_url: `${web}/mining`,
            benchmarks_url: `${web}/benchmarks`,
          },
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/not found/i.test(msg)) {
          return {
            source: cfg.apiBase,
            found: false,
            pool_id: id,
            message: msg,
            links: {
              pool_url: poolUrl(id),
              pool_mining_url: poolMiningUrl(id),
              mining_url: `${web}/mining`,
              benchmarks_url: `${web}/benchmarks`,
            },
          };
        }
        throw err;
      }
    }

    case "get_supply_and_holders": {
      const limit = Math.max(1, Math.min(100, Number(args.top_holders_limit ?? 25) || 25));
      const [summary, tiers, holders, emission] = await Promise.all([
        fetchJson(cfg.apiBase, "/api/supply/summary", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/supply/tiers", cfg.timeoutMs),
        fetchJson(cfg.apiBase, `/api/supply/holders?limit=${limit}`, cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/api/supply/emission", cfg.timeoutMs),
      ]);
      const holderRows = (
        holders as Array<{
          address: string;
          balance: string;
          percent: number;
          txCount: number;
          lastHeight: number;
          entity: string | null;
        }>
      ).map((h, idx) => ({
        rank: idx + 1,
        ...h,
        address_url: addrUrl(h.address),
        last_pearl_url: pearlUrl(h.lastHeight),
      }));
      const emList = Array.isArray(emission) ? emission : [];
      return {
        source: cfg.apiBase,
        summary,
        tiers,
        top_holders: holderRows,
        emission_curve_points: emList.filter((_, i) => i % Math.max(1, Math.floor(emList.length / 24)) === 0),
        links: {
          supply_url: `${web}/supply`,
          explorer_url: `${web}/`,
        },
      };
    }

    case "get_benchmarks": {
      const auditId = typeof args.audit_id === "string" ? args.audit_id.trim() : "";
      if (auditId) {
        if (!/^[a-zA-Z0-9_-]{8,64}$/.test(auditId)) {
          throw new Error("Invalid audit_id: expected 8-64 alphanumeric/hex characters.");
        }
        const rec = (await fetchJson(
          cfg.apiBase,
          `/v1/audits/${encodeURIComponent(auditId)}`,
          cfg.timeoutMs,
        )) as {
          receipt_id: string;
          receipt?: {
            pool?: { host?: string };
            miner?: { expected_wallet?: string };
          };
        };
        const poolHost = rec.receipt?.pool?.host || "";
        const wallet = rec.receipt?.miner?.expected_wallet || "";
        return {
          source: cfg.apiBase,
          audit_receipt: rec,
          links: {
            benchmarks_url: `${web}/benchmarks`,
            receipt_api_url: `${cfg.apiBase.replace(/\/$/, "")}/v1/audits/${encodeURIComponent(auditId)}`,
            ...(poolHost
              ? {
                  pool_url: poolUrl(poolHost),
                  pool_mining_url: poolMiningUrl(poolHost),
                }
              : {}),
            ...(wallet ? { wallet_url: addrUrl(wallet) } : {}),
          },
        };
      }

      const [data, gpuSettled] = await Promise.all([
        fetchJson(
          cfg.apiBase,
          "/v1/audits/leaderboard",
          cfg.timeoutMs,
        ) as Promise<{
          generated_at?: number;
          totals?: Record<string, unknown>;
          pools?: Array<Record<string, unknown>>;
          miners?: Array<Record<string, unknown>>;
          recent_receipts?: Array<Record<string, unknown>>;
        }>,
        fetchJson(cfg.apiBase, "/api/audits/gpus", cfg.timeoutMs).catch(() => null) as Promise<{
          totals?: Record<string, unknown>;
          gpus?: Array<Record<string, unknown>>;
        } | null>,
      ]);
      const limit = Math.max(1, Math.min(100, Number(args.limit ?? 25) || 25));
      const hostFilter =
        typeof args.pool_host === "string" ? args.pool_host.trim().toLowerCase() : "";
      const swFilter =
        typeof args.software === "string" ? args.software.trim().toLowerCase() : "";
      const gpuFilter =
        typeof args.gpu === "string" ? args.gpu.trim().toLowerCase() : "";

      let pools = (Array.isArray(data.pools) ? data.pools : []).map((p) => {
        const host = String(p.pool_host ?? "");
        return {
          ...p,
          pool_slug: poolSlug(host),
          pool_url: poolUrl(host),
          pool_mining_url: poolMiningUrl(host),
        };
      });
      if (hostFilter) {
        pools = pools.filter(
          (p) =>
            String(p.pool_host ?? "").toLowerCase().includes(hostFilter) ||
            p.pool_slug.includes(poolSlug(hostFilter)),
        );
      }

      let miners = Array.isArray(data.miners) ? data.miners : [];
      if (swFilter) {
        miners = miners.filter((m) =>
          String(m.software_name ?? "").toLowerCase().includes(swFilter),
        );
      }

      let gpuBenchmarks = Array.isArray(gpuSettled?.gpus) ? gpuSettled.gpus : [];
      if (gpuFilter) {
        gpuBenchmarks = gpuBenchmarks.filter((g) =>
          String(g.gpu_name ?? "").toLowerCase().includes(gpuFilter),
        );
      }

      const recentReceipts = (Array.isArray(data.recent_receipts) ? data.recent_receipts : [])
        .slice(0, limit)
        .map((r) => ({
          ...r,
          pool_url: poolUrl(String(r.pool_host ?? "")),
          pool_mining_url: poolMiningUrl(String(r.pool_host ?? "")),
          receipt_api_url: `${cfg.apiBase.replace(/\/$/, "")}/v1/audits/${encodeURIComponent(String(r.receipt_id ?? ""))}`,
        }));

      return {
        source: cfg.apiBase,
        generated_at: data.generated_at ?? Math.floor(Date.now() / 1000),
        totals: data.totals ?? null,
        gpu_totals: gpuSettled?.totals ?? null,
        pools: pools.slice(0, limit),
        miners: miners.slice(0, limit),
        gpu_benchmarks: gpuBenchmarks.slice(0, limit),
        recent_receipts: recentReceipts,
        links: {
          benchmarks_url: `${web}/benchmarks`,
          gpu_index_url: `${web}/benchmarks#gpu-index`,
          docs_url: `${web}/docs`,
          mining_url: `${web}/mining`,
          api_leaderboard_url: `${cfg.apiBase.replace(/\/$/, "")}/v1/audits/leaderboard`,
          api_gpus_url: `${cfg.apiBase.replace(/\/$/, "")}/api/audits/gpus`,
        },
      };
    }

    case "get_gpu_benchmarks": {
      const data = (await fetchJson(
        cfg.apiBase,
        "/api/audits/gpus",
        cfg.timeoutMs,
      )) as {
        generated_at?: number;
        totals?: Record<string, unknown>;
        gpus?: Array<Record<string, unknown>>;
      };
      const limit = Math.max(1, Math.min(100, Number(args.limit ?? 25) || 25));
      const vendorFilter =
        typeof args.vendor === "string" && args.vendor.trim().toLowerCase() !== "all"
          ? args.vendor.trim().toLowerCase()
          : "";
      const gpuFilter =
        typeof args.gpu === "string" ? args.gpu.trim().toLowerCase() : "";

      let gpus = Array.isArray(data.gpus) ? data.gpus : [];
      if (vendorFilter) {
        gpus = gpus.filter(
          (g) => String(g.vendor ?? "").toLowerCase() === vendorFilter,
        );
      }
      if (gpuFilter) {
        gpus = gpus.filter((g) =>
          String(g.gpu_name ?? "").toLowerCase().includes(gpuFilter),
        );
      }

      return {
        source: cfg.apiBase,
        generated_at: data.generated_at ?? Math.floor(Date.now() / 1000),
        totals: data.totals ?? null,
        gpus: gpus.slice(0, limit),
        links: {
          gpu_index_url: `${web}/benchmarks#gpu-index`,
          benchmarks_url: `${web}/benchmarks`,
          docs_url: `${web}/docs#gpu-index`,
          api_gpus_url: `${cfg.apiBase.replace(/\/$/, "")}/api/audits/gpus`,
        },
      };
    }

    case "search_pearl_explorer": {
      const raw = String(args.query ?? "").trim();
      if (!raw) throw new Error("Search query cannot be empty.");
      const cleaned = raw.replace(/^#/, "").replaceAll(",", "");

      // 1. Height
      if (/^\d{1,9}$/.test(cleaned)) {
        const result = await runTool(cfg, "get_pearl_details", { id: cleaned });
        return {
          matched_kind: "pearl",
          query: raw,
          canonical_url: pearlUrl(cleaned),
          result,
          links: { canonical_url: pearlUrl(cleaned), explorer_url: `${web}/` },
        };
      }

      // 2. Mainnet PRL address
      if (/^(prl1[a-z0-9]{10,85}|P[1-9A-HJ-NP-Za-km-z]{24,49})$/i.test(cleaned)) {
        const normalizedAddr = /^PRL1/.test(cleaned) ? cleaned.toLowerCase() : cleaned;
        const result = await runTool(cfg, "get_address_info", { address: normalizedAddr });
        return {
          matched_kind: "address",
          query: raw,
          canonical_url: addrUrl(normalizedAddr),
          result,
          links: { canonical_url: addrUrl(normalizedAddr), explorer_url: `${web}/` },
        };
      }

      // 3. 64-hex hash -> resolve via /api/search/{hash}
      if (/^[a-fA-F0-9]{64}$/.test(cleaned)) {
        const hash = cleaned.toLowerCase();
        const kind = (await fetchJson(cfg.apiBase, `/api/search/${hash}`, cfg.timeoutMs)) as string;
        if (kind === "pearl") {
          const result = await runTool(cfg, "get_pearl_details", { id: hash });
          return {
            matched_kind: "pearl",
            query: raw,
            canonical_url: pearlUrl(hash),
            result,
            links: { canonical_url: pearlUrl(hash), explorer_url: `${web}/` },
          };
        }
        const result = await runTool(cfg, "get_transaction", { txid: hash });
        return {
          matched_kind: "tx",
          query: raw,
          canonical_url: txUrl(hash),
          result,
          links: { canonical_url: txUrl(hash), explorer_url: `${web}/` },
        };
      }

      // 4. Pool slug / name lookup across mining pools, dedicated /api/pool/<id>, + benchmarks
      const slug = poolSlug(cleaned);
      const [poolsRes, benchRes, poolDetailRes] = await Promise.allSettled([
        fetchJson(cfg.apiBase, "/api/mining/pools", cfg.timeoutMs),
        fetchJson(cfg.apiBase, "/v1/audits/leaderboard", cfg.timeoutMs),
        slug
          ? fetchJson(cfg.apiBase, `/api/pool/${encodeURIComponent(slug)}?page=0`, cfg.timeoutMs)
          : Promise.reject(new Error("empty pool slug")),
      ]);
      const poolsData =
        poolsRes.status === "fulfilled"
          ? (poolsRes.value as Record<"24h" | "1w", { pools: Array<{ name: string; pearls: number; share: number; compute: number; last: number }> }>)
          : null;
      const benchData =
        benchRes.status === "fulfilled"
          ? (benchRes.value as { pools?: Array<Record<string, unknown>> })
          : null;
      const poolDetail = poolDetailRes.status === "fulfilled" ? poolDetailRes.value : null;

      const matchPool = (nameOrHost: string) => {
        const s = poolSlug(nameOrHost);
        return s === slug || s.includes(slug) || slug.includes(s);
      };
      const mining24h = poolsData?.["24h"]?.pools.filter((p) => matchPool(p.name)) ?? [];
      const mining1w = poolsData?.["1w"]?.pools.filter((p) => matchPool(p.name)) ?? [];
      const auditPools = (benchData?.pools ?? []).filter((p) =>
        matchPool(String(p.pool_host ?? "")),
      );
      const targetUrl = poolUrl(slug || cleaned);
      return {
        matched_kind: "pool",
        query: raw,
        pool_slug: slug,
        canonical_url: targetUrl,
        ...(poolDetail ? { pool_detail: poolDetail } : {}),
        mining_24h: mining24h.map((p) => ({
          ...p,
          pool_url: poolUrl(p.name),
          pool_mining_url: poolMiningUrl(p.name),
          last_pearl_url: pearlUrl(p.last),
        })),
        mining_1w: mining1w.map((p) => ({
          ...p,
          pool_url: poolUrl(p.name),
          pool_mining_url: poolMiningUrl(p.name),
          last_pearl_url: pearlUrl(p.last),
        })),
        benchmark_scores: auditPools,
        links: {
          canonical_url: targetUrl,
          pool_url: targetUrl,
          pool_mining_url: poolMiningUrl(slug || cleaned),
          mining_url: `${web}/mining`,
          benchmarks_url: `${web}/benchmarks`,
        },
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function serverCapabilities() {
  return {
    tools: { listChanged: false },
    resources: { subscribe: false, listChanged: false },
  };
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
    if (total > MAX_BODY_BYTES) throw new Error("PAYLOAD_TOO_LARGE");
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function createRemoteMcpServer(
  cfg: RemoteConfig = {
    apiBase: process.env.PEARL_API_BASE || "https://api.pearl.observer",
    webBase: process.env.PEARL_WEB_BASE || "https://pearl.observer",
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
        tools: TOOLS.length,
        resources: RESOURCES.length,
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
      case "server/discover":
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            protocolVersion: LATEST_PROTOCOL,
            capabilities: serverCapabilities(),
            serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
            tools: TOOLS,
            resources: RESOURCES,
          },
        });

      case "initialize": {
        const requested =
          typeof rpc.params?.protocolVersion === "string"
            ? rpc.params.protocolVersion
            : DEFAULT_PROTOCOL;
        const protocolVersion = [
          "2024-11-05",
          "2025-03-26",
          "2025-06-18",
          "2025-11-25",
          "2026-07-28",
        ].includes(requested)
          ? requested
          : DEFAULT_PROTOCOL;
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            protocolVersion,
            capabilities: serverCapabilities(),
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

      case "resources/list":
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          result: { resources: RESOURCES },
        });

      case "resources/read": {
        const uri = typeof rpc.params?.uri === "string" ? rpc.params.uri.trim() : "";
        if (uri === EXPLORER_OVERVIEW_URI) {
          return writeJson(res, 200, {
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              contents: [
                {
                  uri: EXPLORER_OVERVIEW_URI,
                  mimeType: MCP_APP_MIME,
                  text: EXPLORER_OVERVIEW_HTML,
                  _meta: { ui: { prefersBorder: false } },
                },
              ],
            },
          });
        }
        if (uri === LEADERBOARD_URI) {
          return writeJson(res, 200, {
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              contents: [
                {
                  uri: LEADERBOARD_URI,
                  mimeType: MCP_APP_MIME,
                  text: LEADERBOARD_HTML,
                  _meta: { ui: { prefersBorder: false } },
                },
              ],
            },
          });
        }
        return writeJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id,
          error: { code: -32602, message: `Unknown resource URI: ${uri}` },
        });
      }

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
  const webBase = process.env.PEARL_WEB_BASE || "https://pearl.observer";
  const server = createRemoteMcpServer({
    apiBase,
    webBase,
    timeoutMs: Number(process.env.UPSTREAM_TIMEOUT_MS || 12000),
  });
  server.listen(port, bind, () => {
    console.log(
      `[${SERVER_NAME}] listening on http://${bind}:${port}/mcp -> ${apiBase}`,
    );
  });
}
