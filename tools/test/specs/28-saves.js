const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const OLD = ["first-light", "dry-tanks", "dockworker", "last-light", "kennel-master", "storm-surge", "blackout", "iron-gulls", "black-water", "quiet-boarding", "passenger", "sink-the-signal", "saltline-zero"];
const NEW = ["first-light", "dry-tanks", "dockworker", "kennel-master", "storm-surge", "iron-gulls", "saltline-zero", "black-water", "quiet-boarding", "passenger", "bad-cargo", "dead-drift", "sink-the-signal"];
const CHANGED = ["kennel-master", "saltline-zero", "black-water", "sink-the-signal"];

const read = () => {
  document.querySelector('[data-sl="campaign"]').click();
  const open = (selector, key) => [...document.querySelectorAll(`${selector}:not(.locked)`)].map((b) => b.dataset[key]);
  const out = {
    unlocked: open(".sl-opc", "op"),
    guns: open(".sl-gun", "gun").sort(),
    count: parseInt(document.querySelector(".sl-progress").textContent, 10),
    op: SLCampaign.state.op,
    best: Object.keys(SLCampaign.state.best).sort(),
    gunCredit: SLCampaign.state.gunCredit,
  };
  document.querySelector('[data-sl="back"]').click();
  return out;
};

module.exports = {
  name: "saves",
  async run(browser) {
    const { page, errors } = await openGame(browser, { viewport: { width: 480, height: 270 } });
    const table = await page.evaluate(() => SLArsenal.GUNS.map((g) => ({ id: g.id, unlock: g.unlock || 0 })));
    const gunsFor = (n) => table.filter((g) => g.unlock <= n).map((g) => g.id).sort();
    const restart = async () => {
      await reloadGame(page);
      return page.evaluate(read);
    };
    const load = async (save) => {
      await page.evaluate(([key, value]) => (value ? localStorage.setItem(key, JSON.stringify(value)) : localStorage.removeItem(key)), [SAVE, save]);
      return restart();
    };
    const stays = async (first, what) => {
      for (let i = 0; i < 2; i++) {
        await page.evaluate(() => SLCampaign.remember("holdoutArea", SLCampaign.holdoutArea));
        assert.deepEqual(await restart(), first, `${what} changed on reload ${i + 1}`);
      }
    };

    assert.deepEqual(await page.evaluate(() => SLOperations.OPS.map((o) => o.id)), NEW);
    assert.deepEqual(await page.evaluate(() => SLOperations.OPS.map((o) => o.chapter.split(" ")[1])), ["I", "I", "I", "II", "II", "II", "III", "III", "IV", "IV", "IV", "IV", "IV"]);

    for (let done = 0; done <= OLD.length; done++) {
      const cleared = OLD.slice(0, done);
      const reachable = OLD.slice(0, done + 1).filter((id) => NEW.includes(id));
      const s = await load({ version: 2, open: [], cleared, best: {}, op: OLD[Math.min(done, 12)] });
      for (const id of reachable) assert.ok(s.unlocked.includes(id), `${id} is locked after clearing ${done}`);
      assert.deepEqual(s.guns, gunsFor(done), `guns changed after clearing ${done}`);
      assert.equal(s.count, cleared.filter((id) => NEW.includes(id)).length, `cleared count after clearing ${done}`);
      assert.ok(s.unlocked.includes(s.op), `${s.op} is selected but locked after clearing ${done}`);
    }

    const fresh = await load(null);
    assert.deepEqual([fresh.unlocked, fresh.gunCredit], [["first-light"], 0]);
    await stays(fresh, "a new save");

    const first = await load({ cleared: OLD.slice(0, OLD.indexOf("black-water") + 1), best: {}, op: "black-water" });
    assert.deepEqual(first.unlocked, NEW.slice(0, NEW.indexOf("quiet-boarding") + 1), "a version 1 save lost an operation");
    assert.equal(first.gunCredit, 2);
    await stays(first, "a version 1 save");

    const best = Object.fromEntries(OLD.map((id) => [id, { time: 200, rating: "Sharp" }]));
    const all = await load({ version: 2, open: [], cleared: OLD, best, op: "sink-the-signal" });
    for (const id of CHANGED) assert.ok(!all.best.includes(id), `the old best time on ${id} is kept`);
    for (const id of NEW.filter((id) => OLD.includes(id) && !CHANGED.includes(id))) assert.ok(all.best.includes(id), `the best time on ${id} is gone`);
    assert.ok(all.unlocked.includes("bad-cargo"));
    assert.ok(!all.unlocked.includes("dead-drift"));
    await stays(all, "a finished save");

    const gone = await load({ version: 2, open: [], cleared: OLD.slice(0, OLD.indexOf("storm-surge") + 1), best: {}, op: "blackout" });
    assert.equal(gone.op, "iron-gulls");
    await stays(gone, "a save on a removed operation");

    const opened = await load({ version: 2, open: ["saltline-zero"], cleared: ["first-light"], best: {}, op: "saltline-zero" });
    assert.ok(opened.unlocked.includes("saltline-zero"), "an operation opened by an earlier migration locked again");
    assert.equal(opened.op, "saltline-zero");
    await stays(opened, "a save with an opened operation");

    await load({ version: 2, open: [], cleared: ["first-light", "dry-tanks", "dockworker", "last-light"], best: {}, op: "kennel-master" });
    const earned = await page.evaluate(() => {
      SLCampaign.beginRun();
      SLCampaign.complete(300, "Clean");
      return SLCampaign.state.best["kennel-master"].time;
    });
    assert.equal(earned, 300);
    const after = await restart();
    assert.ok(after.best.includes("kennel-master"), "a new best time on a changed operation is deleted on reload");
    assert.deepEqual([after.gunCredit, after.count, after.guns], [1, 4, gunsFor(5)]);

    const ending = await page.evaluate((ids) => {
      Object.assign(SLCampaign.state, { cleared: ids, op: "sink-the-signal" });
      SLCampaign.beginRun();
      SLCampaign.complete(300, "Clean");
      return document.querySelector(".sl-unlocks").textContent;
    }, NEW);
    assert.equal(ending, "Campaign complete. The Kittiwake is on the seabed.");

    assert.deepEqual(errors, []);
    await page.close();
    return ["version 1 and 2 saves keep their unlocks and guns in the new order"];
  },
};
