const assert = require("assert/strict");
const { openGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const MAX_TRIS = 450000;
const YARD_BOXES = 622;
const BOXES_BEFORE = 488;
const EXTRA_BOXES = 150;
const viewport = { width: 480, height: 270 };

async function quitToTitle(page) {
  await page.evaluate(() => {
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  assert.equal(await page.evaluate(() => __G.game.state), "title");
}

async function walksTheIsland(browser) {
  const storage = { [SAVE]: { version: 3, op: "dockworker", cleared: ["first-light", "dry-tanks"] } };
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport, storage });
  const saved = await page.evaluate((key) => localStorage.getItem(key), SAVE);
  const { drawn, shore, walls, ...card } = await page.evaluate(map);
  assert.ok(drawn, "the island has no map");
  assert.ok(shore >= 40, `the shore has ${shore} points`);
  assert.ok(walls >= 12, `the map shows ${walls} walls`);
  assert.ok(await page.evaluate(boatOnMap), "the map does not show the boat where it floats");
  assert.deepEqual(card, { view: [-66, -44, 130, 86], offCoast: 0, labels: ["Start", "Boat", "N \u2191"], outside: [] });
  const open = await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(200);
    const P = __G.player.pos;
    return {
      area: SLAreas.current, at: [Math.round(P.x), P.y, Math.round(P.z)], enemies: __G.enemies.aliveCount(),
      state: __G.game.state, listed: SLOperations.OPS.some((o) => o.area === "island"),
      middle: __G.physics.groundHeight(0, 0, 5), sea: __G.physics.groundHeight(0, 42, 5),
    };
  });
  assert.deepEqual(open, { area: "island", at: [-57, 0, 5], enemies: 0, state: "playing", listed: true, middle: 0, sea: -1.6 });
  await quitToTitle(page);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), SAVE), saved, "walking changed the save");
  assert.equal(await page.evaluate(() => SLStats.runs().length), 0, "walking was logged as a run");
  assert.deepEqual(errors, []);
  await page.close();
}

const boatOnMap = () => {
  const host = document.createElement("div");
  host.innerHTML = SLBriefing.markup({ area: "island", tasks: [] });
  const boat = host.querySelector(".sl-map-boat");
  const [x, z, w, h] = ["x", "y", "width", "height"].map((name) => +boat.getAttribute(name));
  const { BOAT } = SLFulmar;
  return !!BOAT && Math.abs(x + w / 2 - BOAT.x) < 0.5 && Math.abs(z + h / 2 - BOAT.z) < 0.5;
};

const tourCollisions = () => {
  const G = __G;
  const hit = new Set();
  const travelled = [];
  for (let i = 0; i < 8000; i++) {
    G.game.update(0.05);
    const p = G.camera.position;
    travelled.push(p.x);
    for (const b of G.physics.boxes) {
      const gap = Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.y - p.y, 0, p.y - b.max.y), Math.max(b.min.z - p.z, 0, p.z - b.max.z));
      if (gap < 0.2) hit.add([b.min.x, b.min.z, b.max.x, b.max.z].map((v) => v.toFixed(1)).join(" "));
    }
  }
  return { state: G.game.state, reach: [Math.min(...travelled), Math.max(...travelled)], hit: [...hit] };
};

async function toursWithoutCuttingThrough(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport });
  await page.evaluate(async () => {
    await SLAreas.ensure("island");
    __G.game.areaChanged();
  });
  const tour = await page.evaluate(tourCollisions);
  assert.equal(tour.state, "title");
  assert.ok(tour.reach[0] < -55 && tour.reach[1] > 44, `the tour was not flown to its ends: ${tour.reach}`);
  assert.deepEqual(tour.hit, [], "the title tour flies through walls and props");
  assert.deepEqual(errors, []);
  await page.close();
}

async function walksWhenHoldoutWasSaved(browser) {
  const storage = { "saltline.settings.v1": { mode: "holdout" } };
  for (const params of [{ walk: "island" }, { walk: "island", autostart: "1" }]) {
    const { page, errors } = await openGame(browser, { params, viewport, storage });
    if (!params.autostart) {
      await page.evaluate(() => document.activeElement.blur());
      await page.keyboard.press("Enter");
    }
    await page.waitForFunction(() => __G.game.state === "playing" || __G.game.state === "intro", null, { timeout: 120000 });
    assert.deepEqual(
      await page.evaluate(() => ({ mode: __G.game.run.mode, area: SLAreas.current })),
      { mode: "mission", area: "island" },
      `walk mode starts Holdout with ${JSON.stringify(params)}`,
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
}

async function namesTheCardAfterTheArea(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "ship" }, viewport });
  assert.deepEqual(await page.evaluate(() => [SLOperations.walk.name, SLOperations.walk.area]), ["MV Kittiwake", "ship"]);
  assert.deepEqual(errors, []);
  await page.close();
}

const map = () => {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:0;top:0;width:600px";
  host.innerHTML = SLBriefing.markup({ area: "island", tasks: [] });
  document.body.append(host);
  const svg = host.querySelector("svg");
  if (!svg) return { drawn: false };
  const { x, y, width, height } = svg.viewBox.baseVal;
  const outside = [...svg.querySelectorAll("rect, polygon, path, text")]
    .filter((e) => {
      const b = e.getBBox();
      return b.x < x || b.y < y || b.x + b.width > x + width || b.y + b.height > y + height;
    })
    .map((e) => `${e.tagName} ${e.textContent}`);
  const { reach, ISLE } = SLFulmar;
  const coast = svg.querySelector("polygon.sl-map-ground");
  const result = {
    drawn: true,
    view: [x, y, width, height],
    shore: coast ? coast.points.numberOfItems : 0,
    offCoast: coast ? [...coast.points].filter((p) => Math.abs(reach(p.x, p.y) - ISLE.walk) > 0.01).length : -1,
    walls: svg.querySelectorAll(".sl-map-yard rect").length,
    labels: [...svg.querySelectorAll(".sl-map-label")].map((t) => t.textContent),
    outside,
  };
  host.remove();
  return result;
};

const shore = () => {
  const { shape, JETTY, ISLE, reach, onHeadland, ridge } = SLFulmar;
  const runs = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const dir = [Math.cos(a), Math.sin(a)];
    let edge = 0;
    while (reach(dir[0] * edge, dir[1] * edge) <= ISLE.walk) edge += 0.05;
    const from = [dir[0] * (edge - 1.5), dir[1] * (edge - 1.5)];
    if (onHeadland(...from) || ridge(...from)) continue;
    runs.push({ name: `${i * 7.5} degrees`, from, to: [dir[0] * 120, dir[1] * 120], jump: i % 2 === 1 });
  }
  const middle = (JETTY.minZ + JETTY.maxZ) / 2;
  for (const jump of [false, true]) {
    runs.push({ name: "jetty end", from: [JETTY.minX + 1.5, middle], to: [-120, middle], jump });
    runs.push({ name: "jetty north side", from: [-57, JETTY.minZ + 1.5], to: [-57, -60], jump });
    runs.push({ name: "jetty south side", from: [-57, JETTY.maxZ - 1.5], to: [-57, 60], jump });
  }
  const escaped = [];
  for (const { name, from, to, jump } of runs) {
    T.place(from[0], 0, from[1]);
    const [end] = T.stride([to], { sprint: true, jump, secs: 2 });
    if (end.low < -0.1 || !shape.groundAt(end.x, end.z)) escaped.push(`${name}: at ${end.x.toFixed(2)} ${end.z.toFixed(2)}, lowest ${end.low.toFixed(1)}`);
  }
  return { tried: runs.length, escaped };
};

const rim = () => {
  const dropped = [];
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + ((i + 0.5) / 12) * Math.PI;
    T.place(24, 9, -30);
    const [end] = T.stride([[24 + 30 * Math.cos(a), -30 + 30 * Math.sin(a)]], { sprint: true, jump: i % 2 === 1, secs: 3 });
    if (end.low < 8.9 || Math.hypot(end.x - 24, end.z + 30) > 14) dropped.push(`${i}: at ${end.x.toFixed(1)} ${end.y.toFixed(1)} ${end.z.toFixed(1)}, lowest ${end.low.toFixed(1)}`);
  }
  return dropped;
};

