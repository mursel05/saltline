const assert = require("assert/strict");
const { openGame } = require("../harness");

function step() {
  T.god();
  const G = __G;
  for (const e of G.enemies.list) !e.isBoss && e.alive && e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
  const t = SLMissions.taskType;
  const hold = () => {
    const { x, y, z } = T.marker("uplink").pos;
    T.place(x + 1, y, z + 1);
    T.god();
    T.tick(140, 0.5);
    return "hold";
  };
  if (G.game.run.allCut) return "done";
  if (G.game.state !== "playing") return "state:" + G.game.state;
  if (!t || (t === "uplink" && SLMissions.escortPending)) {
    if (!SLMissions.escortPending) return "idle";
    const shelter = T.marker("shelter");
    if (shelter) {
      T.marker("hostage").pos.copy(shelter.pos);
      T.tick(40);
      return "shelter";
    }
    const hm = T.marker("hostage");
    if (T.marker("uplink")) return hold();
    if (hm && Math.hypot(hm.pos.x - G.player.pos.x, hm.pos.z - G.player.pos.z) > 15) {
      T.tp(hm.pos.x + 1, hm.pos.z + 1);
      T.tick(5);
    }
    const bp = G.level.extraction.pos;
    T.walkTo(bp.x - 1.5, bp.z - 1.5);
    T.tick(40);
    return "escort";
  }
  if (t === "relays") return G.game.debugCut(), "cut";
  if (t === "fuel") {
    if (!SLMissions.carrying) {
      T.holdAt(T.marker("can").pos, 0.8);
      if (!SLMissions.carrying || !G.player.carry) return "fail:pickup";
      return "pickup";
    }
    T.holdAt(T.marker("fuel-boat").pos, 2.6);
    return SLMissions.carrying ? "fail:pour" : "pour";
  }
  if (t === "hostage") {
    const { x, y, z } = T.marker("hostage").pos;
    T.place(x + 0.6, Math.max(y, G.physics.groundHeight(x, z, y + 1.4)), z + 0.3);
    T.god();
    window.__hold = true;
    T.tick(28);
    window.__hold = false;
    T.tick(1);
    return "free";
  }
  if (t === "uplink") {
    return hold();
  }
  if (t === "charges") {
    const m = T.marker("gen") || T.marker("charge");
    if (m) return T.holdAt(m.pos, 2), "plant";
    T.tick(120);
    return "fuse";
  }
  if (t === "escape") {
    const m = T.marker("detonator");
    if (m && m.pos.y > 5) {
      T.place(m.pos.x - 1.4, m.pos.y, m.pos.z);
      T.god();
      window.__hold = true;
      T.sim(90);
      window.__hold = false;
      return "light";
    }
    if (m) return T.holdAt(m.pos, 1.7), "light";
    const { x, z } = G.level.extraction.pos;
    T.tp(x - 1, z);
    T.tick(2);
    return "escape";
  }
  if (t === "elim" || t === "hunt") {
    T.tick(5);
    return t;
  }
  if (t === "nests") {
    const m = T.marker("nest");
    if (!m) return T.tick(5), "nests-wait";
    for (let i = 0; i < 2; i++) G.events.emit("explosion", { pos: m.pos.clone(), size: 3 });
    T.tick(3);
    return "dock";
  }
  if (t === "defuse") {
    const m = T.marker("bomb");
    if (!m) return T.tick(5), "defuse-wait";
    T.holdAt(m.pos, 3.5);
    return "defuse";
  }
  if (t === "recon") {
    const m = T.marker("roost");
    if (!m) return T.tick(80), "strike";
    const top = new G.THREE.Vector3(m.pos.x, m.pos.y + 1.6, m.pos.z);
    let spot = null;
    for (let a = 0; a < 16 && !spot; a++) {
      const x = m.pos.x + Math.cos(a * 0.39) * 9;
      const z = m.pos.z + Math.sin(a * 0.39) * 9;
      const y = G.physics.groundHeight(x, z, 3);
      const eye = new G.THREE.Vector3(x, y + 1.6, z);
      if (G.physics.lineOfSight(eye, top.clone().addScaledVector(eye.clone().sub(top).normalize(), 0.9))) spot = { x, z, eye };
    }
    if (!spot) return "fail:no-sightline";
    T.tp(spot.x, spot.z);
    G.camera.position.copy(spot.eye);
    G.camera.lookAt(top);
    G.camera.updateMatrixWorld(true);
    G.player.ads = 1;
    T.tick(20);
    G.player.ads = 0;
    return "paint";
  }
  if (t === "payload") {
    const mu = T.marker("mule");
    if (!mu) return T.tick(20), "emp";
    T.place(mu.pos.x + 1.5, mu.pos.y, mu.pos.z + 1.5);
    T.tick(80);
    return "mule";
  }
  if (t === "boss") {
    const B = SLBosses.list[0];
    if (!B) return T.tick(5), "wait-boss";
    B.hitParts && T.tp(B.pos.x - 8, B.pos.z + 4.5);
    T.killBoss(B);
    T.tick(10);
    return "boss:" + B.kind;
  }
  return "unknown:" + t;
}

