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

    await startOp(page, "saltline-zero");
    const boss = await page.evaluate(() => {
      const G = __G;
      G.enemies.clear();
      SLBosses.spawn("mastiff", [13, 7], { yaw: -1.6 });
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
      SLBosses.spawn("albatross", [-3, 5]);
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
      const spots = [[10, -5], [0, 0], [-3, 12], [8, 8], [-12, -6], [4, -14], [-20, 2]];
      let spot = spots[0];
      const eye = new G.THREE.Vector3();
      const pick = (B) => {
        for (const s of spots) {
          eye.set(s[0], G.physics.groundHeight(s[0], s[1], 6) + 1.5, s[1]);
          if (G.physics.lineOfSight(B.pos, eye)) return s;
        }
        return spot;
      };
      for (let i = 0; i < 1200; i++) {
        const Bn = SLBosses.list[0];
        i % 40 === 0 && Bn && (spot = pick(Bn));
        i % 40 === 0 && Bn && Bn.state === "assault" && !Bn.sweep && ((Bn.sweep = 12), (Bn.sweepT = 0));
        P.pos.set(spot[0], G.physics.groundHeight(spot[0], spot[1], 6), spot[1]);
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
      const V = G.THREE.Vector3;
      const box = G.physics.boxes.find((b) => b.tag === "backdrop" && b.min.x > 39 && b.max.x < 43 && b.max.z > 6);
      if (!box) return { error: "no collider on the crane's hanging container" };
      G.enemies.clear();
      T.tp(26, 2);
      const gulls = [
        G.enemies.spawn("gull", new V(27, 9, 2), { passive: true, patrolRadius: 12 }),
        G.enemies.spawn("gull", new V(-35, 8, -26), { passive: true, patrolRadius: 10 }),
        G.enemies.spawn("gull", new V(41, 10, -9), { passive: true, patrolRadius: 9 }),
        G.enemies.spawn("gull", new V(22, 8, 6), { state: "alert", target: G.player.pos.clone() }),
        G.enemies.spawn("gull", new V(24, 8, -6), { state: "alert", target: G.player.pos.clone() }),
      ].filter(Boolean);
      for (const g of gulls.slice(3)) g.orbitR = 22;
      const A = GULL_AREA;
      let out = 0;
      let worst = null;
      for (let i = 0; i < 900; i++) {
        G.enemies.update(0.05);
        for (const g of gulls.slice(0, i < 40 ? 2 : gulls.length)) {
          if (!g.alive) continue;
          const p = g.pos;
          const o = Math.max(A.x0 - p.x, p.x - A.x1, A.z0 - p.z, p.z - A.z1, 0);
          o > out && ((out = o), (worst = { x: +p.x.toFixed(1), z: +p.z.toFixed(1), i }));
        }
      }
      const last = gulls[2].pos;
      G.enemies.clear();
      const beam = G.physics.raycast(new V(30, 22, -8), new V(0, 0, 1), 7);
      return { out, worst, back: last.x <= A.x1 + 1, beam: !!beam, n: gulls.length };
    });
    assert.ok(!crane.error, crane.error);
    assert.ok(crane.n === 5, `spawned ${crane.n} gulls`);
    assert.ok(crane.out <= 1.01, `Gull left the play area by ${crane.out.toFixed(2)} m: ${JSON.stringify(crane.worst)}`);
    assert.ok(crane.back, "Gull spawned past the quay was not pulled back into the yard");
    assert.ok(crane.beam, "crane boom has no collider");
    notes.push(`Gulls at the yard edge stay within ${crane.out.toFixed(2)} m of the fence; crane keeps its colliders`);

    const layers = await page.evaluate(() => {
      const bad = [];
      const onlyInHand = (o) => o.layers.isEnabled(1) && !o.layers.isEnabled(0) && !o.layers.isEnabled(5);
      for (const g of SLArsenal.GUNS) {
        SLCampaign.state[g.slot] = g.id;
        T.start("first-light");
        const rig = Object.values(__G.weapon.rigs)[g.slot === "primary" ? 0 : 1];
        rig.root.traverse((o) => o.isMesh && o.visible && !onlyInHand(o) && bad.push(`${g.id}: ${o.name || o.geometry.type}`));
      }
      return { bad: [...new Set(bad)].slice(0, 8), guns: SLArsenal.GUNS.length };
    });
    assert.deepEqual(layers.bad, [], "gun parts are drawn by the world camera, so they float off the hands");
    notes.push(`all ${layers.guns} guns draw on the viewmodel layer`);

    const legend = await page.evaluate(() => document.querySelector('[data-pane="controls"]').textContent);
    assert.match(legend, /Lean/);
    assert.doesNotMatch(legend, /Sidearm/);
    assert.deepEqual(errors, []);
    await page.close();

    return notes;
  },
};