const cliffFoot = () =>
  [6, 9].map((x) => {
    T.place(x, 0, -27);
    const [end] = T.stride([[x, -60]], { sprint: true, jump: true, secs: 2 });
    return { x, y: end.y, z: end.z, low: end.low };
  });

const places = () => {
  const { shape, HEADLAND, JETTY } = SLFulmar;
  const rect = (name, minX, minZ, maxX, maxZ) => [[minX, minZ], [maxX, minZ], [minX, maxZ], [maxX, maxZ]].map((at) => [name, ...at]);
  const corners = [
    ...rect("works rails", 29.5, 7, 45.5, 17),
    ...rect("range fence", -30, -28.5, 4, -11.5),
    ...[[43, 0], [43, 3], [33, 21], [12, 13], [19, 15]].flatMap(([x, z]) => rect(`container at ${x} ${z}`, x - 3.05, z - 1.2, x + 3.05, z + 1.2)),
    ...HEADLAND.filter(([, z]) => z > -26).map(([x, z]) => ["headland foot", x, z]),
  ];
  const surface = (x, z) => __G.physics.raycast(new __G.THREE.Vector3(x, 12, z), new __G.THREE.Vector3(0, -1, 0), 20).surface;
  return {
    wet: corners.filter(([, x, z]) => !shape.groundAt(x, z)).map((c) => c.join(" ")),
    surfaces: [[-57, 5], [JETTY.maxX - 0.5, 5], [0, 0], [-35, 20], [24, -30]].map(([x, z]) => surface(x, z)),
  };
};

const drawn = () => {
  const G = __G;
  const { THREE } = G;
  const { LANDING } = SLFulmar;
  const ray = new THREE.Raycaster();
  const visible = (x, z) => {
    ray.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0));
    const ground = G.level.root.children.filter((child) => child !== G.level.climb.object);
    const hit = ray.intersectObjects(ground, true).find((h) => /^(island_|wood_)/.test(h.object.material.name));
    return hit ? hit.point.y : -Infinity;
  };
  const wrong = [];
  let checked = 0;
  for (let x = -60.3; x < 58; x += 2)
    for (let z = -37.3; z < 38; z += 2) {
      const floor = G.physics.groundHeight(x, z, 20);
      const around = [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]].map(([dx, dz]) => G.physics.groundHeight(x + dx, z + dz, 20));
      if (x > LANDING.minX && x < LANDING.maxX && z > LANDING.minZ && z < LANDING.maxZ) continue;
      if (![0, 5, 9].includes(floor) || (floor === 5 && !SLFulmar.ridge(x, z)) || around.some((y) => y !== floor)) continue;
      checked++;
      const y = visible(x, z);
      const ok = floor === 5 ? y >= 5 && y <= 6.5 : Math.abs(y - floor) < 0.05;
      if (!ok) wrong.push(`${x.toFixed(1)} ${z.toFixed(1)}: walks at ${floor}, drawn at ${y.toFixed(2)}`);
    }
  return { checked, wrong: wrong.slice(0, 8) };
};

const shots = () => {
  const G = __G;
  const { THREE } = G;
  const { reach } = SLFulmar;
  const down = new THREE.Raycaster();
  const drawnAt = (x, z) => {
    down.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    const [hit] = down.intersectObject(G.level.root, true);
    return hit ? hit.point.y : -Infinity;
  };
  const at = (degrees, r) => {
    const a = (degrees * Math.PI) / 180;
    const radius = r / reach(Math.cos(a), Math.sin(a));
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  };
  const fire = (from, [x, y, z]) => G.physics.raycast(from, new THREE.Vector3(x, y, z).sub(from).normalize(), 200);
  const wrong = [];
  let lowest = 0;
  for (const degrees of [30, 90, 140]) {
    const stand = at(degrees, 0.85);
    const inland = at(degrees, 0.82);
    for (const r of [0.9, 0.955]) {
      const [x, z] = at(degrees, r);
      const target = [x, drawnAt(x, z), z];
      const origins = [new THREE.Vector3(inland[0], 1.6, inland[1]), new THREE.Vector3(stand[0], 1.6, stand[1]), new THREE.Vector3(x, 3, z)];
      for (const from of origins) {
        const hit = fire(from, target);
        const gap = hit ? Math.abs(hit.point.y - drawnAt(hit.point.x, hit.point.z)) : Infinity;
        if (hit) lowest = Math.min(lowest, hit.point.y);
        if (!hit || hit.surface !== "dirt" || gap > 0.1)
          wrong.push(`${degrees} degrees, reach ${r}, from ${from.toArray().map((v) => v.toFixed(1))}: ${hit && hit.surface} at ${hit && hit.point.y.toFixed(2)}, ${gap.toFixed(2)} m off`);
      }
    }
    for (const r of [1, 1.1, 1.3]) {
      const [x, z] = at(degrees, r);
      const hit = fire(new THREE.Vector3(x, 3, z), [x, -1.6, z]);
      if (!hit || hit.surface !== "water" || Math.abs(hit.point.y + 1.6) > 0.001) wrong.push(`${degrees} degrees, reach ${r}: ${hit && hit.surface} at ${hit && hit.point.y.toFixed(2)}`);
    }
  }
  return { wrong, lowest };
};

const shortRays = () => {
  const G = __G;
  const { THREE } = G;
  const { reach } = SLFulmar;
  const down = new THREE.Raycaster();
  const drawnAt = (x, z) => {
    down.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    const [hit] = down.intersectObject(G.level.root, true);
    return hit ? hit.point.y : -Infinity;
  };
  const wrong = [];
  for (const degrees of [30, 90, 140]) {
    const a = (degrees * Math.PI) / 180;
    for (const r of [0.9, 0.955, 1]) {
      const radius = r / reach(Math.cos(a), Math.sin(a));
      const [x, z] = [Math.cos(a) * radius, Math.sin(a) * radius];
      let hit = null;
      for (let y = 0.3; !hit && y > -2; y -= 0.2) hit = G.physics.raycast(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), 0.2);
      const [surface, height] = r === 1 ? ["water", -1.6] : ["dirt", drawnAt(x, z)];
      if (!hit || hit.surface !== surface || Math.abs(hit.point.y - height) > 0.1)
        wrong.push(`${degrees} degrees, reach ${r}: ${hit ? `${hit.surface} at ${hit.point.y.toFixed(2)}` : "nothing"}, expected ${surface} at ${height.toFixed(2)}`);
    }
  }
  return wrong;
};

const beachThrows = () => {
  const G = __G;
  const { THREE } = G;
  const { reach, ISLE } = SLFulmar;
  const down = new THREE.Raycaster();
  const drawnAt = (x, z) => {
    down.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    const hit = down.intersectObject(G.level.root, true).find((h) => h.object.material.name.startsWith("island_"));
    return hit ? hit.point.y : -Infinity;
  };
  const booms = [];
  G.events.on("explosion", (e) => booms.push(e.pos.clone()));
  const frame = () => {
    G.input.update(0.05);
    SLThrow.update(0.05);
    G.input.endFrame();
  };
  const press = (type) => dispatchEvent(new KeyboardEvent(type, { code: "KeyG", key: "KeyG" }));
  const sand = [];
  const water = [];
  for (let z = 13.6; z <= 16.4; z += 0.4) {
    SLThrow.refill();
    T.place(7.5, 0, z);
    G.player.yaw = Math.PI;
    G.player.pitch = 0;
    T.sim(20);
    const before = booms.length;
    press("keydown");
    frame();
    press("keyup");
    let last = null;
    for (let i = 0; i < 120 && booms.length === before; i++) {
      frame();
      last = SLThrow.live[0] || last;
    }
    if (!last || SLThrow.live.length) return { failed: `the grenade from z ${z} is still live` };
    const { x, y, z: at } = last.pos;
    const boom = booms.length > before ? booms[booms.length - 1].y - 0.25 : null;
    const result = { from: z, x, y, z: at, reach: reach(x, at), drawn: drawnAt(x, at), boom, rest: last.rest };
    if (result.reach <= ISLE.walk) continue;
    (result.drawn > -1.6 ? sand : water).push(result);
  }
  return { sand, water };
};

