const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");
const { installShaderWatch } = require("./25-first-use");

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
  const clear = () => {
    for (const e of G.enemies.list.slice()) e.isBoss || G.enemies.debug.ctx.retire(e);
  };
  const spawnSome = (count) => {
    let got = "";
    for (let i = 0; i < count; i++) {
      const e = G.game.spawnFar("stevedore", { state: "alert" });
      got += e.role[0];
      e.role === "foreman" ? H.kill(e) : G.enemies.debug.ctx.retire(e);
    }
    return got;
  };
  const wave = (w) => {
    H.wave(w);
    run.queue.length = 0;
    SLBosses.clear();
    clear();
  };
  wave(5);
  const early = spawnSome(10);
  await H.start("island");
  wave(6);
  const six = spawnSome(10);
  wave(7);
  return { early, six, seven: spawnSome(6) };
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
    H.kill(e);
    paid[role] = e.alive ? "not killed" : run.score - from;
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
  assert.equal(given.early, "rrrrmrrrrm", "before wave 6 every fifth is a Mechanic and there is no Foreman");
  assert.equal(given.six, "frrrmrrrrm", "a wave has one Foreman, also after it is killed");
  assert.equal(given.seven, "frrrmr", "the next wave has its own Foreman");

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

const wreck = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  const baseline = new Set(G.physics.boxes);
  H.wave(5);
  run.queue.length = 0;
  for (const e of G.enemies.list.slice()) e.isBoss || G.enemies.debug.ctx.retire(e);
  const heron = H.boss();
  T.place(38, 0.2, 28);
  T.god();
  for (let i = 0; i < 60 && heron.state === "intro"; i++) T.sim(1);
  const around = [0, 1, 2, 3, 4, 5].map((i) => {
    const free = G.physics.nav.nearest(heron.pos.x + Math.cos(i) * 5, heron.pos.z + Math.sin(i) * 5);
    const type = i % 2 ? "hound" : "stevedore";
    return G.enemies.spawn(type, new G.THREE.Vector3(free.x, 1, free.z), { state: "alert", target: G.player.pos, variant: null, role: "rifleman" });
  });
  T.killBoss(heron);
  const hidden = () => !G.level.climb.object.visible && !G.scene.getObjectByName("heron-thrown");
  let flat = hidden();
  for (let i = 0; i < 400 && !heron.smoulder; i++) {
    T.god();
    T.sim(1, 0.1);
    flat = flat && hidden();
  }
  const stands = () => !!heron.group.parent;
  const solid = G.physics.boxes.filter((b) => !baseline.has(b));
  const inside = (p) => solid.some(({ min, max }) => p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z && p.y + 0.5 > min.y && p.y + 0.5 < max.y);
  const out = {
    stands: stands() && solid.length > 0 && !G.enemies.list.includes(heron),
    buried: G.level.enemySpawns.filter((s) => s.type === "ground" && inside(s.pos)).length,
    hung: [],
  };
  const chest = new G.THREE.Vector3();
  const fight = (wave, x, z) => {
    T.tp(x, z);
    const at = G.player.pos.clone();
    const shows = (e, up) => G.physics.lineOfSight(G.player.eye, chest.copy(e.pos).setY(e.pos.y + up));
    let sunk = 0;
    let i = 0;
    for (; i < 3000 && run.waveOn && run.wave === wave; i++) {
      T.god();
      G.player.pos.x = at.x;
      G.player.pos.z = at.z;
      T.sim(1, 0.1);
      for (const e of G.enemies.list.slice()) {
        if (!e.alive) continue;
        if (i % 10 === 0 && e.type !== "gull" && inside(e.pos)) sunk++;
        Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < 45 && (shows(e, e.type === "gull" ? 0 : 1) || shows(e, 1.7)) && H.kill(e);
      }
      flat = flat && hidden();
    }
    if (run.waveOn && run.wave === wave)
      out.hung.push(`wave ${wave}: ${G.enemies.list.filter((e) => e.alive).map((e) => `${e.type}@${e.pos.x.toFixed(0)},${e.pos.z.toFixed(0)}`).join(" ")}`);
    return sunk;
  };
  const next = () => {
    for (let i = 0; i < 200 && !run.waveOn; i++) {
      T.god();
      T.sim(1, 0.1);
    }
    return run.wave;
  };
  out.sunk = fight(5, -23, 1);
  out.sunk += fight(next(), 38, 28);
  out.sunk += fight(next(), 38, -6);
  out.waves = run.wave;
  out.still = stands();
  run.wave = 9;
  run.waveOn = false;
  run.breakT = 0.1;
  next();
  const boss = H.boss();
  out.next = [run.wave, boss && boss.kind];
  out.gone = !stands() && !SLBosses.list.includes(heron) && solid.every((b) => !G.physics.boxes.includes(b));
  out.flat = flat && hidden();
  return out;
};

