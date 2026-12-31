const assert = require("assert/strict");
const { openGame } = require("../harness");

async function begin(page, id, clear = true) {
  await page.evaluate((id) => T.start(id), id);
  await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
  await page.evaluate((clear) => {
    T.god();
    clear && __G.enemies.clear();
  }, clear);
}

async function printsHounds(page) {
  for (const id of ["kennel-master", "bad-cargo"]) {
    await begin(page, id);
    const r = await page.evaluate(() => {
      const heard = V.listen();
      const task = SLMissions.current;
      const [dock] = task.sites;
      T.tp(dock.door[0], dock.door[1]);
      T.tick(Math.ceil(dock.spawnT / 0.1) + 2);
      const [{ e }] = dock.out;
      return { heard: heard.stop(), type: e.type, away: Math.hypot(e.pos.x - dock.door[0], e.pos.z - dock.door[1]), text: SLMissions.text };
    });
    assert.equal(r.type, "hound", id);
    assert.ok(r.heard.includes("A dock printed a Hound"), `${id}: ${r.heard}`);
    assert.match(r.text, /^Destroy the kennel docks/);
    assert.ok(r.away < 1.5, `${id}: the Hound appears ${r.away} m from the door`);
  }
}

async function printsRiflemen(page) {
  await page.evaluate(() => V.play([{ type: "nests", kind: "stevedore", sites: [[9, -8, 0], [21, -8, 0]], every: 2, maxOut: 1 }]));
  const r = await page.evaluate(() => {
    const G = __G;
    const task = SLMissions.current;
    const listen = V.listen();
    task.start();
    const out = { heard: listen.stop(), text: SLMissions.text, walks: [], most: [0, 0] };
    T.place(15, 0, 5);
    T.god();
    const walks = new Map();
    for (let i = 0; i < 240; i++) {
      T.sim(1);
      T.god();
      task.sites.forEach((s, k) => {
        out.most[k] = Math.max(out.most[k], s.out.length);
        for (const { e } of s.out) {
          walks.has(e) || walks.set(e, { k, role: e.role, type: e.type, ahead: Math.cos(e.yaw), first: null, wide: 0, far: 0 });
          const w = walks.get(e);
          const [side, front] = [Math.abs(e.pos.x - s.pos.x), e.pos.z - s.pos.z];
          w.first ??= [side, front];
          if (front < 1.1 && w.far < 1.1) w.wide = Math.max(w.wide, side);
          w.far = Math.max(w.far, front);
        }
      });
    }
    out.walks = [...walks.values()];
    out.alive = G.enemies.list.filter((e) => e.alive && e.type === "stevedore").length;
    out.said = listen.stop();
    const [first] = task.sites;
    const [{ e, id }] = first.out;
    const mechanic = G.enemies.spawn("stevedore", new G.THREE.Vector3(-30, 0, 5), { role: "mechanic", passive: false });
    mechanic._update = ((update) => ((mechanic.thaw = () => (mechanic._update = update)), () => {}))(mechanic._update);
    e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
    out.fallen = !!e.fallen;
    T.tick(30);
    out.whileFallen = first.out.length === 1 && first.out[0].id === id;
    mechanic.thaw();
    G.enemies.clear();
    T.tick(30);
    out.afterwards = first.out.length;
    SLOperations.byId["assembly-line"].tasks = V.tasks;
    return out;
  });
  assert.match(r.text, /^Destroy the assembly docks \(0\/2\)/);
  assert.ok(r.heard.some((text) => /printing Stevedores/.test(text)) && !r.heard.some((text) => /Hound/.test(text)), `Control says ${r.heard}`);
  assert.ok(r.said.includes("A dock printed a Rifleman") && !r.said.includes("A dock printed a Hound"), `the HUD says ${r.said}`);
  assert.equal(r.walks.length, 2, "two docks do not print one robot each");
  for (const w of r.walks) {
    assert.deepEqual([w.type, w.role], ["stevedore", "rifleman"]);
    assert.ok(w.first[0] < 0.4 && w.first[1] < 1.1 && w.ahead > 0.95, `it does not start in the dock: ${JSON.stringify(w)}`);
    assert.ok(w.wide < 0.75 && w.far > 1.6, `it does not step out through the door: ${JSON.stringify(w)}`);
  }
  assert.deepEqual(r.most, [1, 1], "maxOut does not count per dock");
  assert.ok(r.fallen && r.whileFallen, "a dock prints another robot while the first can still be repaired");
  assert.equal(r.afterwards, 1, "a dock stops printing");
}

