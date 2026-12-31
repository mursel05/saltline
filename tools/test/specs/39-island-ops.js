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
  assert.deepEqual(entries.order, [...EARLIER, ...ACT_V, "last-signal"]);
  assert.deepEqual(entries.act, ACT_V.map((_, i) => ({ area: "island", chapter: "Act V \u00B7 Fulmar Island", clock: CLOCKS[i], par: PARS[i] })));

  const finished = await page.evaluate(readMenu);
  assert.deepEqual(finished.ops, [...EARLIER, "landfall"], "a save with 13 cleared does not open exactly operation 14");
  assert.match(finished.home, /13\/18 cleared · next: Op 14 Landfall/);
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
    assert.deepEqual(s.ops, [...EARLIER, ...ACT_V, "last-signal"].slice(0, cleared.length + 1), `operations after ${id}`);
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
  assert.doesNotMatch(await after([...EARLIER, ...ACT_V], "assembly-line"), /campaign complete/i);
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

function shelterHelpers() {
  const G = __G;
  const { player, enemies, physics } = G;
  const V = (...a) => new G.THREE.Vector3(...a);
  const HUT = [-29, -2];
  const INSIDE = [1, 24];
  const ZONE = [9, 24];
  const spawned = [];
  G.events.on("enemy:spawn", ({ enemy }) => spawned.push(enemy));
  const S = {
    HUT,
    INSIDE,
    ZONE,
    spawned,
    noor: null,
    walls: new Set(),
    person: (name, pos, inside) => ({ type: "hostage", pos, rot: 0, name, where: "north hut", shelter: { pos: INSIDE, radius: 10, inside, text: `Bring ${name} to the generator house` } }),
    hold: (seconds, more) => ({ type: "uplink", pos: ZONE, radius: 3, seconds, waveEvery: 6, mast: false, holdText: "Hold the yard", ...more }),
    async load(tasks) {
      SLOperations.byId.landfall.tasks = tasks;
      await T.start("landfall");
      T.god();
      S.quiet();
    },
    async begin(seconds) {
      await S.load([S.person("Noor", HUT, INSIDE), S.hold(seconds, { awaitShelter: "Get Noor into the generator house", releases: true, calm: 60 })]);
      S.noor = T.marker("hostage").pos;
      S.walls.clear();
      return S.noor.toArray();
    },
    quiet() {
      G.game.run.queue.length = 0;
      enemies.clear();
    },
    put(x, z) {
      player.pos.set(x, physics.groundHeight(x, z, 1), z);
      player.hitPos && player.hitPos.copy(player.pos);
      player.vel.set(0, 0, 0);
    },
    sim(seconds, each) {
      for (let t = 0; t < seconds; t += 0.05) {
        T.sim(1);
        const { x, y, z } = S.noor;
        for (const b of physics.boxes) if (!b.bulletOnly && b.max.y > y + 1.2 && b.min.y < y + 1 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) S.walls.add([x, z].map((v) => +v.toFixed(1)).join());
        each && each();
      }
    },
    walk(x, z, each, until = () => false) {
      for (const point of physics.nav.findPath(player.pos, V(x, 0, z)))
        for (let left; (left = Math.hypot(point.x - player.pos.x, point.z - player.pos.z)) > 0.05 && !until(); ) {
          const k = Math.min(1, 0.17 / left);
          S.put(player.pos.x + (point.x - player.pos.x) * k, player.pos.z + (point.z - player.pos.z) * k);
          S.sim(0.05, each);
        }
    },
    free(x = HUT[0], z = HUT[1] + 1) {
      S.put(x, z);
      window.__hold = true;
      T.tick(28);
      window.__hold = false;
      T.tick(1);
      S.quiet();
    },
    frozen(x, z, mode, type = "hound") {
      const y = physics.groundHeight(x, z, 1);
      const e = enemies.spawn(type === "gull" ? "gull" : "hound", V(x, y, z), { state: "alert" });
      e._update = () => {};
      e.mode = mode;
      e.pos.y = y + (type === "gull" ? 1 : 0);
      e.type = type;
      return e;
    },
    atTheDoor(type) {
      const door = [];
      S.walk(-6.5, 22, () => {
        if (door.length) return;
        S.quiet();
        if (S.noor.x > -14) door.push(S.frozen(-3.3, 24, "patrol", type));
      });
      S.sim(5);
      return door[0];
    },
    bring() {
      S.free();
      S.walk(-6.5, 22, S.quiet);
      S.sim(6, S.quiet);
    },
    health: () => SLMissions.escortHealth,
    loss(seconds) {
      const before = S.health();
      let low = before;
      S.sim(seconds, () => (low = Math.min(low, S.health())));
      return before - low;
    },
    holding: () => !!document.querySelector(".sl-bar.uplink"),
    left: () => +(/(\d+)s$/.exec(SLMissions.text) || [])[1],
    fromInside: () => +Math.hypot(S.noor.x - INSIDE[0], S.noor.z - INSIDE[1]).toFixed(2),
  };
  window.S = S;
}

