const assert = require("assert/strict");
const { openGame } = require("../harness");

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
  assert.equal(end.state, "complete");
}

module.exports = {
  name: "storyline",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    await blackWater(page);
    assert.deepEqual(errors, []);
    await page.close();
    return ["the quay hold waits for Ilya, then sends waves until the engine is warm"];
  },
};
