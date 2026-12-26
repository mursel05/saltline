const assert = require("assert/strict");
const { openGame } = require("../harness");
const { island, installIsland, installFight } = require("./43-stevedore-fight");

const SEEDS = ["11", "202", "3003"];

function installForeman() {
  const G = __G;
  const P = G.player;
  const V = S.V;
  for (const name of ["enemy:armor", "enemy:battery", "enemy:killed", "enemy:repair", "enemy:hit"])
    G.events.on(name, (ev) => S.log.push({ name, t: G.time.t, id: ev.enemy.id, part: ev.part }));
  S.of = (name, e) => S.log.filter((l) => l.name === name && (!e || l.id === e.id));
  S.big = (x, z, more = {}) => S.rifle(x, z, { role: "foreman", ...more });
  S.way = (e, degrees) => {
    const a = e.yaw + (degrees * Math.PI) / 180;
    return new V(-Math.sin(a), 0, -Math.cos(a));
  };
  S.lost = (e, hit) => {
    e.hp = 5000;
    hit();
    return +(5000 - e.hp).toFixed(2);
  };
  S.from = (e, degrees, amount = 100, part = "body", cause) => S.lost(e, () => e.damage(amount, e.pos.clone().setY(e.pos.y + 1.2), S.way(e, degrees), part, cause));
  S.off = (e) => {
    const a = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z) - e.yaw;
    return (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180) / Math.PI;
  };
  S.gap = (e) => Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
  S.alive = () => void (P.health = P.maxHealth);
  S.yard = [-23, 26];
  S.duel = (range, more = {}) => {
    const [x, z] = S.yard;
    S.begin(x + range, z);
    P.invulnerable = false;
    const e = S.big(x, z, more);
    return e;
  };
  S.orbit = (e, range, side, seconds, each) => {
    let angle = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
    return S.run(seconds, () => {
      S.alive();
      angle += side * (3.8 / range) * S.dt;
      P.pos.set(e.pos.x + Math.sin(angle) * range, G.physics.groundHeight(e.pos.x, e.pos.z, e.pos.y + 1), e.pos.z + Math.cos(angle) * range);
      P.hitPos && P.hitPos.copy(P.pos);
      P.vel.set(Math.cos(angle) * side * 3.8, 0, -Math.sin(angle) * side * 3.8);
      return each && each();
    });
  };
  S.turned = () => {
    const last = new Map();
    return (e) => {
      const was = last.get(e.id) ?? e.yaw;
      last.set(e.id, e.yaw);
      return Math.abs(Math.atan2(Math.sin(e.yaw - was), Math.cos(e.yaw - was))) / S.dt;
    };
  };
  S.plant = () => {
    const numbers = G.enemies.TUNE.stevedore.foreman;
    const { walkSpeed } = numbers;
    numbers.walkSpeed = 0;
    return () => (numbers.walkSpeed = walkSpeed);
  };
  S.hurt = () => S.log.filter((l) => l.name === "player:hit" && l.src === "stevedore");
  S.random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  S.tuned = (role, changes) => {
    const numbers = G.enemies.TUNE.stevedore[role];
    const was = Object.fromEntries(Object.keys(changes).map((key) => [key, numbers[key]]));
    Object.assign(numbers, changes);
    return () => Object.assign(numbers, was);
  };
  S.move = (x, y, z) => {
    P.pos.set(x, y, z);
    P.hitPos && P.hitPos.copy(P.pos);
    P.vel.set(0, 0, 0);
  };
  S.warned = (e) => S.run(12, () => (S.alive(), e.es === "warn"));
  S.finish = (e, each) => S.run(5, () => (each && each(), !S.firing(e)));
}

async function open(browser, params) {
  const opened = await island(browser, params);
  await opened.page.evaluate(installFight);
  await opened.page.evaluate(installForeman);
  return opened;
}

async function close({ page, errors }) {
  assert.deepEqual(errors, []);
  await page.close();
}

async function hasItsNumbers({ page }) {
  const got = await page.evaluate(() => __G.enemies.TUNE.stevedore.foreman);
  const wanted = { hp: 320, shotDamage: 4, burst: 12, burstGap: 0.09, telegraph: 0.7, cooldown: [2.2, 3.2], walkSpeed: 1.6, turnRate: 1.4, range: [4, 26], front: 0.3, battery: 3 };
  for (const [key, value] of Object.entries(wanted)) assert.deepEqual(got[key], value, key);
}