async function waitsInShelter(page) {
  const r = await page.evaluate(async () => {
    const { enemies, player, game } = __G;
    const out = {};
    await S.begin(20);
    S.free();
    out.freed = SLMissions.text;
    S.put(...S.ZONE);
    S.sim(4, S.quiet);
    out.alone = { text: SLMissions.text, holding: S.holding(), marker: !!T.marker("uplink") };

    await S.begin(20);
    S.free();
    const door = S.atTheDoor("hound");
    out.blocked = { x: S.noor.x, holding: S.holding(), health: S.health() };
    door.damage(1e5, door.pos.clone(), new __G.THREE.Vector3(0, 0, 1), "body");
    S.sim(6);
    out.inside = S.fromInside();

    S.quiet();
    S.put(-20, 24);
    const guard = S.frozen(S.INSIDE[0] + 2, S.INSIDE[1], "engage");
    guard.hp = 1e5;
    out.shot = S.loss(3);
    out.seen = guard.alive && guard.mode;
    S.quiet();
    const blasts = [];
    __G.events.on("explosion", ({ pos }) => blasts.push(pos.distanceTo(S.noor)));
    const before = S.health();
    SLThrow.frag(S.noor.clone().add(new __G.THREE.Vector3(1, 0.3, 0)));
    S.sim(4);
    out.blasted = before - S.health();
    out.blast = blasts[0];

    S.put(...S.ZONE);
    S.spawned.length = 0;
    S.sim(8, () => enemies.list.forEach((e) => (e.passive = true)));
    out.hold = { left: S.left(), waves: S.spawned.length };
    S.quiet();
    S.put(-50, 5);
    SLCues.heard.length = 0;
    S.sim(30, S.quiet);
    out.away = { left: S.left(), inside: S.fromInside(), health: S.health(), alive: player.alive, said: SLCues.heard.map((h) => h.kind) };

    S.put(...S.ZONE);
    for (let i = 0; i < 40 && SLMissions.active; i++) S.sim(1, () => enemies.list.forEach((e) => (e.passive = true)));
    out.ended = !SLMissions.active;
    out.escort = SLMissions.escortPending;
    enemies.clear();
    const stays = S.frozen(-35, 20, "patrol");
    S.spawned.length = 0;
    S.sim(30);
    game.reinforce({ hound: 2 });
    S.sim(27);
    out.calm = { spawned: S.spawned.length, stays: stays.alive && enemies.list.includes(stays), near: Math.hypot(S.noor.x - player.pos.x, S.noor.z - player.pos.z) };
    S.sim(4);
    game.reinforce({ hound: 2 });
    S.sim(6);
    out.after = S.spawned.length;

    S.quiet();
    S.frozen(player.pos.x + 3, player.pos.z, "engage");
    S.sim(1.5);
    out.exposed = 100 - S.health();
    S.quiet();
    const { x, z } = __G.level.extraction.pos;
    S.walk(x + 2, z, S.quiet, () => !SLMissions.escortPending);
    S.sim(3, S.quiet);
    out.boarded = !SLMissions.escortPending;
    out.walls = [...S.walls];
    return out;
  });
  assert.equal(r.freed, "Get Noor into the generator house");
  assert.deepEqual(r.alone, { text: "Get Noor into the generator house", holding: false, marker: false }, "the hold starts without Noor");
  assert.ok(r.blocked.x < -3.5 && r.blocked.x > -9 && !r.blocked.holding, `Noor passes an enemy in the doorway: ${JSON.stringify(r.blocked)}`);
  assert.ok(r.inside < 0.4, `Noor stands ${r.inside} m from the place inside once the doorway is free`);
  assert.equal(r.seen, "engage", "nothing was firing at the shelter");
  assert.ok(r.blast < 2, `the frag went off ${r.blast} m from Noor`);
  assert.equal(r.shot, 0, "a firing Hound hurts Noor in the shelter");
  assert.equal(r.blasted, 0, "a frag hurts Noor in the shelter");
  assert.ok(r.hold.left <= 13 && r.hold.waves > 0, `the hold does not run: ${JSON.stringify(r.hold)}`);
  assert.deepEqual(r.away, { left: 20, inside: r.inside, health: 100, alive: true, said: [] }, "leaving changes more than the progress");
  assert.deepEqual([r.ended, r.escort], [true, true], "Noor is not released after the hold");
  assert.equal(r.calm.spawned, 0, "machines arrive during the calm");
  assert.ok(r.calm.stays, "an enemy that was already there is gone");
  assert.ok(r.calm.near < 3.5, `Noor stays ${r.calm.near} m behind after the hold`);
  assert.ok(r.after > 0, "nothing arrives after the calm");
  assert.ok(r.exposed > 0, "Noor cannot be hurt after leaving the shelter");
  assert.ok(r.boarded, "Noor does not reach the boat");
  assert.deepEqual(r.walls, [], "Noor walks through a wall");
}

async function dyingInTheHold(page) {
  const r = await page.evaluate(async () => {
    const { player, game, level } = __G;
    const start = await S.begin(20);
    S.bring();
    S.put(...S.ZONE);
    S.sim(4, S.quiet);
    const out = { inside: S.fromInside(), holding: S.holding() };
    player.invulnerable = false;
    player.damage(1e4, null, "fail");
    out.dead = !player.alive;
    T.sim(20);
    const again = await S.begin(3);
    out.moved = Math.hypot(...again.map((v, i) => v - start[i]));
    out.text = SLMissions.text;
    out.holdingAgain = S.holding();

    S.bring();
    S.put(...S.ZONE);
    for (let i = 0; i < 10 && SLMissions.active; i++) S.sim(1, S.quiet);
    S.spawned.length = 0;
    game.reinforce({ hound: 1 });
    S.sim(5);
    out.calm = S.spawned.length;
    const { x, z } = level.extraction.pos;
    S.noor.set(x, S.noor.y, z);
    S.sim(0.2);
    out.aboard = !SLMissions.escortPending;
    game.reinforce({ hound: 1 });
    S.sim(5);
    out.after = S.spawned.length;
    return out;
  });
  assert.ok(r.inside < 0.4 && r.holding && r.dead, `no death during the hold: ${JSON.stringify(r)}`);
  assert.deepEqual([r.moved, r.text, r.holdingAgain], [0, "Free Noor", false], "a restart does not put Noor back in the hut");
  assert.deepEqual([r.calm, r.aboard], [0, true]);
  assert.ok(r.after > 0, "the calm goes on after Noor is aboard");
}

async function onlyWalkersBlock(page) {
  const r = await page.evaluate(async () => {
    const out = {};
    for (const type of ["stevedore", "gull"]) {
      await S.begin(20);
      S.free();
      const door = S.atTheDoor(type);
      out[type] = { x: +S.noor.x.toFixed(2), inside: S.fromInside(), there: door.alive };
      door.type = type === "gull" ? "gull" : "hound";
    }
    return out;
  });
  assert.ok(r.stevedore.there && r.stevedore.x < -3.5 && r.stevedore.x > -9, `Noor passes a walking enemy of another type: ${JSON.stringify(r.stevedore)}`);
  assert.ok(r.gull.there && r.gull.inside < 0.4, `a Gull in the doorway stops Noor: ${JSON.stringify(r.gull)}`);
}