function escortHelpers() {
  const G = __G;
  const { physics, player } = G;
  const V = (...a) => new G.THREE.Vector3(...a);
  const STEP = 0.05;
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const solid = () => physics.boxes.filter((b) => !b.bulletOnly && !b.playerOnly);
  const E = {
    V,
    flat,
    inside: [],
    begin(tasks) {
      Math.random = seeded(11);
      SLMissions.reset(tasks);
      SLMissions.begin();
      G.enemies.clear();
      E.inside = [];
    },
    person: (pos, more) => ({ type: "hostage", pos, rot: 0, name: "Edda", where: "hold", ...more }),
    get at() {
      return T.marker("hostage")?.pos;
    },
    put(x, z, y = physics.groundHeight(x, z, 1)) {
      player.pos.set(x, y, z);
      player.hitPos && player.hitPos.copy(player.pos);
      player.vel.set(0, 0, 0);
    },
    free() {
      window.__hold = true;
      T.tick(28);
      window.__hold = false;
      E.quiet();
    },
    quiet() {
      G.game.run.queue.length = 0;
      G.enemies.clear();
    },
    wait(seconds, until = () => false) {
      const walls = solid();
      for (let t = 0; t < seconds; t += STEP) {
        SLMissions.update(STEP);
        const p = E.at;
        if (!p) return t;
        for (const b of walls) if (b.max.y > p.y + 0.7 && b.min.y < p.y + 1.3 && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z) E.inside.push([p.x, p.z].map((v) => +v.toFixed(1)).join());
        if (until()) return t;
      }
      return null;
    },
    near: (reach = 3) => () => flat(E.at, player.pos) < reach,
    crosses(a, b) {
      const low = V(a.x, a.y + 1, a.z);
      return !physics.lineOfSight(low, V(b.x, b.y + 1, b.z));
    },
    top(from) {
      for (let ring = 4; ring < 19; ring++)
        for (let i = 0; i < 24; i++) {
          const [x, z] = [from.x + Math.cos((i * Math.PI) / 12) * ring, from.z + Math.sin((i * Math.PI) / 12) * ring];
          const y = physics.groundHeight(x, z, 10);
          if (y > 1.5 && solid().some((b) => b.max.y === y && b.min.y < 0.5 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z)) return V(x, y, z);
        }
      return null;
    },
    behindWalls(from, count) {
      const found = [];
      for (let ring = 6; ring < 19 && found.length < count; ring += 2)
        for (let i = 0; i < 12 && found.length < count; i++) {
          const angle = (i * 5 * Math.PI) / 6 + ring;
          const to = V(from.x + Math.cos(angle) * ring, 0, from.z + Math.sin(angle) * ring);
          if (!physics.nav.isWalkable(to.x, to.z) || physics.groundHeight(to.x, to.z, 1) > 0.3 || !E.crosses(from, to)) continue;
          if (found.some((other) => flat(other, to) < 5) || !physics.nav.findPath(from, to)?.length) continue;
          found.push(to);
        }
      return found;
    },
  };
  window.E = E;
}

