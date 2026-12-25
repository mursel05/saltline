const assert = require("assert/strict");
const { openGame } = require("../harness");

async function frames(page, k) {
  await page.evaluate((k) => T.sim(k), k);
}

async function stage(page, { dist = 12, facing = "away", crouch = false } = {}) {
  await page.evaluate(
    ({ dist, facing, crouch }) => {
      const G = __G;
      const V = G.THREE.Vector3;
      T.start("first-light", { quiet: true });
      T.god();
      G.enemies.clear();
      window.__alarms = [];
      const clear = (x, z) => G.physics.nav.isWalkable(x, z) && Math.abs(G.physics.groundHeight(x, z, 0.8)) < 0.3;
      let spot = null;
      for (let x = -30; x <= 14 && !spot; x += 2)
        for (let z = -24; z <= 22 && !spot; z += 2) {
          if (!clear(x, z)) continue;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ex = x + dx * dist;
            const ez = z + dz * dist;
            if (!clear(ex, ez)) continue;
            const a = new V(x, G.physics.groundHeight(x, z, 0.8) + 0.8, z);
            const b = new V(ex, G.physics.groundHeight(ex, ez, 0.8) + 0.8, ez);
            if (!G.physics.lineOfSight(a, b)) continue;
            spot = { x, z, ex, ez, dx, dz };
            break;
          }
        }
      if (!spot) throw new Error("no open lane for the stealth stage");
      T.tp(spot.x, spot.z);
      const toEnemy = Math.atan2(-spot.dx, -spot.dz);
      G.player.yaw = toEnemy;
      G.player.pitch = 0;
      const sign = facing === "away" ? 1 : -1;
      const e = G.enemies.spawn("hound", new V(spot.ex, G.physics.groundHeight(spot.ex, spot.ez, 0.8), spot.ez), {
        state: "patrol",
        yaw: Math.atan2(sign * spot.dx, sign * spot.dz),
        patrolRadius: 0.1,
        variant: null,
      });
      for (const other of window.__locked) other.__yaw = null;
      e.__yaw = e.yaw;
      if (!window.__locked.has(e)) {
        window.__locked.add(e);
        const update = e._update.bind(e);
        e._update = (dt) => {
          e.__yaw !== null && e.mode === "patrol" && e.alive && (e.yaw = e.__yaw);
          update(dt);
        };
      }
      dispatchEvent(new KeyboardEvent(crouch ? "keydown" : "keyup", { code: "KeyC", key: "c" }));
      window.__e = e;
      window.__spot = spot;
    },
    { dist, facing, crouch },
  );
}

const read = (page) =>
  page.evaluate(() => ({
    phase: SLStealth.phase,
    alarmed: SLStealth.alarmed,
    reporting: SLStealth.reporting,
    alarms: window.__alarms.slice(),
    mode: window.__e.mode,
    alive: window.__e.alive,
    state: SLStealth.state,
    game: __G.game.state,
    crouching: __G.player.crouching,
    queue: __G.enemies.list.filter((e) => e.alive && !e.passive).length,
  }));

async function until(page, test, max = 400) {
  for (let i = 0; i < max; i += 5) {
    const s = await read(page);
    if (test(s)) return s;
    await frames(page, 5);
  }
  return read(page);
}

