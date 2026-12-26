const assert = require("assert/strict");
const { openGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const EARLIER = ["first-light", "dry-tanks", "dockworker", "kennel-master", "storm-surge", "iron-gulls", "saltline-zero", "black-water", "quiet-boarding", "passenger", "bad-cargo", "dead-drift", "sink-the-signal"];
const ACT_V = ["landfall", "three-short", "proving-ground", "assembly-line"];
const CLOCKS = ["08:10", "11:30", "14:20", "18:40"];
const PARS = [[270, 390], [320, 460], [260, 380], [360, 520]];
const GUN_AFTER = { landfall: "gl4", "three-short": "hp1", "proving-ground": "ac2" };
const LIGHTS = {
  landfall: { rain: 0, exposure: 1.02, saturation: 1.04, sun: 1.15, tint: [1.02, 1, 0.94] },
  "three-short": { rain: 0.35, exposure: 0.92, saturation: 0.78, sun: 0.55, tint: [0.96, 0.99, 1.03] },
  "proving-ground": { rain: 0, exposure: 1.7, saturation: 1.05, sun: 1.4, tint: [0.97, 1.02, 1.12] },
  "assembly-line": { rain: 0, exposure: 0.85, saturation: 1.12, sun: 1, tint: [1.32, 0.86, 0.56] },
};
const viewport = { width: 480, height: 270 };
const saved = (cleared, more = {}) => ({ [SAVE]: { version: 3, open: [], cleared, best: {}, op: cleared.at(-1), gunCredit: 0, ...more } });

const readMenu = (change) => {
  change && Object.assign(SLCampaign.state, change);
  document.querySelector('[data-sl="campaign"]').click();
  const open = (selector, key) => [...document.querySelectorAll(`${selector}:not(.locked)`)].map((b) => b.dataset[key]);
  const special = ["gl4", "hp1", "ac2"];
  const out = {
    ops: open(".sl-opc", "op"),
    listed: [...document.querySelectorAll(".sl-gun")].map((b) => b.dataset.gun).filter((id) => special.includes(id)).sort(),
    guns: open(".sl-gun", "gun").filter((id) => special.includes(id)).sort(),
    home: document.querySelector(".sl-home-hint").textContent,
  };
  document.querySelector('[data-sl="back"]').click();
  return out;
};

async function opensAfterTheShip(page) {
  const entries = await page.evaluate((ids) => {
    const ops = SLOperations.OPS;
    return { order: ops.map((o) => o.id), act: ids.map((id) => ops.find((o) => o.id === id)).map((o) => o && { area: o.area, chapter: o.chapter, clock: o.clock, par: o.par }) };
  }, ACT_V);
  assert.deepEqual(entries.order, [...EARLIER, ...ACT_V]);
  assert.deepEqual(entries.act, ACT_V.map((_, i) => ({ area: "island", chapter: "Act V \u00B7 Fulmar Island", clock: CLOCKS[i], par: PARS[i] })));

  const finished = await page.evaluate(readMenu);
  assert.deepEqual(finished.ops, [...EARLIER, "landfall"], "a save with 13 cleared does not open exactly operation 14");
  assert.match(finished.home, /13\/17 cleared · next: Op 14 Landfall/);
  const unfinished = await page.evaluate(readMenu, { cleared: EARLIER.slice(0, 12) });
  assert.deepEqual(unfinished.ops, EARLIER, "operation 14 is open before 13 is cleared");

  const credit = await page.evaluate(readMenu, { cleared: EARLIER, gunCredit: 40 });
  assert.deepEqual([credit.listed, credit.guns], [["ac2", "gl4", "hp1"], []], "gun credit alone gives an island gun");
  const cleared = [...EARLIER];
  const guns = [];
  for (const id of ACT_V) {
    cleared.push(id);
    GUN_AFTER[id] && guns.push(GUN_AFTER[id]);
    const s = await page.evaluate(readMenu, { cleared: [...cleared], gunCredit: 0 });
    assert.deepEqual(s.guns, [...guns].sort(), `guns after ${id}`);
    assert.deepEqual(s.ops, [...EARLIER, ...ACT_V].slice(0, Math.min(17, cleared.length + 1)), `operations after ${id}`);
  }
}

const readCards = (ids) => {
  document.querySelector('[data-sl="campaign"]').click();
  const cards = ids.map((id) => {
    document.querySelector(`.sl-opc[data-op="${id}"]`).click();
    const text = (selector) => document.querySelector(selector).textContent;
    return { id, map: document.querySelector(".sl-map svg").getAttribute("aria-label"), tasks: text(".sl-d-tasks"), texts: [text(".sl-d-premise"), text(".loc-card span"), text(".loc-card b")] };
  });
  document.querySelector('[data-sl="back"]').click();
  return cards;
};

async function cardsAndTexts(page) {
  await page.evaluate((cleared) => Object.assign(SLCampaign.state, { cleared }), [...EARLIER, ...ACT_V]);
  for (const card of await page.evaluate(readCards, ACT_V)) {
    assert.match(card.map, /Fulmar Island/, `${card.id} shows another map`);
    assert.match(card.tasks, /Reach the boat$/);
    assert.match(card.texts[2], /Fulmar Island/);
    for (const text of card.texts) assert.ok(text.length > 15, `${card.id}: a text is missing`);
  }
  const lines = await page.evaluate((ids) => ids.map((id) => {
    const { premise, card, debrief, radio } = SLOperations.byId[id];
    return { id, radio, all: [premise, card, debrief, radio.intro, radio.all, radio.done] };
  }), ACT_V);
  for (const { id, all } of lines) {
    for (const text of all) assert.ok(text, `${id}: a text is missing`);
    assert.doesNotMatch(all.join(" "), /\b(he|she|him|her|his|hers|himself|herself)\b/i, `${id}: a radio line gives somebody a gender`);
    assert.doesNotMatch(all.join(" "), /quay|ladder/i, `${id}: a place that is not on the island`);
  }
}

async function endingLine(page) {
  const after = (cleared, op) => page.evaluate(({ cleared, op }) => {
    Object.assign(SLCampaign.state, { cleared, op });
    SLCampaign.beginRun();
    SLCampaign.complete(300, "Clean");
    return document.querySelector(".sl-unlocks").textContent + document.querySelector(".sl-home-hint").textContent;
  }, { cleared, op });
  assert.doesNotMatch(await after(EARLIER, "sink-the-signal"), /complete/i, "the campaign is called complete after 13");
  assert.doesNotMatch(await after([...EARLIER, ...ACT_V].filter((id) => id !== "landfall"), "assembly-line"), /campaign complete/i);
  assert.match(await after([...EARLIER, ...ACT_V], "assembly-line"), /Campaign complete\./);
}

async function toTitle(page) {
  await page.evaluate(() => {
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });
}

async function fourLights(page) {
  const { base, yard } = await page.evaluate(async () => {
    await T.start("first-light");
    return { base: { exposure: __G.render.exposure, sun: __G.render.sun.intensity }, yard: __G.render.post.tint };
  });
  assert.deepEqual(yard, [1, 1, 1], "an operation without a tint is tinted");
  for (const [id, want] of Object.entries(LIGHTS)) {
    const got = await page.evaluate(async (id) => {
      await T.start(id);
      const { render, ground } = __G;
      for (let i = 0; i < 600; i++) ground.update(0.1);
      return { area: SLAreas.current, exposure: render.exposure, sun: render.sun.intensity, saturation: SLOperations.current.atmos.saturation, tint: render.post.tint, rain: Math.round(ground.rainLevel * 1000) / 1000 };
    }, id);
    assert.equal(got.area, "island");
    assert.deepEqual([got.tint, got.saturation, got.rain], [want.tint, want.saturation, want.rain], id);
    assert.ok(Math.abs(got.exposure / base.exposure - want.exposure) < 1e-6 && Math.abs(got.sun / base.sun - want.sun) < 1e-6, `${id}: exposure ${got.exposure}, sun ${got.sun}`);
  }
  await toTitle(page);
  assert.deepEqual(await page.evaluate(() => __G.render.post.tint), [1, 1, 1], "the title screen keeps the evening light");
}

async function playsThrough(browser) {
  const { page, errors } = await openGame(browser, { viewport, storage: saved(EARLIER) });
  for (const id of ACT_V) {
    const run = await page.evaluate(async (id) => {
      const G = __G;
      const { START } = SLFulmar;
      document.querySelector('[data-sl="campaign"]').click();
      document.querySelector(`.sl-opc[data-op="${id}"]`).click();
      await T.start(id, { quiet: true });
      const seen = new Set(G.renderer.info.programs.map((p) => p.cacheKey));
      const guards = G.enemies.list.filter((e) => e.alive && !e.passive);
      const out = {
        id: SLOperations.current.id,
        types: [...new Set(guards.map((e) => e.type))].sort(),
        nearest: Math.min(...guards.map((e) => Math.hypot(e.pos.x - START.x, e.pos.z - START.z))),
        inSea: guards.filter((e) => e.type === "hound" && !SLFulmar.groundAt(e.pos.x, e.pos.z)).length,
      };
      T.sim(10);
      for (const until = window.__frames + 3; window.__frames < until; ) await new Promise((r) => setTimeout(r, 50));
      for (let i = 0; i < 20 && SLMissions.active; i++) {
        T.god();
        for (const e of G.enemies.list) e.alive && e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
        T.sim(4);
      }
      out.late = G.renderer.info.programs.filter((p) => !seen.has(p.cacheKey)).map((p) => p.name || p.type);
      G.enemies.clear();
      const { x, z } = G.level.extraction.pos;
      T.place(x + 1, 0, z);
      T.god();
      T.sim(10);
      return { ...out, state: G.game.state, unlocked: document.querySelector(".sl-unlocks").textContent };
    }, id);
    assert.equal(run.id, id, "the operation is locked");
    assert.deepEqual(run.types, ["gull", "hound"], `${id}: machines at the start`);
    assert.ok(run.nearest >= 10, `${id}: a machine stands ${run.nearest.toFixed(1)} m from the start`);
    assert.equal(run.inSea, 0, `${id}: a Hound stands in the sea`);
    assert.deepEqual(run.late, [], `${id}: shaders compiled during play`);
    assert.equal(run.state, "complete", `${id} does not end at the boat`);
    const next = ACT_V[ACT_V.indexOf(id) + 1];
    next && assert.match(run.unlocked, /^Unlocked: Op 1\d .+ · (GL-4|HP-1|AC-2)/, `${id} unlocks "${run.unlocked}"`);
    await page.evaluate(() => document.querySelector('.m-screen[data-s="complete"] [data-act="totitle"]').click());
    await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });
  }
  assert.deepEqual(errors, []);
  await page.close();
}

