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

async function island(browser, params = {}) {
  const opened = await openGame(browser, { params: { walk: "island", step: "1", ...params }, viewport });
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
    const e = S.put(6);
    const start = e.pos.clone();
    T.sim(120, 1 / 60);
    const out = { moved: +e.pos.distanceTo(start).toFixed(2), height: +(e.pos.y - S.spot.y).toFixed(2) };
    e.passive = false;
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
        roles[role] = { hp: e.hp, damage: t.stevedore[role].shotDamage, punch: t.stevedore[role].punch };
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
  const base = { rifleman: { hp: 100, damage: 5 }, mechanic: { hp: 80, damage: 0 }, foreman: { hp: 320, damage: 4 } };
  for (const { difficulty, m, hound, roles } of got)
    for (const [role, { hp, damage }] of Object.entries(base)) {
      const label = `${difficulty} ${JSON.stringify(m)} ${role}`;
      assert.ok(Math.abs(roles[role].hp - (hp * hound.hp) / 140) <= 1, `${label} health ${roles[role].hp}, Hound ${hound.hp}`);
      assert.ok(Math.abs(roles[role].damage - (damage * hound.damage) / 5) < 1e-9, `${label} damage ${roles[role].damage}`);
      role === "rifleman" && assert.ok(Math.abs(roles[role].punch - (12 * hound.damage) / 5) < 1e-9, `${label} punch ${roles[role].punch}`);
    }
  assert.deepEqual([got[0].roles.foreman.hp, got[0].roles.foreman.damage], [320, 4], "standard is not the written numbers");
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
    const fallen = G.enemies.spawn("stevedore", new V(spot.x, spot.y, spot.z), { state: "patrol" });
    const mate = G.enemies.spawn("stevedore", new V(spot.x, spot.y, spot.z + 4), { state: "patrol", yaw: Math.PI });
    fallen.damage(1e4, fallen.pos.clone(), new V(0, 0, -1), "body");
    mate.sensor.set(spot.x, spot.y + 1, spot.z + 4);
    mate.fwd.set(0, 0, -1);
    G.physics.lineOfSight = () => true;
    SLStealth.update(0.4);
    G.physics.lineOfSight = sight;
    out.foundByMate = mate.mode;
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
    out.stat = kills && ["rifleman", "mechanic", "foreman"].reduce((sum, role) => sum + (kills[role] || 0), 0);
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
  assert.equal(got.foundByMate, "investigate", "another Stevedore does not find the body");
  assert.equal(got.heard, "investigate", "it does not hear footsteps");
  assert.deepEqual(got.response, ["stevedore", "stevedore", "stevedore"]);
  assert.equal(got.stat, 3, "their kills are not counted");
  assert.equal(got.heading, "Rifleman");
  assert.ok(got.columns.length >= 3 && got.columns.every((k) => k === got.columns[0]), `the gun table is crooked: ${got.columns}`);
  assert.deepEqual(errors, []);
  notes.push("stealth sees, hears and finds them like Hounds");
  await page.close();
}

function reportsThem(notes) {
  const gun = { shots: 10, hits: 5, weak: 0, kills: 2, stk: { rifleman: [4, 6], foreman: [9, 11] }, ttk: { rifleman: [1.5, 2.5], foreman: [3, 5] } };
  const text = report([{ op: "x", result: "complete", time: 60, guns: { pac9: gun } }]);
  const lines = text.split("\n");
  const cells = (start) => (lines.find((line) => line.trim().startsWith(start)) || "").trim().split(/\s{2,}/);
  const head = cells("Gun ");
  const row = cells("pac9");
  const under = (name) => row[head.indexOf(name)];
  assert.deepEqual([under("Rifleman stk"), under("Foreman stk"), under("Rifleman ttk"), under("Foreman ttk")], ["5", "10", "2", "4"], text);
  assert.match(text, /Reference HP: standard gull 45 \/ hound 140 \/ rifleman 100 \/ foreman 320, hard .* rifleman 121 \/ foreman 389, brutal .* rifleman 143 \/ foreman 457/);
  const old = { ...gun, stk: { stevedore: [4, 6] }, ttk: { stevedore: [1.5, 2.5] } };
  assert.match(report([{ op: "x", result: "complete", time: 60, guns: { pac9: old } }]), /pac9/);
  notes.push("the balance report counts them");
}