const beachInView = () => {
  const G = __G;
  const { THREE } = G;
  const { reach } = SLFulmar;
  const down = new THREE.Raycaster();
  const wrong = [];
  for (const degrees of [30, 100, 140]) {
    const a = (degrees * Math.PI) / 180;
    for (const [r, sandy] of [[0.77, false], [0.82, true], [0.86, true]]) {
      const radius = r / reach(Math.cos(a), Math.sin(a));
      down.set(new THREE.Vector3(Math.cos(a) * radius, 20, Math.sin(a) * radius), new THREE.Vector3(0, -1, 0));
      const hit = down.intersectObject(G.level.root, true).find((h) => h.object.material.name.startsWith("island_"));
      const name = hit && hit.object.material.name;
      if ((name === "island_sand") !== sandy || Math.abs(hit.point.y) > 0.01)
        wrong.push(`${degrees} degrees, reach ${r}: ${name} at ${hit && hit.point.y.toFixed(2)}`);
    }
  }
  return wrong;
};

const beachSmoke = () => {
  const G = __G;
  const { THREE } = G;
  const down = new THREE.Raycaster();
  const drawnAt = (x, z) => {
    down.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    const hit = down.intersectObject(G.level.root, true).find((h) => h.object.material.name.startsWith("island_"));
    return hit ? hit.point.y : -Infinity;
  };
  const frame = () => {
    G.input.update(0.05);
    SLThrow.update(0.05);
    G.input.endFrame();
  };
  const press = (type) => dispatchEvent(new KeyboardEvent(type, { code: "KeyH", key: "KeyH" }));
  const landed = [];
  for (let z = 20; z <= 23; z += 0.25) {
    SLThrow.reset();
    T.place(7.5, 0, z);
    G.player.yaw = Math.PI;
    G.player.pitch = 0;
    T.sim(20);
    press("keydown");
    frame();
    press("keyup");
    for (let i = 0; i < 120 && !SLThrow.clouds.length; i++) frame();
    const [cloud] = SLThrow.clouds;
    if (!cloud) return `the smoke from z ${z} made no cloud`;
    const { x, y, z: at } = cloud.pos;
    landed.push({ from: z, y, z: at, drawn: drawnAt(x, at) });
  }
  return landed;
};

const TOUR_PAIRS = ["jetty works", "jetty cliff"];

const routes = (extra) => {
  const G = __G;
  const V = G.THREE.Vector3;
  const nav = G.physics.nav;
  const { SPOTS } = SLFulmar;
  const names = Object.keys(SPOTS);
  const pairs = [...names.slice(1).map((name, i) => [names[i], name]), ...extra.map((pair) => pair.split(" "))];
  return pairs
    .filter(([a, b]) => {
      const [from, to] = [a, b].map((n) => new V(SPOTS[n][0], 0, SPOTS[n][1]));
      const path = nav.isWalkable(from.x, from.z) && nav.isWalkable(to.x, to.z) && nav.findPath(from, to);
      return !path || !path.length || path[path.length - 1].distanceTo(to) > 0.01;
    })
    .map((pair) => pair.join(" to "));
};

const houndTour = (names) => {
  const G = __G;
  const V = G.THREE.Vector3;
  const stops = names.map((n) => new V(SLFulmar.SPOTS[n][0], 0, SLFulmar.SPOTS[n][1]));
  T.place(-57, 0, 5);
  G.enemies.clear();
  const hound = G.enemies.spawn("hound", stops[0].clone(), { passive: true, patrolLine: stops });
  const dropped = [];
  let reached = 0;
  for (let i = 0; i < 4000 && reached < stops.length - 1; i++) {
    const heading = hound.hasGoal;
    G.enemies.update(0.05);
    if (!heading || hound.hasGoal) continue;
    reached = hound.patrolI;
    const goal = stops[reached];
    Math.hypot(goal.x - hound.pos.x, goal.z - hound.pos.z) > 0.6 && dropped.push(`${names[reached]} at ${hound.pos.x.toFixed(1)} ${hound.pos.z.toFixed(1)}`);
  }
  G.enemies.clear();
  return { reached, dropped };
};

const doors = () => {
  const entries = {
    "first hut": [[-29, 2], [-29, -2]],
    "west hut": [[-24, 10], [-28, 10]],
    "generator house, west": [[-5, 24], [1, 24]],
    "generator house, east": [[7.5, 24], [1, 24]],
    "hall, south": [[15, 10.5], [15, 4.5]],
    "hall, west": [[-2, -1], [3, -1]],
    "hall, east": [[31, -3], [27.6, -3]],
  };
  return Object.entries(entries)
    .filter(([, [from, to]]) => {
      T.place(from[0], 0, from[1]);
      const [end] = T.stride([to], { secs: 4 });
      return !end.there;
    })
    .map(([name]) => `${name}: stopped at ${__G.player.pos.x.toFixed(2)} ${__G.player.pos.z.toFixed(2)}`);
};

const inside = () => {
  const { level, physics } = __G;
  const V = __G.THREE.Vector3;
  const lights = [];
  level.root.traverse((o) => o.isPointLight && lights.push({ distance: o.distance, shadow: o.castShadow }));
  const holds = (box, x, z) => x > box.min.x && x < box.max.x && z > box.min.z && z < box.max.z;
  const free = (p) => !physics.boxes.some((b) => !b.playerOnly && p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z);
  const [wx, wz] = SLFulmar.SPOTS.works;
  const stuck = level.enemySpawns
    .filter(({ type, pos }) =>
      type === "ground" ? !physics.nav.isWalkable(pos.x, pos.z) || !(physics.nav.findPath(pos, new V(wx, 0, wz)) || []).length : !free(pos),
    )
    .map(({ type, pos }) => `${type} at ${pos.x} ${pos.z}`);
  return {
    interiors: level.interiorBoxes.map((box) => holds(box, 15, -1)),
    shelters: [[-29, -2], [-28, 10], [1, 24]].map(([x, z]) => level.shelters.filter((box) => holds(box, x, z)).length),
    shelterCount: level.shelters.length,
    lights,
    stuck,
    ground: level.enemySpawns.filter((s) => s.type === "ground").length,
    air: level.enemySpawns.filter((s) => s.type === "air").length,
    cover: level.coverPoints.filter((c) => physics.nav.isWalkable(c.x, c.z)).length,
    shots: level.cinematicPath.length,
  };
};

const inTheOpenPassage = () => {
  const { level, physics, THREE } = __G;
  const ray = new THREE.Raycaster();
  const along = new THREE.Vector3(0, 0, 1);
  const solid = physics.boxes.map((b) => new THREE.Box3(b.min, b.max).expandByScalar(0.1));
  const found = new Set();
  for (let x = -5.3; x < -3.6; x += 0.2)
    for (let y = 0.45; y <= 2; y += 0.1) {
      ray.set(new THREE.Vector3(x, y, 20.5), along);
      ray.far = 8;
      for (const { point, object } of ray.intersectObject(level.root, true))
        solid.some((box) => box.containsPoint(point)) || found.add(`${object.material.name} at ${point.x.toFixed(1)} ${point.y.toFixed(1)} ${point.z.toFixed(1)}`);
    }
  return [...found].slice(0, 5);
};

