const assert = require("assert/strict");
const { openGame } = require("../harness");

const PAIRS = {
  yard: [[-30, 18, 20, -20], [0, 0, 28, 20], [-19, -25, 24, 6], [10, 14, -34, -10]],
  island: [[-55, 5, 28, -10], [-29, 1, 1, 24], [-47, 5, 40, 10], [-2, -19, -32, -9]],
  ship: [[38, 0, -36, 0], [-29.5, 6.15, 24, 1.4], [-21.4, 3.4, -27, 12], [6, 2.6, -21.5, -6]],
};
const RECORDED = {
  yard: [
    "-26.25 0 18.25, -22.75 0 16.25, -11.75 0 16.25, -4.25 0 6.75, 3.25 0 6.25, 8.25 0 6.25, 8.25 0 -0.25, 9.25 0 -7.25, 17.25 0 -12.75, 20 0 -20",
    "4.75 0 -1.25, 14.75 0 -0.75, 17.25 0 0.25, 20.25 0 -0.25, 21.25 0 -1.25, 24.75 0 -1.25, 24.75 0 1.25, 22.75 0 1.75, 22.75 0 3.75, 25.25 0 6.75, 25.25 0 7.75, 26.75 0 8.25, 28 0 20",
    "-18.75 0 -12.25, -16.75 0 -9.25, -10.25 0 -8.75, -8.75 0 -7.25, -8.75 0 -6.25, -2.25 0 -4.75, 0.25 0 -1.75, 14.75 0 -0.75, 17.25 0 0.25, 20.25 0 -0.25, 21.25 0 -1.25, 24.75 0 -1.25, 24.75 0 1.25, 22.75 0 1.75, 22.75 0 3.75, 24 0 6",
    "8.75 0 14.25, 9.25 0 6.25, 7.75 0 2.75, 7.75 0 -0.25, 6.75 0 -1.25, -15.75 0 -1.25, -23.25 0 -2.75, -31.25 0 -9.25, -34 0 -10",
  ],
  island: [
    "-51.25 0 4.25, -42.25 0 0.75, -24.25 0 -10.25, -22.25 0 -10.25, -21.25 0 -12.75, -14.25 0 -17.25, 4.75 0 -19.25, 28.25 0 -10.75",
    "-21.25 0 1.75, -21.25 0 5.25, -22.75 0 5.75, -22.75 0 12.25, -13.25 0 22.25, -4.75 0 22.75, -4.25 0 23.75, 1 0 24",
    "-32.75 0 12.75, -31.25 0 14.25, -20.25 0 15.25, -18.25 0 17.25, -14.75 0 17.25, 10.25 0 10.25, 40 0 10",
    "-14.25 0 -17.25, -21.75 0 -12.25, -22.25 0 -10.25, -32 0 -9",
  ],
  ship: [
    "38.25 0 1.25, 35.75 0 1.25, 35.25 0 0.25, 16.75 0 0.25, 14.25 0 -2.25, -2.25 0 -2.25, -3.75 0 -3.75, -16.25 0 -2.75, -17.75 0 -0.25, -36 0 0",
    "-27.75 0 6.25, -25.25 0 4.75, -20.25 0 4.75, -20.25 0 5.25, -17.75 0 5.25, -16.75 0 3.75, -11.75 0 3.75, -2.75 0 2.25, -0.75 0 0.75, -0.25 0 -2.25, 14.25 0 -2.25, 24 0 1.4",
    "-20.25 0 4.75, -20.25 0 5.25, -17.75 0 5.25, -16.75 0 3.75, -1.25 0 3.25, -1.25 0 10.25, -3.25 0 11.75, -27 0 12",
    "3.75 0 2.25, -0.25 0 2.25, -1.75 0 -1.75, -3.75 0 -3.75, -17.75 0 -2.75, -17.75 0 -5.75, -20.25 0 -5.75",
  ],
};

const recordPaths = (pairs) => pairs.map(([ax, az, bx, bz]) => (__G.physics.nav.findPath(new __G.THREE.Vector3(ax, 0, az), new __G.THREE.Vector3(bx, 0, bz)) || []).map((p) => [p.x, p.y, p.z].map((v) => +v.toFixed(2)).join(" ")).join(", "));

const load = async (page, id) => {
  await page.evaluate((op) => T.start(op), id);
  await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
};

const loadStill = async (page, start) => {
  await page.evaluate(() => {
    const { enemies } = __G;
    const { update } = enemies;
    window.wakeEnemies = () => (enemies.update = update);
    enemies.update = () => {};
  });
  await start();
  await page.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    await new Promise((done) => setTimeout(done, 200));
    wakeEnemies();
  });
};

