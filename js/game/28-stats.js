const SLStats = (() => {
  const KEY = "saltline.runs";
  const MAX_RUNS = 500;
  const KEEP_SAMPLES = 60;
  const RANGES = [
    ["near", 10],
    ["mid", 25],
    ["far", Infinity],
  ];

  let n = null;
  let cur = null;
  let shot = null;
  let landed = new Set();
  let blockedShots = new WeakSet();
  let lastSrc = null;
  let tracked = new Map();
  let ui = null;

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      return raw && Array.isArray(raw.runs) ? raw.runs : [];
    } catch {
      return [];
    }
  }

  function store(runs) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, runs: runs.slice(-MAX_RUNS) }));
    } catch {}
  }

  const r1 = (x) => Math.round(x * 10) / 10;
  const bump = (o, k, by = 1) => (o[k] = r1((o[k] || 0) + by));
  const push = (o, k, v) => {
    const a = o[k] || (o[k] = []);
    a.length < KEEP_SAMPLES && a.push(r1(v));
  };

  function gun(id) {
    if (!cur) return null;
    return (
      cur.guns[id] ||
      (cur.guns[id] = {
        shots: 0,
        hits: 0,
        weak: 0,
        kills: 0,
        stk: {},
        ttk: {},
        held: 0,
        dmg: 0,
        ads: { shots: 0, hits: 0 },
        range: { near: [0, 0], mid: [0, 0], far: [0, 0] },
        reloads: 0,
        emptyReloads: 0,
        blocked: 0,
        spec: gunSpec(id),
      })
    );
  }

  const heldRig = () => (n && n.weapon && n.weapon.rigs ? n.weapon.rigs[n.weapon.current] : null);

  function heldGun() {
    const rig = heldRig();
    return rig ? rig.slot.gunId || rig.def.gunId || null : null;
  }

  function gunSpec(id) {
    const rig = heldRig();
    if (!rig || heldGun() !== id) return null;
    const d = rig.def;
    return `${d.damage}${d.pellets > 1 ? "x" + d.pellets : ""}/${d.rpm}/${d.magSize}`;
  }

  const rangeOf = (dist) => RANGES.find(([, max]) => dist < max)[0];

  function opInfo() {
    const op = typeof SLOperations !== "undefined" && SLOperations.current;
    return op ? { op: op.id, opName: op.name } : { op: null, opName: null };
  }

  function holdoutInfo() {
    const area = { ship: "Ship", island: "Island" }[SLAreas.current];
    return area ? { op: `holdout-${SLAreas.current}`, opName: `Holdout \u00B7 ${area}` } : { op: "holdout", opName: "Holdout" };
  }

  function begin({ mode = "mission", attempt = 1 } = {}) {
    cur && finish("restart");
    if (mode !== "holdout" && opInfo().op === "walk") return;
    const inp = n && n.input;
    cur = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      at: new Date().toISOString(),
      mode,
      ...(mode === "holdout" ? holdoutInfo() : opInfo()),
      diff: (n && n.game && n.game.difficulty) || "hard",
      attempt,
      device: inp ? (inp.touch ? "touch" : inp.device || "kbm") : "kbm",
      primary: typeof SLCampaign !== "undefined" ? SLCampaign.primary() : null,
      sidearm: typeof SLCampaign !== "undefined" ? SLCampaign.sidearm() : null,
      alarm: null,
      result: null,
      reason: null,
      time: 0,
      tasks: [],
      kills: {},
      killsBy: {},
      dmg: {},
      hitsTaken: 0,
      guns: {},
      melee: { swings: 0, hits: 0, kills: 0, takedowns: 0 },
      grenades: { frag: 0, smoke: 0, hits: 0, kills: 0 },
    };
    shot = null;
    landed = new Set();
    blockedShots = new WeakSet();
    lastSrc = null;
    tracked = new Map();
    credited = new WeakSet();
    frames = { count: 0, ms: 0, slow: 0, last: 0 };
  }

  let frames = { count: 0, ms: 0, slow: 0, last: 0 };

  function tick(dt) {
    if (!cur) return;
    cur.time += dt;
    const held = heldGun();
    held && (gun(held).held += dt);
    const now = performance.now();
    const gap = now - frames.last;
    frames.last = now;
    if (gap > 500) return;
    frames.count++;
    frames.ms += gap;
    gap > 34 && frames.slow++;
  }

  function perf() {
    if (frames.count < 60) return null;
    const s = n.render && n.render.stats ? n.render.stats() : null;
    return {
      fps: Math.round((frames.count * 1000) / frames.ms),
      slow: Math.round((frames.slow / frames.count) * 100),
      refresh: SLGovernor.refresh,
      preset: n.quality.name,
      scale: s ? Math.round(s.scale * 100) : null,
      res: s ? s.res : null,
    };
  }

  function finish(result, extra = {}) {
    if (!cur) return null;
    const run = cur;
    cur = null;
    if (result === "dead") {
      const failed = lastSrc === "fail";
      result = failed ? "failed" : "died";
      run.reason = failed ? (typeof SLCampaign !== "undefined" && SLCampaign.deadReason) || "Mission failed" : `Killed by ${lastSrc || "unknown"}`;
    }
    run.result = result;
    if (extra.time != null) run.time = extra.time;
    run.time = r1(run.time);
    run.perf = perf();
    run.lastGun = heldGun();
    for (const g of Object.values(run.guns)) ((g.held = r1(g.held)), (g.dmg = r1(g.dmg)));
    extra.rating && (run.rating = extra.rating);
    extra.accuracy != null && (run.accuracy = Math.round(extra.accuracy * 100));
    extra.holdout && (run.holdout = { waves: extra.holdout.waves, kills: extra.holdout.kills, score: extra.holdout.score });
    if (result === "restart" && run.time < 3) return run;
    const runs = load();
    runs.push(run);
    store(runs);
    ui && !ui.root.hidden && render();
    return run;
  }

  const pending = new Map();
  let credited = new WeakSet();

  function credit(t, type, dist) {
    bump(cur.killsBy, t.gun);
    if (t.gun === "melee") return cur.melee.kills++;
    if (t.gun === "frag") return cur.grenades.kills++;
    if (t.gun === "other") return;
    const g = gun(t.gun);
    g.kills++;
    push(g.stk, type, t.k);
    push(g.ttk, type, cur.time - t.t0);
    dist != null && g.range[rangeOf(dist)][1]++;
  }

  function onHitEnemy(ev) {
    if (!cur || !ev || !ev.enemy) return;
    const now = cur.time;
    const from = ev.shot || shot;
    const hitKey = ev.shot ? "x" + ev.shot.id : shot && shot.id;
    if (ev.melee) {
      cur.melee.hits++;
      ev.takedown && cur.melee.takedowns++;
    } else if (ev.grenade) cur.grenades.hits++;
    else if (from) {
      const g = gun(from.gun);
      if (!landed.has(hitKey)) {
        landed.add(hitKey);
        g.hits++;
        from.ads && g.ads.hits++;
        ev.dist != null && g.range[rangeOf(ev.dist)][0]++;
      }
      ev.weak && g.weak++;
      g.dmg += ev.damage || 0;
    }
    const key = ev.melee ? "melee" : ev.grenade ? ev.grenade : from ? from.gun : "other";
    let t = tracked.get(ev.enemy);
    (!t || t.gun !== key) && tracked.set(ev.enemy, (t = { gun: key, k: 0, last: null, t0: now }));
    const sid = ev.melee ? "m" + now : ev.grenade ? "g" + now : from ? hitKey : null;
    sid !== t.last && ((t.last = sid), t.k++);
    if (ev.killed) {
      ev.enemy.alive && credited.add(ev.enemy);
      const type = ev.enemy.role || pending.get(ev.enemy) || ev.enemy.type || ev.enemy.kind || "enemy";
      pending.delete(ev.enemy);
      tracked.delete(ev.enemy);
      credit(t, type, ev.dist);
    }
  }

  function onKilled(ev) {
    if (!cur || !ev || !ev.enemy) return;
    const e = ev.enemy;
    const type = ev.type || e.type || "enemy";
    bump(cur.kills, e.variant || e.role || type);
    if (credited.delete(e)) return;
    pending.set(e, type);
    const run = cur;
    Promise.resolve().then(() => {
      if (!pending.has(e)) return;
      pending.delete(e);
      tracked.delete(e);
      run === cur && bump(cur.killsBy, "other");
    });
  }

  function init(game) {
    n = game;
    let shots = 0;
    const on = (e, f) => n.events.on(e, f);
    on("weapon:trigger", (ev) => {
      if (!cur || !ev) return;
      shot = { gun: ev.gun, ads: !!ev.ads, id: ++shots };
      const g = gun(ev.gun);
      g.shots++;
      shot.ads && g.ads.shots++;
    });
    on("weapon:fire", () => (shot = null));
    on("weapon:reload", (ev) => {
      const id = cur && ev && ev.phase === "start" && heldGun();
      if (!id) return;
      const g = gun(id);
      g.reloads++;
      ev.empty && g.emptyReloads++;
    });
    on("enemy:shieldBlock", (ev) => {
      const from = (ev && ev.shot) || shot;
      if (!cur || !from || blockedShots.has(from)) return;
      blockedShots.add(from);
      gun(from.gun).blocked++;
    });
    on("weapon:melee", () => cur && cur.melee.swings++);
    on("weapon:throw", (ev) => cur && ev && cur.grenades[ev.kind] != null && cur.grenades[ev.kind]++);
    on("player:hitEnemy", onHitEnemy);
    on("stealth:alarm", (ev) => cur && (cur.alarm = { reason: ev.reason, time: r1(cur.time) }));
    on("enemy:killed", onKilled);
    on("enemy:spawn", (ev) => ev && tracked.delete(ev.enemy));
    on("player:hit", (ev) => {
      if (!cur || !ev) return;
      lastSrc = ev.src || "other";
      if (lastSrc === "fail") return;
      cur.hitsTaken++;
      bump(cur.dmg, lastSrc, ev.amount || 0);
    });
    on("mission:task", (ev) => cur && ev && cur.tasks.push({ type: ev.type, t: r1(cur.time) }));
    on("holdout:wave", (ev) => cur && ev && (cur.wave = Math.max(cur.wave || 0, ev.wave || 0)));
    on("player:rescued", () => cur && bump(cur, "rescued"));
  }

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmt = (s) => {
    s = Math.max(0, Math.round(s || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
  };
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) + "%" : "—");
  const median = (a) => {
    if (!a || !a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const gunName = (id) => (id === "melee" ? "Melee" : (typeof SLArsenal !== "undefined" && SLArsenal.byId[id] && SLArsenal.byId[id].name) || id);

  function summarize(runs) {
    const guns = {};
    const dmg = {};
    const deaths = {};
    const ops = {};
    const melee = { swings: 0, hits: 0, kills: 0, takedowns: 0 };
    const grenades = { frag: 0, smoke: 0, hits: 0, kills: 0 };
    let time = 0;
    for (const r of runs) {
      time += r.time || 0;
      const o = ops[r.op] || (ops[r.op] = { name: r.opName || r.op, runs: 0, wins: 0, best: null });
      o.runs++;
      if (r.result === "complete") (o.wins++, (o.best = o.best == null ? r.time : Math.min(o.best, r.time)));
      (r.result === "died" || r.result === "failed") && bump(deaths, r.reason || r.result);
      for (const k in r.dmg || {}) bump(dmg, k, r.dmg[k]);
      for (const k in melee) melee[k] += (r.melee && r.melee[k]) || 0;
      for (const k in grenades) grenades[k] += (r.grenades && r.grenades[k]) || 0;
      for (const id in r.guns || {}) {
        const s = r.guns[id];
        if (!s.shots) continue;
        const g = guns[id] || (guns[id] = { shots: 0, hits: 0, weak: 0, kills: 0, stk: {}, held: 0, timedKills: 0 });
        g.shots += s.shots;
        g.hits += s.hits;
        g.weak += s.weak;
        g.kills += s.kills;
        s.held && ((g.held += s.held), (g.timedKills += s.kills));
        for (const t in s.stk || {}) (g.stk[t] || (g.stk[t] = [])).push(...s.stk[t]);
      }
    }
    return { guns, dmg, deaths, ops, melee, grenades, time };
  }

  function build() {
    const root = document.createElement("div");
    root.className = "sl-stats";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Field log");
    root.hidden = !0;
    root.innerHTML = `
      <header class="sl-stats-h">
        <div><span class="sl-k">Field log</span><h2>Stats</h2></div>
        <div class="sl-stats-acts">
          <button class="btn small" data-st="export">Export</button>
          <button class="btn small" data-st="copy">Copy</button>
          <button class="btn small" data-st="clear">Clear</button>
          <button class="btn small" data-st="close">Close</button>
        </div>
      </header>
      <p class="sl-stats-msg" aria-live="polite"></p>
      <div class="sl-stats-b"></div>`;
    (document.querySelector(".menu") || document.getElementById("ui")).appendChild(root);
    const body = root.querySelector(".sl-stats-b");
    const msg = root.querySelector(".sl-stats-msg");
    let clearArm = 0;
    root.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-st]");
      if (!b) return;
      const a = b.dataset.st;
      a === "close"
        ? close()
        : a === "export"
          ? exportLog().then((how) => say(how))
          : a === "copy"
            ? copyLog().then((ok) => say(ok ? "Log copied to the clipboard." : "Copy failed. Use Export instead."))
            : a === "clear" &&
              (Date.now() - clearArm < 3000
                ? (store([]), (clearArm = 0), render(), say("Log cleared."))
                : ((clearArm = Date.now()), say("Tap Clear again to delete every saved run.")));
    });
    addEventListener(
      "keydown",
      (ev) => {
        ev.code === "Escape" && !root.hidden && (ev.preventDefault(), ev.stopPropagation(), close());
      },
      !0,
    );
    function say(t) {
      msg.textContent = t || "";
    }
    return { root, body, say };
  }

  function render() {
    if (!ui) return;
    const runs = load();
    if (!runs.length) {
      ui.body.innerHTML = `<p class="sl-stats-empty">No runs saved yet. Every deploy is logged on this device: kills, damage taken, accuracy and time per gun.</p>`;
      return;
    }
    const s = summarize(runs);
    const wins = runs.filter((r) => r.result === "complete").length;
    const lost = runs.filter((r) => r.result === "died" || r.result === "failed").length;
    const riflemen = Object.values(s.guns).some((g) => g.stk.rifleman);
    const span = riflemen ? 3 : 2;
    const gunRows = Object.entries(s.guns)
      .sort((a, b) => b[1].kills - a[1].kills || b[1].shots - a[1].shots)
      .map(([id, g]) => {
        const stk = (t) => {
          const m = median(g.stk[t]);
          return m == null ? "—" : String(r1(m));
        };
        return `<tr><th>${esc(gunName(id))}</th><td>${g.shots}</td><td>${pct(g.hits, g.shots)}</td><td>${g.weak}</td><td>${g.kills}</td><td>${g.held >= 30 ? r1((g.timedKills * 60) / g.held) : "—"}</td><td>${stk("gull")}</td><td>${stk("hound")}</td>${riflemen ? `<td>${stk("rifleman")}</td>` : ""}</tr>`;
      })
      .join("");
    const m = s.melee;
    const meleeRow = m.swings ? `<tr><th>Melee</th><td>${m.swings}</td><td>${pct(m.hits, m.swings)}</td><td>—</td><td>${m.kills}</td><td>—</td><td colspan="${span}">${m.takedowns} takedowns</td></tr>` : "";
    const gr = s.grenades;
    const fragRow = gr.frag ? `<tr><th>Frag</th><td>${gr.frag}</td><td>—</td><td>—</td><td>${gr.kills}</td><td>—</td><td colspan="${span}">${gr.hits} enemies hit</td></tr>` : "";
    const smokeRow = gr.smoke ? `<tr><th>Smoke</th><td>${gr.smoke}</td><td>—</td><td>—</td><td>—</td><td>—</td><td colspan="${span}">thrown</td></tr>` : "";
    const dmgTotal = Object.values(s.dmg).reduce((a, b) => a + b, 0);
    const dmgRows = Object.entries(s.dmg)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `<li><span>${esc(k)}</span><i style="width:${Math.max(2, Math.round((v / (dmgTotal || 1)) * 100))}%"></i><b>${Math.round(v)}</b></li>`)
      .join("");
    const deathRows = Object.entries(s.deaths)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, v]) => `<li><span>${esc(k)}</span><b>${v}</b></li>`)
      .join("");
    const opRows = Object.values(s.ops)
      .map((o) => `<tr><th>${esc(o.name)}</th><td>${o.runs}</td><td>${o.wins}</td><td>${o.best == null ? "—" : fmt(o.best)}</td></tr>`)
      .join("");
    const recent = runs
      .slice(-12)
      .reverse()
      .map(
        (r) =>
          `<tr class="r-${esc(r.result)}"><th>${esc(r.opName || r.op)}</th><td>${esc(r.diff)}</td><td>${esc(r.result)}${r.rating ? " · " + esc(r.rating) : ""}</td><td>${fmt(r.time)}</td><td>${esc(r.reason || (r.holdout ? `wave ${r.holdout.waves} · ${r.holdout.score}` : ""))}</td></tr>`,
      )
      .join("");
    ui.body.innerHTML = `
      <dl class="sl-stats-sum">
        <div><dt>Runs</dt><dd>${runs.length}</dd></div>
        <div><dt>Completed</dt><dd>${wins}</dd></div>
        <div><dt>Lost</dt><dd>${lost}</dd></div>
        <div><dt>Time played</dt><dd>${fmt(s.time)}</dd></div>
      </dl>
      <h3>Weapons</h3>
      <div class="sl-stats-scroll"><table class="sl-stats-t">
        <thead><tr><th>Gun</th><th>Shots</th><th>Hit</th><th>Weak</th><th>Kills</th><th title="Kills per minute with the gun in hand">Per min</th><th title="Median hits per Gull kill">Gull</th><th title="Median hits per Hound kill">Hound</th>${riflemen ? `<th title="Median hits per Rifleman kill">Rifleman</th>` : ""}</tr></thead>
        <tbody>${gunRows}${meleeRow}${fragRow}${smokeRow}</tbody>
      </table></div>
      <p class="sl-stats-note">Per min: kills per minute with the gun in hand. Gull${riflemen ? ", Hound and Rifleman" : " and Hound"}: median hits to kill one.</p>
      <div class="sl-stats-cols">
        <div><h3>Damage taken</h3><ul class="sl-stats-bars">${dmgRows || "<li><span>none</span></li>"}</ul></div>
        <div><h3>What ended runs</h3><ul class="sl-stats-list">${deathRows || "<li><span>Nothing yet</span></li>"}</ul></div>
      </div>
      <h3>Operations</h3>
      <div class="sl-stats-scroll"><table class="sl-stats-t">
        <thead><tr><th>Operation</th><th>Runs</th><th>Done</th><th>Best</th></tr></thead><tbody>${opRows}</tbody>
      </table></div>
      <h3>Recent runs</h3>
      <div class="sl-stats-scroll"><table class="sl-stats-t">
        <thead><tr><th>Operation</th><th>Difficulty</th><th>Result</th><th>Time</th><th>Notes</th></tr></thead><tbody>${recent}</tbody>
      </table></div>`;
  }

  function exportText() {
    return JSON.stringify({ game: "saltline", exported: new Date().toISOString(), v: 1, runs: load() }, null, 1);
  }

  async function exportLog() {
    const text = exportText();
    const name = `saltline-log-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const file = typeof File === "function" ? new File([text], name, { type: "application/json" }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Saltline log" });
        return "Log shared.";
      }
    } catch (e) {
      if (e && e.name === "AbortError") return "";
    }
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return `Saved ${name}.`;
  }

  async function copyLog() {
    try {
      await navigator.clipboard.writeText(exportText());
      return !0;
    } catch {
      return !1;
    }
  }

  function open() {
    ui || (ui = build());
    ui.say("");
    render();
    ui.root.hidden = !1;
    const first = ui.root.querySelector('[data-st="close"]');
    first && first.focus({ preventScroll: !0 });
  }

  function close() {
    if (!ui || ui.root.hidden) return;
    ui.root.hidden = !0;
    const b = document.querySelector('[data-sl="stats"]');
    b && b.focus({ preventScroll: !0 });
  }

  return {
    init,
    begin,
    tick,
    finish,
    open,
    close,
    runs: load,
    exportText,
    get current() {
      return cur;
    },
    get isOpen() {
      return !!ui && !ui.root.hidden;
    },
  };
})();