async function everyoneIsReleasedAtTheEnd(page) {
  const r = await page.evaluate(async () => {
    const { player } = __G;
    await S.load([S.person("Noor", S.HUT, S.INSIDE), S.person("Mara", [-12, 22], [1, 22]), S.hold(3, { awaitShelter: "Get them inside" })]);
    const people = () => SLMissions.markers().filter((m) => m.id === "hostage").map((m) => m.pos);
    S.noor = people()[0];
    S.free();
    S.walk(-12, 23, S.quiet);
    S.free(-12, 23);
    S.walk(-6.5, 22, S.quiet);
    S.sim(8, S.quiet);
    const out = { safe: people().map((p) => +Math.hypot(p.x - S.INSIDE[0], p.z - S.INSIDE[1]).toFixed(1)) };
    S.put(...S.ZONE);
    for (let i = 0; i < 20 && SLMissions.active; i++) S.sim(1, S.quiet);
    S.sim(6, S.quiet);
    out.ended = !SLMissions.active;
    out.behind = people().map((p) => +Math.hypot(p.x - player.pos.x, p.z - player.pos.z).toFixed(1));
    return out;
  });
  assert.ok(r.safe.length === 2 && r.safe.every((d) => d < 2.5) && r.ended, `two people do not reach the shelter: ${JSON.stringify(r)}`);
  assert.ok(r.behind.every((d) => d < 3.5), `somebody stays in the shelter after the last task: ${r.behind} m`);
}

async function restartInTheCalm(page) {
  const r = await page.evaluate(async () => {
    const { game } = __G;
    const arrivals = () => {
      S.quiet();
      S.spawned.length = 0;
      game.reinforce({ hound: 1 });
      T.sim(100);
      return S.spawned.length;
    };
    await S.load([S.hold(3, { calm: 60 }), S.hold(30, { pos: [-35, 20] })]);
    S.put(...S.ZONE);
    for (let i = 0; i < 10 && SLMissions.progress().relays < 1; i++) {
      S.quiet();
      T.sim(20);
    }
    S.put(-20, 24);
    const out = { calm: arrivals() };
    game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="restart"]').click();
    T.finishIntro();
    T.god();
    out.state = game.state;
    out.text = SLMissions.text;
    out.again = arrivals();
    return out;
  });
  assert.deepEqual([r.calm, r.state, r.text], [0, "playing", "Reach the uplink terminal"], "the restart did not happen during the calm");
  assert.ok(r.again > 0, "the calm goes on after a restart");
}

async function shelter(browser) {
  const { page, errors } = await openGame(browser, { viewport, storage: saved(EARLIER) });
  await page.evaluate(shelterHelpers);
  await waitsInShelter(page);
  await dyingInTheHold(page);
  await onlyWalkersBlock(page);
  await everyoneIsReleasedAtTheEnd(page);
  await restartInTheCalm(page);
  assert.deepEqual(errors, []);
  await page.close();
}

