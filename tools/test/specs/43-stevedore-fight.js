const assert = require("assert/strict");
const { openGame } = require("../harness");
const { report } = require("../../analyze");

const viewport = { width: 480, height: 270 };
const DIFFICULTIES = ["standard", "hard", "brutal"];
const BASE = {
  "holdout standard": [
    "ghgghgg p2/1 w3/1,3/2,4/3 a9 e7/4/5 t45/7/140/5/15",
    "ghggghggg p2/1 w3/1,3/2,4/3 a10 e7/4/5 t48/7.35/150/5.25/15.75",
    "ghgghggghgg p2/1 w3/1,3/2,4/3 a10 e7/4/5 t51/7.7/160/5.5/16.5",
    "ghgghgghgghgg p2/1 w3/1,3/2,4/3 a11 e7/4/5 t54/8.05/169/5.75/17.25",
    "ghghgghg p2/1 w3/1,3/2,4/3 a11 e7/4/5 t58/8.4/179/6/18",
    "ghghgghgghgghgghg p2/1 w3/1,3/2,4/3 a12 e7/4/5 t61/8.75/189/6.25/18.75",
    "ghghghgghghghgghghg p2/1 w3/1,3/2,4/3 a12 e7/4/5 t64/9.1/199/6.5/19.5",
    "ghghghgghghghgghghghg p2/1 w3/1,3/2,4/3 a13 e7/4/5 t67/9.45/209/6.75/20.25",
    "ghghghghgghghghgghghghg p2/1 w3/1,3/2,4/3 a13 e7/4/5 t70/9.8/218/7/21",
  ],
  "holdout hard": [
    "ghgghgg p3/2 w4/2,5/3,6/4 a11 e5.5/4/8 t55/8/170/8/22",
    "ghggghggg p3/2 w4/2,5/3,6/4 a12 e5.5/4/8 t59/8.4/182/8.4/23.1",
    "ghgghggghgg p3/2 w4/2,5/3,6/4 a12 e5.5/4/8 t63/8.8/194/8.8/24.2",
    "ghgghgghgghgg p3/2 w4/2,5/3,6/4 a13 e5.5/4/8 t67/9.2/206/9.2/25.3",
    "ghghgghg p3/2 w4/2,5/3,6/4 a13 e5.5/4/8 t70/9.6/218/9.6/26.4",
    "ghghgghgghgghgghg p3/2 w4/2,5/3,6/4 a14 e5.5/4/8 t74/10/230/10/27.5",
    "ghghghgghghghgghghg p3/2 w4/2,5/3,6/4 a14 e5.5/4/8 t78/10.4/241/10.4/28.6",
    "ghghghgghghghgghghghg p3/2 w4/2,5/3,6/4 a15 e5.5/4/8 t82/10.8/253/10.8/29.7",
    "ghghghghgghghghgghghghg p3/2 w4/2,5/3,6/4 a15 e5.5/4/8 t86/11.2/265/11.2/30.8",
  ],
  "holdout brutal": [
    "ghgghgg p4/2 w5/3,6/4,7/5 a13 e4.5/4/12 t60/13/200/10/30",
    "ghggghggg p4/2 w5/3,6/4,7/5 a14 e4.5/4/12 t64/13.65/214/10.5/31.5",
    "ghgghggghgg p4/2 w5/3,6/4,7/5 a14 e4.5/4/12 t68/14.3/228/11/33",
    "ghgghgghgghgg p4/2 w5/3,6/4,7/5 a15 e4.5/4/12 t73/14.95/242/11.5/34.5",
    "ghghgghg p4/2 w5/3,6/4,7/5 a15 e4.5/4/12 t77/15.6/256/12/36",
    "ghghgghgghgghgghg p4/2 w5/3,6/4,7/5 a16 e4.5/4/12 t81/16.25/270/12.5/37.5",
    "ghghghgghghghgghghg p4/2 w5/3,6/4,7/5 a16 e4.5/4/12 t85/16.9/284/13/39",
    "ghghghgghghghgghghghg p4/2 w5/3,6/4,7/5 a17 e4.5/4/12 t89/17.55/298/13.5/40.5",
    "ghghghghgghghghgghghghg p4/2 w5/3,6/4,7/5 a17 e4.5/4/12 t94/18.2/312/14/42",
  ],
  "first-light standard": "p2/1 w3/1,3/2,4/3 a9 e7/4/5 t45/7/140/5/15 | g2,h2 | ghgg,ghghg,ghghghg | ggghggggghgggggg",
  "first-light hard": "p3/2 w4/2,5/3,6/4 a11 e5.5/4/8 t55/8/170/8/22 | g3,h3 | ghghgg,ghghghgg,ghghghghgg | hhhgghgghgghhggg",
  "first-light brutal": "p4/2 w5/3,6/4,7/5 a13 e4.5/4/12 t60/13/200/10/30 | g4,h3 | ghghghgg,ghghghghgg,ghghghghghgg | gggghghhgghhgggg",
  "dry-tanks standard": "p3/1 w3/1,3/2,4/3 a9 e7/4/5 t45/7/140/5/15 | g3,h2 |  | hhghgggggggggggh",
  "dry-tanks hard": "p4/2 w4/2,5/3,6/4 a11 e5.5/4/8 t55/8/170/8/22 | g4,h3 |  | hhghgggggggggggh",
  "dry-tanks brutal": "p5/2 w5/3,6/4,7/5 a13 e4.5/4/12 t60/13/200/10/30 | g5,h3 |  | hhghgggggggggggh",
  "dockworker standard": "p2/1 w3/2,3/3,4/4 a9 e7/4/5 t45/7/140/5/15 | g2,h1,h:shield1 |  | hhghgggggggggggh",
  "dockworker hard": "p3/2 w4/3,5/4,6/5 a11 e5.5/4/8 t55/8/170/8/22 | g3,h1,h:shield2 |  | hhghgggggggggggh",
  "dockworker brutal": "p4/2 w5/4,6/5,7/6 a13 e4.5/4/12 t60/13/200/10/30 | g4,h1,h:shield2 |  | hhghgggggggggggh",
  "kennel-master standard": "p0/2 w0/3,0/4,0/5 a7 e7/4/5 t45/7/140/5/15 | h1,h:shield1 |  | hhhhhhhhhhhhhhhh",
  "kennel-master hard": "p0/4 w0/4,0/6,0/7 a9 e5.5/4/8 t55/8/170/8/22 | h2,h:shield2 |  | hhhhhhhhhhhhhhhh",
  "kennel-master brutal": "p0/4 w0/6,0/7,0/9 a11 e4.5/4/12 t60/13/200/10/30 | h2,h:shield2 |  | hhhhhhhhhhhhhhhh",
  "storm-surge standard": "p2/1 w4/1,4/2,5/3 a10 e7/4/5 t45/7/140/5/15 | g1,g:sniper1,h2 |  | hhghgggggggggggh",
  "storm-surge hard": "p3/2 w5/2,6/3,7/4 a12 e5.5/4/8 t55/8/170/8/22 | g2,g:sniper1,h3 |  | hhghgggggggggggh",
  "storm-surge brutal": "p4/2 w6/3,7/4,8/5 a14 e4.5/4/12 t60/13/200/10/30 | g2,g:sniper2,h3 |  | hhghgggggggggggh",
  "iron-gulls standard": "p3/0 w4/0,5/0,7/0 a11 e7/4/5 t45/7/140/5/15 | g2,g:sniper1 |  | gggggggggggggggg",
  "iron-gulls hard": "p5/0 w6/0,8/0,10/0 a13 e5.5/4/8 t55/8/170/8/22 | g3,g:sniper2 |  | gggggggggggggggg",
  "iron-gulls brutal": "p6/0 w8/0,10/0,12/0 a15 e4.5/4/12 t60/13/200/10/30 | g4,g:sniper2 |  | gggggggggggggggg",
  "saltline-zero standard": "p2/1 w3/1,3/2,4/3 a7 e7/4/7 t50/7.35/154/5.25/15.75 | g1,g:sniper1,h:shield1 |  | ghgghhhhhhgggggg",
  "saltline-zero hard": "p3/2 w4/2,5/3,6/4 a9 e5.5/4/10 t61/8.4/187/8.4/23.1 | g2,g:sniper1,h1,h:shield1 |  | hhhghhhgghhhghhg",
  "saltline-zero brutal": "p4/2 w5/3,6/4,7/5 a11 e4.5/4/14 t66/13.65/220/10.5/31.5 | g3,g:sniper1,h1,h:shield1 |  | ghgghghhhhhhgggh",
  "black-water standard": "p2/1 w3/2,3/3,4/4 a9 e7/4/5 t45/7/140/5/15 | g2,h:mines1,h:shield1 |  | hggggghhhhgggghh",
  "black-water hard": "p3/2 w4/3,5/4,6/5 a11 e5.5/4/8 t55/8/170/8/22 | g3,h1,h:mines1,h:shield1 |  | gggggggggghhghhh",
  "black-water brutal": "p4/2 w5/4,6/5,7/6 a13 e4.5/4/12 t60/13/200/10/30 | g4,h1,h:mines1,h:shield1 |  | gggggggggggghggg",
  "quiet-boarding standard": "p2/1 w4/1,4/2,5/3 a9 e7/4/5 t45/7/140/5/15 | g1,g:sniper1,h2 | ghggg,ghghgg,ghghghgg | hghggghghhhghhhh",
  "quiet-boarding hard": "p3/2 w5/2,6/3,7/4 a11 e5.5/4/8 t55/8/170/8/22 | g2,g:sniper1,h3 | ghghggg,ghghghggg,ghghghghggg | ggghhgghhhgggghh",
  "quiet-boarding brutal": "p4/2 w6/3,7/4,8/5 a13 e4.5/4/12 t60/13/200/10/30 | g2,g:sniper2,h3 | ghghghggg,ghghghghggg,ghghghghghggg | hgghhhhhghghhghg",
  "passenger standard": "p2/1 w3/2,3/3,4/4 a9 e7/4/5 t45/7/140/5/15 | g2,h1,h:shield1 |  | ggghghhhghhgghhg",
  "passenger hard": "p3/2 w4/3,5/4,6/5 a11 e5.5/4/8 t55/8/170/8/22 | g3,h2,h:shield1 |  | hhghgghggggghhhh",
  "passenger brutal": "p4/2 w5/4,6/5,7/6 a13 e4.5/4/12 t60/13/200/10/30 | g4,h2,h:shield1 |  | hhghgghggggghhhh",
  "bad-cargo standard": "p0/2 w0/3,0/4,0/5 a8 e7/4/5 t45/7/140/5/15 | h:mines1,h:shield1 |  | hhhhhhhhhhhhhhhh",
  "bad-cargo hard": "p0/4 w0/4,0/6,0/7 a10 e5.5/4/8 t55/8/170/8/22 | h1,h:mines1,h:shield2 |  | hhhhhhhhhhhhhhhh",
  "bad-cargo brutal": "p0/4 w0/6,0/7,0/9 a12 e4.5/4/12 t60/13/200/10/30 | h1,h:mines1,h:shield2 |  | hhhhhhhhhhhhhhhh",
  "dead-drift standard": "p3/0 w4/0,5/0,7/0 a9 e7/4/5 t45/7/140/5/15 | g2,g:sniper1 |  | gggggggggggggggg",
  "dead-drift hard": "p5/0 w6/0,8/0,10/0 a11 e5.5/4/8 t55/8/170/8/22 | g3,g:sniper2 |  | gggggggggggggggg",
  "dead-drift brutal": "p6/0 w8/0,10/0,12/0 a13 e4.5/4/12 t60/13/200/10/30 | g4,g:sniper2 |  | gggggggggggggggg",
  "sink-the-signal standard": "p2/1 w3/1,3/2,4/3 a7 e7/4/4 t45/7/140/5/15 | g2,h1,h:shield1 |  | hgghhgggghgggggh",
  "sink-the-signal hard": "p3/2 w4/2,5/3,6/4 a9 e5.5/4/7 t55/8/170/8/22 | g3,h2,h:shield1 |  | hgghhgggghgggggh",
  "sink-the-signal brutal": "p4/2 w5/3,6/4,7/5 a11 e4.5/4/11 t60/13/200/10/30 | g4,h2,h:shield1 |  | hgghhgggghgggggh",
};

