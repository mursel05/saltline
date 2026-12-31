const fs = require("fs");
const path = require("path");
const { launch, openGame } = require("../test/harness");

const DIFFICULTIES = ["standard", "hard", "brutal"];
const RUNS_PER_PAGE = 6;
const MAX_CRASHES = 3;
const MAX_GAME_SECONDS = 1100;
const MAX_WALL_MS = 240000;

const args = process.argv.slice(2);
const flags = Object.fromEntries(
  args.filter((arg) => arg.startsWith("--")).map((arg) => {
    const [name, value = "1"] = arg.slice(2).split("=");
    return [name, value];
  }),
);
const [ops, runs = "1", difficulty = "hard"] = args.filter((arg) => !arg.startsWith("--"));

if (!ops || !(Number(runs) >= 1) || !DIFFICULTIES.includes(difficulty)) {
  console.error(`Usage: node tools/bot/run.js <operation[,operation...]> [runs] [${DIFFICULTIES.join("|")}] [--gun=<id>] [--careful] [--out=<file.jsonl>]`);
  process.exit(1);
}

const player = fs.readFileSync(path.join(__dirname, "player.js"), "utf8");

async function openPage() {
  const browser = await launch();
  const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
  await page.evaluate(player);
  return { browser, page, errors, used: 0 };
}

async function play(page, id) {
  const startedAt = Date.now();
  await page.evaluate(([op, options]) => BOT.begin(op, options), [id, { diff: difficulty, gun: flags.gun, careful: Boolean(flags.careful) }]);
  let state = "";
  while (!["dead", "complete"].includes(state)) {
    state = await page.evaluate(() => BOT.run(120));
    const seconds = await page.evaluate(() => __G.game.run.time);
    if (seconds > MAX_GAME_SECONDS || Date.now() - startedAt > MAX_WALL_MS) break;
  }
  return { op: id, diff: difficulty, ...(await page.evaluate(() => BOT.result())) };
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

(async () => {
  let session = await openPage();
  const known = await session.page.evaluate(() => SLOperations.OPS.map((op) => op.id));
  const ids = ops === "all" ? known : ops.split(",");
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
        if (!session || session.used >= RUNS_PER_PAGE) {
          await session?.browser.close();
          session = await openPage();
        }
        session.used++;
        const result = await play(session.page, id);
        results.push(result);
        if (flags.out) fs.appendFileSync(flags.out, JSON.stringify(result) + "\n");
        console.log(id, result.state, `${result.time}s`, `lowest health ${result.minHp}`, `kills ${result.kills}`, `ammo ${result.ammo}`, result.reason || "");
        for (const error of session.errors.splice(0)) console.error(id, error);
      } catch (error) {
        crashes++;
        console.error(id, String(error).slice(0, 200));
        await session?.browser.close().catch(() => {});
        session = null;
      }
    }
    const won = results.filter((result) => result.state === "complete");
    summary.push({ operation: id, runs: results.length, completed: won.length, stalled: results.filter((r) => r.state === "playing").length, medianSeconds: won.length ? median(won.map((r) => r.time)) : "-" });
  }
  await session?.browser.close();
  console.table(summary);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