function installFight() {
  const G = __G;
  const V = S.V;
  const P = G.player;
  S.dt = 1 / 30;
  S.log = [];
  for (const name of ["enemy:telegraph", "enemy:fire", "enemy:melee", "enemy:part", "enemy:step", "player:hit"])
    G.events.on(name, (ev) => S.log.push({ name, t: G.time.t, id: ev.enemy && ev.enemy.id, type: ev.type, melee: !!ev.melee, time: ev.time, part: ev.part, amount: ev.amount, src: ev.src }));
  S.run = (seconds, each) => {
    for (let i = 0; i < seconds / S.dt; i++) {
      T.sim(1, S.dt);
      if (each && each(i) === true) return true;
    }
    return false;
  };
  S.ground = (x, z) => new V(x, G.physics.groundHeight(x, z, 2), z);
  S.begin = (x, z, y) => {
    S.clear();
    T.place(x, y ?? G.physics.groundHeight(x, z, 6), z);
    T.god();
    S.run(0.2);
    S.log.length = 0;
  };
  S.rifle = (x, z, more = {}) => G.enemies.spawn("stevedore", S.ground(x, z), { state: "alert", target: P.pos, yaw: Math.atan2(P.pos.x - x, P.pos.z - z), ...more });
  S.eight = () => Array.from({ length: 8 }, (_, i) => S.rifle(-30 + i * 4, i % 2 ? -5 : 5));
  S.seen = (e) => G.physics.lineOfSight(P.eye, e.pos.clone().setY(e.pos.y + 0.9));
  S.firing = (e) => e.es === "warn" || e.es === "burst";
  S.engage = (e, seconds = 6) => S.run(seconds, () => e.mode === "engage");
}

let battlefield = null;

async function fight(browser) {
  if (!battlefield) {
    battlefield = await island(browser);
    await battlefield.page.evaluate(installFight);
  }
  return battlefield;
}

async function firesFromCoverInTurns(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    S.begin(-13, -20);
    P.invulnerable = false;
    const robots = S.eight();
    const out = { most: 0, tokens: 0, still: 0, hidden: 0, closest: Infinity };
    S.run(60, (i) => {
      P.health = P.maxHealth;
      out.most = Math.max(out.most, robots.filter(S.firing).length);
      out.tokens = Math.max(out.tokens, G.enemies.debug.ctx.tokens);
      if (i % 6) return;
      for (const e of robots) {
        if (!S.firing(e) && e.speed < 0.15 && e.mode === "engage") {
          out.still++;
          S.seen(e) || out.hidden++;
        }
        for (const other of robots) if (other.id > e.id) out.closest = Math.min(out.closest, Math.hypot(e.pos.x - other.pos.x, e.pos.z - other.pos.z));
      }
    });
    out.log = S.log.filter((l) => l.name !== "enemy:step");
    return out;
  });
  const delays = [];
  const loose = [];
  for (const id of new Set(got.log.filter((l) => l.id).map((l) => l.id))) {
    let warned = null;
    let last = -Infinity;
    let shots = 0;
    for (const l of got.log.filter((l) => l.id === id)) {
      if (l.name === "enemy:telegraph") [warned, shots] = [l.t, 0];
      if (l.name !== "enemy:fire") continue;
      if (warned !== null) delays.push(l.t - warned);
      else if (l.t - last > 0.2 || shots >= 3) loose.push(`${id} at ${l.t.toFixed(2)}`);
      [warned, last] = [null, l.t];
      shots++;
    }
  }
  assert.ok(delays.length >= 15, `only ${delays.length} bursts in a minute`);
  assert.deepEqual(loose, [], "shots without a warning, or bursts longer than 3");
  assert.ok(Math.min(...delays) >= 0.45 && Math.max(...delays) <= 0.6, `warnings from ${Math.min(...delays)} to ${Math.max(...delays)} s`);
  assert.ok(got.most >= 1 && got.most <= 3 && got.tokens <= 3, `${got.most} fire at once, ${got.tokens} turns out`);
  const share = got.hidden / got.still;
  assert.ok(got.still > 200 && share >= 0.8, `behind cover ${Math.round(share * 100)}% of ${got.still} still moments`);
  assert.ok(got.closest >= 0.5, `two stand ${got.closest.toFixed(2)} m apart`);
  const hits = got.log.filter((l) => l.name === "player:hit" && l.src === "stevedore");
  assert.ok(hits.length >= 3 && hits.every((l) => l.amount === 5), `hits on the player: ${hits.map((l) => l.amount)}`);
  assert.deepEqual(errors, []);
  notes.push(`${delays.length} bursts in 60 s, each ${Math.min(...delays).toFixed(2)}-${Math.max(...delays).toFixed(2)} s after its warning, at most ${got.most} at once, ${hits.length} hits, behind cover ${Math.round(share * 100)}% of still moments, closest pair ${got.closest.toFixed(2)} m`);
}

