const assert = require("assert/strict");
const path = require("path");
const { openGame, root } = require("../harness");

const SAVE = "saltline.campaign.v1";
const CAMPAIGN = path.join(root, "js", "game", "21-campaign.js");

async function blackWater(page) {
  const run = await page.evaluate(() => {
    const G = __G;
    let shown = "";
    const { setObjective } = G.hud;
    G.hud.setObjective = (line) => ((shown = line), setObjective.call(G.hud, line));
    const look = () => {
      const fill = document.querySelector(".sl-bar.uplink i");
      return {
        text: SLMissions.text,
        hud: shown,
        bar: !!fill,
        progress: fill ? parseFloat(fill.style.width) : 0,
        queued: G.game.run.queue.length,
        stealth: SLStealth.phase,
        markers: SLMissions.markers().map((m) => m.label),
      };
    };
    const stand = (x, z, ticks) => {
      T.god();
      T.tp(x, z);
      T.tick(ticks);
      return look();
    };
    const op = SLOperations.byId["black-water"];
    const { tasks } = op;
    op.tasks = [{ type: "uplink", pos: [28, 20], radius: 5, seconds: 60, mast: false }];
    T.start("black-water", { quiet: true });
    const plain = stand(28, 20, 20);
    op.tasks = tasks;
    const alarms = [];
    G.events.on("stealth:alarm", ({ reason }) => alarms.push(reason));
    T.start("black-water", { quiet: true });
    T.god();
    T.holdAt(T.marker("hostage").pos, 2.8);
    const freed = look();
    const alone = stand(28, 20, 200);
    const ilya = T.marker("hostage").pos;
    T.tp(20, 20);
    ilya.set(27, ilya.y, 20);
    T.tick(3);
    const boarded = look();
    const aboard = stand(28, 20, 80);
    const left = stand(20, 20, 30);
    const back = stand(28, 20, 600);
    const extraction = G.level.extraction.pos;
    T.place(extraction.x - 1, 0, extraction.z);
    T.god();
    T.sim(4);
    return { plain, freed, alone, boarded, aboard, left, back, alarms, end: { state: G.game.state }, yardShip: G.backdrop.shipName };
  });
  const { plain, freed, alone, boarded, aboard, left, back, alarms, end } = run;
  assert.equal(run.yardShip, "GUILLEMOT", "the ship at the berth has the wrong name");
  assert.deepEqual([plain.bar, plain.stealth], [true, "quiet"], "every hold ends the quiet part");
  assert.deepEqual([freed.stealth, alone.stealth], ["quiet", "quiet"], "the operation is loud before the engine starts");
  assert.deepEqual([aboard.stealth, alarms], ["loud", []], "the machines do not hear the engine");
  assert.equal(alone.text, "Bring Ilya to the boat");
  assert.equal(alone.hud, "Bring Ilya to the boat");
  assert.equal(alone.bar, false);
  assert.equal(alone.queued, freed.queued, "a wave was sent before Ilya reached the boat");
  assert.deepEqual(alone.markers, ["Ilya", "Boat"], "one marker for Ilya and one for the boat");
  assert.equal(boarded.hud, "Get to the quay", "the objective line is stale after Ilya boards");
  assert.equal(boarded.bar, false);
  assert.deepEqual(boarded.markers, ["Boat"]);
  assert.match(aboard.text, /^Hold the quay — \d+s$/);
  assert.equal(aboard.bar, true);
  assert.ok(aboard.queued > boarded.queued, "holding the quay draws no waves");
  assert.ok(left.progress < aboard.progress, "leaving the quay costs no time");
  assert.equal(back.bar, false, "the hold never ends");
  assert.equal(end.state, "scene", "boarding does not start the departure");
}

