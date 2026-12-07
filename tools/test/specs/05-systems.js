const assert = require("assert/strict");
const { openGame } = require("../harness");

module.exports = {
  name: "systems",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    await page.evaluate(() => T.start("first-light"));
    await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 30000 });

    const drops = await page.evaluate(() => {
      const G = __G;
      const rnd = Math.random;
      Math.random = () => 0.01;
      const list = G.enemies.list.filter((e) => e.alive);
      for (const e of list) e.damage(9999, e.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
      Math.random = rnd;
      return list.length;
    });
    await page.waitForFunction(() => __G.scene.getObjectByName("pickups").children.length > 0, null, { timeout: 60000 });

    const pick = await page.evaluate(() => {
      const G = __G;
      G.player.health = 40;
      G.weapon.slots[0].reserve = 0;
      SLPickups.clear();
      SLPickups.drop("health", G.player.pos.clone(), 0);
      SLPickups.drop("ammo", G.player.pos.clone(), 0);
      SLPickups.update(0.05);
      return { hp: G.player.health, reserve: G.weapon.slots[0].reserve, left: G.scene.getObjectByName("pickups").children.length };
    });
    assert.ok(pick.hp >= 70, `health pickup not applied: ${pick.hp}`);
    assert.ok(pick.reserve > 0, "ammo pickup not applied");
    assert.equal(pick.left, 0);

    await page.evaluate(() => T.god());
    await page.mouse.click(480, 270);
    await page.keyboard.down("KeyE");
    await page.waitForFunction(() => __G.player.lean > 0.5, null, { timeout: 60000 });
    const right = await page.evaluate(() => {
      const P = __G.player;
      return { lean: P.lean, offset: Math.hypot(P.eye.x - P.pos.x, P.eye.z - P.pos.z) };
    });
    await page.keyboard.up("KeyE");
    await page.keyboard.down("KeyQ");
    await page.waitForFunction(() => __G.player.lean < -0.5, null, { timeout: 60000 });
    await page.keyboard.up("KeyQ");
    assert.ok(right.offset > 0.15, `lean did not move the eye: ${right.offset}`);

    await page.evaluate(() => T.start("dry-tanks"));
    await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 30000 });
    const carry = await page.evaluate(() => {
      T.god();
      T.holdAt(T.marker("can").pos, 0.8);
      return { carry: !!__G.player.carry, mission: SLMissions.carrying };
    });
    assert.deepEqual(carry, { carry: true, mission: true });

    assert.deepEqual(errors, []);
    await page.close();
    return [`kills dropped pickups (${drops} enemies)`, "pickups apply", `lean eye offset ${right.offset.toFixed(2)} m`, "fuel carry flag"];
  },
};