const compareTints = async () => {
  const G = __G;
  await T.start("first-light");
  T.god();
  G.enemies.clear();
  const gl = G.renderer.getContext();
  const { frame } = G.render;
  const { render } = G.renderer;
  let shot = null;
  let grade = null;
  G.renderer.render = function (scene, camera) {
    for (const o of [scene, ...scene.children]) /^post-(low-)?grade$/.test(o.material?.name) && (grade = o.material);
    return render.call(this, scene, camera);
  };
  G.render.frame = function (...a) {
    frame.apply(this, a);
    shot = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, shot);
  };
  const picture = async () => {
    for (const until = window.__frames + 3; window.__frames < until; ) {
      window.__step = until - window.__frames;
      await new Promise((r) => setTimeout(r, 30));
    }
    return shot;
  };
  const changed = (a, b) => a.reduce((sum, v, i) => sum + (v !== b[i]), 0);
  const plain = await picture();
  const again = await picture();
  G.render.post.tint = [1.1, 0.95, 0.8];
  const evening = await picture();
  G.render.post.tint = [1, 1, 1];
  const source = grade.fragmentShader;
  const without = source.replace("col *= uTint;", "");
  grade.fragmentShader = without;
  grade.needsUpdate = true;
  const before = await picture();
  return { cut: without !== source, light: plain.reduce((a, b) => a + b, 0) / plain.length, still: changed(plain, again), evening: changed(plain, evening), before: changed(plain, before) };
};

