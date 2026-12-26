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
    __G.enemies.clear();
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
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