async function wrecks(browser) {
  const { page, errors } = await open(browser);
  assert.deepEqual(await page.evaluate(wreck), { stands: true, buried: 0, hung: [], sunk: 0, waves: 7, still: true, next: [10, "albatross"], gone: true, flat: true }, "the wreck of the Heron in Holdout");
  assert.deepEqual(errors, []);
  await page.close();
}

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

const fullField = async ({ wave, at: [x, z] }) => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  H.wave(wave);
  T.tp(x, z);
  const most = G.game.flow.maxAlive;
  const boss = H.boss();
  const far = boss ? Math.hypot(boss.pos.x - x, boss.pos.z - z) : null;
  const spawns = G.level.enemySpawns.map((s) => s.pos).sort((a, b) => Math.hypot(b.x - x, b.z - z) - Math.hypot(a.x - x, a.z - z));
  const room = { gull: 6, hound: 8, stevedore: 8 };
  const alive = () => G.enemies.list.filter((e) => e.alive);
  for (let i = 0; alive().length < most && i < 40; i++) {
    const type = ["hound", "stevedore", "gull"][i % 3];
    if (!room[type]) continue;
    const spot = spawns.filter((p) => (type === "gull") === p.y > 4)[i % 4];
    G.enemies.spawn(type, spot.clone(), { state: "patrol", variant: null, role: "rifleman" }) && room[type]--;
  }
  const full = { alive: alive().length, most, queued: run.queue.length };
  const chest = new G.THREE.Vector3();
  const shows = (e, up) => G.physics.lineOfSight(G.player.eye, chest.copy(e.pos).setY(e.pos.y + up));
  const reached = (e) => Math.hypot(e.pos.x - x, e.pos.z - z) < 45 && (e.type === "gull" ? shows(e, 0) : shows(e, 1) || shows(e, 1.7));
  let secs = 0;
  let most_alive = 0;
  let bossDown = !boss;
  for (; secs < 420 && run.waveOn && run.wave === wave; secs += 0.1) {
    T.god();
    G.player.pos.x = x;
    G.player.pos.z = z;
    T.sim(1, 0.1);
    most_alive = Math.max(most_alive, alive().length);
    for (const e of alive()) e.isBoss || !reached(e) || H.kill(e);
    if (bossDown || run.queue.length || alive().some((e) => !e.isBoss && !e.lure)) continue;
    T.place(38, 0.2, 28);
    T.god();
    T.killBoss(boss);
    bossDown = !boss.alive;
    T.tp(x, z);
  }
  return {
    full,
    far,
    most_alive,
    over: !run.waveOn || run.wave !== wave,
    secs: Math.round(secs),
    queued: run.queue.length,
    left: alive().map((e) => `${e.type}:${e.mode}@${e.pos.x.toFixed(0)},${e.pos.z.toFixed(0)}`).join(" "),
  };
};

