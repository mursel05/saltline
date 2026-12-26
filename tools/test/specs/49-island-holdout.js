const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

const viewport = { width: 480, height: 270 };
const BASE = {
  yard: [
    "ghgghgg r149 #1263395582",
    "ghggghggg r187 #455485012",
    "ghgghggghgg r233 #56711523",
    "ghgghgghgghgg r279 #3019693215",
    "ghghgghg r176 #891180771 mastiff 1480@13,7",
    "ghghgghgghgghgghg r371 #721363497",
    "ghghghgghghghgghghg r425 #3480802585",
    "ghghghgghghghgghghghg r471 #2298879742",
    "ghghghghgghghghgghghghg r517 #3918095439",
    "ghghghghghghg r295 #923181139 albatross 1920@-3,5",
  ],
  ship: [
    "ghgghgg r105 #2066080777",
    "ghggghggg r127 #1726267924",
    "ghgghggghgg r163 #1041414625",
    "ghgghgghgghgg r199 #557627358",
    "ghghgghg r130 #3165839185 mastiff 1480@27,2.6",
    "ghghgghgghgghgghg r271 #2294830669",
    "ghghghgghghghgghghg r321 #2817311065",
    "ghghghgghghghgghghghg r357 #3769468469",
    "ghghghghgghghghgghghghg r393 #130849541",
    "ghghghghghghg r227 #3710295112 albatross 1920@0,0",
  ],
};

const helpers = () => {
  const G = __G;
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const up = () => new G.THREE.Vector3(0, 1, 0);
  window.H = {
    async start(area) {
      SLCampaign.state.holdoutArea = area;
      await G.game.start({ skipIntro: true, mode: "holdout" });
    },
    wave(w) {
      const run = G.game.run;
      T.god();
      G.enemies.clear();
      SLBosses.clear();
      run.queue.length = 0;
      run.time = 100 * w;
      run.wave = w - 1;
      run.waveOn = false;
      run.breakT = 0.001;
      G.time.dt = 0.05;
      G.game.update(0.05);
    },
    kill(e) {
      e.alive && e.damage(1e5, e.pos.clone(), up(), "body");
    },
    killAll() {
      for (const e of G.enemies.list.slice()) e.isBoss || H.kill(e);
    },
    count(type) {
      return G.game.run.queue.filter((q) => q.type === type).length;
    },
    boss: () => SLBosses.list.find((b) => b.alive),
    record(w) {
      const rng = G.rng;
      const next = seeded(1000 + w);
      let calls = 0;
      G.rng = () => (calls++, next());
      Math.random = seeded(2000 + w);
      H.wave(w);
      G.rng = rng;
      const run = G.game.run;
      let hash = 0;
      for (const { type, pos, at } of run.queue)
        for (const ch of `${type}:${pos.x.toFixed(1)},${pos.y.toFixed(1)},${pos.z.toFixed(1)},${(at - run.time).toFixed(1)};`) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0;
      const b = H.boss();
      const boss = b ? ` ${b.kind} ${b.maxHp}@${b.kind === "albatross" ? `${b.center.x},${b.center.z}` : `${b.pos.x},${b.pos.z}`}` : "";
      return `${run.queue.map((q) => q.type[0]).join("")} r${calls} #${hash >>> 0}${boss}`;
    },
  };
};

const records = async (area) => {
  await H.start(area);
  const out = [];
  for (let w = 1; w <= 10; w++) out.push(H.record(w));
  return out;
};

async function open(browser, options = {}) {
  const game = await openGame(browser, { viewport, ...options, params: { unlockall: "1", step: "1", ...options.params } });
  await game.page.evaluate(helpers);
  return game;
}

async function unchanged(browser) {
  const { page, errors } = await open(browser);
  for (const area of ["yard", "ship"]) assert.deepEqual(await page.evaluate(records, area), BASE[area], `the waves of the ${area} have changed`);
  assert.deepEqual(errors, []);
  await page.close();
}

const picker = () => {
  document.querySelector('[data-sl="holdout"]').click();
  const look = () => ({
    pressed: [...document.querySelectorAll('[data-area][aria-pressed="true"]')].map((b) => b.dataset.area),
    best: document.querySelector(".sl-d-best").textContent,
    premise: document.querySelector(".sl-d-premise").textContent,
    card: document.querySelector(".loc-card b").textContent,
    threats: [...document.querySelectorAll(".sl-d-threats li")].map((li) => li.textContent),
    areas: [...document.querySelectorAll("[data-area]")].map((b) => b.dataset.area),
  });
  const first = look();
  const out = { first };
  for (const area of ["ship", "yard", "island"]) {
    document.querySelector(`[data-area="${area}"]`).click();
    out[area] = look();
  }
  return out;
};

