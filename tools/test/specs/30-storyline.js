const assert = require("assert/strict");
const path = require("path");
const { openGame, root } = require("../harness");

const SAVE = "saltline.campaign.v1";
const CAMPAIGN = path.join(root, "js", "game", "21-campaign.js");

async function blackWater(page) {
  const run = await page.evaluate(() => {
    const G = __G;
    let shown = "";
    const { setObjective } = G.hud;
    G.hud.setObjective = (line) => ((shown = line), setObjective.call(G.hud, line));
    const look = () => {
      const fill = document.querySelector(".sl-bar.uplink i");
      return {
        text: SLMissions.text,
        hud: shown,
        bar: !!fill,
        progress: fill ? parseFloat(fill.style.width) : 0,
        queued: G.game.run.queue.length,
        markers: SLMissions.markers().map((m) => m.label),
      };
    };
    const stand = (x, z, ticks) => {
      T.god();
      T.tp(x, z);
      T.tick(ticks);
      return look();
    };
    T.start("black-water");
    T.god();
    T.holdAt(T.marker("hostage").pos, 2.8);
    const freed = look();
    const alone = stand(28, 20, 200);
    const ilya = T.marker("hostage").pos;
    T.tp(20, 20);
    ilya.set(27, ilya.y, 20);
    T.tick(3);
    const boarded = look();
    const aboard = stand(28, 20, 80);
    const left = stand(20, 20, 30);
    const back = stand(28, 20, 600);
    const extraction = G.level.extraction.pos;
    T.place(extraction.x - 1, 0, extraction.z);
    T.god();
    T.sim(4);
    return { freed, alone, boarded, aboard, left, back, end: { state: G.game.state } };
  });
  const { freed, alone, boarded, aboard, left, back, end } = run;
  assert.equal(alone.text, "Bring Ilya to the boat");
  assert.equal(alone.hud, "Bring Ilya to the boat");
  assert.equal(alone.bar, false);
  assert.equal(alone.queued, freed.queued, "a wave was sent before Ilya reached the boat");
  assert.deepEqual(alone.markers, ["Ilya", "Boat"], "one marker for Ilya and one for the boat");
  assert.equal(boarded.hud, "Get to the quay", "the objective line is stale after Ilya boards");
  assert.equal(boarded.bar, false);
  assert.deepEqual(boarded.markers, ["Boat"]);
  assert.match(aboard.text, /^Hold the quay — \d+s$/);
  assert.equal(aboard.bar, true);
  assert.ok(aboard.queued > boarded.queued, "holding the quay draws no waves");
  assert.ok(left.progress < aboard.progress, "leaving the quay costs no time");
  assert.equal(back.bar, false, "the hold never ends");
  assert.equal(end.state, "scene", "boarding does not start the departure");
}

async function gunCredit(page) {
  const locks = await page.evaluate(() => {
    document.querySelector('[data-sl="campaign"]').click();
    return SLArsenal.GUNS.map((g) => {
      const button = document.querySelector(`.sl-gun[data-gun="${g.id}"]`);
      return { unlock: g.unlock || 0, locked: button.classList.contains("locked"), text: button.querySelector("small").textContent };
    });
  });
  const credit = await page.evaluate(() => SLCampaign.state.gunCredit);
  const cleared = await page.evaluate(() => SLCampaign.state.cleared.length);
  assert.equal(credit, 2, "a stored credit is not a whole number");
  for (const gun of locks) {
    assert.equal(gun.locked, gun.unlock > cleared + credit, `unlock ${gun.unlock} with ${cleared} cleared`);
    const need = gun.unlock - credit;
    gun.locked && assert.equal(gun.text, `Unlocks after ${need} op${need > 1 ? "s" : ""} cleared`);
  }
  for (const need of [1, 2]) assert.ok(locks.some((g) => g.locked && g.unlock - credit === need), `no gun is ${need} ops away`);
  await page.click('[data-sl="back"]');

  await page.evaluate(() => (window.__campaign = SLCampaign));
  for (const [stored, expected] of [[-3, 0], ["many", 0], ["1e999", 0], [null, 0], ["2", 2], [1.9, 1]]) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify({ version: 3, gunCredit: value })), [SAVE, stored]);
    await page.addScriptTag({ path: CAMPAIGN });
    assert.equal(await page.evaluate(() => SLCampaign.state.gunCredit), expected, `stored credit ${JSON.stringify(stored)}`);
  }
  await page.evaluate(() => (window.SLCampaign = window.__campaign));
}

module.exports = {
  name: "storyline",
  async run(browser) {
    const save = { version: 3, open: ["black-water"], cleared: [], best: {}, op: "black-water", gunCredit: "2.7" };
    const { page, errors } = await openGame(browser, { storage: { [SAVE]: save } });
    await gunCredit(page);
    await blackWater(page);
    assert.deepEqual(errors, []);
    await page.close();
    return ["the quay hold waits for Ilya, then sends waves until the engine is warm", "earned gun credit is a whole number and counts in the unlock text"];
  },
};
