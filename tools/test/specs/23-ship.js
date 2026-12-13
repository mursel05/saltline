const assert = require("assert/strict");
const { openGame } = require("../harness");

const MAX_TRIS = 450000;

const deck = () => {
  const G = __G;
  const V = G.THREE.Vector3;
  const nav = G.physics.nav;
  const { SPOTS } = SLShip;
  const free = (x, y, z) => !G.physics.boxes.some((b) => !b.playerOnly && x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z);
  const gaps = (x) => {
    const found = [];
    let from = null;
    for (let z = -13.5; z <= 13.5; z += 0.02) {
      const open = G.physics.groundHeight(x, z, 0.5) > -0.5 && free(x, 0.9, z);
      if (open && from === null) from = z;
      if (!open && from !== null) (z - from > 1.5 && found.push(+(z - from).toFixed(2)), (from = null));
    }
    return found;
  };
  const route = (a, b) => (nav.findPath(new V(a[0], 0, a[1]), new V(b[0], 0, b[1])) || []).length;
  const spawns = { ground: [], air: [] };
  for (const s of G.level.enemySpawns) spawns[s.type].push({ at: s.pos.toArray(), ok: s.type === "ground" ? nav.isWalkable(s.pos.x, s.pos.z) && route([s.pos.x, s.pos.z], SPOTS.bow) > 0 : free(...s.pos.toArray()) });
  let tris = 0;
  for (const root of [G.level.root, G.explosives.root])
    root.traverse((o) => o.isMesh && (tris += ((o.geometry.index || o.geometry.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1)));
  const over = G.physics.raycast(new V(-9.6, 1.6, 12.2), new V(0, -0.35, 1).normalize(), 60);
  return {
    sternToBow: route(SPOTS.stern, SPOTS.bow),
    lanes: [gaps(-11), gaps(8.5)],
    spawns,
    tris: Math.round(tris),
    over: over && over.surface,
    cover: G.level.coverPoints.filter((c) => nav.isWalkable(c.x, c.z)).length,
    shots: G.level.cinematicPath.length,
    start: nav.isWalkable(G.level.playerStart.pos.x, G.level.playerStart.pos.z),
    ladder: route(SPOTS.lanes, [G.level.extraction.pos.x, G.level.extraction.pos.z]),
    fuses: G.explosives.items.length,
  };
};

const clearance = () => {
  const STEP = 0.1;
  const solid = __G.physics.boxes.filter((b) => !b.bulletOnly && b.max.y > 0.35 && b.min.y < 1.7);
  const room = (x, z) => Math.min(...solid.map((b) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z))));
  const passes = (grid, rows, radius) => {
    const seen = new Set();
    const todo = [];
    const visit = (k) => grid[k] >= radius && !seen.has(k) && (seen.add(k), todo.push(k));
    for (let j = 0; j < rows; j++) visit(j);
    while (todo.length) {
      const k = todo.pop();
      if (k >= grid.length - rows) return true;
      visit(k + rows);
      visit(k - rows);
      k % rows && visit(k - 1);
      (k + 1) % rows && visit(k + 1);
    }
    return false;
  };
  const out = {};
  for (const [side, x0, x1] of [["west", -17, -2.2], ["east", -0.4, 14.4]])
    for (const [lane, z0, z1] of [["port outer", -12.9, -9.6], ["port inner", -4.7, -1.1], ["starboard inner", 1.1, 4.7], ["starboard outer", 9.6, 12.9]]) {
      const rows = Math.round((z1 - z0) / STEP) + 1;
      const columns = Math.round((x1 - x0) / STEP) + 1;
      const grid = Array.from({ length: rows * columns }, (_, k) => room(x0 + Math.floor(k / rows) * STEP, z0 + (k % rows) * STEP));
      let width = 0;
      while (passes(grid, rows, width / 2 + 0.05)) width += 0.1;
      out[`${side} ${lane}`] = +width.toFixed(1);
    }
  return out;
};

const rails = () => {
  const G = __G;
  const out = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const to = [Math.cos(a) * 60, Math.sin(a) * 30];
    const from = SLShip.hullPoint(a, 1.6);
    T.place(from[0], 0, from[1]);
    const [end] = T.stride([to], { sprint: true, jump: i % 2 === 1, secs: 2 });
    end.low < -0.1 && out.push(`${i}: ${from.map((v) => v.toFixed(1))} falls to ${end.low.toFixed(1)}`);
  }
  return out;
};

const ledge = () => {
  const G = __G;
  T.place(0, 0, 8.34);
  G.player.pos.set(0, 5.4, 12.3);
  G.player.onGround = false;
  const [end] = T.stride([[0, 60]], { secs: 2.5 });
  return end.y;
};

