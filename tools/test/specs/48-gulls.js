const assert = require("assert/strict");
const { openGame } = require("../harness");

const viewport = { width: 480, height: 270 };
const YARD = { x: [-36.5, 28.5], z: [-28.5, 26.5] };
const ISLAND = { x: [-63, 60], z: [-41, 40] };
const AT = { boat: [-59, 0, 5], jetty: [-50, 0, 5], "east works": [47, 0, 10], "south shore": [10, 0, 33] };

const helpers = () => {
  const G = __G;
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.U = {
    V: (x, y, z) => new G.THREE.Vector3(x, y, z),
    seed(n) {
      Math.random = seeded(n);
    },
    run(seconds, look, dt = 0.05) {
      for (let t = 0; t < seconds; t += dt) {
        G.time.dt = dt;
        G.time.t += dt;
        G.enemies.update(dt);
        G.player.health = 100;
        look && look(t);
      }
    },
    chase(x, y, z, opts = {}) {
      const gull = G.enemies.spawn("gull", U.V(x, y, z), { state: "alert", target: G.player.pos, variant: null, ...opts });
      return gull;
    },
  };
};

const borders = async (area) => {
  await SLAreas.ensure(area);
  const { enemies } = __G;
  const reach = { x: [1e9, -1e9], z: [1e9, -1e9] };
  for (const [hx, hz] of [[-200, 0], [200, 0], [0, -200], [0, 200]]) {
    enemies.clear();
    const gull = enemies.spawn("gull", U.V(0, 26, 0), { patrolRadius: 0.1, hover: 26, state: "patrol", variant: null });
    gull.home.set(hx, 26, hz);
    U.run(35);
    for (const axis of ["x", "z"]) reach[axis] = [Math.min(reach[axis][0], gull.pos[axis]), Math.max(reach[axis][1], gull.pos[axis])];
  }
  enemies.clear();
  return reach;
};

const follows = ([places, variants]) => {
  const { enemies, player } = __G;
  const out = [];
  for (const [name, at] of Object.entries(places))
    for (const variant of variants) {
      U.seed(7);
      enemies.clear();
      T.place(...at);
      const inward = at[0] < 0 ? 38 : at[0] > 40 ? -38 : 0;
      const gull = U.chase(at[0] + inward, 12, at[2] + (inward ? 0 : -30), { variant });
      const angles = new Set();
      let near = 1e9;
      U.run(45, () => {
        const [dx, dz] = [gull.pos.x - player.pos.x, gull.pos.z - player.pos.z];
        near = Math.min(near, Math.hypot(dx, dz));
        if (Math.hypot(dx, dz) < 32) angles.add(Math.floor((Math.atan2(dz, dx) + Math.PI) / (Math.PI / 2)) % 4);
      });
      out.push({ name, variant, near: +near.toFixed(1), sides: angles.size });
    }
  enemies.clear();
  return out;
};

const pursued = async (at) => {
  const { enemies, game, player } = __G;
  await T.start("landfall");
  U.seed(3);
  const kind = SLOperations.pursuitKind;
  SLOperations.pursuitKind = () => "gull";
  enemies.clear();
  while (SLMissions.current) SLMissions.debugSkip();
  let near = 1e9;
  let came = 0;
  T.place(...at);
  for (let i = 0; i < 1200; i++) {
    T.god();
    T.sim(1);
    const gulls = enemies.list.filter((e) => e.alive && e.type === "gull");
    came = Math.max(came, gulls.length);
    for (const e of gulls) near = Math.min(near, Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z));
  }
  SLOperations.pursuitKind = kind;
  enemies.clear();
  return { state: game.state, came, near };
};