function robotHelpers() {
  const G = __G;
  const { player, enemies, physics } = G;
  const V = (...a) => new G.THREE.Vector3(...a);
  const robots = () => enemies.list.filter((e) => e.type === "stevedore" && !e.passive);
  const R = {
    V,
    spawned: [],
    most: 0,
    alive: () => enemies.list.filter((e) => e.alive && !e.passive),
    robots,
    record() {
      R.spawned.length = R.most = 0;
    },
    facing(e) {
      const [dx, dz] = [player.pos.x - e.pos.x, player.pos.z - e.pos.z];
      return (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / Math.hypot(dx, dz);
    },
    sim(seconds, each) {
      for (let t = 0; t < seconds; t += 0.05) {
        T.sim(1);
        R.most = Math.max(R.most, robots().filter((e) => e.alive || e.fallen).length);
        each && each();
      }
    },
    kill() {
      for (const e of R.alive()) e.damage(1e5, e.pos.clone(), V(0, 0, 1), "head");
    },
    spots(roost) {
      return G.level.coverPoints.filter(({ x, z }) => {
        const eye = V(x, physics.groundHeight(x, z, 1) + 1.62, z);
        const d = eye.distanceTo(roost.top);
        return d > 6 && d < 45 && physics.lineOfSight(eye, eye.clone().sub(roost.top).normalize().multiplyScalar(0.9).add(roost.top));
      });
    },
    paint(roost) {
      const { x, z } = R.spots(roost)[0];
      T.tp(x, z);
      G.camera.position.set(x, player.pos.y + 1.62, z);
      G.camera.lookAt(roost.top);
      G.camera.updateMatrixWorld(true);
      player.ads = 1;
      T.tick(16);
      player.ads = 0;
      return roost.tagged;
    },
    async toBoat() {
      const { x, z } = G.level.extraction.pos;
      T.place(x + 1, 0, z);
      T.god();
      R.sim(10, R.kill);
      return { state: G.game.state, unlocked: document.querySelector(".sl-unlocks").textContent };
    },
    reason: () => document.querySelector('.m-screen[data-s="dead"]').textContent.replace(/\s+/g, " "),
    programs: () => G.renderer.info.programs.map((p) => p.cacheKey),
    async frames(n) {
      for (const until = window.__frames + n; window.__frames < until; ) await new Promise((r) => setTimeout(r, 50));
    },
  };
  G.events.on("enemy:spawn", ({ enemy: e }) => e.passive || R.spawned.push({ type: e.type, role: e.role, x: e.pos.x, z: e.pos.z, t: G.game.run.time }));
  window.R = R;
}

async function landfall(page) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const { player } = G;
    const out = {};
    out.loud = SLOperations.OPS.filter((o) => o.tasks[0].type === "elim" && SLStealth.supports(o)).map((o) => o.id);
    R.record();
    await T.start("landfall", { quiet: true });
    const seen = new Set(R.programs());
    const jetty = () => R.robots().filter((e) => e.alive && Math.hypot(e.pos.x + 46, e.pos.z - 5) < 9);
    const three = jetty();
    out.group = three.map((e) => ({ role: e.role, away: Math.hypot(e.pos.x + 46, e.pos.z - 5) }));
    out.overBeach = R.alive().filter((e) => e.type === "gull" && [-10, 20].some((z) => Math.hypot(e.home.x + 24.5, e.home.z - z) < 1)).length;
    out.nearest = Math.min(...R.alive().map((e) => Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z)));
    out.text = SLMissions.text;
    const at = three.map((e) => e.pos.clone());
    out.backs = three.map(R.facing);
    const said = [];
    const { message } = G.hud;
    G.hud.message = function (text, ...rest) {
      said.push(text);
      return message.call(this, text, ...rest);
    };
    R.sim(60);
    out.waiting = { said: said.includes("They have not seen you"), area: !!T.marker("elim-area") };
    T.tp(-54.5, 5);
    R.sim(0.2);
    out.approach = { said: said.includes("They have not seen you"), area: !!T.marker("elim-area") };
    R.sim(18);
    out.unmarked = !!T.marker("elim-area");
    R.sim(3);
    out.marked = !T.marker("elim-area");
    G.hud.message = message;
    out.later = three.map(R.facing);
    out.moved = Math.max(...three.map((e, i) => e.pos.distanceTo(at[i])));
    out.quiet = SLStealth.quiet;
    await R.frames(3);

    G.events.emit("weapon:fire", { origin: player.eye.clone() });
    T.god();
    R.sim(3);
    out.alarm = { quiet: SLStealth.quiet, fighting: three.every((e) => e.mode === "engage") };
    player.invulnerable = false;
    player.damage(1e4, null, "stevedore");
    out.dead = G.game.state;
    R.sim(2);

    R.record();
    await T.start("landfall", { quiet: true });
    out.again = { text: SLMissions.text, robots: jetty().length, quiet: SLStealth.quiet };
    R.sim(1);
    T.god();
    R.kill();
    R.sim(1);
    out.next = SLMissions.taskType;
    const { roosts } = SLMissions.current;
    out.masts = roosts.map((m) => ({ at: [m.base.x, m.base.z], spots: R.spots(m).length }));
    out.painted = roosts.map((m) => {
      const done = R.paint(m);
      T.god();
      R.sim(6);
      return done;
    });
    for (let i = 0; i < 20 && SLMissions.active; i++) R.sim(1, R.kill);
    await R.frames(3);
    out.late = R.programs().filter((key) => !seen.has(key)).length;
    Object.assign(out, await R.toBoat());
    out.roles = [...new Set(R.spawned.filter((e) => e.type === "stevedore").map((e) => e.role))];
    out.most = R.most;
    out.lamps = G.level.shedLights.length;
    return out;
  });
  assert.deepEqual(r.loud, ["landfall"], "an operation that opens with elim starts quietly");
  assert.equal(r.group.length, 3, "the group at the jetty");
  assert.equal(r.overBeach, 2, "two Gulls over the beach");
  for (const { role, away } of r.group) assert.ok(role === "rifleman" && away < 8, `a ${role} stands ${away.toFixed(1)} m from the end of the jetty`);
  assert.ok(r.nearest >= 9, `a machine stands ${r.nearest.toFixed(1)} m from the start`);
  assert.deepEqual([r.waiting, r.approach, r.unmarked, r.marked], [{ said: false, area: true }, { said: true, area: true }, true, true], "the 20 s and the message do not start on the way to the three");
  assert.match(r.text, /Clear the jetty \(0\/3\)/);
  for (const facing of [...r.backs, ...r.later]) assert.ok(facing < -0.7, `a Stevedore looks at the player at the start: ${r.backs} ${r.later}`);
  assert.ok(r.quiet && r.moved < 0.3, `a minute at the start: quiet ${r.quiet}, moved ${r.moved}`);
  assert.deepEqual(r.alarm, { quiet: false, fighting: true }, "a shot does not alert the three");
  assert.equal(r.dead, "dead");
  assert.deepEqual(r.again, { text: "Clear the jetty (0/3)", robots: 3, quiet: true }, "a restart does not bring the jetty back");
  assert.equal(r.next, "recon");
  for (const [i, [x, z]] of [[-35, 22], [-9, -8], [18, 30]].entries()) {
    const { at, spots } = r.masts[i];
    assert.ok(Math.hypot(at[0] - x, at[1] - z) <= 3 && spots >= 2, `mast ${i}: at ${at}, visible from ${spots} covered spots`);
  }
  assert.deepEqual(r.painted, [true, true, true]);
  assert.equal(r.late, 0, "shaders compiled during Landfall");
  assert.equal(r.state, "complete");
  assert.match(r.unlocked, /^Unlocked: Op 15 .+ · GL-4/);
  assert.deepEqual(r.roles, ["rifleman"], "Landfall has Riflemen only");
  assert.ok(r.most <= 8 && r.lamps === 4, `${r.most} Stevedores, ${r.lamps} lamps`);
}

async function unseen(page) {
  const seen = await page.evaluate(async () => {
    const { player, enemies } = __G;
    const random = Math.random;
    const out = [];
    for (const crouched of [false, true]) {
      if (crouched) Object.defineProperty(player, "crouching", { get: () => true, set() {}, configurable: true });
      for (let run = 1; run <= 6; run++) {
        let seed = run * 7919;
        Math.random = () => {
          seed = (seed * 48271) % 2147483647;
          return seed / 2147483647;
        };
        await T.start("landfall", { quiet: true });
        for (let t = 0; t < 60; t += 1) {
          R.sim(1);
          const eyes = enemies.list.find((e) => e.alive && !e.passive && e.mode === "engage");
          if (!eyes && SLStealth.quiet) continue;
          out.push({ crouched, run, t, type: eyes?.type, away: eyes && Math.round(eyes.pos.distanceTo(player.pos)) });
          break;
        }
      }
    }
    Math.random = random;
    delete player.crouching;
    player.crouching = false;
    return out;
  });
  assert.deepEqual(seen, [], "a player who waits at the start of Landfall is seen");
}