const overboard = () => {
  const G = __G;
  T.place(30, 0, 8);
  T.stride([[30, 7]], { secs: 0.5 });
  G.player.pos.set(36, 4, 12.8);
  G.player.onGround = false;
  const [end] = T.stride([[36, 60]], { secs: 4 });
  return { y: end.y, low: end.low, onDeck: SLShip.shape.groundAt(end.x, end.z) };
};

const crossing = () => {
  const reach = [];
  for (const side of [-1, 1]) {
    const { foot, top, middle } = SLShip.SPOTS.crossing;
    T.place(foot[0], 0, foot[1] * side);
    const arrived = T.stride([[top[0], top[1] * side], [middle[0], top[1] * side], middle]);
    reach.push(arrived.map((p) => +p.y.toFixed(2)));
  }
  return reach;
};

const ROOMS = ["mess", "galley", "cabins", "control"];

const tour = (names) => {
  const G = __G;
  const V = G.THREE.Vector3;
  const { rooms } = G.level;
  T.place(38, 0, 0);
  G.enemies.clear();
  const { SPOTS } = SLShip;
  const stops = [SPOTS.stern, ...names.map((n) => [rooms[n].x, rooms[n].z]), SPOTS.lanes].map(([x, z]) => new V(x, 0, z));
  const hound = G.enemies.spawn("hound", stops[0].clone(), { passive: true, patrolLine: stops });
  const visited = {};
  const dropped = [];
  let reached = 0;
  for (let i = 0; i < 2400 && reached < stops.length - 1; i++) {
    const heading = hound.hasGoal;
    G.enemies.update(0.05);
    for (const n of names) {
      const b = rooms[n].bounds;
      hound.pos.x > b.minX && hound.pos.x < b.maxX && hound.pos.z > b.minZ && hound.pos.z < b.maxZ && (visited[n] = true);
    }
    if (!heading || hound.hasGoal) continue;
    reached = hound.patrolI;
    const goal = stops[reached];
    Math.hypot(goal.x - hound.pos.x, goal.z - hound.pos.z) > 0.6 && dropped.push(`stop ${reached} at ${hound.pos.x.toFixed(1)} ${hound.pos.z.toFixed(1)}`);
  }
  const lanes = reached === stops.length - 1 && hound.pos.x > SLShip.CREW.maxX + 1;
  G.enemies.clear();
  return { visited, lanes, dropped, doors: names.map((n) => rooms[n].doors.map((d) => d.width)) };
};

const climbs = () => {
  const out = {};
  for (const [name, [from, ...steps]] of Object.entries(SLShip.SPOTS.climbs)) {
    T.place(from[0], 0, from[1]);
    const walked = T.stride(steps, { secs: 8 });
    out[name] = { y: +walked[walked.length - 1].y.toFixed(2), stuck: walked.findIndex((p) => !p.there) };
  }
  return out;
};

const wheelhouse = () => {
  const G = __G;
  const V = G.THREE.Vector3;
  const eye = new V(-19.6, 7.42, 3);
  const target = new V(-12, 0.9, 3);
  T.place(-21, 5.8, 3);
  const [pressed] = T.stride([[-10, 3]], { sprint: true, jump: true, secs: 2 });
  return { sees: G.physics.lineOfSight(eye, target), x: pressed.x, y: pressed.y };
};

const sea = () => {
  const G = __G;
  const { THREE } = G;
  const ray = new THREE.Raycaster();
  const holes = [];
  for (let x = -140; x <= 140; x += 20)
    for (let z = -110; z <= 110; z += 10) {
      if (SLShip.shape.groundAt(x, z)) continue;
      ray.set(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
      ray.intersectObject(G.ground.sea).length || holes.push(`${x} ${z}`);
    }
  const level = G.physics.raycast(new THREE.Vector3(0, 5, 20), new THREE.Vector3(0, -1, 0), 60);
  ray.set(new THREE.Vector3(0, 40, 20), new THREE.Vector3(0, -1, 0));
  const [drawn] = ray.intersectObject(G.ground.sea);
  return { holes, quay: G.ground.seaUniforms && G.ground.seaUniforms.uQuay.value, freeboard: -level.point.y, drawn: drawn && -drawn.point.y, mirror: G.ground.planar.active };
};

const RAIN_VIEWS = {
  deck: [[-2.4, 8, 3], [-2.4, 0, 3.01]],
  wing: [[-28, 8.6, 11.6], [-28, 5.8, 11.61]],
  overSea: [[0, -1, 24], [0, -5, 24.01]],
  wheelhouse: [[-25, 8.4, 0], [-25, 0, 0.01]],
  controlRoom: [[-22, 2.6, 5], [-22, 0, 5.01]],
  underWing: [[-28, 5.2, 11.6], [-28, 0, 11.61]],
  underDeck: [[0, -0.4, 0], [0, -5, 0.01]],
};

const rain = (views) => {
  const G = __G;
  const { THREE, ground, renderer, scene } = G;
  ground.setRain(1);
  for (let i = 0; i < 200; i++) ground.update(0.05);
  const hidden = [...scene.children, ...ground.root.children].filter((o) => o !== ground.root && o !== ground.rain && o !== ground.splash && o.visible);
  hidden.forEach((o) => (o.visible = false));
  const background = scene.background;
  scene.background = null;
  const size = 96;
  const target = new THREE.WebGLRenderTarget(size, size);
  const pixels = new Uint8Array(size * size * 4);
  const out = {};
  for (const [name, [from, to]] of Object.entries(views)) {
    const camera = new THREE.PerspectiveCamera(24, 1, 0.05, from[1] - to[1]);
    camera.position.set(...from);
    camera.up.set(0, 0, 1);
    camera.lookAt(...to);
    camera.updateMatrixWorld(true);
    let lit = 0;
    for (let k = 0; k < 6; k++) {
      ground.update(0.21);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 1);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      for (let i = 0; i < pixels.length; i += 4) lit += pixels[i] + pixels[i + 1] + pixels[i + 2] > 0 ? 1 : 0;
    }
    out[name] = lit;
  }
  renderer.setRenderTarget(null);
  target.dispose();
  scene.background = background;
  hidden.forEach((o) => (o.visible = true));
  return out;
};

