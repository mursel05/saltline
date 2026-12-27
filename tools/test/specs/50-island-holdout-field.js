const assert = require("assert/strict");
const { openGame } = require("../harness");
const { viewport, helpers, open } = require("../island-holdout");
const { installShaderWatch } = require("./25-first-use");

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

module.exports = {
  name: "island-holdout-field",
  async run(browser) {
    await rescues(browser);
    await crowded(browser);
    await shaders(browser);
    return ["stragglers sent and marked, full fields end their waves, no late shader on the island"];
  },
};
module.exports.parts = { rescues, crowded, shaders };