async function threeShort(page) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const { player, enemies, physics } = G;
    const out = {};
    const INSIDE = SLOperations.byId["three-short"].tasks[0].shelter.inside;
    const free = async () => {
      R.record();
      await T.start("three-short", { quiet: true });
      T.god();
      S.noor = T.marker("hostage").pos;
      S.walls.clear();
      S.put(S.noor.x, S.noor.z + 1);
      window.__hold = true;
      T.tick(28);
      window.__hold = false;
      T.tick(1);
    };
    const frozen = new Map();
    const guard = (x, z) => {
      const e = enemies.spawn("stevedore", R.V(x, 0, z), { role: "rifleman", state: "alert" });
      frozen.has(e) || frozen.set(e, e._update);
      e._update = () => {};
      e.mode = "engage";
      e.hp = 1e5;
      e.pos.set(x, physics.groundHeight(x, z, 1), z);
      return e;
    };
    const thaw = () => {
      for (const [e, update] of frozen) e._update = update;
      frozen.clear();
      S.quiet();
    };

    await T.start("three-short", { quiet: true });
    out.start = { text: SLMissions.text, quiet: SLStealth.quiet, noor: T.marker("hostage").pos.toArray() };
    await free();
    out.freed = SLMissions.text;
    SLStealth.settle();
    S.quiet();
    S.put(-24, 6);
    guard(S.noor.x + 1, S.noor.z + 6);
    for (let i = 0; i < 60 && G.game.state === "playing"; i++) S.sim(1);
    out.lost = { state: G.game.state, reason: R.reason() };
    thaw();

    await free();
    SLStealth.settle();
    S.walk(-6.5, 24, R.kill);
    S.walk(1, 24, R.kill);
    S.sim(4, R.kill);
    out.inside = Math.hypot(S.noor.x - INSIDE[0], S.noor.z - INSIDE[1]);
    out.before = R.spawned.filter((e) => e.type === "stevedore").map((e) => e.role);
    S.quiet();
    const guards = [guard(-6.5, 24), guard(8.5, 24), guard(INSIDE[0], 18.5), guard(INSIDE[0], 29.5)];
    out.sheltered = S.loss(4);
    out.armed = guards.every((e) => e.alive && e.mode === "engage" && e.pos.distanceTo(S.noor) < 24);
    thaw();

    await free();
    SLStealth.settle();
    S.walk(-6.5, 24, R.kill);
    S.walk(1, 24, R.kill);
    S.sim(3, R.kill);
    const seen = new Set(R.programs());
    out.hold = { left: S.left(), holding: S.holding(), quiet: SLStealth.quiet };
    R.spawned.length = 0;
    const from = G.game.run.time;
    let held = 0;
    const doors = SLOperations.byId["three-short"].tasks[1].waveSides;
    const queued = new Map();
    out.sent = [];
    for (; held < 80 && SLMissions.active; held += 1) S.sim(1, () => {
      for (const q of G.game.run.queue) {
        if (queued.has(q)) continue;
        queued.set(q, true);
        const [west, east] = doors.map(([x, z]) => Math.hypot(q.pos.x - x, q.pos.z - z));
        const wave = out.sent.at(-1);
        const side = west < east ? "west" : "east";
        wave && wave.t === G.game.run.time ? wave.sides.push(side) : out.sent.push({ t: G.game.run.time, sides: [side] });
      }
      T.god();
      R.most = Math.max(R.most, R.robots().filter((e) => e.alive || e.fallen).length);
      for (const e of R.alive()) G.game.run.time - from > 0 && e.pos.distanceTo(player.pos) < 14 && e.damage(1e5, e.pos.clone(), R.V(0, 0, 1), "body");
    });
    out.held = held;
    out.waves = [...R.spawned];
    out.most = R.most;
    R.spawned.length = 0;
    R.kill();
    S.sim(2);
    out.calm = R.spawned.length;
    out.behind = Math.hypot(S.noor.x - player.pos.x, S.noor.z - player.pos.z);
    S.quiet();
    for (const e of [guard(INSIDE[0], 18.5), guard(INSIDE[0], 29.5)]) e.hp = 1e5;
    S.put(INSIDE[0], INSIDE[1] - 1);
    out.walls = S.loss(3);
    thaw();
    R.spawned.length = 0;
    await R.frames(3);
    out.late = R.programs().filter((key) => !seen.has(key)).length;
    const { x, z } = G.level.extraction.pos;
    S.walk(x + 3, z, null, () => !SLMissions.escortPending);
    out.calm += R.spawned.length;
    out.through = [...S.walls];
    Object.assign(out, await R.toBoat());
    return out;
  });
  assert.equal(r.start.text, "Free Noor");
  assert.ok(r.start.quiet && Math.hypot(r.start.noor[0] + 29, r.start.noor[2] + 2) < 1.5, `the start: ${JSON.stringify(r.start)}`);
  assert.match(r.freed, /generator house/);
  assert.equal(r.lost.state, "dead", "a Rifleman cannot kill Noor on the first walk");
  assert.match(r.lost.reason, /Noor was killed/);
  assert.ok(r.inside < 0.4, `Noor stops ${r.inside.toFixed(1)} m from the place inside`);
  assert.ok(!r.before.includes("mechanic") && !r.before.includes("foreman"), `before the hold: ${r.before}`);
  assert.ok(r.armed, "no Rifleman was shooting at the generator house");
  assert.deepEqual([r.sheltered, r.walls], [0, 0], "Riflemen shoot Noor through the walls");
  assert.ok(r.hold.holding && r.hold.left <= 60 && r.hold.left > 45 && !r.hold.quiet, `the hold: ${JSON.stringify(r.hold)}`);
  assert.ok(r.held >= 50 && r.held < 70, `the hold took ${r.held} s`);
  assert.ok(r.sent.length >= 4 && r.sent.every(({ sides }) => sides.length > 1), `the waves: ${JSON.stringify(r.sent)}`);
  for (const { sides } of r.sent) for (const [i, side] of sides.entries()) assert.equal(side, ["west", "east"][i % 2], `the machines of a wave do not take turns at the doors: ${JSON.stringify(r.sent)}`);
  const roles = r.waves.filter((e) => e.type === "stevedore").map((e) => e.role);
  assert.ok(roles.includes("rifleman") && roles.includes("mechanic") && !roles.includes("foreman"), `robots in the hold: ${roles}`);
  assert.ok(r.most <= 8, `${r.most} Stevedores at once`);
  assert.ok(r.behind < 3.5, `Noor stays ${r.behind.toFixed(1)} m behind after the hold`);
  assert.equal(r.calm, 0, "machines arrive on the way to the boat");
  assert.deepEqual(r.through, [], "Noor walks through a wall");
  assert.equal(r.late, 0, "shaders compiled during Three Short");
  assert.equal(r.state, "complete");
  assert.match(r.unlocked, /^Unlocked: Op 16 .+ · HP-1/);
}