function seedRandom() {
  const seeded = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = seeded(1);
  __G.rng = seeded(2);
}

function installRecorder() {
  const G = __G;
  const R = {
    counts: (o) => [o.gull || 0, o.hound || 0, ...(o.stevedore ? [o.stevedore] : [])].join("/"),
    types: (list) => list.map((q) => q.type[0]).join(""),
    flow() {
      const f = G.game.flow;
      const tune = G.enemies.TUNE;
      return [
        `p${R.counts(f.patrol)}`,
        `w${f.waves.map(R.counts).join(",")}`,
        `a${f.maxAlive}`,
        `e${f.pursuitEvery}/${f.pursuitMinAlive}/${f.pursuitExtra}`,
        `t${[tune.gull.hp, tune.gull.boltDamage, tune.hound.hp, tune.hound.shotDamage, tune.hound.lungeDamage].map((v) => +v.toFixed(2)).join("/")}`,
      ].join(" ");
    },
    spawned() {
      const out = {};
      for (const e of G.enemies.list) {
        if (!e.alive || e.passive || e.isBoss) continue;
        const key = e.type[0] + (e.variant ? `:${e.variant}` : "");
        out[key] = (out[key] || 0) + 1;
      }
      return Object.entries(out).sort().map(([k, v]) => k + v).join(",");
    },
    waves() {
      const run = G.game.run;
      const out = [];
      for (let i = run.relays.filter((r) => !r.cut).length; i > 0; i--) {
        run.queue.length = 0;
        G.game.debugCut();
        out.push(R.types(run.queue));
      }
      return out.join(",");
    },
    pursuit() {
      const run = G.game.run;
      run.allCut = true;
      run.pursuitLeft = 99;
      let out = "";
      for (let i = 0; i < 16; i++) {
        G.enemies.clear();
        run.queue.length = 0;
        run.pursuitT = 0;
        G.player.invulnerable = true;
        G.game.update(0.01);
        out += R.types(run.queue) || "-";
      }
      run.queue.length = 0;
      run.allCut = false;
      return out;
    },
    holdout() {
      const run = G.game.run;
      G.game.start({ skipIntro: true, mode: "holdout" });
      const out = [];
      for (let wave = 1; wave <= 9; wave++) {
        G.enemies.clear();
        run.queue.length = 0;
        run.waveOn = false;
        run.breakT = 0;
        G.player.invulnerable = true;
        G.game.update(0.01);
        out.push(`${R.types(run.queue)} ${R.flow()}`);
      }
      run.queue.length = 0;
      G.enemies.clear();
      return out;
    },
  };
  window.R = R;
}