async function picks(browser) {
  const storage = { "saltline.holdout.best": 4200, "saltline.holdout.best.ship": 321 };
  for (const holdoutArea of ["moon", undefined]) {
    const save = { version: 3, cleared: [], best: {}, ...(holdoutArea && { holdoutArea }) };
    const { page, errors } = await open(browser, { storage: { ...storage, "saltline.campaign.v1": save } });
    const seen = await page.evaluate(picker);
    assert.deepEqual(seen.first.areas, ["yard", "ship", "island"]);
    assert.deepEqual(seen.first.pressed, ["yard"], `a save with holdoutArea ${holdoutArea} does not open on the yard`);
    assert.match(seen.yard.best, /4,200/);
    assert.match(seen.ship.best, /321/);
    assert.match(seen.island.best, /No score yet/);
    assert.deepEqual(seen.yard.threats, ["Gulls", "Hounds", "Mastiff", "Albatross"]);
    assert.deepEqual(seen.ship.threats, ["Gulls", "Hounds", "Mastiff", "Albatross"]);
    assert.deepEqual(seen.island.threats, ["Gulls", "Hounds", "Stevedores", "Heron", "Albatross"]);
    assert.equal(seen.island.premise, "The hall keeps printing machines. Pick your guns and hold the island as long as you can.");
    assert.equal(seen.island.card, "Fulmar Island · Open sea · 05:42");
    await reloadGame(page);
    await page.evaluate(helpers);
    assert.equal(await page.evaluate(() => SLCampaign.holdoutArea), "island", "the island is forgotten");
    const after = await page.evaluate(async () => {
      await H.start("island");
      const start = { area: SLAreas.current, x: __G.player.pos.x, z: __G.player.pos.z };
      __G.game.run.score = 777;
      __G.player.damage(1e5, __G.player.pos.clone(), "fail");
      T.sim(40);
      const keys = ["saltline.holdout.best", "saltline.holdout.best.ship", "saltline.holdout.best.island"];
      return { start, screen: T.screen(), bests: keys.map((k) => localStorage.getItem(k)), run: JSON.parse(localStorage.getItem("saltline.runs")).runs.pop() };
    });
    assert.equal(after.start.area, "island");
    assert.ok(Math.hypot(after.start.x + 23, after.start.z - 1) < 1, `Holdout starts at ${after.start.x}, ${after.start.z}, not in the village`);
    assert.equal(after.screen, "dead");
    assert.deepEqual(after.bests, ["4200", "321", "777"]);
    assert.deepEqual([after.run.op, after.run.opName], ["holdout-island", "Holdout · Island"]);
    assert.deepEqual(errors, []);
    await page.close();
  }
}

const mix = async () => {
  const out = {};
  for (const area of ["yard", "ship", "island"]) {
    await H.start(area);
    out[area] = [];
    for (let w = 1; w <= 15; w++) {
      H.wave(w);
      out[area].push({ all: __G.game.run.queue.length, gull: H.count("gull"), hound: H.count("hound"), stevedore: H.count("stevedore") });
    }
  }
  return out;
};

const growth = async () => {
  const at = (w) => {
    H.wave(w);
    const { hound, stevedore } = __G.enemies.TUNE;
    return { hp: stevedore.rifleman.hp, foreman: stevedore.foreman.hp, shot: stevedore.rifleman.shotDamage, punch: stevedore.rifleman.punch, houndHp: hound.hp, houndShot: hound.shotDamage };
  };
  await H.start("island");
  return [at(1), at(9)];
};

const roles = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  const spawnSome = (wave, count) => {
    H.wave(wave);
    run.queue.length = 0;
    SLBosses.clear();
    const got = [];
    for (let i = 0; i < count; i++) {
      const e = G.game.spawnFar("stevedore", { state: "alert" });
      got.push(e.role);
      e.role === "foreman" || G.enemies.debug.ctx.retire(e);
    }
    return got;
  };
  const early = spawnSome(5, 10);
  await H.start("island");
  return { early, late: spawnSome(6, 10) };
};