async function printsFromTheWorn(page) {
  await page.evaluate(() => V.play([{ type: "nests", kind: "stevedore", sites: [[9, -8, 0], [21, -8, 0]], every: 2, maxOut: 4 }]));
  const r = await page.evaluate(() => {
    const { enemies, THREE } = __G;
    const task = SLMissions.current;
    const worn = new Map();
    T.place(-46, 0, 5);
    T.god();
    for (const s of task.sites) s.spawnT = 1e9;
    for (let i = 0; i < 8; i++) enemies.spawn("stevedore", new THREE.Vector3(20 + (i % 4) * 2, 0, 28 + (i >> 2) * 2), { role: "rifleman", state: "alert", target: __G.player.pos });
    for (let i = 0; i < 600; i++) {
      T.sim(1);
      T.god();
      for (const e of enemies.list) e.alive && e.type === "stevedore" && worn.set(e, e.wp);
    }
    enemies.clear();
    T.place(15, 0, 5);
    for (const s of task.sites) s.spawnT = 0;
    const printed = [];
    for (let i = 0; i < 300; i++) {
      const before = new Set(task.sites.flatMap((s) => s.out.map(({ e }) => e)));
      T.tick(1, 0.05);
      for (const { out } of task.sites) for (const { e } of out) before.has(e) || printed.push({ was: worn.get(e) || 0, wp: e.wp, corners: e.path.length });
      try {
        T.sim(1);
      } catch (error) {
        return { printed, error: error.message };
      }
      T.god();
    }
    SLOperations.byId["assembly-line"].tasks = V.tasks;
    return { printed };
  });
  assert.ok(r.printed.length >= 4 && r.printed.some(({ was }) => was > 0), `no dock used a body that had walked a long path: ${JSON.stringify(r)}`);
  assert.ok(!r.error && r.printed.every(({ wp, corners }) => wp < corners), `a printed robot keeps its old place on the path: ${JSON.stringify(r)}`);
}

