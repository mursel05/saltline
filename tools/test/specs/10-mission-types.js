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
      SLMissions.debugSkip();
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

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
