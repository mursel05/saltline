const assert = require("assert/strict");
const { openGame } = require("../harness");
const { island, installIsland, installFight, seedRandom } = require("./43-stevedore-fight");

const SEEDS = ["11", "202", "3003"];
const viewport = { width: 480, height: 270 };

function installRepair() {
  const G = __G;
  const P = G.player;
  const V = S.V;
  for (const name of ["enemy:repair", "enemy:repaired", "enemy:killed"])
    G.events.on(name, (ev) => S.log.push({ name, t: G.time.t, id: ev.enemy.id, by: ev.by && ev.by.id }));
  S.of = (name, e) => S.log.filter((l) => l.name === name && (!e || l.id === e.id));
  S.hit = (e, amount = 1e4, part = "body", cause) => e.damage(amount, e.pos.clone(), new V(0, 0, -1), part, cause);
  S.mech = (x, z, more = {}) => S.rifle(x, z, { role: "mechanic", ...more });
  S.field = () => S.begin(-13, -20);
  S.patientAndMechanic = (more) => {
    S.field();
    const r = S.rifle(-13, -8);
    const m = S.mech(-13, -4, more);
    return { r, m };
  };
  S.kneeling = (m, seconds = 12) => S.run(seconds, () => m.es === "repair");
  S.lens = (e) => [e.lens.color.r, e.lens.color.g, e.lens.color.b];
  S.light = (e) => Math.max(...S.lens(e));
  S.head = (e) => e.body.bones.head.getWorldPosition(new V()).y - e.pos.y;
  S.far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  S.wreck = (e) => G.enemies.debug.wrecks.includes(e);
}

async function open(browser, params) {
  const opened = await island(browser, params);
  await opened.page.evaluate(installFight);
  await opened.page.evaluate(installRepair);
  return opened;
}

async function close({ page, errors }) {
  assert.deepEqual(errors, []);
  await page.close();
}

async function putsItBackUp(opened, notes) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const { r, m } = S.patientAndMechanic();
    S.hit(r, 45, "leg");
    S.hit(r, 40, "arm");
    let sparks = 0;
    const real = G.fx.sparks;
    G.fx.sparks = (...args) => {
      args[2] > 0 && m.es === "repair" && sparks++;
      return real.apply(G.fx, args);
    };
    const stats = G.combat.stats.kills;
    S.hit(r);
    const died = G.time.t;
    const out = { fallen: r.fallen && r.fallen.left, wreck: S.wreck(r), dim: [], tended: [], reach: 0, acts: new Set(), mechGun: false };
    S.run(14, () => {
      if (r.alive) return true;
      if (m.es === "repair") {
        out.tended.push(S.light(r));
        out.acts.add(m.state.act);
        out.reach = Math.max(out.reach, S.far(m.pos, r.body.bones.chest.getWorldPosition(new S.V())));
      } else out.dim.push(S.light(r));
    });
    G.fx.sparks = real;
    out.acts = [...out.acts];
    out.sparks = sparks;
    const ticks = S.of("enemy:repair", r);
    const up = S.of("enemy:repaired", r);
    out.events = [ticks.length, up.length, up[0] && up[0].by === m.id];
    out.took = up[0] && up[0].t - ticks[0].t;
    out.after = up[0] && up[0].t - died;
    out.state = [r.alive, r.hp, r.armOff, r.legOff, r.armHurt, r.legHurt, r.beyondRepair, r.fallen, r.mood, G.enemies.aliveCount(), S.wreck(r)];
    const heads = [S.head(r)];
    let standing = null;
    const rose = G.time.t;
    S.run(2.5, () => {
      heads.push(S.head(r));
      if (standing === null && S.head(r) > 1.3) standing = G.time.t - rose;
    });
    out.heads = [heads[0], Math.max(...heads.slice(1).map((h, i) => Math.abs(h - heads[i]))), heads[heads.length - 1]];
    out.standing = standing;
    out.gun = r.body.bones.gun.scale.x;
    S.run(4);
    out.yellow = [r.mood, S.lens(r)];
    S.log.length = 0;
    S.hit(r);
    out.second = [r.fallen, r.beyondRepair, S.wreck(r), S.light(r) < 0.05];
    S.run(8);
    out.never = [r.alive, S.of("enemy:repair").length, S.of("enemy:killed").length];
    out.kills = G.combat.stats.kills - stats;
    return out;
  });
  assert.equal(got.fallen, 15);
  assert.equal(got.wreck, false, "a robot that can be repaired is already a wreck");
  assert.ok(Math.min(...got.dim) < Math.max(...got.dim) * 0.5 && Math.max(...got.dim) < 0.8, `no dim blink: ${Math.min(...got.dim)} to ${Math.max(...got.dim)}`);
  assert.ok(Math.max(...got.tended) > Math.max(...got.dim) * 2 && Math.min(...got.tended) < Math.max(...got.tended) * 0.5, "the light does not flicker back on");
  assert.deepEqual(got.acts, ["repair"]);
  assert.ok(got.reach > 0 && got.reach <= 1.7, `it kneels ${got.reach} m from the chest`);
  assert.ok(got.sparks >= 8, `${got.sparks} bursts of sparks`);
  assert.ok(got.events[0] >= 6 && got.events[1] === 1 && got.events[2], JSON.stringify(got.events));
  assert.ok(got.took >= 3.9 && got.took <= 4.15, `the repair took ${got.took} s`);
  assert.ok(got.after < 15);
  assert.deepEqual(got.state, [true, 50, false, false, 0, 0, false, null, "repaired", 2, false]);
  const [first, step, last] = got.heads;
  assert.ok(first < 0.6 && step < 0.25 && last > 1.3, `it does not get up from where it lies: head from ${first}, steps of ${step}, ends at ${last}`);
  assert.ok(got.standing >= 0.4 && got.standing <= 1.6, `standing after ${got.standing} s`);
  assert.ok(got.gun > 0.99);
  assert.equal(got.yellow[0], "repaired");
  assert.ok(got.yellow[1][1] > got.yellow[1][0] * 0.2 && got.yellow[1][2] < 0.1, `the light is not yellow: ${got.yellow[1]}`);
  assert.deepEqual(got.second, [null, true, true, true]);
  assert.deepEqual(got.never, [false, 0, 1]);
  assert.equal(got.kills, 2);
  notes.push(`repaired after ${got.took.toFixed(2)} s at half health, once; up in ${got.standing.toFixed(2)} s`);
}

