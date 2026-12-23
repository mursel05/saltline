const assert = require("assert/strict");
const { openGame } = require("../harness");

const aimWith = (page, id, frames = 60) =>
  page.evaluate(
    ({ id, frames }) => {
      const G = __G;
      const gun = SLArsenal.byId[id];
      SLArsenal.equip(G, gun.slot === "primary" ? id : "pac9", gun.slot === "sidearm" ? id : "pac4");
      G.weapon.equip(gun.rig);
      T.god();
      T.tp(-30, 20);
      G.enemies.clear();
      T.sim(20, 1 / 60);
      const canvas = G.renderer.domElement;
      const state = () => {
        const scope = document.querySelector(".h-scope");
        return {
          fov: G.camera.fov,
          look: G.player.lookScale,
          gunShown: G.weapon.root.visible,
          scope: scope ? +getComputedStyle(scope).opacity : 0,
          cross: !document.querySelector(".h-cross").classList.contains("off"),
          blur: G.render.post ? G.render.post.ads : G.post ? G.post.ads : null,
        };
      };
      const hip = state();
      canvas.dispatchEvent(new MouseEvent("mousedown", { button: 2, bubbles: true }));
      for (let i = 0; i < frames; i++) {
        T.sim(1, 1 / 60);
        G.hud.update(1 / 60);
      }
      const aimed = state();
      return { hip, aimed };
    },
    { id, frames },
  );

const release = (page, frames = 60) =>
  page.evaluate((frames) => {
    dispatchEvent(new MouseEvent("mouseup", { button: 2, bubbles: true }));
    for (let i = 0; i < frames; i++) {
      T.sim(1, 1 / 60);
      __G.hud.update(1 / 60);
    }
    return { fov: __G.camera.fov, gunShown: __G.weapon.root.visible, scope: +document.querySelector(".h-scope").style.opacity };
  }, frames);

const rad = (deg) => (deg * Math.PI) / 360;
const magnification = (r) => Math.tan(rad(r.hip.fov)) / Math.tan(rad(r.aimed.fov));

const redDotGlow = (page) =>
  page.evaluate(() => {
    const G = __G;
    const { Scene, PerspectiveCamera, WebGLRenderTarget } = G.THREE;
    let lens = null;
    G.weapon.rigs.rifle.root.traverse((o) => o.isMesh && o.material.uniforms && o.material.uniforms.uBright && (lens = o));
    const size = 257;
    const reach = 0.02;
    const glass = lens.clone();
    glass.material = lens.material.clone();
    glass.material.uniforms.uEnv.value = 0;
    lens.geometry.computeBoundingBox();
    glass.position.set(0, 0, -0.3).sub(lens.geometry.boundingBox.getCenter(new G.THREE.Vector3()));
    glass.rotation.set(0, 0, 0);
    glass.layers.set(0);
    const scene = new Scene();
    scene.add(glass);
    const camera = new PerspectiveCamera((Math.atan(reach) * 360) / Math.PI, 1, 0.01, 10);
    const target = new WebGLRenderTarget(size, size);
    G.renderer.setRenderTarget(target);
    G.renderer.clear();
    G.renderer.render(scene, camera);
    const px = new Uint8Array(size * size * 4);
    G.renderer.readRenderTargetPixels(target, 0, 0, size, size, px);
    G.renderer.setRenderTarget(null);
    target.dispose();
    glass.material.dispose();
    const mid = (size - 1) / 2;
    let around = 0;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const at = (y * size + x) * 4;
        const off = (Math.hypot(x - mid, y - mid) / mid) * reach;
        off > 0.006 && (around = Math.max(around, px[at] - px[at + 2]));
      }
    const at = (mid * size + mid) * 4;
    return { dot: px[at] - px[at + 2], around };
  });