const keepsClear = () => {
  const { enemies, physics } = __G;
  const { HEADLAND, TOP, BLOCKS, ROOMS, onHeadland } = SLFulmar;
  const mast = BLOCKS.find((b) => b.kind === "mast");
  const hall = ROOMS.find((b) => b.kind === "hall");
  const half = (y) => (mast.w / 2) * (1 - (y - TOP) / 26);
  const inMast = ({ x, y, z }) => y > TOP && y < TOP + mast.h && Math.abs(x - mast.x) < half(y) && Math.abs(z - mast.z) < half(y);
  const inRoof = ({ x, y, z }) => y > hall.h && y < hall.h + SLFulmar.HALL_RIDGE && Math.abs(x - hall.x) < hall.w / 2 && Math.abs(z - hall.z) < hall.d / 2;
  const inRock = ({ x, y, z }) => y < TOP && onHeadland(x, z);
  const EDGE = 0.15;
  const inBox = (pos) => physics.boxes.some((b) => !b.playerOnly && ["x", "y", "z"].every((axis) => pos[axis] > b.min[axis] + EDGE && pos[axis] < b.max[axis] - EDGE));
  const crossed = { mast: 0, roof: 0, rock: 0, solid: 0 };
  const where = new Set();
  let steps = 0;
  let closest = 1e9;
  for (const [i, spot] of [[24, TOP, -29], [18, TOP, -30], [23, 0, -14], [15, 0, 14], [15, 0, 3], [36, 0, -20]].entries()) {
    U.seed(40 + i);
    enemies.clear();
    T.place(...spot);
    const gulls = Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * Math.PI * 2;
      return U.chase(spot[0] + Math.cos(a) * 20, 14, spot[2] + Math.sin(a) * 20, { variant: k % 4 === 3 ? "sniper" : null });
    }).filter(Boolean);
    U.run(30, () => {
      for (const { pos } of gulls) {
        steps++;
        closest = Math.min(closest, Math.hypot(pos.x - mast.x, pos.z - mast.z));
        inMast(pos) && crossed.mast++;
        inRoof(pos) && crossed.roof++;
        inRock(pos) && crossed.rock++;
        inBox(pos) && crossed.solid++;
        (inRoof(pos) || inBox(pos)) && where.size < 12 && where.add(pos.toArray().map((v) => v.toFixed(1)).join());
      }
    });
  }
  enemies.clear();
  return { where: [...where], crossed, steps, closest, corners: HEADLAND.length };
};

const indoors = () => {
  const { enemies } = __G;
  const hall = SLFulmar.ROOMS.find((b) => b.kind === "hall");
  const out = [];
  T.place(-46, 0, 5);
  for (const [x, z] of [[15, 5], [5, 5], [22, -6], [3, 2], [27, 5]]) {
    enemies.clear();
    const gull = enemies.spawn("gull", U.V(x, 6, z), { state: "patrol", patrolRadius: 1, variant: null });
    gull.home.y = 12;
    let top = 0;
    let left = false;
    U.run(10, () => {
      gull.vel.y = Math.max(gull.vel.y, 3);
      top = Math.max(top, gull.pos.y);
      left ||= gull.pos.y > hall.h || Math.abs(gull.pos.x - hall.x) > hall.w / 2 || Math.abs(gull.pos.z - hall.z) > hall.d / 2;
    });
    out.push({ x, z, top: +top.toFixed(2), left });
  }
  enemies.clear();
  return out;
};

module.exports = {
  name: "gulls",
  async run(browser) {
    const { page, errors } = await openGame(browser, { viewport, params: { unlockall: "1" } });
    await page.evaluate(helpers);
    await page.evaluate(() => {
      __G.game.debugStop?.();
      __G.enemies.clear();
    });
    for (const [area, want] of [["yard", YARD], ["ship", YARD], ["island", ISLAND]]) {
      const got = await page.evaluate(borders, area);
      for (const axis of ["x", "z"]) for (const side of [0, 1]) assert.ok(Math.abs(got[axis][side] - want[axis][side]) <= 1.05, `${area}: a Gull stops at ${JSON.stringify(got)}, not at ${JSON.stringify(want)}`);
    }
    await page.evaluate(() => T.start("landfall"));
    const came = await page.evaluate(follows, [AT, [null, "sniper"]]);
    for (const one of came) assert.ok(one.near < 31 && one.sides >= 2, `a drone does not circle the player: ${JSON.stringify(one)}`);
    const inside = await page.evaluate(indoors);
    assert.ok(inside.every(({ left, top }) => !left && top > 6.35), `a Gull under the ceiling leaves the hall: ${JSON.stringify(inside)}`);
    const { crossed, steps, closest, where } = await page.evaluate(keepsClear);
    assert.deepEqual(crossed, { mast: 0, roof: 0, rock: 0, solid: 0 }, `Gulls fly through things in ${steps} looks: ${JSON.stringify(crossed)} at ${where.join(" ")}`);
    assert.ok(closest < 6, `no Gull came near the mast: ${closest}`);
    for (const name of ["boat", "east works"]) {
      const chase = await page.evaluate(pursued, name === "boat" ? AT.jetty : AT[name]);
      assert.ok(chase.came > 0 && chase.near < 26, `no Gull follows to the ${name}: ${JSON.stringify(chase)}`);
    }
    assert.deepEqual(errors, []);
    await page.close();
    return [`yard and ship keep their box, the island has its own; nearest ${came.map((c) => `${c.near} m (${c.name}${c.variant ? ", sniper" : ""})`).join(", ")}`, `no Gull inside mast, roof, rock or walls in ${steps} looks, nearest to the mast ${closest.toFixed(1)} m`];
  },
};
