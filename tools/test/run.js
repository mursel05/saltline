const fs = require("fs");
const path = require("path");
const { launch } = require("./harness");

const specDir = path.join(__dirname, "specs");
const filter = process.argv.slice(2);

async function main() {
  const specs = fs
    .readdirSync(specDir)
    .filter((f) => f.endsWith(".js"))
    .sort()
    .map((f) => require(path.join(specDir, f)))
    .filter((s) => (filter.length ? filter.includes(s.name) : !s.optIn));
  if (!specs.length) {
    console.error(`No specs match: ${filter.join(", ")}`);
    process.exit(2);
  }
  const browser = await launch();
  const results = [];
  for (const spec of specs) {
    const t0 = Date.now();
    process.stdout.write(`▶ ${spec.name} … `);
    try {
      const notes = (await spec.run(browser)) || [];
      const secs = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`ok (${secs}s)`);
      for (const n of notes) console.log(`    ${n}`);
      results.push({ name: spec.name, ok: true });
    } catch (e) {
      const secs = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`FAILED (${secs}s)`);
      console.log(`    ${(e && e.stack) || e}`.split("\n").slice(0, 6).join("\n    "));
      results.push({ name: spec.name, ok: false });
    }
    await Promise.all(browser.contexts().map((c) => c.close().catch(() => {})));
  }
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} specs passed`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
