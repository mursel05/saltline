const assert = require("assert/strict");
const { openGame } = require("../harness");

async function frames(page, k) {
  await page.evaluate((k) => (window.__step = k), k);
  await page.waitForFunction(() => window.__step <= 0, null, { timeout: 120000 });
}

module.exports = {
  name: "variants",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });

    const placement = await page.evaluate(async () => {
      const G = __G;
      const byOp = {};
      for (const op of SLOperations.OPS) {
        const table = (op.mods && op.mods.variants) || {};
        if (!Object.keys(table).length) continue;
        await T.start(op.id);
        SLVariants.reset();
        for (const name of Object.values(op.mods.variantZone || {})) {
          const { min, max } = G.level.zones.find((zone) => zone.name === name);
          T.place((min[0] + max[0]) / 2, 0, (min[1] + max[1]) / 2);
        }
        const got = new Set();
        for (let i = 0; i < 12; i++) {
          const h = SLVariants.assign("hound", {}).variant;
          const g = SLVariants.assign("gull", {}).variant;
          h && got.add(h);
          g && got.add(g);
        }
        byOp[op.id] = { table: Object.keys(table).sort(), got: [...got].sort() };
      }
      await T.start("kennel-master");
      const patrol = G.enemies.list.filter((e) => e.alive).map((e) => e.variant || e.type);
      SLMissions.debugSkip();
      const alpha = G.enemies.list.filter((e) => e.alive && e.elite).map((e) => e.variant || "plain");
      G.game.start({ skipIntro: true, mode: "holdout" });
      const holdout = {};
      for (const w of [1, 3, 4, 5]) {
        G.game.run.wave = w;
        SLVariants.reset();
        const got = new Set();
        for (let i = 0; i < 12; i++) {
          const h = SLVariants.assign("hound", {}).variant;
          const g = SLVariants.assign("gull", {}).variant;
          h && got.add(h);
          g && got.add(g);
        }
        holdout[w] = [...got].sort();
      }
      return { byOp, patrol, alpha, holdout };
    });
    for (const [id, r] of Object.entries(placement.byOp)) assert.deepEqual(r.got, r.table, `${id} spawned ${r.got} for table ${r.table}`);
    for (const v of ["shield", "sniper", "mines"]) {
      const ops = Object.entries(placement.byOp).filter(([, r]) => r.got.includes(v)).map(([id]) => id);
      assert.ok(ops.length >= 2, `${v} appears in ${ops.length} ops`);
      notes.push(`${v}: ${ops.join(", ")} + Holdout wave ${SLVariantsWave(v)}`);
    }
    assert.ok(placement.patrol.includes("shield"), `Kennel Master patrol has no Shield Hound: ${placement.patrol}`);
    assert.ok(placement.alpha.length && placement.alpha.every((v) => v === "plain"), `alphas became variants: ${placement.alpha}`);
    assert.deepEqual(placement.holdout[1], []);
    assert.deepEqual(placement.holdout[3], ["shield"]);
    assert.deepEqual(placement.holdout[4], ["shield", "sniper"]);
    assert.deepEqual(placement.holdout[5], ["mines", "shield", "sniper"]);

    await page.evaluate(() => {
      SLCampaign.state.op = "first-light";
      __G.game.start({ skipIntro: true, mode: "mission" });
      SLStealth.settle();
    });
    await frames(page, 3);

    const spot = await page.evaluate(() => {
      const G = __G;
      const V = G.THREE.Vector3;
      T.god();
      G.enemies.clear();
      let best = null;
      for (let x = -30; x <= 14; x += 2)
        for (let z = -24; z <= 22; z += 2) {
          if (!G.physics.nav.isWalkable(x, z)) continue;
          const y = G.physics.groundHeight(x, z, 0.8);
          if (y > 0.3) continue;
          const eye = new V(x, y + 1.6, z);
          let clear = 0;
          for (let a = 0; a < 16; a++) {
            const t = (a / 16) * Math.PI * 2;
            G.physics.lineOfSight(eye, new V(x + Math.cos(t) * 30, 10.5, z + Math.sin(t) * 30)) && clear++;
          }
          let open = 0;
          for (let a = 0; a < 8; a++) {
            const t = (a / 8) * Math.PI * 2;
            const h = G.physics.raycast(eye, new V(Math.cos(t), -0.05, Math.sin(t)), 9);
            (!h || h.dist > 8.5) && open++;
          }
          const score = clear + open * 2;
          (!best || score > best.score) && (best = { x, z, score, clear, open });
        }
      return best;
    });
    assert.ok(spot && spot.open >= 6, `no open spot: ${JSON.stringify(spot)}`);

    const shield = await page.evaluate(({ x, z }) => {
      const G = __G;
      const V = G.THREE.Vector3;
      T.tp(x, z);
      const P = G.player;
      const eye = () => P.pos.clone().setY(P.pos.y + 1.6);
      const h = G.enemies.spawn("hound", new V(x, 0, z - 8), { passive: true, variant: "shield", yaw: 0 });
      h.tyaw = 0;
      h.fwd.set(Math.sin(h.yaw), 0, Math.cos(h.yaw));
      const mid = () => h.pos.clone().setY(h.pos.y + 0.72);
      const shoot = (from) => G.combat.playerShot(from, mid().sub(from).normalize(), { damage: 28 });
      const hp0 = h.hp;
      const front = shoot(eye());
      const afterFront = h.hp;
      const melee = (() => {
        T.tp(x, z - 6.3);
        const o = eye();
        const r = G.combat.playerMelee(o, mid().sub(o).normalize(), { damage: 75 });
        return { blocked: !!(r && r.blocked), hp: h.hp };
      })();
      const plateMax = h.vs.plateMax;
      const plateHit = plateMax - h.vs.plate;
      h.vs.plate = plateMax;
      T.tp(x, z);
      const head = h.headPos.clone().sub(h.pos);
      const face = (yaw) => {
        h.yaw = yaw;
        h.fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
        h.headPos.set(h.pos.x + Math.sin(yaw) * head.z, h.pos.y + head.y, h.pos.z + Math.cos(yaw) * head.z);
      };
      face(Math.PI);
      const back = shoot(eye());
      const afterBack = h.hp;
      face(Math.PI / 2);
      const side = shoot(eye());
      const afterSide = h.hp;
      face(0);
      G.combat.explode(h.pos.clone().add(new V(0, 0.5, 2.2)), 5, 60, "player");
      const afterBlast = h.hp;
      h.vs.plate = plateMax;
      let toBreak = 0;
      while (h.vs.plate > 0 && toBreak < 20) (shoot(eye()), toBreak++);
      const hpBroken = h.hp;
      const through = shoot(eye());
      const broken = { toBreak, visible: h.vx.shield.visible, passed: !(through && through.shield), dealt: hpBroken - h.hp, intact: afterBlast === hpBroken };
      face(Math.PI);
      for (let i = 0; i < 12 && h.alive; i++) shoot(eye());
      const feed = [...document.querySelectorAll(".h-fl")].map((e) => e.textContent).pop() || "";
      return {
        hp0,
        front: { shield: !!(front && front.shield), hp: afterFront },
        melee,
        back: hp0 - afterBack,
        side: afterBack - afterSide,
        blast: afterSide - afterBlast,
        plateMax,
        plateHit,
        broken,
        dead: !h.alive,
        feed,
      };
    }, spot);
    assert.ok(shield.front.shield && shield.front.hp === shield.hp0, `front shot not blocked: ${JSON.stringify(shield)}`);
    assert.ok(shield.melee.blocked && shield.melee.hp === shield.hp0, `front melee not blocked: ${JSON.stringify(shield.melee)}`);
    assert.ok(Math.abs(shield.back - 28 * 1.6) < 0.5, `back shot dealt ${shield.back}`);
    assert.ok(Math.abs(shield.side - 28) < 0.5, `side shot dealt ${shield.side}`);
    assert.ok(shield.blast > 10, `explosion dealt ${shield.blast}`);
    assert.ok(shield.dead && /SHIELD HOUND/.test(shield.feed), `kill feed: ${shield.feed}`);
    assert.ok(Math.abs(shield.plateHit - Math.min(shield.plateMax, 28 + 75)) < 0.5, `plate took ${shield.plateHit} of ${shield.plateMax}`);
    const b = shield.broken;
    assert.ok(b.intact && b.toBreak === Math.ceil(shield.plateMax / 28), `plate broke after ${b.toBreak} shots: ${JSON.stringify(shield)}`);
    assert.ok(!b.visible && b.passed && b.dealt > 27.5, `broken plate still blocks: ${JSON.stringify(b)}`);
    notes.push(`Shield Hound: front shot and melee hit the plate (${shield.plateMax} HP, breaks in ${b.toBreak} rifle hits), back ${shield.back.toFixed(1)} vs side ${shield.side.toFixed(0)}, blast ${shield.blast.toFixed(0)}`);

    const sniper = await page.evaluate(({ x, z }) => {
      const G = __G;
      const V = G.THREE.Vector3;
      const P = G.player;
      T.tp(x, z);
      const chest = () => P.pos.clone().setY(P.pos.y + 1.1);
      const perch = Array.from({ length: 32 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return new V(x + Math.cos(a) * 22, 10, z + Math.sin(a) * 22);
      }).find((at) => {
        const side = new V(z - at.z, 0, at.x - x).normalize();
        return [-6, -4, -2, 0, 2, 4, 6].every((offset) =>
          [-1, 0, 1].every((dx) =>
            G.physics.lineOfSight(at.clone().add(new V(dx, 0, 0)), chest().addScaledVector(side, offset))
          )
        );
      });
      if (!perch) return { perch: null };
      const run = (strafe, seconds) => {
        G.enemies.clear();
        SLVariants.reset();
        T.tp(x, z);
        P.invulnerable = false;
        P.health = P.maxHealth = 1e6;
        const taken = [];
        const dmg = P.damage;
        P.damage = (a, f, src) => (taken.push({ a, src }), dmg.call(P, a, f, src));
        const snipes = [];
        const off = (ev) => snipes.push({ hit: ev.hit, clear: G.physics.lineOfSight(ev.enemy.muzzle, chest()) });
        G.events.on("enemy:snipe", off);
        const e = G.enemies.spawn("gull", perch.clone(), { state: "alert", variant: "sniper", target: P.pos });
        e.mode = "engage";
        e.seeT = 2;
        let laser = 0;
        let t = 0;
        let dir = 1;
        for (; t < seconds; t += 0.05) {
          if (strafe) {
            const shotIsClose = e.vs.st === "lock" || (e.vs.st === "aim" && e.vs.t < 0.5);
            const away = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) || 1;
            const side = { x: -(e.pos.z - P.pos.z) / away, z: (e.pos.x - P.pos.x) / away };
            const offset = (P.pos.x - x) * side.x + (P.pos.z - z) * side.z;
            Math.abs(offset) > 3 && !shotIsClose && (dir = -Math.sign(offset));
            T.tp(P.pos.x + dir * side.x * 0.25, P.pos.z + dir * side.z * 0.25);
          }
          P.eye.copy(P.pos).setY(P.pos.y + 1.6);
          e.pos.copy(perch);
          e.vel.set(0, 0, 0);
          G.enemies.update(0.05);
          SLVariants.update(0.05);
          e.vx.laser.visible && laser++;
        }
        P.damage = dmg;
        return { snipes: snipes.length, hits: snipes.filter((s) => s.hit).length, clear: snipes.filter((s) => s.clear).length, taken: taken.filter((d) => d.src === "sniper").map((d) => Math.round(d.a)), laser, alive: e.alive, dist: +e.pos.distanceTo(P.pos).toFixed(1) };
      };
      const still = run(false, 16);
      const strafe = run(true, 40);
      G.enemies.clear();
      P.health = P.maxHealth = 100;
      T.god();
      return { perch: perch.toArray(), still, strafe };
    }, spot);
    assert.ok(sniper.perch, `no clear sniper perch around ${JSON.stringify(spot)}`);
    assert.ok(sniper.still.snipes >= 1 && sniper.still.hits === sniper.still.snipes, `sniper missed a still player in clear view: ${JSON.stringify(sniper.still)}`);
    assert.ok(sniper.still.taken.every((d) => d >= 30), `sniper damage ${sniper.still.taken}`);
    assert.ok(sniper.still.laser >= 20, `laser shown ${sniper.still.laser} frames`);
    assert.ok(sniper.strafe.clear >= 1 && sniper.strafe.hits === 0, `strafing player still got hit: ${JSON.stringify(sniper.strafe)}`);
    notes.push(`Sniper drone: still player hit ${sniper.still.hits}/${sniper.still.snipes} for ${sniper.still.taken.join(", ")}; strafing hit 0/${sniper.strafe.snipes}`);

    const mines = await page.evaluate(({ x, z }) => {
      const G = __G;
      const V = G.THREE.Vector3;
      const P = G.player;
      G.enemies.clear();
      SLVariants.reset();
      T.tp(x, z);
      const step = (s) => {
        for (let t = 0; t < s; t += 0.05) SLVariants.update(0.05);
      };
      P.invulnerable = false;
      P.health = P.maxHealth = 1e6;
      const taken = [];
      const dmg = P.damage;
      P.damage = (a, f, src) => (taken.push(Math.round(a)), dmg.call(P, a, f, src));
      const m = SLVariants.lay(x + 3, z);
      step(1.5);
      const armedIdle = SLVariants.mines.includes(m) && m.trig < 0;
      T.tp(x + 1.8, z);
      step(0.1);
      const tripped = m.trig > 0;
      step(0.6);
      const blown = !SLVariants.mines.includes(m);
      const hurt = taken.slice();
      T.tp(x, z);
      P.damage = dmg;
      P.health = P.maxHealth = 100;
      T.god();
      const target = SLVariants.lay(x, z - 6);
      step(1.5);
      const eye = P.pos.clone().setY(P.pos.y + 1.6);
      const shot = G.combat.playerShot(eye, target.pos.clone().sub(eye).normalize(), { damage: 28 });
      const a = SLVariants.lay(x - 3, z - 4);
      const b = SLVariants.lay(x - 4.5, z - 4);
      step(1.5);
      SLVariants.blow(a);
      step(0.3);
      const chained = !SLVariants.mines.includes(b);
      G.enemies.clear();
      SLVariants.reset();
      const L = G.enemies.spawn("hound", new V(x, 0, z), { state: "patrol", variant: "mines", patrolRadius: 7 });
      T.tp(x + 60, z);
      let maxOwn = 0;
      for (let t = 0; t < 30; t += 0.05) {
        P.eye.copy(P.pos).setY(P.pos.y + 1.6);
        G.enemies.update(0.05);
        SLVariants.update(0.05);
        maxOwn = Math.max(maxOwn, SLVariants.mines.filter((q) => q.owner === L).length);
      }
      const rack = !!(L.vx && L.vx.rack && L.vx.rack.visible);
      G.enemies.clear();
      SLVariants.reset();
      T.tp(x, z);
      return { armedIdle, tripped, blown, hurt, shotMine: !!(shot && shot.mine), shotGone: !SLVariants.mines.includes(target), chained, laid: maxOwn, rack };
    }, spot);
    assert.ok(mines.armedIdle, "mine went off with the player 3 m away");
    assert.ok(mines.tripped && mines.blown, `mine did not trip/blow: ${JSON.stringify(mines)}`);
    assert.ok(mines.hurt.length && mines.hurt[0] >= 15, `mine damage ${mines.hurt}`);
    assert.ok(mines.shotMine && mines.shotGone, "shooting a mine did not set it off");
    assert.ok(mines.chained, "blast did not chain to a mine 1.5 m away");
    assert.ok(mines.laid >= 1 && mines.laid <= 4 && mines.rack, `mine-layer laid ${mines.laid}`);
    notes.push(`Mine-layer: laid ${mines.laid} on patrol, trip at 1.8 m dealt ${mines.hurt[0]}, shot and chain detonation work`);

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};

function SLVariantsWave(v) {
  return { shield: 3, sniper: 4, mines: 5 }[v];
}