const narrowLanes = () => {
  const G = __G;
  const STEP = 0.1;
  const RADIUS = 0.699;
  const { grid } = SLFulmar.shape;
  const [x0, z0] = [Math.round(grid.minX / STEP), Math.round(grid.minZ / STEP)];
  const columns = Math.round(grid.maxX / STEP) - x0 + 1;
  const rows = Math.round(grid.maxZ / STEP) - z0 + 1;
  const taken = new Uint8Array(columns * rows);
  for (const b of G.physics.boxes) {
    if (b.bulletOnly || b.max.y <= 0.42 || b.min.y >= 1.7) continue;
    for (let i = Math.floor((b.min.x - RADIUS) / STEP) - x0; i <= Math.ceil((b.max.x + RADIUS) / STEP) - x0; i++)
      for (let k = Math.floor((b.min.z - RADIUS) / STEP) - z0; k <= Math.ceil((b.max.z + RADIUS) / STEP) - z0; k++) {
        if (i < 0 || k < 0 || i >= columns || k >= rows) continue;
        const [x, z] = [(i + x0) * STEP, (k + z0) * STEP];
        if (Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)) < RADIUS) taken[i * rows + k] = 1;
      }
  }
  const cell = ([x, z]) => (Math.round(x / STEP) - x0) * rows + Math.round(z / STEP) - z0;
  const spots = Object.entries(SLFulmar.SPOTS);
  const todo = [cell(spots[0][1])];
  const seen = new Uint8Array(columns * rows);
  seen[todo[0]] = 1;
  while (todo.length) {
    const k = todo.pop();
    for (const next of [k + rows, k - rows, k + 1, k - 1])
      if (next >= 0 && next < seen.length && !seen[next] && !taken[next]) {
        seen[next] = 1;
        todo.push(next);
      }
  }
  return spots.filter(([, at]) => !seen[cell(at)]).map(([name]) => name);
};

const budget = () => {
  const G = __G;
  let tris = 0;
  for (const root of [G.level.root, G.explosives.root])
    root.traverse((o) => o.isMesh && (tris += ((o.geometry.index || o.geometry.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1)));
  return { tris: Math.round(tris), boxes: G.physics.boxes.length };
};

const besideTheStairs = () => {
  const G = __G;
  const V = G.THREE.Vector3;
  const nav = G.physics.nav;
  const jetty = new V(SLFulmar.SPOTS.jetty[0], 0, SLFulmar.SPOTS.jetty[1]);
  const { blocked, w, minX, minZ, cell } = nav._grid();
  const start = Math.floor((jetty.z - minZ) / cell) * w + Math.floor((jetty.x - minX) / cell);
  const reached = new Set([start]);
  for (const at of reached) for (const next of [at - 1, at + 1, at - w, at + w]) if (!blocked[next]) reached.add(next);
  const open = blocked.reduce((sum, b) => sum + (b ? 0 : 1), 0);
  const player = new V(25.8, 0, -19.8);
  const path = nav.findPath(jetty, player);
  return { open, cut: open - reached.size, short: path && path.length ? path[path.length - 1].distanceTo(player) : null };
};

async function keepsThePlayerAshore(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport });
  await page.evaluate(() => {
    SLLevelCells.enabled = false;
    SLLevelCells.showAll();
  });
  await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(20);
  });
  const coast = await page.evaluate(shore);
  assert.ok(coast.tried >= 30, `only ${coast.tried} ways to the shore were tried`);
  assert.deepEqual(coast.escaped, [], "the player can leave the island");
  assert.deepEqual(await page.evaluate(rim), [], "the player can leave the headland on its sea side");
  for (const foot of await page.evaluate(cliffFoot)) {
    assert.ok(foot.y < 1.1 && foot.low > -0.1, `the ridge can be climbed: ${JSON.stringify(foot)}`);
    assert.ok(foot.z > -29.9 && foot.z < -29, `the player does not stop at the cliff: ${JSON.stringify(foot)}`);
  }
  assert.deepEqual(await page.evaluate(beachInView), [], "the beach cannot be seen from the flat ground");
  const land = await page.evaluate(places);
  assert.deepEqual(land.wet, [], "places stand in the sea");
  assert.deepEqual(land.surfaces, ["wood", "wood", "dirt", "dirt", "dirt"]);
  const fired = await page.evaluate(shots);
  assert.deepEqual(fired.wrong, [], "shots at the shore do not hit what is drawn there");
  assert.ok(fired.lowest < -0.5, `no shot reached the slope of the beach: lowest hit ${fired.lowest}`);
  const seen = await page.evaluate(drawn);
  assert.ok(seen.checked > 1000, `only ${seen.checked} points were compared`);
  assert.deepEqual(seen.wrong, [], "the visible ground does not match the walking height");
  assert.deepEqual(await page.evaluate(shortRays), [], "a short ray under the ground level passes through the beach");
  const thrown = await page.evaluate(beachThrows);
  assert.ok(!thrown.failed, thrown.failed);
  assert.ok(thrown.sand.some((g) => g.rest), `no grenade came to rest at the edge of the beach: ${JSON.stringify(thrown)}`);
  assert.ok(thrown.water.length, `no grenade reached the water: ${JSON.stringify(thrown)}`);
  for (const g of thrown.sand) {
    assert.ok(Math.abs(g.y - g.drawn) <= 0.35, `a grenade is not on the sand: ${JSON.stringify(g)}`);
    assert.ok(Math.abs(g.boom - g.drawn) <= 0.35, `a grenade explodes off the sand: ${JSON.stringify(g)}`);
  }
  for (const g of thrown.water) assert.ok(Math.abs(g.y + 1.6) <= 0.1 && g.boom === null, `a grenade does not stop at the water: ${JSON.stringify(g)}`);
  const smoke = await page.evaluate(beachSmoke);
  assert.ok(Array.isArray(smoke), smoke);
  assert.ok(smoke.some((g) => g.drawn < -0.3 && g.drawn > -1.6), `no smoke grenade landed down the beach: ${JSON.stringify(smoke)}`);
  for (const g of smoke) assert.ok(Math.abs(g.y - Math.max(g.drawn, -1.6)) <= 0.1, `a smoke cloud starts off the sand: ${JSON.stringify(g)}`);
  const stairs = await page.evaluate(besideTheStairs);
  assert.ok(stairs.open > 16000, `only ${stairs.open} cells can be walked`);
  assert.equal(stairs.cut, 0, "ground that no path reaches counts as walkable");
  assert.ok(stairs.short !== null && stairs.short < 4, `enemies find no way to a player beside the broken stairs: ${JSON.stringify(stairs)}`);
  const { tris, boxes } = await page.evaluate(budget);
  assert.ok(tris <= MAX_TRIS, `the island is ${tris} triangles`);
  assert.ok(boxes <= YARD_BOXES, `the island has ${boxes} collision boxes`);
  assert.deepEqual(errors, []);
  await page.close();
  return `${tris} triangles, ${boxes} boxes`;
}

const unreachedPosts = () => {
  const G = __G;
  const nav = G.physics.nav;
  const from = new G.THREE.Vector3(SLFulmar.SPOTS.jetty[0], 0, SLFulmar.SPOTS.jetty[1]);
  const posts = [
    ...G.level.coverPoints.map((pos) => ["cover", pos]),
    ...G.level.enemySpawns.filter((s) => s.type === "ground").map((s) => [`${s.zone} spawn`, s.pos]),
  ];
  const failed = posts
    .filter(([, to]) => {
      const path = nav.isWalkable(to.x, to.z) && nav.findPath(from, to);
      return !path || !path.length || Math.hypot(path[path.length - 1].x - to.x, path[path.length - 1].z - to.z) > 0.01;
    })
    .map(([kind, to]) => `${kind} at ${to.x.toFixed(2)} ${to.z.toFixed(2)}`);
  return { tried: posts.length, failed };
};