async function record(browser, ids) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport });
  await page.evaluate(installRecorder);
  await page.evaluate(seedRandom);
  const table = {};
  for (const difficulty of DIFFICULTIES) {
    await page.evaluate(seedRandom);
    table[`holdout ${difficulty}`] = await page.evaluate((difficulty) => {
      __G.game.setDifficulty(difficulty);
      return R.holdout();
    }, difficulty);
  }
  const known = await page.evaluate(() => SLOperations.OPS.map((o) => o.id));
  assert.deepEqual((ids || []).filter((id) => !known.includes(id)), [], "recorded operations are missing");
  for (const id of ids || known) {
    for (const difficulty of DIFFICULTIES) {
      await page.evaluate(seedRandom);
      table[`${id} ${difficulty}`] = await page.evaluate(
        async ({ id, difficulty }) => {
          __G.game.setDifficulty(difficulty);
          await T.start(id, { quiet: true });
          T.god();
          if (SLOperations.current.id !== id) throw new Error(`${id} did not start, ${SLOperations.current.id} did`);
          const flow = R.flow();
          const patrol = R.spawned();
          SLStealth.settle();
          const waves = R.waves();
          return [flow, patrol, waves, R.pursuit()].join(" | ");
        },
        { id, difficulty },
      );
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  return table;
}

async function keepsOtherOperationsAsTheyWere(browser) {
  const recorded = [...new Set(Object.keys(BASE).map((key) => key.split(" ")[0]))].filter((id) => id !== "holdout");
  const table = await record(browser, recorded);
  for (const [key, was] of Object.entries(BASE)) assert.deepEqual(table[key], was, `${key} is not what it was before Stevedores`);
}

function installIsland() {
  const G = __G;
  const V = G.THREE.Vector3;
  const P = G.player;
  const S = {
    V,
    async walk() {
      await G.game.start({ skipIntro: true, mode: "mission" });
      T.sim(5, 1 / 60);
      T.god();
      S.clear();
    },
    clear() {
      G.enemies.clear();
      typeof SLStevedores !== "undefined" && SLStevedores.reset();
    },
    findSpot() {
      const from = G.level.playerStart.pos;
      let best = null;
      for (let dx = -12; dx <= 24; dx += 2)
        for (let dz = -18; dz <= 18; dz += 2) {
          const x = from.x + dx;
          const z = from.z + dz;
          if (!G.physics.nav.isWalkable(x, z)) continue;
          const y = G.physics.groundHeight(x, z, 6);
          const eye = new V(x, y + 1.6, z);
          for (let a = 0; a < 16 && !best; a++) {
            const yaw = (a / 16) * Math.PI * 2;
            const open = [-0.1, 0, 0.1].every((turn) =>
              [2, 4, 6, 8].every((d) => {
                const tx = x - Math.sin(yaw + turn) * d;
                const tz = z - Math.cos(yaw + turn) * d;
                return (
                  G.physics.nav.isWalkable(tx, tz) &&
                  Math.abs(G.physics.groundHeight(tx, tz, y + 0.8) - y) < 0.25 &&
                  [0.5, 1, 1.6].every((h) => G.physics.lineOfSight(eye, new V(tx, y + h, tz)))
                );
              }),
            );
            open && (best = { x, y, z, yaw });
          }
        }
      return (S.spot = best);
    },
    at(ahead) {
      const { x, y, z, yaw } = S.spot;
      return new V(x - Math.sin(yaw) * ahead, y, z - Math.cos(yaw) * ahead);
    },
    stand() {
      P.pos.set(S.spot.x, S.spot.y, S.spot.z);
      P.hitPos && P.hitPos.copy(P.pos);
      P.vel.set(0, 0, 0);
      P.yaw = S.spot.yaw;
      P.pitch = 0;
      T.sim(1, 1 / 60);
    },
    put(ahead, opts = {}) {
      return G.enemies.spawn("stevedore", S.at(ahead), { yaw: S.spot.yaw, passive: true, ...opts });
    },
    chest: (e) => e.pos.clone().setY(e.pos.y + e.hitY),
    aim(point) {
      const d = point.clone().sub(P.eye);
      P.yaw = Math.atan2(-d.x, -d.z);
      P.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    },
    hold(on) {
      const ev = new MouseEvent(on ? "mousedown" : "mouseup", { button: 0, bubbles: true });
      on ? G.renderer.domElement.dispatchEvent(ev) : dispatchEvent(ev);
    },
    shootWith(id, secs) {
      S.clear();
      S.stand();
      S.hold(false);
      SLArsenal.equip(G, id, "pac4");
      G.weapon.equip("rifle");
      T.sim(90, 1 / 60);
      const e = S.put(6, { passive: false });
      const hp = (e.hp = 5000);
      let stunned = false;
      S.hold(true);
      for (let i = 0; i < secs * 60; i++) {
        S.aim(S.chest(e));
        T.sim(1, 1 / 60);
        stunned ||= !!e.stunned;
      }
      S.hold(false);
      T.sim(120, 1 / 60);
      return { hurt: e.hp < hp, stunned };
    },
    cutFakeRelay() {
      const run = G.game.run;
      run.relays.push({ id: "test", short: "T", cut: false, t: 0, o: { pos: S.at(3), label: "Test" } });
      run.queue.length = 0;
      G.game.debugCut();
    },
  };
  window.S = S;
}

async function island(browser) {
  const opened = await openGame(browser, { params: { walk: "island" }, viewport });
  await opened.page.evaluate(installIsland);
  await opened.page.evaluate(async () => {
    await S.walk();
    S.findSpot();
    S.stand();
  });
  return opened;
}

async function holdsEightAtOnce(browser, notes) {
  const { page, errors } = await island(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const nine = () => Array.from({ length: 9 }, (_, i) => S.put(3 + i * 0.5));
    const first = nine();
    const spawned = first.map((e) => !!e);
    const out = {
      kinds: G.enemies.kinds,
      spawned,
      type: first[0]?.type,
      role: first[0]?.role,
      alive: G.enemies.aliveCount(),
    };
    S.clear();
    out.afterClear = nine().filter(Boolean).length;
    S.clear();
    if (!out.spawned[0]) return out;
    const down = Array.from({ length: 4 }, (_, i) => S.put(3 + i));
    down.forEach((e) => e.damage(1e4, S.chest(e), new S.V(0, 0, -1), "body"));
    const hounds = Array.from({ length: 9 }, () => G.enemies.spawn("hound", S.at(5), { passive: true }));
    out.hounds = hounds.map((e) => e && e.type);
    out.recycled = Array.from({ length: 5 }, () => S.put(4)).map((e) => e && e.type);
    return out;
  });
  assert.deepEqual(got.spawned, [...Array(8).fill(true), false], "the pool does not hold exactly eight");
  assert.deepEqual(got.kinds, { gull: { ground: false }, hound: { ground: true }, stevedore: { ground: true } });
  assert.deepEqual([got.type, got.role, got.alive, got.afterClear], ["stevedore", "rifleman", 8, 8]);
  assert.deepEqual(got.hounds, [...Array(8).fill("hound"), null], "a Hound spawn took a fallen Stevedore");
  assert.deepEqual(got.recycled, Array(5).fill("stevedore"), "a fallen Stevedore is not reused for a new one");
  assert.deepEqual(errors, []);
  notes.push("eight in play, a ninth is refused, clear frees all eight");
  await page.close();
}