async function secondPrototype(page) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const { player } = G;
    const elites = () => R.alive().filter((e) => e.elite);
    const marks = () => SLMissions.markers().filter((m) => m.short === "A").length;
    const count = () => +/\((\d)\/2\)/.exec(SLMissions.text)[1];
    const hit = (e, part = "head") => e.damage(1e5, e.pos.clone(), R.V(0, 0, 1), part);
    const start = async () => {
      R.record();
      await T.start("proving-ground", { quiet: true });
      T.god();
    };
    const downs = {
      shot: hit,
      explosion: (e) => SLThrow.blast(e.pos.clone().setY(e.pos.y + 0.5), { radius: 6, damage: 1e5, size: 1, source: "frag" }),
    };
    const release = async (x, z, how, loud) => {
      await start();
      T.place(x, 0, z);
      loud && SLStealth.settle();
      for (const e of R.alive()) e.elite || hit(e);
      const quiet = SLStealth.quiet;
      R.record();
      downs[how](elites()[0]);
      T.sim(2);
      const gap = { elites: elites().length, count: count(), active: SLMissions.taskType };
      const at = G.game.run.time;
      let came = null;
      for (let i = 0; i < 400 && !came; i++) {
        T.god();
        T.sim(1);
        came = elites()[0];
      }
      if (!came) return { x, z, how, loud, gap, came: false };
      const born = R.spawned.filter((e) => e.type !== "gull").slice(-2);
      const eye = R.V(player.pos.x, player.pos.y + 1.6, player.pos.z);
      return {
        x, z, how, loud, quiet, gap, came: true,
        wait: G.game.run.time - at,
        born: born.map((e) => e.type),
        away: Math.min(...born.map((e) => Math.hypot(e.x - player.pos.x, e.z - player.pos.z))),
        seen: born.filter((e) => G.physics.lineOfSight(R.V(e.x, 1.2, e.z), eye)).length,
        others: loud ? R.spawned.filter((e) => e.type !== "gull").length - 2 + (R.spawned.length > 3) : 0,
        marks: marks(),
      };
    };
    const out = { counts: {} };
    for (const diff of ["standard", "hard", "brutal"]) {
      G.game.setDifficulty(diff);
      await start();
      out.counts[diff] = R.alive().length;
    }
    G.game.setDifficulty("standard");
    out.releases = [];
    for (const [x, z, how, loud] of [[-47, 5, "shot", true], [-22, -20, "shot", false], [-2, -19, "shot", true], [-12, -14, "explosion", false], [-32, -9, "explosion", true], [6, 6, "shot", true]]) out.releases.push(await release(x, z, how, loud));

    await start();
    T.sim(1);
    hit(elites()[0]);
    T.sim(1);
    out.inGap = [count(), elites().length];
    await start();
    T.sim(200);
    out.afterGap = [count(), elites().length, marks()];
    await release(-32, -9, "shot", true);
    await start();
    T.sim(200);
    out.afterSecond = [count(), elites().length, marks()];
    await release(-32, -9, "shot", true);
    hit(elites()[0]);
    T.sim(2);
    out.end = SLMissions.active;
    return out;
  });
  assert.deepEqual(r.counts, { standard: 3, hard: 4, brutal: 5 }, "machines at the start");
  for (const one of r.releases) {
    const say = JSON.stringify(one);
    assert.deepEqual(one.gap, { elites: 0, count: 1, active: "hunt" }, `between the prototypes: ${say}`);
    assert.ok(one.came && one.wait <= 12, `the second prototype is late: ${say}`);
    assert.deepEqual([...one.born].sort(), ["hound", "stevedore"], `who comes: ${say}`);
    assert.ok(one.away >= 25 && one.seen === 0, `it appears in front of the player: ${say}`);
    assert.deepEqual([one.others, one.marks], [0, 1], `a wave or no marker: ${say}`);
  }
  assert.deepEqual([r.inGap, r.afterGap, r.afterSecond], [[1, 0], [0, 1, 1], [0, 1, 1]], "restarts");
  assert.equal(r.end, false, "the task goes on after the second prototype");
}