async function leavesSomeDown(opened, notes) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const out = {};
    const ways = {
      head: (r) => S.hit(r, 1e4, "weak"),
      blast: (r) => G.combat.explode(r.pos.clone().setY(r.pos.y + 0.3), 2, 500, "frag"),
    };
    for (const [name, kill] of Object.entries(ways)) {
      S.field();
      const r = S.rifle(-13, -8);
      const m = S.mech(-13, -2);
      kill(r);
      const at = [r.alive, r.fallen, r.beyondRepair, m.alive];
      S.run(8);
      out[name] = [...at, r.alive, S.of("enemy:repair").length];
    }
    for (const [name, wait] of [["inTime", 8], ["tooShort", 12], ["expired", 15.2]]) {
      S.field();
      const r = S.rifle(-13, -8);
      S.hit(r);
      S.run(wait);
      const before = [r.fallen && Math.round(r.fallen.left), S.wreck(r)];
      S.mech(-13, -5);
      S.run(8);
      out[name] = [...before, r.alive, r.fallen && Math.round(r.fallen.left), S.of("enemy:repair").length > 0];
    }
    return out;
  });
  assert.deepEqual(got.head, [false, null, true, true, false, 0]);
  assert.deepEqual(got.blast, [false, null, true, true, false, 0]);
  assert.deepEqual(got.inTime.slice(0, 3), [7, false, true]);
  assert.deepEqual(got.tooShort, [3, false, false, null, false]);
  assert.deepEqual(got.expired, [null, true, false, null, false]);
  notes.push("never after a head or blast kill, too late, or twice");
}

