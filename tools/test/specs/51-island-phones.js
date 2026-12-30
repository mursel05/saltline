const assert = require("assert/strict");
const { open } = require("../island-holdout");

const PHONE = { width: 780, height: 360 };
const SCRATCH_RELEASE_MS = 4500;
const ALLOWED = 1.1;
const LAYOUTS = [PHONE, { width: 915, height: 412 }];
const PRESETS = ["default", "left", "claw"];
const STAIRS_DOWN = [[24.6, -32], [23.6, -29], [20.4, -22.5], [20.6, -17.5], [27.6, -17.5], [29.4, -19.2], [33, -17.2], [35, -15.4]];

const bossWave = async () => {
  await H.start("island");
  H.wave(5);
  T.sim(100);
  const boss = H.boss()?.kind;
  for (let i = 0; i < 5; i++) __G.render.frame(0.016);
  H.killAll();
  __G.game.run.queue.length = 0;
  SLBosses.clear();
  __G.enemies.clear();
  for (let i = 0; i < 5; i++) __G.render.frame(0.016);
  return boss;
};

async function visit(page, cdp) {
  assert.equal(await page.evaluate(bossWave), "heron", "the boss wave brought no Heron");
  await page.waitForTimeout(SCRATCH_RELEASE_MS);
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize, backingStorageSize = 0 } = await cdp.send("Runtime.getHeapUsage");
  const gpu = await page.evaluate(() => ({ ...__G.renderer.info.memory }));
  return { geometries: gpu.geometries, textures: gpu.textures, heapMB: +((usedSize + backingStorageSize) / 2 ** 20).toFixed(1) };
}

async function memory(browser, notes) {
  const { page, errors } = await open(browser);
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => H.start("yard"));
  const first = await visit(page, cdp);
  await page.evaluate(() => H.start("ship"));
  const last = await visit(page, cdp);
  for (const key of Object.keys(first))
    assert.ok(last[key] <= first[key] * ALLOWED, `${key} grew from ${first[key]} on the first visit to the island to ${last[key]} on the last`);
  assert.deepEqual(errors, []);
  await page.close();
  notes.push(`island memory on the first visit ${JSON.stringify(first)}, on the last ${JSON.stringify(last)}`);
}

