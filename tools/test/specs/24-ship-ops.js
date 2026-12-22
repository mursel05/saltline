const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const ACT_IV = ["quiet-boarding", "passenger", "sink-the-signal"];
const BEFORE = ["first-light", "dry-tanks", "dockworker", "last-light", "kennel-master", "storm-surge", "blackout", "iron-gulls", "black-water"];

const TO_THE_BOW = [[6, 2.6], [9, 3.1], [14.4, 3.1], [16, 0.4], [24, 1.4], [30, 4.6], [33, 5.4], [37, 5]];

const unlocked = () => {
  document.querySelector('[data-sl="campaign"]').click();
  const open = [...document.querySelectorAll(".sl-opc:not(.locked)")].map((b) => b.dataset.op);
  document.querySelector('[data-sl="back"]').click();
  return open;
};

async function saves(browser) {
  const old = await openGame(browser, { storage: { [SAVE]: { cleared: BEFORE, best: {}, op: "black-water", primary: "pac9", sidearm: "pac4" } } });
  assert.deepEqual(await old.page.evaluate(unlocked), [...BEFORE, "quiet-boarding", "saltline-zero"], "an old save that had reached the finale lost it");
  await old.page.evaluate(() => {
    document.querySelector('[data-sl="campaign"]').click();
    document.querySelector('[data-op="dry-tanks"]').click();
  });
  await reloadGame(old.page);
  assert.ok((await old.page.evaluate(unlocked)).includes("saltline-zero"), "the finale locks again after the old save is written once");
  assert.deepEqual(old.errors, []);
  await old.page.close();

  const fresh = await openGame(browser);
  const run = await fresh.page.evaluate((before) => {
    for (const id of before) {
      SLCampaign.state.op = id;
      SLCampaign.beginRun();
      SLCampaign.complete(300, "Clean");
    }
    return { next: SLCampaign.next(), op: SLOperations.current.id };
  }, BEFORE);
  assert.deepEqual(run, { next: true, op: "quiet-boarding" }, "Act IV does not follow Black Water");
  assert.deepEqual(await fresh.page.evaluate(unlocked), [...BEFORE, "quiet-boarding"]);
  await reloadGame(fresh.page);
  assert.deepEqual(await fresh.page.evaluate(unlocked), [...BEFORE, "quiet-boarding"], "a new save opens the finale without Act IV");
  assert.deepEqual(fresh.errors, []);
  await fresh.page.close();
}

const helpers = () => {
  const G = __G;
  const log = { said: [], goals: new Set(), labels: new Set() };
  const { radio, message, setObjective, setMarkers } = G.hud;
  G.hud.radio = (line, ...rest) => (log.said.push(line), radio.call(G.hud, line, ...rest));
  G.hud.message = (line, ...rest) => (log.said.push(line), message.call(G.hud, line, ...rest));
  G.hud.setObjective = (line) => (log.goals.add(line), setObjective.call(G.hud, line));
  G.hud.setMarkers = (list) => (list.forEach((m) => log.labels.add(m.label)), setMarkers.call(G.hud, list));
  const look = (at) => (G.player.yaw = Math.atan2(G.player.pos.x - at.x, G.player.pos.z - at.z));
  const quell = () => {
    T.god();
    for (const e of G.enemies.list) !e.isBoss && e.alive && e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
  };
  window.S = {
    log,
    quell,
    walk(points) {
      T.god();
      const missed = T.stride(points, { secs: 14 }).findIndex((p) => !p.there);
      return missed < 0 ? null : `stuck on the way to ${points[missed]}, at ${G.player.pos.toArray().map((v) => v.toFixed(1))}`;
    },
    hold(at, secs) {
      look(at);
      window.__hold = true;
      T.sim(Math.ceil(secs / 0.05));
      window.__hold = false;
      T.sim(2);
    },
    leave() {
      const { x, z } = G.level.extraction.pos;
      T.place(x - 1, 0, z);
      T.god();
      T.sim(4);
      return G.game.state;
    },
    report: () => ({ said: log.said.splice(0), goals: [...log.goals], labels: [...log.labels] }),
  };
};

