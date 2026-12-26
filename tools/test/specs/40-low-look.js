const assert = require("assert");
const { openGame } = require("../harness");

const FIXED = ["backdrop", "explosives", "level"];

const watchDrawing = () => {
  const G = __G;
  const gl = G.renderer.getContext();
  const shadowMap = G.renderer.shadowMap;
  const { frame } = G.render;
  const { render } = shadowMap;
  const seen = { maps: 0, inMap: new Set() };
  let wanted = false;
  let shot = null;

  G.render.frame = function (...a) {
    frame.apply(this, a);
    if (!wanted) return;
    const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    shot = { pixels, tris: G.render.stats().tris };
  };
  shadowMap.render = function (lights, ...rest) {
    if (this.needsUpdate && lights.length) seen.maps++;
    return render.call(this, lights, ...rest);
  };
  G.THREE.Object3D.prototype.onBeforeShadow = function () {
    let root = this;
    while (root.parent !== G.scene) root = root.parent;
    seen.inMap.add(root.name);
  };

  window.W = {
    async frames(n) {
      const giveUp = performance.now() + 90000;
      for (const until = window.__frames + n; window.__frames < until; ) {
        if (performance.now() > giveUp) throw new Error("the page stopped drawing");
        if (G.params.step) window.__step = until - window.__frames;
        await new Promise((r) => setTimeout(r, 30));
      }
    },
    async picture(n = 3) {
      await W.frames(n);
      wanted = true;
      await W.frames(1);
      wanted = false;
      return shot;
    },
    async settleExposure() {
      G.params.dt = "0.25";
      await W.frames(45);
      G.params.dt = "0";
      await W.frames(1);
    },
    changed(a, b, by = 6) {
      let count = 0;
      for (let i = 0; i < a.pixels.length; i += 4) [0, 1, 2].some((c) => Math.abs(a.pixels[i + c] - b.pixels[i + c]) > by) && count++;
      return count;
    },
    async shadows(work, n = 6) {
      seen.maps = 0;
      seen.inMap.clear();
      await work();
      await W.frames(n);
      return { maps: seen.maps, inMap: [...seen.inMap].sort() };
    },
    programs: () => new Set(G.renderer.info.programs.map((p) => p.cacheKey)),
    late(before) {
      return G.renderer.info.programs.filter((p) => !before.has(p.cacheKey)).map((p) => p.name || p.type);
    },
    covered: () => !document.getElementById("boot").classList.contains("done"),
    ahead(d, y) {
      const { pos, yaw } = G.player;
      return pos.clone().set(pos.x - Math.sin(yaw) * d, y, pos.z - Math.cos(yaw) * d);
    },
  };
};

const onLow = {
  async "only the parts of the level in view are drawn"(page) {
    const views = await page.evaluate(async () => {
      const G = __G;
      const found = [];
      for (const op of ["first-light", "quiet-boarding"]) {
        await T.start(op);
        T.god();
        G.enemies.clear();
        const yaw = G.player.yaw;
        for (const turn of [0, 1.6, 3.2]) {
          G.player.yaw = yaw + turn;
          SLLevelCells.enabled = false;
          const whole = await W.picture();
          SLLevelCells.enabled = true;
          const inView = await W.picture();
          found.push({ view: `${op}, turned ${turn}`, changed: W.changed(whole, inView) / (whole.pixels.length / 4), share: inView.tris / whole.tris, light: whole.pixels.reduce((a, b) => a + b) / whole.pixels.length });
        }
      }
      return found;
    });
    for (const v of views) {
      assert.ok(v.light > 70, `nothing to compare: ${JSON.stringify(v)}`);
      assert.ok(v.changed < 0.001, `something in view is missing: ${JSON.stringify(v)}`);
    }
    const share = views.reduce((sum, v) => sum + v.share, 0) / views.length;
    assert.ok(share < 0.7, `${Math.round(share * 100)}% of all triangles are still drawn`);
    return `${Math.round(share * 100)}% of the triangles give the same picture in ${views.length} views of both areas`;
  },

  async "the shadow map is drawn once and holds nothing that moves"(page) {
    const r = await page.evaluate(async () => {
      const G = __G;
      await T.start("first-light");
      T.god();
      await W.frames(4);
      const fight = await W.shadows(() => G.enemies.spawn("hound", W.ahead(8, 0), { state: "alert", target: G.player.pos }));
      const blast = await W.shadows(() => G.explosives.debugBlast(0));
      const again = await W.shadows(() => T.start("first-light"));
      return { fight, blast, again };
    });
    assert.equal(r.fight.maps, 0, `the shadow map was drawn ${r.fight.maps} times in 6 frames of a fight`);
    assert.deepEqual(r.blast, { maps: 1, inMap: FIXED }, "a barrel that blew up keeps its shadow, or something that moves is in the map");
    assert.deepEqual(r.again, { maps: 1, inMap: FIXED }, "a new run does not bring the barrel's shadow back");
    return "shadows cost nothing per frame and follow the barrels";
  },

  async "enemies show up from as far as they can shoot"(page) {
    const r = await page.evaluate(async () => {
      const G = __G;
      const out = {};
      await T.start("first-light");
      T.god();
      G.enemies.clear();
      const views = [
        ["hound at 45 m", "hound", "9.5,1.7,-2,-0.43,1.46,-3.2", [-35.5, 0, -2], {}],
        ["drone at 45 m", "gull", "12.5,1.7,5.5,2.57,2.66,4.3", [-32.5, 6, 5.5], { hover: 6 }],
        ["sniper at 65 m", "gull", "29,1.7,-9.5,19.07,2.82,-10.7", [-36, 9, -9.5], { hover: 9, variant: "sniper" }],
      ];
      for (const [name, type, cam, at, extra] of views) {
        __setShot({ cam });
        const empty = await W.picture();
        G.enemies.spawn(type, new G.THREE.Vector3(...at), { passive: true, yaw: 0.8, patrolRadius: 0.02, ...extra });
        out[name] = W.changed(empty, await W.picture(), 12);
        G.enemies.clear();
      }
      __setShot({ cam: "" });
      return out;
    });
    for (const [name, pixels] of Object.entries(r)) assert.ok(pixels >= 6, `${name} changes only ${pixels} pixels`);
    return `far enemies stand out: ${Object.entries(r).map(([name, pixels]) => `${name} ${pixels} pixels`).join(", ")}`;
  },

  async "Settings switches to Medium behind the loading screen and back at once"(page) {
    const r = await page.evaluate(async () => {
      const G = __G;
      const press = (name) => document.querySelector(`.seg button[data-q="${name}"]`).click();
      const saved = () => JSON.parse(localStorage.getItem("saltline.settings.v1")).quality;
      await T.start("first-light");
      T.god();
      await W.settleExposure();
      G.enemies.clear();
      const low = await W.picture();
      press("medium");
      const covered = W.covered();
      const giveUp = performance.now() + 240000;
      while (W.covered() && performance.now() < giveUp) await new Promise((r) => setTimeout(r, 50));
      const medium = { name: G.quality.name, saved: saved(), covered: W.covered(), picture: await W.picture() };
      const before = W.programs();
      press("low");
      const back = { name: G.quality.name, saved: saved(), covered: W.covered(), picture: await W.picture() };
      const share = (a, b) => (a.pixels.length === b.pixels.length ? W.changed(a, b) / (a.pixels.length / 4) : 1);
      return {
        covered,
        medium: [medium.name, medium.saved, medium.covered],
        back: [back.name, back.saved, back.covered],
        mediumDiffers: share(low, medium.picture),
        lowDiffers: share(low, back.picture),
        late: W.late(before),
      };
    });
    assert.equal(r.covered, true, "the shaders of Medium load without a loading screen");
    assert.deepEqual(r.medium, ["medium", "medium", false], "the Medium button does not work on Low");
    assert.ok(r.mediumDiffers > 0.2, "Medium looks like Low");
    assert.deepEqual(r.back, ["low", "low", false], "the Low button does not work on Medium");
    assert.deepEqual(r.late, [], "going back to Low compiles shaders");
    assert.ok(r.lowDiffers < 0.01, `Low looks different after a visit to Medium: ${(r.lowDiffers * 100).toFixed(1)}% of the picture`);
    return "the Medium and Low buttons work, are saved and give the same Low as before";
  },
};

