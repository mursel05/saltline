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
      G.game.debugCut();
      G.game.debugCut();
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
      for (let i = 0; i < 3; i++) G.game.debugCut();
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
      for (let i = 0; i < 1200; i++) {
        P.pos.set(10, G.physics.groundHeight(10, -5, 6), -5);
        P.hitPos && P.hitPos.copy(P.pos);
        G.enemies.update(0.05);
        SLBosses.update(0.05);
      }
      G.combat.explode = ex;
      return Math.round(dmg);
    });
    assert.ok(bolts > 0, "albatross bolt sweeps never hit the player");
    notes.push(`albatross bolts dealt ${bolts} in 60s`);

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

    const legend = await page.evaluate(() => document.querySelector(".lg-pad").textContent);
    assert.match(legend, /Lean/);
    assert.doesNotMatch(legend, /Sidearm|cut/);
    assert.deepEqual(errors, []);
    await page.close();

    const mobile = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 800, height: 400 }, touch: true });
    const mp = mobile.page;
    await mp.tap("body", { position: { x: 400, y: 200 } });
    await startOp(mp, "first-light");
    await mp.evaluate(() => T.god());
    await mp.waitForFunction(() => document.querySelector(".t-leanR") && document.querySelector(".t-leanR").offsetParent, null, { timeout: 30000 });
    await mp.tap(".t-leanR");
    await mp.waitForFunction(() => __G.player.lean > 0.5, null, { timeout: 60000 });
    await mp.tap(".t-leanL");
    await mp.waitForFunction(() => __G.player.lean < -0.5, null, { timeout: 60000 });
    await mp.tap(".t-leanL");
    await mp.waitForFunction(() => Math.abs(__G.player.lean) < 0.1, null, { timeout: 60000 });
    assert.deepEqual(mobile.errors, []);
    await mp.close();
    notes.push("touch lean buttons toggle left/right/off");
    return notes;
  },
};