async function armoursByDirection({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const V = S.V;
    S.clear();
    S.stand();
    const e = S.put(6, { role: "foreman" });
    T.sim(30, 1 / 60);
    const out = {
      front: S.from(e, 0),
      frontHead: S.from(e, 0, 100, "weak"),
      frontPack: S.from(e, 0, 100, "battery"),
      frontEdge: [S.from(e, 59), S.from(e, -59), S.from(e, 61), S.from(e, -61)],
      side: [S.from(e, 90), S.from(e, -90), S.from(e, 90, 100, "battery")],
      back: [S.from(e, 180, 100, "battery"), S.from(e, 180), S.from(e, 180, 100, "leg"), S.from(e, 180, 100, "arm")],
      backEdge: [S.from(e, 121, 100, "battery"), S.from(e, -121, 100, "battery"), S.from(e, 119, 100, "battery")],
      above: S.lost(e, () => e.damage(100, e.pos.clone(), new V(0, 1, 0), "body")),
    };
    const dir = S.way(e, 0);
    const found = () => ({ enemy: e, point: e.pos.clone().setY(e.pos.y + 1.2), part: "body", dist: 6 });
    out.bolt = S.lost(e, () => G.combat.hitEnemy(found(), dir, { damage: 260, throughShield: true }));
    out.bullet = S.lost(e, () => G.combat.hitEnemy(found(), dir, { damage: 260 }));
    const blast = (side) => S.lost(e, () => G.combat.explode(e.pos.clone().addScaledVector(S.way(e, 0), -1.5 * side).setY(e.pos.y + 0.3), 5, 100, "frag"));
    out.blast = [blast(1), blast(-1)];
    const shoot = (height) => S.lost(e, () => G.combat.playerShot(G.player.eye.clone(), e.pos.clone().setY(e.pos.y + height).sub(G.player.eye).normalize(), { damage: 26 }));
    out.shotFront = shoot(1.35);
    e.yaw += Math.PI;
    T.sim(30, 1 / 60);
    out.shotBack = shoot(1.35);
    out.shotHead = shoot(e.body.bones.head.getWorldPosition(new V()).y - e.pos.y + 0.15);
    out.parts = [...new Set(S.of("enemy:hit", e).map((l) => l.part))].sort();
    return out;
  });
  assert.equal(got.front, 30);
  assert.equal(got.frontHead, 30, "a head hit goes through the front armour");
  assert.equal(got.frontPack, 30, "the pack counts from the front");
  assert.deepEqual(got.frontEdge, [30, 30, 100, 100]);
  assert.deepEqual(got.side, [100, 100, 100]);
  assert.deepEqual(got.back, [300, 100, 100, 100]);
  assert.deepEqual(got.backEdge, [300, 300, 100]);
  assert.equal(got.above, 100);
  assert.deepEqual([got.bolt, got.bullet], [260, 78], "through the front");
  const [front, back] = got.blast;
  assert.ok(back > 20 && Math.abs(front - back * 0.3) < 0.5, `a blast costs ${front} from the front and ${back} from behind`);
  assert.equal(got.shotFront, 7.8);
  assert.equal(got.shotBack, 78, "a bullet in the pack");
  assert.equal(got.shotHead, 57.2, "a head hit from behind");
  assert.ok(got.parts.includes("battery") && got.parts.includes("weak"), `${got.parts}`);
  notes.push("front 30%, side whole, pack from behind three times, the bolt ignores the front");
}

async function takesThreeHitsFromAMelee({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const taken = [];
    G.events.on("player:hitEnemy", (ev) => ev.melee && taken.push(!!ev.takedown));
    const stab = (turn, more = {}) => {
      S.clear();
      S.stand();
      const e = S.put(1.4, { role: "foreman", passive: false, yaw: S.spot.yaw + turn });
      T.sim(2, 1 / 60);
      e.mode = more.mode || "patrol";
      more.hp && (e.hp = more.hp);
      const hp = e.hp;
      const flat = S.chest(e).sub(P.eye).setY(0).normalize();
      const hit = G.combat.playerMelee(P.eye.clone(), flat, { damage: 75 });
      return { lost: +(hp - e.hp).toFixed(2), alive: e.alive, takedown: !!hit.takedown, fallen: e.fallen };
    };
    const out = {
      front: stab(0),
      side: stab(Math.PI / 2),
      unaware: stab(Math.PI),
      aware: stab(Math.PI, { mode: "engage" }),
      weak: stab(Math.PI, { hp: 200 }),
    };
    S.clear();
    out.stats = taken;
    return out;
  });
  assert.deepEqual([got.front.lost, got.front.alive], [22.5, true]);
  assert.deepEqual([got.side.lost, got.side.alive], [75, true]);
  for (const key of ["unaware", "aware"]) assert.deepEqual(got[key], { lost: 225, alive: true, takedown: false, fallen: null }, key);
  assert.deepEqual(got.weak, { lost: 225, alive: false, takedown: true, fallen: null });
  assert.deepEqual(got.stats, [false, false, false, false, true]);
  notes.push("a knife from behind costs 225, not its life, also while unaware");
}

