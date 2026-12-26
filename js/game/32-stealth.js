const SLStealth = (() => {
  const LOUD = new Set(["elim", "boss", "nests", "payload", "escape"]);
  const SPEC = {
    hound: { range: 25, cone: 125, time: 0.75, report: 2.8 },
    gull: { range: 30, cone: 150, time: 0.9, report: 1.9 },
    stevedore: { range: 25, cone: 125, time: 0.75, report: 2.8 },
    near: 2,
    crouch: 0.58,
    dark: 0.8,
    curious: 1.35,
    sneakMul: 3.2,
    hearQuiet: 10,
    hearLoud: 45,
    hearCrash: 12,
    sprint: 9,
    walk: 3.6,
    body: 11,
    bodyReport: 2.2,
    postRadius: [8, 18],
    postDist: 22,
    hiddenTries: 60,
    escortRadius: [3.5, 7],
    farRadius: 60,
    extra: { gull: 0, hound: 1 },
    response: { gull: 2, hound: 1 },
  };
  const REASONS = {
    shot: "Shots heard",
    blast: "Explosion heard",
    sighting: "You were seen",
    body: "Body found",
  };

  let n = null;
  let phase = "off";
  let alarmed = !1;
  let hinted = !1;
  let el = null;
  let bar = null;
  let label = null;
  let shown = "";
  let noiseT = 0;
  let bodyT = 0;
  let posts = [];
  let range = 1;
  const reports = new Map();
  const bodies = [];
  const senseOut = { range: 0, cos: 0, near: 0, time: 0 };

  const op = () => SLOperations.current;
  const quiet = () => phase === "quiet";
  const isLoud = (t) => LOUD.has(t.type) && !t.quiet;
  const supports = (o) => o.id !== "walk" && !isLoud(SLOperations.tasksOf(o)[0] || {});
  const untilLoud = (o) => (SLOperations.tasksOf(o) || []).some((t) => isLoud(t) || (t.type === "charges" && !t.arm) || t.type === "recon");

  function init(game) {
    n = game;
    n.events.on("weapon:fire", (ev) => quiet() && ev && !ev.quiet && inEarshot(ev.origin) && raise("shot"));
    n.events.on("explosion", () => quiet() && n.game && n.game.state === "playing" && raise("blast"));
    n.events.on("enemy:killed", (ev) => {
      if (!quiet() || !ev || !ev.enemy) return;
      const e = ev.enemy;
      reports.delete(e) && n.hud.message("Signal cut", 1.6);
      SLKinds[e.type]?.ground && bodies.push({ e, pos: e.pos.clone(), seen: !1 });
    });
    n.events.on("mission:loud", () => settle());
    n.events.on("game:state", (ev) => ev && ev.state === "title" && end());
  }

  function inEarshot(pos) {
    const at = pos || n.player.pos;
    return n.enemies.list.some((e) => e.alive && !e.passive && e.pos.distanceTo(at) < SPEC.hearLoud);
  }

  function objectiveSpots(o) {
    const out = [];
    for (const t of SLOperations.tasksOf(o) || []) {
      if (isLoud(t)) break;
      if (t.type === "relays") for (const r of n.level.objectives || []) out.push([r.pos.x, r.pos.z]);
      for (const p of t.cans || t.targets || t.bombs || []) out.push([p[0], p[1]]);
      t.type === "hostage" && t.pos && out.push(t.pos);
    }
    return out;
  }

  function begin(mission) {
    reports.clear();
    bodies.length = 0;
    alarmed = !1;
    hinted = !1;
    noiseT = bodyT = 0;
    phase = mission && supports(op()) ? "quiet" : "off";
    range = ((op().atmos && op().atmos.exposure) || 1) < 0.65 ? SPEC.dark : 1;
    posts = quiet() ? objectiveSpots(op()) : [];
    render(!0);
  }

  function end() {
    phase = "off";
    reports.clear();
    bodies.length = 0;
    render(!0);
  }

  function settle() {
    if (!quiet()) return;
    phase = "loud";
    reports.clear();
    render(!0);
    n.events.emit("stealth:clean", {});
  }

  function seenFrom(from, at) {
    return n.physics.lineOfSight(at, new n.THREE.Vector3(from.x, from.y + 1.6, from.z));
  }

  const height = (type, at) => (SLKinds[type].ground ? at.y : Math.max(5.5, n.physics.groundHeight(at.x, at.z, 14) + 3.2));

  function hiddenSpot(type, from, [x, z], radii, tries) {
    for (let i = 0; i < tries; i++) {
      const q = n.physics.nav.randomPoint(new n.THREE.Vector3(x, 0, z), radii[i < tries / 2 ? 0 : 1]);
      if (!q || Math.hypot(q.x - from.x, q.z - from.z) < postDist()) continue;
      const at = new n.THREE.Vector3(q.x, q.y, q.z);
      at.y = height(type, at);
      const eye = at.clone();
      SLKinds[type].ground && (eye.y += 1.2);
      if (!seenFrom(from, eye)) return at;
    }
    return null;
  }

  function hiddenPost(i, type, from) {
    for (let k = 0; k < posts.length; k++) {
      const at = hiddenSpot(type, from, posts[(i + k) % posts.length], SPEC.postRadius, SPEC.hiddenTries);
      if (at) return at;
    }
    return null;
  }

  function outOfSight(type, from, x, z) {
    return hiddenSpot(type, from, [x, z], SPEC.escortRadius, SPEC.hiddenTries) || hiddenPost(0, type, from) || hiddenSpot(type, from, [from.x, from.z], [SPEC.farRadius, SPEC.farRadius], SPEC.hiddenTries);
  }

  const postDist = () => op().mods?.postDist ?? SPEC.postDist;

  function post(i, type, from) {
    if (!posts.length) return null;
    if (op().mods?.postHidden) return hiddenPost(i, type, from);
    const THREE = n.THREE;
    let best = null;
    for (let k = 0; k < 20; k++) {
      if (k === 10 && best && best.d >= postDist()) break;
      const s = posts[(i + ((k % 10) >> 2)) % posts.length];
      const q = n.physics.nav.randomPoint(new THREE.Vector3(s[0], 0, s[1]), SPEC.postRadius[k < 10 ? 0 : 1]);
      if (!q) continue;
      const d = Math.hypot(q.x - from.x, q.z - from.z);
      const eye = new THREE.Vector3(q.x, q.y + 1.2, q.z);
      const hidden = !n.physics.lineOfSight(eye, new THREE.Vector3(from.x, from.y + 1.6, from.z));
      const score = Math.min(d, postDist() + 2) + (hidden ? 8 : 0);
      (!best || score > best.score) && (best = { q, score, d });
    }
    if (!best || best.d < postDist()) return null;
    const at = new THREE.Vector3(best.q.x, best.q.y, best.q.z);
    at.y = height(type, at);
    return at;
  }

  function extra(type) {
    if (!quiet()) return 0;
    const only = (op().mods || {}).only;
    if (only) return only === type && SLKinds[type].ground ? 1 : 0;
    return SPEC.extra[type] || 0;
  }

  function sense(k, dist) {
    if (!quiet() || k.mode === "engage") return null;
    const s = SPEC[k.type];
    if (!s) return null;
    const p = n.player;
    const alert = k.mode !== "patrol";
    senseOut.range = s.range * range * (p.crouching ? SPEC.crouch : 1) * (alert ? SPEC.curious : 1);
    senseOut.cos = Math.cos((s.cone * Math.PI) / 360);
    senseOut.near = p.crouching ? 0 : SPEC.near;
    senseOut.time = s.time * (0.7 + dist / 11) * (p.crouching ? 1.35 : 1) * (alert ? 0.6 : 1);
    return senseOut;
  }

  function spotted(k) {
    reports.has(k) || reports.set(k, { t: SPEC[k.type].report, total: SPEC[k.type].report, reason: "sighting" });
  }

  function shotRadius(ev) {
    return ev && ev.quiet ? SPEC.hearQuiet : SPEC.hearLoud;
  }

  function sneakMul(enemy) {
    return quiet() && enemy && !enemy.isBoss && enemy.mode === "patrol" ? SPEC.sneakMul : 1;
  }

  function crash(d) {
    if (!quiet()) return !1;
    const up = new n.THREE.Vector3(0, 1, 0);
    n.fx.sparks(d.pos, up, 16);
    n.fx.smoke(d.pos, { size: 0.9, life: 2.4 });
    sound("impact_metal", d.pos, 0.8, 0.55);
    n.enemies.alert(d.pos, SPEC.hearCrash);
    return !0;
  }

  function sound(name, pos, gain, pitch) {
    try {
      n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.02 });
    } catch {}
  }

  function raise(reason) {
    if (!quiet()) return;
    phase = "loud";
    alarmed = !0;
    reports.clear();
    sound("alarm", null, 1, 1);
    n.hud.warn(`Alarm — ${REASONS[reason]}`, 3.6);
    n.events.emit("stealth:alarm", { reason });
    n.enemies.alert(n.player.pos, 200);
    const only = (op().mods || {}).only;
    const { gull, hound } = SPEC.response;
    n.game.reinforce(only ? { [only]: gull + hound } : SPEC.response);
    render(!0);
  }

  function nudge() {
    const only = (op().mods || {}).only;
    const e = n.game.spawnFar(only || "hound", { state: "patrol" });
    e && investigate(e, n.player.pos, 16);
  }

  function investigate(e, pos, time) {
    e.lastKnown.copy(pos);
    e.mode = "investigate";
    e.modeT = time;
  }

  function footsteps(dt) {
    noiseT -= dt;
    if (noiseT > 0) return;
    noiseT = 0.4;
    const p = n.player;
    const speed = p.vel ? Math.hypot(p.vel.x, p.vel.z) : 0;
    if (p.crouching || speed < 1.5) return;
    const r = p.sprinting ? SPEC.sprint : SPEC.walk;
    const { nav } = n.physics;
    for (const e of n.enemies.list)
      e.alive && !e.passive && !e.isBoss && e.mode === "patrol" && SLKinds[e.type]?.ground && e.pos.distanceTo(p.pos) < (nav.floor(e.pos) === nav.floor(p.pos) ? r : r / 2) && investigate(e, p.pos, 7);
  }

  function findBodies(dt) {
    bodyT -= dt;
    if (bodyT > 0 || !bodies.length) return;
    bodyT = 0.3;
    const at = new n.THREE.Vector3();
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (!b.e.active || b.e.alive) {
        bodies.splice(i, 1);
        continue;
      }
      if (b.seen) continue;
      at.copy(b.e.pos).setY(b.e.pos.y + 0.5);
      for (const e of n.enemies.list) {
        if (!e.alive || e.passive || e.isBoss || e.mode === "engage" || reports.has(e)) continue;
        const dx = at.x - e.sensor.x;
        const dz = at.z - e.sensor.z;
        const d = Math.hypot(dx, dz) || 1e-3;
        if (d > SPEC.body || (dx * e.fwd.x + dz * e.fwd.z) / d < 0.25 || !n.physics.lineOfSight(e.sensor, at)) continue;
        b.seen = !0;
        investigate(e, b.e.pos, 12);
        reports.set(e, { t: SPEC.bodyReport, total: SPEC.bodyReport, reason: "body" });
        n.events.emit("enemy:alert", { enemy: e, body: !0 });
        break;
      }
    }
  }

  function tickReports(dt) {
    for (const [e, r] of reports) {
      if (!e.alive) {
        reports.delete(e);
        continue;
      }
      r.t -= dt;
      if (r.t <= 0) return raise(r.reason);
    }
  }

  function meter() {
    let worst = null;
    for (const r of reports.values()) (!worst || r.t < worst.t) && (worst = r);
    if (worst) return ["spotted", 1 - worst.t / worst.total];
    let m = 0;
    let curious = !1;
    for (const e of n.enemies.list) {
      if (!e.alive || e.passive || e.isBoss) continue;
      e.seeT > 0 && e.needT && (m = Math.max(m, e.seeT / e.needT));
      e.mode !== "patrol" && e.pos.distanceTo(n.player.pos) < 22 && (curious = !0);
    }
    return m > 0.04 || curious ? ["noticed", Math.min(1, m)] : ["hidden", 0];
  }

  const TEXT = { hidden: "Hidden", noticed: "Noticed", spotted: "Spotted" };

  function render(force) {
    if (!n) return;
    if (!el) {
      if (!quiet()) return;
      const top = SLOperations.hudTop();
      if (!top) return;
      el = document.createElement("div");
      el.className = "sl-stealth";
      el.innerHTML = "<span></span><div><i></i></div>";
      label = el.querySelector("span");
      bar = el.querySelector("i");
    }
    if (!quiet()) {
      el.remove();
      shown = "";
      return;
    }
    el.parentNode || SLOperations.hudTop().append(el);
    const [state, v] = force ? ["hidden", 0] : meter();
    if (state !== shown) {
      shown = state;
      el.dataset.state = state;
      label.textContent = TEXT[state];
    }
    bar.style.width = Math.round(v * 100) + "%";
  }

  function update(dt) {
    if (!quiet()) return;
    if (SLMissions.current && isLoud(SLMissions.current.spec)) return settle();
    tickReports(dt);
    if (!quiet()) return;
    findBodies(dt);
    footsteps(dt);
    if (!hinted && n.game.run.time > 3.2) {
      hinted = !0;
      SLCampaign.state.stealthHint || n.hud.message("They don't know you are here. Crouch, use a suppressed gun, strike from behind.", 5);
      SLCampaign.remember("stealthHint", !0);
    }
    render(!1);
  }

  return {
    SPEC,
    init,
    begin,
    update,
    settle,
    post,
    extra,
    postDist,
    outOfSight,
    escortSpot: (type, from, x, z) => (op().mods?.postHidden ? hiddenSpot(type, from, [x, z], SPEC.escortRadius, SPEC.hiddenTries) : null),
    sense,
    spotted,
    shotRadius,
    sneakMul,
    crash,
    raise,
    nudge,
    supports,
    untilLoud,
    get quiet() {
      return quiet();
    },
    get phase() {
      return phase;
    },
    get alarmed() {
      return alarmed;
    },
    get reporting() {
      return reports.size;
    },
    get posts() {
      return posts.slice();
    },
    get state() {
      return shown;
    },
  };
})();