const company = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  const alone = (x, z) => {
    H.wave(5);
    run.queue.length = 0;
    for (const e of G.enemies.list.slice()) e.isBoss || G.enemies.debug.ctx.retire(e);
    T.tp(x, z);
  };
  const stand = (secs) => {
    for (let i = 0; i < secs * 10; i++) {
      T.god();
      T.sim(1, 0.1);
      const lured = G.enemies.list.find((e) => e.alive && e.lure);
      if (lured) return lured;
    }
    return null;
  };
  alone(38, 28);
  const near = !!stand(45) || run.queue.some((q) => q.lure);
  alone(-52, 5);
  const gull = stand(45);
  if (!gull) return { near, came: false };
  const random = Math.random;
  Math.random = () => 0.01;
  const before = { score: run.score, drops: G.scene.getObjectByName("pickups").children.length };
  H.kill(gull);
  const paid = run.score - before.score;
  const dropped = G.scene.getObjectByName("pickups").children.length - before.drops;
  Math.random = random;
  const reborn = G.enemies.spawn("gull", gull.pos.clone(), { variant: null });
  return { near, came: true, alive: gull.alive, paid, dropped, reborn: !!reborn.lure };
};

const seenGull = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  H.wave(3);
  run.queue.length = 0;
  for (const e of G.enemies.list.slice()) G.enemies.debug.ctx.retire(e);
  const { player } = G;
  const spot = player.pos.clone().set(player.pos.x + 10, player.pos.y + 3, player.pos.z);
  const gull = G.enemies.spawn("gull", spot, { passive: true, variant: null });
  T.god();
  T.sim(2);
  const moved = (yaw, at) => {
    player.yaw = yaw;
    player.pitch = 0;
    gull.pos.copy(at);
    gull.noSeeT = 0;
    T.god();
    T.sim(1);
    gull.pos.copy(at);
    gull.noSeeT = 100;
    T.god();
    T.sim(1);
    return gull.pos.distanceTo(at) > 5;
  };
  const watched = moved(-Math.PI / 2, spot);
  const behind = moved(Math.PI / 2, spot);
  const walled = moved(-Math.PI / 2, spot.clone().set(player.pos.x + 16, player.pos.y + 1.5, player.pos.z + 1));
  return { watched, behind, walled };
};

const marked = async (area) => {
  const G = __G;
  const run = G.game.run;
  let shown = [];
  const { setMarkers } = G.hud;
  G.hud.setMarkers = (list) => ((shown = list.map((m) => ({ id: m.id, pos: m.pos }))), setMarkers.call(G.hud, list));
  await H.start(area);
  H.wave(3);
  run.queue.length = 0;
  for (const e of G.enemies.list.slice()) G.enemies.debug.ctx.retire(e);
  const at = (dx, dz) => G.player.pos.clone().set(G.player.pos.x + dx, G.player.pos.y, G.player.pos.z + dz);
  const three = [6, 8, 10].map((dx) => G.enemies.spawn("hound", at(dx, 0), { passive: true, variant: null }));
  const wait = (secs) => {
    for (let i = 0; i < secs * 10; i++) {
      T.god();
      T.sim(1, 0.1);
    }
    return shown.length;
  };
  const out = { three: wait(30) };
  H.kill(three[0]);
  out.early = wait(18);
  out.late = wait(4);
  out.follows = shown.every((m) => three.some((e) => e.pos === m.pos));
  H.kill(three[1]);
  out.one = wait(1);
  H.kill(three[2]);
  out.none = wait(1);
  G.hud.setMarkers = setMarkers;
  return out;
};

const elsewhere = async (area) => {
  const G = __G;
  const run = G.game.run;
  await H.start(area);
  H.wave(5);
  run.queue.length = 0;
  const spot = G.player.pos.clone().set(0, 12, 0);
  const gull = G.enemies.spawn("gull", spot, { passive: true, variant: null });
  let fetched = false;
  const before = gull.pos.clone();
  for (let i = 0; i < 300 && !fetched; i++) {
    gull.noSeeT = 100;
    before.copy(gull.pos);
    T.god();
    T.sim(1, 0.1);
    fetched = gull.pos.distanceTo(before) > 5;
  }
  return { fetched, lured: run.queue.some((q) => q.lure) || G.enemies.list.some((e) => e.lure) };
};

