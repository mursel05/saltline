const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
const { openGame, reloadGame, root } = require("../harness");

const ORIGIN = "https://saltline.test";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };

async function serveOverHttps(context) {
  await context.route(`${ORIGIN}/**`, (route) => {
    const rel = new URL(route.request().url()).pathname.replace(/^\/+/, "") || "index.html";
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: "" });
    route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" });
  });
}

const checks = {
  async "quitting after a death clears the red edges"(page) {
    const r = await page.evaluate(() => {
      const G = __G;
      const post = () => ({ damage: G.render.post.damage, lowHealth: G.render.post.lowHealth });
      T.start("first-light");
      G.player.invulnerable = false;
      G.player.damage(1e4, null, "test");
      T.sim(40);
      const dead = post();
      document.querySelector('.m-screen[data-s="dead"] [data-act="totitle"]').click();
      T.sim(5);
      return { dead, state: G.game.state, title: post() };
    });
    assert.ok(r.dead.lowHealth > 0.5, `no red edges while dead: ${JSON.stringify(r)}`);
    assert.equal(r.state, "title");
    assert.deepEqual(r.title, { damage: 0, lowHealth: 0 }, "the home page keeps the red edges");
    return "the home page is clear after a death";
  },

  async "the Mastiff leaves the start alone"(page) {
    const r = await page.evaluate(() => {
      const G = __G;
      const run = (act) => {
        T.start("saltline-zero");
        for (const e of G.enemies.list.filter((e) => !e.isBoss)) e._deactivate();
        const boss = SLBosses.list[0];
        const from = boss.pos.clone();
        const step = (n) => {
          for (let i = 0; i < n; i++) (boss._update(0.05), SLBosses.update(0.05));
        };
        step(20 * 20);
        const waiting = { state: boss.state, moved: boss.pos.distanceTo(from), health: G.player.health, away: G.player.pos.distanceTo(from) };
        act(boss);
        step(2);
        return { waiting, after: boss.state };
      };
      return {
        near: run(() => T.tp(-12, 7)),
        shot: run((boss) => boss.damage(10, boss.pos.clone(), new G.THREE.Vector3(1, 0, 0), "body")),
      };
    });
    for (const [how, { waiting, after }] of Object.entries(r)) {
      assert.ok(waiting.away > 40, "test setup: the start is close to the Mastiff");
      assert.equal(waiting.state, "guard");
      assert.ok(waiting.moved < 0.5, `it walked ${waiting.moved} m`);
      assert.equal(waiting.health, 100, "it hit a player at the start");
      assert.equal(after, "walk", `${how}: it did not wake up`);
    }
    return "the Mastiff guards the road until you come close or shoot it";
  },

  async "hostage health comes back"(page) {
    const r = await page.evaluate(() => {
      T.start("dockworker");
      T.god();
      __G.enemies.clear();
      T.holdAt(T.marker("hostage").pos, 2.8);
      __G.enemies.clear();
      const hp = () => parseFloat(document.querySelector(".sl-bar.hostage i").style.width);
      const pos = () => SLMissions.markers().find((m) => m.id === "hostage").pos;
      const blast = () => (__G.events.emit("explosion", { pos: pos().clone(), size: 1 }), T.tick(1));
      const delay = Nt.regenDelay;
      const out = { delay, rate: Nt.regenRate };
      blast();
      out.hurt = hp();
      T.tick(Math.round((delay - 0.6) / 0.1));
      out.beforeDelay = hp();
      T.tick(12);
      out.afterDelay = hp();
      blast();
      const low = hp();
      T.tick(Math.round((delay - 0.6) / 0.1));
      out.delayRestarts = hp() === low;
      T.tick(80);
      out.full = hp();
      return out;
    });
    assert.ok(r.hurt < 60, `the blast left ${r.hurt}`);
    assert.equal(r.beforeDelay, r.hurt, "health came back before the delay was over");
    assert.ok(r.afterDelay > r.hurt, `still ${r.afterDelay} after ${r.delay}s without damage`);
    assert.ok(r.delayRestarts, "a new hit does not restart the delay");
    assert.equal(r.full, 100);
    return `hostage regenerates ${r.rate}/s after ${r.delay}s without damage, like the player`;
  },

  async "an empty magazine always reloads"(page) {
    const r = await page.evaluate(() => {
      const G = __G;
      const W = G.weapon;
      const key = (code, n) => {
        dispatchEvent(new KeyboardEvent("keydown", { code, key: code }));
        T.sim(n);
        dispatchEvent(new KeyboardEvent("keyup", { code, key: code }));
      };
      const ready = (slot) => {
        T.start("first-light");
        T.god();
        G.enemies.clear();
        T.sim(30);
        if (slot === 1) (key("Digit2", 1), T.sim(40));
        return W.slots[slot];
      };
      const out = {};
      for (const slot of [0, 1]) {
        const s = ready(slot);
        s.ammo = 1;
        key("Enter", 1);
        const emptied = s.ammo;
        T.sim(90);
        out[slot ? "pistolLastRound" : "rifleLastRound"] = [emptied, s.ammo === s.magSize];
      }
      let s = ready(0);
      s.ammo = 1;
      key("Enter", 1);
      key("Digit2", 1);
      T.sim(40);
      key("Digit1", 1);
      T.sim(130);
      out.afterSwap = s.ammo === s.magSize;
      s = ready(0);
      const reserve = s.reserve;
      s.ammo = 1;
      s.reserve = 0;
      key("Enter", 1);
      T.sim(60);
      out.noReserve = s.ammo;
      s.reserve = reserve;
      T.sim(90);
      out.afterPickup = s.ammo === s.magSize;
      return out;
    });
    assert.deepEqual(r.rifleLastRound, [0, true], "rifle: releasing fire on the last round leaves the magazine empty");
    assert.deepEqual(r.pistolLastRound, [0, true], "pistol: the last round does not start a reload");
    assert.ok(r.afterSwap, "swapping away and back leaves the magazine empty");
    assert.equal(r.noReserve, 0);
    assert.ok(r.afterPickup, "an empty gun does not reload when ammo is picked up");
    return "auto reload: last round, weapon swap, ammo pickup";
  },

  async "fire cancels a reload"(page) {
    const r = await page.evaluate(() => {
      const G = __G;
      const W = G.weapon;
      const down = (code) => dispatchEvent(new KeyboardEvent("keydown", { code, key: code }));
      const up = (code) => dispatchEvent(new KeyboardEvent("keyup", { code, key: code }));
      const tap = (code) => (down(code), T.sim(1), up(code), T.sim(1));
      const fresh = (slot, ammo) => {
        T.start("first-light");
        T.god();
        G.enemies.clear();
        T.sim(30);
        slot && (tap("Digit2"), T.sim(40));
        W.slots[slot].ammo = ammo;
        return W.slots[slot];
      };
      const out = {};
      for (const slot of [0, 1]) {
        const s = fresh(slot, 5);
        tap("KeyR");
        T.sim(6);
        const was = W.state;
        tap("Enter");
        out[slot ? "pistol" : "rifle"] = { was, now: W.state, fired: 5 - s.ammo };
      }
      let s = fresh(0, 20);
      down("Enter");
      T.sim(2);
      down("KeyR");
      T.sim(1);
      up("KeyR");
      T.sim(4);
      out.heldFire = W.state;
      up("Enter");
      s = fresh(0, 0);
      tap("KeyR");
      T.sim(6);
      tap("Enter");
      out.empty = W.state;
      T.sim(90);
      out.emptyDone = s.ammo === s.magSize;
      return out;
    });
    for (const gun of ["rifle", "pistol"]) {
      assert.equal(r[gun].was, "reloading");
      assert.notEqual(r[gun].now, "reloading", `${gun}: the tap did not cancel the reload`);
      assert.ok(r[gun].fired >= 1, `${gun}: the tap did not fire`);
    }
    assert.equal(r.heldFire, "reloading", "a trigger that was already held cancels the reload");
    assert.equal(r.empty, "reloading", "an empty gun must keep reloading");
    assert.ok(r.emptyDone);
    return "fire tap cancels a reload and shoots; a held trigger and an empty gun do not";
  },

  async "holdout lets you pick guns"(page) {
    await page.evaluate(() => __G.game.toTitle && __G.game.toTitle());
    await reloadGame(page);
    await page.click('[data-sl="holdout"]');
    const before = await page.evaluate(() => ({ state: __G.game.state, view: SLCampaign.view, list: getComputedStyle(document.querySelector(".sl-op-list")).display, name: document.querySelector(".sl-op-detail .sl-d-name").textContent }));
    assert.equal(before.state, "title", "Holdout starts without showing the loadout");
    assert.deepEqual([before.view, before.list, before.name], ["holdout", "none", "Holdout"]);
    const normal = page.viewportSize();
    for (const size of [{ width: 915, height: 412 }, { width: 780, height: 360 }]) {
      await page.setViewportSize(size);
      const hidden = await page.evaluate(() => {
        const box = document.querySelector(".sl-op-detail").getBoundingClientRect();
        const guns = [...document.querySelectorAll('.sl-op-detail [data-slot="primary"] .sl-gun, .sl-op-detail [data-slot="sidearm"] .sl-gun')].filter((b) => {
          const r = b.getBoundingClientRect();
          return r.top < box.top - 1 || r.bottom > box.bottom + 1 || r.right > box.right + 1;
        });
        const areas = [...document.querySelectorAll("[data-area]")];
        const unreachable = areas.filter((b) => {
          const r = b.getBoundingClientRect();
          return r.height < 32 || r.top < 0 || r.left < 0 || r.right > innerWidth || !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
        return { areas: areas.map((b) => b.dataset.area), hidden: [...guns.map((b) => b.dataset.gun), ...unreachable.map((b) => b.dataset.area)] };
      });
      assert.deepEqual(hidden.areas, ["yard", "ship", "island"], "the Holdout screen does not offer all three areas");
      assert.deepEqual(hidden.hidden, [], `hidden or too small at ${size.width}x${size.height}: ${hidden.hidden}`);
    }
    await page.setViewportSize({ width: 412, height: 915 });
    const spill = await page.evaluate(() => [...document.querySelectorAll(".sl-ops-foot .btn, [data-area]")].filter((b) => b.getBoundingClientRect().right > innerWidth).map((b) => b.textContent));
    assert.deepEqual(spill, [], `buttons run off a portrait phone: ${spill}`);
    await page.setViewportSize(normal);
    const picked = await page.evaluate(() => {
      const other = [...document.querySelectorAll('[data-slot="primary"] .sl-gun:not(.locked)')].find((b) => !b.classList.contains("on"));
      other.click();
      return other.dataset.gun;
    });
    await page.click('[data-sl="deploy"]');
    await page.waitForFunction(() => {
      window.__step = Math.max(window.__step || 0, 2);
      return ["intro", "playing"].includes(__G.game.state);
    }, null, { timeout: 60000 });
    const run = await page.evaluate(() => ({ mode: __G.game.run.mode, gun: __G.weapon.slots[0].gunId || (__G.weapon.slots[0].def && __G.weapon.slots[0].def.gunId) || SLArsenal.equipped }));
    assert.equal(run.mode, "holdout");
    const primary = await page.evaluate(() => SLCampaign.primary());
    assert.equal(primary, picked);
    return `Holdout opens a loadout screen and starts with the chosen gun (${picked})`;
  },

  async "the governor aims for the display's rate"(page) {
    const r = await page.evaluate(() => {
      const play = (hz, cost, preset = "ultra", seconds = 60, hitch = 0) => {
        const gov = SLGovernor.create({ rate: () => hz });
        const out = { preset, slowest: 0 };
        let t = 0;
        let late = 0;
        let frames = 0;
        let drawn = 0;
        while (t < seconds) {
          const gpu = cost * gov.scale ** 2 * 0.8 + cost * 0.2;
          const slot = 1000 / hz;
          const ms = Math.max(slot, gpu * 1.02) + (hitch && ++drawn % 45 === 0 ? hitch : 0);
          t += ms / 1000;
          if (t > seconds / 2) ((late += ms), frames++);
          const d = gov.frame(ms, out.preset);
          d && d.drop && (out.preset = d.drop);
        }
        return { ...out, fps: Math.round((1000 * frames) / late), scale: gov.scale, goal: gov.goal };
      };
      return { phone: play(120, 21), strong: play(120, 7), weak: play(120, 40, "ultra", 120), desk: play(60, 14), desk22: play(60, 22), desk18: play(60, 18), hitches: play(60, 12, "low", 60, 33), hopeless: play(60, 90, "medium", 60) };
    });
    assert.ok(r.phone.fps >= 84, `a 120 Hz phone that needs 21 ms at full resolution stays at ${r.phone.fps} FPS`);
    assert.equal(r.phone.preset, "ultra");
    assert.deepEqual([r.strong.scale, r.strong.fps], [1, 120]);
    assert.ok(r.weak.goal === 1 && r.weak.fps >= 50, `slow phone: ${JSON.stringify(r.weak)}`);
    assert.deepEqual([r.desk.scale, r.desk.fps], [1, 60]);
    assert.ok(r.desk22.fps >= 57, `60 Hz screen: ${r.desk22.fps} FPS`);
    assert.ok(r.desk18.fps >= 58 && r.desk18.scale >= 0.85, `60 Hz screen, almost fast enough: ${JSON.stringify(r.desk18)}`);
    assert.equal(r.hitches.scale, 1, "one long frame a second costs resolution");
    assert.equal(r.hopeless.preset, "low");
    return `governor: a phone stuck at 45 FPS now runs at ${r.phone.fps} (${Math.round(r.phone.scale * 100)}% resolution); one that can't do 90 settles at ${r.weak.fps}`;
  },

  async "the saved preset decides the textures"(page) {
    const r = {};
    await page.evaluate(() => {
      localStorage.setItem("saltline.settings.v1", JSON.stringify({ quality: "medium" }));
      history.replaceState(null, "", location.href.replace("q=low", "q=&dynres=0"));
    });
    await reloadGame(page);
    r.boot = await page.evaluate(() => ({ name: __G.quality.name, tex: __G.quality.tex, mb: __G.mats.stats().textureMB, flag: localStorage.getItem("saltline.boot"), restart: !document.querySelector('[data-row="qrestart"]').hidden }));
    r.changed = await page.evaluate(() => {
      document.querySelector('[data-q="low"]').click();
      return { name: __G.quality.name, restart: !document.querySelector('[data-row="qrestart"]').hidden };
    });
    await page.evaluate(() => {
      localStorage.setItem("saltline.settings.v1", JSON.stringify({ quality: "ultra" }));
      localStorage.setItem("saltline.boot", "2");
    });
    await reloadGame(page);
    r.guard = await page.evaluate(() => __G.quality.name);
    await page.evaluate(() => {
      localStorage.removeItem("saltline.boot");
      localStorage.removeItem("saltline.settings.v1");
    });
    assert.deepEqual([r.boot.name, r.boot.tex, r.boot.flag, r.boot.restart], ["medium", 1024, null, false]);
    assert.deepEqual(r.changed, { name: "low", restart: true }, "changing the preset does not offer a restart");
    assert.equal(r.guard, "low", "a preset that failed to load twice is used again");
    return `the saved preset loads its own textures (${r.boot.mb} MB on Medium); changing it offers a restart; two failed loads fall back to Low`;
  },
};

module.exports = {
  name: "player-reports",
  async run(browser) {
    const notes = [];
    const failures = [];
    const attempt = async (name, fn) => {
      try {
        notes.push(await fn());
      } catch (e) {
        failures.push(`${name}: ${e.message}`);
      }
    };
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    for (const [name, fn] of Object.entries(checks)) await attempt(name, () => fn(page));
    assert.deepEqual(errors, []);
    await page.close();

    const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    await serveOverHttps(phone);
    const mobile = await phone.newPage();
    await mobile.addInitScript(() => {
      window.__fs = 0;
      window.__lock = [];
      Element.prototype.requestFullscreen = function () {
        window.__fs++;
        Object.defineProperty(document, "fullscreenElement", { configurable: true, value: this });
        document.dispatchEvent(new Event("fullscreenchange"));
        return Promise.resolve();
      };
      if (screen.orientation) screen.orientation.lock = (o) => (window.__lock.push(o), Promise.resolve());
    });
    await mobile.goto(`${ORIGIN}/?noaudio=1&q=low`, { waitUntil: "domcontentloaded", timeout: 300000 });
    await mobile.waitForSelector("#boot.done", { timeout: 300000 });
    await mobile.waitForTimeout(600);

    await attempt("install button", async () => {
      const shown = () => mobile.evaluate(() => [...document.querySelectorAll('[data-act="install"]')].some((b) => b.getClientRects().length > 0));
      assert.ok(await shown(), "no Install button on a phone");
      await mobile.evaluate(() => {
        const e = new Event("beforeinstallprompt", { cancelable: true });
        window.__prompted = 0;
        e.prompt = () => (window.__prompted++, Promise.resolve());
        e.userChoice = Promise.resolve({ outcome: "accepted" });
        dispatchEvent(e);
        window.__kept = e.defaultPrevented;
      });
      await mobile.evaluate(() => [...document.querySelectorAll('[data-act="install"]')].find((b) => b.getClientRects().length > 0).click());
      assert.deepEqual(await mobile.evaluate(() => [window.__kept, window.__prompted]), [true, 1], "the button does not open the install prompt");
      await mobile.evaluate(() => dispatchEvent(new Event("appinstalled")));
      assert.ok(!(await shown()), "the button stays after the app is installed");
      return "Install button on phones: opens the browser prompt, hides once installed";
    });

    await attempt("first tap goes full screen", async () => {
      const before = await mobile.evaluate(() => window.__fs);
      assert.equal(before, 0);
      await mobile.touchscreen.tap(206, 120);
      const after = await mobile.evaluate(() => ({ fs: window.__fs, lock: window.__lock }));
      assert.equal(after.fs, 1, "the first tap on the title does not open full screen");
      assert.deepEqual(after.lock, ["landscape"]);
      await mobile.touchscreen.tap(206, 120);
      assert.equal(await mobile.evaluate(() => window.__fs), 1);
      return "first tap on a phone opens full screen and locks landscape";
    });
    await phone.close();

    assert.deepEqual(failures, []);
    return notes;
  },
};
