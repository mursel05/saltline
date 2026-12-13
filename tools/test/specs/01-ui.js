const assert = require("assert/strict");
const { openGame } = require("../harness");

module.exports = {
  name: "ui",
  async run(browser) {
    const storage = {
      "saltline.campaign.v1": {
        cleared: ["first-light", "dry-tanks"],
        best: { "first-light": { time: 250, rating: "S" } },
        op: "dockworker",
        primary: "pac9",
        sidearm: "pac4",
      },
    };
    const { page, errors } = await openGame(browser, { storage, viewport: { width: 1280, height: 720 } });
    const q = (fn, arg) => page.evaluate(fn, arg);

    const home = await q(() => [...document.querySelectorAll(".sl-home-actions .btn")].filter((e) => e.offsetParent).map((e) => e.textContent));
    assert.deepEqual(home, ["Campaign", "Holdout", "Settings", "Stats"]);
    assert.equal(await q(() => document.querySelector("#l-tm").offsetParent), null, "mode selector should be hidden");

    await page.click('[data-sl="campaign"]');
    const ops = await q(() => ({
      cards: document.querySelectorAll(".sl-opc").length,
      locked: document.querySelectorAll(".sl-opc.locked").length,
      on: document.querySelector(".sl-opc.on").dataset.op,
      deploy: document.querySelector('[data-sl="deploy"]').textContent,
    }));
    assert.deepEqual(ops, { cards: 13, locked: 10, on: "dockworker", deploy: "Deploy · Op 03" });

    await page.click('[data-op="last-light"]');
    assert.equal(await q(() => document.querySelector('[data-sl="deploy"]').disabled), true, "locked op must disable deploy");

    await page.click('[data-op="dry-tanks"]');
    await page.click('[data-gun="vx7"]');
    await page.click('[data-gun="lr3"]');
    assert.equal(await q(() => SLCampaign.state.primary), "vx7", "locked gun must not be selectable");

    await page.click('.sl-diff [data-d="brutal"]');
    assert.equal(await q(() => document.querySelector('.sl-home-pick [data-d="brutal"]').getAttribute("aria-pressed")), "true");
    await page.click('.sl-diff [data-d="hard"]');

    await page.click('[data-op="last-light"]');
    await page.keyboard.press("Escape");
    assert.equal(await q(() => SLCampaign.view), "home");
    assert.notEqual(await q(() => SLCampaign.state.op), "last-light", "locked selection must be reverted");

    await page.click('[data-sl="holdout"]');
    assert.equal(await q(() => SLCampaign.view), "holdout");
    await page.click('[data-sl="deploy"]');
    await page.waitForFunction(() => ["intro", "playing"].includes(__G.game.state), null, { timeout: 60000 });
    assert.equal(await q(() => __G.game.run.mode), "holdout");
    await q(() => __G.game.start({ skipIntro: true, mode: "holdout" }));
    await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => T.screen() === "paused", null, { timeout: 60000 });
    await page.click('.m-screen[data-s="paused"] [data-act="totitle"]');
    await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });
    assert.equal(await q(() => SLCampaign.view), "home");

    await page.click('[data-sl="campaign"]');
    await page.click('[data-op="dry-tanks"]');
    await page.click('[data-sl="deploy"]');
    await page.waitForFunction(() => ["intro", "playing"].includes(__G.game.state), null, { timeout: 60000 });
    const run = await q(() => ({ mode: __G.game.run.mode, op: SLOperations.current.id, task: SLMissions.taskType, gun: __G.weapon.slots[0].name }));
    assert.equal(run.mode, "mission");
    assert.equal(run.op, "dry-tanks");
    assert.equal(run.task, "fuel");
    assert.match(run.gun, /VX-7/);

    const keys = await q(() => {
      __G.input.setGameplay(true);
      const fire = (init) => {
        const e = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
        document.body.dispatchEvent(e);
        return e.defaultPrevented;
      };
      return { ctrlS: fire({ code: "KeyS", key: "s", ctrlKey: true }), f5: fire({ code: "F5", key: "F5" }), plainW: fire({ code: "KeyW", key: "w" }) };
    });
    assert.deepEqual(keys, { ctrlS: true, f5: true, plainW: false }, `browser shortcut guard: ${JSON.stringify(keys)}`);

    assert.ok(await q(() => !!document.querySelector('[data-row="perf"] [data-act="perf"]')), "no performance overlay toggle in Settings");
    await q(() => document.querySelector('[data-act="perf"]').click());
    await page.waitForFunction(() => /FPS \d+/.test((document.querySelector(".sl-perf") || {}).textContent || ""), null, { timeout: 60000 });
    const perf = await q(() => {
      const el = document.querySelector(".sl-perf");
      const r = el.getBoundingClientRect();
      return { text: el.textContent, right: innerWidth - r.right, top: r.top, saved: localStorage.getItem("saltline.perf"), pressed: document.querySelector('[data-act="perf"]').getAttribute("aria-pressed") };
    });
    assert.ok(/CPU \d+%/.test(perf.text) && /RAM /.test(perf.text) && /GPU \d+ calls/.test(perf.text), `overlay text: ${perf.text}`);
    assert.ok(perf.right < 40 && perf.top < 40, `overlay not in the top-right corner: ${JSON.stringify(perf)}`);
    assert.equal(perf.saved, "1");
    assert.equal(perf.pressed, "true");
    await q(() => document.querySelector('[data-act="perf"]').click());
    assert.equal(await q(() => document.querySelector(".sl-perf").hidden), true, "overlay should hide when toggled off");

    assert.deepEqual(errors, []);
    await page.close();
    return [`home, ops select, locks, loadout, difficulty, back, holdout, quit, deploy, shortcut guard, perf overlay`];
  },
};