async function gunCredit(page) {
  const locks = await page.evaluate(() => {
    document.querySelector('[data-sl="campaign"]').click();
    return SLArsenal.GUNS.filter((g) => !g.unlockAfter).map((g) => {
      const button = document.querySelector(`.sl-gun[data-gun="${g.id}"]`);
      return { unlock: g.unlock || 0, locked: button.classList.contains("locked"), text: button.querySelector("small").textContent };
    });
  });
  const special = await page.evaluate(() => ["gl4", "hp1", "ac2"].map((id) => document.querySelector(`.sl-gun.locked[data-gun="${id}"] small`)?.textContent));
  assert.deepEqual(special, ["Unlocks after Landfall", "Unlocks after Three Short", "Unlocks after Proving Ground"], "the island guns are not locked behind their operations");
  const credit = await page.evaluate(() => SLCampaign.state.gunCredit);
  const cleared = await page.evaluate(() => SLCampaign.state.cleared.length);
  assert.equal(credit, 2, "a stored credit is not a whole number");
  for (const gun of locks) {
    assert.equal(gun.locked, gun.unlock > cleared + credit, `unlock ${gun.unlock} with ${cleared} cleared`);
    const need = gun.unlock - credit;
    gun.locked && assert.equal(gun.text, `Unlocks after ${need} op${need > 1 ? "s" : ""} cleared`);
  }
  for (const need of [1, 2]) assert.ok(locks.some((g) => g.locked && g.unlock - credit === need), `no gun is ${need} ops away`);
  await page.click('[data-sl="back"]');

  await page.evaluate(() => (window.__campaign = SLCampaign));
  for (const [stored, expected] of [[-3, 0], ["many", 0], ["1e999", 0], [null, 0], ["2", 2], [1.9, 1]]) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify({ version: 3, gunCredit: value })), [SAVE, stored]);
    await page.addScriptTag({ path: CAMPAIGN });
    assert.equal(await page.evaluate(() => SLCampaign.state.gunCredit), expected, `stored credit ${JSON.stringify(stored)}`);
  }
  await page.evaluate(() => (window.SLCampaign = window.__campaign));
}

const cargoHelpers = () => {
  const G = __G;
  const { nav } = G.physics;
  const V = (x, z) => new G.THREE.Vector3(x, 0, z);
  const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const PAD = 0;
  const CORE = 4;
  window.cargo = {
    PAD,
    CORE,
    SITES: [[-1.4, 0], [15.6, -3.4]],
    PYLONS: [[-0.4, 0], [15.7, -2.25]],
    clear() {
      G.enemies.clear();
      SLVariants.clear();
    },
    around: () =>
      cargo.SITES.map(([x, z]) => {
        let cells = "";
        for (let dz = -3; dz <= 3; dz += 0.5) for (let dx = -3; dx <= 3; dx += 0.5) cells += nav.isWalkable(x + dx, z + dz) ? "." : "#";
        return cells;
      }),
    blocked: () => cargo.PYLONS.map(([x, z]) => !nav.isWalkable(x, z)),
    route(from, to) {
      const path = nav.findPath(V(...from), V(...to));
      return !!path && apart(path[path.length - 1], V(...to)) < 0.6;
    },
    chase(e, [x, z], secs) {
      e.passive = true;
      e.mode = "investigate";
      e.lastKnown.set(x, 0, z);
      let t = 0;
      for (; t < secs && Math.hypot(e.pos.x - x, e.pos.z - z) > 2.5; t += 0.05) {
        T.god();
        T.sim(1);
      }
      return t < secs ? "there" : `at ${e.pos.x.toFixed(1)}, ${e.pos.z.toFixed(1)}`;
    },
    print(i, [x, z]) {
      const { sites } = SLMissions.current;
      cargo.clear();
      T.place(x, 0, z);
      sites.forEach((s) => ((s.out = []), (s.spawnT = s.i === i ? 0 : 60)));
      T.tick(1);
      const hound = G.enemies.list.find((e) => e.alive);
      if (!hound) return "nothing printed";
      if (apart(hound.pos, sites[i].pos) > 2.5) return `printed ${apart(hound.pos, sites[i].pos).toFixed(1)} m from the dock`;
      return nav.isWalkable(hound.pos.x, hound.pos.z) ? cargo.chase(hound, [x, z], 25) : `printed inside a wall at ${hound.pos.toArray()}`;
    },
    cross(from, to) {
      cargo.clear();
      return cargo.chase(G.enemies.spawn("hound", V(...from), { state: "alert" }), to, 8);
    },
    walk(points) {
      T.god();
      const missed = T.stride(points, { secs: 14 }).findIndex((p) => !p.there);
      return missed < 0 ? null : `stuck on the way to ${points[missed]}, at ${G.player.pos.toArray().map((v) => v.toFixed(1))}`;
    },
    shoot(i, part) {
      const s = SLMissions.current.sites[i];
      const eye = G.player.pos.clone();
      eye.y += 1.6;
      const { min, max } = s.boxes[part];
      const dir = min.clone().add(max).multiplyScalar(0.5).sub(eye).normalize();
      for (let shot = 0; shot < 80 && s.alive; shot++) G.combat.playerShot(eye, dir, { damage: 30 });
      T.god();
      T.sim(2);
      return !s.alive;
    },
    debris(i) {
      const { group } = SLMissions.current.sites[i].m;
      group.updateMatrixWorld(true);
      const box = new G.THREE.Box3();
      group.traverseVisible((o) => o.isMesh && box.union(new G.THREE.Box3().setFromObject(o, true)));
      return box.max.y;
    },
    die() {
      G.player.invulnerable = false;
      G.player.damage(1e4, null, "fail");
      T.sim(40);
      return { state: G.game.state, around: cargo.around() };
    },
  };
};