const sway = (headings) => {
  const G = __G;
  const deg = 180 / Math.PI;
  const button = document.querySelector('[data-act="sway"]');
  const step = 1 / 30;
  T.start("quiet-boarding", { quiet: true });
  T.god();
  T.place(-17, 0, 3);
  const watch = () => {
    const seen = { roll: 0, tilt: 0 };
    for (const yaw of headings) {
      G.player.yaw = yaw;
      G.player.pitch = 0;
      T.sim(30, step);
      for (let i = 0; i < 600; i++) {
        T.sim(1, step);
        G.enemies.clear();
        const { x, z } = G.camera.rotation;
        seen.roll = Math.max(seen.roll, Math.abs(z) * deg);
        seen.tilt = Math.max(seen.tilt, Math.abs(x) * deg);
      }
    }
    return { ...seen, saved: JSON.parse(localStorage.getItem("saltline.settings.v1") || "{}").sway, pressed: button.getAttribute("aria-pressed") };
  };
  const misses = () => {
    const scoped = SLArsenal.GUNS.find((g) => g.def && g.def.zoom);
    SLArsenal.equip(G, scoped.id, "pac4");
    G.weapon.equip(scoped.rig);
    const canvas = G.renderer.domElement;
    const mouse = (type, b) => canvas.dispatchEvent(new MouseEvent(type, { button: b, bubbles: true }));
    const fired = [];
    const shoot = G.combat.playerShot;
    G.combat.playerShot = function (from, dir, ...rest) {
      fired.push(dir.clone());
      return shoot.call(this, from, dir, ...rest);
    };
    mouse("mousedown", 2);
    T.sim(60, step);
    const off = [];
    for (let i = 0; i < 4; i++) {
      T.sim(70, step);
      const before = fired.length;
      mouse("mousedown", 0);
      for (let k = 0; k < 4 && fired.length === before; k++) T.sim(1, step);
      const reticle = new G.THREE.Vector3(0, 0, -1).applyQuaternion(G.camera.quaternion);
      fired.length > before && off.push(fired[before].angleTo(reticle) * deg);
      mouse("mouseup", 0);
    }
    mouse("mouseup", 2);
    T.sim(30, step);
    G.combat.playerShot = shoot;
    return off;
  };
  const on = watch();
  const aim = misses();
  button.click();
  const off = watch();
  button.click();
  return { on, off, aim, again: button.getAttribute("aria-pressed") };
};

