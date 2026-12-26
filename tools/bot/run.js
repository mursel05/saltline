const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { launch, openGame } = require("../test/harness");
const { withSeed } = require("./seed");

const DIFFICULTIES = ["standard", "hard", "brutal"];
const MAX_CRASHES = 3;
const MAX_GAME_SECONDS = 1100;
const MAX_WALL_MS = 600000;

const args = process.argv.slice(2);
const flags = Object.fromEntries(
  args.filter((arg) => arg.startsWith("--")).map((arg) => {
    const [name, value = "1"] = arg.slice(2).split("=");
    return [name, value];
  }),
);
const [ops, runs = "1", difficulty = "hard"] = args.filter((arg) => !arg.startsWith("--"));

if (!ops || !(Number(runs) >= 1) || !DIFFICULTIES.includes(difficulty)) {
  console.error(`Usage: node tools/bot/run.js <operation|holdout-<area>[,...]> [runs] [${DIFFICULTIES.join("|")}] [--gun=<id>] [--careful] [--seed=<number>] [--out=<file.jsonl>]`);
  process.exit(1);
}

const git = (...rest) => execFileSync("git", rest, { cwd: path.join(__dirname, "../.."), encoding: "utf8" }).trim();
const commit = git("rev-parse", "--short", "HEAD") + (git("status", "--porcelain", "--", "js", "tools/bot") ? "+changes" : "");
const firstSeed = flags.seed === undefined ? Date.now() % 1e9 : Number(flags.seed);

const player = fs.readFileSync(path.join(__dirname, "player.js"), "utf8");

async function openPage() {
  const browser = await launch();
  const { page, errors } = await openGame(withSeed(browser), { params: { unlockall: "1", step: "1", noaudio: "1" } });
  await page.evaluate(player);
  return { browser, page, errors };
}

async function play(page, id, seed) {
  const startedAt = Date.now();
  await page.evaluate(([op, options]) => BOT.begin(op, options), [id, { seed, diff: difficulty, gun: flags.gun, careful: Boolean(flags.careful) }]);
  let state = "";
  while (!["dead", "complete"].includes(state)) {
    state = await page.evaluate(() => BOT.run(120));
    const seconds = await page.evaluate(() => __G.game.run.time);
    if (seconds > MAX_GAME_SECONDS || Date.now() - startedAt > MAX_WALL_MS) break;
  }
  return { op: id, diff: difficulty, seed, commit, ...(await page.evaluate(() => BOT.result())) };
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

(async () => {
  let session = await openPage();
  const operations = await session.page.evaluate(() => SLOperations.OPS.map((op) => op.id));
  const areas = await session.page.evaluate(() => ["yard", "ship", "island"].filter((area) => SLAreas.get(area)));
  const known = [...operations, ...areas.map((area) => `holdout-${area}`)];
  const ids = ops === "all" ? operations : ops.split(",");
  const unknown = ids.filter((id) => !known.includes(id));
  if (unknown.length) {
    await session.browser.close();
    throw new Error(`Unknown operation: ${unknown.join(", ")}. Known: ${known.join(", ")}`);
  }
  const summary = [];
  for (const id of ids) {
    const results = [];
    let crashes = 0;
    while (results.length < Number(runs) && crashes <= MAX_CRASHES) {
      try {
        session ||= await openPage();
        const result = await play(session.page, id, firstSeed + results.length);
        results.push(result);
        if (flags.out) fs.appendFileSync(flags.out, JSON.stringify(result) + "\n");
        const holdout = result.wave === undefined ? [] : [`wave ${result.wave}`, `score ${result.score}`, `last hit by ${result.lastSrc}`];
        console.log(id, `seed ${result.seed}`, result.state, `${result.time}s`, ...holdout, `lowest health ${result.minHp}`, `kills ${result.kills}`, `ammo ${result.ammo}`, result.reason || "");
        for (const error of session.errors) console.error(id, error);
        await session.browser.close();
        session = null;
      } catch (error) {
        crashes++;
        console.error(id, String(error).slice(0, 200));
        await session?.browser.close().catch(() => {});
        session = null;
      }
    }
    const won = results.filter((result) => result.state === "complete");
    const waves = results.filter((r) => r.wave !== undefined).map((r) => r.wave);
    summary.push({ operation: id, runs: results.length, completed: won.length, stalled: results.filter((r) => r.state === "playing").length, medianSeconds: won.length ? median(won.map((r) => r.time)) : "-", ...(waves.length && { medianWave: median(waves), bestWave: Math.max(...waves) }) });
  }
  await session?.browser.close();
  console.table(summary);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
