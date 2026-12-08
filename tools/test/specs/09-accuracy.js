const assert = require("assert/strict");
const { openGame } = require("../harness");
const { measure, prepare } = require("../../accuracy");

const AUTOS = ["pac9", "vx7", "b90", "skiff"];
const WALK_HIP_FLOOR = { b90: 30 };

module.exports = {
  name: "accuracy",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    await prepare(page);
    const notes = [];
    for (const id of AUTOS) {
      const r = await measure(page, id);
      assert.ok(r["stand-ads"].hit >= 90, `${id} aimed sustained fire hit ${r["stand-ads"].hit}%`);
      assert.ok(r["walk-ads"].hit >= 90, `${id} aimed fire while walking hit ${r["walk-ads"].hit}%`);
      assert.ok(r["stand-hip"].climbDeg <= 2.5, `${id} climbs ${r["stand-hip"].climbDeg}° over a mag`);
      assert.ok(r["walk-hip"].hit >= (WALK_HIP_FLOOR[id] || 40), `${id} hip fire while walking hit ${r["walk-hip"].hit}%`);
      notes.push(`${id}: aimed ${r["stand-ads"].hit}%, walking hip ${r["walk-hip"].hit}%, climb ${r["stand-hip"].climbDeg}°`);
    }
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
