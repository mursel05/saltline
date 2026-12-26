const assert = require("assert/strict");
const path = require("path");
const { openGame, reloadGame, root } = require("../harness");

const SAVE = "saltline.campaign.v1";
const CAMPAIGN = path.join(root, "js", "game", "21-campaign.js");
const OLD = ["first-light", "dry-tanks", "dockworker", "last-light", "kennel-master", "storm-surge", "blackout", "iron-gulls", "black-water", "quiet-boarding", "passenger", "sink-the-signal", "saltline-zero"];
const NEW = ["first-light", "dry-tanks", "dockworker", "kennel-master", "storm-surge", "iron-gulls", "saltline-zero", "black-water", "quiet-boarding", "passenger", "bad-cargo", "dead-drift", "sink-the-signal", "landfall", "three-short", "proving-ground", "assembly-line"];
const CHANGED = ["kennel-master", "saltline-zero", "black-water", "sink-the-signal"];

function stillUnlocked(cleared, opened = []) {
  const before = OLD.filter((id, i) => i === 0 || cleared.includes(OLD[i - 1]) || opened.includes(id));
  return NEW.filter((id, i) => i === 0 || before.includes(id) || cleared.includes(NEW[i - 1]));
}

const readMenu = () => {
  document.querySelector('[data-sl="campaign"]').click();
  const open = (selector, key) => [...document.querySelectorAll(`${selector}:not(.locked)`)].map((b) => b.dataset[key]);
  const out = {
    unlocked: open(".sl-opc", "op"),
    guns: open(".sl-gun", "gun").sort(),
    count: parseInt(document.querySelector(".sl-progress").textContent, 10),
    op: SLCampaign.state.op,
    best: Object.keys(SLCampaign.state.best).sort(),
    gunCredit: SLCampaign.state.gunCredit,
    holdoutArea: SLCampaign.holdoutArea,
  };
  document.querySelector('[data-sl="back"]').click();
  return out;
};

const probe = () => {
  const campaign = SLCampaign;
  const state = campaign.state;
  const op = campaign.operation().id;
  const unlocked = SLOperations.OPS.filter((o) => ((state.op = o.id), campaign.operation().id === o.id)).map((o) => o.id);
  const guns = SLArsenal.GUNS.filter((g) => ((state[g.slot] = g.id), campaign.operation(), state[g.slot] === g.id))
    .map((g) => g.id)
    .sort();
  return { unlocked, guns, count: state.cleared.length, op, best: Object.keys(state.best).sort(), gunCredit: state.gunCredit, holdoutArea: state.holdoutArea };
};