async function standsTakesDamageAndDies(browser, notes) {
  const { page, errors } = await island(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const V = S.V;
    S.clear();
    S.stand();
    const killed = [];
    const off = G.events.on("enemy:killed", (ev) => killed.push(ev.type));
    const e = S.put(6, { passive: false });
    const start = e.pos.clone();
    T.sim(120, 1 / 60);
    const out = { moved: +e.pos.distanceTo(start).toFixed(2), height: +(e.pos.y - S.spot.y).toFixed(2) };
    const ahead = S.chest(e).sub(G.player.eye).normalize();
    let hp = e.hp;
    G.combat.playerShot(G.player.eye.clone(), ahead, { damage: 10 });
    out.shot = hp - e.hp;
    hp = e.hp;
    G.combat.explode(S.at(6.5), 4, 40);
    out.blast = e.hp < hp;
    out.stun = G.enemies.stun(e, 1);
    out.stunned = !!e.stunned;
    T.sim(90, 1 / 60);
    out.recovered = !e.stunned && e.alive;
    e.damage(1e4, S.chest(e), ahead, "body");
    out.dead = [e.alive, e.active, G.enemies.aliveCount()];
    T.sim(120, 1 / 60);
    out.killed = killed.slice();
    const near = S.put(1.4, { passive: false, yaw: S.spot.yaw });
    near.hp = 500;
    T.sim(2, 1 / 60);
    const front = G.combat.playerMelee(G.player.eye.clone(), ahead.clone().setY(0).normalize(), { damage: 75 });
    out.front = front && [front.enemy === near, !!front.takedown, 500 - near.hp];
    S.clear();
    const back = S.put(1.4, { passive: false, yaw: S.spot.yaw + Math.PI });
    back.hp = 500;
    T.sim(2, 1 / 60);
    const behind = G.combat.playerMelee(G.player.eye.clone(), ahead.clone().setY(0).normalize(), { damage: 75 });
    out.behind = behind && [!!behind.takedown, back.alive];
    S.clear();
    const fragged = S.put(8, { passive: false });
    hp = fragged.hp;
    G.combat.explode(S.at(8.5), 5, 120, "frag");
    out.frag = fragged.hp < hp;
    typeof off === "function" && off();
    return out;
  });
  assert.ok(got.moved < 0.05 && Math.abs(got.height) < 0.3, `it does not stand: ${JSON.stringify(got)}`);
  assert.equal(got.shot, 10, "a shot does not hurt it");
  assert.ok(got.blast && got.frag, "an explosion does not hurt it");
  assert.deepEqual([got.stun, got.stunned, got.recovered], [true, true, true], "the stun does not work on it");
  assert.deepEqual(got.dead, [false, true, 0]);
  assert.deepEqual(got.killed, ["stevedore"]);
  assert.deepEqual(got.front, [true, false, 75], "melee from the front");
  assert.deepEqual(got.behind, [true, false], "no takedown from behind");
  const guns = await page.evaluate(() => ({ hp1: S.shootWith("hp1", 0.2), gl4: S.shootWith("gl4", 0.2), ac2: S.shootWith("ac2", 2) }));
  assert.ok(guns.hp1.hurt, "the harpoon does not hurt it");
  assert.ok(guns.gl4.hurt, "the launcher does not hurt it");
  assert.ok(guns.ac2.hurt && guns.ac2.stunned, `the arc coil does not hurt and stun it: ${JSON.stringify(guns.ac2)}`);
  assert.deepEqual(errors, []);
  notes.push("stands, is shot, blown up, stunned, knifed and killed; harpoon, launcher and arc coil hit it");
  await page.close();
}