async function startsAgainWhenStopped(opened, notes) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const out = {};
    const at3 = (act) => {
      const { r, m } = S.patientAndMechanic();
      S.hit(r);
      const reached = S.kneeling(m);
      S.run(3);
      const stopped = G.time.t;
      act(r, m);
      S.log.length = 0;
      return { r, m, reached, stopped };
    };
    {
      const { r, m, reached } = at3((r, m) => S.hit(m, 1e4, "weak"));
      S.run(0.5);
      const lights = [];
      S.run(2, () => void lights.push(S.light(r)));
      const still = [r.alive, !!r.fallen, Math.max(...lights) < 0.8, S.of("enemy:repaired").length];
      const next = S.mech(-13, -5);
      S.kneeling(next);
      const began = G.time.t;
      S.run(6, () => r.alive);
      out.killed = { reached, still, took: G.time.t - began, up: r.alive };
    }
    {
      const { r, m, reached, stopped } = at3((r, m) => G.enemies.stun(m, 2));
      let lit = 0;
      S.run(1.8, () => void (lit = Math.max(lit, S.light(r))));
      const during = [r.alive, lit < 0.8];
      S.run(9, () => r.alive);
      out.stunned = { reached, during, took: G.time.t - stopped, up: r.alive };
    }
    {
      const { r, m, reached } = at3((r) => G.enemies.debug.ctx.retire(r));
      S.run(1);
      out.gone = [reached, m.es !== "repair", m.patient, m.state.act, r.active, S.of("enemy:repaired").length];
    }
    return out;
  });
  assert.deepEqual([got.killed.reached, got.killed.still, got.killed.up], [true, [false, true, true, 0], true], JSON.stringify(got));
  assert.ok(got.killed.took >= 3.9, `a new Mechanic needs only ${got.killed.took} s`);
  assert.deepEqual([got.stunned.reached, got.stunned.during, got.stunned.up], [true, [false, true], true]);
  assert.ok(got.stunned.took >= 5.9, `up ${got.stunned.took} s after the stun started`);
  assert.deepEqual(got.gone, [true, true, null, null, false, 0]);
  notes.push("killing, stunning or losing the patient stops it, and the next repair starts from nothing");
}

async function takesOneEach(opened) {
  const got = await opened.page.evaluate(() => {
    const out = {};
    const run = (bodies) => {
      S.field();
      const down = Array.from({ length: bodies }, (_, i) => S.rifle(-16 + i * 6, -8));
      const two = [S.mech(-15, -4), S.mech(-11, -4)];
      down.forEach((r) => S.hit(r));
      let shared = 0;
      let most = 0;
      S.run(14, () => {
        const busy = two.filter((m) => m.es === "repair");
        most = Math.max(most, busy.length);
        busy.length === 2 && busy[0].patient === busy[1].patient && shared++;
      });
      return [down.filter((r) => r.alive).length, S.of("enemy:repaired").length, shared, most];
    };
    out.one = run(1);
    out.two = run(2);
    return out;
  });
  assert.deepEqual(got, { one: [1, 1, 0, 1], two: [2, 2, 0, 2] });
}

async function keepsItsPatient(opened) {
  const got = await opened.page.evaluate(() => {
    const { r, m } = S.patientAndMechanic();
    S.hit(r);
    m.lost = true;
    m.planT = 0.5;
    S.run(0.2);
    return [m.patient === r, m.skipId];
  });
  assert.deepEqual(got, [true, 0], "a path that failed to somewhere else made it give the patient up");
}

async function sparesThemTheirTime(opened, notes) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const ctx = G.enemies.debug.ctx;
    const out = {};
    S.field();
    const r = S.rifle(-13, -8);
    S.hit(r);
    const hounds = Array.from({ length: 8 }, (_, i) => G.enemies.spawn("hound", S.ground(-25 + i * 2, -8), { passive: true }));
    hounds.forEach((h) => h.damage(1e4, h.pos.clone(), new S.V(0, 0, -1), "body"));
    out.wrecks = [G.enemies.debug.wrecks.length, S.wreck(r)];
    S.run(14);
    out.late = [r.active, r.sink, !!r.fallen];
    S.run(1.2);
    out.done = [r.fallen, S.wreck(r), r.beyondRepair];

    S.field();
    const eight = S.eight();
    for (const i of [2, 0, 5]) {
      S.hit(eight[i]);
      S.run(0.5);
    }
    const first = S.rifle(-13, -8);
    const second = S.rifle(-13, -8);
    out.order = [first === eight[2], second === eight[0], first.alive, first.fallen, first.repaired];
    S.hit(eight[6], 1e4, "weak");
    out.wreckFirst = S.rifle(-13, -8) === eight[6] && !!eight[5].fallen;
    out.third = S.rifle(-13, -8) === eight[5];
    out.full = [S.rifle(-13, -8), ctx.list.filter((e) => e.type === "stevedore").length];
    return out;
  });
  assert.deepEqual(got.wrecks, [5, false]);
  assert.deepEqual(got.late, [true, 0, true], "a robot that could still be repaired was given up");
  assert.deepEqual(got.done, [null, true, true]);
  assert.deepEqual(got.order, [true, true, true, null, false]);
  assert.deepEqual([got.wreckFirst, got.third, got.full], [true, true, [null, 8]]);
  notes.push("Hound wrecks and a full pool leave a robot its 15 s; then the oldest goes first");
}

