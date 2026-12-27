const { openGame } = require("./harness");

const viewport = { width: 480, height: 270 };
const helpers = () => {
  const G = __G;
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const up = () => new G.THREE.Vector3(0, 1, 0);
  window.H = {
    async start(area) {
      SLCampaign.state.holdoutArea = area;
      await G.game.start({ skipIntro: true, mode: "holdout" });
    },
    wave(w) {
      const run = G.game.run;
      T.god();
      G.enemies.clear();
      SLBosses.clear();
      run.queue.length = 0;
      run.time = 100 * w;
      run.wave = w - 1;
      run.waveOn = false;
      run.breakT = 0.001;
      G.time.dt = 0.05;
      G.game.update(0.05);
    },
    kill(e) {
      e.alive && e.damage(1e5, e.pos.clone(), up(), "body");
    },
    killAll() {
      for (const e of G.enemies.list.slice()) e.isBoss || H.kill(e);
    },
    count(type) {
      return G.game.run.queue.filter((q) => q.type === type).length;
    },
    boss: () => SLBosses.list.find((b) => b.alive),
    record(w) {
      const rng = G.rng;
      const next = seeded(1000 + w);
      let calls = 0;
      G.rng = () => (calls++, next());
      Math.random = seeded(2000 + w);
      H.wave(w);
      G.rng = rng;
      const run = G.game.run;
      let hash = 0;
      for (const { type, pos, at } of run.queue)
        for (const ch of `${type}:${pos.x.toFixed(1)},${pos.y.toFixed(1)},${pos.z.toFixed(1)},${(at - run.time).toFixed(1)};`) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0;
      const b = H.boss();
      const boss = b ? ` ${b.kind} ${b.maxHp}@${b.kind === "albatross" ? `${b.center.x},${b.center.z}` : `${b.pos.x},${b.pos.z}`}` : "";
      return `${run.queue.map((q) => q.type[0]).join("")} r${calls} #${hash >>> 0}${boss}`;
    },
  };
};

async function open(browser, options = {}) {
  const game = await openGame(browser, { viewport, ...options, params: { unlockall: "1", step: "1", ...options.params } });
  await game.page.evaluate(helpers);
  return game;
}

module.exports = { viewport, helpers, open };
