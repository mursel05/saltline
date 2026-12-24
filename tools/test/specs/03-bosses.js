const assert = require("assert/strict");
const { openGame } = require("../harness");

function simulate([px, pz, seconds, summon]) {
  const G = __G;
  const P = G.player;
  let dmg = 0;
  P.damage = (a) => ((dmg += a), 0);
  if (summon) {
    G.enemies.clear();
    SLBosses.spawn(summon, [-3, 5]);
  } else {
    for (const e of G.enemies.list) !e.isBoss && e.alive && e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
    while (SLMissions.taskType && SLMissions.taskType !== "boss") SLMissions.debugSkip();
  }
  const B = SLBosses.list[0];
  if (!B) return { error: "no boss" };
  const states = {};
  const hold = () => {
    P.pos.set(px, G.physics.groundHeight(px, pz, 6), pz);
    P.hitPos && P.hitPos.copy(P.pos);
  };
  const moveBolts = (dt) => {
    const others = G.enemies.list.splice(0);
    G.enemies.update(dt);
    G.enemies.list.push(...others);
  };
  const step = (n) => {
    for (let i = 0; i < n; i++) {
      hold();
      B.active && B._update(0.05);
      SLBosses.update(0.05);
      moveBolts(0.05);
      states[B.state] = (states[B.state] || 0) + 1;
    }
  };
  const bar = () => document.querySelector(".sl-bar.boss");
  const barAtStart = !!bar();
  step(seconds * 20);
  const dir = new G.THREE.Vector3(0, 0, -1);
  let blocked = 0;
  let landed = 0;
  for (let k = 0; k < 80 && B.alive; k++) {
    const h0 = B.hp;
    B.damage(B.maxHp * 0.06, B.pos.clone(), dir, "weak");
    B.hp === h0 ? blocked++ : landed++;
    step(20);
  }
  step(20);
  SLMissions.update(0.1);
  return {
    kind: B.kind,
    states: Object.keys(states),
    dmg: Math.round(dmg),
    blocked,
    landed,
    alive: B.alive,
    barAtStart,
    barAfter: !!bar(),
    next: SLMissions.taskType,
    listed: G.enemies.list.filter((e) => e.isBoss && e.alive).length,
  };
}

async function restarts(page, op) {
  return page.evaluate(async (op) => {
    const G = __G;
    const { memory, programs } = G.renderer.info;
    const drawn = async () => {
      const giveUp = performance.now() + 90000;
      for (const until = window.__frames + 4; window.__frames < until; ) {
        if (performance.now() > giveUp) throw new Error("the game stopped drawing");
        await new Promise((r) => setTimeout(r, 30));
      }
      return memory.geometries;
    };
    const meetBoss = async () => {
      await T.start(op);
      T.god();
      while (SLMissions.taskType !== "boss") SLMissions.debugSkip();
      for (const e of G.enemies.list.filter((e) => !e.isBoss && e.active)) e._deactivate();
      return SLBosses.list[0];
    };
    const runs = [];
    for (let i = 0; i < 5; i++) {
      const boss = await meetBoss();
      boss._update = () => {};
      const alive = await drawn();
      const shaders = programs.length;
      SLBosses.clear();
      runs.push({ alive, gone: await drawn(), shaders, kind: boss.kind });
    }
    const boss = await meetBoss();
    T.killBoss(boss);
    const wreck = { shown: boss.active && boss.group.parent !== null, geometries: await drawn() };
    for (let i = 0; i < 400 && boss.active; i++) boss._update(0.05);
    return { runs, wreck, after: { shown: boss.group.parent !== null, geometries: await drawn() } };
  }, op);
}

function checkRestarts({ runs, wreck, after }) {
  const what = `${runs[0].kind} geometries: ${JSON.stringify(runs)}, wreck ${JSON.stringify(wreck)}, after ${JSON.stringify(after)}`;
  const settled = runs.slice(1);
  for (const run of settled) assert.ok(run.alive - run.gone > 50, `a boss is not freed or not drawn. ${what}`);
  assert.ok(Math.abs(settled.at(-1).alive - settled[0].alive) <= 5, `restarts keep adding geometries. ${what}`);
  assert.equal(settled.at(-1).shaders, settled[0].shaders, `restarts compile shaders. ${what}`);
  assert.ok(wreck.shown && wreck.geometries - after.geometries > 50, `the wreck is not drawn or not freed. ${what}`);
  assert.equal(after.shown, false, `the wreck stays. ${what}`);
  return `${runs[0].kind}: ${settled.map((r) => r.alive).join(", ")} geometries over four restarts, ${settled.at(-1).gone} without it`;
}

module.exports = {
  name: "bosses",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    const notes = [];
    const cases = [
      { op: "saltline-zero", args: [13, -2, 45], expect: ["walk", "mortar-wind"], shield: false, next: "payload" },
      { op: "saltline-zero", args: [-32, 6, 45, "albatross"], expect: ["assault", "vent"], shield: true },
      { op: "sink-the-signal", args: [16, 0.4, 45], expect: ["assault", "vent"], shield: true, next: "escape" },
    ];
    for (const c of cases) {
      await page.evaluate((id) => T.start(id), c.op);
      await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
      const r = await page.evaluate(simulate, c.args);
      assert.ok(!r.error, `${c.op}: ${r.error}`);
      for (const s of c.expect) assert.ok(r.states.includes(s), `${r.kind} never entered ${s}: ${r.states}`);
      assert.ok(r.dmg > 0, `${r.kind} dealt no damage in ${c.args[3]}s`);
      assert.equal(r.barAtStart, true, `${r.kind} bar missing`);
      assert.equal(r.alive, false, `${r.kind} did not die`);
      assert.equal(r.barAfter, false, `${r.kind} bar not removed`);
      c.next && assert.equal(r.next, c.next, `${r.kind} death did not move the op on`);
      assert.equal(r.listed, 0);
      if (c.shield) assert.ok(r.blocked > 0, "albatross shield never blocked damage");
      notes.push(`${r.kind}: states ${r.states.join(",")} · dealt ${r.dmg} · hits landed ${r.landed}, blocked ${r.blocked}`);
    }
    for (const op of ["sink-the-signal", "saltline-zero"]) notes.push(checkRestarts(await restarts(page, op)));
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