async function neverDoublesARole(opened) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const op = SLOperations.current;
    const mods = op.mods;
    op.mods = { roles: { mechanic: 0, foreman: 1 } };
    const out = {};
    S.field();
    const f = S.rifle(-13, -8, { role: "foreman" });
    S.mech(-13, 2, { passive: true });
    out.alive = SLStevedores.assignRole({}).role;
    S.hit(f);
    out.gone = [f.alive, f.fallen, f.beyondRepair, S.wreck(f)];
    out.next = SLStevedores.assignRole({}).role;
    op.mods = mods;
    return out;
  });
  assert.deepEqual(got, { alive: "rifleman", gone: [false, null, true, true], next: "foreman" });
}

async function waitsForTheAlarm(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { step: "1" }, viewport });
  await page.evaluate(installIsland);
  await page.evaluate(installFight);
  await page.evaluate(installRepair);
  const got = await page.evaluate(async () => {
    const G = __G;
    const P = G.player;
    await T.start("first-light", { quiet: true });
    T.sim(5, 1 / 60);
    T.god();
    S.clear();
    S.log.length = 0;
    SLStealth.begin(true);
    S.findSpot();
    S.stand();
    const put = (ahead, role) => G.enemies.spawn("stevedore", S.at(ahead), { yaw: S.spot.yaw + Math.PI, role });
    const r = put(6, "rifleman");
    r.passive = true;
    S.hit(r);
    const m = put(8, "mechanic");
    m.passive = true;
    S.run(0.2);
    m.passive = false;
    m.yaw = S.spot.yaw + Math.PI;
    S.run(1.5, () => void (m.mode = "patrol"));
    m.mode = "patrol";
    const out = { unaware: [SLStealth.quiet, m.mode, S.of("enemy:repair").length] };
    m.mode = "investigate";
    m.modeT = 10;
    S.run(1.5);
    out.curious = [SLStealth.quiet, S.of("enemy:repair").length];
    SLStealth.settle();
    m.mode = "investigate";
    m.modeT = 10;
    out.loud = S.run(9, () => r.alive);
    return out;
  });
  assert.deepEqual(got, { unaware: [true, "patrol", 0], curious: [true, 0], loud: true });
  assert.deepEqual(errors, []);
  notes.push("in the quiet part nobody is repaired");
  await page.close();
}