async function oneFlanks(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    S.begin(-13, -20);
    const robots = [1, 2, 3, 4].map((i) => S.rifle(-22 + i * 4, 2));
    const started = G.time.t;
    const way = (e) => Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
    const off = (flanker) => {
      const others = robots.filter((e) => e !== flanker && e.alive);
      const mean = Math.atan2(others.reduce((s, e) => s + Math.sin(way(e)), 0), others.reduce((s, e) => s + Math.cos(way(e)), 0));
      const d = way(flanker) - mean;
      return (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180) / Math.PI;
    };
    const out = { after: null, angle: 0 };
    S.run(30, () => {
      const flanker = SLStevedores.flanker;
      if (!flanker) return;
      out.after ??= G.time.t - started;
      if (flanker.speed < 0.2) out.angle = Math.max(out.angle, off(flanker));
      return out.angle >= 70;
    });
    T.place(P.pos.x + 5, P.pos.y, P.pos.z);
    T.god();
    S.run(0.2);
    out.moved = SLStevedores.flanker;
    S.begin(-13, -20);
    const alone = S.rifle(-13, -8);
    S.engage(alone);
    let post = alone.post.clone();
    out.changes = 0;
    S.run(30, () => {
      if (!alone.hasPost || alone.post.distanceTo(post) < 1) return;
      post = alone.post.clone();
      out.changes++;
    });
    return out;
  });
  assert.ok(got.after >= 6 && got.after <= 9, `a flank starts after ${got.after} s`);
  assert.ok(got.angle >= 70, `it got ${Math.round(got.angle)} degrees off`);
  assert.equal(got.moved, null, "a player who moved is still being flanked");
  assert.ok(got.changes <= 4, `a lone one changed its point ${got.changes} times in 30 s`);
  assert.deepEqual(errors, []);
  notes.push(`after ${got.after.toFixed(1)} s without moving, one reaches a point ${Math.round(got.angle)} degrees off`);
}

async function losesArmsAndLegs(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const V = S.V;
    const P = G.player;
    S.begin(-13, -20);
    const e = S.rifle(-13, -8);
    S.engage(e);
    const hurt = (amount, part) => e.damage(amount, e.pos.clone(), new V(0, 0, -1), part);
    hurt(39, "arm");
    const out = { early: !!e.armOff };
    hurt(1, "arm");
    out.off = !!e.armOff;
    S.run(0.2);
    S.log.length = 0;
    P.invulnerable = false;
    S.run(20, () => {
      if (!S.log.some((l) => l.name === "player:hit")) P.health = P.maxHealth;
      return S.log.some((l) => l.name === "player:hit");
    });
    out.log = S.log.filter((l) => l.name !== "enemy:step");
    out.broke = out.log.filter((l) => l.name === "enemy:part").length;
    const speed = (legHurt) => {
      S.begin(30, 30);
      const r = G.enemies.spawn("stevedore", S.ground(-28, -18), { state: "alert", target: S.ground(-2, -18), yaw: Math.PI / 2 });
      legHurt && r.damage(45, r.pos.clone(), new V(0, 0, -1), "leg");
      let most = 0;
      S.run(4, () => void (most = Math.max(most, r.speed)));
      return { most, broke: !!r.legOff, parts: S.log.filter((l) => l.name === "enemy:part").map((l) => l.part) };
    };
    out.sound = speed(false);
    out.limp = speed(true);
    return out;
  });
  assert.deepEqual([got.early, got.off, got.broke], [false, true, 0]);
  const warned = got.log.find((l) => l.name === "enemy:telegraph" && l.melee);
  const hit = got.log.find((l) => l.name === "player:hit");
  assert.ok(warned && hit, `no punch: ${JSON.stringify(got.log)}`);
  assert.deepEqual([hit.amount, hit.src, got.log.filter((l) => l.name === "enemy:fire").length], [12, "stevedore", 0]);
  assert.ok(hit.t - warned.t >= 0.4 && hit.t - warned.t <= 0.55, `the punch lands ${hit.t - warned.t} s after its warning`);
  assert.ok(got.sound.most > 3.8 && !got.sound.broke, `a sound one runs at ${got.sound.most}`);
  assert.ok(got.limp.broke && got.limp.most < got.sound.most * 0.55, `a lame one runs at ${got.limp.most}`);
  assert.deepEqual(got.limp.parts, ["leg"]);
  assert.deepEqual(errors, []);
  notes.push(`without a gun it punches for 12, ${(hit.t - warned.t).toFixed(2)} s after the warning; lame it runs at ${got.limp.most.toFixed(1)} instead of ${got.sound.most.toFixed(1)}`);
}