async function wavesCanHoldThem(browser, notes) {
  const { page, errors } = await island(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const op = SLOperations.current;
    const mods = op.mods;
    op.mods = { waveAdd: { stevedore: 2 } };
    G.game.setDifficulty("hard");
    const flow = G.game.flow;
    const wave = { ...flow.waves[0] };
    S.cutFakeRelay();
    const run = G.game.run;
    const ground = G.level.enemySpawns.filter((s) => s.type === "ground");
    const queued = run.queue.map((q) => ({
      type: q.type,
      off: +Math.min(...ground.map((s) => Math.hypot(s.pos.x - q.pos.x, s.pos.z - q.pos.z))).toFixed(2),
    }));
    T.sim(200, 0.1);
    const up = G.enemies.list.filter((e) => e.alive && e.type === "stevedore");
    const out = { wave, queued, up: up.map((e) => e.role), onLand: up.every((e) => Math.abs(e.pos.y - G.physics.groundHeight(e.pos.x, e.pos.z, e.pos.y + 1)) < 0.5) };
    const tally = (mods2, key) => {
      op.mods = mods2;
      G.game.setDifficulty("hard");
      return { ...(key === "patrol" ? flow.patrol : flow.waves[0]) };
    };
    out.only = tally({ only: "stevedore" }, "waves");
    out.onlyHound = tally({ only: "hound", waveAdd: { stevedore: 2 } }, "waves");
    out.onlyGull = tally({ only: "gull", waveAdd: { stevedore: 2 } }, "waves");
    out.patrol = tally({ patrol: { gull: 0, hound: 0, stevedore: 3 } }, "patrol");
    const draws = (mods2) => {
      op.mods = mods2;
      return Array.from({ length: 100 }, (_, i) => SLOperations.pursuitKind((i + 0.5) / 100)).reduce((a, k) => ((a[k] = (a[k] || 0) + 1), a), {});
    };
    out.mix = draws({ mix: { gull: 1, hound: 1, stevedore: 2 } });
    out.onlyDraw = draws({ only: "stevedore" });
    out.share = draws({ gullShare: 0.3 });
    out.plain = draws({});
    out.noShares = draws({ mix: {} });
    out.zeroShares = draws({ mix: { gull: 0, hound: 0 }, gullShare: 0.3 });
    S.clear();
    op.mods = { patrol: { stevedore: 2 } };
    G.game.run.queue.length = 0;
    G.game.start({ skipIntro: true, mode: "mission" });
    out.patrolling = G.enemies.list.filter((e) => e.type === "stevedore" && e.alive).length;
    S.clear();
    op.mods = { only: "stevedore" };
    G.game.start({ skipIntro: true, mode: "mission" });
    G.game.run.queue.length = 0;
    G.game.reinforce({ stevedore: 2 });
    out.reinforced = G.game.run.queue.map((q) => q.type);
    op.mods = mods;
    return out;
  });
  assert.equal(got.wave.stevedore, 2);
  const mine = got.queued.filter((q) => q.type === "stevedore");
  assert.equal(mine.length, 2, `the wave holds ${JSON.stringify(got.queued)}`);
  assert.ok(mine.every((q) => q.off <= 1.7), `not on ground spawns: ${JSON.stringify(mine)}`);
  assert.equal(got.up.length, 2);
  assert.ok(got.onLand, "they did not spawn on the ground");
  assert.deepEqual(got.only, { gull: 0, hound: 0, stevedore: 2 + 2 }, "only: stevedore");
  assert.deepEqual(got.onlyHound, { gull: 0, hound: 2 + 2 + 2, stevedore: 0 }, "only: hound");
  assert.deepEqual(got.onlyGull, { gull: 4 + 2 + 2, hound: 0, stevedore: 0 }, "only: gull");
  assert.deepEqual(got.patrol, { gull: 3, hound: 2, stevedore: 3 });
  assert.deepEqual(got.mix, { gull: 25, hound: 25, stevedore: 50 });
  assert.deepEqual(got.onlyDraw, { stevedore: 100 });
  assert.deepEqual(got.share, { gull: 30, hound: 70 });
  assert.deepEqual(got.plain, { gull: 60, hound: 40 });
  assert.deepEqual(got.noShares, got.plain, "an empty mix");
  assert.deepEqual(got.zeroShares, got.share, "a mix that adds up to nothing");
  assert.equal(got.patrolling, 2);
  assert.deepEqual(got.reinforced, ["stevedore", "stevedore"]);
  assert.deepEqual(errors, []);
  notes.push("waves, patrols, pursuit and reinforcements can hold Stevedores, on ground spawns");
  await page.close();
}