async function survivesAQuietTakedown(browser) {
  const opened = await openGame(browser, { params: { step: "1" }, viewport: { width: 480, height: 270 } });
  await opened.page.evaluate(installIsland);
  await opened.page.evaluate(installFight);
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    const P = G.player;
    await T.start("first-light", { quiet: true });
    T.sim(5, 1 / 60);
    T.god();
    S.clear();
    S.findSpot();
    SLStealth.begin(true);
    S.stand();
    S.run(2);
    const e = S.put(1.4, { role: "foreman", yaw: S.spot.yaw + Math.PI });
    e.passive = false;
    T.sim(2, 1 / 60);
    const quiet = SLStealth.quiet;
    const mode = e.mode;
    const flat = S.chest(e).sub(P.eye).setY(0).normalize();
    const hit = G.combat.playerMelee(P.eye.clone(), flat, { damage: 75 });
    return { quiet, mode, lost: 320 - e.hp, alive: e.alive, takedown: !!(hit && hit.takedown) };
  });
  assert.deepEqual(got, { quiet: true, mode: "patrol", lost: 225, alive: true, takedown: false });
  await close(opened);
}

async function keepsItsLimbsAndStaysDown({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    S.begin(-13, -20);
    const op = SLOperations.current;
    const mods = op.mods;
    op.mods = { roles: { foreman: 1, mechanic: 0 } };
    const e = S.big(-13, -8);
    const m = S.rifle(-13, -4, { role: "mechanic" });
    S.from(e, 90, 500, "arm");
    S.from(e, 90, 500, "leg");
    const out = { limbs: [!!e.armOff, !!e.legOff], whileAlive: SLStevedores.assignRole({}).role };
    e.damage(1e4, e.pos.clone(), S.way(e, 180), "battery");
    out.dead = [e.alive, e.fallen, e.beyondRepair, G.enemies.debug.wrecks.includes(e)];
    out.after = SLStevedores.assignRole({}).role;
    S.run(8);
    out.repairs = [S.of("enemy:repair").length, e.alive, m.alive];
    op.mods = mods;
    return out;
  });
  assert.deepEqual(got.limbs, [false, false]);
  assert.deepEqual(got.dead, [false, null, true, true]);
  assert.deepEqual([got.whileAlive, got.after], ["rifleman", "foreman"]);
  assert.deepEqual(got.repairs, [0, false, true]);
  notes.push("its limbs hold and nobody repairs it");
}