async function provingGround(page) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const { player, enemies } = G;
    const { START } = SLFulmar;
    const out = {};
    const snipers = () => R.alive().filter((e) => e.variant === "sniper").length;
    await T.start("proving-ground", { quiet: true });
    out.heads = R.alive().filter((e) => e.elite).map((e) => [e.home.x, e.home.z, e.hp]);
    player.damage(1e4, null, "hound");
    out.dead = G.game.state;
    R.sim(2);

    R.record();
    await T.start("proving-ground", { quiet: true });
    const seen = new Set(R.programs());
    out.text = SLMissions.text;
    out.guards = out.heads.map(([x, z]) => R.alive().filter((e) => !e.elite && e.type !== "gull" && Math.hypot(e.home.x - x, e.home.z - z) < 8).map((e) => e.type).sort());
    out.nearest = Math.min(...R.alive().map((e) => Math.hypot(e.pos.x - START.x, e.pos.z - START.z)));
    out.wet = R.alive().filter((e) => e.type !== "gull" && !SLFulmar.groundAt(e.pos.x, e.pos.z)).length;
    const eye = R.V(START.x, 1.6, START.z);
    out.watching = [];
    out.close = Infinity;
    for (let i = 0; i < 8; i++) {
      await T.start("proving-ground", { quiet: true });
      for (const e of R.alive()) {
        const at = R.V(e.pos.x, e.type === "gull" ? e.pos.y : 1.2, e.pos.z);
        if (!e.elite && G.physics.lineOfSight(at, eye)) out.watching.push([e.role || e.type, ...at.toArray().map(Math.round)].join(" "));
        out.close = Math.min(out.close, Math.hypot(at.x - START.x, at.z - START.z));
      }
    }
    const gulls = () => {
      for (const e of R.alive()) e.type === "gull" && e.damage(1e5, e.pos.clone(), R.V(0, 0, 1), "body");
      R.sim(4);
      for (let i = 0; i < 6; i++) enemies.spawn("gull", R.V(-12 + i * 2, 14, -20), SLVariants.assign("gull", { state: "patrol" }));
    };
    out.early = snipers();
    gulls();
    out.early += snipers();
    for (const e of R.alive()) e.type === "gull" && e.damage(1e5, e.pos.clone(), R.V(0, 0, 1), "body");
    T.place(-32, 0, -9);
    R.sim(0.5, T.god);
    out.onRange = snipers();
    out.snipers = [];
    for (let round = 0; round < 3; round++) {
      gulls();
      out.snipers.push(snipers());
    }
    const said = [];
    const { radio } = G.hud;
    G.hud.radio = function (text, ...rest) {
      said.push(text);
      return radio.call(this, text, ...rest);
    };
    await T.start("proving-ground", { quiet: true });
    const first = R.alive().find((e) => e.elite);
    first.damage(1e5, first.pos.clone(), R.V(0, 0, 1), "head");
    T.sim(1);
    out.quiet = [SLStealth.quiet, ...said];
    said.length = 0;
    await T.start("proving-ground", { quiet: true });
    T.place(-32, 0, -9);
    T.god();
    SLStealth.settle();
    R.record();
    for (let i = 0; i < 60 && SLMissions.active; i++) {
      R.sim(1, T.god);
      out.most = Math.max(out.most || 0, snipers());
      if (i === 2) R.kill();
      if (i > 20 && i % 6 === 5) R.kill();
    }
    await R.frames(3);
    out.late = R.programs().filter((key) => !seen.has(key)).length;
    G.hud.radio = radio;
    out.said = said;
    out.kinds = [...new Set(R.spawned.map((e) => e.role || e.type))].sort();
    out.robots = R.most;
    return Object.assign(out, await R.toBoat());
  });
  assert.equal(r.heads.length, 1, "one prototype at the start");
  const [[headX, headZ, headHp]] = r.heads;
  assert.ok(Math.hypot(headX + 22, headZ + 24) < 3.5 && headHp > 200, `the prototype: ${JSON.stringify(r.heads)}`);
  assert.equal(r.dead, "dead");
  assert.equal(r.text, "Hunt the prototypes (0/2)");
  for (const types of r.guards) assert.ok(types.includes("stevedore"), `the escorts: ${JSON.stringify(r.guards)}`);
  assert.ok(r.nearest >= 10 && r.wet === 0, `${r.nearest.toFixed(1)} m from the start, ${r.wet} in the sea`);
  assert.deepEqual(r.watching, [], "a patrol sees the start");
  assert.ok(r.close >= 25, `a machine ${r.close.toFixed(1)} m from the start`);
  assert.equal(r.early, 0, "sniper drones before the player is near the range");
  assert.equal(r.onRange, 1, "sniper drones when the player reaches the range");
  assert.deepEqual(r.snipers, [2, 2, 2], "sniper drones at once among six drones");
  assert.ok(r.most <= 2, `${r.most} sniper drones at once`);
  assert.ok(r.kinds.includes("rifleman") && !r.kinds.includes("foreman"), `who comes: ${r.kinds}`);
  assert.ok(r.robots <= 8, `${r.robots} Stevedores`);
  assert.ok(r.said.includes("One prototype down. They are letting the other one out."), `radio: ${r.said.join(" | ")}`);
  assert.ok(r.quiet[0] && r.quiet.includes("One prototype down, and nobody heard it. The other one is on its way out."), `quiet radio: ${r.quiet.join(" | ")}`);
  assert.doesNotMatch([...r.quiet, ...r.said].join(" "), /pack/, "there is no pack on the range");
  assert.equal(r.late, 0, "shaders compiled during Proving Ground");
  assert.equal(r.state, "complete");
  assert.match(r.unlocked, /^Unlocked: Op 17 .+ · AC-2/);
}