async function givesOutRoles(browser) {
  const { page, errors } = await island(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const op = SLOperations.current;
    const mods = op.mods;
    const spawn = (k) => Array.from({ length: k }, () => G.game.spawnFar("stevedore").role);
    S.clear();
    const out = { unspawned: Array.from({ length: 8 }, () => SLStevedores.assignRole({}).role) };
    out.inPlay = spawn(8);
    G.enemies.list.filter((e) => e.role !== "mechanic").forEach((e) => G.enemies.debug.ctx.retire(e));
    out.second = spawn(7);
    S.clear();
    op.mods = { roles: { mechanic: 2, foreman: 0 } };
    out.custom = Array.from({ length: 4 }, () => {
      const e = G.game.spawnFar("stevedore");
      const { role } = e;
      role === "mechanic" && G.enemies.debug.ctx.retire(e);
      return role;
    });
    op.mods = mods;
    S.clear();
    out.before = spawn(2);
    for (let i = 0; i < 6; i++) G.enemies.spawn("stevedore", G.player.pos.clone(), { role: "rifleman" });
    out.refused = Array.from({ length: 6 }, () => G.game.spawnFar("stevedore"));
    G.enemies.clear();
    out.after = spawn(2);
    S.clear();
    out.asked = SLStevedores.assignRole({ role: "foreman" }).role;
    op.mods = mods;
    return out;
  });
  const [r, m, f] = ["rifleman", "mechanic", "foreman"];
  assert.deepEqual(got.unspawned, Array(8).fill(r), "a role was used up without a spawn");
  assert.deepEqual(got.inPlay, [r, r, r, m, r, r, r, f]);
  assert.ok(!got.second.includes(m), `a second Mechanic while one is alive: ${got.second}`);
  assert.deepEqual(got.custom, [r, m, r, m]);
  assert.equal(got.asked, f);
  assert.deepEqual(got.before, [r, r]);
  assert.deepEqual(got.refused, Array(6).fill(null), "the full pool took another one");
  assert.deepEqual(got.after, [r, m], "refused spawns moved the order on");
  assert.deepEqual(errors, []);
  await page.close();
}

