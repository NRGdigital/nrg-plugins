export const MCP_APP_MIME = "text/html;profile=mcp-app";
export const EXPLORER_OVERVIEW_URI = "ui://pearl-observer/explorer-overview.html";
export const LEADERBOARD_URI = "ui://pearl-observer/leaderboard.html";

const SHARED_CSS = `
  :root {
    color-scheme: dark;
    --bg: #000000;
    --panel: #09090b;
    --panel-alt: #111114;
    --line: #222226;
    --rose: #e5b8b8;
    --rose-mid: #c48484;
    --rose-deep: #6e4444;
    --ivory: #f5efef;
    --muted: #a0a0aa;
    --mono: ui-monospace, "Cascadia Mono", "IBM Plex Mono", Consolas, monospace;
    --sans: system-ui, -apple-system, "Segoe UI", Arial, sans-serif;
  }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; background: var(--bg); color: #fff; font: 13px/1.5 var(--sans); }
  .shell { display: grid; gap: 12px; max-width: 980px; margin: 0 auto; }
  .head {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    flex-wrap: wrap; padding-bottom: 10px; border-bottom: 1px solid var(--line);
  }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand h1 { margin: 0; font-size: 16px; font-weight: 600; color: var(--ivory); letter-spacing: -0.02em; }
  .brand small { display: block; font: 10px var(--mono); color: var(--rose); letter-spacing: 0.1em; text-transform: uppercase; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px;
    border-radius: 20px; border: 1px solid #343439; background: var(--panel-alt);
    color: var(--ivory); text-decoration: none; font: 11px var(--mono); cursor: pointer;
  }
  .pill:hover, .pill.on { border-color: var(--rose); color: var(--rose); background: #26171a; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 5px; padding: 12px 14px; min-width: 0; }
  .klabel { font: 10px var(--mono); color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }
  .kval { font: 19px var(--mono); color: var(--ivory); margin: 5px 0 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ksub { font: 11px var(--mono); color: var(--muted); }
  .progress { height: 3px; background: #27272e; margin: 6px 0; overflow: hidden; }
  .progress > span { display: block; height: 100%; background: var(--rose); }
  .card h2 {
    margin: 0 0 10px; font: 11px var(--mono); text-transform: uppercase; letter-spacing: 0.1em;
    color: var(--rose); display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  }
  .tabs { display: inline-flex; border: 1px solid #303035; border-radius: 3px; padding: 2px; gap: 2px; }
  .tabs button {
    background: none; border: 0; color: var(--muted); font: 10px var(--mono);
    padding: 3px 8px; cursor: pointer; border-radius: 2px; text-transform: uppercase;
  }
  .tabs button.on { background: #35272a; color: var(--rose); }
  .orbs { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 10px; }
  .orb-card {
    display: flex; flex-direction: column; align-items: center; text-align: center;
    padding: 10px 8px; background: linear-gradient(180deg, #101012, #0b0b0d);
    border: 1px solid #2b2b30; border-radius: 5px; color: #fff; text-decoration: none; font: 11px var(--mono);
  }
  .orb-card:hover { border-color: var(--rose-mid); }
  .orb-sphere {
    width: 42px; height: 42px; border-radius: 50%; margin-bottom: 6px;
    background: radial-gradient(circle at 35% 30%, #f5efef, #c48484 55%, #342024 95%);
    box-shadow: 0 0 14px rgba(196,132,132,0.28);
  }
  .orb-tag {
    margin: 4px 0; padding: 1px 7px; border-radius: 12px; background: #1a1a1e;
    border: 1px solid #343439; color: #d4d4d7; font-size: 10px; max-width: 100%;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .chart-box { width: 100%; height: 132px; background: #050507; border: 1px solid #1c1c22; border-radius: 4px; padding: 8px; }
  .chart-box svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font: 12px var(--mono); white-space: nowrap; text-align: left; }
  th, td { padding: 9px 10px; border-top: 1px solid var(--line); }
  th { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; background: var(--panel-alt); }
  tbody tr:hover { background: #141316; }
  a { color: var(--rose); text-decoration: none; }
  a:hover { color: #fff; }
  .score { display: inline-flex; align-items: center; gap: 8px; min-width: 96px; }
  .sbar { flex: 1; height: 5px; background: #222226; border-radius: 1px; overflow: hidden; min-width: 44px; }
  .sbar > span { display: block; height: 100%; background: linear-gradient(90deg, var(--rose-deep), var(--rose)); }
  .muted { color: var(--muted); font: 11px var(--mono); }
  @media (max-width: 680px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;

const BRIDGE_JS = `
  let reqId = 1;
  let hostOpenLinks = false;
  function post(msg) {
    if (window.parent && window.parent !== window) window.parent.postMessage(msg, "*");
  }
  function notifySize() {
    const h = Math.min(780, Math.ceil(document.documentElement.scrollHeight + 4));
    post({ jsonrpc: "2.0", method: "ui/notifications/size-changed", params: { width: document.documentElement.clientWidth, height: h } });
  }
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (a && hostOpenLinks) {
      e.preventDefault();
      post({ jsonrpc: "2.0", id: ++reqId, method: "ui/open-link", params: { url: a.getAttribute("href") } });
    }
  });
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function fmtNum(v, d) {
    return v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("en-US", { maximumFractionDigits: d || 0 });
  }
  function bootBridge(appName, onData) {
    window.addEventListener("message", (event) => {
      const m = event.data;
      if (!m || typeof m !== "object" || m.jsonrpc !== "2.0") return;
      if (m.id === 1 && m.result) {
        hostOpenLinks = !!(m.result.hostCapabilities && m.result.hostCapabilities.openLinks);
        post({ jsonrpc: "2.0", method: "ui/notifications/initialized" });
        notifySize();
        return;
      }
      if (m.method === "ping" && m.id != null) {
        post({ jsonrpc: "2.0", id: m.id, result: {} });
        return;
      }
      if (m.method === "ui/notifications/tool-result" && m.params) {
        if (m.params.structuredContent) { onData(m.params.structuredContent); return; }
        const txt = m.params.content && m.params.content[0] && m.params.content[0].text;
        if (txt) { try { onData(JSON.parse(txt)); } catch (_) {} }
        return;
      }
      if (m.result && m.result.structuredContent) onData(m.result.structuredContent);
    });
    post({
      jsonrpc: "2.0",
      id: 1,
      method: "ui/initialize",
      params: { appInfo: { name: appName, version: "1.1.0" }, appCapabilities: {}, protocolVersion: "2026-01-26" }
    });
  }