module.exports = {
  name: "ship",
  async run(browser) {
    const { page, errors } = await openGame(browser, { viewport: { width: 480, height: 270 }, params: { unlockall: "1", step: "1" } });
    assert.ok(await page.evaluate(() => SLAreas.ensure("ship")));

    const d = await page.evaluate(deck);
    assert.ok(d.sternToBow > 0, "a ground enemy cannot get from the stern to the bow");
    for (const lanes of d.lanes) {
      assert.equal(lanes.length, 4, `expected four lanes, found ${lanes}`);
      assert.ok(lanes.every((w) => w >= 3), `a lane is too narrow: ${lanes}`);
    }
    for (const [lane, width] of Object.entries(await page.evaluate(clearance))) assert.ok(width >= 1.4, `cover and barrels leave only ${width} m in the ${lane} lane`);
    assert.ok(d.start && d.ladder > 0, "the start or the bow ladder is blocked");
    assert.equal(d.over, "water", "shots over the rail hit an invisible floor beside the hull");
    assert.ok(d.spawns.ground.length >= 12 && d.spawns.air.length >= 6, `too few spawns: ${d.spawns.ground.length} ground, ${d.spawns.air.length} air`);
    const stuck = [...d.spawns.ground, ...d.spawns.air].filter((s) => !s.ok).map((s) => s.at.join(" "));
    assert.equal(stuck.join(", "), "", "enemies would start in a wall or a dead end");
    assert.ok(d.cover >= 16, `only ${d.cover} cover points`);
    assert.ok(d.shots >= 4, "no title camera path");
    assert.ok(d.fuses >= 4, `only ${d.fuses} explosive barrels`);
    assert.ok(d.tris > 20000 && d.tris <= MAX_TRIS, `the ship is ${d.tris} triangles`);

    assert.deepEqual(await page.evaluate(rails), [], "the player can walk or jump off the deck");
    assert.equal(await page.evaluate(ledge), 0, "jumping at the rail leaves the player standing on thin air");
    const back = await page.evaluate(overboard);
    assert.ok(back.low < -0.5, `the overboard check never left the deck: ${JSON.stringify(back)}`);
    assert.ok(back.onDeck && back.y > -0.1, `falling overboard leaves the player at ${JSON.stringify(back)}`);
    for (const climb of await page.evaluate(crossing)) assert.ok(climb.every((y) => y > 2.4), `the crossing bridge cannot be climbed: ${climb}`);

    const walk = await page.evaluate(tour, ROOMS);
    ROOMS.forEach((room, i) => {
      assert.ok(walk.visited[room], `a hound cannot walk into the ${room}`);
      assert.ok(walk.doors[i].length >= 2, `${room} is a dead end`);
      assert.ok(walk.doors[i].every((w) => w >= 1.8), `${room} has a door of ${walk.doors[i]} m`);
    });
    assert.ok(walk.lanes, "the hound cannot get out to the lanes again");
    assert.deepEqual(walk.dropped, [], "the hound snags on a doorway and gives up");
    const climbed = await page.evaluate(climbs);
    for (const way of ["inside", "port", "starboard"]) assert.ok(climbed[way].y >= 5.7, `${way} stairs stop at ${JSON.stringify(climbed[way])}`);
    const view = await page.evaluate(wheelhouse);
    assert.ok(view.sees, "the lanes cannot be seen from the wheelhouse");
    assert.ok(view.x < -19 && view.y > 5, `the player can jump out of the wheelhouse window: ${JSON.stringify(view)}`);
    assert.equal(await page.evaluate(() => __G.level.interiorBoxes.length), 1);

    const water = await page.evaluate(sea);
    assert.deepEqual(water.holes, [], "the sea has holes around the ship");
    assert.equal(water.quay, 0, "the quay's foam is drawn on the open sea");
    assert.ok(water.freeboard > 5, `the deck is only ${water.freeboard} m above the water`);
    assert.ok(Math.abs(water.freeboard - water.drawn) < 0.01, `shots hit the water at ${-water.freeboard}, it is drawn at ${-water.drawn}`);
    const wet = await page.evaluate(rain, RAIN_VIEWS);
    for (const open of ["deck", "wing", "overSea"]) assert.ok(wet[open] > 0, `no rain over the ${open}: ${JSON.stringify(wet)}`);
    for (const dry of ["wheelhouse", "controlRoom", "underWing", "underDeck"]) assert.equal(wet[dry], 0, `it rains in ${dry}: ${JSON.stringify(wet)}`);

    const rolling = await page.evaluate(sway, [0, -Math.PI / 2, 2.2]);
    assert.ok(rolling.on.roll > 0.2 && rolling.on.roll <= 0.6, `the horizon sways by ${rolling.on.roll}°`);
    assert.ok(rolling.on.tilt > 0.1 && rolling.on.tilt <= 0.6, `the horizon tilts by ${rolling.on.tilt}°`);
    assert.equal(rolling.aim.length, 4, "the rifle did not fire");
    assert.ok(rolling.aim.every((miss) => miss <= 0.02), `shots miss the reticle by ${rolling.aim}°`);
    assert.ok(rolling.off.roll < 1e-6 && rolling.off.tilt < 1e-6, `the horizon still sways with the setting off: ${JSON.stringify(rolling.off)}`);
    assert.deepEqual([rolling.on.pressed, rolling.off.pressed, rolling.off.saved, rolling.again], ["true", "false", false, "true"]);

    assert.deepEqual(errors, []);
    return [`${d.tris} triangles, lanes ${d.lanes.map((l) => l.join("/")).join(" and ")} m, ${d.spawns.ground.length}+${d.spawns.air.length} spawns`];
  },
};