const quietBoarding = (toTheBow) => {
  const G = __G;
  const { climbs } = SLShip.SPOTS;
  const relay = (id) => G.level.objectives.find((r) => r.id === id).pos;
  const out = { relays: G.level.objectives.map((r) => r.id), phase: SLStealth.phase, patrols: G.enemies.list.filter((e) => e.alive).length, start: G.player.pos.toArray() };
  G.enemies.clear();
  const steps = [
    [[[-31.8, 0], [-21.5, 0], [-21.5, 3.4], [-19.9, 3.3]], "relay_s1"],
    [[[-21.4, 5], ...climbs.inside.slice(1), [-23, 5], [-23, -7.9]], "relay_s3"],
    [[[-27.4, -8], [-27.4, -11.4], [-26, -10.5], [-18.2, -10.5], [-17.2, -3], [-1.7, -3], [-1.5, 0]], "relay_s2"],
  ];
  out.walked = steps.map(([points, id]) => {
    const problem = S.walk(points);
    S.hold(relay(id), 2.7);
    G.enemies.clear();
    return problem || G.game.run.cut;
  });
  out.alarm = SLStealth.phase;
  out.out = S.walk([[-1.5, 2.4], ...toTheBow]);
  T.sim(4);
  return { ...out, state: G.game.state, ...S.report() };
};

const passenger = (toTheBow) => {
  const G = __G;
  const held = T.marker("hostage").pos;
  const out = { seat: held.toArray(), reachable: G.physics.nav.isWalkable(-27.6, 6.1) };
  T.place(-28, 0, 6.15);
  S.hold(held, 2.9);
  out.freed = SLMissions.escortPending || SLMissions.text;
  const off = [];
  const follow = (points) =>
    points.find(([x, z]) => {
      for (let i = 0; i < 200 && Math.hypot(G.player.pos.x - x, G.player.pos.z - z) > 0.35; i++) {
        S.quell();
        T.stride([[x, z]], { secs: 0.1 });
        T.sim(2);
        const at = T.marker("hostage");
        if (at && (Math.abs(at.pos.y) > 0.6 || !SLShip.shape.groundAt(at.pos.x, at.pos.z))) off.push(at.pos.toArray().map((v) => +v.toFixed(1)));
      }
      return Math.hypot(G.player.pos.x - x, G.player.pos.z - z) > 0.35;
    }) || null;
  out.blocked = follow([[-28, 3], [-28, 0], [-17.2, 0], [-17.2, 3.2], [-10, 3.2], [-1.5, 2.6], ...toTheBow]);
  for (let i = 0; i < 60 && G.game.state === "playing"; i++) (S.quell(), T.sim(4));
  out.off = off.slice(0, 3);
  return { ...out, state: G.game.state, ...S.report() };
};

const sinkTheSignal = () => {
  const G = __G;
  const gens = SLMissions.markers().filter((m) => m.id.startsWith("gen")).map((m) => m.pos.clone());
  const out = { gens: gens.map((p) => p.toArray().map((v) => +v.toFixed(1))) };
  T.place(gens[0].x, 2.9, gens[0].z);
  T.god();
  T.sim(2);
  out.through = !!SLMissions.prompt;
  out.planted = gens.map((p) => {
    const before = T.marker("gen").id;
    const [dx, dz] = [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].find(([x, z]) => G.physics.nav.isWalkable(p.x + x, p.z + z));
    T.place(p.x + dx, 0, p.z + dz);
    S.quell();
    S.hold(p, 2);
    const next = T.marker("gen");
    return !next || next.id !== before;
  });
  T.place(0, 0, 0);
  for (let i = 0; i < 80 && !SLBosses.list[0]; i++) (S.quell(), T.sim(4));
  const boss = SLBosses.list[0];
  out.boss = boss && boss.kind;
  T.place(14.4, 0, 0);
  const start = boss.pos.clone();
  const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let attacks = 0;
  let winding = false;
  let farthest = 0;
  let roamed = 0;
  let outside = 0;
  for (let i = 0; i < 400; i++) {
    S.quell();
    T.sim(2);
    farthest = Math.max(farthest, apart(boss.pos, G.player.pos));
    roamed = Math.max(roamed, apart(boss.pos, start));
    const wind = boss.state.endsWith("-wind");
    wind && !winding && attacks++;
    winding = wind;
    (boss.pos.y < -0.1 || !SLShip.shape.groundAt(boss.pos.x, boss.pos.z)) && outside++;
  }
  Object.assign(out, { farthest: +farthest.toFixed(1), roamed: +roamed.toFixed(1), attacks, outside });
  for (let i = 0; i < 40 && boss.alive; i++) boss.damage(boss.maxHp * 0.2, boss.pos.clone(), new G.THREE.Vector3(0, 0, -1), "weak");
  S.quell();
  T.sim(20);
  return { ...out, state: S.leave(), ...S.report() };
};

