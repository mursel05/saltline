const assert = require("assert/strict");
const { openGame } = require("../harness");

module.exports = {
  name: "equipment",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });

    await page.evaluate(() => {
      window.__lane = (dist) => {
        const G = __G;
        const V = G.THREE.Vector3;
        const open = (x, z) => G.physics.nav.isWalkable(x, z) && Math.abs(G.physics.groundHeight(x, z, 0.8)) < 0.3;
        for (let x = -30; x <= 14; x += 2)
          for (let z = -24; z <= 22; z += 2)
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              if (!open(x, z) || !open(x + dx * dist, z + dz * dist)) continue;
              let clear = !0;
              for (const s of [-1.2, 0, 1.2])
                clear = clear && G.physics.lineOfSight(new V(x + dz * s, 0.6, z + dx * s), new V(x + dx * dist + dz * s, 0.6, z + dz * dist + dx * s));
              if (clear) return { x, z, dx, dz };
            }
        throw new Error("no open lane");
      };
      window.__key = (code, n = 1) => {
        dispatchEvent(new KeyboardEvent("keydown", { code, key: code }));
        T.sim(n);
        dispatchEvent(new KeyboardEvent("keyup", { code, key: code }));
        T.sim(1);
      };
      window.__stand = (dist, quiet = !1) => {
        const G = __G;
        T.start("first-light", { quiet });
        T.god();
        G.enemies.clear();
        const l = window.__lane(dist);
        T.tp(l.x, l.z);
        G.player.yaw = Math.atan2(-l.dx, -l.dz);
        T.sim(2);
        return l;
      };
    });

    const wall = await page.evaluate(() => {
      const G = __G;
      const V = G.THREE.Vector3;
      SLCampaign.state.equip = "barrier";
      const l = window.__stand(12);
      const p = G.player.pos;
      const low = () => G.physics.lineOfSight(new V(p.x + l.dx * 10, 0.9, p.z + l.dz * 10), new V(p.x, p.y + 0.9, p.z));
      const high = () => G.physics.lineOfSight(new V(p.x + l.dx * 10, 1.6, p.z + l.dz * 10), new V(p.x, p.y + 1.65, p.z));
      const before = [low(), high()];
      window.__key("KeyT");
      const out = { before, after: [low(), high()], placed: SLEquip.placed.length, count: SLEquip.count };
      window.__key("KeyT");
      out.second = SLEquip.placed.length;
      const e = SLEquip.placed[0];
      const from = new V(p.x + l.dx * 10, 0.7, p.z + l.dz * 10);
      G.player.invulnerable = !1;
      const hp = e.hp;
      const dir = new V(p.x, p.y + 0.7, p.z).sub(from).normalize();
      out.hitPlayer = G.combat.enemyShot(from, dir, { damage: 10, range: 40, src: "hound" });
      out.worn = hp - e.hp;
      for (let i = 0; i < 80 && SLEquip.placed.length; i++) G.combat.enemyShot(from, dir, { damage: 10, range: 40, src: "hound" });
      out.left = SLEquip.placed.length;
      out.open = low();
      out.refill = SLEquip.refill();
      return out;
    });
    assert.deepEqual(wall.before, [true, true]);
    assert.equal(wall.placed, 1, "T did not place the barrier");
    assert.equal(wall.count, 0);
    assert.deepEqual(wall.after, [false, true], "the barrier must cover a crouched player and leave a standing one free to shoot");
    assert.equal(wall.second, 1, "a second barrier came from nowhere");
    assert.equal(wall.hitPlayer, false, "a shot went through the barrier");
    assert.ok(wall.worn > 0, "enemy fire does not wear the barrier down");
    assert.equal(wall.left, 0, "the barrier never breaks");
    assert.ok(wall.open, "a broken barrier left its collider behind");
    assert.equal(wall.refill, "Cover barrier");
    notes.push("barrier: blocks low shots, open above, wears out, refills");

    const blocked = await page.evaluate(() => {
      const G = __G;
      const V = G.THREE.Vector3;
      window.__stand(12);
      const early = SLEquip.placed.length;
      const p = G.player.pos;
      const f = new V(-Math.sin(G.player.yaw), 0, -Math.cos(G.player.yaw));
      const at = p.clone().addScaledVector(f, 1.8);
      const box = G.physics.addBox(new V(at.x - 0.9, 0, at.z - 0.9), new V(at.x + 0.9, 3, at.z + 0.9), { surface: "metal" });
      window.__key("KeyT");
      const n = SLEquip.placed.length;
      G.physics.removeBox(box);
      return { early, n, count: SLEquip.count };
    });
    assert.deepEqual(blocked, { early: 0, n: 0, count: 1 }, "equipment was placed inside a wall");

    const gun = await page.evaluate(() => {
      const G = __G;
      const V = G.THREE.Vector3;
      SLCampaign.state.equip = "turret";
      const l = window.__stand(14, !0);
      window.__key("KeyT");
      const t = SLEquip.placed[0];
      const p = G.player.pos;
      const e = G.enemies.spawn("hound", new V(p.x + l.dx * 13, 0, p.z + l.dz * 13), { state: "patrol", yaw: Math.atan2(l.dx, l.dz), patrolRadius: 0.1, variant: null });
      T.sim(40);
      const out = { id: t.item.id, quietAmmo: t.ammo, phase: SLStealth.phase, max: t.item.ammo };
      const stats = { ...G.combat.stats };
      SLStealth.settle();
      let n = 0;
      while (e.alive && n < 400 && SLEquip.placed.length) (T.sim(1), n++);
      out.killed = !e.alive;
      out.secs = n * 0.05;
      out.used = t.item.ammo - t.ammo;
      out.shots = G.combat.stats.shots - stats.shots;
      t.ammo = 0;
      const e2 = G.enemies.spawn("hound", new V(p.x + l.dx * 13, 0, p.z + l.dz * 13), { state: "patrol", variant: null });
      const hp = e2.hp;
      T.sim(30);
      out.emptyDamage = hp - e2.hp;
      T.start("first-light");
      out.afterReset = SLEquip.placed.length;
      return out;
    });
    assert.equal(gun.id, "turret");
    assert.equal(gun.quietAmmo, gun.max, "the turret fired during the quiet phase");
    assert.ok(gun.killed, `the turret did not kill a Hound in ${gun.secs}s`);
    assert.equal(gun.shots, 0, "turret shots counted against the player's accuracy");
    assert.equal(gun.emptyDamage, 0, "an empty turret still shoots");
    assert.equal(gun.afterReset, 0, "equipment survived a restart");
    notes.push(`turret: holds fire while quiet, then kills a Hound in ${gun.secs.toFixed(1)}s with ${gun.used} rounds`);

    const waves = await page.evaluate(() => {
      const G = __G;
      const run = G.game.run;
      const out = [];
      G.game.start({ skipIntro: true, mode: "holdout" });
      for (const w of [4, 5, 10, 15]) {
        T.god();
        G.enemies.clear();
        SLBosses.clear();
        run.queue.length = 0;
        run.wave = w - 1;
        run.waveOn = !1;
        run.breakT = 0.01;
        T.sim(1);
        const b = SLBosses.list.find((x) => x.alive);
        const r = { wave: run.wave, kind: b ? b.kind : null, hp: b ? b.maxHp : 0, escorts: run.queue.length };
        if (b) {
          run.queue.length = 0;
          for (const e of G.enemies.list.slice()) e.isBoss || (e.alive && e.damage(1e5, e.pos, new G.THREE.Vector3(0, 1, 0), "body"));
          T.sim(4);
          r.heldOpen = run.waveOn;
          let before = run.score;
          let scored = 0;
          const off = G.events.on("enemy:killed", (x) => x.enemy === b && (scored = run.score - before));
          b.state = "walk";
          b.kind === "albatross" && (b.state = "assault");
          for (let i = 0; i < 30 && b.alive; i++) b.damage(b.maxHp, b.pos.clone(), new G.THREE.Vector3(0, 0, 1), "weak");
          for (let i = 0; i < 200 && run.waveOn; i++) {
            run.queue.length = 0;
            b.alive && (before = run.score);
            for (const e of G.enemies.list.slice()) e.alive && e.damage(1e5, e.pos, new G.THREE.Vector3(0, 1, 0), "body");
            T.god();
            T.sim(1);
          }
          r.ended = !run.waveOn;
          r.scored = scored;
          typeof off === "function" && off();
        }
        out.push(r);
      }
      return out;
    });
    assert.equal(waves[0].kind, null, "wave 4 has a boss");
    assert.deepEqual(waves.slice(1).map((w) => w.kind), ["mastiff", "albatross", "mastiff"]);
    assert.ok(waves[1].hp < waves[3].hp, "the wave 15 Mastiff is not tougher than the wave 5 one");
    for (const w of waves.slice(1)) {
      assert.ok(w.escorts > 0, `wave ${w.wave} has no escorts`);
      assert.ok(w.heldOpen, `wave ${w.wave} ended with its boss alive`);
      assert.ok(w.scored >= 2000, `the wave ${w.wave} boss scored ${w.scored}`);
      assert.ok(w.ended, `wave ${w.wave} never ended after the boss died`);
    }
    notes.push(`holdout bosses: ${waves.slice(1).map((w) => `${w.wave} ${w.kind} ${w.hp} hp`).join(", ")}`);

    assert.deepEqual(errors, []);
    await page.close();

    for (const vp of [
      { width: 915, height: 412 },
      { width: 780, height: 360 },
    ]) {
      const t = await openGame(browser, { params: { unlockall: "1" }, viewport: vp, touch: !0 });
      await t.page.evaluate(() => {
        T.start("first-light");
        T.god();
      });
      await t.page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
      await t.page.touchscreen.tap(vp.width / 2, vp.height / 2);
      await t.page.waitForSelector(".touch.on .t-equip", { timeout: 30000 });
      const lay = await t.page.evaluate(() => {
        const vis = [...document.querySelectorAll(".touch.on .t-btn")].filter((b) => getComputedStyle(b).display !== "none").map((b) => ({ a: b.dataset.a, r: b.getBoundingClientRect() }));
        const m = vis.find((v) => v.a === "equip");
        const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
        return {
          inside: m.r.left >= 0 && m.r.top >= 0 && m.r.right <= innerWidth && m.r.bottom <= innerHeight,
          overlaps: vis.filter((v) => v.a !== "equip" && hit(v.r, m.r)).map((v) => v.a),
          hud: [...document.querySelectorAll(".h-ammo, .h-health")].map((e) => e.getBoundingClientRect()).some((r) => r.width && hit(r, m.r)),
        };
      });
      assert.ok(lay.inside, `GEAR off screen at ${vp.width}x${vp.height}`);
      assert.deepEqual(lay.overlaps, [], `GEAR overlaps ${lay.overlaps} at ${vp.width}x${vp.height}`);
      assert.equal(lay.hud, !1, `GEAR covers the ammo or health readout at ${vp.width}x${vp.height}`);
      notes.push(`GEAR button fits at ${vp.width}x${vp.height}`);
      assert.deepEqual(t.errors, []);
      await t.page.close();
    }
    return notes;
  },
};