async function stopsForSmokeAndStun(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const ctx = G.enemies.debug.ctx;
    S.begin(-13, -20);
    const e = S.rifle(-13, -8);
    const shots = () => S.log.filter((l) => l.name === "enemy:fire").length;
    const out = {};
    const interrupt = (name, state, act, undo) => {
      out[`${name} reached`] = S.run(25, () => e.es === state);
      const before = shots();
      const held = [e.hasToken, ctx.tokens];
      act();
      S.run(0.3);
      const after = [e.hasToken, ctx.tokens, e.es === "warn" || e.es === "burst"];
      S.run(1.5);
      out[name] = { held, after, shots: shots() - before };
      undo();
    };
    const blocks = SLThrow.blocks;
    interrupt("smoke", "warn", () => (SLThrow.blocks = () => true), () => (SLThrow.blocks = blocks));
    interrupt("stun", "burst", () => G.enemies.stun(e, 2), () => {});
    out.again = S.run(25, () => e.es === "burst");
    return out;
  });
  for (const name of ["smoke", "stun"]) {
    assert.ok(got[`${name} reached`], `it never fired before the ${name}`);
    assert.deepEqual(got[name], { held: [true, 1], after: [false, 0, false], shots: 0 }, name);
  }
  assert.ok(got.again, "it never fires again");
  assert.deepEqual(errors, []);
  notes.push("smoke and a stun end the burst and give the turn back");
}

async function diesQuietlyOnlyUnaware(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { step: "1" }, viewport });
  await page.evaluate(installIsland);
  await page.evaluate(installFight);
  const got = await page.evaluate(async () => {
    const G = __G;
    const P = G.player;
    await T.start("first-light", { quiet: true });
    T.sim(5, 1 / 60);
    T.god();
    S.clear();
    S.findSpot();
    SLArsenal.equip(G, "pac9", "pac4");
    G.weapon.equip("pistol");
    const parts = [];
    G.events.on("enemy:hit", (ev) => parts.push(ev.part));
    const make = (aware, ahead, back) => {
      S.clear();
      SLStealth.begin(true);
      S.stand();
      S.run(2);
      const toPlayer = S.spot.yaw;
      const e = S.put(ahead, { passive: false, yaw: toPlayer });
      if (aware) {
        e.passive = true;
        e.mode = "engage";
        e.noSeeT = 0;
      }
      e.yaw = back ? toPlayer + Math.PI : toPlayer;
      if (!aware) e.passive = true;
      T.sim(20, 1 / 60);
      if (!aware) e.passive = false;
      return e;
    };
    const headShot = (e) => {
      const head = e.body.hitZones().find((z) => z.part === "weak").center.clone();
      S.aim(head);
      T.sim(1, 1 / 60);
      const before = e.mode;
      parts.length = 0;
      S.hold(true);
      T.sim(2, 1 / 60);
      S.hold(false);
      return [e.mode, e.alive, e.alive ? e.hp < 100 : true, before, parts.splice(0).join()];
    };
    const knife = (e) => {
      const ahead = e.pos.clone().sub(P.pos).setY(0).normalize();
      const hit = G.combat.playerMelee(P.eye.clone(), ahead, { damage: 75 });
      return [!!hit, e.alive, e.mode];
    };
    const out = {};
    out.headUnaware = headShot(make(false, 6, true));
    out.headAware = headShot(make(true, 6, false));
    out.knifeUnaware = knife(make(false, 1.4, true));
    out.knifeAware = knife(make(true, 1.4, true));
    const causes = {};
    const beyond = (name, kill) => {
      const e = make(false, 6, false);
      e.passive = true;
      kill(e);
      causes[name] = [e.alive, !!e.beyondRepair];
    };
    beyond("body", (e) => e.damage(500, e.pos.clone(), new S.V(0, 0, -1), "body"));
    beyond("head", (e) => e.damage(500, e.pos.clone(), new S.V(0, 0, -1), "weak"));
    beyond("blast", (e) => G.combat.explode(e.pos.clone(), 4, 500, "frag"));
    beyond("direct", (e) => G.combat.explode(e.pos.clone(), 4, 500, "explosive", e));
    out.causes = causes;
    return out;
  });
  assert.deepEqual([got.headUnaware[1], got.headAware.slice(1, 3)], [false, [true, true]], JSON.stringify(got));
  assert.deepEqual([got.knifeUnaware.slice(0, 2), got.knifeAware.slice(0, 2)], [[true, false], [true, true]], JSON.stringify(got));
  assert.deepEqual(got.causes, { body: [false, false], head: [false, true], blast: [false, true], direct: [false, true] });
  assert.deepEqual(errors, []);
  notes.push("unaware it dies to one PAC-4 head hit or a knife in the back, aware it does not; head and blast kills are marked");
  await page.close();
}