async function countElimKills() {
  const G = __G;
  S.findSpot();
  const op = SLOperations.OPS.find((o) => o.id === "first-light");
  const tasks = op.tasks;
  await T.start("first-light", { quiet: true });
  T.sim(5, 1 / 60);
  T.god();
  S.findSpot();
  op.tasks = [{ type: "elim", pos: [S.spot.x, S.spot.z], radius: 8, reveal: 0, enemies: { stevedore: 2 } }];
  await T.start("first-light", { quiet: true });
  T.sim(5, 1 / 60);
  T.god();
  S.stand();
  SLStealth.settle();
  S.log.length = 0;
  const [a, b] = G.enemies.list.filter((e) => e.type === "stevedore");
  for (const e of G.enemies.list) if (e !== a && e !== b) e.passive = true;
  a.pos.copy(S.at(3));
  b.pos.copy(S.at(6));
  a.passive = b.passive = true;
  const m = S.mech(S.spot.x + 2, S.spot.z + 2);
  const awake = () => void ((m.mode = "investigate"), (m.modeT = 10));
  awake();
  const read = () => [((SLMissions.text || "").match(/\d\/\d/) || ["done"])[0], SLMissions.markers().filter((x) => x.id.startsWith("elim")).length];
  const seen = new Set();
  const watch = (seconds, until) =>
    S.run(seconds, () => {
      awake();
      seen.add(read().join(" "));
      return until && until();
    });
  S.run(0.3);
  const out = { start: read() };
  S.hit(a);
  watch(12, () => a.alive);
  watch(1.5);
  out.repaired = a.alive;
  out.steady = [...seen];
  S.hit(a);
  S.run(0.2);
  out.again = read();
  seen.clear();
  S.hit(b);
  out.knelt = S.run(12, () => (awake(), m.es === "repair"));
  watch(2);
  out.during = [[...seen], SLMissions.current.isDone(), !!b.fallen];
  S.hit(m);
  S.run(0.2);
  out.noMechanic = [read(), b.fallen, b.beyondRepair];
  op.tasks = tasks;
  return out;
}
async function countsInElim(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { step: "1", unlockall: "1", eseed: "11" }, viewport });
  await page.evaluate(installIsland);
  await page.evaluate(installFight);
  await page.evaluate(installRepair);
  await page.evaluate(seedRandom);
  const got = await page.evaluate(countElimKills);
  const said = JSON.stringify(got);
  assert.deepEqual(got.start, ["0/2", 2], said);
  assert.equal(got.repaired, true, `not repaired in time: ${said}`);
  assert.deepEqual(got.steady, ["0/2 2"], `the counter or the markers flickered: ${said}`);
  assert.deepEqual(got.again, ["1/2", 1], said);
  assert.equal(got.knelt, true, `the Mechanic never knelt: ${said}`);
  assert.deepEqual(got.during, [["1/2 1"], false, true], said);
  assert.deepEqual(got.noMechanic, [["done", 0], null, true], said);
  assert.deepEqual(errors, []);
  notes.push("elim counts a repaired and killed robot once, and at once when no Mechanic is left");
  await page.close();
}
async function leavesNothingBehind(opened) {
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    const left = () =>
      G.enemies.debug.stevedores.filter((e) => e.alive || e.active || e.fallen || e.healer || e.patient || e.rising > 0).length;
    const busy = () => {
      const { r, m } = S.patientAndMechanic();
      S.hit(r);
      S.kneeling(m);
      S.run(1);
      return { r, m };
    };
    const out = {};
    busy();
    G.enemies.clear();
    out.clear = left();
    busy();
    G.events.emit("game:state", { state: "title" });
    out.title = left();
    const { r, m } = busy();
    S.run(6, () => r.alive);
    out.rising = r.rising > 0;
    await S.walk();
    out.restart = left();
    S.stand();
    S.field();
    const again = G.enemies.debug.stevedores.map(() => S.rifle(-13, -8));
    out.fresh = again.filter((e) => e.fallen || e.healer || e.patient || e.repaired || e.rising > 0 || e.hp !== 100 || e.mood !== "patrol").length;
    return out;
  });
  assert.deepEqual(got, { clear: 0, title: 0, rising: true, restart: 0, fresh: 0 });
}

async function dropsNoSecondPickup(opened) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const { r, m } = S.patientAndMechanic();
    const drops = () => G.scene.getObjectByName("pickups").children.length;
    const random = Math.random;
    SLPickups.clear();
    Math.random = () => 0;
    S.hit(r);
    const first = drops();
    Math.random = random;
    S.run(12, () => r.alive);
    S.run(2);
    Math.random = () => 0;
    const before = drops();
    S.hit(r);
    const second = drops() - before;
    Math.random = random;
    return [first, second, m.alive];
  });
  assert.deepEqual(got, [1, 0, true]);
}