`;

export const EXPLORER_OVERVIEW_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Pearl Observer · Explorer Overview</title>
<style>${SHARED_CSS}</style>
</head>
<body>
<div class="shell">
  <div class="head">
    <div class="brand">
      <svg width="20" height="24" viewBox="0 0 17 24" aria-hidden="true">
        <path fill="#e5b8b8" d="M15 1 A11 11 0 0 0 15 23 Q10 12 15 1"/>
      </svg>
      <div>
        <h1>Pearl Observer · Mainnet Explorer</h1>
        <small id="statusLine">Connecting to pearl.observer…</small>
      </div>
    </div>
    <div class="actions">
      <a class="pill" id="homeLink" target="_blank" rel="noopener noreferrer" href="https://pearl.observer/">Explorer ↗</a>
      <a class="pill" id="miningLink" target="_blank" rel="noopener noreferrer" href="https://pearl.observer/mining">Mining ↗</a>
      <a class="pill" id="benchLink" target="_blank" rel="noopener noreferrer" href="https://pearl.observer/benchmarks">Benchmarks ↗</a>
    </div>
  </div>

  <div class="kpis">
    <div class="card">
      <div class="klabel">Network Compute</div>
      <div class="kval" id="kCompute">—</div>
      <div class="ksub" id="kDiff">Diff —</div>
    </div>
    <div class="card">
      <div class="klabel">Pearl Cadence</div>
      <div class="kval" id="kCadence">—</div>
      <div class="ksub">Target 3m 14s (194s)</div>
    </div>
    <div class="card">
      <div class="klabel">Supply Issued</div>
      <div class="kval" id="kSupply">—</div>
      <div class="progress"><span id="kSupplyBar" style="width:0%"></span></div>
      <div class="ksub" id="kSubsidy">—</div>
    </div>
    <div class="card">
      <div class="klabel">Mempool</div>
      <div class="kval" id="kMempool">—</div>
      <div class="ksub" id="kFee">Median —</div>
    </div>
  </div>

  <div class="card">
    <h2>Recent Confirmed Pearls <a id="ledgerLink" target="_blank" rel="noopener noreferrer" href="https://pearl.observer/pearls">View ledger ↗</a></h2>
    <div class="orbs" id="orbGrid"><span class="muted">Awaiting pearl stream…</span></div>
  </div>

  <div class="card">
    <h2>
      <span>100-Pearl Network Activity</span>
      <span class="tabs" id="metricTabs">
        <button type="button" class="on" data-m="rate">Compute</button>
        <button type="button" data-m="difficulty">Difficulty</button>
        <button type="button" data-m="interval">Interval</button>
      </span>
    </h2>
    <div class="chart-box" id="activitySvg"></div>
    <div class="muted" id="chartCaption" style="margin-top:6px">Last 100 settled pearls</div>
  </div>
</div>
<script>
(function () {
  ${BRIDGE_JS}
  let stateData = null;
  let activeMetric = "rate";

  function drawChart(points) {
    const box = document.getElementById("activitySvg");
    if (!Array.isArray(points) || points.length < 2) {
      box.innerHTML = '<div class="muted" style="padding:44px 8px;text-align:center">Activity series unavailable</div>';
      return;
    }
    const vals = points.map((p) => Number(activeMetric === "rate" ? (p.rate_hs ?? p.rate) : activeMetric === "difficulty" ? p.difficulty : (p.interval_sec ?? p.interval)) || 0);
    const low = Math.min(...vals), high = Math.max(...vals), span = Math.max(1e-9, high - low);
    const coords = vals.map((v, i) => ((600 * i) / (vals.length - 1)).toFixed(1) + "," + (108 - (96 * (v - low)) / span).toFixed(1)).join(" ");
    const stroke = activeMetric === "difficulty" ? "#c48484" : activeMetric === "interval" ? "#f5efef" : "#e5b8b8";
    box.innerHTML = '<svg viewBox="0 0 600 116" preserveAspectRatio="none"><path d="M0 12H600M0 60H600M0 108H600" stroke="#222226" stroke-dasharray="4 6"/><polyline fill="none" stroke="' + stroke + '" stroke-width="2" vector-effect="non-scaling-stroke" points="' + coords + '"/></svg>';
    const first = points[0], last = points[points.length - 1];
    document.getElementById("chartCaption").textContent = "Pearls #" + fmtNum(first.height) + " -> #" + fmtNum(last.height) + " · min " + fmtNum(low, 2) + " / max " + fmtNum(high, 2);
  }

  function render(d) {
    if (!d || typeof d !== "object") return;
    stateData = d;
    const net = d.network || {};
    const sup = d.supply || {};
    const mem = d.mempool || {};
    const pearls = Array.isArray(d.pearls) ? d.pearls : (Array.isArray(d.recent_pearls) ? d.recent_pearls : []);
    const pts = Array.isArray(d.activity_series) ? d.activity_series : (Array.isArray(d.activity_points) ? d.activity_points : []);
    const links = d.links || {};

    if (links.explorer_url) document.getElementById("homeLink").href = links.explorer_url;
    if (links.mining_url) document.getElementById("miningLink").href = links.mining_url;
    if (links.benchmarks_url) document.getElementById("benchLink").href = links.benchmarks_url;
    if (links.ledger_url) document.getElementById("ledgerLink").href = links.ledger_url;

    const tipH = net.height ?? (pearls[0] && pearls[0].height);
    document.getElementById("statusLine").textContent = (net.live === false ? "Simulated" : "Live Mainnet") + (tipH ? (" · Height #" + fmtNum(tipH)) : "") + (net.peers != null ? (" · " + net.peers + " peers") : "");

    if (net.compute_ehs != null) {
      document.getElementById("kCompute").textContent = fmtNum(net.compute_ehs, 2) + " EH/s";
      const deltaTxt = net.delta_24h_pct != null ? ((net.delta_24h_pct >= 0 ? "+" : "") + fmtNum(net.delta_24h_pct, 1) + "% 24h") : "";
      document.getElementById("kDiff").textContent = "Diff " + fmtNum((net.difficulty || 0) / 1e6, 2) + "M " + deltaTxt;
    }
    if (net.cadence_avg_sec != null) {
      const c = Math.round(net.cadence_avg_sec);
      document.getElementById("kCadence").textContent = Math.floor(c / 60) + "m " + (c % 60) + "s";
    }
    if (sup.circulating_millions != null) {
      document.getElementById("kSupply").textContent = fmtNum(sup.circulating_millions, 2) + "M / 2.1B";
      document.getElementById("kSupplyBar").style.width = Math.min(100, Math.max(0, sup.issued_pct || 0)) + "%";
      document.getElementById("kSubsidy").textContent = fmtNum(sup.issued_pct, 2) + "% · " + fmtNum(sup.subsidy_prl, 2) + " PRL subsidy";
    }
    if (mem.tx_count != null) {
      document.getElementById("kMempool").textContent = fmtNum(mem.tx_count) + " txs";
      document.getElementById("kFee").textContent = fmtNum(mem.usage_mb, 3) + " MB · " + (mem.tx_count ? (fmtNum(mem.median_fee_prl_per_kb, 6) + " PRL/kB") : "empty");
    }

    const grid = document.getElementById("orbGrid");
    grid.innerHTML = pearls.length
      ? pearls.slice(0, 6).map((p) => {
          const url = p.pearl_url || ("https://pearl.observer/pearl/" + p.height);
          return '<a class="orb-card" target="_blank" rel="noopener noreferrer" href="' + esc(url) + '"><div class="orb-sphere"></div><strong>#' + esc(fmtNum(p.height)) + '</strong><span class="orb-tag">' + esc(p.pool_name || p.tag || "Unknown") + '</span><span class="muted">' + esc(p.tx_count ?? p.count ?? 0) + ' txs · ' + esc(fmtNum(p.reward_prl ?? p.reward, 2)) + ' PRL</span></a>';
        }).join("")
      : '<span class="muted">No recent pearls returned.</span>';

    drawChart(pts);
    requestAnimationFrame(notifySize);
  }

  document.getElementById("metricTabs").addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button[data-m]") : null;
    if (!btn) return;
    activeMetric = btn.getAttribute("data-m");
    document.querySelectorAll("#metricTabs button").forEach((b) => b.classList.toggle("on", b === btn));
    if (stateData) drawChart(stateData.activity_series || stateData.activity_points || []);
  });

  bootBridge("pearl-observer-explorer-overview", render);
})();
</script>
</body>
</html>`;