async function slowOnMedium(browser) {
  const { page, errors } = await openGame(browser, { params: { q: "medium", unlockall: "1" }, viewport: { width: 480, height: 270 } });
  await page.evaluate(watchDrawing);
  await page.evaluate((frameTime) => {
    let now = performance.now();
    performance.now = () => now;
    const { frame } = __G.render;
    __G.render.frame = function (...a) {
      now += frameTime;
      return frame.apply(this, a);
    };
  }, 400);
  const r = await page.evaluate(async () => {
    const G = __G;
    let dropped = null;
    let before = null;
    G.events.on("quality:auto", ({ name }) => (dropped = { name, late: W.late(before) }));
    await T.start("quiet-boarding");
    T.god();
    before = W.programs();
    const read = G.input.update;
    G.input.update = function (...a) {
      read.apply(this, a);
      this.fire = true;
    };
    const fight = () => {
      T.god();
      G.enemies.clear();
      G.enemies.spawn("gull", W.ahead(12, 5), { state: "alert", target: G.player.pos });
      G.enemies.spawn("hound", W.ahead(9, 0), { state: "alert", target: G.player.pos });
    };
    fight();
    for (const giveUp = window.__frames + 120; !dropped && window.__frames < giveUp; ) await new Promise((r) => setTimeout(r, 50));
    if (!dropped) return { dropped, scale: G.render.stats().scale };
    fight();
    SLThrow.frag(W.ahead(9, 1));
    G.explosives.debugBlast(0);
    await W.frames(25);
    return { dropped, area: SLAreas.current, quality: G.quality.name, late: W.late(before), covered: W.covered(), scale: G.render.stats().scale };
  });
  assert.ok(r.dropped, `a slow computer stays on Medium: ${JSON.stringify(r)}`);
  assert.deepEqual([r.dropped.name, r.quality, r.area, r.covered], ["low", "low", "ship", false]);
  assert.deepEqual([r.dropped.late, r.late], [[], []], "the drop to Low compiles shaders in a fight, which freezes the game");
  assert.deepEqual(errors, []);
  await page.close();
  return "a slow computer drops from Medium to Low in a fight on the ship without compiling a shader";
}

module.exports = {
  name: "low-look",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1", dt: "0", dynres: "0" }, viewport: { width: 640, height: 360 } });
    await page.evaluate(watchDrawing);
    const notes = [];
    const failed = [];
    const attempt = async (what, check) => {
      try {
        notes.push(await check());
      } catch (e) {
        failed.push(`${what}: ${e.message.split("\n")[0]}`);
      }
    };
    for (const [what, check] of Object.entries(onLow)) await attempt(what, () => check(page));
    await attempt("errors", async () => assert.deepEqual(errors, []) || "no errors");
    await page.close();
    await attempt("the governor's drop", () => slowOnMedium(browser));
    assert.equal(failed.length, 0, failed.join("\n"));
    return notes;
  },
};
