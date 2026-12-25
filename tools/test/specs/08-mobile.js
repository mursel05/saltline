const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

const W = 800;
const H = 400;

async function center(page, sel) {
  return page.evaluate((sel) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
  }, sel);
}

async function touch(cdp, type, x, y) {
  await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
}

async function drag(cdp, from, to) {
  await touch(cdp, "touchStart", from.x, from.y);
  for (let i = 1; i <= 6; i++) await touch(cdp, "touchMove", from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y - from.y) * i) / 6);
  await touch(cdp, "touchEnd");
}

async function playing(page) {
  await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
}

module.exports = {
  name: "mobile",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: W, height: H }, touch: true });
    const bars = await page.evaluate(() =>
      [...document.querySelectorAll(".m-bars i")].map((b) => b.getBoundingClientRect()).filter((r) => r.height > 0 && r.bottom > 0 && r.top < innerHeight).map((r) => Math.round(r.height)),
    );
    assert.deepEqual(bars, [], `black bars take height from the phone title screen: ${bars}px`);
    const canvas = await page.evaluate(() => {
      const r = __G.renderer.domElement.getBoundingClientRect();
      return [r.top, r.height];
    });
    assert.deepEqual(canvas, [0, H], "the picture must fill the phone's height");
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(() => {
      window.__fs = 0;
      const el = document.getElementById("app");
      el.requestFullscreen = () => {
        window.__fs++;
        return Promise.resolve();
      };
    });
    await page.tap("body", { position: { x: W / 2, y: H / 2 } });

    await page.tap('[data-act="settings"]');
    await page.waitForSelector('[data-row="tlayout"]:not([hidden])', { timeout: 30000 });
    assert.ok(await page.isVisible('[data-row="autofs"]'), "auto fullscreen row hidden on touch");
    await page.tap('[data-act="touch-layout"]');
    await page.waitForSelector(".sl-tedit", { timeout: 30000 });

    const fire0 = await center(page, ".sl-tedit .t-fire");
    await drag(cdp, fire0, { x: 300, y: 150 });
    const saved = await page.evaluate(() => SLMobile.state.custom.landscape.fire);
    assert.ok(Math.abs(saved.x * 800 - 300) <= 4 && Math.abs(saved.y * 400 - 150) <= 4, `drag saved ${JSON.stringify(saved)}`);
    await page.evaluate(() => {
      const r = document.querySelector("#te-size");
      r.value = "130";
      r.dispatchEvent(new Event("input", { bubbles: true }));
      const o = document.querySelector("#te-op");
      o.value = "60";
      o.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await page.evaluate(() => {
      const b = document.querySelector(".sl-tedit-bar").getBoundingClientRect();
      SLMobile.state.custom.landscape.jump = { x: (b.left + b.width / 2) / innerWidth, y: (b.top + b.height / 2) / innerHeight };
      SLMobile.closeEditor();
      SLMobile.openEditor();
    });
    const hidden = await center(page, ".sl-tedit .t-jump");
    const coveredBy = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest(".sl-tedit-bar") !== null, hidden);
    assert.ok(coveredBy, "test setup: jump should start under the panel");
    const headBox = await page.evaluate(() => {
      const r = document.querySelector(".sl-tedit-grip").getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await drag(cdp, headBox, { x: headBox.x - 150, y: headBox.y + 200 });
    const reachable = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest(".t-jump") !== null, hidden);
    assert.ok(reachable, "jump still covered after moving the panel");
    await drag(cdp, hidden, { x: 600, y: 120 });
    const jump = await page.evaluate(() => SLMobile.state.custom.landscape.jump);
    assert.ok(Math.abs(jump.x * W - 600) <= 4 && Math.abs(jump.y * H - 120) <= 4, `jump moved to ${JSON.stringify(jump)}`);
    await page.tap('.sl-tedit [data-te="min"]');
    assert.equal(await page.isVisible(".sl-tedit-bar .seg"), false, "minimize did not collapse the panel");
    await page.tap('.sl-tedit [data-te="min"]');
    assert.ok(await page.isVisible(".sl-tedit-bar .seg"), "expand did not restore the panel");
    notes.push("panel drags off a covered button; minimize/expand work");
    await page.tap('.sl-tedit [data-stickmode="fixed"]');
    assert.ok(await page.isVisible(".sl-tedit .t-stickpad"), "Fixed stick did not show the stick in the editor");
    assert.equal(await page.isVisible(".sl-tedit-zone"), false, "the floating zone should hide in fixed mode");
    await page.tap('.sl-tedit [data-te="min"]');
    const pad = await center(page, ".sl-tedit .t-stickpad");
    const padFree = await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y).closest(".t-stickpad"), pad);
    assert.ok(padFree, "test setup: the stick is covered in the editor");
    await drag(cdp, pad, { x: 180, y: 260 });
    await page.tap('.sl-tedit [data-te="min"]');
    const stick = await page.evaluate(() => ({ mode: SLMobile.state.stick, pos: SLMobile.state.custom.landscape.stick }));
    assert.equal(stick.mode, "fixed");
    assert.ok(stick.pos && Math.abs(stick.pos.x * W - 180) <= 4 && Math.abs(stick.pos.y * H - 260) <= 4, `stick saved at ${JSON.stringify(stick.pos)}`);
    notes.push("editor: Fixed stick mode, stick dragged and saved");
    await page.tap('.sl-tedit [data-te="done"]');
    assert.equal(await page.$(".sl-tedit"), null, "editor did not close");
    notes.push(`editor drag saved fire at (${Math.round(saved.x * W)}, ${Math.round(saved.y * H)})`);

    await reloadGame(page);
    await page.evaluate(() => {
      window.__fs = 0;
      document.getElementById("app").requestFullscreen = function () {
        window.__fs++;
        Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => (window.__left ? null : this) });
        document.dispatchEvent(new Event("fullscreenchange"));
        return Promise.resolve();
      };
    });
    await page.tap("body", { position: { x: W / 2, y: H / 2 } });
    assert.equal(await page.evaluate(() => window.__fs), 1, "the first tap did not request fullscreen");
    await page.evaluate(() => {
      window.__left = true;
      document.dispatchEvent(new Event("fullscreenchange"));
    });
    await page.tap('[data-sl="campaign"]');
    for (const [width, height] of [[891, 411], [780, 360], [1024, 600]]) {
      await page.setViewportSize({ width, height });
      const text = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const panel = box(".sl-op-detail");
        const grid = box(".sl-d-grid");
        const map = box(".sl-map");
        return { used: grid.width / panel.width, below: grid.top >= map.bottom, spill: document.querySelector(".sl-op-detail").scrollWidth - document.querySelector(".sl-op-detail").clientWidth };
      });
      assert.ok(text.used > 0.85 && text.below && text.spill <= 0, `the briefing is squeezed at ${width}x${height}: ${JSON.stringify(text)}`);
    }
    await page.setViewportSize({ width: W, height: H });
    notes.push("objectives and threats use the full panel width on phones");
    assert.equal(await page.evaluate(() => window.__fs), 1, "a menu tap forced fullscreen back on after the player left it");
    await page.evaluate(() => {
      document.getElementById("app").requestFullscreen = () => {
        window.__fs++;
        return Promise.resolve();
      };
    });
    await page.tap('[data-sl="deploy"]');
    await page.waitForFunction(() => ["intro", "playing"].includes(__G.game.state), null, { timeout: 90000 });
    assert.equal(await page.evaluate(() => window.__fs), 2, "Deploy tap did not request fullscreen");
    notes.push("first tap and Deploy request fullscreen on touch; leaving it is respected in menus");

    await page.evaluate(() => T.start("first-light"));
    await playing(page);
    await page.evaluate(() => T.god());
    await page.waitForFunction(() => document.querySelector(".touch.on .t-fire"), null, { timeout: 30000 });
    const fire = await center(page, ".touch.on .t-fire");
    const style = await page.evaluate(() => getComputedStyle(document.querySelector(".touch.on .t-fire")).opacity);
    assert.ok(Math.abs(fire.x - 300) <= 5 && Math.abs(fire.y - 150) <= 5, `fire after reload at ${fire.x},${fire.y}`);
    assert.ok(Math.abs(fire.w - 60 * 1.3) < 1, `fire size ${fire.w}`);
    assert.equal(style, "0.6");
    notes.push(`layout persists after reload (fire ${Math.round(fire.w)} px, opacity ${style})`);

    const ring = await page.evaluate(() => {
      const el = document.querySelector(".touch.on .t-stick");
      const r = el.querySelector(".t-ring").getBoundingClientRect();
      return { on: el.classList.contains("on") && el.classList.contains("fixed"), x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    assert.ok(ring.on, "fixed stick is not shown during play");
    assert.ok(Math.abs(ring.x - 180) <= 5 && Math.abs(ring.y - 260) <= 5, `fixed stick at ${ring.x},${ring.y}`);
    await touch(cdp, "touchStart", 195, 262);
    await touch(cdp, "touchMove", 240, 262);
    const moveX = await page.evaluate(() => __G.input.move.x);
    await touch(cdp, "touchEnd");
    assert.ok(moveX > 0.6, `pushing the fixed stick right gave move.x ${moveX}`);
    const after = await page.evaluate(() => document.querySelector(".touch.on .t-stick").classList.contains("on"));
    assert.ok(after, "fixed stick hid after the thumb lifted");
    notes.push("fixed stick stays at its saved spot, pushing it moves the player");

    const lean = await center(page, ".t-leanR");
    await touch(cdp, "touchStart", lean.x, lean.y);
    await page.waitForFunction(() => __G.player.lean > 0.5, null, { timeout: 60000 });
    await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => __G.input.lean === 1), "lean released while still held");
    await touch(cdp, "touchEnd");
    await page.waitForFunction(() => Math.abs(__G.player.lean) < 0.1, null, { timeout: 60000 });
    notes.push("touch lean is hold-to-peek by default");

    const until = (fn, want, msg) =>
      page.waitForFunction(({ src, want }) => new Function("return " + src)() === want, { src: fn, want }, { timeout: 60000 }).catch(() => {
        throw new Error(msg);
      });
    const held = async (sel, fn, msg) => {
      const p = await center(page, sel);
      await touch(cdp, "touchStart", p.x, p.y);
      await until(fn, true, msg + " (press)");
      await touch(cdp, "touchEnd");
      await until(fn, false, msg + " (release)");
    };
    const tapped = async (sel, fn, want, msg) => {
      await page.tap(sel);
      await until(fn, want, msg);
    };
    assert.ok(await page.isVisible(".touch.on .t-crouch"), "no crouch button");
    await tapped(".touch.on .t-crouch", "__G.input.crouch", true, "crouch tap did not toggle on");
    await page.waitForFunction(() => __G.player.crouching, null, { timeout: 30000 });
    await tapped(".touch.on .t-crouch", "__G.input.crouch", false, "crouch tap did not toggle off");
    await tapped(".touch.on .t-ads", "__G.input.ads", true, "aim tap did not toggle on");
    await tapped(".touch.on .t-ads", "__G.input.ads", false, "aim tap did not toggle off");
    await page.evaluate(() => (SLMobile.setMode("ads", "hold"), SLMobile.setMode("crouch", "hold"), SLMobile.setMode("lean", "tap")));
    await held(".touch.on .t-ads", "__G.input.ads", "aim hold mode");
    await held(".touch.on .t-crouch", "__G.input.crouch", "crouch hold mode");
    await tapped(".touch.on .t-leanR", "__G.input.lean", 1, "lean tap right");
    await tapped(".touch.on .t-leanL", "__G.input.lean", -1, "lean tap switches side");
    await tapped(".touch.on .t-leanL", "__G.input.lean", 0, "lean tap off");
    const saved2 = await page.evaluate(() => JSON.parse(localStorage.getItem("saltline.touch")).modes);
    assert.deepEqual(saved2, { ads: "hold", lean: "tap", crouch: "hold" });
    notes.push("crouch button; aim/peek/crouch work in both hold and tap modes, saved");

    const presets = await page.evaluate(() => {
      const r = (sel) => {
        const b = document.querySelector(sel).getBoundingClientRect();
        return [(b.left + b.width / 2) / innerWidth, (b.top + b.height / 2) / innerHeight];
      };
      SLMobile.setPreset("left");
      const left = { fire: r(".touch.on .t-fire"), stick: __G.input.stickRight, custom: Object.keys(SLMobile.state.custom.landscape).length };
      SLMobile.setPreset("claw");
      const claw = { fire: r(".touch.on .t-fire"), ads: r(".touch.on .t-ads"), stick: __G.input.stickRight };
      SLMobile.setPreset("default");
      const def = r(".touch.on .t-fire");
      return { left, claw, def };
    });
    assert.ok(presets.left.fire[0] < 0.5 && presets.left.stick === true && presets.left.custom === 0, JSON.stringify(presets.left));
    assert.ok(Math.abs(presets.claw.fire[0] - 0.86) < 0.01 && presets.claw.ads[0] < 0.5 && presets.claw.stick === false, JSON.stringify(presets.claw));
    assert.ok(presets.def[0] > 0.5);
    notes.push("presets: left-handed mirrors + moves stick, claw, default");

    for (const [width, height] of [[891, 411], [667, 375], [1024, 768]]) {
      await page.setViewportSize({ width, height });
      for (const preset of ["default", "left", "claw"]) {
        const pads = await page.evaluate(async (preset) => {
          SLMobile.setPreset(preset);
          await new Promise((r) => setTimeout(r, 300));
          const use = document.querySelector(".touch.on .t-interact");
          const shown = use.classList.contains("on");
          use.classList.add("on");
          const all = [...document.querySelectorAll(".touch.on .t-btn:not(.t-pause)")].map((b) => {
            const r = b.getBoundingClientRect();
            return { id: b.dataset.a, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
          });
          use.classList.toggle("on", shown);
          return all;
        }, preset);
        const where = `${preset} at ${width}x${height}`;
        assert.equal(pads.length, 12);
        assert.deepEqual([...new Set(pads.flatMap((p) => [Math.round(p.w), Math.round(p.h)]))], [60], `button sizes differ, ${where}: ${JSON.stringify(pads)}`);
        for (const [i, a] of pads.entries())
          for (const b of pads.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 60, `${a.id} and ${b.id} overlap, ${where}`);
      }
    }
    await page.evaluate(() => SLMobile.setPreset("default"));
    await page.setViewportSize({ width: W, height: H });
    notes.push("all touch buttons are the same size and none overlap");

    await page.setViewportSize({ width: 390, height: 780 });
    await page.waitForFunction(() => __G.game.state === "paused" && !document.querySelector(".sl-rotate").hidden, null, { timeout: 30000 });
    await page.setViewportSize({ width: W, height: H });
    await page.waitForFunction(() => __G.game.state === "playing" && document.querySelector(".sl-rotate").hidden, null, { timeout: 30000 });
    notes.push("portrait pauses with rotate overlay, landscape resumes");

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
