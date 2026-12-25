const os = require("os");
const { chromium } = require("playwright-core");
const { gameUrl } = require("./test/harness");

const args = process.argv.slice(2);
const flag = (name) => (args.find((a) => a.startsWith(`--${name}=`)) || "").split("=")[1];
const areas = args.filter((a) => !a.startsWith("--"));
const quality = flag("q") || "low";
const climb = args.includes("--climb");

const VIEWPORT = { width: 1920, height: 1080 };
const VISITS = 2;
const AREA_SETTLE_MS = 3000;
const STOP_SETTLE_MS = 700;
const STOP_MS = 2000;
const WINDOW_MS = 250;
const SOFTWARE_CHIP = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;
const BROWSER_ARGS = [
  "--ignore-gpu-blocklist",
  "--disable-gpu-vsync",
  "--disable-frame-rate-limit",
  "--disable-background-timer-throttling",
  "--disable-backgrounding-occluded-windows",
  "--disable-renderer-backgrounding",
  "--disable-features=CalculateNativeWinOcclusion",
];

const median = (list) => {
  const sorted = list.slice().sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
function windows(intervals) {
  const found = [];
  let span = 0;
  let count = 0;
  for (const interval of intervals) {
    span += interval;
    count++;
    if (span < WINDOW_MS) continue;
    found.push(span / count);
    span = count = 0;
  }
  return found.length ? found : [mean(intervals)];
}
const ms = (v) => v.toFixed(2);

const cpuTimes = () =>
  os.cpus().reduce(
    (sum, { times }) => {
      const total = Object.values(times).reduce((a, b) => a + b, 0);
      return { busy: sum.busy + total - times.idle, total: sum.total + total };
    },
    { busy: 0, total: 0 },
  );
const loadSince = (from) => {
  const to = cpuTimes();
  return Math.round(((to.busy - from.busy) / (to.total - from.total)) * 100);
};
const pause = (time) => new Promise((done) => setTimeout(done, time));

function readScene() {
  const { render, level } = window.__G;
  const gl = render.renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return {
    chip: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
    stops: level.cinematicPath,
    resolution: render.stats().res.join("x"),
  };
}

function place({ pos, look }) {
  const G = window.__G;
  G.player.pos.set(pos[0], pos[1] - 1.7, pos[2]);
  window.__setShot({ cam: [...pos, ...look].join(",") });
}

function sample(duration) {
  return new Promise((resolve) => {
    const G = window.__G;
    const frames = [];
    const calls = [];
    const tris = [];
    let first = 0;
    let last = 0;
    const step = () => {
      const now = performance.now();
      if (last) {
        frames.push(now - last);
        const stats = G.render.stats();
        calls.push(stats.calls);
        tris.push(stats.tris);
      } else first = now;
      last = now;
      if (now - first < duration) return requestAnimationFrame(step);
      resolve({ frames, calls, tris, resolution: G.render.stats().res.join("x"), state: G.game.state, enemies: G.enemies.aliveCount() });
    };
    requestAnimationFrame(step);
  });
}

async function main() {
  if (!areas.length) throw new Error("Usage: node tools/frame-time.js <area> [area...] [--q=low] [--climb]");
  const idle = cpuTimes();
  await pause(3000);
  console.log(`CPU load before the browser starts: ${loadSince(idle)}%`);

  const channel = process.env.SALTLINE_BROWSER || (process.platform === "win32" ? "msedge" : "chrome");
  const browser = await chromium.launch({ headless: false, args: BROWSER_ARGS, ...(channel !== "chromium" && { channel }) });
  try {
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(gameUrl({ params: { q: quality, dynres: "0" } }), { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#boot.done", { timeout: 300000 });
    await page.addStyleTag({ content: "body * { visibility: hidden !important } #view { visibility: visible !important }" });

    const results = new Map(areas.map((area) => [area, []]));
    let chip = "";
    let resolution = "";
    for (let visit = 0; visit < VISITS; visit++)
      for (const area of areas) {
        const loaded = await page.evaluate(async (id) => (await SLAreas.ensure(id)) && SLAreas.current, area);
        if (loaded !== area) throw new Error(`Could not load the area "${area}"`);
        if (climb) await page.evaluate(() => __G.level.climb?.set(true));
        await pause(AREA_SETTLE_MS);
        const scene = await page.evaluate(readScene);
        if (SOFTWARE_CHIP.test(scene.chip)) throw new Error(`Software renderer: ${scene.chip}`);
        chip = scene.chip;
        resolution ||= scene.resolution;
        for (const [index, stop] of scene.stops.entries()) {
          await page.evaluate(place, stop);
          await pause(STOP_SETTLE_MS);
          const load = cpuTimes();
          const run = await page.evaluate(sample, STOP_MS);
          if (scene.resolution !== resolution || run.resolution !== resolution)
            throw new Error(`The resolution changed from ${resolution} to ${run.resolution}`);
          const row = {
            visit: visit + 1,
            stop: index + 1,
            frame: median(windows(run.frames)),
            raw: median(run.frames),
            mean: mean(run.frames),
            frames: run.frames.length,
            calls: median(run.calls),
            tris: median(run.tris),
            load: loadSince(load),
          };
          results.get(area).push(row);
          console.log(
            `${area} visit ${row.visit} stop ${row.stop}: ${ms(row.frame)} ms (single intervals ${ms(row.raw)}, mean ${ms(row.mean)}, ${row.frames} frames), ` +
              `${row.calls} draw calls, ${Math.round(row.tris / 1000)}k triangles, CPU ${row.load}%, ${run.state}, ${run.enemies} enemies`,
          );
        }
      }
    if (errors.length) throw new Error(errors.slice(0, 5).join("\n"));
    report(results, chip, resolution);
  } finally {
    await browser.close();
  }
}

function summary(rows) {
  const stops = [...new Set(rows.map((r) => r.stop))].map((stop) => {
    const own = rows.filter((r) => r.stop === stop);
    const of = (key) => mean(own.map((r) => r[key]));
    return { stop, frame: of("frame"), mean: of("mean"), calls: of("calls"), tris: of("tris"), visits: own.map((r) => r.frame) };
  });
  return {
    stops,
    median: median(stops.map((s) => s.frame)),
    mean: median(stops.map((s) => s.mean)),
    slowest: Math.max(...stops.map((s) => s.frame)),
  };
}

function report(results, chip, resolution) {
  console.log(`\nChip: ${chip}\nWindow: ${VIEWPORT.width}x${VIEWPORT.height}, drawn at ${resolution}, quality ${quality}${climb ? ", climb on" : ""}`);
  const summaries = [...results].map(([area, rows]) => [area, summary(rows)]);
  for (const [area, s] of summaries) {
    console.log(`\n${area}: median ${ms(s.median)} ms, slowest stop ${ms(s.slowest)} ms, median of stop means ${ms(s.mean)} ms`);
    for (const stop of s.stops)
      console.log(
        `  stop ${stop.stop}: ${ms(stop.frame)} ms (visits ${stop.visits.map(ms).join(" / ")}), mean ${ms(stop.mean)} ms, ` +
          `${Math.round(stop.calls)} draw calls, ${Math.round(stop.tris / 1000)}k triangles`,
      );
  }
  const [[base, first], ...others] = summaries;
  const versus = (a, b) => `${a >= b ? "+" : ""}${(((a - b) / b) * 100).toFixed(1)}%`;
  for (const [area, s] of others)
    console.log(`\n${area} against ${base}: median ${versus(s.median, first.median)}, slowest stop ${versus(s.slowest, first.slowest)}, mean ${versus(s.mean, first.mean)}`);
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