const failedSearches = () => {
  const G = __G;
  const V = G.THREE.Vector3;
  const nav = G.physics.nav;
  const from = new V(SLFulmar.SPOTS.jetty[0], 0, SLFulmar.SPOTS.jetty[1]);
  const { blocked, w, h, minX, minZ, cell } = nav._grid();
  const start = Math.floor((from.z - minZ) / cell) * w + Math.floor((from.x - minX) / cell);
  const reached = new Uint8Array(w * h);
  const open = [start];
  reached[start] = 1;
  while (open.length) {
    const at = open.pop();
    for (const next of [at - 1, at + 1, at - w, at + w])
      if (next >= 0 && next < w * h && !reached[next] && !blocked[next]) {
        reached[next] = 1;
        open.push(next);
      }
  }
  const pocket = blocked.findIndex((b, i) => !b && !reached[i]);
  const middle = [0, 1].map((k) => SLFulmar.HEADLAND.reduce((sum, p) => sum + p[k], 0) / SLFulmar.HEADLAND.length);
  const targets = { headland: new V(middle[0], 0, middle[1]) };
  if (pocket >= 0) targets.pocket = new V(minX + ((pocket % w) + 0.5) * cell, 0, minZ + (Math.floor(pocket / w) + 0.5) * cell);
  const timed = Object.entries(targets).map(([name, to]) => {
    let path = null;
    const times = Array.from({ length: 20 }, () => {
      const before = performance.now();
      path = nav.findPath(from, to);
      return performance.now() - before;
    }).sort((a, b) => a - b);
    return { name, at: [+to.x.toFixed(1), +to.z.toFixed(1)], found: !!path, median: (times[9] + times[10]) / 2, worst: times[19] };
  });
  return { cells: w * h, open: reached.reduce((a, b) => a + b, 0), timed };
};

async function hasPlaces(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport });
  await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(20);
  });
  const built = await page.evaluate(inside);
  assert.deepEqual(built.interiors, [true], "the hall is not the only indoor space");
  assert.deepEqual([built.shelterCount, built.shelters], [3, [1, 1, 1]], "the open huts and the generator house do not keep the rain off");
  assert.deepEqual(built.lights, Array(4).fill({ distance: 13, shadow: false }));
  assert.deepEqual(built.stuck, [], "enemies would start in a wall or a dead end");
  assert.ok(built.ground >= 20 && built.air >= 9, `too few spawns: ${built.ground} ground, ${built.air} air`);
  assert.ok(built.cover >= 30, `only ${built.cover} cover points`);
  assert.equal(built.shots, 17);
  assert.deepEqual(await page.evaluate(routes, TOUR_PAIRS), [], "enemies have no path between places");
  assert.deepEqual(await page.evaluate(narrowLanes), [], "no lane of 1.4 m leads to these places");
  assert.deepEqual(await page.evaluate(doors), [], "the player cannot walk in");
  assert.deepEqual(await page.evaluate(inTheOpenPassage), [], "drawn things by the generator house can be walked through");
  const tour = await page.evaluate(houndTour, ["jetty", "village", "hall", "works"]);
  assert.deepEqual(tour, { reached: 3, dropped: [] }, "a hound cannot walk the island");
  const posts = await page.evaluate(unreachedPosts);
  assert.ok(posts.tried >= 50, `only ${posts.tried} posts`);
  assert.deepEqual(posts.failed, [], "no path from the jetty to these");
  const search = await page.evaluate(failedSearches);
  assert.equal(search.timed[0].found, false, "the middle of the headland was reached");
  assert.deepEqual(errors, []);
  await page.close();
  const times = search.timed.map((t) => `${t.name} ${t.at.join(" ")}: median ${t.median.toFixed(2)} ms, worst ${t.worst.toFixed(2)} ms`);
  return `paths from the jetty to all ${posts.tried} posts; failed searches over ${search.open} open cells of ${search.cells}: ${times.join("; ")}`;
}

const climbRoute = () => {
  const G = __G;
  const { CONTAINER, STAIR, SPOTS, onHeadland } = SLFulmar;
  const { low, along, length } = CONTAINER;
  const at = (d, side = 0) => [low[0] + along[0] * d - along[1] * side, low[1] + along[1] * d + along[0] * side];
  G.level.climb.set(true);
  const cells = G.level.climb.boxes;
  const alongOf = (b) => ((b.min.x + b.max.x) / 2 - low[0]) * along[0] + ((b.min.z + b.max.z) / 2 - low[1]) * along[1];
  const firstStep = {
    minX: STAIR.foot - STAIR.step,
    maxX: STAIR.foot,
    minZ: STAIR.z - STAIR.width / 2,
    maxZ: STAIR.z + STAIR.width / 2,
  };
  const gap = (b) => Math.hypot(Math.max(b.min.x - firstStep.maxX, 0, firstStep.minX - b.max.x), Math.max(b.min.z - firstStep.maxZ, 0, firstStep.minZ - b.max.z));
  const [nearest] = cells.filter((b) => b.max.y >= STAIR.first - 0.95).sort((a, b) => gap(a) - gap(b));
  const once = () => {
    let pressed = 0;
    return () => pressed++ === 0;
  };
  const P = G.player.pos;
  const [edgeX, edgeZ] = at(0.2);
  const first = G.physics.groundHeight(edgeX, edgeZ, 2);
  const [sx, sz] = at(-2);
  T.place(sx, 0, sz);
  T.stride([at(-0.4)], { reach: 0.1 });
  T.stride([at(1.4)], { jump: once() });
  const onContainer = P.y > 0.6 && alongOf({ min: P, max: P }) > 0 && alongOf({ min: P, max: P }) < length;
  const edge = [29.3, -19.3];
  let takeoff = null;
  const atTheEdge = () => {
    if (takeoff !== null || Math.hypot(P.x - edge[0], P.z - edge[1]) > 0.3) return false;
    takeoff = P.y;
    return true;
  };
  T.stride([at(length / 2), edge, [firstStep.minX - 0.5, STAIR.z - 0.3]], { jump: atTheEdge });
  const onStairs = P.y >= STAIR.first - 0.01 && P.x < STAIR.foot && Math.abs(P.z - STAIR.z) < STAIR.width / 2;
  T.stride([[21, STAIR.z], [20, -20], [24, -30]]);
  return {
    first,
    takeoff,
    frontCells: cells.filter((b) => alongOf(b) < 0.6).map((b) => +b.max.y.toFixed(2)),
    second: STAIR.first - nearest.max.y,
    across: gap(nearest),
    onContainer,
    onStairs,
    onTop: onHeadland(P.x, P.z) && Math.abs(P.y - 9) < 0.01,
    end: P.y,
    cells: cells.length,
  };
};