const sends = async () => {
  const G = __G;
  const run = G.game.run;
  await H.start("island");
  H.wave(5);
  run.queue.length = 0;
  for (const e of G.enemies.list.slice()) e.isBoss || G.enemies.debug.ctx.retire(e);
  T.tp(-52, 5);
  const at = (i) => G.player.pos.clone().set(20 + 3 * i, G.player.pos.y, -20);
  const six = ["gull", "gull", "hound", "hound", "hound", "hound"].map((type, i) =>
    G.enemies.spawn(type, at(i).setY(type === "gull" ? 12 : G.player.pos.y), { passive: true, variant: null })
  );
  for (const e of six) {
    e.noSeeT = 25;
    e.lastKnown.set(999, 0, 999);
  }
  for (let i = 0; i < 500; i++) {
    T.god();
    T.sim(1, 0.1);
  }
  return {
    sent: six.filter((e) => e.lastKnown.x !== 999).length,
    unseen: six.filter((e) => e.noSeeT >= 25).length,
  };
};

const lastLure = async () => {
  const G = __G;
  const run = G.game.run;
  let shown = 0;
  const { setMarkers } = G.hud;
  G.hud.setMarkers = (list) => ((shown = list.length), setMarkers.call(G.hud, list));
  await H.start("island");
  H.wave(3);
  run.queue.length = 0;
  for (const e of G.enemies.list.slice()) G.enemies.debug.ctx.retire(e);
  G.enemies.spawn("gull", G.player.pos.clone().setY(G.player.pos.y + 4), { passive: true, variant: null, lure: true });
  for (let i = 0; i < 220; i++) {
    T.god();
    T.sim(1, 0.1);
  }
  G.hud.setMarkers = setMarkers;
  return shown;
};

