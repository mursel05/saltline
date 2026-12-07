const { launch, openGame } = require("./test/harness");

const DIST = 20;
const HALF_W = 0.3;
const HALF_H = 0.85;

async function measure(page, gunId) {
  return page.evaluate(
    ({ gunId, DIST, HALF_W, HALF_H }) => {
      const G = __G;
      const gun = SLArsenal.byId[gunId];
      const primary = gun.slot === "primary" ? gunId : "pac9";
      const sidearm = gun.slot === "sidearm" ? gunId : "pac4";
      const canvas = G.renderer.domElement;
      const dt = 1 / 60;
      const step = () => {
        G.enemies.clear();
        G.input.update(dt);
        G.game.update(dt);
        G.player.update(dt);
        G.weapon.update(dt);
        G.input.endFrame();
      };
      const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, bubbles: true }));
      const mouse = (button, down) =>
        down ? canvas.dispatchEvent(new MouseEvent("mousedown", { button, bubbles: true })) : dispatchEvent(new MouseEvent("mouseup", { button, bubbles: true }));
      const results = {};
      for (const mode of ["stand-hip", "walk-hip", "stand-ads", "walk-ads"]) {
        SLArsenal.equip(G, primary, sidearm);
        G.weapon.equip(gun.slot === "primary" ? "rifle" : "pistol");
        T.tp(-40, 30);
        G.player.pitch = 0;
        G.player.yaw = 0;
        G.player.vel && G.player.vel.set(0, 0, 0);
        for (let i = 0; i < 90; i++) step();
        const walk = mode.startsWith("walk");
        const ads = mode.endsWith("ads");
        if (ads) mouse(2, true);
        if (walk) key("KeyW", true);
        for (let i = 0; i < 40; i++) step();
        const fwd = new G.THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
        const right = new G.THREE.Vector3(1, 0, 0).applyQuaternion(G.camera.quaternion);
        const up = new G.THREE.Vector3(0, 1, 0).applyQuaternion(G.camera.quaternion);
        const shots = [];
        const orig = G.combat.playerShot;
        G.combat.playerShot = (o, d, opts) => {
          shots.push(d.clone());
          return null;
        };
        const auto = !!(gun.def ? gun.def.auto : gun.rig === "rifle");
        let maxClimb = 0;
        for (let i = 0; i < 150; i++) {
          if (auto) {
            if (i === 0) mouse(0, true);
          } else if (i % 2 === 0) mouse(0, true);
          else mouse(0, false);
          step();
          const f = new G.THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
          maxClimb = Math.max(maxClimb, Math.asin(Math.max(-1, Math.min(1, f.dot(up)))));
          if (G.weapon.slots && shots.length >= (gun.def && gun.def.magSize ? gun.def.magSize : 30)) break;
        }
        mouse(0, false);
        if (ads) mouse(2, false);
        if (walk) key("KeyW", false);
        G.combat.playerShot = orig;
        let hits = 0;
        let pellets = gun.def && gun.def.pellets ? gun.def.pellets : 1;
        for (const d of shots) {
          const z = d.dot(fwd);
          if (z <= 0) continue;
          const x = (d.dot(right) / z) * DIST;
          const y = (d.dot(up) / z) * DIST;
          if (Math.abs(x) <= HALF_W && Math.abs(y) <= HALF_H) hits++;
        }
        results[mode] = { shots: shots.length / pellets, hit: shots.length ? Math.round((hits / shots.length) * 100) : 0, climbDeg: +((maxClimb * 180) / Math.PI).toFixed(1) };
      }
      return results;
    },
    { gunId, DIST, HALF_W, HALF_H },
  );
}

async function prepare(page) {
  await page.evaluate(() => {
    SLCampaign.state.op = "first-light";
    __G.game.start({ skipIntro: true, mode: "mission" });
    for (let i = 0; i < 30 && __G.game.state !== "playing"; i++) __G.game.update(0.1);
    T.god();
  });
}

module.exports = { measure, prepare };

if (require.main === module) (async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
  await prepare(page);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => SLArsenal.GUNS.map((g) => g.id));
  console.log(`Hit % on a 0.6 x 1.7 m target at ${DIST} m, holding fire, no recoil compensation (climb = max camera rise)`);
  console.log("gun        | stand-hip    | walk-hip     | stand-ads    | walk-ads");
  for (const id of ids) {
    const r = await measure(page, id);
    const cell = (m) => `${String(r[m].hit).padStart(3)}% ${String(r[m].climbDeg).padStart(4)}°`.padEnd(12);
    console.log(`${id.padEnd(10)} | ${cell("stand-hip")} | ${cell("walk-hip")} | ${cell("stand-ads")} | ${cell("walk-ads")}`);
  }
  if (errors.length) console.log(errors.slice(0, 5));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