const standing = () => {
  const G = __G;
  const { shape, onHeadland, STAIR, SPOTS } = SLFulmar;
  const STEP = 0.5;
  const FOOT = 0.22;
  const RADIUS = 0.32;
  const DUCKED = 1.15;
  const { grid } = shape;
  const columns = Math.ceil((grid.maxX - grid.minX) / STEP);
  const rows = Math.ceil((grid.maxZ - grid.minZ) / STEP);
  const point = (i, k) => [grid.minX + (i + 0.5) * STEP, grid.minZ + (k + 0.5) * STEP];
  const solid = G.physics.boxes.filter((b) => !b.bulletOnly);
  const near = Array.from({ length: columns * rows }, () => []);
  for (const b of solid)
    for (let i = Math.max(0, Math.floor((b.min.x - 0.5 - grid.minX) / STEP)); i < columns && point(i, 0)[0] <= b.max.x + 0.5; i++)
      for (let k = Math.max(0, Math.floor((b.min.z - 0.5 - grid.minZ) / STEP)); k < rows && point(0, k)[1] <= b.max.z + 0.5; k++) near[i * rows + k].push(b);
  const places = near.map((boxes, n) => {
    const [x, z] = point(Math.floor(n / rows), n % rows);
    const tops = new Set(shape.groundAt(x, z) ? [0] : []);
    for (const b of boxes) if (b.min.x <= x + FOOT && b.max.x >= x - FOOT && b.min.z <= z + FOOT && b.max.z >= z - FOOT) tops.add(b.max.y);
    const fits = (y) =>
      !boxes.some((b) => b.max.y > y + 0.42 && b.min.y < y + DUCKED && Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)) < RADIUS);
    return [...tops].filter(fits).map((y) => ({ y, x, z, seen: false }));
  });
  const offsets = [];
  const span = Math.round(3.5 / STEP);
  for (let i = -span; i <= span; i++) for (let k = -span; k <= span; k++) if (Math.hypot(i, k) <= span) offsets.push([i, k]);
  const indexOf = ([x, z]) => [Math.floor((x - grid.minX) / STEP), Math.floor((z - grid.minZ) / STEP)];
  const [si, sk] = indexOf(SPOTS.jetty);
  const start = places[si * rows + sk].find((p) => p.y === 0);
  start.seen = true;
  const todo = [[si, sk, start]];
  const high = [];
  let headland = 0;
  let reached = 0;
  const onStairs = ({ x, y, z }) => y >= 4.4 && x > STAIR.foot - STAIR.count * STAIR.step && x < STAIR.foot && Math.abs(z - STAIR.z) < STAIR.width / 2;
  while (todo.length) {
    const [i, k, from] = todo.pop();
    reached++;
    if (onHeadland(from.x, from.z) && from.y > 8.5) headland++;
    if (from.y > 6 || onStairs(from) || (onHeadland(from.x, from.z) && from.y > 6)) high.push(`${from.x} ${from.y.toFixed(2)} ${from.z}`);
    for (const [di, dk] of offsets) {
      const [a, b] = [i + di, k + dk];
      if (a < 0 || b < 0 || a >= columns || b >= rows) continue;
      for (const to of places[a * rows + b])
        if (!to.seen && to.y <= from.y + 1.05) {
          to.seen = true;
          todo.push([a, b, to]);
        }
    }
  }
  return { reached, headland, high: high.slice(0, 6) };
};

const appearing = async () => {
  const G = __G;
  const { nav, boxes } = G.physics;
  const { CONTAINER, SPOTS } = SLFulmar;
  const state = () => {
    let tris = 0;
    G.level.root.traverseVisible((o) => o.isMesh && (tris += (o.geometry.index || o.geometry.attributes.position).count / 3));
    nav.isWalkable(0, 0);
    return { boxes: G.physics.boxes.length, grid: nav._grid().blocked.join(""), tris };
  };
  const [x, z] = [0, 1].map((k) => CONTAINER.low[k] + (CONTAINER.along[k] * CONTAINER.length) / 2);
  T.place(38, 0, -10);
  G.player.yaw = Math.atan2(38 - x, -10 - z);
  T.sim(2);
  G.render.frame(0.016);
  const before = state();
  const programs = G.render.renderer.info.programs.length;
  G.level.climb.set(true);
  G.level.climb.set(true);
  const shown = state();
  G.render.frame(0.016);
  G.render.frame(0.016);
  const late = G.render.renderer.info.programs.length - programs;
  const under = nav.isWalkable(x, z);
  const cliff = nav.isWalkable(...SPOTS.cliff);
  G.level.climb.set(false);
  const after = state();
  return {
    added: shown.boxes - before.boxes,
    moreTris: shown.tris - before.tris,
    asBefore: [after.boxes === before.boxes, after.grid === before.grid, after.tris === before.tris],
    late,
    under,
    cliff,
  };
};

const fallSouth = ([x, z]) => {
  T.place(x, 9, z);
  const [end] = T.stride([[x, -11]], { secs: 3 });
  const health = __G.player.health;
  const [on] = T.stride([[x + 3, -9]], { secs: 3 });
  return { lost: 100 - health, y: end.y, walked: Math.hypot(on.x - end.x, on.z - end.z) };
};

const rocks = () => {
  const G = __G;
  const { THREE } = G;
  const { reach } = SLFulmar;
  const boxes = G.physics.boxes.filter((b) => !b.bulletOnly);
  const outside = (x, y, z) =>
    Math.min(...boxes.filter((b) => b.max.y >= y - 0.3 && b.min.y <= y).map((b) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z))));
  const point = new THREE.Vector3();
  const sticking = [];
  let checked = 0;
  G.level.root.traverse((o) => {
    if (!o.isMesh || o.material.name !== "island_rock") return;
    const { position } = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const { x, y, z } = point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      if (y < 0.3 || y > 9 || reach(x, z) > 0.85) continue;
      checked++;
      const by = outside(x, y, z);
      if (by > 0.3) sticking.push(`${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}: ${by.toFixed(2)} m`);
    }
  });
  const inland = new THREE.Vector3(0, 0, -1);
  const boulders = [];
  for (let x = -37; x < -1; x += 0.5) {
    const hit = G.physics.raycast(new THREE.Vector3(x, 0.4, -28.7), inland, 2);
    if (hit && hit.point.z > -29.4 && !(boulders.length && x - boulders[boulders.length - 1] < 2)) boulders.push(x);
  }
  return { checked, sticking: sticking.slice(0, 6), boulders: boulders.length };
};

const hollows = () => {
  const G = __G;
  const { THREE } = G;
  const { HEADLAND, TOP, LANDING, onHeadland, reach } = SLFulmar;
  const rock = [];
  const roofs = [];
  G.level.root.updateMatrixWorld(true);
  G.level.root.traverse((o) => {
    if (o.isMesh && o.material.name === "island_rock") rock.push(o);
    if (o.isMesh && o.material.name === "island_grass") roofs.push(o);
  });
  const box = (b) => new THREE.Box3(b.min.clone(), b.max.clone());
  const headland = G.physics.boxes.filter((b) => !b.playerOnly && b.surface === "dirt" && b.max.y === TOP).map(box);
  const ridge = G.physics.boxes.filter((b) => !b.playerOnly && b.surface === "concrete" && b.min.y === 0 && b.max.y === 5).map(box);
  const ray = new THREE.Raycaster();
  const stopped = (boxes) => {
    const point = new THREE.Vector3();
    return Math.min(...boxes.map((b) => (ray.ray.intersectBox(b, point) ? point.distanceTo(ray.ray.origin) : Infinity)));
  };
  const worst = { headland: { by: -Infinity }, ridge: { by: -Infinity }, grass: { by: 0 } };
  const tried = { headland: 0, ridge: 0, grass: 0 };
  const note = (name, by, where) => {
    tried[name]++;
    if (by > worst[name].by) worst[name] = { by: +by.toFixed(2), where };
  };
  const probe = (name, boxes, x, z, nx, nz, y) => {
    const direction = new THREE.Vector3(-nx, 0, -nz);
    ray.set(new THREE.Vector3(x + nx * 3, y, z + nz * 3), direction);
    ray.far = 8;
    const solid = stopped(boxes);
    if (solid === Infinity) return;
    const [hit] = ray.intersectObjects(rock);
    note(name, (hit ? hit.distance : Infinity) - solid, `${x.toFixed(1)} ${y} ${z.toFixed(1)}`);
  };
  const lip = (x, z, nx, nz) => {
    ray.set(new THREE.Vector3(x + nx * 3, TOP - 0.1, z + nz * 3), new THREE.Vector3(-nx, 0, -nz));
    ray.far = 8;
    const solid = stopped(headland);
    if (solid === Infinity) return;
    const [ex, ez] = [x + nx * (3 - solid), z + nz * (3 - solid)];
    let inside = 0;
    for (; inside < 2; inside += 0.05) {
      const [px, pz] = [ex - nx * inside, ez - nz * inside];
      if (px > LANDING.minX && px < LANDING.maxX && pz > LANDING.minZ && pz < LANDING.maxZ) break;
      ray.set(new THREE.Vector3(px, TOP + 3, pz), new THREE.Vector3(0, -1, 0));
      ray.far = 3.1;
      if (ray.intersectObjects(roofs).length) break;
    }
    note("grass", inside, `${x.toFixed(1)} ${z.toFixed(1)}`);
  };
  const outwards = HEADLAND.map(([ax, az], i) => {
    const [bx, bz] = HEADLAND[(i + 1) % HEADLAND.length];
    const length = Math.hypot(bx - ax, bz - az);
    let normal = [(bz - az) / length, (ax - bx) / length];
    if (onHeadland((ax + bx) / 2 + normal[0] * 0.1, (az + bz) / 2 + normal[1] * 0.1)) normal = normal.map((v) => -v);
    return { ax, az, bx, bz, length, normal };
  });
  outwards.forEach(({ ax, az, bx, bz, length, normal: [nx, nz] }, i) => {
    const before = outwards[(i + outwards.length - 1) % outwards.length].normal;
    const mitre = [nx + before[0], nz + before[1]].map((v) => v / Math.hypot(nx + before[0], nz + before[1]));
    const points = [[ax, az, ...mitre]];
    for (let along = 0.4; along < length; along += 0.4) points.push([ax + ((bx - ax) * along) / length, az + ((bz - az) * along) / length, nx, nz]);
    for (const [x, z, dx, dz] of points) {
      if (z < -29.6 || (dz < 0.5 && Math.abs(dx) < 0.5)) continue;
      for (const y of [0.5, 1.3, 2.5, 4, 6, 8, 8.8]) probe("headland", headland, x, z, dx, dz, y);
      lip(x, z, dx, dz);
    }
  });
  for (let x = -37; x < 40; x += 0.3) if (reach(x, -30) <= 0.83 && !onHeadland(x, -30.1)) for (const y of [0.5, 1.3, 2.5, 3.5, 4.5]) probe("ridge", ridge, x, -30, 0, 1, y);
  return { tried, worst };
};

