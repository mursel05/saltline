const path = require("path");
const { launch, openGame } = require("./test/harness");

const out = process.argv[2] || path.join(require("os").tmpdir(), "saltline-boss");
const only = process.argv.slice(3);

async function frames(page, k = 8) {
  await page.evaluate((k) => (window.__step = k), k);
  await page.waitForFunction(() => window.__step <= 0, null, { timeout: 120000 });
}

(async () => {
  require("fs").mkdirSync(out, { recursive: true });
  const browser = await launch();
  const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1", q: "high" }, viewport: { width: 1100, height: 620 } });
  await page.evaluate(() => {
    SLCampaign.state.op = "first-light";
    __G.game.start({ skipIntro: true, mode: "mission" });
    for (let i = 0; i < 30 && __G.game.state !== "playing"; i++) __G.game.update(0.1);
    T.god();
  });
  const shots = [
    ["mastiff", { kind: "mastiff", dist: 8, yaw: 2.5, camY: 0.05 }],
    ["mastiff-rear", { kind: "mastiff", dist: 8, yaw: 0.5, camY: 0.05 }],
    ["albatross", { kind: "albatross", dist: 12, yaw: 2.3, camY: 0.22, alt: 4.2 }],
    ["albatross-vent", { kind: "albatross", dist: 10, yaw: 2.9, camY: 0.32, alt: 4.6, vent: !0 }],
    ["regulars", { kind: "regulars", dist: 7, yaw: 2.6, camY: 0 }],
    ["mastiff-close", { kind: "mastiff", dist: 5.2, yaw: 2.7, camY: 0.12 }],
    ["albatross-close", { kind: "albatross", dist: 7.5, yaw: 2.4, camY: 0.3, alt: 3.6 }],
  ].filter(([name]) => !only.length || only.includes(name));
  for (const [name, s] of shots) {
    await page.evaluate((s) => {
      const G = __G;
      G.enemies.clear();
      T.tp(-40, 30);
      G.player.yaw = 0;
      G.player.pitch = s.camY;
      const P = G.player.pos;
      if (s.kind === "regulars") {
        G.enemies.spawn("hound", new G.THREE.Vector3(P.x - 1.6, 0, P.z - s.dist), { passive: !0, yaw: s.yaw });
        G.enemies.spawn("gull", new G.THREE.Vector3(P.x + 1.8, P.y + 2.2, P.z - s.dist), { passive: !0, hover: 2.2, patrolRadius: 0.02, yaw: s.yaw });
      } else {
        const b = SLBosses.spawn(s.kind, [P.x, P.z - s.dist], { yaw: s.yaw });
        b._update = () => {};
        b.yaw = s.yaw;
        if (s.alt) b.pos.y = P.y + s.alt;
        b.group.position.copy(b.pos);
        b.group.rotation.set(0, s.yaw, 0);
        if (b.shieldMesh) b.shieldMesh.visible = !1;
        if (s.vent && b.vents) for (const v of b.vents) v.rotation.z = v.userData.open;
      }
    }, s);
    await frames(page, 10);
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    console.log("wrote", path.join(out, `${name}.png`));
  }
  if (errors.length) console.log(errors.slice(0, 5));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