async function playAct(browser) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" }, viewport: { width: 480, height: 270 } });
  await page.evaluate(helpers);
  const played = {};
  for (const [id, play] of [["quiet-boarding", quietBoarding], ["passenger", passenger], ["sink-the-signal", sinkTheSignal]]) {
    await page.evaluate((id) => T.start(id, { quiet: true }), id);
    assert.deepEqual(await page.evaluate(() => [SLAreas.current, SLOperations.current.id, __G.game.state]), ["ship", id, "playing"], `${id} did not start on the ship`);
    played[id] = await page.evaluate(play, TO_THE_BOW);
    assert.equal(played[id].state, "complete", `${id} cannot be finished: ${JSON.stringify(played[id])}`);
  }

  const quiet = played["quiet-boarding"];
  assert.deepEqual(quiet.relays, ["relay_s1", "relay_s2", "relay_s3"]);
  assert.equal(quiet.phase, "quiet", "the boarding starts loud");
  assert.ok(quiet.patrols >= 2, `only ${quiet.patrols} machines on patrol`);
  assert.deepEqual(quiet.walked, [1, 2, 3], "the relays cannot be reached on foot");
  assert.equal(quiet.alarm, "quiet", "cutting relays unseen raises the alarm");
  assert.equal(quiet.out, null);

  const escort = played.passenger;
  assert.ok(Math.abs(escort.seat[1]) < 0.6, `the hostage sits at height ${escort.seat[1]}`);
  assert.equal(escort.blocked, null, "the way from the cabins to the ladder is blocked");
  assert.deepEqual(escort.off, [], "the hostage leaves the deck");

  const signal = played["sink-the-signal"];
  assert.equal(signal.gens.length, 2);
  assert.ok(signal.gens.every(([, y]) => y < 1), `a generator stands at ${JSON.stringify(signal.gens)}`);
  assert.equal(signal.through, false, "charges can be planted through the floor above");
  assert.deepEqual(signal.planted, [true, true]);
  assert.equal(signal.boss, "mastiff");
  assert.ok(signal.roamed > 3, `the Mastiff stays within ${signal.roamed} m of where it lands`);
  assert.ok(signal.farthest < 22, `the Mastiff loses the player: ${signal.farthest} m away`);
  assert.ok(signal.attacks >= 5, `the Mastiff attacks only ${signal.attacks} times in 40 s`);
  assert.equal(signal.outside, 0, "the Mastiff leaves the deck");

  for (const [id, { said, goals, labels }] of Object.entries(played)) {
    assert.ok(goals.includes("Get to the bow ladder"), `${id}: ${goals}`);
    assert.ok(labels.includes("Ladder") && !labels.includes("Boat"), `${id}: markers ${labels}`);
    const yardTalk = [...said, ...goals].filter((line) => /quay|shed|to the boat/i.test(line));
    assert.deepEqual(yardTalk, [], `${id} talks about the yard`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

const deployed = (page) => page.waitForFunction(() => !SLAreas.busy && ["intro", "playing"].includes(__G.game.state), null, { timeout: 120000 });

async function deploy(page, id, { twice = false } = {}) {
  await page.evaluate(() => (window.__runs = 0));
  await page.click('[data-sl="campaign"]');
  await page.click(`[data-op="${id}"]`);
  await page.evaluate((twice) => {
    const button = document.querySelector('[data-sl="deploy"]');
    button.click();
    twice && button.click();
  }, twice);
}

async function play(page) {
  assert.equal(await page.evaluate(() => T.finishIntro()), "playing", "the mission does not start after its intro");
}

async function quit(page) {
  await play(page);
  await page.evaluate(() => __G.game.pause());
  await page.click('.m-screen[data-s="paused"] [data-act="totitle"]');
  await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });
}