const wedge = () => {
  const G = __G;
  const { THREE } = G;
  const { CONTAINER } = SLFulmar;
  const { physics } = G;
  const { low, along, width } = CONTAINER;
  const at = (run, side) => [low[0] + along[0] * run - along[1] * side, low[1] + along[1] * run + along[0] * side];
  const across = new THREE.Vector3(-along[1], 0, along[0]);
  const before = new Set(physics.boxes);
  const grid = () => (physics.nav.isWalkable(0, 0), physics.nav._grid().blocked.join(""));
  const clear = grid();
  G.level.climb.set(true);
  G.level.root.updateMatrixWorld(true);
  const added = physics.boxes.filter((b) => !before.has(b));
  const [x, z] = at(4.9, -2);
  const fire = (y) => physics.raycast(new THREE.Vector3(x, y, z), across, 3.2);
  const under = fire(0.25);
  const side = fire(2.5);
  const wreck = G.level.climb.object.children[0];
  const up = new THREE.Raycaster();
  let worst = 0;
  let raised = 0;
  for (const b of added.filter((b) => !b.playerOnly)) {
    const [cx, cz] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
    if ((cx - low[0]) * along[0] + (cz - low[1]) * along[1] < CONTAINER.length / 2) continue;
    up.set(new THREE.Vector3(cx, -5, cz), new THREE.Vector3(0, 1, 0));
    const [hit] = up.intersectObject(wreck, true);
    const drawn = hit ? Math.max(0, hit.point.y) : 0;
    if (drawn > 0.3) raised++;
    worst = Math.max(worst, Math.abs(b.min.y - drawn));
  }
  const walkable = physics.nav.isWalkable(...at(4.9, 0));
  const [px, pz] = at(4.9, -2.2);
  T.place(px, 0, pz);
  const [end] = T.stride([at(4.9, 0)], { secs: 2 });
  const stoppedAt = (end.z - low[1]) * along[0] - (end.x - low[0]) * along[1];
  G.level.climb.set(false);
  return {
    under: under && `${under.surface} at ${under.dist.toFixed(2)}`,
    side: side && [side.surface, +side.dist.toFixed(2)],
    raised,
    worst: +worst.toFixed(2),
    walkable,
    stoppedOutside: stoppedAt < -width / 2,
    wedges: added.filter((b) => b.playerOnly).length,
    asBefore: [physics.boxes.length === before.size, grid() === clear],
  };
};

async function walking(browser, params) {
  const { page, errors } = await openGame(browser, { params: { walk: "island", ...params }, viewport });
  await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(20);
  });
  return { page, errors };
}

async function climbsToTheMast(browser) {
  const { page, errors } = await walking(browser);
  const cliffs = await page.evaluate(rocks);
  assert.ok(cliffs.checked > 1000, `only ${cliffs.checked} rock points were checked`);
  assert.deepEqual(cliffs.sticking, [], "rock can be walked into");
  assert.ok(cliffs.boulders >= 4, `only ${cliffs.boulders} boulders lie at the foot of the ridge`);
  const { tried, worst } = await page.evaluate(hollows);
  assert.ok(tried.headland > 300 && tried.ridge > 500 && tried.grass > 40, `too few rays: ${JSON.stringify(tried)}`);
  assert.ok(worst.headland.by <= 0.45 && worst.ridge.by <= 0.45, `the drawn rock is behind its collision: ${JSON.stringify(worst)}`);
  assert.ok(worst.grass.by <= 0.35, `the grass stops short of the edge: ${JSON.stringify(worst.grass)}`);
  const below = await page.evaluate(wedge);
  assert.equal(below.under, null, "a shot under the raised end is stopped in the air");
  assert.ok(below.side && below.side[0] === "metal" && below.side[1] > 0.5 && below.side[1] < 1.2, `a shot at the side of the container: ${below.side}`);
  assert.ok(below.raised >= 3 && below.worst <= 0.3, `the collision does not start at the drawn bottom: ${JSON.stringify(below)}`);
  assert.ok(!below.walkable && below.stoppedOutside && below.wedges > 0, `the space under the container is open: ${JSON.stringify(below)}`);
  assert.deepEqual(below.asBefore, [true, true], "boxes or walkable grid differ after the container left");
  const without = await page.evaluate(standing);
  assert.ok(without.reached > 10000, `only ${without.reached} standing places were reached`);
  assert.deepEqual(without.high, [], "there is another way up");
  const { added, moreTris, asBefore, late, under, cliff } = await page.evaluate(appearing);
  assert.ok(added > 53 && added <= 63, `the container adds its boxes once: ${added}`);
  assert.ok(moreTris > 0, "nothing new is drawn with the container");
  assert.deepEqual(asBefore, [true, true, true], "boxes, walkable grid or triangles differ after the container left");
  assert.equal(late, 0, "a shader was compiled when the container appeared");
  assert.deepEqual([under, cliff], [false, true], "enemies walk through the container or cannot reach the cliff");
  const fall = await page.evaluate(fallSouth, [29.2, -21]);
  assert.ok(fall.y === 0 && fall.lost >= 35 && fall.lost <= 55 && fall.walked > 1, `falling off the headland: ${JSON.stringify(fall)}`);
  const on = await page.evaluate(climbRoute);
  assert.ok(on.first <= 0.95 && on.first >= 0.6, `jump 1 is ${on.first} m`);
  assert.ok(on.frontCells.filter((top) => top <= 0.95).length >= 3, `the low end is too narrow to jump on: ${on.frontCells}`);
  assert.ok(on.second <= 0.95 && on.across <= 1.3, `jump 2 is ${on.second} m up and ${on.across} m across`);
  assert.deepEqual([on.onContainer, on.onStairs, on.onTop], [true, true, true], `the climb fails at walking speed: ${JSON.stringify(on)}`);
  assert.equal(on.end, 9);
  assert.ok((await page.evaluate(standing)).headland > 100, "the headland is not reached with the container");
  const onto = await page.evaluate(fallSouth, [29.2, -21]);
  assert.ok(onto.lost <= 55 && onto.walked > 1, `stuck after falling onto the container: ${JSON.stringify(onto)}`);
  const { tris, boxes } = await page.evaluate(budget);
  assert.ok(tris <= MAX_TRIS, `the island is ${tris} triangles with the container`);
  assert.ok(boxes <= YARD_BOXES, `the island has ${boxes} collision boxes with the container`);
  const again = await page.evaluate(async () => {
    const shown = __G.physics.boxes.length;
    await __G.game.start({ skipIntro: true, mode: "mission" });
    return shown - __G.physics.boxes.length;
  });
  assert.equal(again, added, "a new run keeps the container");
  assert.deepEqual(errors, []);
  await page.close();
  const asked = await walking(browser, { climb: "1" });
  assert.ok(await asked.page.evaluate(() => !__G.physics.nav.isWalkable(31.5, -18.5)), "climb=1 does not show the container");
  assert.deepEqual(asked.errors, []);
  await asked.page.close();
  return `drawn behind collision at most ${worst.headland.by} m on the headland, ${worst.ridge.by} m on the ridge, grass ${worst.grass.by} m short\n    climb: ${on.first.toFixed(2)} m, then ${on.second.toFixed(2)} m up and ${on.across.toFixed(2)} m across; ${tris} triangles, ${boxes} boxes with the container`;
}