async function plantsItsFeetToFire({ page }, notes, seed = "") {
  const got = await page.evaluate(() => {
    const G = __G;
    const out = { rounds: [], walking: 0, planted: 0 };
    for (const side of [1, -1]) {
      const e = S.duel(3);
      S.engage(e);
      const turned = S.turned();
      const watch = () => {
        const rate = turned(e);
        const key = S.firing(e) ? "planted" : "walking";
        out[key] = Math.max(out[key], rate);
      };
      let began = null;
      S.orbit(e, 3, side, 12, () => (watch(), e.es === "burst" && (began ??= G.time.t) !== null));
      let took = null;
      began !== null &&
        S.orbit(e, 3, side, 6, () => {
          watch();
          if (S.off(e) >= 120) took = G.time.t - began;
          return took !== null;
        });
      out.rounds.push({ began: began !== null, took });
    }
    G.player.invulnerable = true;
    return out;
  });
  for (const { began, took } of got.rounds) {
    assert.ok(began, `seed ${seed}: no burst at a player circling at 3 m`);
    assert.ok(took !== null && took <= 4, `seed ${seed}: behind it ${took} s after the burst starts`);
  }
  assert.ok(got.walking > 1 && got.walking <= 1.41, `seed ${seed}: it turns at ${got.walking.toFixed(2)} rad/s while it waits`);
  assert.ok(got.planted <= 1.05, `seed ${seed}: it turns at ${got.planted.toFixed(2)} rad/s while it fires`);
  notes.push(`seed ${seed}: circling at 3 m gets behind it ${got.rounds.map((r) => r.took?.toFixed(2)).join(" and ")} s after a burst starts`);
}
async function cannotBeCircledForEver({ page }, notes) {
  const got = await page.evaluate(() => {
    const rounds = [];
    for (let seed = 1; seed <= 20; seed++)
      for (const range of [5, 6.5, 8])
        for (const side of [1, -1]) {
          const e = S.duel(range);
          e.rng = S.random(seed);
          S.engage(e);
          S.log.length = 0;
          S.orbit(e, range, side, 20);
          rounds.push({ seed, range, side, bursts: S.of("enemy:telegraph", e).length, hits: S.hurt().length });
        }
    __G.player.invulnerable = true;
    return rounds;
  });
  const short = got.filter((r) => r.bursts < 3 || r.hits < 1);
  assert.deepEqual(short, [], `seeds with too few bursts or no hit: ${JSON.stringify(short)}`);
  const spread = [...new Set(got.map((r) => `${r.range} m ${r.side > 0 ? "+" : "-"}`))].map((key) => {
    const rounds = got.filter((r) => `${r.range} m ${r.side > 0 ? "+" : "-"}` === key);
    const hits = rounds.map((r) => r.hits).sort((a, b) => a - b);
    const bursts = rounds.map((r) => r.bursts);
    return `${key}: hits ${hits[0]}/${hits[10]}/${hits[19]}, bursts ${Math.min(...bursts)}-${Math.max(...bursts)}`;
  });
  notes.push(`circling for 20 s over 20 seeds, hits min/median/max: ${spread.join("; ")}`);
}
async function doesNotShootThroughAWall({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const out = {};
    const impacts = [];
    G.events.on("impact", (ev) => ev.from === "enemy" && impacts.push({ x: ev.point.x, box: ev.box }));
    for (const [role, top] of [["foreman", 3], ["rifleman", 1.5]])
      for (const walled of [false, true]) {
        const [x, z] = S.yard;
        S.begin(x + 6, z);
        P.invulnerable = false;
        const restore = S.tuned(role, { spreadFar: 0, spreadNear: 0 });
        const e = S.rifle(x, z, { role });
        const warned = S.warned(e);
        const hold = S.tuned(role, role === "foreman" ? { walkSpeed: 0 } : { runSpeed: 0 });
        e.yaw = Math.PI / 2;
        const from = e.pos.clone();
        const ground = G.physics.groundHeight(from.x + 1.3, from.z, from.y + 1);
        S.move(from.x + 1.3, ground, from.z);
        const box = walled && G.physics.addBox([from.x + 0.6, from.y - 0.5, from.z - 1.5], [from.x + 0.75, from.y + top, from.z + 1.5], { surface: "metal" });
        S.log.length = 0;
        impacts.length = 0;
        S.finish(e, () => (S.alive(), S.move(from.x + 1.3, ground, from.z)));
        out[`${role}${walled ? "Walled" : ""}`] = {
          warned,
          shots: S.of("enemy:fire", e).length,
          hits: S.hurt().length,
          atWall: impacts.filter((i) => i.box === box && Math.abs(i.x - from.x - 0.6) < 0.05).length,
        };
        box && G.physics.removeBox(box);
        hold();
        restore();
        P.invulnerable = true;
      }
    return out;
  });
  for (const [role, burst] of [["foreman", 12], ["rifleman", 3]]) {
    const said = JSON.stringify(got);
    assert.ok(got[role].warned && got[`${role}Walled`].warned, said);
    assert.deepEqual([got[role].shots, got[role].hits], [burst, burst], `without a wall: ${said}`);
    assert.deepEqual(got[`${role}Walled`], { warned: true, shots: burst, hits: 0, atWall: burst }, `through a wall: ${said}`);
  }
  notes.push("with its muzzle past a wall the rounds end on the wall, Rifleman too");
}
async function leavesAHealthyPlayerAlive({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const out = {};
    for (const difficulty of ["standard", "hard", "brutal"]) {
      G.game.setDifficulty(difficulty);
      const e = S.duel(4);
      const restore = S.tuned("foreman", { walkSpeed: 0, spreadFar: 0, spreadNear: 0 });
      const warned = S.warned(e);
      P.health = P.maxHealth;
      S.log.length = 0;
      S.finish(e);
      const hits = S.hurt();
      out[difficulty] = { warned, hits: hits.length, taken: hits.reduce((sum, l) => sum + l.amount, 0), health: P.maxHealth, alive: P.alive !== false };
      restore();
      P.invulnerable = true;
    }
    G.game.setDifficulty("standard");
    return out;
  });
  for (const [difficulty, { warned, hits, taken, health, alive }] of Object.entries(got)) {
    assert.ok(warned && hits === 12, `${difficulty}: ${hits} hits`);
    assert.ok(alive && taken < health, `${difficulty}: one burst takes ${taken} of ${health}`);
  }
  notes.push(`one full burst at 4 m takes ${Object.values(got).map((r) => Math.round(r.taken)).join(", ")} of 100`);
}
async function keepsItsAimOutOfSight({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const out = {};
    const blocks = SLThrow.blocks;
    for (const way of ["behind", "hidden", "seen"]) {
      const e = S.duel(7);
      const restore = S.tuned("foreman", { walkSpeed: 0, spreadFar: 0, spreadNear: 0 });
      const dirs = [];
      let watching = true;
      G.events.on("enemy:fire", (ev) => watching && ev.enemy === e && dirs.push(ev.dir.y));
      const warned = S.warned(e);
      S.run(3, () => (S.alive(), dirs.length >= 2));
      const at = P.pos.clone();
      way === "behind" && at.set(2 * e.pos.x - at.x, at.y, 2 * e.pos.z - at.z);
      way === "hidden" && (SLThrow.blocks = () => true);
      const raise = () => (S.alive(), S.move(at.x, at.y + 3, at.z));
      raise();
      S.finish(e, raise);
      SLThrow.blocks = blocks;
      watching = false;
      out[way] = { warned, shots: dirs.length, first: dirs[0], low: Math.min(...dirs), high: Math.max(...dirs) };
      restore();
      P.invulnerable = true;
    }
    return out;
  });
  for (const way of ["behind", "hidden"]) {
    const { warned, shots, first, low, high } = got[way];
    assert.ok(warned && shots === 12, `${way}: ${shots} shots`);
    assert.ok(high - first < 0.02 && first - low < 0.02, `${way}: the aim moves from ${first.toFixed(2)} to ${low.toFixed(2)}..${high.toFixed(2)}`);
  }
  assert.ok(got.seen.high - got.seen.first > 0.2, `a player in front and in sight is not followed up: ${JSON.stringify(got.seen)}`);
  notes.push("behind it or out of sight, the burst keeps its height");
}
async function hitsAPlayerWhoStands({ page }, notes, seed = "") {
  const got = await page.evaluate(() =>
    [4, 6.5, 9].map((range) => {
      const e = S.duel(range);
      const stand = S.plant();
      S.engage(e);
      S.log.length = 0;
      S.run(20, S.alive);
      __G.player.invulnerable = true;
      stand();
      return { range, shots: S.of("enemy:fire", e).length, hits: S.hurt().length, gap: S.gap(e) };
    }),
  );
  const said = got.map((r) => `${r.range} m ${r.hits}/${r.shots}`).join(", ");
  assert.ok(got.every((r) => Math.abs(r.gap - r.range) < 0.3), `seed ${seed}: it walked, ${got.map((r) => r.gap.toFixed(2))}`);
  for (const { shots, hits } of got) assert.ok(shots >= 28 && hits > shots / 2, `seed ${seed}: hits/shots ${said}`);
  notes.push(`seed ${seed}: standing, hits/shots ${said}`);
}
async function hitsHarderWhenItIsHarder({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const out = {};
    for (const difficulty of ["hard", "brutal", "standard"]) {
      G.game.setDifficulty(difficulty);
      const e = S.duel(7);
      const stand = S.plant();
      S.engage(e);
      S.log.length = 0;
      S.run(8, () => (S.alive(), S.hurt().length > 0));
      stand();
      out[difficulty] = { amount: S.hurt()[0]?.amount, scale: G.enemies.TUNE.hound.shotDamage };
      G.player.invulnerable = true;
    }
    return out;
  });
  for (const difficulty of ["hard", "brutal"]) {
    const wanted = (4 * got[difficulty].scale) / got.standard.scale;
    assert.ok(wanted > 4 && Math.abs(got[difficulty].amount - wanted) < 1e-6, `${difficulty}: ${got[difficulty].amount}, not ${wanted}`);
  }
  assert.equal(got.standard.amount, 4);
  notes.push(`a hit costs ${got.standard.amount} on Standard, ${got.hard.amount.toFixed(2)} on Hard, ${got.brutal.amount.toFixed(2)} on Brutal`);
}
async function shrugsOffAHeadHit({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const seen = [];
    G.events.on("player:hitEnemy", (ev) => seen.push([ev.part, ev.weak]));
    S.begin(-13, -20);
    const e = S.big(-4, -20, { passive: true });
    const strike = (degrees, options) => {
      e.hp = 5000;
      seen.length = 0;
      S.log.length = 0;
      S.run(0.3);
      G.combat.hitEnemy({ enemy: e, point: e.pos.clone().setY(e.pos.y + 1.9), part: "weak", dist: 6 }, S.way(e, degrees), { damage: 100, ...options });
      return [+(5000 - e.hp).toFixed(1), ...seen[0], S.of("enemy:armor", e).length];
    };
    return { front: strike(0), pierce: strike(0, { throughShield: true }), side: strike(90), back: strike(180) };
  });
  assert.deepEqual(got.front, [66, "body", false, 1], "a head hit on the front armour");
  assert.deepEqual(got.pierce, [220, "weak", true, 0]);
  assert.deepEqual(got.side, [220, "weak", true, 0]);
  assert.deepEqual(got.back, [220, "weak", true, 0]);
  notes.push("a head hit on the front armour shows the armour, not a weak point");
}
async function looksHeavy({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const V = S.V;
    S.clear();
    S.stand();
    const measure = (role) => {
      S.clear();
      const e = S.put(6, { role });
      T.sim(60, 1 / 60);
      const mesh = e.body.group.children.find((child) => child.isSkinnedMesh);
      const { position, color } = mesh.geometry.attributes;
      const slot = e.body.strips ? mesh.material.indexOf(e.body.strips.material) : -1;
      const lit = mesh.geometry.groups.find((g) => g.materialIndex === slot);
      const index = mesh.geometry.index;
      let strips = 0;
      let strip = null;
      for (let i = lit?.start; i < lit?.start + lit?.count; i++) {
        const at = index ? index.getX(i) : i;
        strip ||= [color.getX(at), color.getY(at), color.getZ(at)];
        strips++;
      }
      const right = new V(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
      let low = 0;
      let high = 0;
      const point = new V();
      for (let i = 0; i < position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).sub(e.pos);
        low = Math.min(low, point.dot(right));
        high = Math.max(high, point.dot(right));
      }
      const shoulders = e.body.bones.armL.getWorldPosition(new V()).distanceTo(e.body.bones.armR.getWorldPosition(new V()));
      const chest = e.body.bones.chest.getWorldPosition(new V());
      const side = [1, -1].map((s) => {
        const from = G.player.eye.clone();
        const at = chest.clone().addScaledVector(right, s * 0.23 * e.body.group.scale.x);
        at.y += 0.2;
        const hit = G.enemies.raycast(from, at.sub(from).normalize(), 40);
        return hit && hit.enemy === e ? hit.part : null;
      });
      return { e, strips, strip, width: high - low, shoulders, side };
    };
    const rifleman = measure("rifleman");
    delete rifleman.e;
    const foreman = measure("foreman");
    const { e } = foreman;
    delete foreman.e;
    const material = e.body.strips.material;
    const plain = [material, e.body.face.material].every((m) => m.isMeshBasicMaterial && m.vertexColors && !Object.hasOwn(m, "onBeforeCompile") && !Object.hasOwn(m, "customProgramCacheKey"));
    const shown = () => [material.color.r * foreman.strip[0], material.color.g * foreman.strip[1], material.color.b * foreman.strip[2]];
    const moods = Object.fromEntries(Object.keys(SLStevedoreModel.MOODS).map((mood) => (e.body.face.set(mood), [mood, shown()])));
    e.body.face.set("fight");
    const lit = [shown()];
    e.hp = 5000;
    e.damage(10, e.pos.clone().setY(e.pos.y + 1.4), S.way(e, 180), "battery");
    lit.push(shown());
    T.sim(60, 1 / 60);
    lit.push(shown());
    e.damage(1e5, e.pos.clone().setY(e.pos.y + 1.4), S.way(e, 180), "battery");
    lit.push(shown());
    S.clear();
    const next = S.put(6, { role: "foreman" }).body.strips.material.color;
    const reborn = [next.r * foreman.strip[0], next.g * foreman.strip[1], next.b * foreman.strip[2]];

    S.clear();
    S.stand();
    P.invulnerable = true;
    const fighter = S.put(8, { role: "foreman", passive: false });
    fighter.hp = 5000;
    const own = fighter.body.strips.material;
    const glow = () => own.color.r * foreman.strip[0];
    let warned = null;
    for (let i = 0; i < 900 && !warned; i++) {
      S.alive();
      T.sim(1, 1 / 60);
      if (fighter.es !== "warn") continue;
      T.sim(3, 1 / 60);
      const before = glow();
      fighter.damage(10, fighter.pos.clone().setY(fighter.pos.y + 1.4), S.way(fighter, 180), "battery");
      const hit = glow();
      T.sim(20, 1 / 60);
      warned = [before, hit, glow()];
    }
    return { rifleman, foreman, lit, moods, reborn, warned, plain };
  });
  const { rifleman, foreman, lit, moods, reborn, warned, plain } = got;
  assert.ok(plain, "the face has a shader of its own");
  assert.ok(foreman.shoulders / rifleman.shoulders >= 1.35, `shoulders ${foreman.shoulders.toFixed(2)} against ${rifleman.shoulders.toFixed(2)} m`);
  assert.ok(foreman.width / rifleman.width >= 1.3 && foreman.width <= 1.2, `${foreman.width.toFixed(2)} m wide against ${rifleman.width.toFixed(2)}`);
  assert.ok(foreman.strips > 0 && rifleman.strips === 0, `strip vertices ${foreman.strips} and ${rifleman.strips}`);
  assert.ok(foreman.side.includes("body") && foreman.side.every(Boolean), `the sides of its chest: ${foreman.side}`);
  const [rest, hit, after, dead] = lit.map((rgb) => Math.max(...rgb));
  assert.ok(rest > 1.5 && hit > 2 * rest && after === rest && dead < 0.1, `strips glow ${[rest, hit, after, dead]}`);
  for (const [mood, [r, g, b]] of Object.entries(moods)) {
    assert.ok(r > 8 * g && g > 8 * b, `${mood} strips are not orange: ${[r, g, b]}`);
    mood !== "fight" && assert.ok(r < moods.fight[0], `${mood} strips are as bright as in a fight: ${r} against ${moods.fight[0]}`);
  }
  assert.ok(reborn[0] > 1 && reborn.every((v, i) => v === moods.patrol[i]), `a new Foreman after a death: ${reborn}`);
  assert.ok(warned && warned[0] > 1.5 && warned[1] > 2 * warned[0] && warned[2] === warned[0], `hit during a warning: ${warned}`);
  notes.push(`${foreman.width.toFixed(2)} m wide against ${rifleman.width.toFixed(2)}, strips brighten when hit`);
}
async function walksAtThePlayer({ page }, notes, seed = "") {
  const got = await page.evaluate(() => {
    const G = __G;
    S.begin(-13, -20);
    const e = S.big(7, -20);
    S.engage(e);
    e.pos.copy(S.ground(7, -20));
    e.path = null;
    const out = { from: S.gap(e), fastest: 0, covered: 0, flanked: 0 };
    S.run(40, () => {
      S.alive();
      out.fastest = Math.max(out.fastest, e.speed);
      (e.hasPost || e.hasRefuge || e.es === "cover" || e.duck) && out.covered++;
      SLStevedores.flanker === e && out.flanked++;
    });
    out.to = S.gap(e);
    return out;
  });
  assert.ok(got.from > 15, `seed ${seed}: it starts ${got.from} m away`);
  assert.ok(got.to <= 4.4 && got.to >= 3, `seed ${seed}: it ends ${got.to.toFixed(1)} m from the player`);
  assert.ok(got.fastest > 1.4 && got.fastest <= 1.65, `seed ${seed}: it walks at ${got.fastest.toFixed(2)}`);
  assert.deepEqual([got.covered, got.flanked], [0, 0]);
  notes.push(`seed ${seed || "default"}: walks from ${got.from.toFixed(0)} to ${got.to.toFixed(1)} m, never in cover`);
}

