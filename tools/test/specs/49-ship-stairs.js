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

const helpers = () => {
  const G = __G;
  const { physics } = G;
  const V = (...a) => new G.THREE.Vector3(...a);
  window.N = {
    V,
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

const lostGulls = (at) => {
  const G = __G;
  const { V } = N;
  const { run } = G.game;
  const spot = V(...at);
  const hold = () => {
    T.god();
    G.player.pos.copy(spot);
    G.player.eye.copy(spot).y += 1.6;
    G.player.vel.set(0, 0, 0);
  };
  G.enemies.clear();
  run.queue.length = 0;
  Object.assign(run, { wave: 1, waveOn: true, wavesCleared: 0 });
  hold();
  const gulls = [V(-30, 10.8, 1), V(-22, 11.2, 6.4)].map((p) => G.enemies.spawn("gull", p, { state: "patrol", variant: null }));
  const alive = () => gulls.filter((e) => e.alive).length;
  let left = null;
  let early = 2;
  for (let t = 0; t < 45 && left === null; t += 0.05) {
    hold();
    T.sim(1);
    if (t < 15) early = Math.min(early, alive());
    if (run.wavesCleared) left = +t.toFixed(1);
  }
  const { wavesCleared } = run;
  G.enemies.clear();
  return { left, early, wavesCleared, alive: alive() };
};

async function lostGullsLeave(browser) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
  await page.evaluate(() => {
    SLCampaign.state.holdoutArea = "ship";
    __G.game.start({ skipIntro: true, mode: "holdout" });
  });
  await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
  await page.evaluate(helpers);
  const inside = await page.evaluate(lostGulls, [-24, 5.8, 5]);
  assert.ok(inside.left !== null && inside.early === 2, `Gulls that cannot see a player on the bridge hold the wave: ${JSON.stringify(inside)}`);
  const wing = await page.evaluate(lostGulls, [-29, 5.8, 12]);
  assert.equal(wing.left, null, "Gulls leave a player they can see");
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "ship-stairs",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
    for (const [area, op] of [["yard", "first-light"], ["island", "landfall"], ["ship", "quiet-boarding"]]) {
      await load(page, op);
      assert.deepEqual(await page.evaluate(recordPaths, PAIRS[area]), RECORDED[area], `paths in the ${area} changed`);
    }
    await page.evaluate(helpers);
    checkFloors(await page.evaluate(floors));
    await page.evaluate(houndHelpers);
    checkHounds(await page.evaluate(climbs), await page.evaluate(crowds), await page.evaluate(quiet));
    checkEscorts(await page.evaluate(escorts));
    assert.deepEqual(errors, []);
    await page.close();
    await lostGullsLeave(browser);
    return ["paths on one level are the recorded ones", "every room of the ship has a way over the stairs", "Hounds go up and down both stairs, also in a pack, past a wreck and past each other", "a hostage follows up and down both stairs", "Gulls that lost a player on the bridge do not hold a Holdout wave"];
  },
};
