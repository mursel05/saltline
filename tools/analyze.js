const fs = require("fs");
const path = require("path");

const HP = { standard: { gull: 45, hound: 140, rifleman: 100, foreman: 320 }, hard: { gull: 55, hound: 170, rifleman: 121, foreman: 389 }, brutal: { gull: 60, hound: 200, rifleman: 143, foreman: 457 } };

function loadRuns(file) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const runs = Array.isArray(raw) ? raw : Array.isArray(raw.runs) ? raw.runs : null;
  if (!runs) throw new Error("No runs array found. Export the log from the in-game Stats screen.");
  return runs;
}

const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const r1 = (x) => (x == null ? "-" : String(Math.round(x * 10) / 10));
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) + "%" : "-");
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

function table(head, rows) {
  const all = [head, ...rows].map((r) => r.map(String));
  const w = head.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  const line = (r) => "  " + r.map((c, i) => c.padEnd(w[i])).join("  ");
  return [line(all[0]), "  " + w.map((x) => "-".repeat(x)).join("  "), ...all.slice(1).map(line)].join("\n");
}

function report(runs, { diff = null } = {}) {
  const sel = diff ? runs.filter((r) => r.diff === diff) : runs;
  const out = [];
  const played = sel.reduce((a, r) => a + (r.time || 0), 0);
  const count = (res) => sel.filter((r) => r.result === res).length;
  out.push(`Saltline balance report${diff ? ` (${diff})` : ""}`);
  out.push(`${sel.length} runs, ${fmt(played)} played: ${count("complete")} complete, ${count("died")} died, ${count("failed")} failed, ${count("quit") + count("restart")} quit or restarted\n`);

  const ops = {};
  for (const r of sel) {
    const o = ops[r.op] || (ops[r.op] = { name: r.opName || r.op, runs: [], wins: [], reasons: {} });
    o.runs.push(r);
    r.result === "complete" && o.wins.push(r.time);
    (r.result === "died" || r.result === "failed") && (o.reasons[r.reason] = (o.reasons[r.reason] || 0) + 1);
  }
  out.push("Operations");
  out.push(
    table(
      ["Operation", "Runs", "Win rate", "Median win", "Top loss"],
      Object.values(ops).map((o) => {
        const top = Object.entries(o.reasons).sort((a, b) => b[1] - a[1])[0];
        const ended = o.runs.filter((r) => r.result !== "quit" && r.result !== "restart").length;
        return [o.name, o.runs.length, pct(o.wins.length, ended), o.wins.length ? fmt(median(o.wins)) : "-", top ? `${top[0]} (${top[1]})` : "-"];
      }),
    ),
  );

  const measured = {};
  for (const r of sel) if (r.perf) (measured[`${r.perf.preset} @ ${r.perf.refresh} Hz`] ||= []).push(r.perf);
  if (Object.keys(measured).length) {
    out.push("\nFrame rate");
    out.push(
      table(
        ["Preset", "Runs", "Median FPS", "Worst run", "Slow frames", "Resolution"],
        Object.entries(measured).map(([name, list]) => [
          name,
          list.length,
          r1(median(list.map((p) => p.fps))),
          Math.min(...list.map((p) => p.fps)),
          r1(median(list.map((p) => p.slow))) + "%",
          list[list.length - 1].res ? `${list[list.length - 1].res.join("x")} (${list[list.length - 1].scale}%)` : "-",
        ]),
      ),
    );
  }

  const tasks = {};
  for (const r of sel)
    (r.tasks || []).forEach((t, i) => {
      const prev = i ? r.tasks[i - 1].t : 0;
      (tasks[t.type] || (tasks[t.type] = [])).push(t.t - prev);
    });
  if (Object.keys(tasks).length) {
    out.push("\nTask durations (seconds from the previous task)");
    out.push(table(["Task", "Done", "Median", "Slowest"], Object.entries(tasks).map(([k, a]) => [k, a.length, r1(median(a)), r1(Math.max(...a))])));
  }

  const guns = {};
  for (const r of sel)
    for (const id in r.guns || {}) {
      const s = r.guns[id];
      if (!s.shots) continue;
      const g = guns[id] || (guns[id] = { shots: 0, hits: 0, weak: 0, kills: 0, stk: {}, ttk: {}, runs: 0, handling: [] });
      s.held != null && g.handling.push(s);
      g.runs++;
      for (const k of ["shots", "hits", "weak", "kills"]) g[k] += s[k] || 0;
      for (const t in s.stk || {}) (g.stk[t] || (g.stk[t] = [])).push(...s.stk[t]);
      for (const t in s.ttk || {}) (g.ttk[t] || (g.ttk[t] = [])).push(...s.ttk[t]);
    }
  out.push("\nWeapons (stk = median hits per kill, ttk = median seconds from first hit to kill)");
  out.push(
    table(
      ["Gun", "Runs", "Shots", "Hit", "Weak hits", "Kills", "Gull stk", "Hound stk", "Rifleman stk", "Foreman stk", "Gull ttk", "Hound ttk", "Rifleman ttk", "Foreman ttk"],
      Object.entries(guns)
        .sort((a, b) => b[1].kills - a[1].kills)
        .map(([id, g]) => [
          id,
          g.runs,
          g.shots,
          pct(g.hits, g.shots),
          g.weak,
          g.kills,
          r1(median(g.stk.gull || [])),
          r1(median(g.stk.hound || [])),
          r1(median(g.stk.rifleman || [])),
          r1(median(g.stk.foreman || [])),
          r1(median(g.ttk.gull || [])),
          r1(median(g.ttk.hound || [])),
          r1(median(g.ttk.rifleman || [])),
          r1(median(g.ttk.foreman || [])),
        ]),
    ),
  );

  const handled = Object.entries(guns).flatMap(([id, g]) => Object.entries(Object.groupBy(g.handling, (s) => s.spec || "?")).map(([spec, list]) => [id, spec, list]));
  if (handled.length) {
    const sum = (list, pick) => list.reduce((a, s) => a + pick(s), 0);
    const per = (a, b) => (b > 0 ? r1(a / b) : "-");
    out.push("\nHandling (runs with full gun data; stats = damage/rpm/magazine, near < 10 m, mid < 25 m, hits/kills by distance)");
    out.push(
      table(
        ["Gun", "Stats", "Held", "Kills/min", "Damage/s", "Damage/shot", "Shots/kill", "Aimed", "Aimed hit", "Hip hit", "Near", "Mid", "Far", "Reloads/min", "Empty", "Blocked"],
        handled
          .sort((a, b) => sum(b[2], (s) => s.held) - sum(a[2], (s) => s.held))
          .map(([id, spec, list]) => {
            const held = sum(list, (s) => s.held);
            const shots = sum(list, (s) => s.shots);
            const kills = sum(list, (s) => s.kills);
            const aimed = sum(list, (s) => s.ads.shots);
            const aimedHits = sum(list, (s) => s.ads.hits);
            const reloads = sum(list, (s) => s.reloads);
            const range = (k) => `${sum(list, (s) => s.range[k][0])}/${sum(list, (s) => s.range[k][1])}`;
            return [
              id,
              spec,
              fmt(held),
              per(kills * 60, held),
              per(sum(list, (s) => s.dmg), held),
              per(sum(list, (s) => s.dmg), shots),
              per(shots, kills),
              pct(aimed, shots),
              pct(aimedHits, aimed),
              pct(sum(list, (s) => s.hits) - aimedHits, shots - aimed),
              range("near"),
              range("mid"),
              range("far"),
              per(reloads * 60, held),
              pct(sum(list, (s) => s.emptyReloads), reloads),
              sum(list, (s) => s.blocked),
            ];
          }),
      ),
    );
  }

  const melee = sel.reduce((a, r) => {
    for (const k in r.melee || {}) a[k] = (a[k] || 0) + r.melee[k];
    return a;
  }, {});
  melee.swings && out.push(`\nMelee: ${melee.swings} swings, ${pct(melee.hits, melee.swings)} landed, ${melee.kills} kills, ${melee.takedowns} takedowns`);

  const nades = sel.reduce((a, r) => {
    for (const k in r.grenades || {}) a[k] = (a[k] || 0) + r.grenades[k];
    return a;
  }, {});
  (nades.frag || nades.smoke) && out.push(`Grenades: ${nades.frag || 0} frags (${nades.kills || 0} kills, ${nades.hits || 0} enemies hit), ${nades.smoke || 0} smokes`);

  const dmg = {};
  for (const r of sel) for (const k in r.dmg || {}) dmg[k] = (dmg[k] || 0) + r.dmg[k];
  const total = Object.values(dmg).reduce((a, b) => a + b, 0);
  if (total) {
    out.push("\nDamage taken");
    out.push(table(["Source", "Damage", "Share", "Per run"], Object.entries(dmg).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v), pct(v, total), r1(v / sel.length)])));
  }

  const flags = [];
  const kills = Object.values(guns).reduce((a, g) => a + g.kills, 0);
  for (const [id, g] of Object.entries(guns)) {
    g.kills >= 8 && g.kills / kills > 0.45 && Object.keys(guns).length > 2 && flags.push(`${id} gets ${pct(g.kills, kills)} of all kills: it may be overtuned or simply the favourite.`);
    const hs = median(g.stk.hound || []);
    (g.stk.hound || []).length >= 5 && hs >= 9 && flags.push(`${id} needs ${r1(hs)} hits per Hound: consider more damage or a bigger weak-point multiplier.`);
    g.shots >= 100 && g.hits / g.shots < 0.2 && flags.push(`${id} hits only ${pct(g.hits, g.shots)} of shots: spread or recoil may be too high.`);
  }
  for (const o of Object.values(ops)) {
    const ended = o.runs.filter((r) => r.result !== "quit" && r.result !== "restart").length;
    ended >= 4 && o.wins.length / ended < 0.3 && flags.push(`${o.name} is won ${pct(o.wins.length, ended)} of the time: check its timers and enemy counts.`);
  }
  out.push("\nFlags");
  out.push(flags.length ? flags.map((f) => "  - " + f).join("\n") : "  None. Not enough data, or nothing stands out yet.");
  out.push(`\nReference HP: ${Object.entries(HP).map(([d, h]) => `${d} gull ${h.gull} / hound ${h.hound} / rifleman ${h.rifleman} / foreman ${h.foreman}`).join(", ")}`);
  return out.join("\n");
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const diffArg = args.find((a) => a.startsWith("--diff="));
  if (!file) {
    console.log("Usage: node tools/analyze.js <saltline-log.json> [--diff=standard|hard|brutal]");
    process.exit(1);
  }
  console.log(report(loadRuns(path.resolve(file)), { diff: diffArg ? diffArg.slice(7) : null }));
}

module.exports = { loadRuns, report };
