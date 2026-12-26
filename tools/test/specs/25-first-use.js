const assert = require("assert");
const { openGame } = require("../harness");

async function shadersCompiledInPlay(page) {
  return page.evaluate(async () => {
    const G = __G;
    const P = G.player;
    const seen = new Set(G.renderer.info.programs.map((p) => p.cacheKey));
    const loaded = seen.size;
    const late = [];
    const frames = async (n, moment) => {
      const giveUp = performance.now() + 90000;
      for (const until = window.__frames + n; window.__frames < until; ) {
        if (performance.now() > giveUp) throw new Error(`${moment}: only ${n - until + window.__frames} of ${n} frames in 90 s`);
        await new Promise((r) => setTimeout(r, 50));
      }
    };
    const check = async (moment, n = 3, ticks = 3) => {
      for (let i = 0; i < n; i++) {
        T.sim(ticks);
        await frames(1, moment);
      }
      for (const p of G.renderer.info.programs) {
        if (seen.has(p.cacheKey)) continue;
        seen.add(p.cacheKey);
        late.push(`${moment}: ${p.name || p.type || p.cacheKey.slice(0, 5)}`);
      }
    };
    const ahead = (d, y) => P.pos.clone().set(P.pos.x - Math.sin(P.yaw) * d, y, P.pos.z - Math.cos(P.yaw) * d);

    await T.start("first-light");
    T.god();
    await check("mission start");

    const read = G.input.update;
    let fire = true;
    const launched = { harpoon: false, grenade: false };
    G.input.update = function (...a) {
      read.apply(this, a);
      this.fire = fire;
      launched.harpoon ||= SLHarpoon.bolts.length > 0;
      launched.grenade ||= SLLauncher.grenades.length > 0;
    };
    G.enemies.spawn("gull", ahead(12, 5), { state: "alert", target: P.pos });
    G.enemies.spawn("hound", ahead(10, 0), { state: "alert", target: P.pos });
    await check("fight", 5);
    for (const gun of SLArsenal.GUNS) {
      SLArsenal.equip(G, gun.slot === "primary" ? gun.id : "pac9", gun.slot === "sidearm" ? gun.id : "pac4");
      G.weapon.switchTo(gun.rig);
      await check(gun.id, 2);
      for (let i = 0; i < 200 && ["switching", "reloading"].includes(G.weapon.state); i++) T.sim(1);
      const shot = { hp1: () => launched.harpoon, gl4: () => launched.grenade }[gun.id];
      for (let pull = 0; pull < (shot ? 60 : 1) && !(shot && shot()); pull++) {
        fire = false;
        T.sim(1);
        fire = true;
        T.sim(2);
      }
      await check(gun.id, 2);
    }
    fire = false;

    for (const [type, variant] of [["gull", "sniper"], ["hound", "shield"], ["gull", "mines"]]) {
      G.enemies.spawn(type, ahead(12, type === "gull" ? 6 : 0), { state: "alert", variant, target: P.pos });
      await check(variant);
    }
    const aiming = () => G.scene.getObjectByName("variants").children.some((o) => o.visible && o.material && o.material.map);
    for (let i = 0; i < 400 && !aiming(); i++) T.sim(1);
    if (!aiming()) throw new Error("the sniper never aims");
    await check("sniper aims", 2, 0);
    for (const kind of ["ammo", "health"]) SLPickups.drop(kind, ahead(5, 0), 0.5);
    await check("pickups");
    SLThrow.frag(ahead(9, 1));
    await check("grenade", 5);
    for (const kind of ["mastiff", "albatross"]) {
      G.enemies.clear();
      const at = ahead(14, 0);
      SLBosses.spawn(kind, [at.x, at.z], { hp: 900 });
      await check(kind, 4);
      SLBosses.reset && SLBosses.reset();
    }

    const sceneSteps = async (id, steps) => {
      T.start(id);
      T.god();
      while (SLMissions.active) SLMissions.debugSkip();
      G.enemies.clear();
      const { x, z } = G.level.extraction.pos;
      T.place(x - 1, 0, z);
      T.sim(4);
      const played = SLScenes.active;
      for (const step of steps) {
        T.sim(step);
        await check(`${id} scene`, 3);
      }
      SLScenes.skip();
      return played;
    };
    const scenes = [await sceneSteps("black-water", [10, 100])];

    await T.start("dead-drift");
    for (const p of G.renderer.info.programs) seen.add(p.cacheKey);
    T.place(35, 0, 4.6);
    P.yaw = -Math.PI / 2;
    T.god();
    await check("ship start");
    while (SLMissions.active) SLMissions.debugSkip();
    for (const part of [0.1, 0.5, 1]) {
      while (SLIsland.amount < part) {
        T.god();
        T.sim(1);
      }
      T.place(35, 0, 4.6);
      P.yaw = -Math.PI / 2;
      await check(`island at ${part}`, 3);
    }
    SLIsland.signal(true);
    await check("island signal", 3);
    const island = { amount: SLIsland.amount, shown: G.scene.getObjectByName("island").visible };
    scenes.push(await sceneSteps("sink-the-signal", [12, 40, 60, 90]));

    await T.start("last-signal");
    for (const p of G.renderer.info.programs) seen.add(p.cacheKey);
    await check("last signal", 3);
    scenes.push(await sceneSteps("last-signal", [20, 30, 36, 40, 50, 60]));
    return { loaded, launched, island, scenes, late: late.join("; "), depthFirst: SLDepthFirst.enabled };
  });
}