async function thumbs(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id: id + 1 })) });
  const THUMB = [150, 270];
  const RUN_ON = 0.9;
  let stick = THUMB;
  return {
    async use() {
      const button = await page.evaluate(() => {
        const el = document.querySelector(".touch.on .t-interact.on");
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        return { x, y, reachable: el.contains(document.elementFromPoint(x, y)) && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
      });
      assert.ok(button, "no USE button on the screen");
      assert.ok(button.reachable, "the USE button is covered or off the screen");
      await send("touchStart", [[button.x, button.y]]);
    },
    async push() {
      await send("touchStart", [THUMB]);
      await send("touchMove", [[THUMB[0], 0]]);
      const reach = await page.evaluate(() => -new DOMMatrix(document.querySelector(".touch.on .t-nub").style.transform).m42);
      stick = [THUMB[0], THUMB[1] - reach * RUN_ON];
      await send("touchMove", [stick]);
    },
    async jump() {
      const button = await page.evaluate(() => {
        const r = document.querySelector(".touch.on .t-jump").getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      await send("touchStart", [stick, button]);
    },
    lift: () => send("touchEnd", []),
  };
}

const walk = ([points, reach]) => {
  const { player } = __G;
  const missed = [];
  player.enabled = true;
  for (const [x, z] of points) {
    let steps = 0;
    for (; steps < 720 && Math.hypot(player.pos.x - x, player.pos.z - z) > reach; steps++) {
      player.yaw = Math.atan2(player.pos.x - x, player.pos.z - z);
      T.god();
      T.sim(1, 1 / 60);
    }
    steps === 720 && missed.push([x, z, +player.pos.x.toFixed(1), +player.pos.y.toFixed(1), +player.pos.z.toFixed(1)]);
  }
  return { missed, height: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(1) };
};

const climbSpots = () => {
  const { CONTAINER, STAIR } = SLFulmar;
  const { low, along, length } = CONTAINER;
  const at = (d) => [low[0] + along[0] * d, low[1] + along[1] * d];
  return {
    start: at(-2),
    foot: at(-0.4),
    on: [at(1.4), at(length / 2)],
    edge: [29.3, -19.3],
    across: [[STAIR.foot - STAIR.step - 0.5, STAIR.z - 0.3]],
    top: [[21, STAIR.z], [20, -20], [24, -30], [26.6, -32]],
  };
};

async function climbUp(page, hand) {
  const spots = await page.evaluate(climbSpots);
  const go = async (points, reach = 0.35) => {
    await hand.push();
    const at = await page.evaluate(walk, [points, reach]);
    assert.equal(JSON.stringify(at.missed), "[]", `the stick does not take the player up over the container: ${JSON.stringify(at)}`);
    return at;
  };
  const leap = async (points) => {
    await hand.jump();
    const at = await page.evaluate(walk, [points, 0.35]);
    await hand.lift();
    assert.deepEqual(at.missed, [], "the jump button does not take the player up over the container");
  };
  await page.evaluate(([x, z]) => {
    __G.level.climb.set(true);
    __G.player.reset({ pos: new __G.THREE.Vector3(x, 0, z), yaw: 0 });
    T.sim(2);
  }, spots.start);
  await go([spots.foot], 0.1);
  await leap(spots.on);
  await go([spots.edge], 0.3);
  await leap(spots.across);
  const end = await go(spots.top);
  await hand.lift();
  assert.equal(end.height, 9, "the climb does not end on the headland");
}

const sim = (page, steps) => page.evaluate((steps) => (T.god(), T.sim(steps), __G.hud.update(0.05)), steps);

async function begin(page, id, type) {
  await page.evaluate(
    async ([id, type]) => {
      window.__hold = null;
      await T.start(id, { quiet: true });
      T.god();
      for (let i = 0; i < 6 && SLMissions.taskType !== type; i++) SLMissions.debugSkip();
      __G.enemies.clear();
      SLBosses.clear();
      T.sim(2);
    },
    [id, type],
  );
  assert.equal(await page.evaluate(() => SLMissions.taskType), type);
}

async function controls(browser, notes) {
  const { page, errors } = await open(browser, { touch: true, viewport: PHONE });
  const hand = await thumbs(page);

  await begin(page, "last-signal", "escape");
  await climbUp(page, hand);

  await page.evaluate(() => (__G.player.yaw = -Math.PI / 2));
  await sim(page, 2);
  await hand.use();
  await sim(page, 100);
  await hand.lift();
  assert.match(await page.evaluate(() => SLMissions.current.text()), /Get to the boat/, "holding USE does not shut the Harbormaster down");

  await hand.push();
  const down = await page.evaluate(walk, [STAIRS_DOWN, 0.6]);
  await hand.lift();
  assert.deepEqual(down.missed, [], "the stick does not take the player down over the container");

  await begin(page, "assembly-line", "payload");
  await page.evaluate(() => {
    const { pos, st } = SLMissions.current.mule;
    st.hp = 100;
    T.tp(pos.x + 1.4, pos.z);
    __G.player.yaw = Math.PI / 2;
  });
  await sim(page, 2);
  await hand.use();
  await page.evaluate(() => {
    const { pos } = SLMissions.current.mule;
    for (let i = 0; i < 70; i++) {
      T.tp(pos.x + 1.4, pos.z);
      T.god();
      T.sim(1);
    }
  });
  await hand.lift();
  const hp = await page.evaluate(() => SLMissions.current.mule.st.hp);
  assert.ok(hp > 200, `holding USE does not repair the Mule: ${hp}`);

  assert.deepEqual(errors, []);
  await page.close();
  notes.push("with the touch layout: over the container both ways, hold to shut down, repair the Mule");
}

const cutText = () => {
  const bad = [];
  for (const el of document.querySelectorAll(".sl-ops *, .sl-op-detail *")) {
    if (!el.checkVisibility() || ![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
    const box = el.getBoundingClientRect();
    const scroller = el.closest(".sl-op-list, .sl-op-detail")?.getBoundingClientRect();
    const spills = el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible";
    if (spills || box.left < (scroller?.left ?? 0) - 1 || box.right > (scroller?.right ?? innerWidth) + 1) bad.push(el.textContent.trim().slice(0, 40));
  }
  return bad;
};

async function cards(browser, notes) {
  const { page, errors } = await open(browser, { touch: true, viewport: PHONE });
  await page.tap('[data-sl="campaign"]');
  const ids = await page.evaluate(() => SLOperations.OPS.filter((o) => o.area === "island").map((o) => o.id));
  for (const id of ids) {
    await page.evaluate((id) => document.querySelector(`[data-op="${id}"]`).click(), id);
    assert.deepEqual(await page.evaluate(cutText), [], `text is cut off on the card of ${id}`);
  }
  await page.tap('[data-sl="back"]');
  await page.tap('[data-sl="holdout"]');
  await page.tap('[data-area="island"]');
  assert.deepEqual(await page.evaluate(cutText), [], "text is cut off on the island's Holdout screen");
  assert.deepEqual(errors, []);
  await page.close();
  notes.push(`no text cut off on the cards of ${ids.length} island operations and its Holdout screen at ${PHONE.width}x${PHONE.height}`);
}

const longestRadio = () => {
  const lines = [];
  const collect = (value, spoken) => {
    if (typeof value === "string") spoken && lines.push(value);
    else if (value && typeof value === "object") for (const [key, child] of Object.entries(value)) collect(child, spoken || /radio|doneLine/i.test(key));
  };
  collect(SLOperations.OPS, false);
  return lines.sort((a, b) => b.length - a.length)[0];
};

const crowd = ([line, escaping]) => {
  const { hud } = __G;
  document.querySelector(".sl-bar.escape")?.remove();
  if (escaping) document.querySelector("#ui").insertAdjacentHTML("beforeend", '<div class="sl-bar escape"></div>');
  hud.clearRadio();
  hud.radio(line, 30, "Harbormaster");
  for (let i = 0; i < 200; i++) hud.update(0.05);
  hud.setPrompt("Cut relay G \u2014 Shed Annex", 0.4);
  hud.message("They don't know you are here. Crouch, use a suppressed gun, strike from behind.", 30);
};

const overlaps = () => {
  const shown = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0;
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const textRects = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()];
  };
  const radio = [...textRects(document.querySelector(".comms-who")), ...document.querySelector(".comms-t").getClientRects()];
  const prompt = [...document.querySelector(".h-prompt.on").children].filter(shown).map((el) => el.getBoundingClientRect());
  const message = document.querySelector(".h-msg.on").getBoundingClientRect();
  const buttons = [...document.querySelectorAll(".touch.on .t-btn")].filter(shown);
  const found = [];
  if (!radio.length || !prompt.length || !buttons.some((b) => b.classList.contains("t-interact"))) found.push("nothing to measure");
  if (prompt.some((p) => hit(p, message))) found.push("the message covers the prompt");
  if (prompt.some((p) => radio.some((r) => hit(p, r)))) found.push("the radio line covers the prompt");
  for (const button of buttons) {
    if (radio.some((r) => hit(r, button.getBoundingClientRect()))) found.push(`radio text under ${button.dataset.a}`);
    if (hit(message, button.getBoundingClientRect())) found.push(`the message under ${button.dataset.a}`);
  }
  if (radio.some((r) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight)) found.push("radio text off the screen");
  return found;
};

async function crowdedHud(browser, notes) {
  const bad = [];
  let line = "";
  for (const size of LAYOUTS) {
    const { page, errors } = await open(browser, { touch: true, viewport: size });
    const hand = await thumbs(page);
    await begin(page, "assembly-line", "payload");
    await hand.push();
    await hand.lift();
    line = await page.evaluate(longestRadio);
    for (const preset of PRESETS)
      for (const escaping of [false, true]) {
        await page.evaluate((preset) => SLMobile.setPreset(preset), preset);
        await page.evaluate(crowd, [line, escaping]);
        await page.waitForTimeout(400);
        const found = await page.evaluate(overlaps);
        found.length && bad.push(`${size.width}x${size.height} ${preset}${escaping ? " during the escape" : ""}: ${found.join(", ")}`);
      }
    assert.deepEqual(errors, []);
    await page.close();
  }
  assert.ok(line.length > 150, `the longest radio line was not found: ${line}`);
  assert.equal(bad.join(" / "), "");
  notes.push(`a ${line.length}-letter radio line, a prompt and a message stay clear of each other and of the buttons in ${PRESETS.length} presets at ${LAYOUTS.map((s) => `${s.width}x${s.height}`).join(" and ")}`);
}

module.exports = {
  name: "island-phones",
  async run(browser) {
    const notes = [];
    await memory(browser, notes);
    await controls(browser, notes);
    await cards(browser, notes);
    await crowdedHud(browser, notes);
    return notes;
  },
};
