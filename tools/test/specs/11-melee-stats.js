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
    return notes;
  },
};