async function firesLongBursts({ page }, notes, seed = "") {
  const got = await page.evaluate(() => {
    const G = __G;
    S.begin(-13, -20);
    G.player.invulnerable = false;
    const e = S.big(-4, -20);
    S.run(30, S.alive);
    G.player.invulnerable = true;
    return S.log.filter((l) => (l.id === e.id && /enemy:(telegraph|fire)/.test(l.name)) || (l.name === "player:hit" && l.src === "stevedore"));
  });
  const bursts = [];
  for (const l of got) {
    if (l.name === "enemy:telegraph") bursts.push({ warned: l.t, time: l.time, shots: [] });
    if (l.name === "enemy:fire") bursts[bursts.length - 1].shots.push(l.t);
  }
  const fired = bursts.filter((b) => b.shots.length);
  assert.ok(fired.length >= 3, `seed ${seed}: ${fired.length} bursts`);
  for (const { warned, time, shots } of fired) {
    assert.equal(time, 0.7);
    assert.ok(shots[0] - warned >= 0.65 && shots[0] - warned <= 0.8, `seed ${seed}: it fires ${shots[0] - warned} s after the warning`);
    assert.ok(shots.length <= 12);
  }
  assert.equal(Math.max(...fired.map((b) => b.shots.length)), 12);
  const hits = got.filter((l) => l.name === "player:hit");
  assert.ok(hits.length && hits.every((l) => l.amount === 4), `seed ${seed}: hits ${hits.map((l) => l.amount)}`);
  notes.push(`seed ${seed || "default"}: ${fired.length} bursts of up to 12, ${hits.length} hits of 4`);
}

