const fs = require("fs");
const path = require("path");
const { launch } = require("./harness");
const groups = require("./groups");

const specDir = path.join(__dirname, "specs");
const args = process.argv.slice(2);

function namesToRun(all) {
  return args.flatMap((arg) => {
    const [, number] = arg.match(/^group:(\d+)$/) || [];
    if (!number) return arg;
    const ungrouped = all.filter((name) => !groups.flat().includes(name));
    if (ungrouped.length) throw new Error(`Add these specs to tools/test/groups.js: ${ungrouped.join(", ")}`);
    if (!groups[number - 1]) throw new Error(`There is no group ${number}`);
    return groups[number - 1];
  });
}

async function main() {
  const available = fs
    .readdirSync(specDir)
    .filter((f) => f.endsWith(".js"))
    .sort()
    .map((f) => require(path.join(specDir, f)));
  const filter = namesToRun(available.map((s) => s.name));
  const unknown = filter.filter((name) => !available.some((s) => s.name === name));
  if (unknown.length) throw new Error(`No specs match: ${unknown.join(", ")}`);
  const specs = available.filter((s) => (filter.length ? filter.includes(s.name) : !s.optIn));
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