const helpers = () => {
  const G = __G;
  const { physics } = G;
  const V = (...a) => new G.THREE.Vector3(...a);
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.N = {
    V,
    seed(n) {
      Math.random = seeded(n);
    },
    nav: physics.nav,
    round: (p) => [p.x, p.y, p.z].map((v) => +v.toFixed(2)),
    places: { control: V(-21.5, 0, 5), bow: V(36, 0, 3), deck: V(-27, 2.9, 5), bridge: V(-23, 5.8, 3), port: V(-29, 5.8, -12), starboard: V(-29, 5.8, 12) },
    walk(path, from) {
      const taken = new Set(path.filter((p) => p.stair).map((p) => p.stair.id));
      let length = 0;
      let last = from;
      let bad = null;
      for (const p of path) {
        const along = p.stair && last.stair === p.stair;
        if (!along && !physics.lineOfSight(V(last.x, last.y + 0.6, last.z), V(p.x, p.y + 0.6, p.z))) bad ||= [N.round(last), N.round(p)];
        if (!along && Math.abs(last.y - p.y) > 0.3) bad ||= ["height", N.round(last), N.round(p)];
        length += along ? Math.abs(p.s - last.s) : last.distanceTo(p);
        last = p;
      }
      return { taken: [...taken], length: +length.toFixed(1), end: N.round(last), bad };
    },
  };
};

const floors = () => {
  const { nav, places, V } = N;
  const level = (x, y, z) => nav.floor(V(x, y, z));
  const free = (x, y, z) => nav.isWalkable(x, z, y);
  const routes = {};
  N.seed(1);
  for (const [a, from] of Object.entries(places))
    for (const [b, to] of Object.entries(places)) {
      if (a === b) continue;
      const path = nav.findPath(from, to);
      routes[`${a} ${b}`] = path && N.walk(path, from);
    }
  const roam = [places.deck, places.bridge].map((at) => Array.from({ length: 60 }, () => nav.randomPoint(at, 12)).every((p) => p.y === at.y && free(p.x, p.y, p.z)));
  const container = __G.physics.boxes.find((b) => b.max.y > 2.4 && b.max.y < 5 && b.min.y < 0.2 && b.max.x - b.min.x > 5 && b.min.x > -15);
  const top = [(container.min.x + container.max.x) / 2, container.max.y, (container.min.z + container.max.z) / 2];
  const stair = nav.stairs[0];
  const middle = Object.assign(stair.at(stair.length / 2, V()), { stair, s: stair.length / 2 });
  return {
    levels: { deck: level(-27, 2.9, 5), bridge: level(-23, 5.8, 3), wing: level(-29, 5.8, 12), under: level(-29, 0, 12), container: level(...top), roof: level(-25, 8.82, 0), beside: level(-10, 5.8, 0) },
    free: { deck: free(-27, 2.9, 5), bridge: free(-23, 5.8, 3), wing: free(-29, 5.8, 12), door: free(-21.5, 2.9, -0.74) },
    blocked: { wall: free(-27, 2.9, -0.74), well: free(-22, 2.9, 9.4), hole: free(-24, 5.8, 10.5), edge: free(-29, 5.8, 12.8), under: free(-23, 0, 9.3) },
    lines: { room: nav.clearLine(V(-28, 2.9, 3), V(-28, 2.9, 7)), wall: nav.clearLine(V(-28, 2.9, 5), V(-21, 2.9, 1)), floors: nav.clearLine(V(-28, 0, 5), V(-28, 2.9, 5)) },
    nearest: N.round(nav.nearest(-27, -0.74, 2.9)),
    routes,
    roam,
    onStair: { found: nav.stairAt(middle).stair === stair, up: N.walk(nav.findPath(middle, places.bow), middle), down: N.walk(nav.findPath(places.bow, middle), places.bow), middle: N.round(middle) },
  };
};

function checkFloors(r) {
  assert.deepEqual(r.levels, { deck: 1, bridge: 2, wing: 2, under: 0, container: 0, roof: 0, beside: 0 });
  assert.deepEqual(Object.values(r.free), [true, true, true, true], JSON.stringify(r.free));
  assert.deepEqual(Object.values(r.blocked), [false, false, false, false, false], JSON.stringify(r.blocked));
  assert.deepEqual(r.lines, { room: true, wall: false, floors: false });
  assert.equal(r.nearest[1], 2.9);
  assert.deepEqual(r.roam, [true, true], "a random point leaves its floor");
  for (const [name, route] of Object.entries(r.routes)) assert.ok(route && !route.bad, `no clear way for ${name}: ${JSON.stringify(route)}`);
  const over = (name) => r.routes[name].taken.join();
  assert.deepEqual([over("control deck"), over("control bridge"), over("deck bridge")], ["0", "0,1", "1"]);
  assert.equal(over("bow port"), "2", "the bow to the port wing does not take the outer stairs");
  assert.equal(over("bow starboard"), "3");
  assert.equal(over("port bow"), "2");
  assert.ok(r.onStair.found && !r.onStair.up.bad && !r.onStair.down.bad, JSON.stringify(r.onStair));
  assert.deepEqual(r.onStair.down.end, r.onStair.middle);
}

