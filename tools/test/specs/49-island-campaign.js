const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const viewport = { width: 480, height: 270 };
const params = { step: "1", q: "low", noaudio: "1" };
const ISLAND = ["sink-the-signal", "landfall", "three-short", "proving-ground", "assembly-line", "last-signal"];

const helpers = () => {
  const G = __G;
  const shown = (screen) => T.screen() === screen;
  const wait = async (test, what) => {
    const until = performance.now() + 60000;
    while (!test()) {
      if (performance.now() > until) throw new Error(`${what}: ${G.game.state}, ${T.screen()}, ${SLMissions.taskType}`);
      await new Promise((done) => setTimeout(done, 30));
    }
  };
  const press = (screen, act) => document.querySelector(`.m-screen[data-s="${screen}"] [data-act="${act}"]`).click();
  window.C = {
    wait,
    press,
    async playing() {
      await wait(() => ["intro", "playing"].includes(G.game.state) && !shown("loading"), "no start");
      T.finishIntro();
      T.god();
      T.sim(2);
    },
    now() {
      const op = SLCampaign.operation();
      return { op: op.id, area: SLAreas.current, task: SLMissions.taskType, first: op.tasks?.[0].type ?? "relays", state: G.game.state, tint: G.render.post.tint.join(), bosses: SLBosses.list.map((b) => b.kind).join() };
    },
    async finish() {
      for (let i = 0; i < 40 && SLMissions.taskType; i++) {
        T.god();
        SLMissions.debugSkip();
        T.sim(1);
      }
      const { x, z } = G.level.extraction.pos;
      for (let i = 0; i < 400 && G.game.state === "playing"; i++) {
        T.god();
        G.enemies.clear();
        T.tp(x + 0.6, z);
        T.sim(1);
      }
      for (let i = 0; i < 40 && G.game.state === "scene"; i++) {
        SLScenes.skip();
        T.sim(4);
      }
      await wait(() => (G.game.state === "complete" && T.sim(2), shown("complete")), "no results");
      return { cleared: [...SLCampaign.state.cleared], stored: JSON.parse(localStorage.getItem("saltline.campaign.v1")).cleared, last: SLCampaign.operation().id };
    },
    async deploy(id) {
      document.querySelector('[data-sl="campaign"]').click();
      const card = document.querySelector(`.sl-opc[data-op="${id}"]`);
      if (card.classList.contains("locked")) throw new Error(`${id} is locked`);
      card.click();
      await G.game.start({ skipIntro: true, mode: "mission" });
      await C.playing();
    },
    async quit() {
      G.game.pause();
      press("paused", "totitle");
      await wait(() => shown("title"), "no title");
    },
    left() {
      const root = G.scene.getObjectByName("bosses");
      return {
        ...C.now(),
        boxes: G.physics.boxes.length,
        routes: G.physics.routeBlocks.length,
        models: root ? root.children.length : 0,
        bars: document.querySelectorAll(".sl-bar").length,
        climb: !!G.level.climb?.object.visible,
        power: G.level.climb ? SLLowLook.uniforms.uLowLamps.value.map((v) => v.w).join() : "",
        lean: SLShip.lean,
        text: SLMissions.text,
        markers: SLMissions.markers().map((m) => m.id).join(),
        scene: G.scene.children.map((o) => o.name).filter(Boolean).sort().join(),
      };
    },
  };
};

async function nextOperation(browser, notes) {
  const cleared = await openGame(browser, { params: { ...params, unlockall: "1" }, viewport });
  const { page, errors } = cleared;
  await page.evaluate(helpers);
  const seen = await page.evaluate(async (first) => {
    const out = [];
    SLCampaign.state.op = first;
    await __G.game.start({ skipIntro: true, mode: "mission" });
    await C.playing();
    for (let i = 0; i < 6; i++) {
      out.push(C.now());
      const { last } = await C.finish();
      out.at(-1).finished = last;
      out.at(-1).next = !!document.querySelector('.m-screen[data-s="complete"] [data-act="nextop"]').getClientRects().length;
      if (i === 5) break;
      C.press("complete", "nextop");
      await C.wait(() => __G.game.state !== "complete" && !["complete", "loading"].includes(T.screen()), "next operation does not start");
      await C.playing();
    }
    return out;
  }, ISLAND[0]);
  assert.deepEqual(seen.map((s) => s.op), ISLAND, "the order of the next operations");
  for (const s of seen) {
    assert.deepEqual([s.finished, s.state, s.area], [s.op, "playing", s.op === "sink-the-signal" ? "ship" : "island"], JSON.stringify(s));
    assert.equal(s.task, s.first, `the first task of ${s.op}`);
  }
  assert.deepEqual(seen.map((s) => s.next), [true, true, true, true, true, false], "the next button");
  assert.deepEqual(errors, []);
  await page.close();
  notes.push("\"Next operation\" leads from 13 through 18, each with its own area and first task, and is gone after 18");
}