async function switching(browser) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 960, height: 540 } });
  await page.evaluate(() => {
    window.__runs = 0;
    window.__swaps = 0;
    __G.events.on("game:state", (e) => e.state === "intro" && window.__runs++);
    const { setArea } = __G.physics;
    __G.physics.setArea = (shape) => (window.__swaps++, setArea(shape));
  });
  const now = () => page.evaluate(() => [SLAreas.current, SLOperations.current.id, window.__runs, window.__swaps]);

  await deploy(page, "quiet-boarding", { twice: true });
  await page.evaluate(() => {
    __G.input.locked = true;
    __G.events.emit("input:lock", { locked: true });
  });
  await deployed(page);
  assert.deepEqual(await now(), ["ship", "quiet-boarding", 1, 1], "a double tap on Deploy loads or starts twice");
  const card = await page.evaluate(() => document.querySelector(".loc-card b").textContent);
  assert.match(card, /Kittiwake/, `the location card reads "${card}"`);
  await play(page);
  await page.evaluate(() => {
    __G.input.locked = false;
    __G.events.emit("input:lock", { locked: false });
  });
  assert.equal(await page.evaluate(() => __G.game.state), "paused", "Esc only frees the mouse after a loading screen, the game runs on");
  await page.click('.m-screen[data-s="paused"] [data-act="totitle"]');
  await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });

  await deploy(page, "dry-tanks");
  await deployed(page);
  assert.deepEqual(await now(), ["yard", "dry-tanks", 1, 2]);
  await quit(page);
  await deploy(page, "sink-the-signal");
  await deployed(page);
  assert.deepEqual(await now(), ["ship", "sink-the-signal", 1, 3]);
  await quit(page);
  await deploy(page, "saltline-zero");
  await deployed(page);
  assert.deepEqual(await now(), ["yard", "saltline-zero", 1, 4]);
  await quit(page);
  assert.deepEqual(errors, []);

  await page.evaluate(() => {
    window.__ship = SLAreas.get("ship");
    SLAreas.register("ship", { ...window.__ship, create: async () => Promise.reject(new Error("ship test failure")) });
  });
  await deploy(page, "passenger");
  await page.waitForFunction(() => !SLAreas.busy && document.querySelector(".sl-notice:not([hidden])"), null, { timeout: 120000 });
  const failed = await page.evaluate(() => ({
    area: SLAreas.current,
    state: __G.game.state,
    screen: T.screen(),
    notice: document.querySelector(".sl-notice").textContent,
    shown: !!document.querySelector(".sl-notice").offsetParent,
    runs: window.__runs,
  }));
  assert.deepEqual([failed.area, failed.state, failed.screen, failed.shown, failed.runs], ["yard", "title", "title", true, 0], `after a failed load: ${JSON.stringify(failed)}`);
  assert.match(failed.notice, /Kittiwake/);
  assert.ok(errors.length && errors.every((e) => e.includes("ship test failure")), `unexpected errors: ${errors}`);
  errors.length = 0;
  await page.evaluate(() => SLAreas.register("ship", window.__ship));
  await deploy(page, "passenger");
  await deployed(page);
  assert.deepEqual((await now()).slice(0, 3), ["ship", "passenger", 1], "the ship cannot be tried again after a failed load");
  assert.equal(await page.evaluate(() => document.querySelector(".sl-notice").hidden), true);
  assert.deepEqual(errors, []);
  await page.close();
}