const houndHelpers = () => {
  const G = __G;
  const { V, nav } = N;
  const solid = G.physics.boxes.filter((b) => !b.bulletOnly && !b.playerOnly);
  window.H = {
    faults: new Set(),
    hits: [],
    clear() {
      G.enemies.clear();
      G.game.run.queue.length = 0;
      H.faults.clear();
      H.hits.length = 0;
      H.stand(null);
    },
    stand(at) {
      H.at = at;
      T.god();
      at ? G.player.pos.copy(at) : G.player.pos.set(38, 0, 0);
      G.player.hitPos && G.player.hitPos.copy(G.player.pos);
      G.player.eye.copy(G.player.pos).y += 1.6;
      G.player.vel.set(0, 0, 0);
    },
    hound: (at, more = {}) => G.enemies.spawn("hound", at, { state: "alert", ...more }),
    check(e) {
      if (!e.alive) return;
      const { x, y, z } = e.pos;
      const say = (what) => H.faults.size < 6 && H.faults.add(`${what} ${N.round(e.pos)}`);
      for (const b of solid) if (b.max.y > y + 0.7 && b.min.y < y + 1 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) say("in a wall");
      const ground = G.physics.groundHeight(x, z, y + 0.6);
      if (Math.abs(ground - y) > 0.5) say("in the air");
      if (y > 0.6 && !nav.stairAt(e.pos).stair && Math.abs(y - [0, 2.9, 5.8][nav.floor(e.pos)]) > 0.35) say("between floors");
    },
    run(seconds, until = () => false) {
      for (let t = 0; t < seconds; t += 0.05) {
        H.stand(H.at);
        G.game.run.queue.length = 0;
        G.enemies.update(0.05);
        G.enemies.list.forEach(H.check);
        if (until()) return +t.toFixed(1);
      }
      return null;
    },
    floor: (e) => (nav.stairAt(e.pos).stair ? -1 : nav.floor(e.pos)),
  };
  G.events.on("enemy:melee", ({ enemy }) => H.hits.push(["bite", Math.abs(enemy.pos.y - G.player.pos.y)]));
  G.events.on("enemy:fire", ({ enemy, type }) => type === "hound" && H.hits.push(["shot", nav.floor(enemy.pos)]));
};

const climbs = () => {
  const { places, V } = N;
  const out = {};
  for (const [name, from, to, more] of [
    ["deck", V(-21.3, 0, 4), places.deck],
    ["captain", V(-28, 0, 0), V(-28, 2.9, -5)],
    ["bridge", V(-21.3, 0, 4), places.bridge],
    ["port", V(-14, 0, -11.5), places.port],
    ["starboard", V(-14, 0, 11.5), places.starboard],
    ["shield on the bridge", V(-21.3, 0, 4), places.bridge, { variant: "shield" }],
    ["shield outside", V(-14, 0, 11.5), places.starboard, { variant: "shield" }],
  ]) {
    N.seed(2);
    H.clear();
    H.stand(to);
    const e = H.hound(from, { target: to, ...more });
    const level = N.nav.floor(to);
    const arrived = H.run(30, () => H.floor(e) === level);
    H.run(14);
    const fought = H.hits.length;
    H.stand(null);
    const back = H.run(60, () => H.floor(e) === 0);
    out[name] = { arrived, fought, back, floor: level, bites: H.hits.filter(([how, gap]) => how === "bite" && gap > 1.3).length, faults: [...H.faults] };
  }
  return out;
};

const crowds = () => {
  const { places, V } = N;
  const out = {};
  N.seed(3);
  H.clear();
  H.stand(places.bridge);
  const pack = [[-21.3, 4], [-21, 2.8], [-27.6, 0], [-29, 0], [-36, 0]].map(([x, z]) => H.hound(V(x, 0, z), { target: places.bridge }));
  let killed = null;
  H.run(60, () => {
    killed ||= pack.find((e) => e.alive && e.pos.y > 0.8 && N.nav.stairAt(e.pos).stair?.id === 0);
    if (killed?.alive) killed.damage(1e5, killed.pos.clone(), V(0, 0, 1), "body");
    return pack.every((e) => !e.alive || H.floor(e) === 2);
  });
  out.pack = { killed: killed && N.round(killed.pos), up: pack.filter((e) => e.alive && H.floor(e) === 2).length, faults: [...H.faults] };
  out.meeting = [["inside", V(-21.3, 0, 4), places.deck], ["outside", V(-14, 0, 11.5), places.starboard]].map(([name, low, high]) => {
    H.clear();
    const up = [low, low.clone().add(V(0.9, 0, -1.4))].map((at) => H.hound(at, { target: high }));
    const down = [high, high.clone().add(V(1.2, 0, 0))].map((at) => H.hound(at, { target: low }));
    for (const e of [...up, ...down]) e.modeT = 999;
    const reached = new Set();
    const time = H.run(60, () => {
      for (const e of up) H.floor(e) === N.nav.floor(high) && reached.add(e);
      for (const e of down) H.floor(e) === 0 && reached.add(e);
      return reached.size === 4;
    });
    return { name, time, faults: [...H.faults], at: [...up, ...down].map((e) => N.round(e.pos)) };
  });
  return out;
};