async function keepsBehindTheOthers(opened, notes, seed) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const P = G.player;
    S.field();
    const front = [S.rifle(-17, -6), S.rifle(-9, -6)];
    const m = S.mech(-13, -10);
    const out = { samples: 0, shielded: 0, shot: 0, turns: 0 };
    S.run(30, (i) => {
      P.health = P.maxHealth;
      (m.hasToken || m.es === "warn" || m.es === "burst" || SLStevedores.flanker === m) && out.turns++;
      if (i < 240 || i % 6) return;
      out.samples++;
      const dx = m.pos.x - P.pos.x;
      const dz = m.pos.z - P.pos.z;
      const far = Math.hypot(dx, dz);
      front.some((o) => {
        const x = o.pos.x - P.pos.x;
        const z = o.pos.z - P.pos.z;
        const along = (x * dx + z * dz) / far;
        return along > 0 && along < far - 0.5 && Math.abs(x * dz - z * dx) / far < 2;
      }) && out.shielded++;
    });
    out.shot = S.log.filter((l) => l.id === m.id && (l.name === "enemy:fire" || l.name === "enemy:telegraph")).length;
    front.forEach((e) => S.hit(e, 1e4, "weak"));
    S.field();
    const alone = S.mech(-13, -10);
    S.engage(alone);
    const start = S.far(alone.pos, P.pos);
    S.run(12, () => void (P.health = P.maxHealth));
    out.alone = [start, S.far(alone.pos, P.pos), S.seen(alone), alone.mode];
    return out;
  });
  const share = got.shielded / got.samples;
  assert.ok(share >= 0.6, `seed ${seed}: another robot is in front ${Math.round(share * 100)}% of the time`);
  assert.deepEqual([got.shot, got.turns], [0, 0]);
  const [from, to, seen] = got.alone;
  assert.ok(to >= from + 4, `seed ${seed}: alone it does not get away, ${from.toFixed(1)} to ${to.toFixed(1)} m, seen ${seen}`);
  notes.push(`seed ${seed}: behind another ${Math.round(share * 100)}% of the time, alone from ${from.toFixed(0)} to ${to.toFixed(0)} m${seen ? "" : " and out of sight"}`);
}

async function neverHidesNearer(opened, notes) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const real = G.physics.lineOfSight;
    const spots = G.level.coverPoints;
    const out = {};
    for (const [name, x, z, lure] of [["near", -13, -3, -9], ["far", -20, 4, 0]]) {
      S.field();
      const m = S.mech(x, z);
      G.level.coverPoints = [S.ground(x, lure)];
      G.physics.lineOfSight = (a, b) => b !== m.probe;
      S.engage(m);
      m.pos.copy(S.ground(x, z));
      m.path = null;
      m.hasRefuge = m.fleeing = false;
      m.refugeAt = m.fleeAt = 0;
      const from = S.far(m.pos, P.pos);
      const engaged = m.mode === "engage";
      const open = G.physics.nav.isWalkable(x, lure) && G.physics.nav.clearLine(m.pos, G.level.coverPoints[0]);
      let closest = from;
      S.run(8, () => {
        P.health = P.maxHealth;
        closest = Math.min(closest, S.far(m.pos, P.pos));
      });
      out[name] = { engaged, open, from, closest, lure: S.far(G.level.coverPoints[0], P.pos) };
      G.physics.lineOfSight = real;
      G.level.coverPoints = spots;
    }
    return out;
  });
  for (const [name, { engaged, open, from, closest, lure }] of Object.entries(got)) {
    assert.ok(open, `${name}: the cover cannot be walked to`);
    assert.ok(engaged, `${name}: it never saw the player`);
    assert.ok(lure < from - 2, `${name}: the only cover is not nearer to the player`);
    assert.ok(closest >= from - 0.5, `${name}: it goes to a spot nearer to the player, ${from.toFixed(1)} to ${closest.toFixed(1)} m`);
  }
  notes.push("it never goes to cover nearer to the player");
}

async function mechanicsDoNotCoverEachOther(opened, notes) {
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const P = G.player;
    S.field();
    const pair = [S.mech(-13, -10), S.mech(-11, -8)];
    S.engage(pair[0]);
    S.engage(pair[1]);
    const from = pair.map((m) => S.far(m.pos, P.pos));
    let guarded = 0;
    S.run(12, () => {
      P.health = P.maxHealth;
      guarded += pair.filter((m) => m.guard).length;
    });
    return { from, to: pair.map((m) => S.far(m.pos, P.pos)), guarded };
  });
  assert.equal(got.guarded, 0, "a Mechanic takes the other one as cover");
  got.to.forEach((to, i) => assert.ok(to >= got.from[i] + 4, `of two alone, one stays at ${to.toFixed(1)} m from ${got.from[i].toFixed(1)}`));
  notes.push("two Mechanics alone both get away");
}

