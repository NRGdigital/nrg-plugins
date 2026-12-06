import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createRemoteMcpServer } from "./server.ts";

test("mcp-remote exposes Streamable HTTP MCP tools backed by api.pearl.observer", async () => {
  const upstream = createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/v1/audits/leaderboard") {
      res.end(
        JSON.stringify({
          generated_at: 1796523600,
          totals: { receipts: 2, verified_receipts: 1, pools: 2, miners: 1 },
          pools: [
            { pool_host: "prl.gpupool.org", pool_score: 96.4, receipts: 1 },
            { pool_host: "prl.otherpool.example", pool_score: 71.2, receipts: 1 },
          ],
          miners: [
            { software_name: "BzMiner", software_version: "100.82", miner_score: 93.8, receipts: 2 },
          ],
        }),
      );
      return;
    }
    if (req.url === "/v1/audits/0123456789abcdef") {
      res.end(
        JSON.stringify({
          receipt_id: "0123456789abcdef",
          onchain_verified: true,
          effective_pool_take_pct: 1.02,
          receipt: { schema_version: "pearl.audit.v1" },
        }),
      );
      return;
    }
    if (req.url === "/api/state") {
      res.end(
        JSON.stringify({
          sim: false,
          headers: 153500,
          peers: 9,
          rate: 2.5e15,
          delta: 3.2,
          count: 4,
          bytes: 1420,
          recent: [{ height: 153500, hash: "ab".repeat(32) }],
        }),
      );
      return;
    }
    if (req.url === "/api/mining/summary") {
      res.end(JSON.stringify({ examined: 144, rewards: 245000 }));
      return;
    }
    if (req.url === "/api/supply/summary") {
      res.end(JSON.stringify({ circulating: "410000000.00000000", percent: 19.52 }));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "Not found" }));
  });

  await new Promise<void>((r) => upstream.listen(0, "127.0.0.1", r));
  const upPort = (upstream.address() as AddressInfo).port;

  const mcp = createRemoteMcpServer({
    apiBase: `http://127.0.0.1:${upPort}`,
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
    // 1. /healthz
    const health = await fetch(`http://127.0.0.1:${mcpPort}/healthz`).then((r) => r.json());
    assert.equal(health.status, "ok");

    // 2. initialize
    const init = await rpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26" },
    });
    assert.equal(init.status, 200);
    assert.ok(init.headers.get("mcp-session-id"));
    assert.equal(init.json.result.serverInfo.name, "pearl-observer-remote");

    // 3. notifications/initialized -> 202
    const notif = await rpc({ jsonrpc: "2.0", method: "notifications/initialized" });
    assert.equal(notif.status, 202);

    // 4. tools/list
    const list = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const toolNames = list.json.result.tools.map((t: { name: string }) => t.name);
    assert.deepEqual(toolNames, [
      "get_pool_leaderboard",
      "get_miner_leaderboard",
      "get_audit_receipt",
      "get_network_overview",
    ]);

    // 5. get_pool_leaderboard with filter
    const pools = await rpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "get_pool_leaderboard", arguments: { pool_host: "gpupool" } },
    });
    assert.equal(pools.json.result.isError, false);
    assert.equal(pools.json.result.structuredContent.pools.length, 1);
    assert.equal(pools.json.result.structuredContent.pools[0].pool_host, "prl.gpupool.org");

    // 6. get_miner_leaderboard
    const miners = await rpc({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "get_miner_leaderboard", arguments: { software: "bzminer" } },
    });
    assert.equal(miners.json.result.isError, false);
    assert.equal(miners.json.result.structuredContent.miners[0].software_version, "100.82");

    // 7. get_audit_receipt
    const receipt = await rpc({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "get_audit_receipt", arguments: { receipt_id: "0123456789abcdef" } },
    });
    assert.equal(receipt.json.result.isError, false);
    assert.equal(receipt.json.result.structuredContent.onchain_verified, true);

    // 8. get_network_overview
    const net = await rpc({
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: { name: "get_network_overview", arguments: {} },
    });
    assert.equal(net.json.result.isError, false);
    assert.equal(net.json.result.structuredContent.live, true);
    assert.equal(net.json.result.structuredContent.height, 153500);
    assert.equal(net.json.result.structuredContent.supply_summary.percent, 19.52);

    // 9. Unknown method returns -32601
    const unknown = await rpc({ jsonrpc: "2.0", id: 7, method: "unknown/method" });
    assert.equal(unknown.json.error.code, -32601);
  } finally {
    mcp.close();
    upstream.close();
  }
});
