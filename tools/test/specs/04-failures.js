const assert = require("assert/strict");
const { openGame } = require("../harness");

module.exports = {
  name: "failures",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    const deadReason = () => page.evaluate(() => document.querySelector('.m-screen[data-s="dead"] .m-k').textContent);

    await page.evaluate(() => T.start("dockworker"));
    await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
    await page.evaluate(() => {
      T.holdAt(T.marker("hostage").pos, 2.8);
      const hm = T.marker("hostage");
      for (let i = 0; i < 4; i++) __G.events.emit("explosion", { pos: hm.pos.clone(), size: 1 });
    });
    await page.waitForFunction(() => !__G.player.alive, null, { timeout: 90000 });
    assert.equal(await deadReason(), "Mara was killed");
    const top = await page
      .waitForFunction(
        () => {
          const el = document.querySelector(".sl-top");
          return __G.game.state !== "playing" && el && getComputedStyle(el).display === "none" && { state: __G.game.state };
        },
        null,
        { timeout: 90000 },
      )
      .then((h) => h.jsonValue())
      .catch(() => null);
    assert.ok(top, "objective bars stay on screen after death");

    await page.evaluate(() => {
      T.start("storm-surge");
      Object.assign(SLOperations.current, { timeLimit: 420, failText: "The grid rebooted" });
    });
    await page.waitForFunction(() => __G.game.state === "playing" && __G.player.alive, null, { timeout: 90000 });
    await page.waitForFunction(() => { const t = document.querySelector(".sl-timer"); return t && !t.hidden; }, null, { timeout: 90000 });
    await page.evaluate(() => (__G.game.run.time = SLOperations.current.timeLimit - 0.2));
    await page.waitForFunction(() => !__G.player.alive, null, { timeout: 90000 });
    assert.equal(await deadReason(), "The grid rebooted");

    assert.deepEqual(errors, []);
    await page.close();
    return ["hostage death fails op, bars hidden on the death screen", "time limit fails op"];
  },
};