module.exports = {
  name: "first-use",
  async run(browser) {
    const notes = [];
    const devices = [
      { device: "Medium on a desktop", q: "medium", depthFirst: true, viewport: { width: 480, height: 270 } },
      { device: "Low on a phone", q: "low", depthFirst: false, viewport: { width: 780, height: 360 }, touch: true },
    ];
    for (const { device, q, depthFirst, ...options } of devices) {
      const { page, errors } = await openGame(browser, { params: { unlockall: "1", q }, ...options });
      const r = await shadersCompiledInPlay(page);
      assert.equal(r.depthFirst, depthFirst, `${device}: depth pass`);
      assert.deepEqual(r.launched, { harpoon: true, grenade: true }, `${device}: a gun never fired ${JSON.stringify(r.launched)}`);
      assert.equal(r.late, "", `${device}: shaders compiled during play, which freezes the game`);
      assert.deepEqual(r.island, { amount: 1, shown: true }, `${device}: the reveal did not play`);
      assert.deepEqual(r.scenes, ["departure", "sinking", "last-signal"], `${device}: a scene did not play`);
      assert.deepEqual(errors, []);
      notes.push(`${device}: ${r.loaded} shaders ready after loading, none compiled in a fight while the island appears or in a scene`);
      await page.close();
    }

    const still = await openGame(browser, { params: { unlockall: "1", q: "medium", step: "1", dt: "0", dynres: "0" }, viewport: { width: 640, height: 360 } });
    const views = await still.page.evaluate(async () => {
      const G = __G;
      const P = G.player;
      const gl = G.renderer.getContext();
      const frame = G.render.frame;
      let shot = null;
      G.render.frame = function (...a) {
        frame.apply(this, a);
        const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        shot = { pixels, calls: G.renderer.info.render.calls };
      };
      const picture = async (depthFirst) => {
        SLDepthFirst.enabled = depthFirst;
        const giveUp = performance.now() + 90000;
        for (const until = window.__frames + 2; window.__frames < until; ) {
          if (performance.now() > giveUp) throw new Error("the stepped page stopped drawing");
          window.__step = until - window.__frames;
          await new Promise((r) => setTimeout(r, 30));
        }
        return shot;
      };
      const results = [];
      for (const op of ["first-light", "quiet-boarding"]) {
        await T.start(op);
        T.god();
        G.enemies.clear();
        const yaw = P.yaw;
        for (const turn of [0, 2]) {
          P.yaw = yaw + turn;
          await picture(false);
          const plain = await picture(false);
          const first = await picture(true);
          let changed = 0;
          let light = 0;
          for (let i = 0; i < plain.pixels.length; i += 4) {
            const d = [0, 1, 2].map((c) => Math.abs(plain.pixels[i + c] - first.pixels[i + c]));
            Math.max(...d) > 6 && changed++;
            light += plain.pixels[i + 1];
          }
          const pixels = plain.pixels.length / 4;
          results.push({ view: `${op}, turned ${turn}`, changed: changed / pixels, light: light / pixels, extraCalls: first.calls - plain.calls });
        }
      }
      return results;
    });
    for (const v of views) {
      assert.ok(v.light > 10 && v.extraCalls > 20, `nothing to compare: ${JSON.stringify(v)}`);
      assert.ok(v.changed < 0.002, `the depth pass changes the picture: ${JSON.stringify(v)}`);
    }
    notes.push(`the depth pass draws in ${views.length} views of both areas and leaves the picture the same`);
    assert.deepEqual(still.errors, []);
    await still.page.close();
    return notes;
  },
};