const jettyEdges = () => {
  const { JETTY } = SLFulmar;
  const middle = (JETTY.minZ + JETTY.maxZ) / 2;
  const short = [];
  const walk = (from, to, jump) => {
    T.place(from[0], 0, from[1]);
    const [end] = T.stride([to], { sprint: true, jump, secs: 2 });
    return end;
  };
  const deck = Array.from({ length: 50 }, (_, i) => -61.6 + i * 0.4);
  for (const jump of [false, true]) {
    for (const x of deck) {
      const north = walk([x, middle], [x, -60], jump);
      const south = walk([x, middle], [x, 60], jump);
      if (north.z > 3.4 || north.low < -0.1) short.push(`north at x ${x.toFixed(1)}: z ${north.z.toFixed(2)}, lowest ${north.low.toFixed(1)}`);
      if (south.z < 6.6 || south.low < -0.1) short.push(`south at x ${x.toFixed(1)}: z ${south.z.toFixed(2)}, lowest ${south.low.toFixed(1)}`);
      for (const toX of [x - 30, x + 30])
        for (const toZ of [-60, 60]) {
          const slant = walk([x, middle], [toX, toZ], jump);
          if (slant.low < -0.1) short.push(`fell from x ${x.toFixed(1)} towards ${toX.toFixed(0)} ${toZ}: lowest ${slant.low.toFixed(1)}`);
        }
    }
    const end = walk([JETTY.minX + 3, middle], [-120, middle], jump);
    if (end.x > -61.6 || end.low < -0.1) short.push(`end: x ${end.x.toFixed(2)}, lowest ${end.low.toFixed(1)}`);
  }
  const blocked = [];
  for (const x of [-54, -52, -50])
    for (const z of [1.5, 8.5]) {
      T.place(x, 0, middle);
      const [out, back] = T.stride([[x, z], [x, middle]], { secs: 3 });
      if (!out.there || !back.there || Math.min(out.y, back.y) !== 0) blocked.push(`x ${x} to z ${z}: ${out.z.toFixed(2)} then ${back.z.toFixed(2)}`);
    }
  for (const z of [3.4, 6.6]) {
    T.place(-60, 0, z);
    const [out, back] = T.stride([[-46, z], [-60, z]], { secs: 4 });
    if (!out.there || !back.there) blocked.push(`along z ${z}: ${out.x.toFixed(2)} then ${back.x.toFixed(2)}`);
  }
  return { short, blocked };
};

const coastEdges = () => {
  const G = __G;
  const { THREE, physics } = G;
  const { reach, onHeadland, onJetty, ridge, shoreHeight, shape, SEA_Y } = SLFulmar;
  const guards = physics.boxes.filter((b) => b.playerOnly && b.min.y === 0 && b.max.y === 40);
  const down = new THREE.Raycaster();
  const ground = G.level.root.children.filter((child) => child !== G.level.climb.object);
  const drawnAt = (x, z) => {
    down.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    const hit = down.intersectObjects(ground, true).find((h) => h.object.material.name.startsWith("island_"));
    return hit ? hit.point.y : -Infinity;
  };
  const touches = (x, z) => guards.some((b) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)) < 0.32);
  const far = [];
  const uneven = [];
  const escaped = [];
  const gaps = [];
  for (let degrees = 0; degrees < 360; degrees += 10) {
    const a = (degrees * Math.PI) / 180;
    const at = (r) => [Math.cos(a) * r, Math.sin(a) * r];
    let stop = null;
    let water = 20;
    let closed = false;
    for (; shoreHeight(...at(water)) > SEA_Y; water += 0.02) {
      const [x, z] = at(water);
      closed ||= onHeadland(x, z) || ridge(x, z);
      if (stop === null && touches(x, z)) stop = water;
    }
    if (closed || onJetty(...at(water))) continue;
    gaps.push(stop === null ? Infinity : water - stop);
    if (stop === null || water - stop > 2.5) far.push(`${degrees} degrees: ${stop === null ? "nothing stops" : (water - stop).toFixed(2)}`);
    if (stop === null) continue;
    for (let r = stop - 3; r <= stop; r += 0.1) {
      const y = drawnAt(...at(r));
      if (Math.abs(y) > 0.05) {
        uneven.push(`${degrees} degrees, ${(stop - r).toFixed(1)} m inland: drawn at ${y.toFixed(2)}`);
        break;
      }
    }
    for (const jump of [false, true]) {
      const [x, z] = at(stop - 1.5);
      T.place(x, 0, z);
      const [end] = T.stride([at(120)], { sprint: true, jump, secs: 2 });
      if (end.low < -0.1 || !shape.groundAt(end.x, end.z)) escaped.push(`${degrees} degrees: at ${end.x.toFixed(2)} ${end.z.toFixed(2)}, lowest ${end.low.toFixed(1)}`);
    }
  }
  return { tried: gaps.length, widest: Math.max(...gaps), far, uneven, escaped };
};

async function walksToTheEdge(browser) {
  const { page, errors } = await walking(browser);
  await page.evaluate(() => {
    SLLevelCells.enabled = false;
    SLLevelCells.showAll();
  });
  const jetty = await page.evaluate(jettyEdges);
  const coast = await page.evaluate(coastEdges);
  const { boxes } = await page.evaluate(budget);
  const note = `edge: ${coast.tried} angles, at most ${coast.widest.toFixed(2)} m from the water; ${boxes} boxes`;
  assert.deepEqual(jetty.short, [], `the jetty cannot be walked to its edges (${note})`);
  assert.ok(coast.tried >= 25, `only ${coast.tried} angles of open coast`);
  assert.deepEqual(coast.far, [], `the player is stopped far from the water (${note})`);
  assert.deepEqual(jetty.blocked, [], "a step at the corner of the jetty and the beach");
  assert.deepEqual(coast.uneven, [], "the ground drawn at the edge is not level with the feet");
  assert.deepEqual(coast.escaped, [], "the player can walk or jump into the sea");
  assert.ok(boxes - BOXES_BEFORE <= EXTRA_BOXES, `${boxes - BOXES_BEFORE} more collision boxes`);
  assert.deepEqual(errors, []);
  await page.close();
  return note;
}

async function ignoresAnUnknownPlace(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "nonsense" }, viewport });
  const started = await page.evaluate(async () => {
    const walk = SLOperations.walk;
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(20);
    return { walk, op: SLOperations.current.id, area: SLAreas.current, state: __G.game.state };
  });
  assert.deepEqual(started, { walk: null, op: "first-light", area: "yard", state: "playing" });
  assert.deepEqual(errors, []);
  await page.close();
}

module.exports = {
  climbRoute,
  name: "fulmar",
  async run(browser) {
    await walksTheIsland(browser);
    const places = await hasPlaces(browser);
    const notes = await keepsThePlayerAshore(browser);
    const edge = await walksToTheEdge(browser);
    const climbed = await climbsToTheMast(browser);
    await ignoresAnUnknownPlace(browser);
    await namesTheCardAfterTheArea(browser);
    await walksWhenHoldoutWasSaved(browser);
    await toursWithoutCuttingThrough(browser);
    return [places, notes, edge, climbed];
  },
};