async function badCargo(page) {
  await page.evaluate(cargoHelpers);
  await page.evaluate(() => SLAreas.ensure("ship"));
  const before = await page.evaluate(() => ({ around: cargo.around(), blocked: cargo.blocked() }));
  assert.deepEqual(before.blocked, [false, false], "something already stands where the docks go");
  await page.evaluate(() => T.start("bad-cargo", { quiet: true }));
  const up = await page.evaluate(() => {
    const G = __G;
    const start = G.level.playerStart.pos;
    const bow = G.level.extraction.pos;
    const ground = G.level.enemySpawns.filter((s) => s.type === "ground").map((s) => [s.pos.x, s.pos.z]);
    return {
      blocked: cargo.blocked(),
      around: cargo.around(),
      spawns: ground.length,
      cut: ground.filter((p) => !cargo.route(p, [start.x, start.z]) || !cargo.route(p, [bow.x, bow.z])),
      printed: [
        [0, [-13, -3]],
        [0, [10.2, 3.4]],
        [1, [3.7, -2.2]],
        [1, [27.8, -3.4]],
      ].map(([dock, at]) => cargo.print(dock, at)),
    };
  });
  assert.deepEqual(up.blocked, [true, true], "Hounds plan their way through a standing dock");
  assert.ok(up.spawns > 0);
  assert.deepEqual(up.cut, [], "a dock cuts a spawn point off from the start or the bow");
  assert.deepEqual(up.printed, ["there", "there", "there", "there"], "a printed Hound does not reach the player");

  const played = await page.evaluate((toTheBow) => {
    const G = __G;
    const { pos } = G.level.playerStart;
    cargo.clear();
    T.place(pos.x, 0, pos.z);
    const out = {};
    out.toFirst = cargo.walk([[-31.8, 0], [-17.2, 0], [-17.2, 3.2], [-10, 3.2], [0, 3], [0, -3], [0, 3]]);
    out.first = cargo.shoot(0, cargo.CORE);
    out.debris = cargo.debris(0);
    out.halfway = { blocked: cargo.blocked(), text: SLMissions.text };
    out.overFirst = cargo.cross([-1.4, -3.4], [-1.4, 4]);
    out.toSecond = cargo.walk([[0, -2.4], [9, -2.2], [13.4, -2.2], [13.4, -5.4], [17.8, -5.4], [17.8, -1.2], [13.4, -1.2]]);
    out.second = cargo.shoot(1, cargo.PAD);
    const alphas = G.enemies.list.filter((e) => e.alive && e.elite);
    out.alphas = alphas.map((e) => Math.round(Math.hypot(e.pos.x - 27, e.pos.z - 2.6)) <= 4);
    out.hunt = SLMissions.text;
    alphas.forEach((e) => e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body"));
    T.sim(2);
    out.around = cargo.around();
    out.overSecond = cargo.cross([19.6, -3.4], [11.6, -2.4]);
    cargo.clear();
    out.toBow = cargo.walk(toTheBow);
    T.sim(4);
    return { ...out, state: G.game.state };
  }, [[16, 0.4], [24, 1.4], [30, 4.6], [33, 5.4], [37, 5]]);
  assert.equal(played.toFirst, null);
  assert.equal(played.first, true, "the dock between the stacks cannot be destroyed");
  assert.ok(played.debris < 0.5, `the wreck still stands ${played.debris} m high where the player walks`);
  assert.deepEqual(played.halfway, { blocked: [false, true], text: "Destroy the kennel docks (1/2)" });
  assert.equal(played.overFirst, "there", "a Hound gets stuck on the wreck of the first dock");
  assert.equal(played.toSecond, null);
  assert.equal(played.second, true, "the forward dock cannot be destroyed");
  assert.deepEqual(played.alphas, [true], "the alpha is not on the foredeck");
  assert.equal(played.hunt, "Hunt the alpha");
  assert.deepEqual(played.around, before.around, "the wrecks still block enemy paths");
  assert.equal(played.overSecond, "there", "a Hound gets stuck on the wreck of the second dock");
  assert.equal(played.toBow, null);
  assert.equal(played.state, "complete", "the operation does not end at the ladder");

  await page.evaluate(() => T.start("bad-cargo", { quiet: true }));
  assert.deepEqual(await page.evaluate(() => cargo.around()), up.around, "a restart does not put the docks back in the way");
  assert.deepEqual(await page.evaluate(() => cargo.die()), { state: "dead", around: up.around });
  await page.evaluate(() => T.start("bad-cargo", { quiet: true }));
  assert.deepEqual(await page.evaluate(() => cargo.around()), up.around, "the docks block other cells after a death and a restart");
  await page.evaluate(() => {
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });
  assert.deepEqual(await page.evaluate(() => cargo.around()), before.around, "a dock still blocks enemy paths after quitting");
}

const driftHelpers = () => {
  const G = __G;
  const BOW = [35, 4.6];
  const box = new G.THREE.Box3();
  window.drift = {
    model: () => G.scene.children.find((o) => o.name === "island"),
    outline: () => drift.model().getObjectByName("outline"),
    size() {
      drift.model().updateMatrixWorld(true);
      box.setFromObject(drift.outline());
      return { width: box.max.z - box.min.z, height: box.max.y, low: box.min.y, x: box.min.x, z: (box.max.z + box.min.z) / 2 };
    },
    look: () => ({ island: SLIsland.amount, shown: drift.model().visible, rain: G.ground.rainLevel, state: G.game.state }),
    pass(secs) {
      for (let t = 0; t < secs; t += 0.05) {
        T.god();
        T.sim(1);
        G.ground.update(0.05);
      }
      return drift.look();
    },
    finishTasks() {
      while (SLMissions.active) SLMissions.debugSkip();
    },
    atBow() {
      T.place(BOW[0], 0, BOW[1]);
      T.god();
    },
    revealed() {
      T.start("dead-drift");
      drift.atBow();
      drift.finishTasks();
      return drift.pass(8.2).island;
    },
    inTheWay() {
      const eye = new G.THREE.Vector3(BOW[0], G.player.pos.y + 1.68, BOW[1]);
      const ray = new G.THREE.Raycaster();
      const { x, z, width, height, low } = drift.size();
      const hits = [];
      for (const side of [-0.4, -0.2, 0, 0.2, 0.4])
        for (const y of [low + 2, height]) {
          const dir = new G.THREE.Vector3(x, y, z + side * width).sub(eye).normalize();
          ray.set(eye, dir);
          ray.far = 100;
          const wall = G.physics.raycast(eye, dir, 100);
          wall && hits.push(`wall at ${side}`);
          ray.intersectObject(G.level.root, true).length && hits.push(`mesh at ${side}`);
        }
      return hits;
    },
  };
};

async function deadDrift(page) {
  await page.evaluate(driftHelpers);
  const { start, defused, waiting, half, paused, end } = await page.evaluate(() => {
    const G = __G;
    T.start("dead-drift");
    G.ground.update(0);
    const { bombs } = SLMissions.current;
    const out = { start: { timers: bombs.map((b) => b.t), floors: bombs.map((b) => b.m.group.position.y), island: SLIsland.amount } };
    out.start.rain = drift.pass(4).rain;
    out.waiting = drift.look();
    for (const { pos } of bombs) {
      T.god();
      T.holdAt(pos, 3.4);
    }
    out.defused = bombs.map((b) => b.state);
    drift.atBow();
    out.half = drift.pass(4);
    G.game.pause();
    out.paused = drift.pass(1);
    G.game.resume();
    T.sim(1);
    const { x, z } = G.level.extraction.pos;
    T.place(x - 1, 0, z);
    out.end = drift.pass(8);
    return out;
  });
  assert.deepEqual(start.timers, [70, 130, 190]);
  assert.ok(start.floors.every((y) => y < 0.6), `a charge is not on the ground floor: ${start.floors}`);
  assert.equal(start.island, 0);
  assert.deepEqual([waiting.island, waiting.shown], [0, false], "the island shows before the charges are safe");
  assert.deepEqual(defused, ["safe", "safe", "safe"]);
  assert.ok(half.shown && half.island > 0.4 && half.island < 0.6, `${half.island} of the island after half the time`);
  assert.ok(half.rain < start.rain && half.rain > end.rain, "the rain does not ease off with the reveal");
  assert.equal(paused.island, half.island, "the reveal goes on while the game is paused");
  assert.equal(end.island, 1);
  assert.ok(end.rain < start.rain);
  assert.ok(Math.abs(end.rain - 0.05) < 0.02, `the rain ends at ${end.rain}`);
  assert.equal(end.state, "complete");

  const expired = await page.evaluate(() => {
    T.start("dead-drift");
    const restart = { ...drift.look(), rain: drift.pass(6).rain };
    SLMissions.current.bombs[0].t = 0.05;
    T.sim(3);
    return { restart, reason: SLCampaign.deadReason, state: __G.game.state };
  });
  assert.deepEqual([expired.restart.island, expired.restart.shown], [0, false], "a restart keeps the island");
  assert.ok(Math.abs(expired.restart.rain - start.rain) < 0.03, `a restart rains ${expired.restart.rain} instead of ${start.rain}`);
  assert.equal(expired.state, "dead");
  assert.match(expired.reason, /scuttling charge/);
}

const signalHelpers = () => {
  const G = __G;
  const props = () => G.scene.getObjectByName("mission-props").children;
  const blasts = [];
  G.events.on("explosion", ({ pos }) => blasts.push({ at: pos.clone(), player: G.player.pos.clone() }));
  const lines = [];
  G.events.on("radio:line", ({ text }) => lines.push(text));
  window.signal = {
    blasts,
    hear(secs) {
      lines.length = 0;
      for (let t = 0; t < secs; t += 0.05) G.hud.update(0.05);
      return lines.slice();
    },
    charges: () => props().filter((o) => o.name === "charge" && o.visible).map((o) => o.position.toArray().map((v) => +v.toFixed(1))),
    look: () => ({
      text: SLMissions.text,
      lean: SLShip.lean,
      roll: SLShip.view(G, -Math.PI / 2, 0).roll,
      state: G.game.state,
      reason: SLCampaign.deadReason,
      bar: !!document.querySelector(".sl-bar.escape"),
    }),
    quiet() {
      G.enemies.clear();
      G.game.run.queue.length = 0;
    },
    pass(secs) {
      for (let t = 0; t < secs; t += 0.05) {
        signal.quiet();
        T.sim(1);
      }
      return signal.look();
    },
    toEscape() {
      T.start("sink-the-signal");
      while (SLMissions.taskType !== "escape") SLMissions.debugSkip();
      signal.light();
    },
    light() {
      signal.quiet();
      T.holdAt(T.marker("detonator").pos, 1.6);
    },
    killBoss() {
      const boss = SLBosses.list[0];
      T.killBoss(boss);
      T.tick(2);
      return { kind: boss.kind, alive: boss.alive };
    },
    sprint(points) {
      const { update } = G.player;
      let frames = 0;
      G.player.update = function (dt) {
        frames++;
        return update.call(this, dt);
      };
      const missed = T.stride(points, { sprint: true }).findIndex((p) => !p.there);
      G.player.update = update;
      return { missed, secs: frames / 60 };
    },
  };
};

async function sinkTheSignal(page) {
  await page.evaluate(signalHelpers);
  const r = await page.evaluate((route) => {
    const G = __G;
    T.start("sink-the-signal");
    const sites = SLMissions.markers().map((m) => m.pos.clone());
    const escape = SLOperations.OPS.find((op) => op.id === "sink-the-signal").tasks.find((task) => task.type === "escape");
    const out = { seconds: escape.seconds, first: { ...signal.look(), charges: signal.charges(), island: SLIsland.amount } };
    signal.blasts.length = 0;
    for (const pos of sites) {
      T.god();
      signal.quiet();
      T.holdAt(pos, 1.9);
    }
    out.planted = { count: signal.charges().length, explosions: signal.blasts.length, places: signal.charges() };
    out.boss = signal.killBoss();
    out.afterBoss = signal.look();
    signal.hear(0.5);
    signal.light();
    out.heard = signal.hear(1);
    out.lit = { ...signal.look(), markers: SLMissions.markers().map((m) => m.label), charges: signal.charges().length };
    const { maxHealth } = G.player;
    const [startX, startZ] = SLShip.SPOTS.controlRoom;
    T.place(startX, 0, startZ);
    out.run = signal.sprint(route);
    T.place(startX, 0, startZ);
    signal.blasts.length = 0;
    G.player.invulnerable = false;
    G.player.health = maxHealth;
    const barrels = G.explosives.count();
    out.half = signal.pass(escape.seconds * 0.45);
    G.sway = false;
    out.still = signal.look();
    G.sway = true;
    G.game.pause();
    out.paused = signal.pass(5);
    G.game.resume();
    T.place(15, 0, 1);
    out.end = signal.pass(escape.seconds * 0.45);
    out.unhurt = G.player.health === maxHealth && G.explosives.count() === barrels;
    out.blasts = signal.blasts.map(({ at, player }) => ({
      away: Math.hypot(at.x - player.x, at.z - player.z),
      ahead: at.x - player.x,
      height: at.y,
    }));
    const { x, z } = G.level.extraction.pos;
    T.place(x - 1, 0, z);
    T.sim(1);
    out.left = signal.look();
    T.sim(32);
    SLScenes.skip();
    out.results = { state: G.game.state, heard: signal.hear(1) };

    signal.toEscape();
    const text = SLMissions.text;
    signal.pass(escape.seconds * 0.95);
    out.leans = [SLShip.lean];
    for (let i = 0; i < 60 && G.game.state === "playing"; i++) out.leans.push(signal.pass(0.05).lean);
    for (let i = 0; i < 80; i++) out.leans.push(signal.pass(0.05).lean);
    out.late = signal.look();
    out.late.was = text;
    T.start("sink-the-signal");
    out.restarted = { ...signal.look(), charges: signal.charges().length };
    signal.toEscape();
    out.before = signal.pass(10);
    G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
    out.quit = signal.look();
    return out;
  }, [[-21.5, 0], [-17.2, 0], [-17.2, 3.2], [-10, 3.2], [-1.5, 2.6], [6, 2.6], [9, 3.1], [14.4, 3.1], [16, 0.4], [24, 1.4], [30, 4.6], [33, 5.4], [36, 5.2]]);
  const { first, planted, boss, afterBoss, lit, run, half, still, paused, end, left, late, restarted, before, quit } = r;
  assert.equal(first.text, "Plant the charges in the hull (0/3)");
  assert.deepEqual([first.charges, first.island], [[], 1]);
  assert.equal(planted.count, 3);
  assert.equal(planted.explosions, 0);
  assert.ok(planted.places.every(([, y]) => y < 0.6), `a charge is not on the ground floor: ${JSON.stringify(planted.places)}`);
  assert.deepEqual(boss, { kind: "albatross", alive: false });
  assert.equal(afterBoss.text, "Light the fuses in the control room");
  assert.match(lit.text, /^Get to the bow ladder — \d+s$/);
  assert.deepEqual([lit.bar, lit.markers, lit.charges], [true, ["Ladder"], 3]);
  assert.deepEqual(r.heard, ["Down the ladder. Now."], "the call to run is not heard when the fuses are lit");
  assert.equal(run.missed, -1, "the way to the ladder is blocked");
  assert.equal(r.seconds, 20);
  assert.ok(run.secs > 5 && run.secs < r.seconds - 4, `the run takes ${run.secs} of ${r.seconds} s`);
  assert.ok(half.lean > 0 && end.lean > half.lean);
  assert.ok(end.lean <= 7 && half.roll < 0 && end.roll < half.roll, "the view does not lean to starboard");
  assert.equal(still.roll, 0);
  assert.deepEqual([paused.text, paused.lean], [half.text, half.lean], "pausing does not stop the countdown");
  assert.ok(r.blasts.length >= (r.seconds * 0.9) / 4, `${r.blasts.length} explosions in ${r.seconds * 0.9} s`);
  assert.ok(r.blasts.every((b) => b.away >= 8 && b.ahead < 0), `an explosion is close or in the way: ${JSON.stringify(r.blasts)}`);
  assert.equal(r.unhurt, true, "the explosions hurt the player or set off barrels");
  assert.deepEqual([left.state, left.lean, left.bar], ["scene", 0, false]);
  assert.deepEqual(r.results, { state: "complete", heard: ["Breacher is clear. The Kittiwake is gone."] });
  assert.equal(late.state, "dead");
  assert.match(late.reason, /went down with the ship/);
  assert.ok(Math.max(...r.leans) > 6 && r.leans.at(-1) < 0.05, `the death screen still leans ${r.leans.at(-1)} degrees`);
  assert.ok(r.leans.every((lean, i) => !i || r.leans[i - 1] - lean < 0.6), "the view jumps upright on death");
  assert.equal(restarted.lean, 0);
  assert.deepEqual([restarted.bar, restarted.text, restarted.charges], [false, first.text, 0]);
  assert.ok(before.lean > 1 && before.bar);
  assert.deepEqual([quit.lean, quit.bar], [0, false], "quitting leaves the ship leaning");
  return run.secs;
}

async function islandStaysOutOfOtherRuns(page) {
  const seen = await page.evaluate(() => {
    const G = __G;
    const out = { full: [], after: {} };
    const after = (name, act) => {
      out.full.push(drift.revealed());
      act();
      out.after[name] = SLIsland.amount;
    };
    after("quiet-boarding", () => T.start("quiet-boarding"));
    after("holdout", () => {
      SLCampaign.state.holdoutArea = "ship";
      G.game.start({ skipIntro: true, mode: "holdout" });
    });
    after("death", () => {
      G.player.invulnerable = false;
      G.player.damage(1e4, null, "fail");
      T.sim(40);
    });
    after("quit", () => {
      G.game.pause();
      document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
    });
    out.full.push(drift.revealed());
    return out;
  });
  assert.deepEqual(seen.full, [1, 1, 1, 1, 1]);
  assert.deepEqual(seen.after, { "quiet-boarding": 0, holdout: 0, death: 0, quit: 0 });

  const yard = await page.evaluate(async () => {
    signal.toEscape();
    const leaning = signal.pass(10).lean;
    await SLAreas.ensure("yard");
    const swapped = { ...drift.look(), leaning, lean: SLShip.lean, bar: signal.look().bar };
    T.start("first-light");
    return { swapped, amount: drift.pass(1).island };
  });
  assert.deepEqual([yard.swapped.island, yard.swapped.shown, yard.amount], [0, false, 0], "the island follows the player to the yard");
  assert.ok(yard.swapped.leaning > 1);
  assert.deepEqual([yard.swapped.lean, yard.swapped.bar], [0, false], "an area swap leaves the escape running");
}

async function islandModel(page) {
  const seen = await page.evaluate(() => {
    const G = __G;
    const op = SLOperations.byId["quiet-boarding"];
    const out = { full: drift.revealed(), far: drift.size(), inTheWay: drift.inTheWay(), sea: SLShip.shape.seaY, reach: G.camera.far };
    out.triangles = 0;
    drift.model().traverse((o) => o.isMesh && (out.triangles += o.geometry.index.count / 3));
    op.island = "near";
    try {
      T.start("quiet-boarding");
      out.near = { ...drift.look(), ...drift.size() };
      const light = drift.model().getObjectByName("signal");
      out.lights = [light.visible];
      for (const on of [true, false, true]) {
        SLIsland.signal(on);
        out.lights.push(light.visible);
      }
      G.game.clearField();
      G.level.root.position.y = -30;
      out.sinking = { ...drift.look(), ...drift.size() };
      G.level.root.position.y = 0;
    } finally {
      delete op.island;
    }
    T.start("quiet-boarding");
    out.next = { island: SLIsland.amount, light: drift.model().getObjectByName("signal").visible };
    return out;
  });
  const { far, near, sinking } = seen;
  assert.deepEqual(seen.inTheWay, [], "something on the bow hides the island");
  assert.ok(seen.triangles < 2000, `${seen.triangles} triangles`);
  assert.ok(far.x > 400 && Math.abs(far.z) < 20, "the island is not due east");
  assert.ok(Math.hypot(near.x, near.width / 2) + 60 < seen.reach, "the island is cut off by the far distance");
  assert.ok(far.low < seen.sea && near.low < seen.sea, "the island floats above the sea");
  assert.deepEqual([near.island, near.shown], [1, true]);
  assert.ok(Math.abs(near.width / far.width - 1.8) < 0.01, `near is ${near.width / far.width} times wider`);
  assert.deepEqual(seen.lights, [false, true, false, true]);
  assert.deepEqual([sinking.island, sinking.low], [1, near.low], "the island goes down with the ship");
  assert.deepEqual(seen.next, { island: 0, light: false });
}

module.exports = {
  name: "storyline",
  async run(browser) {
    const save = { version: 3, open: ["black-water", "bad-cargo", "dead-drift"], cleared: [], best: {}, op: "black-water", gunCredit: "2.7" };
    const { page, errors } = await openGame(browser, { storage: { [SAVE]: save } });
    await gunCredit(page);
    await blackWater(page);
    await badCargo(page);
    await deadDrift(page);
    await islandModel(page);
    const secs = await sinkTheSignal(page);
    await islandStaysOutOfOtherRuns(page);
    assert.deepEqual(errors, []);
    await page.close();
    return ["the quay hold waits for Ilya, then sends waves until the engine is warm", "both docks in the lanes can be passed, wrecked and walked over, and leave no trace in the enemy grid", "three charges on the ground floor, then the island fades in over 8 s and leaves no trace in the next run", `the charges, the Albatross and the escape: ${secs.toFixed(1)} s at a sprint from the control room to the ladder`, "earned gun credit is a whole number and counts in the unlock text"];
  },
};