async function guardsWait(page) {
  const ROUTE = { type: "payload", from: [-19, 3], to: [21, 2], waveAt: [], guards: [{ type: "stevedore", role: "foreman", pos: [1.2, -1], near: 16 }] };
  await page.evaluate((route) => V.play([route]), ROUTE);
  const r = await page.evaluate(async (route) => {
    const G = __G;
    const run = () => {
      const { pos, st, length } = SLMissions.current.mule;
      const group = G.scene.getObjectByProperty("position", pos);
      const seen = [];
      const off = [];
      G.events.on("enemy:spawn", ({ enemy }) => seen.push(enemy));
      const out = { length, early: 0, stopped: 0, hits: [] };
      const width = 0.83;
      const reach = 1.25;
      let killed = false;
      for (let i = 0; i < 900 && st.arrivedT < 0; i++) {
        T.place(pos.x - 2 * Math.sin(group.rotation.y), pos.y, pos.z - 2 * Math.cos(group.rotation.y));
        T.god();
        T.tick(1);
        const away = Math.hypot(pos.x - 1.2, pos.z + 1);
        if (seen.length && out.at === undefined) {
          const [e] = seen;
          out.at = away;
          out.kind = [e.type, e.role, e.alive];
          const [dx, dz] = [pos.x - e.pos.x, pos.z - e.pos.z];
          out.facing = (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / Math.hypot(dx, dz);
          out.place = Math.hypot(e.pos.x - 1.2, e.pos.z + 1);
        }
        if (st.state === "contested" && !killed && ++out.stopped === 30) {
          out.stood = away;
          const s = st.s;
          T.tick(10);
          out.crept = st.s - s;
          seen[0].damage(1e5, seen[0].pos.clone(), new G.THREE.Vector3(0, 0, 1), "head");
          killed = true;
        }
        const { y } = group.rotation;
        const [sin, cos] = [Math.sin(y), Math.cos(y)];
        for (const a of [-1, -0.5, 0, 0.5, 1])
          for (const b of [-1, -0.5, 0, 0.5, 1]) {
            const x = pos.x + a * width * cos + b * reach * sin;
            const z = pos.z - a * width * sin + b * reach * cos;
            const wall = G.physics.boxes.find((o) => o.min.y < 1.2 && o.max.y > 0.35 && x > o.min.x && x < o.max.x && z > o.min.z && z < o.max.z);
            wall && x > -6 && x < 19 && out.hits.push([x, z].map((v) => +v.toFixed(2)));
          }
      }
      out.count = seen.length;
      out.arrived = st.arrivedT >= 0;
      return out;
    };
    const first = run();
    await V.play([route]);
    const again = run();
    SLOperations.byId["assembly-line"].tasks = V.tasks;
    return { first, again };
  }, ROUTE);
  for (const one of [r.first, r.again]) {
    assert.deepEqual([one.count, one.kind], [1, ["stevedore", "foreman", true]], `the guard: ${JSON.stringify(one)}`);
    assert.ok(one.at <= 16 && one.at > 15 && one.place < 0.6 && one.facing > 0.95, `the guard does not wait for the Mule: ${JSON.stringify(one)}`);
    assert.ok(one.stood > 5 && one.stood < 6.2 && one.crept === 0, `the guard does not block the Mule: ${JSON.stringify(one)}`);
    assert.ok(one.arrived, "the Mule does not go on after the guard is dead");
    assert.deepEqual(one.hits.slice(0, 4), [], "the Mule touches a wall on its way through the west door");
  }
}

function islandHelpers() {
  const { hud } = __G;
  const V = {
    heard: [],
    tasks: SLOperations.byId["assembly-line"].tasks,
    listen() {
      V.heard.length = 0;
      return { stop: () => V.heard.splice(0) };
    },
    async play(tasks) {
      SLOperations.byId["assembly-line"].tasks = tasks;
      V.heard.length = 0;
      await T.start("assembly-line");
      T.god();
      __G.game.run.queue.length = 0;
      __G.enemies.clear();
    },
  };
  for (const name of ["message", "radio"]) {
    const say = hud[name];
    hud[name] = function (text, ...rest) {
      V.heard.push(text);
      return say.call(this, text, ...rest);
    };
  }
  window.V = V;
}

module.exports = {
  name: "mission-types",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    const notes = [];

    await begin(page, "kennel-master");
    const docks = await page.evaluate(() => {
      const G = __G;
      const task = SLMissions.current;
      const s = task.sites[1];
      T.tp(s.pos.x + 9, s.pos.z + 0.5);
      const eye = new G.THREE.Vector3(G.player.pos.x, G.player.pos.y + 1.6, G.player.pos.z);
      const dir = s.pos.clone().sub(eye).normalize();
      const hp0 = s.hp;
      const hit = G.combat.playerShot(eye, dir, { damage: 30 });
      const hp1 = s.hp;
      let shots = 1;
      while (s.alive && shots < 80) {
        G.combat.playerShot(eye, dir, { damage: 30 });
        shots++;
      }
      const after = G.combat.playerShot(eye, dir, { damage: 30 });
      T.tick(1);
      const d = task.sites[0];
      T.tp(d.pos.x + 6, d.pos.z + 6);
      const before = G.enemies.aliveCount();
      T.tick(Math.ceil(d.spawnT / 0.1) + 2);
      return {
        boxHit: !!(hit && hit.box),
        dropped: hp0 - hp1,
        shots,
        wrecked: !s.alive,
        throughWreck: !after || !after.box || !SLMissionTypes.shootables.has(after.box),
        printed: G.enemies.aliveCount() - before,
        text: SLMissions.text,
      };
    });
    assert.ok(docks.boxHit, "shot did not hit the dock collider");
    assert.ok(docks.dropped > 0, "shooting the dock did no damage");
    assert.ok(docks.wrecked, `dock survived ${docks.shots} shots`);
    assert.ok(docks.throughWreck, "wrecked dock still takes hits");
    assert.ok(docks.printed >= 1, "dock did not print a Hound when the player was near");
    assert.match(docks.text, /\(1\/3\)/);
    await page.waitForFunction(() => /\(1\/3\)/.test(document.querySelector(".h-obj-t").textContent), null, { timeout: 150000 });
    notes.push(`docks: ${docks.shots} rifle shots to wreck, printed ${docks.printed} hound(s)`);

    await begin(page, "kennel-master", false);
    await page.evaluate(() => SLMissions.debugSkip());
    const hunt = await page.evaluate(() => {
      const G = __G;
      const alphas = G.enemies.list.filter((e) => e.elite && e.alive);
      const a = alphas[0];
      const markOf = () => SLMissions.markers().find((m) => m.id.startsWith("alpha") && Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z) < 6);
      T.tp(a.pos.x + 40, a.pos.z);
      let stale = !1;
      for (let i = 0; i < 3 && !stale; i++) {
        const before = markOf().pos.clone();
        a.pos.x += 1;
        T.tick(2);
        stale = Math.abs(markOf().pos.x - before.x) < 0.01;
      }
      T.tick(95);
      const pinged = Math.abs(markOf().pos.x - a.pos.x) < 0.01;
      return { count: alphas.length, hp: alphas.map((e) => e.hp), stale, pinged, text: SLMissions.text };
    });
    assert.equal(hunt.count, 1, "one alpha should spawn");
    assert.equal(hunt.text, "Hunt the alpha");
    assert.ok(hunt.hp.every((h) => h >= 300), `alpha hp too low: ${hunt.hp}`);
    assert.ok(hunt.stale, "far alpha marker should hold the last ping");
    assert.ok(hunt.pinged, "alpha marker did not refresh on ping");
    notes.push(`alpha: hp ${hunt.hp.join("/")}`);

    await begin(page, "storm-surge");
    const surge = await page.evaluate(() => {
      const task = SLMissions.current;
      const order = task.bombs.map((b) => b.t);
      task.bombs[0].t = 0.15;
      T.tick(3);
      return { order, state: __G.game.state, reason: document.querySelector('.m-screen[data-s="dead"] .m-k').textContent };
    });
    await page.waitForFunction(() => __G.game.state === "dead", null, { timeout: 30000 }).catch(() => {});
    const dead = await page.evaluate(() => ({ state: __G.game.state, reason: document.querySelector('.m-screen[data-s="dead"] .m-k').textContent }));
    assert.equal(dead.state, "dead", "bomb timer ran out but the mission did not fail");
    assert.match(dead.reason, /flood/i);
    assert.ok(surge.order[0] < surge.order[1] && surge.order[1] < surge.order[2]);
    notes.push(`defuse: timer expiry fails with "${dead.reason}"`);

    await begin(page, "iron-gulls");
    const recon = await page.evaluate(() => {
      const G = __G;
      const task = SLMissions.current;
      const r = task.roosts[0];
      let spot = null;
      for (let a = 0; a < 16 && !spot; a++) {
        const x = r.base.x + Math.cos(a * 0.39) * 10;
        const z = r.base.z + Math.sin(a * 0.39) * 10;
        const eye = new G.THREE.Vector3(x, G.physics.groundHeight(x, z, 3) + 1.6, z);
        if (G.physics.lineOfSight(eye, r.top.clone().addScaledVector(eye.clone().sub(r.top).normalize(), 0.9))) spot = { x, z, eye };
      }
      T.tp(spot.x, spot.z);
      const aim = (target) => {
        G.camera.position.copy(spot.eye);
        G.camera.lookAt(target);
        G.camera.updateMatrixWorld(true);
      };
      aim(r.top);
      G.player.ads = 0;
      T.tick(25);
      const hip = r.t;
      const away = r.top.clone().add(new G.THREE.Vector3(6, -3, 0));
      aim(away);
      G.player.ads = 1;
      T.tick(25);
      const off = r.t;
      aim(r.top);
      T.tick(16);
      G.player.ads = 0;
      return { hip, off, tagged: r.tagged, text: SLMissions.text };
    });
    assert.equal(recon.hip, 0, "hip-fire look should not paint a roost");
    assert.equal(recon.off, 0, "aiming away should not paint a roost");
    assert.ok(recon.tagged, "aiming down sights at the roost did not paint it");
    assert.match(recon.text, /\(1\/4\)/);
    notes.push("recon: needs ADS + on-target + line of sight");

    await begin(page, "saltline-zero");
    const mule = await page.evaluate(() => {
      SLMissions.taskType === "boss" && SLMissions.debugSkip();
      SLBosses.clear();
      __G.enemies.clear();
      const G = __G;
      const task = SLMissions.current;
      const M = task.mule;
      T.tp(M.pos.x + 30, M.pos.z + 20);
      T.tick(30);
      const idle = M.st.s;
      T.tp(M.pos.x + 1.5, M.pos.z + 1.5);
      T.tick(30);
      const moved = M.st.s;
      const h = G.enemies.spawn("hound", new G.THREE.Vector3(M.pos.x + 2, 0, M.pos.z + 1), { passive: !1, state: "patrol" });
      const s0 = M.st.s;
      T.tick(20);
      const blocked = M.st.s - s0;
      const state = M.st.state;
      h && h.damage(1e5, h.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
      T.tick(10);
      const resumed = M.st.s > s0 + 0.5;
      M.st.hp = 1;
      const before = { game: G.game.state, mule: M.st.state, arrivedT: M.st.arrivedT, alive: G.player.alive, current: SLMissions.current === task };
      G.events.emit("explosion", { pos: M.pos.clone(), size: 1 });
      const after = { game: G.game.state, hp: M.st.hp, alive: G.player.alive };
      return { idle, moved, blocked, state, resumed, spawned: !!h, length: M.length, why: JSON.stringify({ before, after }) };
    });
    await page.waitForFunction(() => __G.game.state === "dead", null, { timeout: 30000 }).catch(() => {});
    const muleDead = await page.evaluate(() => ({ state: __G.game.state, reason: document.querySelector('.m-screen[data-s="dead"] .m-k').textContent }));
    assert.equal(mule.idle, 0, "mule moved without the player nearby");
    assert.ok(mule.moved > 3, `mule barely moved with the player beside it (${mule.moved})`);
    assert.ok(mule.spawned, "test hound did not spawn");
    assert.ok(mule.blocked < 0.01 && mule.state === "contested", `mule kept moving with a hostile on it (${mule.blocked}, ${mule.state})`);
    assert.ok(mule.resumed, "mule did not resume after the hostile died");
    assert.equal(muleDead.state, "dead", `destroyed mule did not fail the mission: ${mule.why}, then ${muleDead.state}; page errors: ${errors.join(" | ") || "none"}`);
    assert.match(muleDead.reason, /Mule/);
    notes.push(`payload: route ${mule.length.toFixed(0)} m, stops when contested, fails when destroyed`);

    await page.evaluate(islandHelpers);
    await printsHounds(page);
    await printsRiflemen(page);
    await printsFromTheWorn(page);
    await guardsWait(page);
    notes.push("docks print Riflemen who step out of the door; a guard waits for the Mule once per run");

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