const quiet = () => {
  const { places, V } = N;
  N.seed(4);
  const heard = (from, at) => {
    H.clear();
    const e = H.hound(from, { state: "patrol" });
    e.yaw = 0;
    H.stand(at);
    const seen = __G.enemies.list.length && H.run(2, () => e.los);
    return seen;
  };
  return { above: heard(V(-28, 0, 5), V(-28, 2.9, 7)), below: heard(V(-28, 2.9, 5), V(-28, 0, 7)), same: heard(V(-28, 2.9, 4), V(-28, 2.9, 7)) };
};

function checkHounds(climb, crowd, seen) {
  for (const [name, r] of Object.entries(climb)) {
    const all = `${name}: ${JSON.stringify(r)}`;
    assert.ok(r.arrived !== null, `a Hound does not come up to ${all}`);
    assert.ok(r.fought > 0, `a Hound does not fight at ${all}`);
    assert.ok(r.back !== null, `a Hound stays up at ${all}`);
    assert.deepEqual([r.bites, r.faults], [0, []], all);
  }
  assert.ok(crowd.pack.killed, "no Hound was shot on the stairs");
  assert.deepEqual([crowd.pack.up, crowd.pack.faults], [4, []], `a dead Hound blocks the stairs: ${JSON.stringify(crowd.pack)}`);
  for (const r of crowd.meeting) assert.ok(r.time !== null && !r.faults.length, `Hounds jam on the ${r.name} stairs: ${JSON.stringify(r)}`);
  assert.deepEqual([seen.above, seen.below], [null, null], "a Hound sees through a floor");
  assert.ok(seen.same !== null, "a Hound sees nobody on its own floor");
}

const STAIR_ENDS = { inside: { stair: 0, low: [-21.3, 0, 4], high: [-27, 2.9, 5] }, outside: { stair: 3, low: [-14, 0, 11.5], high: [-29, 5.8, 12] } };

const jams = ([name, { stair, low, high }]) => {
  const { V, nav } = N;
  const line = nav.stairs[stair];
  const [bottom, top] = [V(...low), V(...high)];
  const goalOf = (up) => (up ? top : bottom);
  const send = (e, up) => {
    e.up = up;
    e.lastKnown.copy(goalOf(up));
    e.mode = "investigate";
    e.modeT = 999;
  };
  const put = (list) =>
    list.map(([s, up]) => {
      const e = H.hound(line.at(s, V()), { target: goalOf(up), passive: true });
      send(e, up);
      return e;
    });
  const there = (e) => !e.alive || (!e.ride.stair && Math.abs(e.pos.y - goalOf(e.up).y) < 0.3);
  const report = (what, pack, time) => ({ what: `${name}: ${what}`, time, faults: [...H.faults], at: pack.map((e) => `${e.alive ? "" : "dead "}${e.up ? "up" : "down"} ${N.round(e.pos)}`) });
  const { length } = line;
  const behind = (first, count, up) => Array.from({ length: count }, (_, i) => [up ? first - i * 1.7 : length - first + i * 1.7, up]);
  const out = [];
  const turning = (what, start, turn) => {
    N.seed(6);
    H.clear();
    const pack = put(start);
    H.run(0.3);
    turn(pack);
    out.push(report(what, pack, H.run(60, () => pack.every(there))));
  };
  for (const up of [true, false]) {
    const way = up ? "climbing" : "descending";
    turning(`three ${way}, the first turns back`, behind(4.6, 3, up), ([a]) => send(a, !up));
    turning(`three ${way}, the second turns back`, behind(4.6, 3, up), ([, b]) => send(b, !up));
    turning(`three ${way}, the last turns back`, behind(4.6, 3, up), ([, , c]) => send(c, !up));
    turning(`three ${way}, all turn back`, behind(4.6, 3, up), (pack) => pack.forEach((e) => send(e, !up)));
    turning(`three ${way}, the first turns back and the second is stunned`, behind(4.6, 3, up), ([a, b]) => (send(a, !up), __G.enemies.stun(b, 3)));
    turning(`three ${way}, the first turns back and the second dies`, behind(4.6, 3, up), ([a, b]) => (send(a, !up), b.damage(1e5, b.pos.clone(), V(0, 0, 1), "body")));
  }
  turning("two face two", [[1, true], [2.7, true], [length - 2.7, false], [length - 1, false]], () => {});
  turning("three face three", [[0.4, true], [1.9, true], [3.4, true], [length - 3.4, false], [length - 1.9, false], [length - 0.4, false]], () => {});
  for (let round = 1; round <= 200; round++) {
    N.seed(100 + round);
    H.clear();
    const count = 3 + (round % 4);
    const pack = put(Array.from({ length: count }, (_, i) => [((i + 0.5) * length) / count, Math.random() < 0.5]));
    for (let k = 0; k < 8; k++) {
      H.run(0.4 + Math.random());
      const e = pack[Math.floor(Math.random() * count)];
      const chance = Math.random();
      if (chance < 0.15) __G.enemies.stun(e, 2);
      else if (chance < 0.25) e.alive && e.damage(1e5, e.pos.clone(), V(0, 0, 1), "body");
      else send(e, Math.random() < 0.5);
    }
    out.push(report(`${count} at random, round ${round}`, pack, H.run(60, () => pack.every(there))));
  }
  H.clear();
  return out;
};