async function stopsWhenStunnedOnly({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const out = {};
    const shots = (e) => S.of("enemy:fire", e).length;
    const firing = () => {
      S.begin(-13, -20);
      const e = S.big(-4, -20);
      S.run(20, () => (S.alive(), shots(e) >= 2));
      return e;
    };
    let e = firing();
    let at = shots(e);
    const stunned = G.enemies.stun(e, 2);
    const from = S.log.length;
    S.run(1.8, S.alive);
    const during = shots(e) - at;
    S.run(8, S.alive);
    const after = S.log.slice(from).find((l) => l.id === e.id && /enemy:(telegraph|fire)/.test(l.name));
    out.stun = [at >= 2, stunned, during, after?.name];
    e = firing();
    at = shots(e);
    P.pos.set(e.pos.x - (P.pos.x - e.pos.x), P.pos.y, e.pos.z - (P.pos.z - e.pos.z));
    P.hitPos && P.hitPos.copy(P.pos);
    P.invulnerable = false;
    let sensed = e.senseT;
    const ran = S.run(1, () => {
      S.alive();
      const again = e.senseT > sensed;
      sensed = e.senseT;
      return again;
    });
    const seen = ran && e.los;
    S.log.length = 0;
    S.run(0.9, S.alive);
    out.behind = [at >= 2, seen, S.of("enemy:fire", e).length > 4, S.hurt().length, S.off(e) > 90];
    P.invulnerable = true;
    S.begin(-13, -20);
    const others = [-22, -18, -8].map((x) => S.rifle(x, -8, { passive: true }));
    others.forEach((o) => (o.es = "burst"));
    e = S.big(-4, -20);
    S.run(6, S.alive);
    const held = S.of("enemy:telegraph", e).length;
    others.forEach((o) => (o.es = "move"));
    S.run(6, S.alive);
    out.turns = [held, S.of("enemy:telegraph", e).length > 0];
    return out;
  });
  assert.deepEqual(got.stun, [true, true, 0, "enemy:telegraph"], "a stun does not end the burst");
  assert.deepEqual(got.behind, [true, true, true, 0, true], "a player who gets behind it: the burst runs on forward and misses");
  assert.deepEqual(got.turns, [0, true], "a fourth gun at once");
  notes.push("only a stun stops a burst once warned; behind it the burst misses; it waits for a free gun");
}
async function showsWhatItTakes({ page }, notes) {
  const got = await page.evaluate(() => {
    const G = __G;
    S.clear();
    S.stand();
    const e = S.put(6, { role: "foreman" });
    T.sim(30, 1 / 60);
    let sparks = 0;
    const real = G.fx.sparks;
    G.fx.sparks = (...args) => {
      args[2] > 0 && sparks++;
      return real.apply(G.fx, args);
    };
    const light = () => Math.max(e.lens.color.r, e.lens.color.g, e.lens.color.b);
    const counted = (hit) => {
      T.sim(30, 1 / 60);
      S.log.length = 0;
      sparks = 0;
      hit();
      return [S.of("enemy:armor").length, S.of("enemy:battery").length, sparks > 0];
    };
    const out = {
      front: counted(() => S.from(e, 0, 10)),
      many: counted(() => {
        for (let i = 0; i < 10; i++) S.from(e, 0, 1);
      }),
      side: counted(() => S.from(e, 90, 10)),
      bolt: counted(() => G.combat.hitEnemy({ enemy: e, point: e.pos.clone(), part: "body", dist: 6 }, S.way(e, 0), { damage: 10, throughShield: true })),
    };
    T.sim(30, 1 / 60);
    const before = light();
    out.pack = counted(() => S.from(e, 180, 10, "battery"));
    out.flare = light() / before;
    T.sim(30, 1 / 60);
    out.settles = Math.abs(light() - before) < 0.01;
    G.fx.sparks = real;
    return out;
  });
  assert.deepEqual(got.front, [1, 0, true], "no sparks off the front armour");
  assert.equal(got.many[0], 1, "one clank for hits in the same instant");
  assert.equal(got.side[0] + got.side[1], 0);
  assert.equal(got.bolt[0], 0);
  assert.deepEqual(got.pack, [0, 1, true], "the battery does not react");
  assert.ok(got.flare >= 2, `the lights flare ${got.flare} times`);
  assert.ok(got.settles, "the lights stay flared");
  notes.push("front hits throw sparks, a battery hit flares its lights");
}

