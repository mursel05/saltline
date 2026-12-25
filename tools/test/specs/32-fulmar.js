const assert = require("assert/strict");
const { openGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const MAX_TRIS = 450000;
const YARD_BOXES = 622;
const viewport = { width: 480, height: 270 };

async function quitToTitle(page) {
  await page.evaluate(() => {
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  assert.equal(await page.evaluate(() => __G.game.state), "title");
}

async function walksTheIsland(browser) {
  const storage = { [SAVE]: { v: 3, op: "dockworker", cleared: ["first-light", "dry-tanks"] } };
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport, storage });
  const saved = await page.evaluate((key) => localStorage.getItem(key), SAVE);
  const open = await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(200);
    const P = __G.player.pos;
    return {
      area: SLAreas.current, at: [Math.round(P.x), P.y, Math.round(P.z)], enemies: __G.enemies.aliveCount(),
      state: __G.game.state, listed: SLOperations.OPS.some((o) => o.area === "island"),
      middle: __G.physics.groundHeight(0, 0, 5), sea: __G.physics.groundHeight(0, 38, 5),
    };
  });
  assert.deepEqual(open, { area: "island", at: [-57, 0, 5], enemies: 0, state: "playing", listed: false, middle: 0, sea: -1.6 });
  await quitToTitle(page);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), SAVE), saved, "walking changed the save");
  assert.equal(await page.evaluate(() => SLStats.runs().length), 0, "walking was logged as a run");
  assert.deepEqual(errors, []);
  await page.close();
}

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
  [-13, 0].map((x) => {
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
  const ray = new THREE.Raycaster();
  const visible = (x, z) => {
    ray.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0));
    const [hit] = ray.intersectObject(G.level.root, true);
    return hit ? hit.point.y : -Infinity;
  };
  const wrong = [];
  let checked = 0;
  for (let x = -60.3; x < 58; x += 2)
    for (let z = -37.3; z < 38; z += 2) {
      const floor = G.physics.groundHeight(x, z, 20);
      const around = [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]].map(([dx, dz]) => G.physics.groundHeight(x + dx, z + dz, 20));
      if (floor < 0 || around.some((y) => y !== floor)) continue;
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
    for (const r of [0.9, 0.94]) {
      const [x, z] = at(degrees, r);
      const target = [x, drawnAt(x, z), z];
      const origins = [new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(stand[0], 1.6, stand[1]), new THREE.Vector3(x, 3, z)];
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
    for (const r of [0.9, 0.94, 1]) {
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
    const [hit] = down.intersectObject(G.level.root, true);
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
    T.place(0, 0, z);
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
      const [hit] = down.intersectObject(G.level.root, true);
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
    const [hit] = down.intersectObject(G.level.root, true);
    return hit ? hit.point.y : -Infinity;
  };
  const frame = () => {
    G.input.update(0.05);
    SLThrow.update(0.05);
    G.input.endFrame();
  };
  const press = (type) => dispatchEvent(new KeyboardEvent(type, { code: "KeyH", key: "KeyH" }));
  const landed = [];
  for (const z of [6, 20.5, 22]) {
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

const budget = () => {
  const G = __G;
  let tris = 0;
  for (const root of [G.level.root, G.explosives.root])
    root.traverse((o) => o.isMesh && (tris += ((o.geometry.index || o.geometry.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1)));
  return { tris: Math.round(tris), boxes: G.physics.boxes.length };
};

async function keepsThePlayerAshore(browser) {
  const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport });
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
  assert.ok(thrown.sand.some((g) => g.rest && g.drawn < -0.3), `no grenade came to rest down the beach: ${JSON.stringify(thrown)}`);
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
  const { tris, boxes } = await page.evaluate(budget);
  assert.ok(tris <= MAX_TRIS, `the island is ${tris} triangles`);
  assert.ok(boxes <= YARD_BOXES, `the island has ${boxes} collision boxes`);
  assert.deepEqual(errors, []);
  await page.close();
  return `${tris} triangles, ${boxes} boxes`;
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
  name: "fulmar",
  async run(browser) {
    await walksTheIsland(browser);
    const notes = await keepsThePlayerAshore(browser);
    await ignoresAnUnknownPlace(browser);
    return [notes];
  },
};
