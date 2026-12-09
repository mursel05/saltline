const assert = require("assert/strict");
const { openGame } = require("../harness");

async function startOp(page, id) {
  await page.evaluate((id) => T.start(id), id);
  await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
}

module.exports = {
  name: "regressions",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });

    await startOp(page, "kennel-master");
    const boss = await page.evaluate(() => {
      const G = __G;
      G.enemies.clear();
      while (SLMissions.taskType && SLMissions.taskType !== "boss") SLMissions.debugSkip();
      const B = SLBosses.list[0];
      const dir = new G.THREE.Vector3(0, 0, -1);
      const h0 = B.hp;
      B.damage(500, B.pos.clone(), dir, "weak");
      const introHp = B.hp;
      B.state = "walk";
      B.stateT = 5;
      G.combat.explode(B.pos.clone(), 3.4, 110, "boss");
      const selfHp = B.hp;
      G.combat.explode(B.pos.clone(), 3.4, 110, "player");
      return { h0, introHp, selfHp, playerHp: B.hp };
    });
    assert.equal(boss.introHp, boss.h0, "boss took damage during intro");
    assert.equal(boss.selfHp, boss.h0, "boss damaged by its own explosion");
    assert.ok(boss.playerHp < boss.h0, "player explosion must still hurt the boss");
    notes.push("boss immune in intro and to own blasts; player blasts still hurt");

    await startOp(page, "saltline-zero");
    const bolts = await page.evaluate(() => {
      const G = __G;
      const P = G.player;
      G.enemies.clear();
      while (SLMissions.taskType && SLMissions.taskType !== "boss") SLMissions.debugSkip();
      let inEx = false;
      const ex = G.combat.explode.bind(G.combat);
      G.combat.explode = (...a) => {
        inEx = true;
        try {
          return ex(...a);
        } finally {
          inEx = false;
        }
      };
      let dmg = 0;
      P.damage = (a) => ((dmg += inEx ? 0 : a), 0);
      const states = {};
      const srcs = {};
      const d0 = P.damage;
      P.damage = (a, f, src) => ((srcs[src] = (srcs[src] || 0) + 1), d0(a, f, src));
      for (let i = 0; i < 1200; i++) {
        P.pos.set(10, G.physics.groundHeight(10, -5, 6), -5);
        P.hitPos && P.hitPos.copy(P.pos);
        G.enemies.update(0.05);
        SLBosses.update(0.05);
        const B = SLBosses.list[0];
        B && (states[B.state] = (states[B.state] || 0) + 1);
      }
      G.combat.explode = ex;
      const B = SLBosses.list[0];
      return { dmg: Math.round(dmg), states, srcs, task: SLMissions.taskType, boss: B ? { kind: B.kind, alive: B.alive, pos: B.pos.toArray().map((v) => +v.toFixed(1)) } : null };
    });
    assert.ok(bolts.dmg > 0, `albatross bolt sweeps never hit the player: ${JSON.stringify(bolts)}`);
    notes.push(`albatross bolts dealt ${bolts.dmg} in 60s`);

    await startOp(page, "dockworker");
    const climb = await page.evaluate(() => {
      const G = __G;
      const ph = G.physics;
      T.god();
      T.holdAt(T.marker("hostage").pos, 2.8);
      const h = T.marker("hostage").pos;
      let top = null;
      for (let r = 3; r < 12 && !top; r += 0.5)
        for (let a = 0; a < 24 && !top; a++) {
          const x = h.x + Math.cos((a / 24) * Math.PI * 2) * r;
          const z = h.z + Math.sin((a / 24) * Math.PI * 2) * r;
          ph.groundHeight(x, z, 10) - ph.groundHeight(x, z, 0.8) > 2 && (top = { x, z });
        }
      if (!top) return { error: "no container top near hostage" };
      const y = ph.groundHeight(top.x, top.z, 10);
      for (let i = 0; i < 80; i++) {
        G.player.pos.set(top.x + (i % 2) * 0.9, y, top.z);
        G.player.hitPos && G.player.hitPos.copy(G.player.pos);
        SLMissions.update(0.1);
      }
      const hp = T.marker("hostage").pos;
      return { hostageY: hp.y, floor: ph.groundHeight(hp.x, hp.z, 0.8), top: y, under: ph.groundHeight(hp.x, hp.z, 10) - ph.groundHeight(hp.x, hp.z, 0.8), toTop: Math.hypot(hp.x - top.x, hp.z - top.z) };
    });
    assert.ok(!climb.error, climb.error);
    assert.ok(climb.hostageY - climb.floor < 0.6, `hostage climbed: y ${climb.hostageY.toFixed(2)} floor ${climb.floor.toFixed(2)}`);
    assert.ok(climb.under < 1 && climb.toTop > 1.5, `hostage walked into the container (under ${climb.under.toFixed(1)}, ${climb.toTop.toFixed(1)} m from top point)`);
    notes.push(`hostage stays on the ground while player is on a ${climb.top.toFixed(1)} m container`);

    const crane = await page.evaluate(() => {
      const G = __G;
      const box = G.physics.boxes.find((b) => b.tag === "backdrop" && b.min.x > 39 && b.max.x < 43 && b.max.z > 6);
      if (!box) return { error: "no collider on the crane's hanging container" };
      G.enemies.clear();
      const g = G.enemies.spawn("gull", new G.THREE.Vector3(41, 10, -9), { passive: true, patrolRadius: 9 });
      g.orbitA = -Math.PI / 2 - 0.6;
      g.orbitDir = 1;
      let minD = 1e9;
      for (let i = 0; i < 1000; i++) {
        g._update(0.05);
        const p = g.pos;
        const d = Math.hypot(
          Math.max(box.min.x - p.x, 0, p.x - box.max.x),
          Math.max(box.min.y - p.y, 0, p.y - box.max.y),
          Math.max(box.min.z - p.z, 0, p.z - box.max.z),
        );
        minD = Math.min(minD, d);
      }
      G.enemies.clear();
      const beam = G.physics.raycast(new G.THREE.Vector3(30, 22, -8), new G.THREE.Vector3(0, 0, 1), 7);
      return { minD, beam: !!beam };
    });
    assert.ok(!crane.error, crane.error);
    assert.ok(crane.minD > 0.2, `Gull flew into the crane's hanging container (closest ${crane.minD.toFixed(2)} m)`);
    assert.ok(crane.beam, "crane boom has no collider");
    notes.push(`Gull patrol through the crane container keeps ${crane.minD.toFixed(2)} m clear`);

    const legend = await page.evaluate(() => document.querySelector(".lg-pad").textContent);
    assert.match(legend, /Lean/);
    assert.doesNotMatch(legend, /Sidearm|cut/);
    assert.deepEqual(errors, []);
    await page.close();

    return notes;
  },
};