async function whiteTintChangesNothing(browser) {
  for (const q of ["low", "medium"]) {
    const { page, errors } = await openGame(browser, { viewport, params: { q, step: "1", dt: "0", dynres: "0" } });
    const r = await page.evaluate(compareTints);
    assert.ok(r.cut && r.light > 20, `${q}: nothing to compare ${JSON.stringify(r)}`);
    assert.equal(r.still, 0, `${q}: the picture moves by itself`);
    assert.ok(r.evening > 10000, `${q}: a tint does not show`);
    assert.equal(r.before, 0, `${q}: a tint of 1 1 1 changes the yard`);
    assert.deepEqual(errors, []);
    await page.close();
  }
}

async function menuAndLight(browser) {
  const { page, errors } = await openGame(browser, { viewport, storage: saved(EARLIER) });
  await opensAfterTheShip(page);
  await cardsAndTexts(page);
  await endingLine(page);
  await fourLights(page);
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "island-ops",
  async run(browser) {
    await menuAndLight(browser);
    await playsThrough(browser);
    await whiteTintChangesNothing(browser);
    return ["clearing 13 opens 14, and 14 to 16 give one gun each", "operations 14 to 17 can be played to the boat without a late shader", "a tint of 1 1 1 leaves the yard as it was, on Low and on Medium"];
  },
};
