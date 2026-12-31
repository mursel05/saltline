const fs = require("fs");
const http = require("http");
const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..", "..");
const defaultChannel = process.platform === "win32" ? "msedge" : "chrome";
const GPU_ARGS = ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-angle=swiftshader"];
const BOOT_TIMEOUT = +(process.env.SALTLINE_BOOT_TIMEOUT || 300000);

async function launch() {
  const channel = process.env.SALTLINE_BROWSER || defaultChannel;
  const opts = { headless: true, args: GPU_ARGS };
  if (channel !== "chromium") opts.channel = channel;
  return chromium.launch(opts);
}

const BUILDS = { source: "index.html", dist: "dist/Saltline.html", site: "site/index.html" };

function gameUrl({ build = process.env.SALTLINE_BUILD || "source", params = {} } = {}) {
  const file = path.join(root, BUILDS[build]);
  const q = new URLSearchParams({ noaudio: "1", q: "low", ...params });
  return `${pathToFileURL(file).href}?${q}`;
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
let siteOrigin = null;

function serveProject() {
  siteOrigin ||= new Promise((resolve, reject) => {
    const server = http.createServer((request, response) => {
      const file = path.join(root, decodeURIComponent(new URL(request.url, "http://localhost").pathname));
      if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
      fs.readFile(file, (error, data) => {
        response.writeHead(error ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
        response.end(error ? "" : data);
      });
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${server.address().port}`));
    server.unref();
  });
  return siteOrigin;
}

async function servedUrl(options) {
  const file = new URL(gameUrl(options));
  const inProject = file.pathname.slice(pathToFileURL(root).pathname.length);
  return `${await serveProject()}${inProject}${file.search}`;
}

async function openGame(browser, { build, params = {}, viewport = { width: 960, height: 540 }, storage = null, touch = false } = {}) {
  const page = await browser.newPage(touch ? { viewport, hasTouch: true, isMobile: true } : { viewport });
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 300)}`));
  const url = await (build === "dist" ? gameUrl : servedUrl)({ build, params });
  const { origin } = new URL(url);
  page.on("request", (r) => /^(https?|wss?):/.test(r.url()) && new URL(r.url()).origin !== origin && errors.push(`outside request: ${r.url()}`));
  if (storage) {
    await page.addInitScript((s) => {
      if (!sessionStorage.getItem("__seeded")) {
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v));
        sessionStorage.setItem("__seeded", "1");
      }
    }, storage);
  }
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: BOOT_TIMEOUT });
  await page.waitForSelector("#boot.done", { timeout: BOOT_TIMEOUT });
  await page.waitForTimeout(600);
  await installHelpers(page);
  return { page, errors };
}

async function installHelpers(page) {
  await page.evaluate(() => {
    const G = window.__G;
    const inp = G.input;
    const down = inp.down.bind(inp);
    window.__hold = false;
    inp.down = (k) => (k === "interact" && window.__hold !== null ? window.__hold : down(k));
    const T = {
      start(id, { quiet = false } = {}) {
        SLCampaign.state.op = id;
        const settle = () => quiet || SLStealth.settle();
        const loading = G.game.start({ skipIntro: true, mode: "mission" });
        return loading ? loading.then(settle) : settle();
      },
      god() {
        G.player.invulnerable = true;
        G.player.health = G.player.maxHealth;
      },
      tp(x, z) {
        const P = G.player.pos;
        P.x = x;
        P.z = z;
        P.y = G.physics.groundHeight(x, z, SLAreas.current === "ship" ? 2.4 : 6);
        G.player.hitPos && G.player.hitPos.copy(P);
      },
      tick(n, dt = 0.1) {
        for (let i = 0; i < n; i++) {
          SLMissions.update(dt);
          SLBosses.update(dt);
        }
      },
      sim(n, dt = 0.05) {
        for (let i = 0; i < n; i++) {
          G.time.dt = dt;
          G.time.t += dt;
          G.time.frame++;
          G.input.update(dt);
          if (G.game.update(dt) === false || G.game.state === "title" || G.game.state === "paused") {
            G.input.endFrame();
            continue;
          }
          for (const k of ["player", "weapon", "enemies", "explosives"]) G[k] && G[k].update && G[k].update(dt);
          G.input.endFrame();
        }
      },
      finishIntro() {
        for (let i = 0; i < 100 && G.game.state === "intro"; i++) T.sim(1);
        return G.game.state;
      },
      holdAt(pos, sec) {
        T.tp(pos.x + 0.6, pos.z + 0.3);
        window.__hold = true;
        T.tick(Math.ceil(sec / 0.1));
        window.__hold = false;
        T.tick(1);
      },
      walkTo(x, z, step = 0.5) {
        const P = G.player.pos;
        for (let guard = 0; guard < 400 && Math.hypot(P.x - x, P.z - z) > step; guard++) {
          const d = Math.hypot(x - P.x, z - P.z);
          T.tp(P.x + ((x - P.x) / d) * step, P.z + ((z - P.z) / d) * step);
          T.tick(2);
        }
      },
      stride(points, { sprint = false, jump = false, secs = 12, reach = 0.35 } = {}) {
        const P = G.player;
        const read = G.input.update;
        const pressed = G.input.pressed;
        const dt = 1 / 60;
        const arrived = [];
        P.enabled = true;
        G.input.pressed = (k) => k === "jump" && (typeof jump === "function" ? jump() : jump);
        G.input.update = function (step) {
          read.call(this, step);
          this.move.x = 0;
          this.move.y = 1;
          this.sprint = sprint;
        };
        for (const [x, z] of points) {
          let t = 0;
          let low = P.pos.y;
          for (; t < secs && Math.hypot(P.pos.x - x, P.pos.z - z) > reach; t += dt) {
            P.yaw = Math.atan2(P.pos.x - x, P.pos.z - z);
            G.input.update(dt);
            P.update(dt);
            G.input.endFrame();
            low = Math.min(low, P.pos.y);
          }
          arrived.push({ x: P.pos.x, y: P.pos.y, z: P.pos.z, low, there: t < secs });
        }
        G.input.update = read;
        G.input.pressed = pressed;
        P.vel.set(0, 0, 0);
        return arrived;
      },
      place(x, y, z) {
        G.player.reset({ pos: new G.THREE.Vector3(x, y, z), yaw: 0 });
        G.player.enabled = true;
      },
      killBoss(boss) {
        for (let i = 0; i < 400 && boss.state === "intro"; i++) boss._update(0.05);
        for (let i = 0; i < (boss.hitParts ? 600 : 40) && boss.alive; i++) {
          const part = boss.hitParts?.().find((p) => p.open)?.part;
          if (boss.hitParts && !part) {
            boss._update(0.05);
            continue;
          }
          boss.shield = false;
          boss.damage(boss.maxHp * 0.2, boss.pos.clone(), new G.THREE.Vector3(0, 0, -1), part || "weak");
        }
      },
      marker(prefix) {
        return SLMissions.markers().find((m) => m.id.startsWith(prefix));
      },
      screen() {
        return document.querySelector(".menu").dataset.screen;
      },
    };
    window.T = T;
  });
}

async function reloadGame(page) {
  await page.reload({ waitUntil: "domcontentloaded", timeout: BOOT_TIMEOUT });
  await page.waitForSelector("#boot.done", { timeout: BOOT_TIMEOUT });
  await page.waitForTimeout(600);
  await installHelpers(page);
}

module.exports = { launch, openGame, reloadGame, gameUrl, root };
