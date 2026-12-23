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
        markers: SLMissions.markers().map((m) => m.label),
      };
    };
    const stand = (x, z, ticks) => {
      T.god();
      T.tp(x, z);
      T.tick(ticks);
      return look();
    };
    T.start("black-water");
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
    return { freed, alone, boarded, aboard, left, back, end: { state: G.game.state } };
  });
  const { freed, alone, boarded, aboard, left, back, end } = run;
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
    return SLArsenal.GUNS.map((g) => {
      const button = document.querySelector(`.sl-gun[data-gun="${g.id}"]`);
      return { unlock: g.unlock || 0, locked: button.classList.contains("locked"), text: button.querySelector("small").textContent };
    });
  });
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
  window.cargo = {
    SITES: [[-1.4, 0], [15.6, -3.4]],
    PYLONS: [[-1.3, 1.15], [15.7, -2.25]],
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
      G.enemies.clear();
      T.place(x, 0, z);
      sites.forEach((s) => ((s.out = []), (s.spawnT = s.i === i ? 0 : 60)));
      T.tick(1);
      const hound = G.enemies.list.find((e) => e.alive);
      if (!hound) return "nothing printed";
      if (apart(hound.pos, sites[i].pos) > 2.5) return `printed ${apart(hound.pos, sites[i].pos).toFixed(1)} m from the dock`;
      return nav.isWalkable(hound.pos.x, hound.pos.z) ? cargo.chase(hound, [x, z], 25) : `printed inside a wall at ${hound.pos.toArray()}`;
    },
    cross(from, to) {
      G.enemies.clear();
      return cargo.chase(G.enemies.spawn("hound", V(...from), { state: "alert" }), to, 8);
    },
    walk(points) {
      T.god();
      const missed = T.stride(points, { secs: 14 }).findIndex((p) => !p.there);
      return missed < 0 ? null : `stuck on the way to ${points[missed]}, at ${G.player.pos.toArray().map((v) => v.toFixed(1))}`;
    },
    shoot(i) {
      const s = SLMissions.current.sites[i];
      const eye = G.player.pos.clone();
      eye.y += 1.6;
      const pad = s.boxes[0];
      const dir = pad.min.clone().add(pad.max).multiplyScalar(0.5).sub(eye).normalize();
      for (let shot = 0; shot < 80 && s.alive; shot++) G.combat.playerShot(eye, dir, { damage: 30 });
      T.god();
      T.sim(2);
      return !s.alive;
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
    G.enemies.clear();
    T.place(pos.x, 0, pos.z);
    const out = {};
    out.toFirst = cargo.walk([[-31.8, 0], [-17.2, 0], [-17.2, 3.2], [-10, 3.2], [0, 3], [0, -3], [0, 3]]);
    out.first = cargo.shoot(0);
    out.halfway = { blocked: cargo.blocked(), text: SLMissions.text };
    out.overFirst = cargo.cross([-1.4, -3.4], [-1.4, 4]);
    out.toSecond = cargo.walk([[0, -2.4], [9, -2.2], [13.4, -2.2], [13.4, -5.4], [17.8, -5.4], [17.8, -1.2], [13.4, -1.2]]);
    out.second = cargo.shoot(1);
    const alphas = G.enemies.list.filter((e) => e.alive && e.elite);
    out.alphas = alphas.map((e) => Math.round(Math.hypot(e.pos.x - 27, e.pos.z - 2.6)) <= 4);
    out.hunt = SLMissions.text;
    alphas.forEach((e) => e.damage(1e5, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body"));
    T.sim(2);
    out.around = cargo.around();
    out.overSecond = cargo.cross([19.6, -3.4], [11.6, -2.4]);
    G.enemies.clear();
    out.toBow = cargo.walk(toTheBow);
    T.sim(4);
    return { ...out, state: G.game.state };
  }, [[16, 0.4], [24, 1.4], [30, 4.6], [33, 5.4], [37, 5]]);
  assert.equal(played.toFirst, null);
  assert.equal(played.first, true, "the dock between the stacks cannot be destroyed");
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
  await page.evaluate(() => {
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  await page.waitForFunction(() => T.screen() === "title", null, { timeout: 60000 });
  assert.deepEqual(await page.evaluate(() => cargo.around()), before.around, "a dock still blocks enemy paths after quitting");
}

module.exports = {
  name: "storyline",
  async run(browser) {
    const save = { version: 3, open: ["black-water", "bad-cargo"], cleared: [], best: {}, op: "black-water", gunCredit: "2.7" };
    const { page, errors } = await openGame(browser, { storage: { [SAVE]: save } });
    await gunCredit(page);
    await blackWater(page);
    await badCargo(page);
    assert.deepEqual(errors, []);
    await page.close();
    return ["the quay hold waits for Ilya, then sends waves until the engine is warm", "both docks in the lanes can be passed, wrecked and walked over, and leave no trace in the enemy grid", "earned gun credit is a whole number and counts in the unlock text"];
  },
};
