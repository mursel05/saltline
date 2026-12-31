const assert = require("assert/strict");
const { openGame } = require("../harness");

async function frames(page, k) {
  await page.evaluate((k) => (window.__step = k), k);
  await page.waitForFunction(() => window.__step <= 0, null, { timeout: 120000 });
}

const key = (page, type, code) => page.evaluate(([type, code]) => dispatchEvent(new KeyboardEvent(type, { code, key: code })), [type, code]);

const sim = (page, pred, maxSec) =>
  page.evaluate(
    ([src, maxSec]) => {
      const f = new Function("return (" + src + ")()");
      for (let t = 0; t < maxSec; t += 0.05) {
        if (f()) return !0;
        SLThrow.update(0.05);
      }
      return f();
    },
    [pred.toString(), maxSec],
  );

async function framesUntil(page, fn, max, arg) {
  for (let i = 0; i < max; i += 5) {
    if (await page.evaluate(fn, arg)) return !0;
    await frames(page, 5);
  }
  return page.evaluate(fn, arg);
}

module.exports = {
  name: "throwables",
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
    await page.evaluate(() => {
      T.god();
      __G.enemies.clear();
      T.tp(-3, 6);
      const G = __G;
      const eye = G.player.pos.clone();
      eye.y += 1.6;
      let best = 0;
      for (let a = 0; a < 6.28; a += 0.1) {
        const d = new G.THREE.Vector3(-Math.sin(a), 0.12, -Math.cos(a)).normalize();
        const hit = G.physics.raycast(eye, d, 30);
        const far = hit ? hit.dist : 30;
        far > best && ((best = far), (G.player.yaw = a));
      }
      G.player.pitch = 0.15;
      window.__booms = [];
      __G.events.on("explosion", (e) => window.__booms.push({ x: e.pos.x, y: e.pos.y, z: e.pos.z }));
    });
    await frames(page, 2);
    const counts0 = await page.evaluate(() => SLThrow.counts);
    assert.deepEqual(counts0, { frag: 2, smoke: 2 }, "an op should start with two of each grenade");

    await key(page, "keydown", "KeyG");
    await frames(page, 2);
    const cooking = await page.evaluate(() => ({ holding: SLThrow.holding, state: __G.weapon.state, live: SLThrow.live.length }));
    await key(page, "keyup", "KeyG");
    await frames(page, 6);
    const flying = await page.evaluate(() => {
      const p = SLThrow.live[0];
      return p && { d: Math.hypot(p.pos.x - __G.player.pos.x, p.pos.z - __G.player.pos.z), fuse: p.fuse, counts: SLThrow.counts };
    });
    assert.equal(cooking.holding, "frag", "G did not start a frag throw");
    assert.equal(cooking.state, "throwing", `weapon state while throwing was ${cooking.state}`);
    assert.equal(cooking.live, 0, "the frag left the hand before the key was released");
    assert.ok(flying, "no frag in flight after releasing G");
    assert.ok(flying.d > 0.8, `frag did not travel forward (${flying.d.toFixed(2)} m)`);
    assert.equal(flying.counts.frag, 1);
    const landed = await sim(page, () => SLThrow.live.length === 1 && SLThrow.live[0].rest, 4);
    assert.ok(landed, "frag never came to rest");
    const rest = await page.evaluate(() => {
      const p = SLThrow.live[0];
      return { d: Math.hypot(p.pos.x - __G.player.pos.x, p.pos.z - __G.player.pos.z), y: p.pos.y, ground: __G.physics.groundHeight(p.pos.x, p.pos.z, p.pos.y + 0.5) };
    });
    assert.ok(rest.d > 6 && rest.d < 40, `frag landed ${rest.d.toFixed(1)} m away`);
    assert.ok(Math.abs(rest.y - rest.ground) < 0.3, `frag resting at y ${rest.y.toFixed(2)}, ground ${rest.ground.toFixed(2)}`);
    const blew = await sim(page, () => SLThrow.live.length === 0 && window.__booms.length > 0, 4);
    assert.ok(blew, "frag did not explode after its fuse");
    notes.push(`frag: G throws it ${rest.d.toFixed(1)} m, it rests on the ground and explodes after the fuse`);

    const blast = await page.evaluate(() => {
      const G = __G;
      G.enemies.clear();
      const P = G.player.pos;
      const yaw = G.player.yaw;
      const at = new G.THREE.Vector3(P.x - Math.sin(yaw) * 9, P.y, P.z - Math.cos(yaw) * 9);
      at.y = G.physics.groundHeight(at.x, at.z, 3);
      const gulls = [-1.2, 0, 1.2].map((dx) => {
        const g = G.enemies.spawn("gull", new G.THREE.Vector3(at.x + dx, at.y + 1, at.z + 1.5), { passive: !0 });
        g.pos.set(at.x + dx, at.y + 1, at.z + 1.5);
        return g;
      });
      const blastAt = at.clone();
      blastAt.y += 0.25;
      let spot = null;
      for (let a = 0; a < 6.28 && !spot; a += 0.25) {
        const q = new G.THREE.Vector3(at.x + Math.sin(a) * 3, at.y, at.z + Math.cos(a) * 3);
        q.y = G.physics.groundHeight(q.x, q.z, at.y + 1);
        const aim = q.clone();
        aim.y += 0.5;
        Math.abs(q.y - at.y) < 0.2 && G.physics.lineOfSight(blastAt, aim) && (spot = q);
      }
      const h = G.enemies.spawn("hound", spot.clone(), { passive: !0, state: "patrol" });
      h.pos.copy(spot);
      const hp0 = h.hp;
      SLThrow.frag(at);
      return { gulls: gulls.map((g) => g.alive), hound: h.alive, dmg: hp0 - h.hp, hp0 };
    });
    assert.deepEqual(blast.gulls, [!1, !1, !1], "a frag should kill a group of Gulls within 2 m");
    assert.ok(blast.hound, "a Hound 3 m away should survive one frag");
    assert.ok(blast.dmg > 60 && blast.dmg < blast.hp0, `Hound 3 m away took ${blast.dmg.toFixed(0)} damage`);
    notes.push(`frag damage: 3 Gulls within 2 m die, a Hound at 3 m takes ${blast.dmg.toFixed(0)} of ${blast.hp0}`);

    await frames(page, 4);
    await key(page, "keydown", "KeyG");
    await frames(page, 2);
    const cooked = await sim(page, () => SLThrow.thrown.frag >= 2, 4);
    const cook = await page.evaluate(() => ({ live: SLThrow.live.length, counts: SLThrow.counts, boom: window.__booms[window.__booms.length - 1], p: __G.player.pos }));
    await key(page, "keyup", "KeyG");
    await frames(page, 8);
    assert.ok(cooked, "holding G past the fuse did not set the frag off");
    assert.equal(cook.live, 0, "a frag held past its fuse should explode in the hand, not fly");
    assert.ok(Math.hypot(cook.boom.x - cook.p.x, cook.boom.z - cook.p.z) < 1.2, "the cooked frag exploded away from the player");
    assert.equal(cook.counts.frag, 0);
    notes.push("cooking: holding G for the full 3 s sets the frag off in the hand");

    const sight = await page.evaluate(() => {
      const G = __G;
      G.enemies.clear();
      T.tp(-3, 6);
      G.player.yaw = 0;
      G.player.pitch = 0;
      const P = G.player.pos;
      const eye = new G.THREE.Vector3(P.x, P.y + 1.6, P.z);
      let at = null;
      for (let a = 0; a < 6.28 && !at; a += 0.2) {
        const p = P.clone().add(new G.THREE.Vector3(Math.sin(a) * 12, 0, Math.cos(a) * 12));
        p.y = G.physics.groundHeight(p.x, p.z, 3);
        const t = p.clone();
        t.y += 1.4;
        const d = eye.clone().sub(t);
        !G.physics.raycast(t, d.clone().normalize(), d.length() - 0.1) && G.physics.nav.isWalkable(p.x, p.z) && (at = p);
      }
      const h = G.enemies.spawn("hound", at, { passive: !1, state: "patrol" });
      const yaw = Math.atan2(P.x - at.x, P.z - at.z);
      h.yaw = yaw;
      h.fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      h.mode = "engage";
      window.__sh = h;
      return !!h;
    });
    assert.ok(sight, "could not place a Hound for the smoke test");
    const saw = await framesUntil(page, () => window.__sh.los === !0, 40);
    assert.ok(saw, "Hound never saw the player before the smoke");
    await page.evaluate(() => {
      __G.player.pitch = -1.45;
      dispatchEvent(new KeyboardEvent("keydown", { code: "KeyH", key: "h" }));
    });
    await frames(page, 2);
    await key(page, "keyup", "KeyH");
    const cloud = await sim(page, () => SLThrow.clouds.length > 0 && SLThrow.clouds[0].r > 3.5, 6);
    assert.ok(cloud, "smoke grenade did not make a cloud");
    const blind = await framesUntil(page, () => window.__sh.los === !1, 20);
    const where = await page.evaluate(() => ({ c: SLThrow.clouds[0], p: __G.player.pos, counts: SLThrow.counts }));
    assert.ok(Math.hypot(where.c.pos.x - where.p.x, where.c.pos.z - where.p.z) < 3, "smoke thrown at the feet landed far away");
    assert.ok(blind, "smoke did not block the Hound's sight");
    assert.equal(where.counts.smoke, 1);
    const clears = await sim(page, () => SLThrow.clouds.length === 0, 15);
    assert.ok(clears, "smoke cloud never cleared");
    notes.push("smoke: H at the feet blocks an engaged Hound's sight line, cloud clears after 12 s");

    await page.evaluate(() => {
      __G.enemies.clear();
      window.__random = Math.random;
      Math.random = () => 0;
      SLPickups.drop("ammo", __G.player.pos, 0);
    });
    await frames(page, 4);
    const refilled = await page.evaluate(() => {
      const box = SLThrow.counts;
      Math.random = () => 0.99;
      const next = [SLThrow.refill(), SLThrow.refill(), SLThrow.refill()];
      Math.random = window.__random;
      return { box, next, full: SLThrow.counts };
    });
    assert.deepEqual(refilled.box, { frag: 1, smoke: 1 }, "an ammo pickup should give one grenade back");
    assert.deepEqual(refilled.next, ["smoke", "frag", null], "a refill should pick at random among the kinds that are not full");
    assert.deepEqual(refilled.full, { frag: 2, smoke: 2 });
    notes.push("an ammo pickup gives back one grenade: frag or smoke at random, never one that is full");

    const run = await page.evaluate(() => SLStats.current);
    assert.ok(run.grenades.frag >= 2 && run.grenades.smoke === 1, `throws not logged ${JSON.stringify(run.grenades)}`);
    assert.ok(run.grenades.kills >= 3 && run.killsBy.frag >= 3, `frag kills not credited ${JSON.stringify(run.grenades)} ${JSON.stringify(run.killsBy)}`);
    assert.ok(!run.guns || !Object.values(run.guns).some((g) => g.hits > g.shots), "frag hits were counted as gun hits");
    notes.push(`run log: ${run.grenades.frag} frags, ${run.grenades.kills} frag kills, ${run.grenades.smoke} smoke`);

    assert.deepEqual(errors, []);
    await page.close();

    for (const vp of [
      { width: 915, height: 412 },
      { width: 780, height: 360 },
    ]) {
      const t = await openGame(browser, { params: { unlockall: "1" }, viewport: vp, touch: !0, storage: { "saltline.touch": { custom: { landscape: { smoke: { o: 0.8 } } } } } });
      await t.page.evaluate(() => {
        SLCampaign.state.op = "first-light";
        __G.game.start({ skipIntro: true, mode: "mission" });
        SLStealth.settle();
      });
      await t.page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
      await t.page.touchscreen.tap(vp.width / 2, vp.height / 2);
      await t.page.waitForFunction(() => document.querySelector(".t-frag") && document.querySelector(".t-frag").dataset.n === "2", null, { timeout: 30000 });
      const lay = await t.page.evaluate(() => {
        const vis = [...document.querySelectorAll(".touch.on .t-btn")].filter((b) => getComputedStyle(b).display !== "none").map((b) => ({ a: b.dataset.a, r: b.getBoundingClientRect() }));
        const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
        const hud = [...document.querySelectorAll(".h-ammo, .h-health")].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
        return ["frag", "smoke"].map((id) => {
          const m = vis.find((v) => v.a === id);
          return {
            id,
            found: !!m,
            inside: m && m.r.left >= 0 && m.r.top >= 0 && m.r.right <= innerWidth && m.r.bottom <= innerHeight,
            overlaps: m ? vis.filter((v) => v.a !== id && hit(v.r, m.r)).map((v) => v.a) : [],
            hud: m ? hud.some((r) => hit(r, m.r)) : !1,
          };
        });
      });
      for (const b of lay) {
        assert.ok(b.found, `no ${b.id} touch button`);
        assert.ok(b.inside, `${b.id} button off screen at ${vp.width}x${vp.height}`);
        assert.deepEqual(b.overlaps, [], `${b.id} overlaps ${b.overlaps} at ${vp.width}x${vp.height}`);
        assert.equal(b.hud, !1, `${b.id} covers the HUD at ${vp.width}x${vp.height}`);
      }
      const hudHidden = await t.page.evaluate(() => {
        const h = document.querySelector(".h-throw");
        return !h || h.hidden;
      });
      assert.ok(hudHidden, "the keyboard grenade counter should be hidden on touch");
      await t.page.evaluate(() => {
        const b = document.querySelector(".t-smoke");
        const r = b.getBoundingClientRect();
        window.__tt = new Touch({ identifier: 9, target: b, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
        b.dispatchEvent(new TouchEvent("touchstart", { touches: [window.__tt], changedTouches: [window.__tt], bubbles: !0, cancelable: !0 }));
      });
      await t.page.waitForFunction(() => SLThrow.holding === "smoke" || SLThrow.thrown.smoke > 0, null, { timeout: 30000 }).catch(() => {});
      await t.page.evaluate(() => {
        const b = document.querySelector(".t-smoke");
        b.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [window.__tt], bubbles: !0, cancelable: !0 }));
      });
      await t.page.waitForFunction(() => SLThrow.thrown.smoke > 0, null, { timeout: 30000 }).catch(() => {});
      const tossed = await t.page.evaluate(() => ({ n: SLThrow.thrown.smoke, label: document.querySelector(".t-smoke").dataset.n }));
      assert.equal(tossed.n, 1, "tapping SMOKE did not throw a smoke grenade");
      assert.equal(tossed.label, "1", "SMOKE button count did not update");
      const spent = await t.page.evaluate(() => {
        const alpha = (id) => +getComputedStyle(document.querySelector(`.t-${id}`)).opacity;
        const both = () => ({ frag: alpha("frag"), smoke: alpha("smoke") });
        const full = both();
        for (const id of ["frag", "smoke"]) document.querySelector(`.t-${id}`).classList.add("empty");
        const empty = both();
        for (const id of ["frag", "smoke"]) document.querySelector(`.t-${id}`).classList.remove("empty");
        return { full, empty };
      });
      assert.ok(Math.abs(spent.full.smoke - 0.8) < 0.01, `the layout's opacity is not used: ${JSON.stringify(spent)}`);
      for (const id of ["frag", "smoke"]) assert.ok(spent.empty[id] < spent.full[id] / 2, `an empty ${id} button does not look empty: ${JSON.stringify(spent)}`);
      notes.push(`touch ${vp.width}x${vp.height}: FRAG and SMOKE on screen, clear of other buttons and the HUD, tap throws`);
      assert.deepEqual(t.errors, []);
      await t.page.close();
    }
    return notes;
  },
};
