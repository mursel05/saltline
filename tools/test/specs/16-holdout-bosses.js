const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

const bossWaves = async (area) => {
  const G = __G;
  const run = G.game.run;
  const out = [];
  const goals = new Set();
  const { setObjective } = G.hud;
  G.hud.setObjective = (text) => (goals.add(text), setObjective.call(G.hud, text));
  document.querySelector('[data-sl="holdout"]').click();
  document.querySelector(`[data-area="${area}"]`).click();
  await G.game.start({ skipIntro: true, mode: "holdout" });
  for (const w of [4, 5, 10, 15]) {
    T.god();
    G.enemies.clear();
    SLBosses.clear();
    run.queue.length = 0;
    run.wave = w - 1;
    run.waveOn = !1;
    run.breakT = 0.01;
    T.sim(1);
    const b = SLBosses.list.find((x) => x.alive);
    const r = { wave: run.wave, kind: b ? b.kind : null, hp: b ? b.maxHp : 0, escorts: run.queue.length, area: SLAreas.current };
    if (b) {
      r.standing = G.physics.area.groundAt(b.pos.x, b.pos.z) && (b.kind === "albatross" || G.physics.nav.isWalkable(b.pos.x, b.pos.z));
      run.queue.length = 0;
      for (const e of G.enemies.list.slice()) e.isBoss || (e.alive && e.damage(1e5, e.pos, new G.THREE.Vector3(0, 1, 0), "body"));
      T.sim(4);
      r.heldOpen = run.waveOn;
      let before = run.score;
      let scored = 0;
      const off = G.events.on("enemy:killed", (x) => x.enemy === b && (scored = run.score - before));
      b.state = "walk";
      b.kind === "albatross" && (b.state = "assault");
      for (let i = 0; i < 30 && b.alive; i++) b.damage(b.maxHp, b.pos.clone(), new G.THREE.Vector3(0, 0, 1), "weak");
      for (let i = 0; i < 200 && run.waveOn; i++) {
        run.queue.length = 0;
        b.alive && (before = run.score);
        for (const e of G.enemies.list.slice()) e.alive && e.damage(1e5, e.pos, new G.THREE.Vector3(0, 1, 0), "body");
        T.god();
        T.sim(1);
      }
      r.ended = !run.waveOn;
      r.scored = scored;
      typeof off === "function" && off();
    }
    out.push(r);
  }
  G.hud.setObjective = setObjective;
  document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  return { waves: out, goals: [...goals] };
};

const areaPicker = async () => {
  const out = {};
  document.querySelector('[data-sl="holdout"]').click();
  for (const area of [null, "ship", "yard"]) {
    area && document.querySelector(`[data-area="${area}"]`).click();
    out[area || "first"] = {
      pressed: [...document.querySelectorAll('[data-area][aria-pressed="true"]')].map((b) => b.dataset.area),
      best: document.querySelector(".sl-d-best").textContent,
      premise: document.querySelector(".sl-d-premise").textContent,
    };
  }
  document.querySelector('[data-area="ship"]').click();
  await __G.game.start({ skipIntro: true, mode: "holdout" });
  __G.game.run.score = 321;
  T.sim(1);
  __G.player.damage(1e5, __G.player.pos.clone(), "fail");
  T.sim(60);
  out.after = { screen: T.screen(), yard: localStorage.getItem("saltline.holdout.best"), ship: localStorage.getItem("saltline.holdout.best.ship"), run: JSON.parse(localStorage.getItem("saltline.runs")).runs.pop().opName };
  return out;
};

async function choosesArea(browser) {
  const { page, errors } = await openGame(browser, { params: { step: "1" }, storage: { "saltline.holdout.best": 4200 } });
  const picked = await page.evaluate(areaPicker);
  assert.deepEqual([picked.first.pressed, picked.ship.pressed, picked.yard.pressed], [["yard"], ["ship"], ["yard"]]);
  assert.match(picked.first.best, /4,200/, "the old best score is gone");
  assert.match(picked.yard.best, /4,200/);
  assert.match(picked.ship.best, /No score yet/, "the yard's best score shows under Ship");
  assert.match(picked.ship.premise, /Kittiwake/);
  assert.deepEqual([picked.after.screen, picked.after.yard, picked.after.ship], ["dead", "4200", "321"], "a score on the ship is not kept apart");
  assert.match(picked.after.run, /Ship/, "the run log does not say the run was on the ship");
  await reloadGame(page);
  const kept = await page.evaluate(() => {
    document.querySelector('[data-sl="holdout"]').click();
    return document.querySelector('[data-area][aria-pressed="true"]').dataset.area;
  });
  assert.equal(kept, "ship", "the chosen area is forgotten");
  assert.deepEqual(errors, []);
  await page.close();
}