async function cannotBeWaitedOutOfReach({ page }, notes, seed = "") {
  const got = await page.evaluate(() => {
    S.begin(24, -21.6, 9);
    const e = S.big(38, -2);
    S.run(30, S.alive);
    let walked = 0;
    const last = e.pos.clone();
    S.run(15, () => {
      S.alive();
      walked += Math.hypot(e.pos.x - last.x, e.pos.z - last.z);
      last.copy(e.pos);
    });
    return { shots: S.of("enemy:fire", e).length, walked, height: __G.player.pos.y };
  });
  assert.ok(got.height > 6, "the player is not up there");
  assert.ok(got.shots >= 14, `seed ${seed}: ${got.shots} shots at a player on the headland`);
  assert.ok(got.walked < 4, `seed ${seed}: it wanders ${got.walked.toFixed(1)} m in 15 s`);
  notes.push(`seed ${seed || "default"}: fires at the headland from the ground, ${got.shots} shots`);
}

async function isHeard(browser) {
  const opened = await open(browser, { noaudio: "" });
  const got = await opened.page.evaluate(() => {
    const asked = { impact_metal: 0, robot_repair: 0, robot_fire: 0, robot_warn: 0 };
    for (const name of Object.keys(asked)) {
      const sound = Ir[name];
      Object.defineProperty(Ir, name, { get: () => (asked[name]++, sound), configurable: true });
    }
    S.clear();
    S.stand();
    const e = S.put(6, { role: "foreman" });
    T.sim(30, 1 / 60);
    const out = {};
    for (const [name, degrees, part, sound] of [["front", 0, "body", "impact_metal"], ["pack", 180, "battery", "robot_repair"]]) {
      T.sim(30, 1 / 60);
      const before = asked[sound];
      S.from(e, degrees, 10, part);
      out[name] = asked[sound] - before;
    }
    return out;
  });
  assert.ok(got.front > 0, "the armour makes no sound");
  assert.ok(got.pack > 0, "the battery makes no sound");
  await close(opened);
}

module.exports = {
  name: "stevedore-foreman",
  async run(browser) {
    const notes = [];
    const opened = await open(browser);
    for (const test of [hasItsNumbers, looksHeavy, armoursByDirection, shrugsOffAHeadHit, takesThreeHitsFromAMelee, keepsItsLimbsAndStaysDown, stopsWhenStunnedOnly, showsWhatItTakes, hitsHarderWhenItIsHarder, doesNotShootThroughAWall, keepsItsAimOutOfSight, leavesAHealthyPlayerAlive])
      await test(opened, notes);
    await close(opened);
    const circled = await open(browser, { eseed: "11" });
    await cannotBeCircledForEver(circled, notes);
    await close(circled);
    for (const eseed of SEEDS) {
      const seeded = await open(browser, { eseed });
      for (const test of [plantsItsFeetToFire, hitsAPlayerWhoStands, walksAtThePlayer, firesLongBursts, cannotBeWaitedOutOfReach]) await test(seeded, notes, eseed);
      await close(seeded);
    }
    await survivesAQuietTakedown(browser);
    await isHeard(browser);
    return notes;
  },
};