const jamWithHostage = () => {
  const G = __G;
  const { V, nav, places } = N;
  const line = nav.stairs[0];
  N.seed(7);
  H.clear();
  SLMissions.reset([{ type: "hostage", pos: [-29.5, 6.15], rot: 0, name: "Edda", where: "hold" }]);
  SLMissions.begin();
  const at = () => T.marker("hostage").pos;
  H.stand(V(-28.7, 0, 6.15));
  window.__hold = true;
  T.tick(28);
  window.__hold = false;
  G.enemies.clear();
  const go = (place) => {
    const up = place === places.deck;
    H.stand(place);
    const pack = [4.6, 2.9, 1.2].map((s, i) => {
      const e = H.hound(line.at(s, V()), { target: i ? places.deck : places.control, passive: true });
      e.modeT = 999;
      e.floor = i ? 1 : 0;
      return e;
    });
    let hostage = null;
    let hounds = null;
    for (let t = 0; t < 60 && (hostage === null || hounds === null); t += 0.05) {
      SLMissions.update(0.05);
      H.run(0.05);
      if (hostage === null && at().distanceTo(place) < 3.2 && Math.abs(at().y - place.y) < 0.3) hostage = +t.toFixed(1);
      if (hounds === null && pack.every((e) => !e.ride.stair && Math.abs(e.pos.y - (e.floor ? 2.9 : 0)) < 0.3)) hounds = +t.toFixed(1);
    }
    G.enemies.clear();
    return { up, hostage, hounds, at: N.round(at()) };
  };
  const out = [go(places.deck), go(places.control)];
  H.clear();
  return out;
};

const alerts = () => {
  const { places, V, nav } = N;
  const G = __G;
  const heard = (point) => {
    H.clear();
    const e = H.hound(V(0, 0, 0), { state: "patrol", passive: false });
    G.enemies.alert(point, 200);
    const { stair } = nav.stairAt(e.lastKnown);
    return stair ? `stair ${stair.id}` : nav.floor(e.lastKnown);
  };
  const out = {};
  for (const name of ["control", "deck", "bridge", "starboard"]) out[name] = [0, 0.05, 1, 1.6, 2.6].map((up) => heard(places[name].clone().add(V(0, up, 0))));
  const step = nav.stairs[0].at(nav.stairs[0].length * 0.3, V());
  step.y = G.physics.groundHeight(step.x, step.z, step.y + 0.3);
  out.step = [0, 1.6].map((up) => heard(step.clone().add(V(0, up, 0))));
  H.clear();
  return out;
};

const pursuit = () => {
  const { places, V } = N;
  const { game, enemies } = __G;
  const { run } = game;
  N.seed(8);
  H.clear();
  Object.assign(run, { allCut: true, pursuitT: 0.1, pursuitLeft: 0, calm: 0 });
  const e = enemies.spawn("hound", V(-14, 0, 0), { state: "patrol" });
  let up = null;
  for (let t = 0; t < 40 && up === null; t += 0.05) {
    H.stand(places.bridge);
    run.queue.length = 0;
    T.sim(1);
    if (H.floor(e) === 2) up = +t.toFixed(1);
  }
  const found = { state: game.state, up, at: N.round(e.pos), mode: e.mode };
  run.allCut = false;
  H.clear();
  return found;
};