async function answersAPlayerOutOfReach(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const nav = G.physics.nav;
    S.begin(24, -21.6, 9);
    const robots = [[10, -18], [20, 14], [38, -2], [6, -20]].map(([x, z]) => S.rifle(x, z));
    const lame = robots[3];
    lame.damage(40, lame.pos.clone(), new S.V(0, 0, -1), "arm");
    const find = nav.findPath;
    let calls = [];
    let refuse = false;
    nav.findPath = (from, to) => {
      const path = refuse ? null : find.call(nav, from, to);
      calls.push({ id: robots.findIndex((e) => e.pos === from), t: G.time.t, failed: !path });
      return path;
    };
    const exposed = robots.map(() => 0);
    let worst = 0;
    const watch = () => {
      robots.forEach((e, i) => {
        exposed[i] = e.speed < 0.15 && !S.firing(e) && S.seen(e) ? exposed[i] + S.dt : 0;
        worst = Math.max(worst, exposed[i]);
      });
    };
    S.run(30, watch);
    const out = { height: P.pos.y, calls: calls.length, shots: S.log.filter((l) => l.name === "enemy:fire").length, worst };
    out.lame = { seen: S.seen(lame), moving: lame.speed > 0.2, alive: lame.alive };
    calls = [];
    refuse = true;
    S.clear();
    const fresh = [[10, -18], [20, 14], [38, -2], [6, -20]].map(([x, z]) => S.rifle(x, z));
    robots.splice(0, 4, ...fresh);
    fresh[3].damage(40, fresh[3].pos.clone(), new S.V(0, 0, -1), "arm");
    S.run(10);
    nav.findPath = find;
    out.tries = fresh.map((e, i) => {
      const at = calls.filter((c) => c.id === i).map((c) => c.t);
      return { n: at.length, closest: Math.min(Infinity, ...at.slice(1).map((t, k) => t - at[k])) };
    });
    return out;
  });
  assert.equal(got.height, 9);
  assert.ok(got.shots >= 6, `${got.shots} shots at a player on the headland`);
  assert.ok(got.calls <= 100, `${got.calls} path searches in 30 s`);
  assert.ok(got.worst < 6, `one stood in the open for ${got.worst.toFixed(1)} s`);
  assert.deepEqual(got.lame, { seen: false, moving: false, alive: true }, "the one without a gun does not wait in cover");
  assert.ok(got.tries.every((t) => t.n >= 2 && t.closest >= 0.98), `failing searches: ${JSON.stringify(got.tries)}`);
  assert.deepEqual(errors, []);
  notes.push(`on the headland: ${got.shots} shots in 30 s, ${got.calls} path searches, failing ones ${Math.min(...got.tries.map((t) => t.closest)).toFixed(2)} s apart or more`);
}

async function comesBackClean(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const V = S.V;
    S.begin(-13, -20);
    const pose = (e) => {
      const { bones } = e.body;
      const at = (name) => +(bones[name].getWorldPosition(new V()).y - e.pos.y).toFixed(2);
      return { hips: at("hips"), head: at("head"), foot: at("footL"), gun: +bones.gun.scale.x.toFixed(2) };
    };
    const spawn = () => G.enemies.spawn("stevedore", S.ground(-13, -8), { passive: true, yaw: 0 });
    const first = spawn();
    const fresh = pose(first);
    first.passive = false;
    first.damage(45, first.pos.clone(), new V(0, 0, -1), "leg");
    first.damage(40, first.pos.clone(), new V(0, 0, -1), "arm");
    first.damage(500, first.pos.clone(), new V(0, 0, -1), "weak");
    S.run(3);
    const dead = pose(first);
    S.clear();
    const again = spawn();
    return { fresh, dead, again: pose(again), same: first === again, flags: [again.armOff, again.legOff, again.beyondRepair, again.hp] };
  });
  assert.ok(got.same, "the body was not reused");
  assert.ok(got.dead.head < 0.6 && got.dead.gun < 0.01, `it does not lie down: ${JSON.stringify(got.dead)}`);
  for (const part of ["hips", "head", "foot", "gun"]) assert.ok(Math.abs(got.again[part] - got.fresh[part]) <= 0.03, `the ${part} is ${got.again[part]}, fresh it was ${got.fresh[part]}`);
  assert.deepEqual(got.flags, [false, false, false, 100]);
  assert.deepEqual(errors, []);
}

async function neverMoreThanThreeGuns(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    G.game.setDifficulty("brutal");
    const tune = G.enemies.TUNE;
    Object.assign(tune, { tokenGap: 0, maxTokens: 8, maxTokensCrowd: 8 });
    S.begin(-13, -20);
    const robots = S.eight();
    let most = 0;
    S.run(40, () => {
      P.health = P.maxHealth;
      most = Math.max(most, robots.filter(S.firing).length);
    });
    G.game.setDifficulty("standard");
    return { most, warnings: S.log.filter((l) => l.name === "enemy:telegraph").length };
  });
  assert.equal(got.most, 3, `${got.most} fire at once with turns to spare`);
  assert.ok(got.warnings >= 15, `only ${got.warnings} warnings in 40 s`);
  assert.deepEqual(errors, []);
  notes.push("never more than three guns, however many turns the difficulty allows");
}

