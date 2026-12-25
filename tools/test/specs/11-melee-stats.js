const assert = require("assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { openGame } = require("../harness");
const { loadRuns, report } = require("../../analyze");

async function frames(page, k) {
  await page.evaluate((k) => (window.__step = k), k);
  await page.waitForFunction(() => window.__step <= 0, null, { timeout: 120000 });
}

async function strikeAt(page, { facePlayer }) {
  await page.evaluate((facePlayer) => {
    const G = __G;
    G.enemies.clear();
    T.tp(-3, 6);
    G.player.yaw = 0;
    G.player.pitch = 0;
    G.player.vel && G.player.vel.set(0, 0, 0);
    const fwd = new G.THREE.Vector3(-Math.sin(G.player.yaw), 0, -Math.cos(G.player.yaw));
    const at = G.player.pos.clone().addScaledVector(fwd, 1.5);
    const h = G.enemies.spawn("hound", at, { passive: !0, state: "patrol" });
    const away = facePlayer ? Math.atan2(-fwd.x, -fwd.z) : Math.atan2(fwd.x, fwd.z);
    h.yaw = away;
    h.fwd.set(Math.sin(away), 0, Math.cos(away));
    window.__hound = h;
    window.__yaw = away;
    window.__hp0 = h.hp;
  }, facePlayer);
  await frames(page, 2);
  await page.evaluate(() => {
    const h = window.__hound;
    const a = window.__yaw;
    h.yaw = a;
    h.fwd.set(Math.sin(a), 0, Math.cos(a));
    dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV", key: "v" }));
  });
  await frames(page, 2);
  await page.evaluate(() => dispatchEvent(new KeyboardEvent("keyup", { code: "KeyV", key: "v" })));
  await frames(page, 14);
  return page.evaluate(() => ({ hp0: window.__hp0, hp: window.__hound.hp, alive: window.__hound.alive, state: __G.weapon.state }));
}

function registerTestGun() {
  const G = __G;
  const gun = {
    id: "test-fire",
    slot: "primary",
    rig: "rifle",
    name: "Test Fire",
    kind: "Test gun",
    blurb: "Test gun.",
    unlockAfter: "no-such-op",
    def: { fire: "test", magSize: 1, reserve: 12, carry: { max: 12, box: 2 }, rpm: 60, damage: 260, auto: !1, reloadTime: 2.4 },
  };
  SLArsenal.GUNS.push(gun);
  SLArsenal.byId[gun.id] = gun;
  const late = (window.__late = { shots: [], queue: [], results: [], cleared: 0 });
  SLSpecialFire.register("test", {
    fire(shot) {
      const skip = new Set();
      const hits = [];
      for (let i = 0; i < 2; i++) {
        const hit = G.enemies.raycast(shot.origin, shot.dir, 60, skip);
        if (!hit) break;
        skip.add(hit.enemy);
        hits.push({ ...hit, point: hit.point.clone(), normal: hit.normal.clone() });
      }
      late.shots.push(shot);
      late.queue.push({ shot, hits, wait: 1 });
    },
    update(dt) {
      for (const flight of [...late.queue]) {
        flight.wait -= dt;
        if (flight.wait > 0) continue;
        late.queue.splice(late.queue.indexOf(flight), 1);
        for (const hit of flight.hits) late.results.push(G.combat.hitEnemy(hit, flight.shot.dir, { damage: 40, shot: flight.shot }));
      }
    },
    clear() {
      late.cleared++;
      late.queue.length = 0;
    },
  });
}

async function specialFire(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
  await page.evaluate(registerTestGun);
  const listed = await page.evaluate(() => {
    document.querySelector('[data-sl="campaign"]').click();
    const found = !!document.querySelector('.sl-gun[data-gun="test-fire"]:not(.locked)');
    document.querySelector('[data-sl="back"]').click();
    return found;
  });
  assert.ok(listed, "unlockall does not list a gun whose operation does not exist yet");

  const late = await page.evaluate(() => {
    const G = __G;
    SLCampaign.state.op = "first-light";
    G.game.start({ skipIntro: !0, mode: "mission" });
    SLStealth.settle();
    T.sim(5, 1 / 60);
    T.god();
    G.enemies.clear();
    T.tp(-3, 6);
    SLArsenal.equip(G, "test-fire", "pac4");
    G.weapon.equip("rifle");
    T.sim(90, 1 / 60);
    const eye = G.player.eye;
    let yaw = null;
    for (let a = 0; a < 6.28 && yaw === null; a += 0.3) {
      const d = new G.THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
      !G.physics.raycast(eye, d, 12) && (yaw = a);
    }
    const at = (dist) => {
      const p = G.player.pos.clone().add(new G.THREE.Vector3(-Math.sin(yaw) * dist, 0, -Math.cos(yaw) * dist));
      p.y = G.physics.groundHeight(p.x, p.z, 3);
      return G.enemies.spawn("hound", p, { passive: !0, state: "patrol" });
    };
    const near = at(6);
    const far = at(9);
    far.hp = 10;
    const d = near.pos.clone().add(new G.THREE.Vector3(0, 0.6, 0)).sub(eye);
    G.player.yaw = yaw;
    G.player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    T.sim(1, 1 / 60);
    let shells = 0;
    const shell = G.fx.shell.bind(G.fx);
    G.fx.shell = (...args) => (shells++, shell(...args));
    const triggers = [];
    const events = [];
    G.events.on("weapon:trigger", (ev) => triggers.push({ ...ev }));
    G.events.on("player:hitEnemy", (ev) => events.push({ shot: ev.shot, damage: ev.damage, held: G.weapon.current }));
    const combat0 = { ...G.combat.stats };
    const hp0 = near.hp;
    G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: !0 }));
    T.sim(1, 1 / 60);
    dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: !0 }));
    T.sim(2, 1 / 60);
    const early = window.__late.results.length;
    G.weapon.equip("pistol");
    T.sim(90, 1 / 60);
    const shot = window.__late.shots[0];
    const run = JSON.parse(JSON.stringify(SLStats.current));
    return {
      early,
      shells,
      triggers,
      events,
      run,
      lost: hp0 - near.hp,
      results: window.__late.results.map((r) => ({ blocked: r.blocked, killed: r.killed, dealt: r.dealt })),
      combat: { shots: G.combat.stats.shots - combat0.shots, hits: G.combat.stats.hits - combat0.hits },
      shot: {
        keys: Object.keys(shot).sort(),
        id: shot.id,
        gun: shot.gun,
        fire: shot.def.fire,
        copies: shot.origin !== G.player.eye && shot.origin.isVector3 && shot.dir.isVector3 && shot.muzzle.isVector3,
      },
    };
  });
  assert.deepEqual(late.shot.keys, ["ads", "def", "dir", "gun", "id", "muzzle", "origin"]);
  assert.deepEqual([late.shot.gun, late.shot.fire, late.shot.copies], ["test-fire", "test", !0]);
  assert.equal(late.triggers.length, 1);
  assert.equal(late.triggers[0].id, late.shot.id, "the trigger and the special fire do not share a shot id");
  assert.equal(late.shells, 0, "a special fire ejected a shell");
  assert.equal(late.early, 0, "the test fire landed early");
  assert.deepEqual(late.events.map((e) => [e.shot, e.held]), [
    [{ id: late.shot.id, gun: "test-fire", ads: !1 }, "pistol"],
    [{ id: late.shot.id, gun: "test-fire", ads: !1 }, "pistol"],
  ]);
  assert.deepEqual(late.results.map((r) => [r.blocked, r.killed]), [[!1, !1], [!1, !0]], JSON.stringify(late.results));
  assert.equal(late.results[0].dealt, late.lost);
  const test = late.run.guns["test-fire"];
  const side = late.run.guns.pac4;
  assert.deepEqual([test.shots, test.hits, test.kills], [1, 1, 1], `late hit ${JSON.stringify(late.run.guns)}`);
  assert.ok(Math.abs(test.dmg - late.results[0].dealt - late.results[1].dealt) < 0.2, `damage ${test.dmg}`);
  assert.deepEqual([side.shots, side.hits, side.dmg, side.kills], [0, 0, 0, 0], `the sidearm was credited ${JSON.stringify(side)}`);
  assert.equal(late.run.killsBy["test-fire"], 1);
  assert.deepEqual(late.combat, { shots: 1, hits: 1 }, "debrief accuracy counts the shot wrongly");
  notes.push("a hit that lands 1 s late, on two enemies, is one hit for the gun that fired it");

  const shield = await page.evaluate(() => {
    const G = __G;
    G.enemies.clear();
    const at = G.player.pos.clone().add(new G.THREE.Vector3(-Math.sin(G.player.yaw) * 6, 0, -Math.cos(G.player.yaw) * 6));
    const h = G.enemies.spawn("hound", at, { passive: !0, variant: "shield", yaw: 0 });
    h.tyaw = 0;
    T.sim(1, 1 / 60);
    h.yaw = h.tyaw = 0;
    const dir = new G.THREE.Vector3(0, 0, -1);
    const hit = () => ({ enemy: h, point: h.pos.clone(), normal: new G.THREE.Vector3(0, 0, 1), dist: 6, part: "body" });
    const strike = (throughShield) => {
      const hp = h.hp;
      const plate = h.vs.plate;
      const r = G.combat.hitEnemy(hit(), dir, { damage: 40, throughShield });
      return { blocked: r.blocked, killed: r.killed, dealt: r.dealt, hp: hp - h.hp, plate: plate - h.vs.plate };
    };
    return { stopped: strike(!1), through: strike(!0) };
  });
  assert.deepEqual(shield.stopped, { blocked: !0, killed: !1, dealt: 0, hp: 0, plate: 40 });
  assert.ok(!shield.through.blocked && shield.through.dealt > 0 && shield.through.dealt === shield.through.hp && shield.through.plate === 0, JSON.stringify(shield.through));

  const lateBlock = await page.evaluate(() => {
    const G = __G;
    G.enemies.clear();
    SLArsenal.equip(G, "test-fire", "pac4");
    G.weapon.equip("rifle");
    T.sim(90, 1 / 60);
    const yaw = G.player.yaw;
    const hounds = [6, 7.4].map((dist) => {
      const p = G.player.pos.clone().add(new G.THREE.Vector3(-Math.sin(yaw) * dist, 0, -Math.cos(yaw) * dist));
      p.y = G.physics.groundHeight(p.x, p.z, 3);
      return G.enemies.spawn("hound", p, { passive: !0, variant: "shield", yaw });
    });
    T.sim(1, 1 / 60);
    for (const h of hounds) ((h.yaw = yaw), (h.tyaw = 0));
    const d = hounds[0].pos.clone().add(new G.THREE.Vector3(0, 0.6, 0)).sub(G.player.eye);
    G.player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    T.sim(1, 1 / 60);
    for (const h of hounds) ((h.yaw = yaw), (h.tyaw = 0));
    const count = (id) => (SLStats.current.guns[id] ? SLStats.current.guns[id].blocked : 0);
    const before = [count("test-fire"), count("pac4")];
    const landed = window.__late.results.length;
    G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: !0 }));
    T.sim(1, 1 / 60);
    dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: !0 }));
    G.weapon.equip("pistol");
    for (let i = 0; i < 90; i++) {
      G.weapon.update(1 / 60);
      SLSpecialFire.update(1 / 60);
    }
    return {
      results: window.__late.results.slice(landed).map((r) => r.blocked),
      added: [count("test-fire") - before[0], count("pac4") - before[1]],
    };
  });
  assert.deepEqual(lateBlock.results, [!0, !0], "the shields did not block the late hit");
  assert.deepEqual(lateBlock.added, [1, 0], "a late shield block is not counted once for the gun that fired");
  notes.push("a shield block 1 s after the trigger counts once for the gun that fired");

  const reload = await page.evaluate(() => {
    const G = __G;
    G.enemies.clear();
    const time = (rig, gun) => {
      SLArsenal.equip(G, gun, "pac4");
      G.weapon.equip(rig);
      T.sim(90, 1 / 60);
      G.weapon.ammo = 0;
      let start = null;
      let done = null;
      let frame = 0;
      const off = G.events.on("weapon:reload", (ev) => (ev.phase === "start" ? (start = frame) : ev.phase === "done" && (done = frame)));
      for (; frame < 400 && done === null; frame++) T.sim(1, 1 / 60);
      off();
      return { seconds: (done - start) / 60, own: G.weapon.rigs[rig].reloadTime(!0), ammo: G.weapon.ammo };
    };
    return { test: time("rifle", "test-fire"), pac9: time("rifle", "pac9") };
  });
  assert.ok(Math.abs(reload.test.seconds - 2.4) <= 0.1 && reload.test.ammo === 1, `test gun reload ${JSON.stringify(reload.test)}`);
  assert.ok(Math.abs(reload.pac9.seconds - reload.pac9.own) <= 0.05, `pac9 reload changed ${JSON.stringify(reload.pac9)}`);

  const ammo = await page.evaluate(() => {
    const G = __G;
    const box = (gun, reserve) => {
      SLArsenal.equip(G, gun, "pac4");
      G.weapon.equip("rifle");
      SLPickups.clear();
      G.weapon.slots[0].reserve = reserve;
      SLPickups.drop("ammo", G.player.pos, 0);
      T.sim(3, 1 / 60);
      return G.weapon.slots[0].reserve;
    };
    return [box("test-fire", 5), box("test-fire", 11), box("test-fire", 12), box("pac9", 5)];
  });
  assert.deepEqual(ammo, [7, 12, 12, 29], "ammo boxes");

  const resupply = await page.evaluate(() => {
    const G = __G;
    G.game.start({ skipIntro: !0, mode: "holdout" });
    T.sim(2, 1 / 60);
    T.god();
    const run = G.game.run;
    const after = (gun, reserve) => {
      SLArsenal.equip(G, gun, "pac4");
      G.weapon.slots[0].reserve = reserve;
      G.enemies.clear();
      run.queue.length = 0;
      run.wave = 1;
      run.waveOn = !0;
      T.sim(1, 1 / 60);
      return G.weapon.slots[0].reserve;
    };
    return [after("test-fire", 0), after("test-fire", 11), after("pac9", 0), after("pac9", 230)];
  });
  assert.deepEqual(resupply, [7, 12, 90, 240], "Holdout resupply");
  notes.push("a gun with carry gets 2 a box and never more than 12; its reload takes 2.4 s");

  const objects = await page.evaluate(() => {
    const G = __G;
    const op = SLOperations.byId["first-light"];
    const tasks = op.tasks;
    op.tasks = [{ type: "nests", sites: [[-3, -4, 0]] }];
    SLCampaign.state.op = op.id;
    G.game.start({ skipIntro: !0, mode: "mission" });
    SLStealth.settle();
    T.sim(5, 1 / 60);
    op.tasks = tasks;
    const impact = (box, damage) => G.events.emit("impact", { point: box.min.clone(), normal: new G.THREE.Vector3(0, 1, 0), dist: 1, surface: "metal", enemy: null, dir: new G.THREE.Vector3(0, 0, -1), from: "player", box, damage });
    const barrel = G.explosives.items.find((b) => b.alive && b.kind === "barrel");
    const hp = barrel.hp;
    impact(barrel.box, 7);
    const lost = hp - barrel.hp;
    const docks = SLMissionTypes.shootables.size;
    const box = [...SLMissionTypes.shootables.keys()][0];
    impact(box, 1e4);
    const out = { lost, docks, left: SLMissionTypes.shootables.size, cleared: window.__late.cleared };
    SLArsenal.equip(G, "test-fire", "pac4");
    G.weapon.equip("rifle");
    T.sim(90, 1 / 60);
    G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: !0 }));
    T.sim(1, 1 / 60);
    dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: !0 }));
    out.flying = window.__late.queue.length;
    G.game.start({ skipIntro: !0, mode: "mission" });
    out.restarted = window.__late.queue.length;
    out.restartClears = window.__late.cleared - out.cleared;
    return out;
  });
  assert.equal(objects.lost, 7, "a barrel ignores the damage of the impact");
  assert.ok(objects.docks > 0 && objects.left < objects.docks, `a kennel dock ignores the damage of the impact ${JSON.stringify(objects)}`);
  assert.deepEqual([objects.flying, objects.restarted], [1, 0], "a restart keeps a shot in the air");
  assert.ok(objects.restartClears >= 1);

  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "melee-stats",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    await page.evaluate(() => {
      localStorage.removeItem("saltline.runs");
      SLCampaign.state.op = "first-light";
      __G.game.start({ skipIntro: true, mode: "mission" });
      SLStealth.settle();
    });
    await frames(page, 3);
    await page.evaluate(() => T.god());

    const plain = await strikeAt(page, { facePlayer: !0 });
    assert.ok(plain.hp0 - plain.hp >= 70 && plain.hp0 - plain.hp <= 80, `melee did ${plain.hp0 - plain.hp} damage, expected about 75`);
    assert.ok(plain.alive, "a Hound facing the player should survive one strike");
    notes.push(`V key strike: ${plain.hp0 - plain.hp} damage to an alert-facing Hound (${plain.hp0} hp)`);

    await frames(page, 12);
    await page.evaluate(() => {
      __G.enemies.clear();
      window.__swings = 0;
      __G.events.on("weapon:melee", () => window.__swings++);
    });
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV", key: "v" })));
      await frames(page, 1);
      await page.evaluate(() => dispatchEvent(new KeyboardEvent("keyup", { code: "KeyV", key: "v" })));
      await frames(page, 1);
    }
    const swings = await page.evaluate(() => window.__swings);
    assert.equal(swings, 1, `two quick presses gave ${swings} swings, the cooldown should allow one`);
    await frames(page, 12);
    notes.push("a second press inside the 0.75 s cooldown is ignored");

    const back = await strikeAt(page, { facePlayer: !1 });
    assert.equal(back.alive, !1, "an unaware Hound struck from behind should be taken down");
    notes.push("takedown from behind kills an unaware Hound in one strike");

    await page.evaluate(() => {
      const G = __G;
      G.enemies.clear();
      T.tp(-3, 6);
      const eye = new G.THREE.Vector3(G.player.pos.x, G.player.pos.y + 1.6, G.player.pos.z);
      let at = null;
      for (let a = 0; a < 6.28 && !at; a += 0.3) {
        const p = G.player.pos.clone().add(new G.THREE.Vector3(Math.sin(a) * 5, 0, Math.cos(a) * 5));
        p.y = G.physics.groundHeight(p.x, p.z, 3);
        const t = p.clone();
        t.y += 0.55;
        const d = t.clone().sub(eye);
        !G.physics.raycast(eye, d.clone().normalize(), d.length() + 0.5) && G.physics.nav.isWalkable(p.x, p.z) && (at = p);
      }
      window.__target = G.enemies.spawn("hound", at, { passive: !0, state: "patrol" });
    });
    await frames(page, 2);
    const fired = await page.evaluate(() => {
      const G = __G;
      const { Vector3 } = G.THREE;
      const at = window.__target.pos.clone();
      SLArsenal.equip(G, "breaker", "pac4");
      const shoot = (rig) => {
        G.weapon.equip(rig);
        T.sim(90, 1 / 60);
        G.enemies.clear();
        const h = G.enemies.spawn("hound", at.clone(), { passive: !0, state: "patrol" });
        T.sim(1, 1 / 60);
        const d = h.pos.clone().add(new Vector3(0, 0.55, 0)).sub(G.player.eye || G.camera.position);
        G.player.yaw = Math.atan2(-d.x, -d.z);
        G.player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        T.sim(1, 1 / 60);
        G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }));
        T.sim(1, 1 / 60);
        dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: true }));
        T.sim(2, 1 / 60);
        return JSON.parse(JSON.stringify(SLStats.current.guns));
      };
      T.god();
      const first = shoot("rifle");
      const second = shoot("pistol");
      dispatchEvent(new KeyboardEvent("keydown", { code: "KeyR", key: "r" }));
      T.sim(2, 1 / 60);
      dispatchEvent(new KeyboardEvent("keyup", { code: "KeyR", key: "r" }));
      const guns = JSON.parse(JSON.stringify(SLStats.current.guns));
      T.sim(200, 1 / 60);
      G.enemies.clear();
      window.__target = G.enemies.spawn("hound", at, { passive: !0, state: "patrol" });
      return { first, second, guns };
    });
    const { breaker, pac4 } = fired.guns;
    assert.deepEqual([fired.first.breaker.shots, fired.first.breaker.hits], [1, 1], `first shotgun shot ${JSON.stringify(fired.first)}`);
    assert.deepEqual([pac4.shots, pac4.hits], [1, 1], `the first pistol hit went to another gun ${JSON.stringify(fired.guns)}`);
    assert.equal(breaker.hits, 1, "the pistol hit was added to the shotgun");
    assert.equal(breaker.spec, "20x9/140/8");
    assert.ok(breaker.dmg >= 20 && breaker.dmg <= 180 && breaker.held > 0, `shotgun damage and time ${JSON.stringify(breaker)}`);
    assert.deepEqual(breaker.range.near[0], 1, `hit distance ${JSON.stringify(breaker.range)}`);
    assert.deepEqual([breaker.ads.shots, pac4.reloads, pac4.emptyReloads], [0, 1, 0], `aim and reloads ${JSON.stringify(fired.guns)}`);
    notes.push(`each hit goes to the gun that fired it: shotgun ${breaker.dmg} damage, pistol ${pac4.dmg}`);
    await frames(page, 2);
    const run = await page.evaluate(() => {
      const G = __G;
      const eye = new G.THREE.Vector3(G.player.pos.x, G.player.pos.y + 1.6, G.player.pos.z);
      const h = window.__target;
      const target = h.pos.clone();
      target.y += 0.55;
      const dir = target.sub(eye).normalize();
      let pulls = 0;
      while (h.alive && pulls < 30) {
        G.events.emit("weapon:trigger", { gun: "lr3", ads: true });
        G.combat.playerShot(eye, dir, { damage: 75, weak: 3 });
        pulls++;
      }
      G.player.invulnerable = !1;
      G.player.damage(12, h.pos, "gull");
      G.player.damage(1e4, null, "hound");
      const runs = SLStats.runs();
      return { pulls, runs };
    });
    await page.waitForFunction(() => __G.game.state === "dead", null, { timeout: 30000 });
    const last = run.runs[run.runs.length - 1];
    assert.ok(last, "no run was saved when the player died");
    assert.equal(last.result, "died");
    assert.match(last.reason, /hound/);
    assert.equal(last.op, "first-light");
    assert.ok(last.melee.swings >= 2 && last.melee.hits >= 2 && last.melee.takedowns === 1, `melee stats ${JSON.stringify(last.melee)}`);
    assert.ok(last.guns.lr3 && last.guns.lr3.kills === 1 && last.guns.lr3.stk.hound[0] === run.pulls, `gun stats ${JSON.stringify(last.guns.lr3)}`);
    assert.ok(last.guns.lr3.dmg > 0 && last.guns.lr3.ads.shots === run.pulls && last.guns.lr3.range.near[1] === 1, `LR-3 details ${JSON.stringify(last.guns.lr3)}`);
    assert.equal(last.lastGun, "pac4");
    assert.ok(last.dmg.gull >= 12, "damage source was not recorded");
    notes.push(`run log: died to ${last.reason.replace("Killed by ", "")}, LR-3 took ${run.pulls} pulls for a Hound, melee ${last.melee.hits}/${last.melee.swings}`);

    await frames(page, 4);
    await page.evaluate(() => document.querySelector('.m-screen[data-s="dead"] [data-act="totitle"]').click());
    await frames(page, 4);
    await page.waitForFunction(() => T.screen() === "title", null, { timeout: 30000 });
    await page.evaluate(() => document.querySelector('[data-sl="stats"]').click());
    const panel = await page.evaluate(() => {
      const r = document.querySelector(".sl-stats");
      return { open: !r.hidden, text: r.textContent };
    });
    assert.ok(panel.open, "Stats panel did not open");
    assert.match(panel.text, /LR-3/);
    assert.match(panel.text, /Melee/);
    assert.match(panel.text, /Killed by hound/);
    const dl = page.waitForEvent("download", { timeout: 15000 });
    await page.evaluate(() => document.querySelector('[data-st="export"]').click());
    const file = path.join(os.tmpdir(), "saltline-log-test.json");
    await (await dl).saveAs(file);
    const text = report(loadRuns(file));
    fs.unlinkSync(file);
    assert.match(text, /Weapons/);
    assert.match(text, /lr3/);
    assert.match(text, /Handling/);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.querySelector(".sl-stats").hidden), !0, "Escape did not close the Stats panel");
    notes.push("Stats screen lists the run; Export downloads a log that tools/analyze.js reads");

    assert.deepEqual(errors, []);
    await page.close();

    for (const vp of [
      { width: 915, height: 412 },
      { width: 780, height: 360 },
    ]) {
      const t = await openGame(browser, { params: { unlockall: "1" }, viewport: vp, touch: !0 });
      await t.page.evaluate(() => {
        SLCampaign.state.op = "first-light";
        __G.game.start({ skipIntro: true, mode: "mission" });
        SLStealth.settle();
      });
      await t.page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
      await t.page.touchscreen.tap(vp.width / 2, vp.height / 2);
      const lay = await t.page.evaluate(() => {
        const vis = [...document.querySelectorAll(".touch.on .t-btn")].filter((b) => getComputedStyle(b).display !== "none").map((b) => ({ a: b.dataset.a, r: b.getBoundingClientRect() }));
        const m = vis.find((v) => v.a === "melee");
        const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
        const hud = [...document.querySelectorAll(".h-ammo, .h-health")].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
        return {
          found: !!m,
          inside: m && m.r.left >= 0 && m.r.top >= 0 && m.r.right <= innerWidth && m.r.bottom <= innerHeight,
          overlaps: m ? vis.filter((v) => v.a !== "melee" && hit(v.r, m.r)).map((v) => v.a) : [],
          hud: m ? hud.some((r) => hit(r, m.r)) : !1,
        };
      });
      assert.ok(lay.found, "no MELEE touch button");
      assert.ok(lay.inside, `MELEE button off screen at ${vp.width}x${vp.height}`);
      assert.deepEqual(lay.overlaps, [], `MELEE overlaps ${lay.overlaps} at ${vp.width}x${vp.height}`);
      assert.equal(lay.hud, !1, `MELEE covers the ammo or health readout at ${vp.width}x${vp.height}`);
      await t.page.evaluate(() => {
        window.__swings = 0;
        __G.events.on("weapon:melee", () => window.__swings++);
        const b = document.querySelector(".t-melee");
        const r = b.getBoundingClientRect();
        window.__mt = new Touch({ identifier: 7, target: b, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
        b.dispatchEvent(new TouchEvent("touchstart", { touches: [window.__mt], changedTouches: [window.__mt], bubbles: !0, cancelable: !0 }));
      });
      await t.page.waitForFunction(() => window.__swings > 0, null, { timeout: 30000 }).catch(() => {});
      const swung = await t.page.evaluate(() => {
        const b = document.querySelector(".t-melee");
        b.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [window.__mt], bubbles: !0, cancelable: !0 }));
        return window.__swings;
      });
      assert.ok(swung >= 1, "tapping MELEE did not swing");
      notes.push(`touch ${vp.width}x${vp.height}: MELEE on screen, clear of other buttons and the HUD, tap swings`);
      assert.deepEqual(t.errors, []);
      await t.page.close();
    }
    await specialFire(browser, notes);
    return notes;
  },
};