const wingDoors = () => {
  const { enemies, player } = __G;
  const { V } = N;
  const failed = [];
  player.pos.copy(N.places.bow);
  for (const side of [-1, 1])
    for (const [x, z] of [[-27.5, 8.6], [-27.5, 9.5], [-27.5, 10], [-27.5, 10.5], [-27.9, 9.4], [-27.9, 10], [-27.5, 11.3], [-28.4, 11.2]])
      for (const [from, to] of [[V(-27, 5.8, side * 11.9), V(-24, 5.8, side * 2)], [V(-24, 5.8, side * 2), V(-23.5, 5.8, side * 11.9)]]) {
        N.seed(3);
        enemies.clear();
        enemies.spawn("hound", V(x, 5.8, side * z), { state: "patrol" }).damage(1e5, {});
        const hound = enemies.spawn("hound", from, { state: "patrol", passive: true });
        const through = H.run(20, () => {
          hound.lastKnown.copy(to);
          hound.mode = "investigate";
          hound.modeT = 9;
          return Math.abs(from.z) > 9 ? Math.abs(hound.pos.z) < 8 : Math.abs(hound.pos.z) > 11;
        });
        if (through === null) failed.push({ wreck: [x, side * z], from: N.round(from), at: N.round(hound.pos) });
      }
  enemies.clear();
  return failed;
};

function checkJams(r) {
  const stuck = r.filter(({ time, faults }) => time === null || faults.length);
  assert.deepEqual(stuck, [], `${stuck.length} of ${r.length} meetings on the stairs do not resolve: ${JSON.stringify(stuck)}`);
}

function checkAlerts(r) {
  const same = (floor) => Array(5).fill(floor);
  assert.deepEqual(r, { control: same(0), deck: same(1), bridge: same(2), starboard: same(2), step: ["stair 0", "stair 0"] }, "an alert names the wrong floor");
}