function checkWaves({ waves, goals }, area) {
  assert.ok(goals.includes(area === "ship" ? "Hold the deck" : "Hold the berth"), `objectives on the ${area}: ${goals}`);
  assert.ok(waves.every((w) => w.area === area), `Holdout on the ${area} ran in ${waves.map((w) => w.area)}`);
  assert.equal(waves[0].kind, null, "wave 4 has a boss");
  assert.deepEqual(waves.slice(1).map((w) => w.kind), ["mastiff", "albatross", "mastiff"]);
  assert.ok(waves[1].hp < waves[3].hp, "the wave 15 Mastiff is not tougher than the wave 5 one");
  for (const w of waves.slice(1)) {
    assert.ok(w.standing, `the wave ${w.wave} boss starts inside something on the ${area}`);
    assert.ok(w.escorts > 0, `wave ${w.wave} has no escorts`);
    assert.ok(w.heldOpen, `wave ${w.wave} ended with its boss alive`);
    assert.ok(w.scored >= 2000, `the wave ${w.wave} boss scored ${w.scored}`);
    assert.ok(w.ended, `wave ${w.wave} never ended after the boss died`);
  }
}

module.exports = {
  name: "holdout-bosses",
  async run(browser) {
    const notes = [];
    await choosesArea(browser);
    notes.push("Yard and Ship can be chosen, and each keeps its own best score");
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    for (const area of ["yard", "ship"]) {
      const played = await page.evaluate(bossWaves, area);
      checkWaves(played, area);
      notes.push(`holdout bosses, ${area}: ${played.waves.slice(1).map((w) => `${w.wave} ${w.kind} ${w.hp} hp`).join(", ")}`);
    }

    assert.deepEqual(errors, []);
    await page.close();

    const old = await openGame(browser, {
      storage: {
        "saltline.campaign.v1": {
          cleared: ["first-light", "dry-tanks", "dockworker"],
          best: { "first-light": { time: 200, rating: "Sharp" } },
          op: "kennel-master",
          primary: "pac9",
          sidearm: "pac4",
          equip: "turret",
          stars: { "first-light": ["time", "quiet"] },
          upgrades: { armor: 3, hands: 2, mags: 2, pouch: 2 },
        },
        "saltline.touch": { custom: { landscape: { equip: { x: 0.5, y: 0.5, s: 1 } } } },
      },
    });
    const kept = await old.page.evaluate(() => {
      document.querySelector('[data-sl="campaign"]').click();
      const text = document.querySelector(".sl-ops").textContent;
      const out = { progress: document.querySelector(".sl-progress").textContent, total: SLOperations.OPS.length, op: SLCampaign.state.op, best: SLCampaign.state.best["first-light"].time, text };
      T.start("first-light");
      out.max = __G.player.maxHealth;
      out.mag = __G.weapon.slots[0].magSize;
      out.nades = SLThrow.counts;
      return out;
    });
    assert.equal(kept.progress, `3 / ${kept.total} cleared`);
    assert.equal(kept.op, "kennel-master");
    assert.equal(kept.best, 200);
    assert.ok(!/★|upgrade|equipment|turret/i.test(kept.text), "the operation screen still mentions stars, upgrades or equipment");
    assert.deepEqual([kept.max, kept.mag, kept.nades], [100, 30, { frag: 2, smoke: 2 }], "an old save still gets bought upgrades");
    assert.deepEqual(old.errors, []);
    await old.page.close();
    notes.push("saves with stars, upgrades and equipment keep their progress and play with standard gear");

    return notes;
  },
};