async function rescues(browser) {
  const { page, errors } = await open(browser);
  const come = await page.evaluate(company);
  assert.deepEqual(come, { near: false, came: true, alive: false, paid: 0, dropped: 0, reborn: false }, "the Gull that comes to a player out of the Heron's reach");
  assert.deepEqual(await page.evaluate(seenGull), { watched: false, behind: true, walled: true }, "which Gulls are moved");
  assert.deepEqual(await page.evaluate(marked, "island"), { three: 0, early: 0, late: 2, follows: true, one: 1, none: 0 }, "markers on the last enemies");
  assert.equal(await page.evaluate(lastLure), 1, "markers on a lure Gull that is the last enemy");
  assert.deepEqual(await page.evaluate(sends), { sent: 6, unseen: 6 }, "who is sent after the player, and whether the 30 s still run");
  for (const area of ["yard", "ship"]) {
    assert.deepEqual(await page.evaluate(elsewhere, area), { fetched: false, lured: false }, area);
    const plain = await page.evaluate(marked, area);
    assert.deepEqual([plain.late, plain.one], [0, 0], `markers on the ${area}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function crowded(browser) {
  const { page, errors } = await open(browser);
  const failed = [];
  for (const wave of [5, 12])
    for (const [name, at] of [["a hut", [-29, -2]], ["the jetty", [-52, 5]]]) {
      const r = await page.evaluate(fullField, { wave, at });
      assert.ok(r.full.alive >= r.full.most && r.full.queued > 0, `wave ${wave}: the field is not full, ${JSON.stringify(r.full)}`);
      wave === 5 && assert.ok(r.far > 60, `${name} is ${r.far} m from the Heron`);
      assert.ok(r.most_alive <= r.full.most + (wave === 5 ? 4 : 0), `wave ${wave}: ${r.most_alive} alive, ${r.full.most} allowed`);
      r.over || failed.push(`wave ${wave} from ${name} hangs after ${r.secs} s, ${r.queued} queued: ${r.left}`);
    }
  assert.deepEqual(failed, []);
  assert.deepEqual(errors, []);
  await page.close();
}

const firstSight = async () => {
  const G = __G;
  const P = G.player;
  const run = G.game.run;
  SLCampaign.state.holdoutArea = "island";
  await G.game.start({ skipIntro: true, mode: "holdout" });
  T.god();
  const { check, late } = window.watchShaders();
  await check("island start", 3);
  const aim = (at, up = 0) => {
    const eye = P.eye;
    P.yaw = Math.atan2(eye.x - at.x, eye.z - at.z);
    P.pitch = Math.atan2(at.y + up - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z));
  };
  const clear = () => {
    for (const e of G.enemies.list.slice()) e.isBoss || G.enemies.debug.ctx.retire(e);
    run.queue.length = 0;
  };
  run.wave = 5;
  run.waveOn = true;
  run.breakT = 99;
  clear();
  T.place(38, 0.2, 30);
  const front = P.pos.clone().set(-20, 0.2, 1);
  const foreman = () => G.enemies.list.find((e) => e.role === "foreman" && e.alive);
  run.wave = 4;
  run.waveOn = false;
  run.breakT = 0.001;
  T.sim(1);
  clear();
  const heron = SLBosses.list.find((b) => b.alive);
  aim(heron.pos, 5);
  await check("the Heron appears", 4, 4);
  const turn = async (moment, n, ticks) => {
    for (let i = 0; i < n; i++) {
      T.god();
      clear();
      aim(heron.pos, 4);
      await check(moment, 1, ticks);
    }
  };
  heron.wait.sweep = 0;
  await turn("the Heron sweeps", 6, 8);
  heron.wait.throw = 0;
  await turn("the Heron throws", 12, 8);
  const hit = (part) => heron.damage(heron.maxHp, heron.pos.clone(), new G.THREE.Vector3(0, 0, -1), part);
  hit("joint0");
  await turn("a joint is lost", 3, 6);
  hit("joint1");
  await turn("the Heron sinks", 8, 8);
  hit("core");
  await turn("the Heron dies", 10, 10);
  const dead = !heron.alive;
  clear();
  run.wave = 6;
  T.place(-23, 0.2, 1);
  P.yaw = -Math.PI / 2;
  const e = G.game.spawnFar("stevedore", { state: "alert" });
  const first = e.role;
  e.pos.set(P.pos.x + 7, P.pos.y, P.pos.z);
  aim(e.pos, 1);
  await check("the Foreman appears", 5, 3);
  const read = G.input.update;
  G.input.update = function (...a) {
    read.apply(this, a);
    this.fire = true;
  };
  await check("the Foreman is shot", 4, 2);
  G.input.update = read;
  H.kill(e);
  await check("the Foreman dies", 4, 4);
  return { dead, first, killed: !e.alive, late: late.join("; ") };
};

async function shaders(browser) {
  const found = [];
  for (const [q, dynres, options] of [["low", "1", { viewport: { width: 780, height: 360 }, touch: true }], ["medium", "0", {}]]) {
    const { page, errors } = await openGame(browser, { viewport, ...options, params: { unlockall: "1", q, dynres } });
    await page.evaluate(helpers);
    await page.evaluate(installShaderWatch);
    found.push({ q, ...(await page.evaluate(firstSight)) });
    assert.deepEqual(errors, []);
    await page.close();
  }
  assert.deepEqual(found, ["low", "medium"].map((q) => ({ q, dead: true, first: "foreman", killed: true, late: "" })), "shaders compiled when the Heron or the Foreman first appears");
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
  for (const [name, at, beyond] of [["jetty", [-52, 5], true], ["a hut", [-29, -2], true], ["the generator house", [1, 24], false]]) {
    assert.equal(Math.hypot(at[0] - 38, at[1] - 12) > 65, beyond, `${name} and the Heron's reach`);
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
    await wrecks(browser);
    await noSafePlace(browser);
    await rescues(browser);
    await crowded(browser);
    await shaders(browser);
    return ["yard and ship waves unchanged; island picker, waves, bosses, stragglers and safe places checked"];
  },
};
module.exports.parts = { open, records, unchanged, picks, waves, stragglers, wrecks, noSafePlace, rescues, crowded, shaders };