const escorts = () => {
  const G = __G;
  const { physics, player } = G;
  const { V, nav, places } = N;
  const solid = physics.boxes.filter((b) => !b.bulletOnly && !b.playerOnly);
  const said = [];
  const { message } = G.hud;
  G.hud.message = (text, ...rest) => (said.push(text), message.call(G.hud, text, ...rest));
  const faults = new Set();
  const at = () => T.marker("hostage").pos;
  const put = (p) => {
    player.pos.copy(p);
    player.hitPos && player.hitPos.copy(p);
    player.vel.set(0, 0, 0);
  };
  const tick = () => {
    G.enemies.clear();
    G.game.run.queue.length = 0;
    SLMissions.update(0.05);
    const p = at();
    for (const b of solid) if (b.max.y > p.y + 0.7 && b.min.y < p.y + 1.3 && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z) faults.add(`in a wall ${N.round(p)}`);
    if (Math.abs(physics.groundHeight(p.x, p.z, p.y + 0.6) - p.y) > 0.5) faults.add(`off the floor ${N.round(p)}`);
  };
  const arrive = (seconds) => {
    for (let t = 0; t < seconds; t += 0.05) {
      if (at().distanceTo(player.pos) < 3) return +t.toFixed(1);
      tick();
    }
    return null;
  };
  const lead = (to) => {
    const spot = V();
    let last = player.pos.clone();
    for (const p of nav.findPath(player.pos, to)) {
      const along = p.stair && last.stair === p.stair;
      const length = along ? Math.abs(p.s - last.s) : last.distanceTo(p);
      for (let d = 0.2; d < length; d += 0.2) {
        put(along ? p.stair.at(last.s + Math.sign(p.s - last.s) * d, spot) : spot.lerpVectors(last, p, d / length));
        tick();
      }
      last = p;
    }
    put(to);
  };
  const result = (name, move, to, seconds) => {
    faults.clear();
    move(to);
    const took = arrive(seconds);
    return { name, took, faults: [...faults].slice(0, 4), at: N.round(at()) };
  };
  T.god();
  N.seed(5);
  SLMissions.reset([{ type: "hostage", pos: [-29.5, 6.15], rot: 0, name: "Edda", where: "hold" }]);
  SLMissions.begin();
  put(V(-28.7, 0, 6.15));
  window.__hold = true;
  T.tick(28);
  window.__hold = false;
  const ground = V(-14, 0, 11.5);
  const walks = [
    ["deck", places.deck],
    ["bridge", places.bridge],
    ["starboard wing", places.starboard],
    ["quarter deck", ground],
    ["port wing", places.port],
    ["control room", places.control],
  ].map(([name, to]) => result(name, lead, to, 25));
  const jumps = [["bridge at once", places.bridge], ["down at once", places.control]].map(([name, to]) => result(name, put, to, 45));
  said.length = 0;
  const box = solid.find((b) => b.max.y > 2 && b.max.y < 3.2 && b.min.y < 0.3 && b.max.x - b.min.x > 2 && b.max.z - b.min.z > 2 && b.min.x > -18 && b.min.x < 0);
  const top = V((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  put(top);
  for (let i = 0; i < 200; i++) tick();
  const climb = { said: said.filter((text) => /climb/.test(text)).length, y: at().y };
  const after = result("after a container", put, ground, 45);
  G.hud.message = message;
  return { walks: [...walks, ...jumps, after], climb };
};

function checkEscorts({ walks, climb }) {
  for (const r of walks) assert.ok(r.took !== null && !r.faults.length, `the hostage does not follow well: ${JSON.stringify(r)}`);
  assert.deepEqual([climb.said, climb.y < 0.3], [1, true], `the hostage does not wait below a container: ${JSON.stringify(climb)}`);
}

const holdoutHelpers = () => {
  const G = __G;
  const { V, nav, seed } = N;
  const { run } = G.game;
  const O = (window.O = {
    run,
    hold(spot, yaw = 0) {
      T.god();
      G.player.pos.copy(spot);
      G.player.hitPos && G.player.hitPos.copy(spot);
      G.player.eye.copy(spot).y += 1.6;
      G.player.yaw = yaw;
      G.player.vel.set(0, 0, 0);
    },
    wave(spot) {
      seed(9);
      G.enemies.clear();
      SLBosses.clear();
      Object.assign(run, { wave: 1, waveOn: true, wavesCleared: 0, mode: "holdout" });
      run.queue.length = 0;
      O.hold(spot);
    },
    floor: (e) => (nav.stairAt(e.pos).stair ? -1 : nav.floor(e.pos)),
    gulls: () => [V(-30, 10.8, 1), V(-22, 11.2, 6.4)].map((p) => G.enemies.spawn("gull", p, { state: "patrol", variant: null })),
    rotors: (e) =>
      [-1, 1].flatMap((x) => [-1, 1].map((z) => V(x * 0.33, 0.03, z * 0.3).applyAxisAngle(V(0, 1, 0), e.yaw).add(e.pos))),
  });
};

const lostGulls = ([at, prepare]) => {
  const G = __G;
  const { V } = N;
  const { run } = O;
  const spot = V(...at);
  O.wave(spot);
  const gulls = O.gulls();
  const alive = () => gulls.filter((e) => e.alive).length;
  const keep =
    {
      boss() {
        const boss = SLBosses.spawn("mastiff", [27, 2.6], { hp: 1e6 });
        boss._update = () => {};
      },
      "searching Hound"() {
        const hound = G.enemies.spawn("hound", V(30, 0, 3), { state: "patrol", passive: true });
        return () => (hound.mode = "search");
      },
      queue() {
        run.queue.push({ type: "gull", pos: V(0, 12, 0), at: 1 / 0 });
      },
      operation() {
        run.mode = "mission";
      },
    }[prepare]?.() || (() => {});
  let left = null;
  let early = 2;
  for (let t = 0; t < 45 && left === null; t += 0.05) {
    O.hold(spot);
    keep();
    T.sim(1);
    if (t < 15) early = Math.min(early, alive());
    if (run.wavesCleared) left = +t.toFixed(1);
  }
  const result = { left, early, wavesCleared: run.wavesCleared, alive: alive(), state: G.game.state };
  O.wave(spot);
  run.waveOn = false;
  return result;
};

const visibleGull = () => {
  const G = __G;
  const { V } = N;
  const { player, physics, enemies } = G;
  const spot = V(-23, 5.8, 3);
  const [ahead, back] = [-Math.PI / 2, Math.PI / 2];
  O.wave(spot);
  enemies.spawn("gull", V(0, 12, 0), { state: "patrol", variant: null });
  O.hold(spot, ahead);
  T.sim(1);
  O.wave(spot);
  const gull = enemies.spawn("gull", V(-17, 7.6, 9), { state: "patrol", variant: null, yaw: 0 });
  const update = gull._update;
  gull._update = () => {};
  const seen = (point) => physics.lineOfSight(player.eye, point);
  const place = () => {
    for (let x = -18; x < -14; x += 0.5)
      for (let z = 9; z < 22; z += 0.05) {
        gull.pos.set(x, 7.6, z);
        gull.sensor.set(0, -0.17, 0.27).add(gull.pos);
        if (!seen(gull.sensor) && !seen(gull.pos) && O.rotors(gull).some(seen)) return N.round(gull.pos);
      }
    return null;
  };
  const at = place();
  const watch = (yaw, seconds) => {
    for (let t = 0; t < seconds; t += 0.05) {
      if (!gull.alive) return +t.toFixed(1);
      O.hold(spot, yaw);
      T.sim(1);
    }
    return null;
  };
  const facing = at && watch(ahead, 30);
  const result = { at, showing: O.rotors(gull).filter(seen).length, forward: +player.forward.x.toFixed(1), facing, away: at && watch(back, 5) };
  gull._update = update;
  O.wave(spot);
  return result;
};

const silentOnBridge = () => {
  const G = __G;
  const { V } = N;
  const { run } = O;
  const spot = V(-23, 5.8, 3);
  const attacks = [];
  G.events.on("enemy:melee", () => attacks.push("bite"));
  G.events.on("enemy:fire", ({ type }) => type === "hound" && attacks.push("shot"));
  O.wave(spot);
  const early = G.enemies.spawn("hound", V(20, 0, 0), { state: "patrol" });
  [V(30, 0, 3), V(28, 0, -3)].forEach((pos, i) => run.queue.push({ type: "hound", pos, at: run.time + 0.5 + i * 3 }));
  const up = {};
  for (let t = 0; t < 60; t += 0.05) {
    O.hold(spot);
    T.sim(1);
    for (const e of G.enemies.list) if (e.alive && O.floor(e) === 2) up[e === early ? "patrol" : `queued ${e.id}`] ??= +t.toFixed(1);
  }
  return { up, attacks: attacks.length, wavesCleared: run.wavesCleared, alive: G.enemies.aliveCount() };
};

async function holdout(browser) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
  await loadStill(page, async () => {
    await page.evaluate(() => {
      SLCampaign.state.holdoutArea = "ship";
      __G.game.start({ skipIntro: true, mode: "holdout" });
    });
    await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
  });
  await page.evaluate(helpers);
  await page.evaluate(holdoutHelpers);
  const bridge = [-24, 5.8, 5];
  const inside = await page.evaluate(lostGulls, [bridge]);
  assert.ok(inside.left !== null && inside.early === 2, `Gulls that cannot see a player on the bridge hold the wave: ${JSON.stringify(inside)}`);
  const wing = await page.evaluate(lostGulls, [[-29, 5.8, 12]]);
  assert.equal(wing.left, null, `Gulls leave a player they can see: ${JSON.stringify(wing)}`);
  for (const reason of ["boss", "searching Hound", "queue", "operation"]) {
    const kept = await page.evaluate(lostGulls, [bridge, reason]);
    assert.deepEqual(kept, { left: null, early: 2, wavesCleared: 0, alive: 2, state: "playing" }, `Gulls leave in spite of: ${reason}`);
  }
  const silent = await page.evaluate(silentOnBridge);
  assert.ok(Object.keys(silent.up).length === 3 && silent.attacks > 0 && silent.wavesCleared === 0, `a silent player on the bridge is left alone: ${JSON.stringify(silent)}`);
  const visible = await page.evaluate(visibleGull);
  assert.ok(visible.at && visible.showing && visible.forward === 1, `no place where only a rotor of the Gull shows: ${JSON.stringify(visible)}`);
  assert.equal(visible.facing, null, `a Gull in view vanishes: ${JSON.stringify(visible)}`);
  assert.ok(visible.away !== null, `a Gull behind the player stays: ${JSON.stringify(visible)}`);
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "ship-stairs",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
    await loadStill(page, async () => {
      for (const [area, op] of [["yard", "first-light"], ["island", "landfall"], ["ship", "quiet-boarding"]]) {
        await load(page, op);
        assert.deepEqual(await page.evaluate(recordPaths, PAIRS[area]), RECORDED[area], `paths in the ${area} changed`);
      }
    });
    await page.evaluate(helpers);
    checkFloors(await page.evaluate(floors));
    await page.evaluate(houndHelpers);
    checkHounds(await page.evaluate(climbs), await page.evaluate(crowds), await page.evaluate(quiet));
    assert.deepEqual(await page.evaluate(wingDoors), [], "a wreck closes a door of the bridge");
    checkAlerts(await page.evaluate(alerts));
    const pursued = await page.evaluate(pursuit);
    assert.ok(pursued.up !== null, `the pursuit does not come to a silent player on the bridge: ${JSON.stringify(pursued)}`);
    for (const ends of Object.entries(STAIR_ENDS)) checkJams(await page.evaluate(jams, ends));
    for (const r of await page.evaluate(jamWithHostage)) assert.ok(r.hostage !== null && r.hounds !== null, `Hounds and a hostage jam on the stairs: ${JSON.stringify(r)}`);
    checkEscorts(await page.evaluate(escorts));
    assert.deepEqual(errors, []);
    await page.close();
    await holdout(browser);
    return ["paths on one level are the recorded ones", "every room of the ship has a way over the stairs", "Hounds go up and down both stairs, also in a pack, past a wreck and past each other", "a wreck does not close the doors to the bridge wings", "three to six Hounds that turn back on a stair always sort themselves out, also with a hostage, a stunned or a dead one", "an alert leads to the floor of the player", "a hostage follows up and down both stairs", "a silent player on the bridge is attacked", "Gulls that lost a player on the bridge leave a Holdout wave, but not in view, with a boss, a searching Hound, a queue or in an operation"];
  },
};