export const LEADERBOARD_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Pearl Observer · Audit Benchmarks</title>
<style>${SHARED_CSS}</style>
</head>
<body>
<div class="shell">
  <div class="head">
    <div class="brand">
      <svg width="20" height="24" viewBox="0 0 17 24" aria-hidden="true">
        <path fill="#e5b8b8" d="M15 1 A11 11 0 0 0 15 23 Q10 12 15 1"/>
      </svg>
      <div>
        <h1>Pearl Observer · Pool &amp; Miner Benchmarks</h1>
        <small id="subLine">Verified pearl.audit.v1 rankings</small>
      </div>
    </div>
    <div class="actions">
      <a class="pill on" id="benchLink" target="_blank" rel="noopener noreferrer" href="https://pearl.observer/benchmarks">Full Benchmarks ↗</a>
      <a class="pill" target="_blank" rel="noopener noreferrer" href="https://pearl.observer/mining">Mining Pools ↗</a>
    </div>
  </div>

  <div class="kpis">
    <div class="card"><div class="klabel">Audited Pools</div><div class="kval" id="tPools">—</div></div>
    <div class="card"><div class="klabel">Miner Versions</div><div class="kval" id="tMiners">—</div></div>
    <div class="card"><div class="klabel">Verified Receipts</div><div class="kval" id="tVerified">—</div></div>
    <div class="card"><div class="klabel">Median RTT</div><div class="kval" id="tRtt">—</div></div>
  </div>

  <div class="card">
    <h2>Pool Score Leaderboard <span class="muted">40% Payout · 25% Speed · 20% Stability · 15% Transparency</span></h2>
    <div class="scroll">
      <table>
        <thead><tr><th>#</th><th>Pool</th><th>Score</th><th>Payout Honesty</th><th>Job Speed</th><th>Stability</th><th>Transparency</th><th>Audits</th></tr></thead>
        <tbody id="poolRows"><tr><td colspan="8" class="muted">Waiting for benchmark data…</td></tr></tbody>
      </table>
    </div>
  </div>

  <div class="card">
    <h2>Miner Software Score Leaderboard <span class="muted">40% DevFee · 35% Hashrate · 25% Job-Switch</span></h2>
    <div class="scroll">
      <table>
        <thead><tr><th>#</th><th>Miner Software</th><th>Score</th><th>DevFee Honesty</th><th>Hashrate Honesty</th><th>Job-Switch</th><th>Bypass %</th><th>DevFee Endpoints</th></tr></thead>
        <tbody id="minerRows"><tr><td colspan="8" class="muted">Waiting for miner data…</td></tr></tbody>
      </table>
    </div>
  </div>