module.exports = {
  name: "scope",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    await page.addStyleTag({ content: ".h-scope{transition:none!important}" });
    await page.evaluate(() => T.start("first-light"));
    const notes = [];

    const scoped = await page.evaluate(() => SLArsenal.GUNS.filter((g) => g.def && g.def.zoom).map((g) => ({ id: g.id, zoom: g.def.zoom })));
    assert.deepEqual(scoped, [{ id: "lr3", zoom: 2 }, { id: "sr6", zoom: 3 }]);
    const boxSights = await page.evaluate(() => SLArsenal.GUNS.filter((g) => g.def && g.def.zoom && !SLGunModels[g.model]().ownSight).map((g) => g.id));
    assert.deepEqual(boxSights, [], "a gun with a round scope picture carries a square sight");
    const gun = scoped[1];
    const labels = await page.evaluate(() => [
      ...SLArsenal.GUNS.flatMap((g) => [g.name, g.kind, g.blurb, SLArsenal.statLine(g)]).filter((text) => /scope|zoom/i.test(text)),
      document.querySelector(".h-scope").textContent.trim(),
    ].filter(Boolean));
    assert.deepEqual(labels, [], "the zoom is written on a gun or in the scope");

    const glow = await redDotGlow(page);
    assert.ok(glow.dot > 100, `the red dot is missing: ${JSON.stringify(glow)}`);
    assert.ok(glow.around < 40, `something red surrounds the dot: ${JSON.stringify(glow)}`);

    const low = await aimWith(page, "lr3");
    assert.ok(Math.abs(magnification(low) - 2) < 0.05, `LR-3 magnifies ${magnification(low)}`);
    assert.equal(low.aimed.scope, 1, "LR-3 has no scope picture");
    assert.equal(low.aimed.gunShown, false, "the LR-3 model blocks its scope picture");
    const lowTurn = (low.aimed.look / low.hip.look) * 2;
    assert.ok(lowTurn > 0.7 && lowTurn < 1.1, `LR-3 aim speed on screen changes by ${lowTurn.toFixed(2)}`);
    await release(page);

    const plain = await aimWith(page, "tr3");
    assert.ok(magnification(plain) < 1.8, `TR-3 magnifies ${magnification(plain)}`);
    assert.equal(plain.aimed.gunShown, true);
    assert.equal(plain.aimed.scope, 0, "the scope picture shows on a gun without a scope");
    await release(page);

    const gaps = await page.evaluate((id) => {
      const G = __G;
      const canvas = G.renderer.domElement;
      const bare = [];
      for (const dt of [1 / 60, 1 / 30, 1 / 20]) {
        SLArsenal.equip(G, id, "pac4");
        G.weapon.equip("rifle");
        T.sim(20, dt);
        for (const type of ["mousedown", "mouseup"]) {
          (type === "mousedown" ? canvas : window).dispatchEvent(new MouseEvent(type, { button: 2, bubbles: true }));
          for (let i = 0; i < 40; i++) {
            T.sim(1, dt);
            G.hud.update(dt);
            const scope = +document.querySelector(".h-scope").style.opacity;
            !G.weapon.root.visible && scope < 1 && bare.push(`${type} ${Math.round(1 / dt)} FPS step ${i}: ${scope}`);
          }
        }
      }
      return bare;
    }, gun.id);
    assert.deepEqual(gaps, [], "the gun vanishes before the scope picture covers it");

    const aimed = await aimWith(page, gun.id);
    const mag = magnification(aimed);
    assert.ok(Math.abs(mag - gun.zoom) < 0.05, `magnifies ${mag}, expected ${gun.zoom}`);
    assert.equal(aimed.aimed.scope, 1, "scope picture hidden while aiming");
    assert.equal(aimed.aimed.gunShown, false, "the gun model blocks the scope picture");
    assert.equal(aimed.aimed.cross, false, "the hip crosshair shows inside the scope");
    const turn = (aimed.aimed.look / aimed.hip.look) * gun.zoom;
    assert.ok(turn > 0.7 && turn < 1.1, `aim speed on screen changes by ${turn.toFixed(2)}`);
    notes.push(`${gun.id}: ${mag.toFixed(2)}× on screen (LR-3 ${magnification(low).toFixed(2)}×, TR-3 ${magnification(plain).toFixed(2)}×), aim speed ${turn.toFixed(2)} of hip`);

    const shot = await page.evaluate(() => {
      const G = __G;
      const orig = G.combat.playerShot;
      let dir = null;
      G.combat.playerShot = (o, d, opts) => ((dir = d.clone()), orig.call(G.combat, o, d, opts));
      const fwd = new G.THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
      const pitch = G.player.pitch;
      const canvas = G.renderer.domElement;
      canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }));
      T.sim(1, 1 / 60);
      dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: true }));
      const first = dir;
      let kick = 0;
      for (let i = 0; i < 90; i++) {
        T.sim(1, 1 / 60);
        const f = new G.THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
        kick = Math.max(kick, f.angleTo(fwd));
      }
      const end = new G.THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion).angleTo(fwd);
      G.combat.playerShot = orig;
      return { off: first ? (first.angleTo(fwd) * 180) / Math.PI : null, kick: (kick * 180) / Math.PI, end: (end * 180) / Math.PI, fov: G.camera.fov, pitch };
    });
    assert.ok(shot.off !== null && shot.off < 0.12, `shot lands ${shot.off}° off the reticle`);
    assert.ok(shot.kick > 0.2 && shot.kick < shot.fov * 0.3, `kick ${shot.kick}° in a ${shot.fov}° view`);
    assert.ok(shot.end < shot.fov * 0.08, `view settles ${shot.end}° off target`);
    notes.push(`shot ${shot.off.toFixed(3)}° off the reticle, kick ${shot.kick.toFixed(1)}°, settles ${shot.end.toFixed(2)}° away`);

    const stopping = await page.evaluate((id) => {
      const G = __G;
      const d = SLArsenal.byId[id].def;
      const hit = (kind) => {
        G.enemies.clear();
        const e = G.enemies.spawn(kind, new G.THREE.Vector3(-30, kind === "gull" ? 2 : 0, -5), { passive: true });
        const hp = e.hp;
        return { hp, killed: e.damage(d.damage, e.pos.clone(), new G.THREE.Vector3(0, 0, -1), "body") === true };
      };
      const was = G.game.difficulty;
      G.game.setDifficulty("brutal");
      const out = { gull: hit("gull"), hound: hit("hound") };
      G.game.setDifficulty(was);
      G.enemies.clear();
      return out;
    }, gun.id);
    assert.ok(stopping.hound.hp >= 200, `Brutal hound has ${stopping.hound.hp} health`);
    assert.ok(stopping.gull.killed && stopping.hound.killed, `one body hit on Brutal: ${JSON.stringify(stopping)}`);
    notes.push(`one body hit drops a Hound on Brutal (${stopping.hound.hp} hp)`);

    const reloading = await page.evaluate(() => {
      __G.weapon.reloadNow();
      for (let i = 0; i < 40; i++) (T.sim(1, 1 / 60), __G.hud.update(1 / 60));
      return { state: __G.weapon.state, gunShown: __G.weapon.root.visible, scope: +document.querySelector(".h-scope").style.opacity };
    });
    assert.deepEqual(reloading, { state: "reloading", gunShown: true, scope: 0 }, "reloading must lower the scope");
    const lowered = await release(page, 240);
    assert.ok(Math.abs(lowered.fov - aimed.hip.fov) < 0.3 && lowered.gunShown && lowered.scope === 0, JSON.stringify(lowered));

    await aimWith(page, gun.id);
    const swapped = await page.evaluate(() => {
      __G.weapon.switchTo("pistol");
      for (let i = 0; i < 90; i++) (T.sim(1, 1 / 60), __G.hud.update(1 / 60));
      return { current: __G.weapon.current, gunShown: __G.weapon.root.visible, scope: +document.querySelector(".h-scope").style.opacity, fov: __G.camera.fov };
    });
    assert.equal(swapped.current, "pistol");
    assert.ok(swapped.gunShown && swapped.scope === 0 && swapped.fov > 45, `sidearm after the scope: ${JSON.stringify(swapped)}`);
    await release(page);

    await aimWith(page, gun.id);
    const dead = await page.evaluate(() => {
      const G = __G;
      G.player.invulnerable = false;
      G.player.damage(9999, null, "bolt");
      for (let i = 0; i < 60; i++) (T.sim(1, 1 / 60), G.hud.update(1 / 60));
      return { alive: G.player.alive, fov: G.camera.fov, scope: +document.querySelector(".h-scope").style.opacity, gun: G.weapon.state };
    });
    assert.equal(dead.alive, false);
    assert.ok(dead.fov > 45, `dying leaves the view zoomed at ${dead.fov}°`);
    assert.equal(dead.scope, 0, "dying leaves the scope picture on");
    assert.equal(dead.gun, "dropped", "the gun is not dropped when dying in the scope");
    await page.evaluate(() => dispatchEvent(new MouseEvent("mouseup", { button: 2, bubbles: true })));
    const again = await page.evaluate(() => {
      T.start("first-light");
      T.sim(30, 1 / 60);
      return { gunShown: __G.weapon.root.visible, fov: __G.camera.fov };
    });
    assert.ok(again.gunShown && again.fov > 60, `after a retry: ${JSON.stringify(again)}`);
    notes.push("reload, swap, death and retry all leave the scope cleanly");

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
