const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
const { openGame, root } = require("../harness");

module.exports = {
  name: "dist",
  optIn: true,
  async run(browser) {
    assert.ok(fs.existsSync(path.join(root, "dist/Saltline.html")), "run npm run build first");
    const { page, errors } = await openGame(browser, { build: "dist" });
    await page.click('[data-sl="campaign"]');
    await page.click('[data-sl="deploy"]');
    await page.waitForFunction(() => ["intro", "playing"].includes(__G.game.state), null, { timeout: 90000 });
    const ok = await page.evaluate(() => [typeof SLMissions, typeof SLBosses, typeof SLPickups].every((t) => t === "object"));
    assert.ok(ok, "modules missing from build");
    assert.deepEqual(errors, []);
    await page.close();
    return ["single-file build boots and deploys"];
  },
};