module.exports = {
  name: "saves",
  async run(browser) {
    const broken = { version: 99, best: null, op: 5, holdoutArea: "ship" };
    const { page, errors } = await openGame(browser, { viewport: { width: 480, height: 270 }, storage: { [SAVE]: broken } });
    const table = await page.evaluate(() => SLArsenal.GUNS.filter((g) => !g.unlockAfter).map((g) => ({ id: g.id, unlock: g.unlock || 0 })));
    const gunsFor = (n) => table.filter((g) => g.unlock <= n).map((g) => g.id).sort();
    const booted = await page.evaluate(readMenu);
    assert.deepEqual(booted, { unlocked: ["first-light"], guns: gunsFor(0), count: 0, op: "first-light", best: [], gunCredit: 0, holdoutArea: "ship" }, "the game did not start from a broken save");

    const rerun = async (raw, inspect) => {
      await page.evaluate(
        ([key, value]) => {
          window.__campaign = SLCampaign;
          value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value);
        },
        [SAVE, raw],
      );
      await page.addScriptTag({ path: CAMPAIGN });
      const result = await page.evaluate(inspect);
      await page.evaluate(() => (window.SLCampaign = window.__campaign));
      return result;
    };
    const load = (save) => rerun(save === null ? null : JSON.stringify(save), probe);
    const stays = async (save, what) => {
      const first = await load(save);
      let stored = JSON.stringify(save);
      for (let i = 0; i < 2; i++) {
        stored = await rerun(stored, () => {
          SLCampaign.remember("holdoutArea", SLCampaign.holdoutArea);
          return localStorage.getItem("saltline.campaign.v1");
        });
        assert.deepEqual(await rerun(stored, probe), first, `${what} changed on load ${i + 1}`);
      }
      return first;
    };

    assert.deepEqual(await page.evaluate(() => SLOperations.OPS.map((o) => o.id)), NEW);
    assert.deepEqual(await page.evaluate(() => SLOperations.OPS.map((o) => o.chapter.split(" ")[1])), ["I", "I", "I", "II", "II", "II", "III", "III", "IV", "IV", "IV", "IV", "IV", "V", "V", "V", "V"]);

    for (let done = 0; done <= OLD.length; done++) {
      const cleared = OLD.slice(0, done);
      const s = await load({ version: 2, open: [], cleared, best: {}, op: OLD[Math.min(done, 12)] });
      assert.deepEqual(s.unlocked, stillUnlocked(cleared), `unlocked operations after clearing ${done}`);
      assert.deepEqual(s.guns, gunsFor(done), `guns changed after clearing ${done}`);
      assert.equal(s.count, cleared.filter((id) => NEW.includes(id)).length, `cleared count after clearing ${done}`);
      assert.ok(s.unlocked.includes(s.op), `${s.op} is selected but locked after clearing ${done}`);
    }

    const fresh = await stays(null, "a new save");
    assert.deepEqual([fresh.unlocked, fresh.gunCredit], [["first-light"], 0]);

    const early = OLD.slice(0, OLD.indexOf("black-water") + 1);
    const first = await stays({ cleared: early, best: {}, op: "black-water" }, "a version 1 save");
    assert.deepEqual(first.unlocked, stillUnlocked(early, ["saltline-zero"]), "a version 1 save unlocks the wrong operations");
    assert.equal(first.gunCredit, 2);

    const best = Object.fromEntries(OLD.map((id) => [id, { time: 200, rating: "Sharp" }]));
    const all = await stays({ version: 2, open: [], cleared: OLD, best, op: "sink-the-signal" }, "a finished save");
    for (const id of CHANGED) assert.ok(!all.best.includes(id), `the old best time on ${id} is kept`);
    for (const id of NEW.filter((id) => OLD.includes(id) && !CHANGED.includes(id))) assert.ok(all.best.includes(id), `the best time on ${id} is gone`);
    assert.deepEqual(all.unlocked, stillUnlocked(OLD));

    const surge = OLD.slice(0, OLD.indexOf("storm-surge") + 1);
    const gone = await stays({ version: 2, open: [], cleared: surge, best: {}, op: "blackout" }, "a save on a removed operation");
    assert.equal(gone.op, "iron-gulls");

    const opened = await stays({ version: 2, open: ["saltline-zero"], cleared: ["first-light"], best: {}, op: "saltline-zero" }, "a save with an opened operation");
    assert.deepEqual(opened.unlocked, stillUnlocked(["first-light"], ["saltline-zero"]), "an operation opened by an earlier migration locked again");
    assert.equal(opened.op, "saltline-zero");

    const release = ({ version, open, best, cleared, ...save }) => ({ ...save, cleared: cleared.filter((id) => OLD.includes(id)), version: 2, open: version === 2 ? open : cleared.some((id) => ["saltline-zero", "black-water"].includes(id)) ? ["saltline-zero"] : [], best });
    const reached = NEW.slice(0, NEW.indexOf("dead-drift"));
    const played = { version: 3, open: ["saltline-zero"], cleared: reached, best: Object.fromEntries(reached.map((id) => [id, { time: 210, rating: "Clean" }])), op: "dead-drift", gunCredit: 2 };
    const ahead = await load(played);
    const rolledBack = await stays(release(played), "a save that went through the released build");
    assert.deepEqual(rolledBack.guns, ahead.guns, "a rollback costs a gun");
    assert.deepEqual([rolledBack.gunCredit, rolledBack.count], [2, reached.filter((id) => OLD.includes(id)).length]);
    assert.deepEqual(rolledBack.best, ahead.best, "a rollback costs best times");
    const clearedOnRelease = await load({ ...release({ ...played, gunCredit: 1 }), cleared: [...reached, "last-light", "blackout"] });
    assert.equal(clearedOnRelease.gunCredit, 2, "removed operations cleared after a rollback do not count");
    const later = await load({ ...played, version: 4 });
    assert.deepEqual(later, ahead, "a save from a later version loses something");

    const malformed = [
      ["no cleared list", { version: 3, holdoutArea: "ship" }, []],
      ["a cleared list that is text", { version: 3, cleared: "saltline-zero", open: {}, best: null, holdoutArea: "ship" }, []],
      ["a version 1 save with an object for cleared", { cleared: { "first-light": true }, holdoutArea: "ship" }, []],
      ["a version 2 save with nothing usable", { version: 2, cleared: null, open: "saltline-zero", best: null, holdoutArea: "ship" }, []],
      ["an unknown version", { version: 99, cleared: ["first-light", "dry-tanks"], best: null, op: "nowhere", holdoutArea: "ship" }, ["first-light", "dry-tanks"]],
    ];
    for (const [what, save, cleared] of malformed) {
      const s = await load(save);
      assert.deepEqual(s.unlocked, stillUnlocked(cleared), `${what}: unlocked operations`);
      assert.deepEqual([s.guns, s.count, s.gunCredit, s.best], [gunsFor(cleared.length), cleared.length, 0, []], what);
      assert.ok(s.unlocked.includes(s.op), `${what}: ${s.op} is selected but locked`);
      assert.equal(s.holdoutArea, "ship", `${what}: the whole save was thrown away`);
    }
    for (const raw of ["{not json", "null", "7"]) assert.deepEqual((await rerun(raw, probe)).unlocked, ["first-light"], `stored text ${raw}`);

    await page.addInitScript((key) => (window.__stored = localStorage.getItem(key)), SAVE);
    const restart = async () => {
      await page.waitForTimeout(1000);
      await reloadGame(page);
      return page.evaluate(readMenu);
    };
    const cut = OLD.slice(0, OLD.indexOf("last-light") + 1);
    const migrated = { version: 2, open: [], cleared: cut, best: {}, op: "kennel-master" };
    const expected = await load(migrated);
    await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [SAVE, migrated]);
    const real = await restart();
    assert.deepEqual(real, expected, "a real restart reads a save differently");
    assert.deepEqual([real.unlocked, real.guns, real.count, real.gunCredit, real.op], [stillUnlocked(cut), gunsFor(4), 3, 1, "kennel-master"]);
    await page.evaluate(() => SLCampaign.remember("holdoutArea", SLCampaign.holdoutArea));
    assert.deepEqual(await restart(), real, "a migrated save changed on its second restart");

    const earned = await page.evaluate(() => {
      SLCampaign.beginRun();
      SLCampaign.complete(300, "Clean");
      return SLCampaign.state.best["kennel-master"].time;
    });
    assert.equal(earned, 300);
    const after = await restart();
    const stored = await page.evaluate(() => window.__stored);
    assert.ok(after.best.includes("kennel-master"), `a new best time on a changed operation is deleted on restart, stored at start ${stored}, after ${JSON.stringify(after)}`);
    assert.deepEqual([after.gunCredit, after.count, after.guns], [1, 4, gunsFor(5)]);
    assert.deepEqual(after.unlocked, stillUnlocked([...cut, "kennel-master"]));

    const endingAfter = (ids) =>
      page.evaluate((ids) => {
        Object.assign(SLCampaign.state, { cleared: ids, open: ["assembly-line"], op: "assembly-line" });
        SLCampaign.beginRun();
        SLCampaign.complete(300, "Clean");
        const line = document.querySelector(".sl-unlocks");
        return line.hidden ? "" : line.textContent;
      }, ids);
    assert.equal(await endingAfter(NEW.filter((id) => !["bad-cargo", "dead-drift"].includes(id))), "", "the campaign is called complete with two operations left");
    assert.equal(await endingAfter(NEW), "Campaign complete. The assembly line has stopped, but the mast on the headland is still sending.");

    await page.evaluate(() => {
      const gun = (id, unlockAfter) => {
        if (SLArsenal.byId[id]) return;
        const entry = { id, slot: "primary", rig: "rifle", name: id, kind: "Test gun", blurb: "Test gun.", unlockAfter };
        SLArsenal.GUNS.push(entry);
        SLArsenal.byId[id] = entry;
      };
      gun("test-late", "three-short");
      gun("test-ghost", "no-such-op");
      if (!SLOperations.byId["three-short"]) {
        const op = { ...SLOperations.OPS[0], id: "three-short", name: "Three Short" };
        SLOperations.OPS.push(op);
        SLOperations.byId[op.id] = op;
      }
    });
    const locked = await load({ version: 3, open: [], cleared: ["first-light"], best: {}, op: "first-light", gunCredit: 40 });
    for (const id of ["hp1", "gl4", "ac2", "test-late", "test-ghost"]) assert.ok(!locked.guns.includes(id), `${id} is given by gun credit`);

    const special = (cleared) =>
      page.evaluate((cleared) => {
        Object.assign(SLCampaign.state, { cleared, gunCredit: 40, primary: "test-late" });
        document.querySelector('[data-sl="campaign"]').click();
        const read = (id) => {
          const button = document.querySelector(`.sl-gun[data-gun="${id}"]`);
          return button && { locked: button.classList.contains("locked"), text: button.querySelector("small").textContent };
        };
        const out = { late: read("test-late"), ghost: read("test-ghost") };
        document.querySelector('[data-sl="back"]').click();
        SLCampaign.operation();
        out.primary = SLCampaign.state.primary;
        return out;
      }, cleared);
    assert.deepEqual(await special(["first-light"]), { late: { locked: true, text: "Unlocks after Three Short" }, ghost: null, primary: "pac9" });
    assert.deepEqual(await special(["first-light", "three-short"]), { late: { locked: false, text: "Test gun" }, ghost: null, primary: "test-late" });

    assert.deepEqual(errors, []);
    await page.close();
    return ["a gun tied to an operation ignores gun credit and opens when that operation is cleared", "version 1 and 2 saves unlock exactly what they should in the new order, with their guns", "broken saves start the game with what can be read"];
  },
};
