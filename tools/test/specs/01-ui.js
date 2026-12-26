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
    assert.deepEqual(home, ["Campaign", "Holdout", "How to play", "Settings", "Stats"]);
    assert.equal(await q(() => document.querySelector("#l-tm").offsetParent), null, "mode selector should be hidden");

    assert.equal(await q(() => [...document.querySelectorAll(".m-title-main [data-d]")].filter((e) => e.offsetParent).length), 0, "the home page offers difficulty");
    assert.equal(await q(() => __G.game.difficulty), "standard", "a new player does not start on Standard");

    await page.click('[data-sl="campaign"]');
    const ops = await q(() => ({
      cards: document.querySelectorAll(".sl-opc").length,
      locked: document.querySelectorAll(".sl-opc.locked").length,
      on: document.querySelector(".sl-opc.on").dataset.op,
      deploy: document.querySelector('[data-sl="deploy"]').textContent,
    }));
    assert.deepEqual(ops, { cards: 17, locked: 14, on: "dockworker", deploy: "Deploy · Op 03" });

    await page.click('[data-op="kennel-master"]');
    assert.equal(await q(() => document.querySelector('[data-sl="deploy"]').disabled), true, "locked op must disable deploy");

    await page.click('[data-op="dry-tanks"]');
    await page.click('[data-gun="vx7"]');
    await page.click('[data-gun="lr3"]');
    assert.equal(await q(() => SLCampaign.state.primary), "vx7", "locked gun must not be selectable");

    await page.click('.sl-diff [data-d="brutal"]');
    assert.equal(await q(() => document.querySelector('.panel [data-d="brutal"]').getAttribute("aria-pressed")), "true");
    assert.equal(await q(() => __G.game.difficulty), "brutal");
    await page.click('.sl-diff [data-d="hard"]');

    await page.click('[data-op="kennel-master"]');
    await page.keyboard.press("Escape");
    assert.equal(await q(() => SLCampaign.view), "home");
    assert.notEqual(await q(() => SLCampaign.state.op), "kennel-master", "locked selection must be reverted");

    const normalSize = page.viewportSize();
    for (const [width, height] of [[1280, 720], [1536, 703], [1920, 1080], [2560, 1440]]) {
      await page.setViewportSize({ width, height });
      const home = await q(() => {
        const left = (s) => Math.round(document.querySelector(`.m-title ${s}`).getBoundingClientRect().left);
        const title = document.querySelector(".m-title");
        return { word: left(".m-word"), premise: left(".m-premise"), button: left(".m-actions .btn"), align: getComputedStyle(title).textAlign, keys: title.querySelectorAll("kbd").length };
      });
      assert.ok(home.premise < width * 0.1 && home.button === home.premise && Math.abs(home.word - home.premise) < 12, `title is not on the left at ${width}x${height}: ${JSON.stringify(home)}`);
      assert.notEqual(home.align, "center");
      assert.equal(home.keys, 0, "the title screen lists keys");
    }
    await page.setViewportSize(normalSize);
    await page.click('.m-title [data-act="controls"]');
    const guide = await q(() => {
      const pane = document.querySelector('[data-pane="controls"]');
      return { open: !pane.hidden && !pane.closest(".panel").hidden, tab: document.querySelector('[data-tab="controls"]').textContent, basics: pane.querySelectorAll(".how li").length, text: pane.textContent };
    });
    assert.ok(guide.open && guide.tab === "How to play" && guide.basics >= 4, `How to play: ${JSON.stringify({ ...guide, text: "" })}`);
    assert.match(guide.text, /Reload[\s\S]*Touch[\s\S]*Controller/);
    await page.click('[data-act="close-panel"]');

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

    for (const [width, height] of [[1280, 720], [780, 360]]) {
      await page.setViewportSize({ width, height });
      const debriefs = await q(async () => {
        const card = document.querySelector('.m-screen[data-s="complete"]');
        const title = card.querySelector(".m-h");
        const current = title.textContent;
        const menu = card.closest(".menu");
        const screen = menu.dataset.screen;
        await document.fonts.ready;
        menu.dataset.screen = "complete";
        const out = SLOperations.OPS.map((op) => {
          title.textContent = op.debrief;
          const words = document.createRange();
          words.selectNodeContents(title);
          const text = words.getBoundingClientRect();
          const box = card.getBoundingClientRect();
          return {
            title: op.debrief,
            wide: title.clientWidth > 0,
            fits: text.left >= box.left && text.right <= box.right && title.scrollWidth <= title.clientWidth && card.scrollWidth <= card.clientWidth,
            onScreen: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
          };
        });
        title.textContent = current;
        menu.dataset.screen = screen;
        return out;
      });
      assert.equal(debriefs.length, 17);
      const cut = debriefs.filter((d) => !d.wide || !d.fits || !d.onScreen);
      assert.deepEqual(cut, [], `debrief titles cut off at ${width}x${height}: ${JSON.stringify(cut)}`);
    }
    await page.setViewportSize(normalSize);

    assert.deepEqual(errors, []);
    await page.close();
    return [`home, ops select, locks, loadout, difficulty, back, holdout, quit, deploy, shortcut guard, perf overlay, debrief titles`];
  },
};