async function aimsFromItsBody(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const nav = G.physics.nav;
    S.begin(-13, -20);
    const find = nav.findPath;
    nav.findPath = () => null;
    const robots = [S.rifle(-13, -8), S.rifle(-5, -5)];
    let away = 0;
    let worst = 0;
    S.run(20, () => {
      P.health = P.maxHealth;
      for (const e of robots) {
        const out = Math.hypot(e.sensor.x - e.pos.x, e.sensor.z - e.pos.z);
        worst = Math.max(worst, out);
        if (e.hasPost && Math.hypot(e.post.x - e.pos.x, e.post.z - e.pos.z) > 0.6 && e.mode === "engage") {
          away++;
          if (out > 0.01) return void (worst = Math.max(worst, 100 + out));
        }
      }
    });
    nav.findPath = find;
    return { away, worst };
  });
  assert.ok(got.away > 30, `hardly ever away from its post (${got.away} ticks)`);
  assert.ok(got.worst < 1.3, `it sees from ${got.worst % 100} m beside its body`);
  assert.deepEqual(errors, []);
}

async function copesInTheOpen(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const level = G.level;
    const nav = G.physics.nav;
    const real = { cover: level.coverPoints, sight: G.physics.lineOfSight, blocks: SLThrow.blocks, walk: nav.isWalkable };
    const start = (cover) => {
      level.coverPoints = cover;
      S.begin(-13, -20);
      const e = S.rifle(-13, -8);
      S.engage(e);
      return e;
    };
    const far = (e, p) => Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
    const out = {};
    start([]);
    out.shoots = S.run(12, () => {
      P.health = P.maxHealth;
      return S.log.some((l) => l.name === "enemy:fire");
    });
    let e = start([]);
    SLThrow.blocks = () => true;
    let from = far(e, P.pos);
    S.run(3);
    out.away = far(e, P.pos) - from;
    SLThrow.blocks = real.blocks;
    e = start([]);
    const spot = Array.from({ length: 16 }, (_, i) => S.ground(e.pos.x + Math.cos((i * Math.PI) / 8) * 5, e.pos.z + Math.sin((i * Math.PI) / 8) * 5)).find((p) => nav.isWalkable(p.x, p.z) && nav.clearLine(e.pos, p));
    level.coverPoints = [spot];
    SLThrow.blocks = () => true;
    G.physics.lineOfSight = () => true;
    from = far(e, spot);
    S.run(3);
    out.cover = [from, far(e, spot)];
    SLThrow.blocks = real.blocks;
    G.physics.lineOfSight = real.sight;
    e = start([]);
    SLThrow.blocks = () => true;
    S.run(0.2);
    nav.isWalkable = () => false;
    S.run(2);
    out.crouch = [e.state.crouch, e.speed, e.mode];
    nav.isWalkable = real.walk;
    SLThrow.blocks = real.blocks;
    level.coverPoints = real.cover;
    S.clear();
    return out;
  });
  assert.ok(got.shoots, "in the open with a line it does not shoot");
  assert.ok(got.away > 2, `without a line or cover it moved ${got.away.toFixed(1)} m away`);
  assert.ok(got.cover[0] > 3 && got.cover[1] < 1, `it did not go to the nearest cover: ${got.cover}`);
  assert.ok(got.crouch[0] > 0.9 && got.crouch[1] < 0.05 && got.crouch[2] === "engage", `with nowhere to go: crouch, speed, mode ${got.crouch}`);
  assert.deepEqual(errors, []);
  notes.push("in the open it shoots, falls back, goes to cover or crouches");
}

async function searchesOneAtATime(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const nav = G.physics.nav;
    S.begin(-13, -20);
    const find = nav.findPath;
    const calls = [];
    const robots = [];
    nav.findPath = (from, to) => {
      calls.push({ frame: G.time.frame, t: G.time.t, who: robots.findIndex((e) => e.pos === from) });
      return find.call(nav, from, to);
    };
    const woke = G.time.t;
    robots.push(...S.eight());
    S.run(6, () => void (P.health = P.maxHealth));
    nav.findPath = find;
    const per = {};
    for (const c of calls) per[c.frame] = (per[c.frame] || 0) + 1;
    return {
      most: Math.max(...Object.values(per)),
      first: robots.map((e, i) => (calls.find((c) => c.who === i)?.t ?? Infinity) - woke),
    };
  });
  assert.equal(got.most, 1, `${got.most} path searches in one tick`);
  assert.ok(Math.max(...got.first) <= 0.6, `first searches after ${got.first.map((t) => t.toFixed(2))} s`);
  assert.deepEqual(errors, []);
  notes.push(`eight woken at once search one per tick, the last after ${Math.max(...got.first).toFixed(2)} s`);
}