module.exports = {
  name: "stealth",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    await page.evaluate(() => {
      window.__alarms = [];
      window.__locked = new Set();
      __G.events.on("stealth:alarm", (e) => window.__alarms.push(e.reason));
    });

    const supported = await page.evaluate(async () => {
      const out = {};
      for (const op of SLOperations.OPS) {
        await T.start(op.id, { quiet: true });
        out[op.id] = { phase: SLStealth.phase, patrol: __G.enemies.list.filter((e) => e.alive && !e.passive && !e.isBoss && e.mode === "patrol").length };
      }
      await __G.game.start({ skipIntro: true, mode: "holdout" });
      out.holdout = { phase: SLStealth.phase };
      return out;
    });
    for (const id of ["first-light", "storm-surge", "dockworker", "quiet-boarding", "passenger"]) {
      assert.ok(supported[id], `no op "${id}" in ${Object.keys(supported)}`);
      assert.equal(supported[id].phase, "quiet", `${id} should open quietly`);
      assert.ok(supported[id].patrol >= 2, `${id} has ${supported[id].patrol} patrols`);
    }
    assert.equal(supported["kennel-master"].phase, "off", "Kennel Master starts loud");
    assert.equal(supported["saltline-zero"].phase, "off", "Saltline Zero starts loud");
    assert.equal(supported.holdout.phase, "off", "Holdout has no stealth");
    notes.push(`quiet openers: ${Object.entries(supported).filter(([, v]) => v.phase === "quiet").map(([k]) => k).join(", ")}`);

    const closest = await page.evaluate(async () => {
      const out = {};
      for (const op of SLOperations.OPS.filter((o) => o.area === "yard" && SLStealth.supports(o))) {
        out[op.id] = Infinity;
        for (let i = 0; i < 8; i++) {
          await T.start(op.id, { quiet: true });
          const from = __G.level.playerStart.pos;
          for (const e of __G.enemies.list) if (e.alive && !e.isBoss) out[op.id] = Math.min(out[op.id], Math.hypot(e.pos.x - from.x, e.pos.z - from.z));
        }
      }
      return out;
    });
    for (const [id, dist] of Object.entries(closest)) assert.ok(dist >= 20, `${id} puts a machine ${dist.toFixed(1)} m from the start`);
    notes.push("no machine starts within 20 m of the player in the yard");

    await stage(page, { dist: 12, facing: "away" });
    await frames(page, 120);
    let s = await read(page);
    assert.equal(s.phase, "quiet", "a Hound facing away raised the alarm");
    assert.equal(s.mode, "patrol", `a Hound facing away went to ${s.mode}`);
    assert.equal(s.state, "hidden");

    await stage(page, { dist: 12, facing: "player" });
    s = await until(page, (v) => v.reporting > 0 || v.alarmed);
    assert.equal(s.reporting, 1, "a Hound looking at the player never spotted them");
    assert.equal(s.phase, "quiet", "the sighting skipped the report window");
    await frames(page, 2);
    assert.equal((await read(page)).state, "spotted");
    s = await until(page, (v) => v.alarmed);
    assert.deepEqual(s.alarms, ["sighting"]);
    s = await until(page, (v) => v.queue >= 3);
    assert.ok(s.queue >= 3, `the alarm brought ${s.queue} machines`);
    notes.push("sighting: spotted, reported, alarm, reinforcements");

    await stage(page, { dist: 12, facing: "player" });
    await until(page, (v) => v.reporting > 0);
    await page.evaluate(() => window.__e.damage(9999, window.__e.pos, new __G.THREE.Vector3(0, 0, 1), "body"));
    await frames(page, 200);
    s = await read(page);
    assert.equal(s.phase, "quiet", "killing the spotter did not cut the signal");
    assert.deepEqual(s.alarms, []);
    notes.push("killing the spotter inside the window cancels the alarm");

    await stage(page, { dist: 18, facing: "player", crouch: true });
    await frames(page, 120);
    s = await read(page);
    assert.ok(s.crouching, "the test player is not crouching");
    assert.equal(s.mode, "patrol", "a crouched player was seen at 18 m");
    await stage(page, { dist: 18, facing: "player" });
    s = await until(page, (v) => v.reporting > 0 || v.alarmed);
    assert.ok(s.reporting || s.alarmed, "a standing player was not seen at 18 m");
    notes.push("18 m: standing is seen, crouched is not");

    const shot = async (slot, dist) => {
      await stage(page, { dist, facing: "away" });
      await page.evaluate((slot) => {
        __G.weapon.switchTo(slot);
      }, slot);
      await frames(page, 70);
      return page.evaluate(() => {
        const G = __G;
        let ev = null;
        G.events.on("weapon:fire", (e) => (ev = ev || e));
        window.__fired = () => ev;
      });
    };
    const fire = async () => {
      await page.evaluate(() => {
        dispatchEvent(new KeyboardEvent("keydown", { code: "Enter", key: "Enter" }));
        T.sim(3);
        dispatchEvent(new KeyboardEvent("keyup", { code: "Enter", key: "Enter" }));
        T.sim(1);
      });
      return page.evaluate(() => {
        const e = window.__fired();
        return e && { gun: e.gun, quiet: e.quiet };
      });
    };

    await shot("rifle", 20);
    await page.evaluate(() => (__G.player.pitch = 1.2));
    let fired = await fire();
    assert.ok(fired && !fired.quiet, `rifle shot was ${JSON.stringify(fired)}`);
    await frames(page, 3);
    s = await read(page);
    assert.deepEqual(s.alarms, ["shot"], "a loud shot in earshot did not raise the alarm");

    await shot("pistol", 20);
    await page.evaluate(() => (__G.player.pitch = 1.2));
    fired = await fire();
    assert.ok(fired && fired.quiet, `PAC-4 shot was ${JSON.stringify(fired)}`);
    await frames(page, 30);
    s = await read(page);
    assert.equal(s.phase, "quiet", "a suppressed shot raised the alarm");
    assert.equal(s.mode, "patrol", "a suppressed shot was heard at 20 m");
    notes.push("rifle wakes the yard, suppressed PAC-4 does not");

    await stage(page, { dist: 12, facing: "away" });
    await page.evaluate(() => __G.events.emit("explosion", { pos: { x: 0, y: 0, z: 0 }, size: 1 }));
    s = await read(page);
    assert.deepEqual(s.alarms, ["blast"]);

    await stage(page, { dist: 10, facing: "away" });
    await frames(page, 6);
    const sneak = await page.evaluate(() => {
      const G = __G;
      const e = window.__e;
      const eye = G.player.eye || G.player.pos.clone().setY(G.player.pos.y + 1.6);
      const o = eye.clone ? eye.clone() : new G.THREE.Vector3(eye.x, eye.y, eye.z);
      const d = e.pos.clone().setY(e.pos.y + 0.6).sub(o).normalize();
      const hp = e.hp;
      const hit = G.combat.playerShot(o, d, { damage: 20 });
      return { hit: !!(hit && hit.enemy), part: hit && hit.part, took: hp - Math.max(0, e.hp) };
    });
    assert.ok(sneak.hit, "the sneak shot missed");
    assert.ok(sneak.took >= 60, `an unaware Hound took ${sneak.took} from a 20-damage shot`);
    await frames(page, 2);
    assert.equal((await read(page)).mode, "investigate");
    notes.push(`sneak shot: 20 damage hits for ${Math.round(sneak.took)}`);

    await stage(page, { dist: 12, facing: "away" });
    await page.evaluate(() => {
      const G = __G;
      const { x, z, dx, dz } = window.__spot;
      window.__e.damage(9999, window.__e.pos, new G.THREE.Vector3(0, 0, 1), "body");
      for (const other of window.__locked) other.__yaw = null;
      const at = new G.THREE.Vector3(x + dx * 5, G.physics.groundHeight(x + dx * 5, z + dz * 5, 0.8), z + dz * 5);
      T.tp(x - dx * 0.5, z - dz * 0.5);
      window.__e = G.enemies.spawn("hound", at, { state: "patrol", yaw: Math.atan2(dx, dz), patrolRadius: 0.1, variant: null });
    });
    s = await until(page, (v) => v.reporting > 0 || v.alarmed);
    assert.equal(s.reporting, 1, "a patrol walked past a wreck and said nothing");
    s = await until(page, (v) => v.alarmed);
    assert.deepEqual(s.alarms, ["body"]);
    notes.push("a patrol that sees a wreck reports it");

    const relays = await page.evaluate(() => {
      T.start("first-light", { quiet: true });
      T.god();
      const G = __G;
      const alive = () => G.enemies.list.filter((e) => e.alive && !e.passive).length;
      const before = alive();
      const total = G.game.run.relays.length;
      for (let i = 0; i < total; i++) G.game.debugCut();
      return { before, total, after: alive(), queue: G.game.run.queue.length, phase: SLStealth.phase };
    });
    assert.equal(relays.phase, "quiet");
    assert.equal(relays.queue, 0, "quiet relays still queued waves");
    assert.ok(relays.after - relays.before <= relays.total, `quiet relays brought ${relays.after - relays.before} machines`);
    notes.push(`quiet relays: ${relays.after - relays.before} investigators for ${relays.total} relays, no waves`);

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
