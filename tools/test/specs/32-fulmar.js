const assert = require("assert/strict");
const { openGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const viewport = { width: 480, height: 270 };

async function quitToTitle(page) {
  await page.evaluate(() => {
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  assert.equal(await page.evaluate(() => __G.game.state), "title");
}

async function walksTheIsland(browser) {
  const storage = { [SAVE]: { v: 3, op: "dockworker", cleared: ["first-light", "dry-tanks"] } };
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport, storage });
  const saved = await page.evaluate((key) => localStorage.getItem(key), SAVE);
  const open = await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(200);
    const P = __G.player.pos;
    return {
      area: SLAreas.current, at: [Math.round(P.x), P.y, Math.round(P.z)], enemies: __G.enemies.aliveCount(),
      state: __G.game.state, listed: SLOperations.OPS.some((o) => o.area === "island"),
      middle: __G.physics.groundHeight(0, 0, 5), sea: __G.physics.groundHeight(0, 38, 5),
    };
  });
  assert.deepEqual(open, { area: "island", at: [-57, 0, 5], enemies: 0, state: "playing", listed: false, middle: 0, sea: -1.6 });
  const slab = await page.evaluate(() => {
    const { min, max } = new __G.THREE.Box3().setFromObject(__G.level.root);
    return [min.y, max.y, max.x].map((v) => Math.round(v * 10) / 10);
  });
  assert.deepEqual(slab, [-1.6, 0, 52.2], "the visible ground does not match the walking height");
  await quitToTitle(page);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), SAVE), saved, "walking changed the save");
  assert.equal(await page.evaluate(() => SLStats.runs().length), 0, "walking was logged as a run");
  assert.deepEqual(errors, []);
  await page.close();
}

async function ignoresAnUnknownPlace(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "nonsense" }, viewport });
  const started = await page.evaluate(async () => {
    const walk = SLOperations.walk;
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(20);
    return { walk, op: SLOperations.current.id, area: SLAreas.current, state: __G.game.state };
  });
  assert.deepEqual(started, { walk: null, op: "first-light", area: "yard", state: "playing" });
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "fulmar",
  async run(browser) {
    await walksTheIsland(browser);
    await ignoresAnUnknownPlace(browser);
  },
};