async function quitting(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { ...params, unlockall: "1" }, viewport });
  await page.evaluate(helpers);
  const r = await page.evaluate(async (ids) => {
    const clean = {};
    for (const id of ids) {
      await C.deploy(id);
      clean[id] = C.left();
      await C.quit();
    }
    const out = [];
    for (const [i, id] of ids.slice(0, 4).entries()) {
      const count = SLOperations.byId[id].tasks.length;
      for (let task = 0; task < count; task++) {
        await C.deploy(id);
        for (let k = 0; k < task; k++) SLMissions.debugSkip();
        T.god();
        const mark = SLMissions.markers().find((m) => m.kind !== "extract");
        mark && T.tp(mark.pos.x + 0.6, mark.pos.z + 0.4);
        window.__hold = true;
        for (let k = 0; k < 60; k++) (T.god(), T.sim(1));
        window.__hold = false;
        const during = SLMissions.taskType;
        await C.quit();
        const title = { models: __G.scene.getObjectByName("bosses")?.children.length ?? 0, enemies: __G.enemies.list.length, bars: document.querySelectorAll(".sl-bar").length };
        const other = ids[(i + 1 + task) % ids.length] === id ? ids[(i + 2 + task) % ids.length] : ids[(i + 1 + task) % ids.length];
        await C.deploy(other);
        out.push({ id, task, during, other, title, left: C.left(), want: clean[other] });
        await C.quit();
      }
    }
    return out;
  }, ISLAND.slice(1));
  for (const s of r) {
    const told = `${s.id}, task ${s.task + 1} (${s.during}), then ${s.other}`;
    assert.ok(s.during, `no task was running: ${told}`);
    assert.deepEqual(s.title, { models: 0, enemies: 0, bars: 0 }, `left on the title screen: ${told}`);
    assert.deepEqual(s.left, s.want, `the next operation differs from a clean start: ${told}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
  notes.push(`quitting 14 to 17 in each of their ${r.length} tasks leaves nothing for the operation started next`);
}

async function oldSaves(browser, notes) {
  const saves = {
    "version 1": { cleared: ["first-light", "dry-tanks", "dockworker", "last-light", "kennel-master", "storm-surge", "blackout", "iron-gulls", "black-water"], best: {}, op: "black-water" },
    "version 2": { version: 2, open: [], cleared: ["first-light", "dry-tanks", "dockworker", "last-light", "kennel-master", "storm-surge", "blackout", "iron-gulls", "black-water", "quiet-boarding", "passenger", "sink-the-signal"], best: { "first-light": { time: 200, rating: "Sharp" } }, op: "sink-the-signal" },
  };
  for (const [name, save] of Object.entries(saves)) {
    const { page, errors } = await openGame(browser, { params, viewport, storage: { [SAVE]: save } });
    await page.evaluate(helpers);
    const r = await page.evaluate(async () => {
      const all = SLOperations.OPS.map((o) => o.id);
      const played = [];
      for (const id of all) {
        if (SLCampaign.state.cleared.includes(id)) continue;
        await C.deploy(id);
        const end = await C.finish();
        played.push([id, end.last, end.stored.includes(id)]);
        C.press("complete", "totitle");
        await C.wait(() => T.screen() === "title", "no title");
      }
      return { all, played };
    });
    for (const [id, last, stored] of r.played) assert.deepEqual([last, stored], [id, true], `${name}: ${id} is not saved`);
    const before = new Set(save.cleared);
    assert.deepEqual(r.played.map(([id]) => id), r.all.filter((id) => !before.has(id)), `${name}: operations left to play`);
    await reloadGame(page);
    const after = await page.evaluate(() => {
      const { version, cleared, gunCredit } = SLCampaign.state;
      return { version, cleared: [...cleared].sort(), gunCredit, count: document.querySelector(".sl-progress").textContent, hint: document.querySelector(".sl-home-hint").textContent };
    });
    assert.deepEqual([after.version, after.cleared, after.gunCredit, after.count], [3, [...r.all].sort(), 2, "18 / 18 cleared"], `${name} after a reload`);
    assert.equal(after.hint, "Campaign complete. The Harbormaster is off.", name);
    assert.deepEqual(errors, []);
    await page.close();
    notes.push(`a ${name} save goes on through ${r.played.length} operations to 18 cleared, also after a reload`);
  }
}

module.exports = {
  name: "island-campaign",
  async run(browser) {
    const notes = [];
    for (const part of [nextOperation, quitting, oldSaves]) await part(browser, notes);
    return notes;
  },
};