const houndsByTheStairs = () => {
  const G = __G;
  const nav = G.physics.nav;
  const out = { spawns: G.level.enemySpawns.filter((s) => s.type === "ground" && !nav.isWalkable(s.pos.x, s.pos.z)).map((s) => s.pos.toArray()), inside: [], lunges: 0, bites: {} };
  const hounds = [[-22, 11.5], [-24, 12.3], [-27, 12], [-20, 12.4], [-18, 11], [-28.5, 11.6]];
  const stands = [[-23, 0, 11.6], [-26.6, 5.8, 12], [-22.5, 3.6, 10.5], [-20, 1.3, 10.5], [-17, 0, 11.5]];
  for (const s of [-1, 1])
    for (const [px, py, pz] of stands) {
      G.enemies.clear();
      T.place(px, py, s * pz);
      for (const [x, z] of hounds) G.enemies.spawn("hound", new G.THREE.Vector3(x, 0, s * z), { state: "alert" });
      for (let i = 0; i < 300; i++) {
        T.god();
        T.sim(1);
        for (const e of G.enemies.list) {
          if (!e.alive || e.type !== "hound") continue;
          e.es === "lunge" && out.lunges++;
          nav.isWalkable(e.pos.x, e.pos.z) || out.inside.length > 5 || out.inside.push(e.pos.toArray().map((v) => +v.toFixed(2)));
        }
      }
    }
  for (const [name, x, y, z] of [["stairs", -24.5, 5.4, 10.5], ["deck", -24.5, 0, 12.2]]) {
    G.enemies.clear();
    T.place(x, y, z);
    const feet = G.player.pos.y;
    let bites = 0;
    const bite = () => bites++;
    G.events.on("enemy:melee", bite);
    for (const [hx, hz] of [[-24.5, 11.6], [-23.5, 12.2], [-25.5, 11.8]]) G.enemies.spawn("hound", new G.THREE.Vector3(hx, 0, hz), { state: "alert" });
    for (let i = 0; i < 600; i++) {
      T.god();
      G.player.invulnerable = false;
      G.player.health = G.player.maxHealth;
      G.player.pos.set(x, feet, z);
      G.player.vel.set(0, 0, 0);
      T.sim(1);
    }
    G.events.off("enemy:melee", bite);
    out.bites[name] = bites;
  }
  G.enemies.clear();
  T.god();
  return out;
};

async function hulls(browser) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
  await page.evaluate(() => T.start("passenger"));
  const r = await page.evaluate(houndsByTheStairs);
  assert.deepEqual(r.spawns, [], "a Hound spawn point is inside a blocked cell");
  assert.deepEqual(r.inside, [], "Hounds were pushed into the hull, a wall or the outer stairs");
  assert.ok(r.lunges > 0, "no Hound lunged, so the stairs check proves nothing");
  assert.equal(r.bites.stairs, 0, "Hounds on the deck bite a player high on the outer stairs");
  assert.ok(r.bites.deck > 0, "Hounds no longer bite a player beside them on the deck");
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  name: "ship-ops",
  async run(browser) {
    const probe = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
    const ids = await probe.page.evaluate(() => SLOperations.OPS.map((o) => o.id));
    await probe.page.close();
    for (const id of ACT_IV) assert.ok(ids.includes(id), `unknown operation ${id}`);
    assert.deepEqual(ids, [...BEFORE, ...ACT_IV, "saltline-zero"]);
    await saves(browser);
    await playAct(browser);
    await switching(browser);
    await hulls(browser);
    return ["Hounds stay out of the hull, walls and stairs, and cannot bite a player above them","all three operations can be walked and finished", "old saves keep the finale, new ones earn it", "yard and ship alternate from the menu, and a failed load comes back with a message"];
  },
};