async function assemblyLine(page) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const { player, combat, physics } = G;
    const out = {};
    const inHall = ([x, z]) => x > 1 && x < 29 && z > -10 && z < 8;
    const wreck = () => {
      for (const s of SLMissions.current.sites) {
        const eye = R.V(s.door[0], 1.5, s.door[1]);
        const dir = s.pos.clone().sub(eye).normalize();
        for (let i = 0; i < 80 && s.alive; i++) combat.playerShot(eye, dir, { damage: 60 });
      }
      R.kill();
      R.sim(0.2);
    };
    const start = async () => {
      R.record();
      await T.start("assembly-line", { quiet: true });
      T.god();
    };
    await start();
    player.invulnerable = false;
    player.damage(1e4, null, "stevedore");
    out.dead = G.game.state;
    R.sim(2);

    await start();
    wreck();
    out.second = SLMissions.taskType;
    SLMissions.current.mule.st.hp = 1;
    G.events.emit("explosion", { pos: SLMissions.current.mule.pos.clone(), size: 1 });
    R.sim(1);
    out.lost = { state: G.game.state, reason: R.reason() };

    await start();
    T.place(15, 0, 4.5);
    out.prints = [];
    for (let i = 0; i < 6; i++) {
      R.sim(10, T.god);
      for (const s of SLMissions.current.sites) for (const { e } of s.out) out.prints.push(e.role);
      R.kill();
      R.sim(0.2);
    }
    wreck();
    const crowd = () => {
      for (let i = 0; i < 12; i++) G.enemies.spawn("stevedore", R.V(-30 + i, 0, 14), SLStevedores.assignRole({ state: "alert" }));
      return R.alive().filter((e) => e.type === "stevedore").map((e) => e.role);
    };
    G.enemies.clear();
    out.crowd = crowd().length;
    const { mule } = SLMissions.current;
    mule.pos.set(-12, 0, -2.2);
    T.sim(2);
    out.nearGuard = Math.hypot(mule.pos.x - 1.2, mule.pos.z + 1);
    const packed = crowd();
    out.packed = [packed.length, packed.filter((role) => role === "foreman").length];

    await start();
    const seen = new Set(R.programs());
    out.text = SLMissions.text;
    out.docks = SLMissions.current.sites.map((s) => [[s.pos.x, s.pos.z], s.door, physics.nav.isWalkable(...s.door)]);
    out.inHall = out.docks.every(([at, door]) => inHall(at) && inHall(door));
    T.place(15, 0, 4.5);
    R.sim(20, T.god);
    G.game.reinforce({ stevedore: 6 });
    R.sim(20, T.god);
    out.printed = SLMissions.current.sites.map((s) => s.out.length);
    out.full = R.most;
    wreck();
    out.first = { task: SLMissions.taskType, foremen: R.spawned.filter((e) => e.role === "foreman").length, standing: R.alive().length };

    const { pos, st, length } = SLMissions.current.mule;
    const body = G.scene.getObjectByProperty("position", pos);
    out.length = length;
    out.glow = G.level.core.share;
    const walls = new Set();
    let stood = 0;
    for (let i = 0; i < 1600 && st.arrivedT < 0 && G.game.state === "playing"; i++) {
      const { y } = body.rotation;
      const [sin, cos] = [Math.sin(y), Math.cos(y)];
      T.place(pos.x - 2.2 * sin, pos.y, pos.z - 2.2 * cos);
      T.sim(1, 0.05);
      T.god();
      R.most = Math.max(R.most, R.robots().filter((e) => e.alive || e.fallen).length);
      st.hp = 420;
      const boss = R.alive().find((e) => e.role === "foreman");
      if (boss && out.guard === undefined) out.guard = { at: [boss.pos.x, boss.pos.z], mule: Math.hypot(pos.x - boss.pos.x, pos.z - boss.pos.z), others: 0 };
      if (st.state === "contested" && ++stood > 20) {
        R.kill();
        stood = 0;
      }
      for (const a of [-0.83, -0.4, 0, 0.4, 0.83])
        for (const b of [-1.25, -0.6, 0, 0.6, 1.25]) {
          const [x, z] = [pos.x + a * cos + b * sin, pos.z - a * sin + b * cos];
          const box = physics.boxes.find((o) => o.min.y < 1.2 && o.max.y > 0.35 && x > o.min.x && x < o.max.x && z > o.min.z && z < o.max.z);
          box && walls.add([box.min.x, box.max.x, box.min.z, box.max.z].map((v) => v.toFixed(1)).join(" "));
        }
    }
    out.walls = [...walls];
    out.end = [pos.x, pos.z];
    out.arrived = st.arrivedT >= 0;
    R.sim(2, T.god);
    out.dark = G.level.core.share;
    out.foremen = R.spawned.filter((e) => e.role === "foreman").length;
    out.most = R.most;
    out.active = SLMissions.active;
    R.record();
    R.kill();
    T.place(pos.x - 4, 0, 4);
    R.sim(45, T.god);
    out.after = R.spawned.length;
    await R.frames(3);
    out.late = R.programs().filter((key) => !seen.has(key)).length;
    Object.assign(out, await R.toBoat());
    await T.start("landfall", { quiet: true });
    out.again = G.level.core.share;
    return out;
  });
  assert.equal(r.dead, "dead");
  assert.equal(r.second, "payload");
  assert.equal(r.lost.state, "dead", "a destroyed Mule does not end the operation");
  assert.match(r.lost.reason, /Mule/);
  assert.ok(r.prints.length >= 8 && r.prints.every((role) => role === "rifleman"), `the docks printed ${r.prints}`);
  assert.equal(r.crowd, 7, "robots while the guard is still to come");
  assert.ok(r.nearGuard <= 16, `the Mule is ${r.nearGuard} m from the guard`);
  assert.deepEqual(r.packed, [8, 1], "robots and Foremen once the Mule has met the guard");
  assert.equal(r.text, "Destroy the assembly docks (0/2)");
  assert.ok(r.docks.length === 2 && r.inHall && r.docks.every(([, , free]) => free), `the docks: ${JSON.stringify(r.docks)}`);
  assert.ok(r.printed.every((n) => n > 0 && n <= 2), `the docks printed ${r.printed}`);
  assert.ok(r.full <= 8 && r.most <= 8 && r.full >= 5, `${r.full} Stevedores with two docks and a wave, ${r.most} at most`);
  assert.deepEqual(r.first, { task: "payload", foremen: 0, standing: 0 }, "the Mule starts before the docks are gone");
  assert.ok(r.arrived, `the Mule stops at ${r.end}`);
  assert.ok(Math.hypot(r.end[0] - 25.5, r.end[1] + 1) < 4.5, `the Mule ends at ${r.end}`);
  assert.deepEqual(r.walls, [], "the Mule drives through something");
  assert.ok(r.foremen === 1 && Math.hypot(r.guard.at[0] - 1.2, r.guard.at[1] + 1) < 1.5 && r.guard.mule <= 16.1, `the guard: ${JSON.stringify(r.guard)}, ${r.foremen} in all`);
  assert.deepEqual([r.glow, r.dark, r.again], [1, 0, 1], "the core before, after and in the next run");
  assert.equal(r.after, 0, "machines come after the core has burned out");
  assert.equal(r.late, 0, "shaders compiled during Assembly Line");
  assert.equal(r.state, "complete");
  assert.match(r.unlocked, /^Unlocked: Op 18/);
}

async function lastTwo(browser) {
  const { page, errors } = await openGame(browser, { viewport, storage: saved([...EARLIER, "landfall", "three-short"]) });
  await page.evaluate(robotHelpers);
  await provingGround(page);
  await secondPrototype(page);
  await assemblyLine(page);
  assert.deepEqual(errors, []);
  await page.close();
}

async function firstTwo(browser) {
  const { page, errors } = await openGame(browser, { viewport, storage: saved(EARLIER) });
  await page.evaluate(shelterHelpers);
  await page.evaluate(robotHelpers);
  await landfall(page);
  await unseen(page);
  await threeShort(page);
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "island-ops",
  async run(browser) {
    await menuAndLight(browser);
    await shelter(browser);
    await firstTwo(browser);
    await lastTwo(browser);
    await whiteTintChangesNothing(browser);
    return ["clearing 13 opens 14, and 14 to 16 give one gun each", "a freed person waits unharmed in a shelter during the hold, then follows in 60 calm seconds", "Landfall opens quietly behind three robots; Noor is safe from Riflemen in the generator house", "operations 14 to 17 can be played to the boat without a late shader", "a tint of 1 1 1 leaves the yard as it was, on Low and on Medium"];
  },
};
