import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createRemoteMcpServer } from "./server.ts";
import { EXPLORER_OVERVIEW_URI, LEADERBOARD_URI, MCP_APP_MIME } from "./ui-apps.ts";

test("mcp-remote exposes MCP 2026-07-28 + 2025-11-25 handshakes, 12 read-only tools, universal links, and 2 MCP App UI resources", async () => {
  const wallet = "prl1ppdrg3kh7226w5ttlrnj3jhxhwxl4arewhvgsjxu5d63vahudkneq4phzun";
  const blockHash = "a".repeat(64);
  const txid = "b".repeat(64);
  const nowSec = Math.floor(Date.now() / 1000);

  const upstream = createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    const u = req.url || "";
    if (u === "/api/state") {
      res.end(
        JSON.stringify({
          sim: false,
          ready: true,
          updated: nowSec,
          headers: 153500,
          peers: 9,
          rate: 2.5e18,
          delta: 4.2,
          count: 2,
          bytes: 1200,
          usage: 45000,
          median: 0.00025,
          points: [
            { height: 153499, time: nowSec - 190, difficulty: 68_500_000, interval: 190, rate: 2.45e18 },
            { height: 153500, time: nowSec, difficulty: 69_000_000, interval: 198, rate: 2.5e18 },
          ],
          recent: [
            {
              height: 153500,
              hash: blockHash,
              time: nowSec - 20,
              difficulty: 69_000_000,
              size: 65500,
              vsize: 500,
              tag: "/gpupool.org/",
              reward: 1850.5,
              count: 3,
            },
          ],
          pending: [
            { id: txid, time: nowSec - 10, size: 250, vsize: 210, amount: 42.5, fee: 0.0001 },
          ],
          slots: [{ count: 2, size: 1200, amount: 85.0 }],
        }),
      );
      return;
    }
    if (u.startsWith("/api/pearls/")) {
      res.end(
        JSON.stringify([
          {
            height: 153500,
            hash: blockHash,
            time: nowSec - 20,
            difficulty: 69_000_000,
            size: 65500,
            tag: "/gpupool.org/",
            reward: 1850.5,
            count: 3,
          },
          {
            height: 153499,
            hash: "c".repeat(64),
            time: nowSec - 210,
            difficulty: 68_500_000,
            size: 65300,
            tag: "pearld",
            reward: 1850.6,
            count: 1,
          },
        ]),
      );
      return;
    }
    if (u.startsWith("/api/pearl/")) {
      res.end(
        JSON.stringify({
          p: {
            height: 153500,
            hash: blockHash,
            previousblockhash: "c".repeat(64),
            time: nowSec - 20,
            difficulty: 69_000_000,
            merkleroot: "d".repeat(64),
            bits: "173e3a72",
            version: 536870912,
            proofcommitment: "e".repeat(64),
            size: 65500,
            vsize: 500,
            tag: "/gpupool.org/",
            reward: 1850.5,
            count: 2,
          },
          rows: [{ id: txid, time: nowSec - 20, size: 250, amount: 42.5 }],
          proofInspector: { consensusAlgorithm: "Pearl matrix PoUW · integer certificate V3" },
        }),
      );
      return;
    }
    if (u === `/api/tx/${txid}`) {
      res.end(
        JSON.stringify({
          id: txid,
          time: nowSec - 20,
          size: 250,
          vsize: 210,
          amount: 42.5,
          fee: 0.0001,
          height: 153500,
          pearl: blockHash,
          inputs: [{ address: wallet, value: 42.5001, source: "f".repeat(64), index: 0 }],
          outputs: [{ address: wallet, value: 42.5, index: 0, label: "witness_v1_taproot" }],
        }),
      );
      return;
    }
    if (u.startsWith(`/api/address/${wallet}`)) {
      res.end(
        JSON.stringify({
          received: "1000.00000000",
          sent: "200.00000000",
          balance: "800.00000000",
          pending: 0,
          total: 1,
          rows: [{ id: txid, time: nowSec - 20, size: 250, amount: 42.5, height: 153500 }],
        }),
      );
      return;
    }
    if (u === `/api/search/${txid}`) {
      res.end(JSON.stringify("tx"));
      return;
    }
    if (u === `/api/search/${blockHash}`) {
      res.end(JSON.stringify("pearl"));
      return;
    }
    if (u === "/api/mining/summary") {
      res.end(
        JSON.stringify({
          current: { height: 153500, difficulty: 69_000_000, time: nowSec },
          rewards: 266000,
          fees: 1.4,
          txs: 310,
          examined: 144,
          duration: 27900,
          change24: 2.1,
          change7: 8.4,
          checkpoints: [],
        }),
      );
      return;
    }
    if (u === "/api/mining/pools") {
      res.end(
        JSON.stringify({
          "24h": {
            total: 400,
            pools: [
              { name: "GPUpool", url: "https://gpupool.org", pearls: 180, share: 0.45, compute: 1.1e18, meanSize: 65400, last: 153500 },
              { name: "pearld", pearls: 120, share: 0.3, compute: 0.75e18, meanSize: 65300, last: 153499 },
            ],
          },
          "1w": {
            total: 2800,
            pools: [
              { name: "GPUpool", url: "https://gpupool.org", pearls: 1260, share: 0.45, compute: 1.1e18, meanSize: 65400, last: 153500 },
            ],
          },
        }),
      );
      return;
    }
    if (u.startsWith("/api/mining/difficulty-history")) {
      res.end(
        JSON.stringify([{ height: 153500, time: nowSec, difficulty: 69_000_000, rate: 2.5e18 }]),
      );
      return;
    }
    if (u.startsWith("/api/pool/gpupool")) {
      res.end(
        JSON.stringify({
          name: "GPUpool",
          url: "https://gpupool.org",
          total: 420,
          reward: "777000.00000000",
          from: 0,
          daily: { pearls: 180, share: 0.45, compute: 1.1e18 },
          weekly: { pearls: 1260, share: 0.45, compute: 1.1e18 },
          history: [{ time: nowSec - 86400, pearls: 180, share: 0.45, compute: 1.1e18 }],
          rows: [{ height: 153500, hash: blockHash, time: nowSec, size: 65400, reward: 1850.5, count: 5, tag: "/gpupool.org/" }],
        }),
      );
      return;
    }
    if (u === "/api/supply/summary") {
      res.end(
        JSON.stringify({
          height: 153500,
          hash: blockHash,
          updated: nowSec,
          circulating: "401000000.00000000",
          remaining: "1699000000.00000000",
          percent: 19.1,
          subsidy: 1850.5,
          daily: 824000,
          funded: 9100,
        }),
      );
      return;
    }
    if (u === "/api/supply/tiers") {
      res.end(JSON.stringify([{ label: "100,000+ PRL", count: 80, balance: "300000000.00000000", percent: 74.8 }]));
      return;
    }
    if (u.startsWith("/api/supply/holders")) {
      res.end(
        JSON.stringify([
          { address: wallet, balance: "25000000.00000000", percent: 6.2, txCount: 120, lastHeight: 153500, entity: "GPUpool" },
        ]),
      );
      return;
    }
    if (u === "/api/supply/emission") {
      res.end(JSON.stringify([{ height: 0, minted: 0, subsidy: 0, daily: 0, projected: false }, { height: 153500, minted: 401000000, subsidy: 1850.5, daily: 824000, projected: false }]));
      return;
    }
    if (u === "/v1/audits/leaderboard") {
      res.end(
        JSON.stringify({
          generated_at: nowSec,
          totals: { receipts: 2, verified_receipts: 1, pools: 1, miners: 1, median_rtt_ms: 42.1 },
          pools: [{ pool_host: "prl.gpupool.org", pool_score: 96.4, receipts: 2, verified_receipts: 1 }],
          miners: [
            {
              software_name: "BzMiner",
              software_version: "100.82",
              miner_score: 94.1,
              receipts: 2,
              devfee_destinations: [
                {
                  remote_addr: "172.255.125.146:1200",
                  receipts_seen: 2,
                  total_observed_sec: 72,
                  classification: "known_devfee",
                  consensus_pct: 100,
                },
              ],
            },
          ],
          recent_receipts: [{ receipt_id: "0123456789abcdef", setup_mode: "rig", worker_count: 1, pool_host: "prl.gpupool.org" }],
        }),
      );
      return;
    }
    if (u === "/api/audits/gpus") {
      res.end(
        JSON.stringify({
          generated_at: nowSec,
          totals: { gpu_models: 2, samples: 8, total_audited_hours: 16.5 },
          gpus: [
            {
              gpu_name: "AMD Radeon AI PRO R9700",
              vendor: "AMD",
              median_verified_ths: 115.2,
              p25_ths: 112.0,
              p75_ths: 118.0,
              median_efficiency_th_per_w: 0.548,
              top_miner_software: "BzMiner",
              top_miner_version: "100.82",
              top_binary_sha256_prefix: "a1b2c3d4e5f6",
              sample_count: 5,
              total_audited_hours: 10.5,
              last_captured_at: nowSec - 120,
            },
            {
              gpu_name: "NVIDIA GeForce RTX 4090",
              vendor: "NVIDIA",
              median_verified_ths: 108.6,
              p25_ths: 105.0,
              p75_ths: 111.0,
              median_efficiency_th_per_w: 0.362,
              top_miner_software: "BzMiner",
              top_miner_version: "100.82",
              top_binary_sha256_prefix: "bdb1974a7e1c",
              sample_count: 3,
              total_audited_hours: 6.0,
              last_captured_at: nowSec - 300,
            },
          ],
        }),
      );
      return;
    }
    if (u === "/v1/audits/0123456789abcdef") {
      res.end(
        JSON.stringify({
          receipt_id: "0123456789abcdef",
          onchain_verified: true,
          effective_pool_take_pct: 1.01,
          receipt: { pool: { host: "prl.gpupool.org" }, miner: { expected_wallet: wallet } },
        }),
      );
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "Not found" }));
  });

  await new Promise<void>((r) => upstream.listen(0, "127.0.0.1", r));
  const upPort = (upstream.address() as AddressInfo).port;

  const mcp = createRemoteMcpServer({
    apiBase: `http://127.0.0.1:${upPort}`,
    webBase: "https://pearl.observer",
    timeoutMs: 5000,
  });
  await new Promise<void>((r) => mcp.listen(0, "127.0.0.1", r));
  const mcpPort = (mcp.address() as AddressInfo).port;
  const mcpUrl = `http://127.0.0.1:${mcpPort}/mcp`;

  const rpc = async (body: unknown) => {
    const res = await fetch(mcpUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  };

  try {
    // 1. MCP 2026-07-28 stateless server/discover
    const disc = await rpc({ jsonrpc: "2.0", id: 1, method: "server/discover", params: {} });
    assert.equal(disc.status, 200);
    assert.equal(disc.json.result.protocolVersion, "2026-07-28");
    assert.equal(disc.json.result.tools.length, 12);
    assert.equal(disc.json.result.resources.length, 2);

    // 2. MCP 2025-11-25 initialize (backward compatibility)
    const init = await rpc({
      jsonrpc: "2.0",
      id: 2,
      method: "initialize",
      params: { protocolVersion: "2025-11-25" },
    });
    assert.equal(init.json.result.protocolVersion, "2025-11-25");
    assert.ok(init.json.result.capabilities.resources);

    // 3. tools/list verifies all 10 tools + readOnlyHint + _meta.ui.resourceUri links
    const list = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/list" });
    const tools = list.json.result.tools as Array<{
      name: string;
      annotations: Record<string, boolean>;
      _meta?: { ui?: { resourceUri?: string } };
    }>;
    assert.deepEqual(
      tools.map((t) => t.name),
      [
        "get_network_overview",
        "get_mempool_status",
        "get_recent_pearls",
        "get_pearl_details",
        "get_transaction",
        "get_address_info",
        "get_mining_stats",
        "get_pool_details",
        "get_supply_and_holders",
        "get_benchmarks",
        "get_gpu_benchmarks",
        "search_pearl_explorer",
      ],
    );
    for (const t of tools) {
      assert.equal(t.annotations.readOnlyHint, true, t.name);
      assert.equal(t.annotations.destructiveHint, false, t.name);
      assert.equal(t.annotations.idempotentHint, true, t.name);
      assert.equal(t.annotations.openWorldHint, true, t.name);
    }
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
    assert.equal(byName.get_network_overview._meta?.ui?.resourceUri, EXPLORER_OVERVIEW_URI);
    assert.equal(byName.get_recent_pearls._meta?.ui?.resourceUri, EXPLORER_OVERVIEW_URI);
    assert.equal(byName.get_benchmarks._meta?.ui?.resourceUri, LEADERBOARD_URI);

    // 4. resources/list & resources/read for both MCP App HTML views
    const rList = await rpc({ jsonrpc: "2.0", id: 4, method: "resources/list" });
    assert.equal(rList.json.result.resources.length, 2);
    for (const uri of [EXPLORER_OVERVIEW_URI, LEADERBOARD_URI]) {
      const rRead = await rpc({ jsonrpc: "2.0", id: 5, method: "resources/read", params: { uri } });
      const content = rRead.json.result.contents[0];
      assert.equal(content.mimeType, MCP_APP_MIME);
      assert.ok(content.text.includes("#e5b8b8"));
      assert.ok(!content.text.includes("<script src="), "must be zero-CDN");
    }

    // 5. Exercise all 10 tools and assert canonical pearl.observer links
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await rpc({
        jsonrpc: "2.0",
        id: 10,
        method: "tools/call",
        params: { name, arguments: args },
      });
      assert.equal(r.json.result.isError, false, `${name} returned error: ${JSON.stringify(r.json)}`);
      return r.json.result.structuredContent;
    };

    const overview = await call("get_network_overview");
    assert.equal(overview.network.compute_ehs, 2.5);
    assert.equal(overview.links.tip_pearl_url, "https://pearl.observer/pearl/153500");

    const mempool = await call("get_mempool_status");
    assert.equal(mempool.next_projected_pearl.label, "~153501");
    assert.equal(mempool.links.next_projected_url, "https://pearl.observer/pearl/~153501");

    const recent = await call("get_recent_pearls", { limit: 2 });
    assert.equal(recent.pearls.length, 2);
    assert.equal(recent.pearls[0].pool_url, "https://pearl.observer/pool/gpupool");
    assert.equal(recent.pearls[0].pool_mining_url, "https://pearl.observer/mining?pool=gpupool");

    const pearl = await call("get_pearl_details", { id: 153500 });
    assert.equal(pearl.links.pearl_url, "https://pearl.observer/pearl/153500");
    assert.equal(pearl.transactions[0].tx_url, `https://pearl.observer/tx/${txid}`);

    const tx = await call("get_transaction", { txid });
    assert.equal(tx.confirmations, 1);
    assert.equal(tx.links.tx_url, `https://pearl.observer/tx/${txid}`);

    const addr = await call("get_address_info", { address: wallet });
    assert.equal(addr.balance_prl, "800.00000000");
    assert.equal(addr.links.address_url, `https://pearl.observer/address/${wallet}`);

    const mining = await call("get_mining_stats", { period: "1m", pool: "gpupool" });
    assert.equal(mining.fp8_readiness.fp8_status, "unscheduled");
    assert.equal(mining.links.pool_url, "https://pearl.observer/pool/gpupool");
    assert.equal(mining.links.highlighted_pool_url, "https://pearl.observer/mining?pool=gpupool");
    assert.equal(mining.pool_detail.name, "GPUpool");
    assert.ok(mining.halving_milestone.remaining_pearls > 0);

    const poolDet = await call("get_pool_details", { id: "prl.gpupool.org" });
    assert.equal(poolDet.found, true);
    assert.equal(poolDet.total_pearls_won, 420);
    assert.equal(poolDet.links.pool_url, "https://pearl.observer/pool/gpupool");

    const supply = await call("get_supply_and_holders", { top_holders_limit: 5 });
    assert.equal(supply.top_holders[0].address_url, `https://pearl.observer/address/${wallet}`);
    assert.equal(supply.links.supply_url, "https://pearl.observer/supply");

    const bench = await call("get_benchmarks", { pool_host: "gpupool" });
    assert.equal(bench.pools[0].pool_url, "https://pearl.observer/pool/gpupool");
    assert.equal(bench.pools[0].pool_mining_url, "https://pearl.observer/mining?pool=gpupool");
    assert.equal(bench.miners[0].devfee_destinations[0].remote_addr, "172.255.125.146:1200");
    assert.equal(bench.miners[0].devfee_destinations[0].classification, "known_devfee");
    assert.equal(bench.gpu_benchmarks.length, 2);
    assert.equal(bench.links.gpu_index_url, "https://pearl.observer/benchmarks#gpu-index");

    const gpuBench = await call("get_gpu_benchmarks", { vendor: "NVIDIA" });
    assert.equal(gpuBench.gpus.length, 1);
    assert.equal(gpuBench.gpus[0].gpu_name, "NVIDIA GeForce RTX 4090");
    assert.equal(gpuBench.links.gpu_index_url, "https://pearl.observer/benchmarks#gpu-index");
    const benchReceipt = await call("get_benchmarks", { audit_id: "0123456789abcdef" });
    assert.equal(benchReceipt.audit_receipt.onchain_verified, true);
    assert.equal(benchReceipt.links.pool_url, "https://pearl.observer/pool/gpupool");
    assert.equal(benchReceipt.links.pool_mining_url, "https://pearl.observer/mining?pool=gpupool");

    const searchPool = await call("search_pearl_explorer", { query: "gpupool" });
    assert.equal(searchPool.matched_kind, "pool");
    assert.equal(searchPool.canonical_url, "https://pearl.observer/pool/gpupool");
    assert.equal(searchPool.links.pool_mining_url, "https://pearl.observer/mining?pool=gpupool");

    const searchTx = await call("search_pearl_explorer", { query: txid });
    assert.equal(searchTx.matched_kind, "tx");
    assert.equal(searchTx.canonical_url, `https://pearl.observer/tx/${txid}`);
  } finally {
    mcp.close();
    upstream.close();
  }
});