const bosses = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  const kinds = [];
  const warnings = [];
  const { warn } = G.hud;
  G.hud.warn = (text, ...rest) => (warnings.push(text), warn.call(G.hud, text, ...rest));
  for (const w of [5, 10, 15]) {
    H.wave(w);
    kinds.push(H.boss().kind);
  }
  G.hud.warn = warn;
  H.wave(5);
  const b = H.boss();
  const escorts = run.queue.length;
  run.queue.length = 0;
  T.place(38, 0.2, 28);
  T.god();
  for (let i = 0; i < 60 && b.state === "intro"; i++) T.sim(1);
  const guard = G.game.spawnFar("hound", { state: "alert" });
  const before = run.score;
  T.killBoss(b);
  const scored = run.score - before;
  T.god();
  T.sim(40);
  const heldOpen = run.waveOn;
  H.kill(guard);
  for (let i = 0; i < 100 && run.waveOn; i++) {
    run.queue.length = 0;
    H.killAll();
    T.god();
    T.sim(1);
  }
  const climb = { visible: G.level.climb.object.visible, thrown: !!G.scene.getObjectByName("heron-thrown") };
  const paid = {};
  for (const role of ["rifleman", "mechanic", "foreman"]) {
    H.wave(1);
    run.queue.length = 0;
    const e = G.enemies.spawn("stevedore", G.player.pos.clone().setX(G.player.pos.x + 4), { role });
    const from = run.score;
    e._writeOff && G.events.emit("enemy:killed", { enemy: e, pos: e.pos, type: "stevedore" });
    paid[role] = run.score - from;
  }
  const hall = SLFulmar.ROOMS.find((r) => r.kind === "hall");
  const mast = SLFulmar.BLOCKS.find((r) => r.kind === "mast");
  H.wave(10);
  const { center } = H.boss();
  const clear = [hall, mast].map((r) => Math.hypot(Math.max(0, Math.abs(center.x - r.x) - r.w / 2), Math.max(0, Math.abs(center.z - r.z) - r.d / 2)));
  return { kinds, warnings, escorts, scored, heldOpen, ended: !run.waveOn || run.wave !== 5, climb, paid, clear };
};

async function waves(browser) {
  const { page, errors } = await open(browser);
  const all = await page.evaluate(mix);
  for (const area of ["yard", "ship"]) assert.ok(all[area].every((w) => w.stevedore === 0), `Stevedores on the ${area}`);
  const island = all.island;
  assert.deepEqual([island[0].stevedore, island[1].stevedore], [0, 0]);
  assert.ok(island[2].stevedore > 0, "wave 3 has no Stevedore");
  island.forEach((w, i) => {
    assert.equal(w.all, all.yard[i].all, `wave ${i + 1}: the robots come on top`);
    assert.equal(w.gull, all.yard[i].gull, `wave ${i + 1}: the robots replace Gulls`);
    const share = w.stevedore / w.all;
    i >= 2 && assert.ok(share >= 0.2 && share <= 0.42, `wave ${i + 1}: ${share} are Stevedores`);
  });
  assert.equal(island[2].stevedore, Math.round(island[2].all * 0.25));
  assert.equal(island[12].stevedore, Math.round(island[12].all * 0.4));

  const [first, ninth] = await page.evaluate(growth);
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.02, `${what}: ${a} against ${b}`);
  assert.ok(ninth.hp > first.hp && ninth.shot > first.shot);
  near(ninth.hp / first.hp, ninth.houndHp / first.houndHp, "Stevedore health grows unlike the Hound's");
  near(ninth.foreman / first.foreman, ninth.houndHp / first.houndHp, "Foreman health");
  near(ninth.shot / first.shot, ninth.houndShot / first.houndShot, "Stevedore damage grows unlike the Hound's");
  near(ninth.punch / first.punch, ninth.houndShot / first.houndShot, "punch damage");

  const given = await page.evaluate(roles);
  assert.deepEqual(given.early.map((r) => r[0]).join(""), "rrrrmrrrrm", "before wave 6 every fifth is a Mechanic and there is no Foreman");
  assert.deepEqual(given.late.map((r) => r[0]).join(""), "frrrmrrrrm", "from wave 6 there is one Foreman at a time");

  const boss = await page.evaluate(bosses);
  assert.deepEqual(boss.kinds, ["heron", "albatross", "heron"]);
  for (const [i, name] of ["Heron", "Albatross", "Heron"].entries()) assert.ok(boss.warnings[i].endsWith(name), boss.warnings[i]);
  assert.ok(boss.escorts > 0);
  assert.equal(boss.scored, Math.round(3000 * 1.4), "the Heron's score");
  assert.ok(boss.heldOpen, "the wave ended with an escort alive");
  assert.ok(boss.ended, "the wave never ended after the Heron and its escorts");
  assert.deepEqual(boss.climb, { visible: false, thrown: false }, "the headland has been opened");
  assert.deepEqual(boss.paid, { rifleman: 200, mechanic: 200, foreman: 500 });
  assert.ok(boss.clear.every((d) => d >= 6), `the Albatross circles ${boss.clear} from the hall and mast`);
  assert.deepEqual(errors, []);
  await page.close();
}

