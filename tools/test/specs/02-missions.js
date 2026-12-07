const assert = require("assert/strict");
const { openGame } = require("../harness");

function step() {
  T.god();
  const G = __G;
  for (const e of G.enemies.list) !e.isBoss && e.alive && e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
  const t = SLMissions.taskType;
  if (G.game.run.allCut) return "done";
  if (G.game.state !== "playing") return "state:" + G.game.state;
  if (!t) {
    if (!SLMissions.escortPending) return "idle";
    const hm = T.marker("hostage");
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
    T.holdAt(T.marker("hostage").pos, 2.8);
    return "free";
  }
  if (t === "uplink") {
    const m = T.marker("uplink");
    T.tp(m.pos.x + 1, m.pos.z + 1);
    T.tick(140, 0.5);
    return "hold";
  }
  if (t === "charges") {
    const m = T.marker("gen");
    if (m) return T.holdAt(m.pos, 2), "plant";
    T.tick(120);
    return "fuse";
  }
  if (t === "boss") {
    const B = SLBosses.list[0];
    if (!B) return T.tick(5), "wait-boss";
    for (let i = 0; i < 400 && B.state === "intro"; i++) B._update(0.05);
    for (let i = 0; i < 40 && B.alive; i++) {
      B.shield && (B.shield = !1);
      B.damage(B.maxHp * 0.2, B.pos.clone(), new G.THREE.Vector3(0, 0, -1), "weak");
    }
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
      for (let i = 0; i < 18 && last !== "done"; i++) {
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