async function scalesLikeHounds(browser, notes) {
  const { page, errors } = await island(browser);
  const got = await page.evaluate((difficulties) => {
    const G = __G;
    const op = SLOperations.current;
    const mods = op.mods;
    const read = () => {
      const t = G.enemies.TUNE;
      const roles = {};
      for (const role of ["rifleman", "mechanic", "foreman"]) {
        S.clear();
        const e = S.put(4, { role });
        roles[role] = { hp: e.hp, damage: t.stevedore[role].damage };
      }
      return { hound: { hp: t.hound.hp, damage: t.hound.shotDamage }, roles };
    };
    const out = [];
    for (const difficulty of difficulties)
      for (const m of [{}, { hpMul: 1.5, dmgMul: 2 }, {}]) {
        op.mods = m;
        G.game.setDifficulty(difficulty);
        out.push({ difficulty, m, ...read() });
      }
    op.mods = mods;
    return out;
  }, DIFFICULTIES);
  const base = { rifleman: { hp: 100, damage: 5 }, mechanic: { hp: 80, damage: 0 }, foreman: { hp: 320, damage: 6 } };
  for (const { difficulty, m, hound, roles } of got)
    for (const [role, { hp, damage }] of Object.entries(base)) {
      const label = `${difficulty} ${JSON.stringify(m)} ${role}`;
      assert.ok(Math.abs(roles[role].hp - (hp * hound.hp) / 140) <= 1, `${label} health ${roles[role].hp}, Hound ${hound.hp}`);
      assert.ok(Math.abs(roles[role].damage - (damage * hound.damage) / 5) < 1e-9, `${label} damage ${roles[role].damage}`);
    }
  assert.deepEqual(got[0].roles.foreman, { hp: 320, damage: 6 }, "standard is not the written numbers");
  assert.deepEqual(errors, []);
  notes.push("health and damage follow the Hounds on every difficulty and operation");
  await page.close();
}

async function takesTurns(browser) {
  const { page, errors } = await island(browser);
  const got = await page.evaluate(() => {
    const ctx = __G.enemies.debug.ctx;
    const ask = (type) => ctx.requestToken({ type });
    const blocked = (attacker, asker) => {
      for (const k of Object.keys(ctx.wantT)) ctx.wantT[k] = -999;
      __G.enemies.clear();
      ctx.lastType = attacker;
      ctx.t += 100;
      ctx.tokenT = ctx.t - 1.4;
      ctx.wantT[asker] = ctx.t - 0.3;
      const mine = ask(attacker);
      const theirs = ask(asker);
      return [mine, theirs];
    };
    const pairs = [["gull", "hound"], ["hound", "stevedore"], ["stevedore", "gull"], ["gull", "stevedore"]];
    return { kinds: Object.keys(ctx.wantT), blocked: pairs.map(([a, b]) => blocked(a, b)) };
  });
  assert.deepEqual(got.kinds, ["gull", "hound", "stevedore"]);
  assert.deepEqual(got.blocked, Array(4).fill([false, true]), "a kind that waited does not go first");
  assert.deepEqual(errors, []);
  await page.close();
}

