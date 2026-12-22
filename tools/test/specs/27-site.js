const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
const { openGame, root } = require("../harness");

module.exports = {
  name: "site",
  optIn: true,
  async run(browser) {
    const site = path.join(root, "site");
    assert.ok(fs.existsSync(path.join(site, "index.html")), "run npm run build:site first");
    const html = fs.readFileSync(path.join(site, "index.html"), "utf8");
    const local = [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="((?!https?:)[^"]+)"/g)].map((m) => m[1]);
    assert.equal(local.length, 3, local.join(", "));
    for (const file of local) assert.match(file, /^assets\/\w+\.[0-9a-f]{10}\.(js|css)$/);
    const { headers } = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
    const cached = headers.find((h) => h.source === "/assets/(.*)");
    assert.match(cached.headers[0].value, /immutable/);

    const { page, errors } = await openGame(browser, { build: "site" });
    await page.click('[data-sl="campaign"]');
    await page.click('[data-sl="deploy"]');
    await page.waitForFunction(() => ["intro", "playing"].includes(__G.game.state), null, { timeout: 90000 });
    const fonts = await page.evaluate(async () => {
      const faces = [...document.fonts];
      await Promise.all(faces.map((face) => face.load()));
      return faces.length;
    });
    assert.equal(fonts, 8);
    assert.equal(await page.evaluate(async () => SLAreas.ensure("ship")), true);
    assert.deepEqual(errors, []);
    await page.close();
    return [`the published build is ${local.length} cached files and ${fonts} fonts; it boots, deploys and loads the ship`];
  },
};