async function survivesALongFight(opened, notes) {
  await opened.page.evaluate(seedRandom);
  const got = await opened.page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const { ctx } = G.enemies.debug;
    const { nav } = G.physics;
    const find = nav.findPath;
    const wanted = { rifleman: 5, mechanic: 2, foreman: 1 };
    const robots = () => G.enemies.list.filter((e) => e.type === "stevedore");
    const standing = (role) => robots().filter((e) => e.alive && e.role === role);
    let searches = 0;
    nav.findPath = (from, to) => {
      robots().some((e) => e.pos === from) && searches++;
      return find.call(nav, from, to);
    };
    S.field();
    G.game.setDifficulty("brutal");
    Object.assign(G.enemies.TUNE, { tokenGap: 0, maxTokens: 8, maxTokensCrowd: 8 });
    let spawned = 0;
    const enter = (role) => {
      const i = spawned++ % 8;
      return S.rifle(-27 + i * 4, i % 2 ? -5 : 5, { role });
    };
    for (const [role, count] of Object.entries(wanted)) for (let i = 0; i < count; i++) enter(role);
    G.enemies.spawn("hound", S.ground(-20, -8), { state: "alert", target: P.pos });
    G.enemies.spawn("gull", S.ground(-6, -8).setY(5), { state: "alert", target: P.pos });
    S.log.length = 0;
    const places = [[-13, -20], [-20, -14], [-6, -18], [-13, -12]].filter(([x, z]) => nav.isWalkable(x, z));
    const out = { places: places.length, broken: [], kills: 0, back: 0, guns: 0, tokens: 0, kneeling: 0 };
    const down = Object.fromEntries(Object.keys(wanted).map((role) => [role, []]));
    const say = (what) => out.broken.length < 8 && out.broken.push(`${what} at ${G.time.t.toFixed(2)}`);
    const up = () => robots().filter((e) => e.alive && (e.es === "warn" || e.es === "burst")).length;
    const held = () => G.enemies.list.filter((e) => e.hasToken).length;
    const healing = () => robots().filter((e) => e.patient);
    S.run(75, (tick) => {
      P.health = P.maxHealth;
      const guns = up();
      out.guns = Math.max(out.guns, guns);
      out.tokens = Math.max(out.tokens, ctx.tokens);
      guns > 3 && say(`${guns} guns up`);
      ctx.tokens !== held() && say(`${ctx.tokens} turns taken, ${held()} held`);
      const busy = healing();
      new Set(busy.map((m) => m.patient)).size !== busy.length && say("two healers for one");
      busy.some((m) => m.patient.id !== m.patientId) && say("a stale patient");
      out.kneeling += busy.filter((m) => m.es === "repair").length ? 1 : 0;
      searches > 1 && say(`${searches} path searches`);
      searches = 0;
      if (tick % 270 === 269) {
        const [x, z] = places[(tick / 270) % places.length | 0];
        P.pos.set(x, G.physics.groundHeight(x, z, 6), z);
        P.hitPos && P.hitPos.copy(P.pos);
      }
      if (tick % 90 === 89) {
        const alive = robots().filter((e) => e.alive);
        const victim = alive[(out.kills * 5 + 2) % alive.length];
        if (victim) {
          S.hit(victim, 1e4, out.kills % 4 === 3 ? "weak" : "body");
          down[victim.role].push(G.time.t);
          out.kills++;
        }
      }
      for (const [role, count] of Object.entries(wanted)) {
        if (standing(role).length >= count || !down[role].length || G.time.t - down[role][0] < 8) continue;
        down[role].shift();
        enter(role) && out.back++;
      }
    });
    out.repairs = S.of("enemy:repaired").length;
    G.enemies.clear();
    const left = () => [up(), ctx.tokens, held(), healing().length, robots().filter((e) => e.healer).length, robots().filter((e) => e.alive).length];
    out.cleared = left();
    searches = 0;
    S.run(2);
    out.after = [...left(), searches];
    nav.findPath = find;
    return out;
  });
  const said = JSON.stringify(got);
  assert.deepEqual(got.broken, [], said);
  assert.deepEqual(got.cleared, [0, 0, 0, 0, 0, 0], said);
  assert.deepEqual(got.after, [0, 0, 0, 0, 0, 0, 0], said);
  assert.ok(got.places >= 2 && got.kills >= 18 && got.back >= 8 && got.repairs >= 2 && got.guns === 3 && got.tokens >= 3, `the fight is too quiet: ${said}`);
  notes.push(`75 s of mixed fighting: ${got.kills} down, ${got.repairs} repaired, ${got.back} replaced, at most ${got.guns} guns up`);
}

