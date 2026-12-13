const assert = require("assert/strict");
const { openGame, reloadGame } = require("../harness");

module.exports = {
  name: "stars-upgrades",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, {
      params: { step: "1" },
      storage: { "saltline.campaign.v1": { cleared: ["first-light", "dry-tanks"], best: { "first-light": { time: 200, rating: "Clean" }, "dry-tanks": { time: 400, rating: "Steady" } }, op: "dockworker" } },
    });

    const shape = await page.evaluate(() => ({
      goals: SLOperations.OPS.map((o) => [o.id, SLStars.goals(o).length, SLStars.goals(o).every((g) => g.text && !/undefined|NaN/.test(g.text)), !!SLStars.goals(o).find((g) => g.id === "quiet") === SLStealth.supports(o)]),
      total: SLCampaign.starTotal(),
      cost: SLUpgrades.LIST.reduce((s, u) => s + u.costs.reduce((a, b) => a + b, 0), 0),
    }));
    for (const [id, count, ok, quiet] of shape.goals) {
      assert.equal(count, 3, `${id} has ${count} stars`);
      assert.ok(ok, `${id} has a broken goal text`);
      assert.ok(quiet, `${id}: the quiet star does not match its opening`);
    }
    assert.equal(shape.total, 1, "an old save with a fast time should start with its time star only");
    assert.ok(shape.cost <= 30, `upgrades cost ${shape.cost}, more than the 30 stars in the game`);
    notes.push(`10 ops × 3 stars; every upgrade costs ${shape.cost} of 30; old saves keep the time star`);

    const perfect = await page.evaluate(() => {
      T.start("dockworker", { quiet: true });
      T.god();
      SLCampaign.complete(200, "Surgical", 0.8);
      return { stars: SLCampaign.starsOf(SLOperations.byId.dockworker), total: SLCampaign.starTotal(), shown: document.querySelectorAll(".sl-debrief-stars .got.new").length };
    });
    assert.deepEqual(perfect.stars, ["time", "quiet", "unhurt"]);
    assert.equal(perfect.total, 4);
    assert.equal(perfect.shown, 3, "the debrief does not show the three new stars");

    const messy = await page.evaluate(() => {
      const out = {};
      T.start("first-light", { quiet: true });
      SLStealth.raise("shot");
      out.alarm = SLStars.evaluate(100, 1);
      T.start("first-light", { quiet: true });
      __G.events.emit("player:hitEnemy", { takedown: !0, melee: !0, killed: !0, enemy: { type: "hound" } });
      out.takedown = SLStars.evaluate(9999, 0);
      T.start("last-light", { quiet: true });
      __G.player.invulnerable = !1;
      __G.player.damage(60, null, "hound");
      out.sixty = SLStars.evaluate(9999, 0);
      __G.player.heal(100);
      __G.player.damage(60, null, "hound");
      out.hurt = SLStars.evaluate(9999, 0);
      T.start("dockworker", { quiet: true });
      __G.events.emit("mission:hostagehit", { amount: 4 });
      out.hostage = SLStars.evaluate(9999, 0);
      const cleared = SLCampaign.state.cleared;
      SLCampaign.state.cleared = SLOperations.OPS.map((o) => o.id);
      T.start("blackout");
      out.aim = [SLStars.evaluate(9999, 0.49), SLStars.evaluate(9999, 0.5)].map((s) => s.includes("accuracy"));
      T.start("saltline-zero");
      out.mule = [null, 0.69, 0.7].map((v) => (v !== null && __G.events.emit("mission:delivered", { health: v }), SLStars.evaluate(9999, 0).includes("escort")));
      SLCampaign.state.cleared = cleared;
      return out;
    });
    assert.deepEqual(messy.alarm, ["time"]);
    assert.deepEqual(messy.takedown, ["quiet", "takedown"]);
    assert.ok(messy.sixty.includes("tough"));
    assert.ok(!messy.hurt.includes("tough"), "120 damage still earned the tough star");
    assert.ok(!messy.hostage.includes("unhurt"), "a wounded hostage still earned the star");
    assert.deepEqual(messy.aim, [false, true]);
    assert.deepEqual(messy.mule, [false, false, true]);
    notes.push("each star is refused when its rule is broken");

    const merge = await page.evaluate(() => {
      T.start("dry-tanks", { quiet: true });
      SLCampaign.complete(999, "Messy", 0.9);
      const a = SLCampaign.starsOf(SLOperations.byId["dry-tanks"]);
      T.start("dry-tanks");
      SLStealth.raise("shot");
      SLCampaign.complete(120, "Messy", 0.1);
      return { a, b: SLCampaign.starsOf(SLOperations.byId["dry-tanks"]) };
    });
    assert.deepEqual(merge.a, ["quiet", "accuracy"]);
    assert.deepEqual(merge.b, ["time", "quiet", "accuracy"], "stars from separate runs do not add up");

    await reloadGame(page);
    const saved = await page.evaluate(() => {
      document.querySelector('[data-sl="campaign"]').click();
      const card = document.querySelector('[data-op="dry-tanks"] .sl-stars');
      document.querySelector('[data-op="dry-tanks"]').click();
      return {
        total: SLCampaign.starTotal(),
        card: card.getAttribute("aria-label"),
        goals: document.querySelectorAll(".sl-op-detail .sl-d-goals .got").length,
        progress: document.querySelector(".sl-progress").textContent,
      };
    });
    assert.deepEqual(saved, { total: 7, card: "3 of 3 stars", goals: 3, progress: "3 / 10 cleared · ★ 7 / 30" });
    notes.push("stars add up over runs, survive a reload and show on the card, the detail and the debrief");

    const shop = await page.evaluate(() => {
      const click = (s) => document.querySelector(s).click();
      click('[data-sl="upgrades"]');
      const shown = getComputedStyle(document.querySelector(".sl-up")).display !== "none";
      click('[data-up="armor"]');
      click('[data-up="hands"]');
      click('[data-up="mags"]');
      const free = SLUpgrades.free();
      const disabled = document.querySelector('[data-up="pouch"]').disabled;
      const refused = SLUpgrades.buy("pouch");
      return { shown, free, disabled, refused, up: { ...SLCampaign.state.upgrades } };
    });
    assert.ok(shop.shown, "the upgrades panel did not open");
    assert.equal(shop.free, 1);
    assert.ok(shop.disabled && !shop.refused, "an upgrade can be bought without enough stars");
    assert.deepEqual(shop.up, { armor: 1, hands: 1, mags: 1 });

    await reloadGame(page);
    const applied = await page.evaluate(() => {
      const G = __G;
      T.start("first-light");
      const out = { hp: G.player.health, max: G.player.maxHealth, mag: G.weapon.slots[0].ammo, size: G.weapon.slots[0].magSize, speed: SLUpgrades.handSpeed(), frag: SLThrow.counts };
      const timeHold = () => {
        T.start("dockworker");
        T.god();
        G.enemies.clear();
        const m = T.marker("hostage");
        T.tp(m.pos.x + 0.6, m.pos.z + 0.3);
        window.__hold = !0;
        let n = 0;
        while (n < 80 && !SLMissions.markers().some((x) => x.id === "h-boat")) (T.tick(1, 0.05), n++);
        window.__hold = !1;
        return n * 0.05;
      };
      out.fast = timeHold();
      SLUpgrades.refund();
      out.slow = timeHold();
      T.start("first-light");
      out.refund = { free: SLUpgrades.free(), max: G.player.maxHealth, size: G.weapon.slots[0].magSize };
      return out;
    });
    assert.equal(applied.max, 115);
    assert.equal(applied.hp, 115);
    assert.equal(applied.size, 36);
    assert.equal(applied.mag, 36);
    assert.ok(applied.fast < applied.slow * 0.85, `freeing took ${applied.fast}s with Quick hands, ${applied.slow}s without`);
    assert.deepEqual(applied.refund, { free: 7, max: 100, size: 30 });
    notes.push(`upgrades saved and applied: 115 health, 36-round mag, freeing ${applied.fast.toFixed(2)}s vs ${applied.slow.toFixed(2)}s; refund restores the stars`);

    const pouch = await page.evaluate(() => {
      SLCampaign.remember("upgrades", { pouch: 2 });
      T.start("first-light");
      return SLThrow.counts;
    });
    assert.deepEqual(pouch, { frag: 3, smoke: 3 });

    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