async function warnsForAllToSee(browser, notes) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    S.begin(-13, -20);
    const e = S.rifle(-13, -8);
    const sparks = G.fx.sparks;
    const muzzle = new S.V();
    let glints = 0;
    G.fx.sparks = (at, ...more) => {
      e.body.muzzle.getWorldPosition(muzzle);
      at.distanceTo(muzzle) < 0.15 && glints++;
      return sparks.call(G.fx, at, ...more);
    };
    const light = () => [e.lens.color.r, e.lens.color.g];
    const out = { seen: S.run(20, () => e.es === "warn") };
    const lit = [light()];
    while (e.es === "warn") {
      T.sim(1, S.dt);
      e.es === "warn" && lit.push(light());
    }
    out.high = Math.max(...lit.map(([r, g]) => r + g));
    out.white = Math.max(...lit.map(([, g]) => g));
    out.low = Math.min(...lit.map(([r]) => r));
    out.pulses = lit.filter(([, g], i) => g > 1 && !(lit[i - 1]?.[1] > 1)).length;
    out.glints = glints;
    G.fx.sparks = sparks;
    out.again = S.run(20, () => e.es === "warn");
    e.damage(40, e.pos.clone(), new S.V(0, 0, -1), "arm");
    out.after = light();
    out.mood = [e.lensC[0], e.lensC[1]];
    return out;
  });
  assert.ok(got.seen && got.again, "it never warned");
  assert.ok(got.high > 8 && got.white > 2 && got.low < 0.6, `light ${got.low.toFixed(2)} to ${got.high.toFixed(2)}, green ${got.white.toFixed(2)}`);
  assert.ok(got.pulses >= 2 && got.glints >= 4, `${got.pulses} pulses, ${got.glints} glints`);
  assert.deepEqual(got.after, got.mood, "a broken arm leaves the glare on");
  assert.deepEqual(errors, []);
  notes.push(`the warning pulses ${got.pulses} times white with a glint at the muzzle`);
}

async function forgetsItsRefuge(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    S.begin(-13, -20);
    const spawn = () => S.rifle(-13, -8, { state: "patrol", yaw: 0 });
    const e = spawn();
    S.run(0.1);
    e.hasRefuge = true;
    e.refuge.set(-5, 0, -5);
    S.run(0.1);
    const out = { mode: e.mode, kept: e.hasRefuge };
    S.clear();
    let resets = 0;
    const reset = e.body.reset;
    e.body.reset = () => (resets++, reset());
    out.same = spawn() === e;
    out.resets = resets;
    e.body.reset = reset;
    const squad = SLSquad.create({ nav: __G.physics.nav, cover: __G.level.coverPoints, time: __G.time, sees: (a, b) => __G.physics.lineOfSight(a, b) });
    const member = { id: 1, pos: e.pos, range: [8, 24] };
    const target = { pos: __G.player.pos, eye: __G.player.eye };
    __G.time.frame++;
    const first = squad.pick(member, target);
    out.shared = !!first && squad.pick(member, target) === first;
    return out;
  });
  assert.deepEqual(got, { mode: "patrol", kept: false, same: true, resets: 1, shared: true });
  assert.deepEqual(errors, []);
}

async function isHitLimbByLimb(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const V = S.V;
    S.begin(-13, -20);
    const parts = [];
    const broke = [];
    const offs = [G.events.on("enemy:hit", (ev) => parts.push(ev.part)), G.events.on("enemy:part", (ev) => broke.push(ev.part))];
    const out = {};
    for (const [part, shots] of [["weak", 1], ["arm", 4], ["leg", 5]]) {
      S.clear();
      const e = S.rifle(-13, -8, { passive: true, yaw: Math.PI });
      e.hp = 1000;
      T.sim(20, S.dt);
      let found = null;
      for (const turn of [0, 0.5, -0.5, 1.1, -1.1, 1.6, -1.6]) {
        for (const zone of e.body.hitZones()) {
          if (found || zone.part !== part) continue;
          const at = zone.center ? zone.center.clone() : zone.a.clone().lerp(zone.b, 0.5);
          const from = at.clone().add(new V(Math.sin(e.yaw + turn) * 4, 0, Math.cos(e.yaw + turn) * 4));
          const dir = at.sub(from).normalize();
          const hit = G.enemies.raycast(from, dir, 10);
          if (hit && hit.enemy === e && hit.part === part) found = { from, dir };
        }
        if (found) break;
      }
      if (!found) {
        out[part] = "no ray hits it";
        continue;
      }
      parts.length = broke.length = 0;
      for (let i = 0; i < shots; i++) G.combat.playerShot(found.from.clone(), found.dir.clone(), { damage: 10 });
      out[part] = [parts.filter((p) => p === part).length, broke.join(), 1000 - e.hp];
    }
    offs.forEach((off) => typeof off === "function" && off());
    return out;
  });
  assert.deepEqual(got, { weak: [1, "", 22], arm: [4, "arm", 40], leg: [5, "leg", 50] });
  assert.deepEqual(errors, []);
}