async function hidesAndHunts(browser, notes) {
  const { page, errors } = await openGame(browser, { viewport });
  const got = await page.evaluate(async () => {
    const G = __G;
    const V = G.THREE.Vector3;
    await T.start("first-light", { quiet: true });
    T.god();
    const op = SLOperations.current;
    const mods = op.mods;
    const out = {};
    op.mods = { only: "stevedore" };
    out.extra = ["gull", "hound", "stevedore"].map((k) => SLStealth.extra(k));
    op.mods = mods;
    out.plainExtra = ["gull", "hound", "stevedore"].map((k) => SLStealth.extra(k));
    G.enemies.clear();
    const at = G.level.playerStart.pos;
    const spot = G.physics.nav.randomPoint(at, 20);
    const e = G.enemies.spawn("stevedore", new V(spot.x, spot.y, spot.z), { state: "patrol" });
    out.senses = !!SLStealth.sense(e, 10);
    SLStealth.spotted(e);
    out.reporting = SLStealth.reporting;
    e.damage(1e4, e.pos.clone(), new V(0, 0, -1), "body");
    out.cut = SLStealth.reporting;
    G.enemies.clear();
    const dead = G.enemies.spawn("stevedore", new V(spot.x, spot.y, spot.z), { state: "patrol" });
    const finder = G.enemies.spawn("hound", new V(spot.x, spot.y, spot.z + 4), { state: "patrol", yaw: Math.PI });
    finder.sensor.set(spot.x, spot.y + 1, spot.z + 4);
    finder.fwd.set(0, 0, -1);
    dead.damage(1e4, dead.pos.clone(), new V(0, 0, -1), "body");
    const sight = G.physics.lineOfSight;
    G.physics.lineOfSight = () => true;
    SLStealth.update(0.4);
    G.physics.lineOfSight = sight;
    out.found = [finder.mode, SLStealth.reporting];
    G.enemies.clear();
    SLStealth.begin(true);
    const walker = G.enemies.spawn("stevedore", new V(at.x + 2, at.y, at.z), { state: "patrol" });
    G.player.vel.set(3, 0, 0);
    G.player.crouching = false;
    SLStealth.update(0.5);
    out.heard = walker.mode;
    G.player.vel.set(0, 0, 0);
    op.mods = { only: "stevedore" };
    G.game.run.queue.length = 0;
    SLStealth.raise("shot");
    out.response = G.game.run.queue.map((q) => q.type);
    op.mods = mods;
    const kills = SLStats.current ? SLStats.current.kills : null;
    out.stat = kills && kills.stevedore;
    const prey = G.enemies.spawn("stevedore", new V(spot.x, spot.y, spot.z), { passive: true });
    G.events.emit("weapon:trigger", { gun: "pac9", ads: false });
    G.events.emit("player:hitEnemy", { enemy: prey, part: "body", killed: true, dist: 5, damage: 10, shot: { id: 1, gun: "pac9", ads: false } });
    G.events.emit("weapon:melee", {});
    SLStats.finish("complete", { time: 1 });
    SLStats.open();
    const table = document.querySelector(".sl-stats-t");
    const width = (row) => [...row.cells].reduce((sum, cell) => sum + cell.colSpan, 0);
    out.columns = [...table.rows].map(width);
    out.heading = table.rows[0].cells[table.rows[0].cells.length - 1].textContent;
    SLStats.close();
    return out;
  });
  assert.deepEqual(got.extra, [0, 0, 1]);
  assert.deepEqual(got.plainExtra, [0, 1, 0]);
  assert.deepEqual([got.senses, got.reporting, got.cut], [true, 1, 0], "quiet kills and sighting reports");
  assert.deepEqual(got.found, ["investigate", 1], "a fallen Stevedore is not found");
  assert.equal(got.heard, "investigate", "it does not hear footsteps");
  assert.deepEqual(got.response, ["stevedore", "stevedore", "stevedore"]);
  assert.equal(got.stat, 2, "their kills are not counted");
  assert.equal(got.heading, "Stevedore");
  assert.ok(got.columns.length >= 3 && got.columns.every((k) => k === got.columns[0]), `the gun table is crooked: ${got.columns}`);
  assert.deepEqual(errors, []);
  notes.push("stealth sees, hears and finds them like Hounds");
  await page.close();
}

function reportsThem(notes) {
  const gun = { shots: 10, hits: 5, weak: 0, kills: 2, stk: { stevedore: [4, 6] }, ttk: { stevedore: [1.5, 2.5] } };
  const text = report([{ op: "x", result: "complete", time: 60, guns: { pac9: gun } }]);
  const lines = text.split("\n");
  const cells = (start) => (lines.find((line) => line.trim().startsWith(start)) || "").trim().split(/\s{2,}/);
  const head = cells("Gun ");
  const row = cells("pac9");
  const under = (name) => row[head.indexOf(name)];
  assert.deepEqual([under("Stevedore stk"), under("Stevedore ttk")], ["5", "2"], text);
  assert.match(text, /Reference HP: standard gull 45 \/ hound 140 \/ stevedore 100, hard .* stevedore 121, brutal .* stevedore 143/);
  notes.push("the balance report counts them");
}

module.exports = {
  name: "stevedore-fight",
  record,
  async run(browser) {
    const notes = [];
    reportsThem(notes);
    await holdsEightAtOnce(browser, notes);
    await standsTakesDamageAndDies(browser, notes);
    await wavesCanHoldThem(browser, notes);
    await givesOutRoles(browser);
    await scalesLikeHounds(browser, notes);
    await takesTurns(browser);
    await hidesAndHunts(browser, notes);
    await keepsOtherOperationsAsTheyWere(browser);
    notes.push("every operation and Holdout wave is as it was");
    return notes;
  },
};
