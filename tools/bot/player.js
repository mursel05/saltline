window.BOT = (() => {
  const G = __G, T3 = G.THREE;
  const V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
  const DEG = Math.PI / 180;
  const clock = performance.now.bind(performance);
  performance.now = () => G.time.t * 1000;
  const LIM = { react: [0.2, 0.3], turn: 7, gain: 20, errStart: 1.3, errEnd: 0.3, errHip: 1.0, settle: 0.6, burst: [5, 9], pause: [0.12, 0.28], fov: 55, sight: 55, hurt: 66, ok: 92, coverMax: 16 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const P = G.player, I = G.input, W = G.weapon, nav = G.physics.nav, phys = G.physics;
  let s, log, press = new Set(), opts = {};
  I.pressed = (k) => press.has(k);
  I.update = function () {};

  function fresh() {
    s = { t: 0, seen: new Map(), tgt: null, tgtT: 0, err: [0, 0], burst: 0, pauseT: 0, strafe: 1, strafeT: 0, path: null, pathT: 0, cover: null, coverT: 0, noCoverT: 0, senseT: 0, stuckT: 0, unT: 0, unDir: 1, lastPos: V(), hitFrom: null, hitT: 0, nade: null, nadeT: 6, lag: new Map(), fightT: 0, wantMove: false, holdT: 0, climb: 0 };
    log = { steps: [], dmg: {}, minHp: 100, lowHits: 0, low: false, stuck: 0, stuckAt: [], idle: [], hostMin: null, muleMin: null, bossT: {}, fragged: 0, hpAtStep: [], bombs: [], kills: 0, covers: 0, still: 0, dist: 0 };
  }
  fresh();
  G.events.on("player:hit", (e) => { if (!s) return; const from = e.src === "heron" ? (heron()?.state === "sweep" ? "heron swing" : "heron throw") : e.src; log.dmg[from] = (log.dmg[from] || 0) + e.amount; s.hitFrom = e.fromPos ? e.fromPos.clone() : null; s.hitT = s.t; s.hitSrc = e.src; });
  G.events.on("enemy:killed", () => log && log.kills++);
  G.events.on("objective:done", (e) => { log && log.steps.push([+G.game.run.time.toFixed(1), `${e.id}${e.index}/${e.total}`, Math.round(P.health), log.stepMin ?? 100]); if (log) log.stepMin = P.health; if (e.id === "defuse") log.bombs.push(s.bombLeft); });
  G.events.on("objective:all", () => log && log.steps.push([+G.game.run.time.toFixed(1), "all", Math.round(P.health), log.stepMin ?? 100]));
  G.events.on("stealth:alarm", (e) => log && (log.alarm = [+G.game.run.time.toFixed(1), e.reason]));

  const center = (e) => e.isBoss ? bossAim(e) : V(e.pos.x, e.pos.y + (e.type === "hound" ? 0.72 : e.type === "stevedore" ? 1.15 : 0), e.pos.z);
  const heron = () => SLBosses.list.find((b) => b.kind === "heron" && b.active);
  const openPart = (b, eye = P.eye) => { const found = G.enemies.nearestPart(b, eye, LIM.sight); return found && found.open ? found : null; };
  function bossAim(b) {
    if (b.kind === "heron") return openPart(b)?.point || V(b.pos.x, b.pos.y + 7, b.pos.z);
    if (b.kind === "albatross") return b.core.getWorldPosition(V());
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    const dx = P.pos.x - b.pos.x, dz = P.pos.z - b.pos.z, L = Math.hypot(dx, dz) || 1;
    if ((fx * dx + fz * dz) / L < 0.1) return b.core.getWorldPosition(V());
    return V(b.pos.x, b.pos.y + 1.35, b.pos.z);
  }
  const los = (a, b) => { try { return phys.lineOfSight(a, b); } catch { return false; } };

  function sense(dt) {
    s.senseT -= dt;
    if (s.senseT > 0) return;
    const step = 0.1; s.senseT = step;
    const f = P.forward;
    const alive = new Set();
    for (const e of G.enemies.list) {
      if (!e.alive || e.passive) continue;
      alive.add(e);
      const c = center(e), d = c.distanceTo(P.eye);
      let r = s.seen.get(e);
      const dx = c.x - P.eye.x, dz = c.z - P.eye.z, L = Math.hypot(dx, dz) || 1, fl = Math.hypot(f.x, f.z) || 1;
      const inView = (dx * f.x + dz * f.z) / (L * fl) > Math.cos(LIM.fov * DEG);
      const vis = d < LIM.sight && (inView || d < 5) && (e.kind === "heron" ? !!openPart(e) : los(P.eye, c));
      if (!r) { if (!vis) continue; r = { first: s.t, react: rnd(...LIM.react) * (inView && (dx*f.x+dz*f.z)/(L*fl) > .85 ? 1 : 1.3), last: s.t }; s.seen.set(e, r); }
      if (vis) { if (s.t - r.last > 2.5) { r.first = s.t; r.react = rnd(...LIM.react); } r.last = s.t; }
      r.vis = vis; r.d = d;
    }
    for (const e of s.seen.keys()) if (!alive.has(e)) s.seen.delete(e);
  }
  const threats = () => [...s.seen].filter(([e, r]) => r.vis && s.t - r.first > r.react && !(e.kind === "albatross" && e.shield) && e.state !== "intro").map(([e]) => e);

  function pick(list) {
    if (s.tgt && list.includes(s.tgt) && s.t - s.tgtT < 2.2) return s.tgt;
    let best = null, bs = 1e9;
    for (const e of list) {
      let k = e.pos.distanceTo(P.pos);
      if (e.isBoss) k += e.state === "stunned" || e.state === "vent" ? -12 : 12;
      if (e.variant === "sniper") k -= 8;
      if (e.mode === "patrol") k += 12;
      if (e === s.tgt) k -= 4;
      if (k < bs) (bs = k), (best = e);
    }
    if (best !== s.tgt) { s.tgt = best; s.lagPos = null; s.acq = s.t; s.err = [gauss() * LIM.errStart, gauss() * LIM.errStart]; }
    s.tgtT = s.t;
    return best;
  }
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / 0.707; };

  function lookAt(p, dt, soft = 1) {
    const dx = p.x - P.eye.x, dy = p.y - P.eye.y, dz = p.z - P.eye.z;
    const wy = Math.atan2(-dx, -dz), wp = Math.atan2(dy, Math.hypot(dx, dz));
    const f = P.forward;
    const ey = wrap(wy - Math.atan2(-f.x, -f.z)), ep = wp - Math.asin(Math.max(-1, Math.min(1, f.y)));
    const st = (e) => Math.max(-LIM.turn * dt, Math.min(LIM.turn * dt, e * Math.min(1, LIM.gain * soft * dt)));
    const k = P.lookScale || 1;
    I.look.dx = -st(ey) / k; I.look.dy = -st(ep) / k;
    return Math.hypot(ey * Math.cos(wp), ep);
  }
  function walk(dir, mag = 1) {
    const L = Math.hypot(dir.x, dir.z); if (L < 1e-3) return;
    const x = dir.x / L, z = dir.z / L, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    I.move.x = (x * cy - z * sy) * mag; I.move.y = (-x * sy - z * cy) * mag;
    s.wantMove = true;
  }
  const LV = [0, 5.8, 5.8, 5.8, 5.8];
  const HEADLAND = 6;
  const SEARCH = 4;
  const COLLECT = 40;
  function headland(goal) {
    const { CONTAINER: { low, along, length }, STAIR } = SLFulmar;
    const at = (d, jump) => ({ x: low[0] + along[0] * d, z: low[1] + along[1] * d, jump });
    const way = [at(-2), at(-0.4), at(1.4, true), at(length / 2), { x: 29.3, z: -19.3, stop: true }, { x: STAIR.foot - STAIR.step - 0.5, z: STAIR.z - 0.3, jump: true }, { x: 21, z: STAIR.z }, { x: 20, z: -21 }, { x: 24, z: -27 }, { x: 24.2, z: -32 }];
    const up = goal.y > HEADLAND;
    if (s.climbUp !== up) (s.climbUp = up), (s.climb = up ? 0 : way.length - 1);
    if (up && s.climb > 2 && P.pos.y < 0.3) s.climb = 0;
    if (up && s.climb === way.length) return goal;
    if (!up && s.climb < 0) return pathTo(goal);
    const next = way[s.climb], near = d2(P.pos, next);
    if (up && s.climb === 0 && near > 1) return pathTo(V(next.x, 0, next.z));
    const speed = Math.hypot(P.vel.x, P.vel.z) * near || 1;
    const aligned = (P.vel.x * (next.x - P.pos.x) + P.vel.z * (next.z - P.pos.z)) / speed > 0.95 && speed > 3 * near;
    if (up && next.jump && P.onGround && !s.leapt && aligned) { press.add("jump"); s.leapt = true; }
    if (up && next.stop && near < 0.35 && Math.hypot(P.vel.x, P.vel.z) > 0.8) return P.pos.clone();
    if (near < 0.4 && !(next.jump && up && !P.onGround)) { s.climb += up ? 1 : -1; s.leapt = false; }
    const q = V(next.x, P.pos.y, next.z); q.stairs = true; return q;
  }
  function route(goal) {
    if (SLAreas.current === "island" && G.level.climb.object.visible && (goal.y > HEADLAND || P.pos.y > HEADLAND || (s.climbUp === false && s.climb >= 0))) return headland(goal);
    if (SLAreas.current === "ship" && (P.pos.x < -18 || goal.y > 2.5)) {
      const up = goal.y > 2.5, high = P.pos.y > 0.35;
      if (up || high) {
        const raw = [...SLShip.SPOTS.climbs.port, [-23, -7.9]].map(([x, z], i) => V(x, LV[i], z));
        const seq = up ? raw : raw.slice().reverse();
        if (up && P.pos.y < 0.35 && d2(P.pos, seq[0]) > 0.5 && (s.climbUp !== true || d2(P.pos, seq[0]) > 2 || Math.abs(P.pos.z - seq[0].z) > 0.5)) return pathTo(seq[0]);
        let bi = 1, bd = 1e9;
        for (let i = 1; i < seq.length; i++) {
          const ab = seq[i].clone().sub(seq[i - 1]), ap = P.pos.clone().sub(seq[i - 1]);
          const t = Math.max(0, Math.min(1, ap.dot(ab) / Math.max(1e-6, ab.lengthSq())));
          const q = seq[i - 1].clone().addScaledVector(ab, t); const dy = Math.abs(q.y - P.pos.y);
          const d = d2(q, P.pos) + dy * 4 - (i === s.climb ? 0.6 : 0) - (t < 0.97 ? 0 : -0.3);
          if (d < bd) (bd = d), (bi = i);
        }
        s.climbUp = up; s.climb = bi;
        if (bi === seq.length - 1 && d2(P.pos, seq[bi]) < 0.6) return goal;
        if (d2(P.pos, seq[bi]) < 0.45 && bi < seq.length - 1) (bi++, (s.climb = bi));
        const q = seq[bi].clone(); q.stairs = true; return q;
      }
      s.climbUp = undefined;
    }
    return pathTo(goal);
  }
  function pathTo(goal) {
    s.pathT -= 1 / 60;
    if (!s.path || s.pathT <= 0 || !s.goal || d2(s.goal, goal) > 1) { s.goal = goal.clone(); s.pathT = 0.5; try { s.path = nav.findPath(P.pos, goal); } catch { s.path = null; } }
    if (!s.path || !s.path.length) return goal;
    while (s.path.length > 1 && d2(s.path[0], P.pos) < 0.45) s.path.shift();
    return s.path[0];
  }
  function pathLen(goal) { try { const p = nav.findPath(P.pos, goal); if (!p) return d2(P.pos, goal); let L = 0, a = P.pos; for (const q of p) (L += d2(a, q)), (a = q); return L; } catch { return d2(P.pos, goal); } }

  function findCover(list) {
    const eyes = [...s.seen].filter(([e, r]) => s.t - r.last < 6 && e.kind !== "heron").map(([e]) => V(e.pos.x, e.pos.y + (e.type === "hound" ? 0.9 : e.type === "stevedore" ? 1.6 : e.isBoss ? 1.8 : 0), e.pos.z));
    if (s.hitFrom && s.t - s.hitT < 2) eyes.push(s.hitFrom.clone());
    if (!eyes.length) return null;
    let best = null, bs = 1e9;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * 6.283, r = rnd(2, LIM.coverMax);
      const x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
      if (!nav.isWalkable(x, z)) continue;
      const at = V(x, 1.4, z), low = V(x, 0.8, z), crane = heron();
      if (crane && d2(crane.pos, at) < HERON.near) continue;
      if (eyes.some((e) => los(e, at) || los(e, low))) continue;
      const L = pathLen(at) + (eyes.some((e) => d2(e, at) < 5) ? 8 : 0);
      if (L < bs && L < 20) (bs = L), (best = at.setY(0));
    }
    return best;
  }
  const mark = (p) => SLMissions.markers().filter((m) => m.id.startsWith(p));
  function nearestMark(ms) { return ms.map((m) => [m, pathLen(m.pos)]).sort((a, b) => a[1] - b[1])[0]?.[0]; }
  const quiet = () => G.game.run.mode === "holdout" && !G.game.run.waveOn;
  function hunt() {
    const list = G.enemies.list.filter((e) => e.alive && !e.passive);
    if (quiet() || !list.length || [...s.seen.values()].some((q) => s.t - q.last < SEARCH)) return null;
    if (!s.spot || s.t > s.spotT || d2(s.spot, P.pos) < 1.5) {
      s.spot = reachable(list);
      s.spotT = s.t + SEARCH;
    }
    return s.spot && { pos: s.spot, reach: 1, k: "hunt" };
  }
  function reachable(list) {
    const near = [...list].sort((a, b) => d2(a.pos, P.pos) - d2(b.pos, P.pos)).map((e) => nav.nearest(e.pos.x, e.pos.z));
    const around = Array.from({ length: 12 }, () => [Math.random() * 6.283, rnd(6, 20)]).map(([a, r]) => nav.nearest(P.pos.x + Math.cos(a) * r, P.pos.z + Math.sin(a) * r));
    for (const at of [...near, ...around]) {
      if (!at) continue;
      const spot = V(at.x, 0, at.z);
      if (d2(spot, P.pos) > 2 && nav.findPath(P.pos, spot)?.length) return spot;
    }
    return null;
  }
  function plan() {
    const run = G.game.run, ex = G.level.extraction.pos, type = SLMissions.taskType;
    if (run.mode === "holdout") return hunt();
    if (run.allCut) return { pos: ex, reach: 0.3, push: false, k: "exit" };
    const shelter = mark("shelter")[0];
    if (shelter) return { pos: V(shelter.pos.x, 0, shelter.pos.z), reach: 1.2, escort: true, k: "shelter" };
    if (SLMissions.escortPending && type !== "uplink") return { pos: ex, reach: 1.2, escort: true, k: "escort" };
    if (type === "hostage") return { pos: mark("hostage")[0].pos, reach: 1.1, hold: true, k: "free" };
    if (type === "relays") { const r = run.relays.filter((x) => !x.cut).map((x) => [x, pathLen(x.o.pos) + (x.o.pos.y > 2 ? 40 : 0)]).sort((a, b) => a[1] - b[1])[0]; if (!r) return null; return { pos: r[0].o.pos, reach: 0.95, hold: true, relay: r[0], k: "relay" }; }
    if (type === "defuse") {
      const bs = SLMissions.current.bombs.filter((b) => b.state === "armed").sort((a, b) => a.t - b.t); const b = bs[0]; if (!b) return null;
      s.bombLeft = +b.t.toFixed(1);
      return { pos: b.pos, reach: 1.1, hold: true, push: b.t < pathLen(b.pos) / 4.5 + 22, critical: b.t < pathLen(b.pos) / 5.5 + 8, k: "bomb" };
    }
    if (type === "charges") { const m = nearestMark(mark("charge")); return m && { pos: m.pos, reach: 1.1, hold: true, k: "charge" }; }
    if (type === "escape") { const e = mark("escape")[0]; if (e) return { pos: e.pos, reach: 0.3, push: true, critical: true, k: "run" }; return { pos: mark("detonator")[0].pos, reach: 1.1, hold: true, k: "detonator" }; }
    if (type === "uplink") { const z = SLMissions.current.spec.pos; return { pos: V(z[0], 0, z[1]), reach: 2.4, ring: SLMissions.current.spec.radius - 0.7, k: "hold" }; }
    if (type === "payload") { const m = mark("mule")[0]; if (!m) return null; const st = SLMissions.current.mule.st; log.muleMin = Math.min(log.muleMin ?? 420, st.hp); return { pos: m.pos, reach: 2.2, hold: !!SLMissions.prompt, soft: true, k: "mule", mule: m.pos }; }
    if (type === "nests") {
      const alive = SLMissions.current.sites.filter((d) => d.alive);
      if (!alive.includes(s.dock)) s.dock = alive.map((d) => [d, pathLen(d.pos)]).sort((a, b) => a[1] - b[1])[0]?.[0];
      return s.dock && { pos: V(...[s.dock.door[0], 0, s.dock.door[1]]), reach: 5, dock: s.dock, k: "dock" };
    }
    if (type === "recon") { const rs = SLMissions.current.roosts.filter((r) => !r.tagged); if (!rs.length) return null; if (!rs.includes(s.roost)) s.roost = rs.map((r) => [r, pathLen(r.base)]).sort((a, b) => a[1] - b[1])[0][0]; return { pos: s.roost.base, reach: 7, roost: s.roost, k: "roost" }; }
    if (type === "elim" || type === "hunt") { const m = nearestMark(SLMissions.markers().filter((x) => x.kind === "target")); return m && { pos: V(m.pos.x, 0, m.pos.z), reach: 3, k: "hunt" }; }
    if (type === "boss") { const m = mark("boss")[0]; return m && { pos: V(m.pos.x, 0, m.pos.z), reach: 11, k: "boss" }; }
    return null;
  }
  function dockAim(d) {
    let best = null, bd = -1;
    for (const b of d.boxes) {
      const c = b.min.clone().add(b.max).multiplyScalar(0.5), dir = c.clone().sub(P.eye), L = dir.length(); dir.normalize();
      const h = phys.raycast(P.eye, dir, L + 2);
      if (!h || !d.boxes.includes(h.box)) continue;
      const area = (b.max.y - b.min.y) * Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
      const good = area * (b.max.y - b.min.y > 0.9 && b.max.y < 1.9 ? 2 : 1);
      if (good > bd) (bd = good), (best = c);
    }
    return best;
  }
  function nadeDir(to) {
    const d = d2(to, P.eye), wy = Math.atan2(-(to.x - P.eye.x), -(to.z - P.eye.z));
    let best = null, be = 1e9;
    for (let a = -30; a <= 45; a += 1) {
      const c = Math.cos(a * DEG) * 17, vy = Math.sin(a * DEG) * 17 + 3.74, t = d / c;
      const y = P.eye.y - 0.12 + vy * t - 6.5 * t * t; const e = Math.abs(y - (to.y - 0.4));
      if (e < be && t < 2.4) (be = e), (best = a);
    }
    if (be > 1) return null;
    const c = Math.cos(best * DEG);
    return V(-Math.sin(wy) * c, Math.sin(best * DEG), -Math.cos(wy) * c);
  }
  function hazards(dir) {
    const push = V();
    for (const m of SLVariants.mines) { const d = d2(m.pos, P.pos); if (d < 4 && d > 0.05 && los(P.eye, V(m.pos.x, m.pos.y + 0.1, m.pos.z))) push.add(V(P.pos.x - m.pos.x, 0, P.pos.z - m.pos.z).multiplyScalar((4 - d) / d * 1.3)); }
    const root = G.scene.getObjectByName("bosses");
    const climb = heron()?.beaten && heron().alive && G.level.climb.wreck.position;
    if (climb) { const d = Math.max(0.1, d2(climb, P.pos)); if (d < 6) push.add(V(P.pos.x - climb.x + 0.01, 0, P.pos.z - climb.z).multiplyScalar(3 / d)); }
    for (const o of root.children) if (o.geometry && o.geometry.type === "RingGeometry" && o.geometry.parameters.outerRadius > 2 && o.visible) { const d = Math.max(0.1, d2(o.position, P.pos)); if (d < 4.2) push.add(V(P.pos.x - o.position.x + 0.01, 0, P.pos.z - o.position.z).multiplyScalar(3 / d)); }
    return push;
  }

  const HERON = { near: 17, far: 30, ring: 4.4 };
  function flee(b) {
    const ring = G.scene.getObjectByName("heron-ring");
    const marked = ring && ring.visible && d2(ring.position, P.pos) < HERON.ring;
    const swung = (b.state === "back" || b.state === "sweep") && d2(b.pos, P.pos) < HERON.near;
    s.warned = marked || swung ? (s.warned ?? s.t) : null;
    if (s.warned === null || s.t - s.warned < LIM.react[1]) return null;
    let best = null, bs = -1e9;
    for (let a = 0; a < 6.28; a += 0.39) {
      const dir = V(Math.cos(a), 0, Math.sin(a));
      const free = [1, 2, 3, 4.5].filter((r) => nav.isWalkable(P.pos.x + dir.x * r, P.pos.z + dir.z * r)).length;
      const to = P.pos.clone().addScaledVector(dir, 4.5);
      const score = free * 2 + (marked ? d2(to, ring.position) : 0) + Math.min(HERON.near, d2(to, b.pos)) * (swung ? 1 : 0.3);
      if (score > bs) (bs = score), (best = dir);
    }
    return best;
  }
  function perch(b) {
    const shut = !b.hitParts().some((p) => p.open);
    const clear = (eye) => (shut ? G.enemies.nearestPart(b, eye, LIM.sight) : openPart(b, eye));
    let best = null, bs = 1e9;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.283, r = rnd(HERON.near + 1, HERON.far);
      const x = b.pos.x + Math.cos(a) * r, z = b.pos.z + Math.sin(a) * r;
      if (!nav.isWalkable(x, z) || SLFulmar.ROOMS.some((q) => Math.abs(x - q.x) < q.w / 2 && Math.abs(z - q.z) < q.d / 2)) continue;
      const d = Math.hypot(x - P.pos.x, z - P.pos.z);
      if (d < bs && clear(V(x, 1.62, z))) (bs = d), (best = V(x, 0, z));
    }
    return best;
  }
  function heronFight(b, tgt, dt, vis) {
    const d = d2(b.pos, P.pos), add = tgt && !tgt.isBoss;
    let look = null, move = null, sprint = false;
    if (add || tgt === b) aimShoot(tgt, dt);
    else if (s.hitFrom && s.t - s.hitT > 0.3 && s.t - s.hitT < 1.6) look = s.hitFrom.clone();
    if (cur().ammo < cur().magSize * 0.5 && !tgt) press.add("reload");
    s.unseen = vis ? 0 : (s.unseen || 0) + dt;
    if (b.hitParts().length && b.state !== "sink" && (d > HERON.far || s.unseen > 0.8)) {
      if (!s.perch || s.t > s.perchT || d2(P.pos, s.perch) < 0.6) { s.perch = perch(b); s.perchT = s.t + 6; }
    } else if (vis) s.perch = null;
    const low = W.slots[0].reserve < 90 || P.health < 70;
    let bag = null, bd = 22;
    if (low) for (const o of G.scene.getObjectByName("pickups").children) { const q = d2(o.position, P.pos); const hp = o.children.length > 2; if ((hp ? P.health < 85 : W.slots[0].reserve < 200) && q < bd && d2(o.position, b.pos) > HERON.near && nav.isWalkable(o.position.x, o.position.z)) (bd = q), (bag = o.position); }
    const to = bag || s.perch || (d > HERON.far ? b.pos : null);
    if (to) {
      const wp = pathTo(V(to.x, 0, to.z));
      move = V(wp.x - P.pos.x, 0, wp.z - P.pos.z);
      sprint = !tgt && !look;
      look = look || (tgt ? null : V(wp.x, P.eye.y, wp.z));
    } else {
      s.strafeT -= dt; if (s.strafeT <= 0) { s.strafeT = rnd(1.2, 2.6); if (Math.random() < 0.6) s.strafe *= -1; }
      const tx = b.pos.x - P.pos.x, tz = b.pos.z - P.pos.z;
      move = V(-tz * s.strafe, 0, tx * s.strafe).normalize();
      if (d < HERON.near) move.add(V(-tx, 0, -tz).normalize().multiplyScalar(1.5));
      if (!look && !tgt) look = V(b.pos.x, P.eye.y + 2, b.pos.z);
    }
    return finish(move, sprint, dt, look);
  }
  function phase() {
    const b = heron(), type = SLMissions.taskType;
    const left = type === "escape" && /(\d+)s$/.exec(SLMissions.text);
    if (left) log.left = +left[1];
    let name = null;
    if (b && b.alive) { const joints = b.hitParts().filter((p) => p.part.startsWith("joint")).length; name = b.state === "last" ? "runaway" : b.state === "sink" ? "opens" : joints ? `${joints} joints` : log.at?.[0] === "opens" || log.at?.[0] === "core" ? "core" : null; if (d2(b.pos, P.pos) > 45 && joints === 2 && !log.at) name = "way there"; }
    else if (type === "escape") name = left ? "run" : "climb";
    if (!name || name === log.at?.[0]) return;
    log.at = [name, G.game.run.time];
    (log.phases ||= []).push([name, +G.game.run.time.toFixed(1), Math.round(P.health)]);
  }

  function think(dt) {
    I.move.x = I.move.y = 0; I.look.dx = I.look.dy = 0; I.fire = I.ads = I.sprint = I.crouch = false; press.clear(); __hold = false; s.wantMove = false;
    if (G.game.state !== "playing" || !P.alive) return;
    s.t += dt; sense(dt); phase();
    const tl = threats(), g = plan();
    const hostEl = document.querySelector(".sl-bar.hostage i");
    if (hostEl && SLMissions.escortPending) { const h = parseFloat(hostEl.style.width); if (!isNaN(h) && hostEl.style.width) log.hostMin = Math.min(log.hostMin ?? 100, h); }
    const boss = SLBosses.list.find((b) => b.alive && b.state !== "intro");
    if (P.health < LIM.hurt && !log.low) { log.low = true; log.lowHits++; } if (P.health > 70) log.low = false;
    log.minHp = Math.min(log.minHp, P.health); log.stepMin = Math.min(log.stepMin ?? 100, Math.round(P.health));
    const slot = W.slots[0];
    if (W.current === "rifle" && slot.ammo === 0 && slot.reserve <= 0) press.add("weapon2");
    if (W.current === "pistol" && slot.ammo + slot.reserve > 20 && s.t % 1 < dt) press.add("weapon1");
    const cur = W.current === "rifle" ? slot : W.slots[1];
    let tgt = tl.length ? pick(tl) : null;
    let look = null, move = null, sprint = false, wantAds = false;
    const crane = heron();
    const away = crane && crane.alive && flee(crane);
    if (away) { s.cover = null; return finish(away, true, dt, P.eye.clone().addScaledVector(away, 6)); }

    const inDanger = tl.length || s.t - s.hitT < 1.5;
    const pinned = g && g.critical;
    if ((P.health < (boss ? 50 : LIM.hurt) || (!boss && tl.length > 2 && P.health < 96 && !(g && g.push))) && inDanger && !s.cover && !pinned && s.t > s.noCoverT) {
      s.cover = findCover(tl); s.coverT = s.t; if (s.cover) log.covers++; else s.noCoverT = s.t + 1;
    }
    const chased = g && g.escort && G.enemies.list.some((e) => e.alive && !e.passive && e.mode !== "patrol" && e.pos.distanceTo(P.pos) < 28);
    s.calmT = chased ? 0 : (s.calmT || 0) + dt;
    if (opts.careful && g && g.escort && s.calmT < 2) {
      if (!s.guard || (tl.length && d2(P.pos, s.guard) < 0.6 && s.t - s.guardT > 4)) { s.guard = findCover(tl) || P.pos.clone().setY(0); s.guardT = s.t; }
      if (tgt) aimShoot(tgt, dt); else if (cur.ammo < cur.magSize * 0.75) press.add("reload");
      const wp = pathTo(s.guard);
      const far = d2(P.pos, s.guard) > 0.5;
      return finish(far ? V(wp.x - P.pos.x, 0, wp.z - P.pos.z) : null, false, dt, tgt ? null : s.hitFrom && s.t - s.hitT < 1.6 ? s.hitFrom.clone() : null);
    }
    s.guard = null;
    if (s.cover) {
      if (P.health >= (boss ? 80 : LIM.ok) || s.t - s.coverT > 14 || pinned) s.cover = null;
      else if (d2(P.pos, s.cover) < 0.6 && tl.length && s.t - s.coverT > 1.2) { s.cover = findCover(tl); s.coverT = s.t; }
    }
    if (s.nade) {
      const a = lookAt(P.eye.clone().addScaledVector(s.nade.dir, 10), dt, 1.4);
      if (!s.nade.go && a < 2.5 * DEG) { press.add("frag"); s.nade.go = s.t; }
      if ((s.nade.go && s.t - s.nade.go > 0.35) || s.t - s.nade.t > 1.5) { if (s.nade.go) log.fragged++; s.nade = null; }
      return finish(null, false, dt);
    }
    const clusters = tl.filter((e) => e.type === "hound" && e.pos.distanceTo(P.pos) > 8 && e.pos.distanceTo(P.pos) < 18);
    if (s.t > s.nadeT && SLThrow.counts.frag > 0 && !s.cover && W.canThrow()) {
      let at = null;
      if (g && g.dock && d2(g.dock.pos, P.pos) > 7.5 && d2(g.dock.pos, P.pos) < 17 && dockAim(g.dock) && tl.length < 2) at = V(g.dock.pos.x, 0.5, g.dock.pos.z);
      else if (clusters.length > 1 && d2(clusters[0].pos, clusters[1].pos) < 4.5) at = clusters[0].pos.clone().setY(0.4);
      if (at) { const dir = nadeDir(at); if (dir) { s.nade = { dir, t: s.t }; s.nadeT = s.t + 5; } }
    }
    const canHold = g && g.hold && (g.relay ? d2(P.pos, g.pos) < 1.9 && Math.abs(P.pos.y - g.pos.y) < 2.4 : !!SLMissions.prompt);
    if (s.cover) {
      const wp = pathTo(s.cover);
      if (d2(P.pos, s.cover) > 0.5) { move = V(wp.x - P.pos.x, 0, wp.z - P.pos.z); if (tgt && tgt.pos.distanceTo(P.pos) < 5) aimShoot(tgt, dt); else { look = V(wp.x, P.eye.y, wp.z); sprint = true; } }
      else if (tgt) aimShoot(tgt, dt);
      else if (cur.ammo < cur.magSize * 0.8) press.add("reload");
      return finish(move, sprint, dt, look);
    }
    if (canHold && (!tl.length || pinned || (g.push && P.health > 35)) && !(boss && g.k !== "detonator")) {
      __hold = true;
      if (tgt && pinned === false) aimShoot(tgt, dt); else if (g.relay) look = V(g.pos.x, P.eye.y - 0.3, g.pos.z);
      return finish(null, false, dt, look);
    }
    if (boss && boss.kind === "heron") return heronFight(boss, tgt, dt, !!s.seen.get(boss)?.vis);
    if (boss) return bossFight(boss, tgt, dt, g);
    if (tgt && !(g && g.critical && tgt.pos.distanceTo(P.pos) > 4)) {
      s.fightT += dt;
      const d = tgt.pos.distanceTo(P.pos);
      aimShoot(tgt, dt);
      const tx = tgt.pos.x - P.pos.x, tz = tgt.pos.z - P.pos.z;
      lasered() || (s.strafeT -= dt); if (s.strafeT <= 0) { s.strafeT = rnd(0.6, 1.4); s.strafe *= -1; }
      if (g && (g.push || d > 28 || s.fightT > 10) && !g.ring && !(g.escort && d < 20)) { const wp = route(g.pos); move = V(wp.x - P.pos.x, 0, wp.z - P.pos.z); if (g.dock && d2(g.pos, P.pos) < g.reach + 4) move = V(-tz * s.strafe, 0, tx * s.strafe); }
      else { move = V(-tz * s.strafe, 0, tx * s.strafe).normalize(); if (d < 6.5 && tgt.type === "hound") move.add(V(-tx, 0, -tz).normalize().multiplyScalar(1.1)); }
      if (g && g.ring && d2(P.pos, g.pos) > g.ring) move = V(g.pos.x - P.pos.x, 0, g.pos.z - P.pos.z);
      if (g && g.mule && d2(P.pos, g.mule) > 6.5) move = V(g.mule.x - P.pos.x, 0, g.mule.z - P.pos.z);
      return finish(move, false, dt, null);
    }
    s.fightT = Math.max(0, s.fightT - dt * 2);
    if (cur.ammo < cur.magSize * 0.75 && !(g && g.critical)) press.add("reload");
    s.earT = (s.earT || 0) - dt;
    if (s.earT <= 0) { s.earT = 0.5; s.ear = null; let bd = 14; for (const e of G.enemies.list) { if (!e.alive || e.passive || e.isBoss || e.mode === "patrol") continue; const d = e.pos.distanceTo(P.pos), k = s.seen.get(e); if (d < bd && !(k && k.vis) && los(P.eye, center(e))) (bd = d), (s.ear = center(e)); } }
    if (s.ear && !(g && g.critical)) look = s.ear;
    if (s.hitFrom && s.t - s.hitT > 0.3 && s.t - s.hitT < 1.6 && !(g && g.critical)) look = s.hitFrom.clone();
    if (!(g && (g.critical))) {
      let bi = null, bd = quiet() ? COLLECT : P.health < 70 ? 12 : slot.reserve < 90 || SLThrow.counts.frag < 1 ? 9 : 3;
      for (const o of G.scene.getObjectByName("pickups").children) { const hp = o.children.length > 2; if (hp ? P.health > 85 : slot.reserve > 200) continue; const d = d2(o.position, P.pos); if (d < bd && Math.abs(o.position.y - P.pos.y) < 1.5 && nav.isWalkable(o.position.x, o.position.z)) (bd = d), (bi = o); }
      s.bagT = bi && bd < 1 ? (s.bagT || 0) + dt : Math.max(0, (s.bagT || 0) - dt * 0.05);
      if (bi && s.bagT < 0.6 && !(g && g.ring && d2(bi.position, g.pos) > g.ring)) { const wp = pathTo(V(bi.position.x, 0, bi.position.z)); return finish(V(wp.x - P.pos.x, 0, wp.z - P.pos.z), !look && bd > 3, dt, look || V(wp.x, P.eye.y, wp.z)); }
    }
    if (!(g && g.critical)) {
      const m = SLVariants.mines.find((q) => { const d = d2(q.pos, P.pos); return d > 2.6 && d < 11 && los(P.eye, V(q.pos.x, q.pos.y + 0.1, q.pos.z)); });
      if (m && cur.ammo > 0) { const e = lookAt(m.pos, dt); I.ads = true; if (e < 1.2 * DEG) trigger(dt); return finish(null, false, dt); }
    }
    if (!g) return finish(null, false, dt, look);
    if (g.dock) {
      const a = d2(P.pos, g.dock.pos) < 17 && dockAim(g.dock);
      if (a) { const e = lookAt(a, dt); I.ads = true; if (e < 2.5 * DEG) trigger(dt); s.strafeT -= dt; if (s.strafeT <= 0) { s.strafeT = rnd(0.8, 1.6); s.strafe *= -1; } return finish(V(-(a.z - P.pos.z) * s.strafe, 0, (a.x - P.pos.x) * s.strafe), false, dt); }
    }
    if (g.roost) {
      const to = P.eye.clone().sub(g.roost.top).normalize().multiplyScalar(0.9).add(g.roost.top);
      if (P.eye.distanceTo(g.roost.top) < 45 && los(P.eye, to)) { lookAt(g.roost.top, dt); I.ads = true; lasered() || (s.strafeT -= dt); if (s.strafeT <= 0) { s.strafeT = rnd(0.6, 1.2); s.strafe *= -1; } return finish(V(Math.cos(P.yaw) * s.strafe, 0, -Math.sin(P.yaw) * s.strafe), false, dt); }
    }
    let dist = d2(P.pos, g.pos);
    if (g.pos.y > 2 && Math.abs(P.pos.y - g.pos.y) > 2.4) dist = 99;
    if (dist > g.reach) {
      let run = !(inDanger || [...s.seen.values()].some((q) => s.t - q.last < 4 && q.d < 22)) || g.push;
      if (g.escort) { const h = mark("hostage")[0]; const hd = h ? d2(h.pos, P.pos) : 0; run = hd < 7.5; if (hd > 13) return finish(null, false, dt, look || V(h.pos.x, P.eye.y, h.pos.z)); if (hd > 18) { const wp = route(h.pos); return finish(V(wp.x - P.pos.x, 0, wp.z - P.pos.z), true, dt, V(wp.x, P.eye.y, wp.z)); } }
      const wp = route(g.pos);
      if (g.mule && dist < 6) run = false;
      const steep = Math.abs(wp.y - P.pos.y) > 0.5;
      return finish(V(wp.x - P.pos.x, 0, wp.z - P.pos.z), run && !look, dt, look || V(wp.x, P.eye.y, wp.z));
    }
    if (!look) { s.scan = (s.scan || 0) + dt * 0.9; look = P.eye.clone().add(V(Math.sin(s.scan) * 10, 0.6, Math.cos(s.scan) * 10)); if (g.relay || (g.hold && !g.soft)) look = V(g.pos.x, P.eye.y - 0.3, g.pos.z); }
    return finish(null, false, dt, look);
  }
  const lasered = () => [...s.seen].some(([e, q]) => e.variant === "sniper" && e.vs && e.vs.st !== "idle" && s.t - q.last < 2);
  function trigger(dt) {
    if (s.pauseT > 0) { s.pauseT -= dt; return; }
    if (s.burst <= 0) s.burst = rnd(...LIM.burst) * 60 / W.rpm;
    I.fire = true; if (W.current === "pistol") I.fire = Math.floor(s.t * 11) % 2 === 0;
    s.burst -= dt; if (s.burst <= 0) s.pauseT = rnd(...LIM.pause);
  }
  function aimShoot(e, dt) {
    const c = center(e);
    s.lagPos = s.lagPos ? s.lagPos.lerp(c, 1 - Math.exp(-dt * 16)) : c.clone();
    const d = c.distanceTo(P.eye);
    const settle = Math.exp(-(s.t - (s.acq || 0)) / LIM.settle);
    const sig = (LIM.errEnd + (LIM.errStart - LIM.errEnd) * settle) + (P.ads > 0.6 ? 0 : LIM.errHip - 0.4) ;
    const k = dt * 1.6;
    for (let i = 0; i < 2; i++) s.err[i] += -s.err[i] * k + Math.sqrt(2 * k) * sig * gauss() * 0.8;
    const ey = s.err[0] * DEG * d, ep = s.err[1] * DEG * d * 0.7;
    const rx = (c.z - P.eye.z) / d, rz = -(c.x - P.eye.x) / d;
    const a = lookAt(V(s.lagPos.x + rx * ey, s.lagPos.y + ep, s.lagPos.z + rz * ey), dt);
    I.ads = d > 13;
    const size = Math.atan((e.kind === "heron" ? 0.8 : e.isBoss ? 1.3 : 0.45) / d);
    if (a < Math.max(2 * DEG, size) && d < 56) trigger(dt); else { I.fire = false; }
  }
  function bossFight(b, tgt, dt, g) {
    const d = d2(b.pos, P.pos), tx = b.pos.x - P.pos.x, tz = b.pos.z - P.pos.z;
    const add = tgt && !tgt.isBoss && tgt.pos.distanceTo(P.pos) < 16 && b.state !== "stunned" && b.state !== "vent";
    const vis = s.seen.get(b)?.vis;
    s.bossSt !== b.state && ((s.bossSt = b.state), (s.bossStT = s.t));
    const reacted = s.t - s.bossStT > 0.35;
    let look = null, move = null, sprint = false;
    s.strafeT -= dt; if (s.strafeT <= 0) { s.strafeT = rnd(1.2, 2.6); if (Math.random() < 0.6) s.strafe *= -1; }
    const side = V(-tz * s.strafe, 0, tx * s.strafe).normalize();
    if (b.kind === "mastiff" && reacted && (b.state === "charge-wind" || b.state === "charge") && d < 24) {
      sprint = true; move = side; look = P.eye.clone().addScaledVector(side, 6); return finish(move, sprint, dt, look);
    }
    if (add) aimShoot(tgt, dt);
    else if (tgt === b || (vis && !(b.kind === "albatross" && b.shield))) aimShoot(b, dt);
    else { look = V(b.pos.x, b.kind === "albatross" ? P.eye.y + 2 : P.eye.y, b.pos.z); if (s.hitFrom && s.t - s.hitT > 0.3 && s.t - s.hitT < 1.6) look = s.hitFrom.clone(); else if (!vis) for (const e of G.enemies.list) if (e.alive && !e.isBoss && e.pos.distanceTo(P.pos) < 14 && los(P.eye, center(e))) { look = center(e); break; } }
    if (cur().ammo < cur().magSize * 0.5 && (!vis || b.shield)) press.add("reload");
    if (b.kind === "mastiff") {
      if (b.state === "stunned") { const bx = b.pos.x - Math.sin(b.yaw) * 6, bz = b.pos.z - Math.cos(b.yaw) * 6; move = V(bx - P.pos.x, 0, bz - P.pos.z); if (Math.hypot(move.x, move.z) < 1.5) move = null; }
      else if (!vis && !add && d > 13) { const wp = pathTo(V(b.pos.x, 0, b.pos.z)); move = V(wp.x - P.pos.x, 0, wp.z - P.pos.z); if (!add) look = V(wp.x, P.eye.y, wp.z); sprint = !add && d > 20; }
      else { move = side; if (d < 13) move.add(V(-tx, 0, -tz).normalize()); else if (d > 20) move.add(V(tx, 0, tz).normalize()); }
    } else {
      if (d > 17 || (!vis && !b.shield)) { const wp = pathTo(V(b.pos.x, 0, b.pos.z)); move = V(wp.x - P.pos.x, 0, wp.z - P.pos.z); sprint = !tgt && d > 22; if (sprint) look = V(wp.x, P.eye.y, wp.z); }
      else move = side;
    }
    return finish(move, sprint, dt, look);
  }
  const cur = () => (W.current === "rifle" ? W.slots[0] : W.slots[1]);
  function finish(move, sprint, dt, look) {
    if (look) lookAt(look, dt, 0.7);
    const hz = hazards();
    if (hz.lengthSq() > 0.02) { move = move ? move.clone().normalize().add(hz) : hz; }
    if (move) {
      const m = move.clone().setY(0); if (m.lengthSq() > 1e-4) {
        m.normalize();
        if (s.unT > 0) { s.unT -= dt; m.set(m.x * 0.3 - m.z * s.unDir, 0, m.z * 0.3 + m.x * s.unDir).normalize(); }
        const nx = P.pos.x + m.x * 0.8, nz = P.pos.z + m.z * 0.8;
        if (P.pos.y < 2 && !phys.area.groundAt(nx, nz)) { s.strafe *= -1; m.negate(); }
        else if ((tl0() || P.ads > 0.3) && !nav.isWalkable(nx, nz) && P.pos.y < 0.5) { s.strafe *= -1; s.strafeT = 0.8; }
        walk(m);
      }
    }
    I.sprint = !!sprint && !I.fire && !I.ads;
    const moved = d2(s.lastPos, P.pos); log.dist += moved; s.lastPos.copy(P.pos);
    if (s.wantMove && moved < dt * 0.7) s.stuckT += dt; else s.stuckT = Math.max(0, s.stuckT - dt * 1.5);
    if (s.stuckT > 0.8 && s.unT <= 0) { s.stuckT = 0.3; s.unT = 0.55; s.unDir *= -1; press.add("jump"); s.unCount = (s.unCount || 0) + 1; s.unAt = s.t; if (s.unCount === 4) { log.stuck++; log.stuckAt.push([+P.pos.x.toFixed(1), +P.pos.y.toFixed(1), +P.pos.z.toFixed(1), Math.round(G.game.run.time), plan()?.k]); } }
    if (s.unCount && s.t - s.unAt > 4) s.unCount = 0;
  }
  const tl0 = () => s.tgt && s.seen.get(s.tgt)?.vis;

  const resting = new Map();
  function watchIdle(dt) {
    const hostage = SLMissions.escortPending && mark("hostage")[0];
    const walkers = G.enemies.list.filter((e) => e.alive && !e.passive && !e.stunned && !e.isBoss && e.type !== "gull");
    const all = walkers.map((e) => [e, e.type, e.pos]);
    if (hostage && P.pos.distanceTo(hostage.pos) > 4) all.push(["hostage", "hostage", hostage.pos]);
    for (const key of resting.keys()) if (!all.some(([k]) => k === key)) resting.delete(key);
    for (const [key, who, pos] of all) {
      const rest = resting.get(key);
      if (!rest || rest.at.distanceTo(pos) > 0.6) { resting.set(key, { at: pos.clone(), t: 0, entry: null }); continue; }
      rest.t += dt;
      if (rest.t < 20) continue;
      if (!rest.entry) log.idle.push((rest.entry = { who, role: key.role || key.variant || null, from: +(G.game.run.time - rest.t).toFixed(0), at: pos.toArray().map((v) => +v.toFixed(1)), modes: [], me: P.pos.toArray().map((v) => +v.toFixed(1)) }));
      rest.entry.secs = Math.round(rest.t);
      if (key.mode && !rest.entry.modes.includes(key.mode)) rest.entry.modes.push(key.mode);
    }
  }
  function frame(dt) {
    G.time.dt = dt; G.time.t += dt; G.time.real = G.time.t; G.time.frame++;
    think(dt);
    const r = G.game.update(dt);
    if (r === false || G.game.state === "title" || G.game.state === "paused") { I.endFrame(); return; }
    for (const k of ["player", "weapon", "enemies", "explosives"]) G[k].update(dt);
    if (G.game.state === "playing") watchIdle(dt);
    if (G.time.frame % 2 === 0) { try { G.fx.update(dt * 2); } catch {} }
    I.endFrame();
  }
  async function begin(id, o = {}) {
    const holdout = id.startsWith("holdout-") && id.slice(8);
    opts = o; G.game.setDifficulty(o.diff || "hard");
    if (holdout) SLCampaign.state.holdoutArea = holdout; else SLCampaign.state.op = id;
    SLCampaign.state.primary = o.gun || "pac9"; SLCampaign.state.sidearm = "pac4";
    const { area, scene } = holdout ? { area: SLCampaign.holdoutArea } : SLCampaign.operation();
    if (!(await SLAreas.ensure(area, scene))) throw new Error(`${area} could not be loaded`);
    __step = 0;
    __seed(o.seed);
    G.time.t = G.time.real = G.time.frame = 0;
    fresh(); __hold = false;
    const starting = G.game.start({ skipIntro: false, mode: holdout ? "holdout" : "mission" });
    if (starting) throw new Error(`${area} was not ready`);
    fresh();
    s.lastPos.copy(P.pos);
    return G.game.state;
  }
  function run(sec, dt = 1 / 60) {
    const t0 = clock();
    for (let i = 0; i < sec / dt; i++) { frame(dt); if (opts.hook) opts.hook(dt); if (["dead", "complete"].includes(G.game.state)) break; if (clock() - t0 > 20000) break; }
    return G.game.state;
  }
  function result() {
    const st = G.combat.stats, sl = W.slots[0];
    const { mode, wave, wavesCleared, score } = G.game.run;
    return { ...(mode === "holdout" && { wave, wavesCleared, score: Math.round(score) }), state: G.game.state, time: +G.game.run.time.toFixed(1), reason: G.game.state === "dead" ? (document.querySelector('.m-screen[data-s="dead"]')?.innerText || "").replace(/\s+/g, " ").slice(0, 120) : null, lastSrc: s.hitSrc, acc: st.shots ? +(st.hits / st.shots).toFixed(2) : 0, kills: log.kills, ammo: sl.ammo + sl.reserve, frags: SLThrow.counts.frag, task: SLMissions.taskType, obj: SLMissions.text, pos: P.pos.toArray().map((v) => +v.toFixed(1)), ...log, minHp: Math.round(log.minHp), dist: Math.round(log.dist), dmg: Object.fromEntries(Object.entries(log.dmg).map(([k, v]) => [k, Math.round(v)])) };
  }
  return { begin, run, result, LIM, get s() { return s; }, plan, threats, frame, opts };
})();