</div>
<script>
(function () {
  ${BRIDGE_JS}
  function scoreCell(val) {
    const pct = Math.max(0, Math.min(100, Number(val) || 0));
    return '<span class="score"><strong>' + pct.toFixed(1) + '</strong><span class="sbar"><span style="width:' + pct.toFixed(1) + '%"></span></span></span>';
  }
  function render(d) {
    if (!d || typeof d !== "object") return;
    const totals = d.totals || {};
    const pools = Array.isArray(d.pools) ? d.pools : [];
    const miners = Array.isArray(d.miners) ? d.miners : [];
    if (d.links && d.links.benchmarks_url) document.getElementById("benchLink").href = d.links.benchmarks_url;

    document.getElementById("tPools").textContent = fmtNum(totals.pools ?? pools.length);
    document.getElementById("tMiners").textContent = fmtNum(totals.miners ?? miners.length);
    document.getElementById("tVerified").textContent = fmtNum(totals.verified_receipts ?? 0) + " / " + fmtNum(totals.receipts ?? 0);
    document.getElementById("tRtt").textContent = totals.median_rtt_ms != null ? (fmtNum(totals.median_rtt_ms, 1) + " ms") : "—";

    const pBody = document.getElementById("poolRows");
    pBody.innerHTML = pools.length
      ? pools.map((p, i) => {
          const b = p.breakdown || {};
          const link = p.pool_url || p.pool_mining_url || "https://pearl.observer/mining";
          const take = p.effective_pool_take_pct != null ? (fmtNum(p.effective_pool_take_pct, 2) + "% take") : "pending";
          return '<tr><td>' + (i + 1) + '</td><td><a target="_blank" rel="noopener noreferrer" href="' + esc(link) + '">' + esc(p.pool_host) + ' ↗</a></td><td>' + scoreCell(p.pool_score) + '</td><td>' + fmtNum(b.payout_honesty, 1) + ' <span class="muted">(' + esc(take) + ')</span></td><td>' + fmtNum(b.job_speed, 1) + '</td><td>' + fmtNum(b.stability, 1) + '</td><td>' + fmtNum(b.transparency, 1) + '</td><td>' + (p.verified_receipts || 0) + '/' + (p.receipts || 0) + '</td></tr>';
        }).join("")
      : '<tr><td colspan="8" class="muted">No pool audits recorded yet.</td></tr>';

    const mBody = document.getElementById("minerRows");
    mBody.innerHTML = miners.length
      ? miners.map((m, i) => {
          const b = m.breakdown || {};
          const eps = Array.isArray(m.devfee_destinations) && m.devfee_destinations.length
            ? m.devfee_destinations.map((ep) => '<span class="pill' + (ep.classification === "known_devfee" ? " on" : "") + '" style="padding:1px 7px;font-size:10px">' + esc(ep.remote_addr) + ' (' + (ep.receipts_seen || 0) + '/' + (m.receipts || 0) + ')</span>').join(" ")
            : '<span class="muted">None observed</span>';
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(m.software_name) + ' <span style="color:#e5b8b8">' + esc(m.software_version) + '</span></td><td>' + scoreCell(m.miner_score) + '</td><td>' + fmtNum(b.devfee_honesty, 1) + '</td><td>' + fmtNum(b.hashrate_honesty, 1) + '</td><td>' + fmtNum(b.job_switch_efficiency, 1) + '</td><td>' + fmtNum(m.observed_devfee_bypass_pct, 2) + '%</td><td>' + eps + '</td></tr>';
        }).join("")
      : '<tr><td colspan="8" class="muted">No miner software audits recorded yet.</td></tr>';

    requestAnimationFrame(notifySize);
  }
  bootBridge("pearl-observer-leaderboard", render);
})();
</script>
</body>
</html>`;