const climbOver = (pos) => {
  E.begin([E.person(pos)]);
  E.put(pos[0] + 0.8, pos[1]);
  E.free();
  const out = { spots: 0, slow: [] };
  for (let i = 0; i < 6; i++) {
    const found = E.behindWalls(E.at, 4);
    const to = found[i % found.length];
    if (!to) break;
    E.put(to.x, to.z, 6);
    E.wait(0.5);
    E.put(to.x, to.z);
    out.spots++;
    E.wait(25, E.near()) === null && out.slow.push([to, E.at].map((p) => `${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join(" from "));
  }
  return { ...out, inside: [...new Set(E.inside)].slice(0, 5) };
};

const longTrail = (pos) => {
  E.begin([E.person(pos)]);
  E.put(pos[0] + 0.8, pos[1]);
  E.free();
  const [to] = E.behindWalls(E.at, 1);
  const start = E.at.clone();
  const far = __G.level.playerStart.pos;
  const away = E.flat(far, start) > 23 ? far : __G.level.extraction.pos;
  for (let i = 0; i < 460; i++) {
    E.put(away.x + (i % 2) * 0.8, away.z);
    E.wait(0.01);
  }
  const waited = E.flat(start, E.at);
  E.put(to.x, to.z);
  const took = E.wait(25, E.near());
  return { away: E.flat(away, start), waited, took, inside: [...new Set(E.inside)].slice(0, 5) };
};

const thinWalls = () => {
  E.pairs = [];
  const { nav } = __G.physics;
  for (const { min, max, bulletOnly, playerOnly } of __G.physics.boxes) {
    const [w, d] = [max.x - min.x, max.z - min.z];
    if (bulletOnly || playerOnly || Math.min(w, d) > 0.35 || Math.max(w, d) < 1.5 || min.y > 0.2 || max.y < 2 || max.y > 9) continue;
    for (const [share, ...sides] of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].flatMap((at) => [[at, -1, 0.75], [at, -0.75, 1], [at, -0.85, 0.85]])) {
      const [x, z] = [min.x + w * share, min.z + d * share];
      const [a, b] = sides.map((off) => (w < d ? E.V((min.x + max.x) / 2 + off, 0, z) : E.V(x, 0, (min.z + max.z) / 2 + off)));
      if (![a, b].every((p) => nav.isWalkable(p.x, p.z)) || !E.crosses(a, b) || !nav.findPath(a, b)?.length) continue;
      E.pairs.push([a, b]);
      break;
    }
  }
  return E.pairs.length;
};

const throughWall = () => {
  const out = [];
  for (const [a, b] of E.pairs.slice(0, 4)) {
    E.begin([E.person([a.x, a.z])]);
    E.put(b.x, b.z);
    E.free();
    const freed = SLMissions.escortPending;
    const [to] = E.behindWalls(b, 1);
    E.put(to.x, to.z);
    out.push({ freed, took: E.wait(30, E.near()), inside: [...new Set(E.inside)].slice(0, 3) });
  }
  return out;
};

const released = () => {
  const out = [];
  for (const [a, b] of E.pairs.slice(0, 4)) {
    const from = E.behindWalls(a, 2).at(-1);
    E.begin([E.person([from.x, from.z], { shelter: { pos: [a.x, a.z], radius: 30, inside: [a.x, a.z], text: "Go in" } }), { type: "uplink", pos: [b.x, b.z], radius: 1, seconds: 999, mast: false }]);
    E.put(from.x + 0.5, from.z);
    E.free();
    const entered = E.wait(30, () => !T.marker("shelter"));
    const top = E.top(a);
    E.put(top.x, top.z, top.y);
    SLMissions.debugSkip();
    E.wait(4);
    const { x, z } = E.behindWalls(a, 1)[0];
    E.put(x, z);
    out.push({ entered, took: E.wait(30, E.near()), inside: [...new Set(E.inside)].slice(0, 3) });
  }
  return out;
};

const ESCORTS = [
  ["dockworker", [-19, -25]],
  ["passenger", [-29.5, 6.15]],
  ["three-short", [-29, -2]],
];

async function escorts(page) {
  for (const [op, pos] of ESCORTS) {
    await page.evaluate((id) => T.start(id), op);
    await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
    await page.evaluate(escortHelpers);
    const over = await page.evaluate(climbOver, pos);
    assert.ok(over.spots > 2, `${op}: only ${over.spots} places behind a wall`);
    assert.deepEqual([over.inside, over.slow], [[], []], `${op}: the hostage goes through walls or never comes after a climb`);
    const trail = await page.evaluate(longTrail, pos);
    assert.ok(trail.away > 22 && trail.waited < 1, `${op}: the hostage did not wait: ${JSON.stringify(trail)}`);
    assert.deepEqual([trail.inside, trail.took !== null], [[], true], `${op}: a long trail ends in a wall: ${JSON.stringify(trail)}`);
    assert.ok((await page.evaluate(thinWalls)) > 0, `${op}: no thin wall to test`);
    for (const [what, check] of [["freed through a wall", throughWall], ["released from a shelter", released]])
      for (const r of await page.evaluate(check)) assert.ok(r.inside.length === 0 && r.took !== null && r.freed !== false && r.entered !== null, `${op}, ${what}: ${JSON.stringify(r)}`);
  }
}

module.exports = {
  name: "missions",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    const ops = await page.evaluate(() => SLOperations.OPS.map((o) => o.id));
    const notes = [];
    for (const id of ops) {
      await page.evaluate((id) => T.start(id), id);
      await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
      const first = await page.evaluate(() => ({ type: SLMissions.taskType, text: SLMissions.text }));
      assert.ok(first.type, `${id}: no first task`);
      const trail = [];
      let last = "";
      for (let i = 0; i < 26 && last !== "done"; i++) {
        last = await page.evaluate(step);
        trail.push(last);
        assert.ok(!/^fail|^state:dead|^unknown|^idle/.test(last), `${id}: ${trail.join(" > ")}`);
      }
      assert.equal(last, "done", `${id} did not finish: ${trail.join(" > ")}`);
      notes.push(`${id}: ${trail.slice(0, -1).join(" > ")}`);
    }
    await escorts(page);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