async function forgetsTheOldArea(browser) {
  const { page, errors } = await openGame(browser, { build: "source", params: { step: "1", unlockall: "1" }, viewport });
  await page.evaluate(installIsland);
  await page.evaluate(installFight);
  await page.evaluate(async () => {
    const G = __G;
    await T.start("first-light");
    T.god();
    S.clear();
    S.findSpot();
    S.stand();
    const robots = [8, 10, 12].map((ahead) => G.enemies.spawn("stevedore", S.at(ahead), { role: "rifleman", state: "alert", target: G.player.pos, yaw: S.spot.yaw + Math.PI }));
    S.run(12, () => void (G.player.health = G.player.maxHealth));
    window.__old = G.level;
    window.__fought = robots.some((e) => e.hasPost);
    await T.start(SLOperations.OPS.find((op) => op.area === "ship").id);
  });
  const session = await page.context().newCDPSession(page);
  const properties = async (objectId) => session.send("Runtime.getProperties", { objectId, ownProperties: true });
  const { result } = await session.send("Runtime.evaluate", { expression: "SLStevedores.reset" });
  const scopes = (await properties(result.objectId)).internalProperties.find((p) => p.name === "[[Scopes]]");
  const closure = (await properties(scopes.value.objectId)).result.find((p) => p.value && /^Closure/.test(p.value.description));
  const held = (await properties(closure.value.objectId)).result;
  const named = Object.fromEntries(held.map((p) => [p.name, p.value]));
  for (const name of ["squad", "squadLevel", "flanker", "stillSince"]) assert.equal(named[name].subtype, "null", `${name} is kept after the area swap`);
  for (const { name, value } of held) {
    if (!value.objectId) continue;
    const old = await session.send("Runtime.callFunctionOn", { objectId: value.objectId, functionDeclaration: "function () { return this === window.__old; }", returnByValue: true });
    assert.equal(old.result.value, false, `${name} is the old level`);
  }
  await session.detach();
  assert.deepEqual(await page.evaluate(() => [window.__fought, __G.level !== window.__old, SLAreas.current]), [true, true, "ship"]);
  await close({ page, errors });
}

async function isHeard(browser) {
  const opened = await open(browser, { noaudio: "" });
  const got = await opened.page.evaluate(() => {
    const names = ["robot_repair", "robot_up"];
    const made = names.map((name) => {
      const sound = K6(name, 0);
      return !!sound && sound.ch[0].some((v) => Math.abs(v) > 0.2) && sound.ch[0].every(Number.isFinite);
    });
    const asked = Object.fromEntries(names.map((name) => [name, 0]));
    for (const name of names) {
      const sound = Ir[name];
      Object.defineProperty(Ir, name, { get: () => (asked[name]++, sound), configurable: true });
    }
    const { r } = S.patientAndMechanic();
    S.hit(r);
    S.run(14, () => r.alive);
    return { made, asked };
  });
  assert.deepEqual(got.made, [true, true]);
  for (const [name, times] of Object.entries(got.asked)) assert.ok(times > 0, `${name} is never played`);
  await close(opened);
}

module.exports = {
  name: "stevedore-repair",
  async run(browser) {
    const notes = [];
    const opened = await open(browser);
    for (const test of [putsItBackUp, leavesSomeDown, startsAgainWhenStopped, takesOneEach, keepsItsPatient, sparesThemTheirTime, neverDoublesARole, leavesNothingBehind, dropsNoSecondPickup]) await test(opened, notes);
    await close(opened);
    for (const eseed of SEEDS) {
      const seeded = await open(browser, { eseed });
      await putsItBackUp(seeded, []);
      await startsAgainWhenStopped(seeded, []);
      await keepsBehindTheOthers(seeded, notes, eseed);
      await neverHidesNearer(seeded, []);
      await mechanicsDoNotCoverEachOther(seeded, []);
      eseed === SEEDS[0] && (await survivesALongFight(seeded, notes));
      await close(seeded);
    }
    await waitsForTheAlarm(browser, notes);
    await countsInElim(browser, notes);
    await forgetsTheOldArea(browser);
    await isHeard(browser);
    return notes;
  },
};