async function punchesOnlyWhatItReaches(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const sight = G.physics.lineOfSight;
    const out = {};
    const cases = {
      reached: () => {},
      wall: () => (G.physics.lineOfSight = () => false),
      gone: () => T.place(-13, G.physics.groundHeight(-13, -23, 6), -23),
      stunned: (e) => G.enemies.stun(e, 2),
    };
    for (const [name, act] of Object.entries(cases)) {
      S.begin(-13, -20);
      const e = S.rifle(-13, -18.8);
      e.damage(40, e.pos.clone(), new S.V(0, 0, -1), "arm");
      const started = S.run(10, () => e.es === "punch");
      S.log.length = 0;
      P.invulnerable = false;
      P.health = P.maxHealth;
      act(e);
      S.run(name === "stunned" ? 1.8 : 0.9);
      out[name] = [started, S.log.filter((l) => l.name === "player:hit").length];
      G.physics.lineOfSight = sight;
      T.god();
    }
    return out;
  });
  assert.deepEqual(got, { reached: [true, 1], wall: [true, 0], gone: [true, 0], stunned: [true, 0] });
  assert.deepEqual(errors, []);
}

async function givesTheTurnBack(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() => {
    const G = __G;
    const ctx = G.enemies.debug.ctx;
    const ways = {
      death: (e) => e.damage(1e4, e.pos.clone(), new S.V(0, 0, -1), "body"),
      arm: (e) => e.damage(40, e.pos.clone(), new S.V(0, 0, -1), "arm"),
      clear: () => G.enemies.clear(),
    };
    const out = {};
    for (const state of ["warn", "burst"])
      for (const [name, act] of Object.entries(ways)) {
        S.begin(-13, -20);
        const e = S.rifle(-13, -8);
        const reached = S.run(25, () => e.es === state);
        const held = [e.hasToken, ctx.tokens];
        act(e);
        S.run(0.1);
        out[`${name} in ${state}`] = [reached, ...held, e.hasToken, ctx.tokens];
      }
    return out;
  });
  for (const [name, seen] of Object.entries(got)) assert.deepEqual(seen, [true, true, 1, false, 0], name);
  assert.deepEqual(errors, []);
}

async function hasItsOwnSounds(browser) {
  const { page, errors } = await fight(browser);
  const got = await page.evaluate(() =>
    ["robot_warn", "robot_fire", "robot_step", "robot_punch", "robot_fall"].map((name) => {
      const made = K6(name, 0);
      return [name, !!made && made.ch[0].some((v) => Math.abs(v) > 0.2) && made.ch[0].every(Number.isFinite)];
    }),
  );
  assert.deepEqual(got.filter(([, ok]) => !ok), []);
  assert.deepEqual(errors, []);
}

async function isHeardInTheGame(browser) {
  const { page, errors } = await island(browser, { noaudio: "" });
  await page.evaluate(installFight);
  const got = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    const names = ["robot_warn", "robot_fire", "robot_step", "robot_punch", "robot_fall"];
    const asked = Object.fromEntries(names.map((name) => [name, 0]));
    for (const name of names) {
      const sound = Ir[name];
      Object.defineProperty(Ir, name, { get: () => (asked[name]++, sound), configurable: true });
    }
    S.begin(-13, -20);
    const e = S.rifle(-13, -8);
    S.run(20, () => S.log.some((l) => l.name === "enemy:fire"));
    S.run(0.5);
    e.damage(40, e.pos.clone(), new S.V(0, 0, -1), "arm");
    P.invulnerable = false;
    S.run(20, () => {
      if (S.log.some((l) => l.name === "enemy:melee")) return true;
      P.health = P.maxHealth;
    });
    e.damage(1e4, e.pos.clone(), new S.V(0, 0, -1), "body");
    return asked;
  });
  for (const [name, times] of Object.entries(got)) assert.ok(times > 0, `${name} is never played: ${JSON.stringify(got)}`);
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "stevedore-fight",
  record,
  seedRandom,
  island,
  installIsland,
  installFight,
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
    for (const test of [firesFromCoverInTurns, oneFlanks, losesArmsAndLegs, stopsForSmokeAndStun, diesQuietlyOnlyUnaware, answersAPlayerOutOfReach, comesBackClean, hasItsOwnSounds, neverMoreThanThreeGuns, aimsFromItsBody, copesInTheOpen, searchesOneAtATime, warnsForAllToSee, forgetsItsRefuge, isHitLimbByLimb, punchesOnlyWhatItReaches, givesTheTurnBack, isHeardInTheGame]) await test(browser, notes);
    await battlefield.page.close();
    battlefield = null;
    await keepsOtherOperationsAsTheyWere(browser);
    notes.push("every operation and Holdout wave is as it was");
    return notes;
  },
};