const fallen = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  const at = (dx) => G.player.pos.clone().set(G.player.pos.x + dx, G.player.pos.y, G.player.pos.z);
  const begin = () => {
    H.wave(3);
    run.queue.length = 0;
  };
  begin();
  const body = G.enemies.spawn("stevedore", at(6), { role: "rifleman" });
  const healer = G.enemies.spawn("stevedore", at(9), { role: "mechanic" });
  H.kill(body);
  H.kill(healer);
  const waiting = !!body.fallen;
  T.god();
  T.sim(2);
  const alone = { waiting, ended: !run.waveOn, writtenOff: !body.fallen };
  begin();
  const second = G.enemies.spawn("stevedore", at(6), { role: "rifleman" });
  const mechanic = G.enemies.spawn("stevedore", at(8), { role: "mechanic" });
  H.kill(second);
  let held = true;
  for (let i = 0; i < 400 && !second.alive && mechanic.alive; i++) {
    T.god();
    T.sim(1);
    held = held && run.waveOn;
  }
  return { alone, returned: { alive: second.alive, held: held && run.waveOn } };
};

const stray = async (area) => {
  const G = __G;
  const run = G.game.run;
  await H.start(area);
  H.wave(3);
  run.queue.length = 0;
  const spot = G.player.pos.clone().set(55, 12, -38);
  const gull = G.enemies.spawn("gull", spot, { state: "alert", variant: null });
  let secs = 0;
  for (; secs < 60; secs += 0.05) {
    if (gull.pos.distanceTo(spot) > 5) break;
    gull.pos.copy(spot);
    gull.vel.set(0, 0, 0);
    T.god();
    T.sim(1);
  }
  const out = { secs, alive: gull.alive, waveOn: run.waveOn };
  H.kill(gull);
  T.god();
  T.sim(2);
  out.ended = !run.waveOn;
  return out;
};

async function stragglers(browser) {
  const { page, errors } = await open(browser);
  const left = await page.evaluate(fallen);
  assert.deepEqual(left.alone, { waiting: true, ended: true, writtenOff: true }, "a fallen Stevedore with no Mechanic left");
  assert.deepEqual(left.returned, { alive: true, held: true }, "the wave did not wait for the repair");
  const gone = await page.evaluate(stray, "island");
  assert.ok(gone.secs > 20 && gone.secs < 45, `a Gull out of reach is fetched after ${gone.secs} s`);
  assert.ok(gone.alive && gone.waveOn && gone.ended, JSON.stringify(gone));
  assert.deepEqual(errors, []);
  await page.close();
}

const safety = async ([x, z]) => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  H.wave(5);
  T.tp(x, z);
  G.player.invulnerable = false;
  let hits = 0;
  const off = G.events.on("player:hit", () => hits++);
  const stand = (secs) => {
    const from = hits;
    for (let i = 0; i < secs * 20 && hits === from; i++) T.sim(1);
    return hits > from;
  };
  const withEscorts = stand(60);
  run.queue.length = 0;
  H.killAll();
  G.player.health = G.player.maxHealth;
  G.player.pos.set(x, G.player.pos.y, z);
  const withCalls = stand(60);
  typeof off === "function" && off();
  return { withEscorts, withCalls };
};

async function noSafePlace(browser) {
  const { page, errors } = await open(browser);
  for (const [name, at] of [["jetty", [-52, 5]], ["a hut", [-29, -2]], ["the generator house", [1, 24]]]) {
    assert.deepEqual(await page.evaluate(safety, at), { withEscorts: true, withCalls: true }, `${name} is safe in a Heron wave`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "island-holdout",
  async run(browser) {
    await unchanged(browser);
    await picks(browser);
    await waves(browser);
    await stragglers(browser);
    await noSafePlace(browser);
    return ["yard and ship waves unchanged; island picker, waves, bosses, stragglers and safe places checked"];
  },
};
module.exports.parts = { open, records, unchanged, picks, waves, stragglers, noSafePlace };
