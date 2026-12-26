const assert = require("assert/strict");
const { openGame } = require("../harness");

const LOW_SHADOW_STEP = 6;
const MEDIUM_REDRAWS = 20;
const viewport = { width: 480, height: 270 };

const carryCamera = () => {
  window.moveTo = (x, z) => {
    T.tp(x, z);
    __G.camera.position.set(x, __G.player.pos.y + 1.6, z);
  };
};

const awayFromPlayer = async ([x, z]) => {
  const { camera, render, player, time } = __G;
  T.tp(x, z);
  window.__setShot({ cam: [x - 40, 2, z + 30, x, 2, z].join(",") });
  const from = time.frame;
  while (time.frame < from + 4) await new Promise((r) => setTimeout(r, 30));
  const { target } = render.sun;
  const found = {
    toCamera: Math.hypot(target.position.x - camera.position.x, target.position.z - camera.position.z),
    toPlayer: Math.hypot(target.position.x - player.pos.x, target.position.z - player.pos.z),
  };
  window.__setShot({ cam: "" });
  return found;
};

const visit = async (id) => {
  const ok = await SLAreas.ensure(id);
  const from = __G.time.frame;
  while (__G.time.frame < from + 4) await new Promise((r) => setTimeout(r, 30));
  const { sea } = __G.ground;
  return {
    ok,
    area: SLAreas.current,
    seaY: +(sea.geometry.attributes.position.getY(0) + sea.position.y).toFixed(3),
    programs: __G.renderer.info.programs.map((p) => ({ key: p.cacheKey, baker: __G.renderer.getContext().getShaderSource(p.fragmentShader).includes("uOut") })),
  };
};

const hitBelow = ([x, z]) => {
  const { THREE, physics } = __G;
  const hit = physics.raycast(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0), 20);
  return { surface: hit.surface, y: +hit.point.y.toFixed(3) };
};

const foam = () => {
  const G = __G;
  const { THREE, ground, renderer, scene } = G;
  const { reach, ISLE } = SLFulmar;
  const hidden = [
    ...scene.children.filter((c) => c !== ground.root && !c.isLight),
    ...ground.root.children.filter((c) => c !== ground.sea),
  ].filter((o) => o.visible);
  hidden.forEach((o) => (o.visible = false));
  const [halfX, halfZ, width, height] = [90, 70, 900, 700];
  const camera = new THREE.OrthographicCamera(-halfX, halfX, halfZ, -halfZ, 1, 100);
  camera.position.set(0, 40, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType });
  const pixels = new Float32Array(width * height * 4);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  renderer.setRenderTarget(null);
  target.dispose();
  hidden.forEach((o) => (o.visible = true));
  const light = (x, z) => {
    const i = (Math.floor(((halfZ - z) / (2 * halfZ)) * height) * width + Math.floor(((x + halfX) / (2 * halfX)) * width)) * 4;
    return pixels[i] + pixels[i + 1] + pixels[i + 2];
  };
  const ring = (from, to) => {
    const found = [];
    for (let degrees = 0; degrees < 360; degrees += 1.5) {
      const a = (degrees * Math.PI) / 180;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      for (let out = from; out <= to; out += 0.2) {
        const t = (ISLE.shore + out / Math.min(ISLE.rx, ISLE.rz)) / reach(dx, dz);
        found.push(light(dx * t, dz * t));
      }
    }
    return found;
  };
  const [band, past, open] = [ring(0.1, 0.9), ring(6.1, 6.9), ring(14, 15)];
  const usual = [...open].sort((a, b) => a - b)[open.length >> 1];
  const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const bright = (list) => list.filter((v) => v > usual * 2.5).length / list.length;
  return { band: mean(band), past: mean(past), open: mean(open), bandBright: bright(band), pastBright: bright(past), openBright: bright(open) };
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
  const size = 192;
  const target = new THREE.WebGLRenderTarget(size, size, { type: THREE.FloatType });
  const pixels = new Float32Array(size * size * 4);
  const out = {};
  for (const [name, { kind, at, eye, top, bottom, fov = 90 }] of Object.entries(views)) {
    const camera = new THREE.PerspectiveCamera(fov, 1, eye - top, eye - bottom);
    camera.position.set(at[0], eye, at[1]);
    camera.up.set(0, 0, 1);
    camera.lookAt(at[0], eye - 1, at[1] + 0.0001);
    camera.updateMatrixWorld(true);
    const shown = [ground.rain.visible, ground.splash.visible];
    ground.rain.visible = kind === "rain";
    ground.splash.visible = kind === "splash";
    let lit = 0;
    for (let k = 0; k < 40; k++) {
      ground.update(0.21);
      ground.rain.visible = kind === "rain";
      ground.splash.visible = kind === "splash";
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 1);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      for (let i = 0; i < pixels.length; i += 4) lit += pixels[i] + pixels[i + 1] + pixels[i + 2] > 0 ? 1 : 0;
    }
    [ground.rain.visible, ground.splash.visible] = shown;
    out[name] = lit;
  }
  renderer.setRenderTarget(null);
  target.dispose();
  scene.background = background;
  hidden.forEach((o) => (o.visible = true));
  return out;
};

const ground0 = (at) => ({ kind: "splash", at, eye: 4, top: 0.5, bottom: -0.2 });
const RAIN_VIEWS = {
  grass: ground0([-10, 20]),
  grassDrops: { kind: "rain", at: [-10, 20], eye: 4, top: 3, bottom: 0 },
  sea: { kind: "splash", at: [0, 48], eye: 2.4, top: -1.2, bottom: -1.7 },
  aboveSea: { kind: "splash", at: [0, 48], eye: 2.4, top: 0.5, bottom: -1.2 },
  slope: { kind: "splash", at: [0, 37.1], eye: 1, top: -0.05, bottom: -0.95, fov: 60 },
  underSlope: { kind: "splash", at: [0, 37.1], eye: 1, top: -1.15, bottom: -1.7, fov: 30 },
};
const ROOM_VIEWS = Object.fromEntries(
  Object.entries({ hall: [[15, 4], 3], hutNorth: [[-29, -2], 2.6], hutWest: [[-28, 10], 2.6], generator: [[1, 24], 3] }).flatMap(([name, [at, eye]]) => [
    [`${name} splashes`, { kind: "splash", at, eye, top: 0.5, bottom: -0.2, fov: 60 }],
    [`${name} drops`, { kind: "rain", at, eye, top: eye - 0.1, bottom: -0.2, fov: 60 }],
  ]),
);

const sunNow = () => {
  const { sun } = __G.render;
  return { position: sun.position.toArray(), target: sun.target.position.toArray() };
};

const standAt = ([x, z]) => {
  const { renderer, scene, camera, render } = __G;
  moveTo(x, z);
  render.frame(0.016);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  const { sun } = render;
  const c = sun.shadow.camera;
  return {
    player: [__G.player.pos.x, __G.player.pos.z],
    target: [sun.target.position.x, sun.target.position.z],
    camera: c.position.toArray(),
    size: [c.right - c.left, c.top - c.bottom, c.far - c.near],
    pixel: [(c.right - c.left) / sun.shadow.mapSize.x, (c.top - c.bottom) / sun.shadow.mapSize.y],
  };
};

const boxShadow = () => {
  const G = __G;
  moveTo(G.player.pos.x, G.player.pos.z);
  G.render.frame(0.016);
  const { THREE, renderer, scene, ground } = G;
  const P = G.player.pos;
  const centre = new THREE.Vector3(P.x + 3, P.y + 1.5, P.z);
  const away = new THREE.Vector3(-G.render.sunDir.x, 0, -G.render.sunDir.z).normalize();
  const point = centre.clone().addScaledVector(away, 3).setY(P.y);
  const camera = new THREE.OrthographicCamera(-0.3, 0.3, 0.3, -0.3, 0.1, 2);
  camera.position.set(point.x, point.y + 1, point.z);
  camera.up.set(0, 0, -1);
  camera.lookAt(point.x, point.y, point.z);
  camera.updateMatrixWorld(true);
  camera.layers.mask = G.camera.layers.mask;
  const target = new THREE.WebGLRenderTarget(16, 16, { type: THREE.FloatType });
  const pixels = new Float32Array(16 * 16 * 4);
  const shown = [ground.rain.visible, ground.splash.visible];
  ground.rain.visible = ground.splash.visible = false;
  const light = () => {
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, 16, 16, pixels);
    renderer.setRenderTarget(null);
    return pixels.reduce((sum, v, i) => (i % 4 === 3 ? sum : sum + v), 0) / 256;
  };
  SLLevelCells.showAll();
  const open = light();
  const box = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshStandardMaterial());
  box.position.copy(centre);
  box.castShadow = true;
  scene.add(box);
  SLLevelCells.showAll();
  const shaded = light();
  box.removeFromParent();
  box.geometry.dispose();
  box.material.dispose();
  [ground.rain.visible, ground.splash.visible] = shown;
  renderer.shadowMap.needsUpdate = true;
  target.dispose();
  return { open, shaded };
};

const beachView = async () => {
  await __G.game.start({ skipIntro: true, mode: "mission" });
  const G = __G;
  const P = G.player;
  T.god();
  P.pos.set(-10, 0, 35);
  P.vel.set(0, 0, 0);
  P.yaw = Math.atan2(-10 + 22, 35 - 43);
  P.pitch = -0.4;
  const from = G.time.frame;
  while (G.time.frame < from + 30) await new Promise((r) => setTimeout(r, 30));
  const { THREE, camera, render, renderer, level, ground } = G;
  const { reach, ISLE } = SLFulmar;
  const shown = [ground.rain.visible, ground.splash.visible];
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [renderer.domElement.width, renderer.domElement.height];
  const context = canvas.getContext("2d", { willReadFrequently: true });
  ground.rain.visible = ground.splash.visible = false;
  render.frame(0.016);
  context.drawImage(renderer.domElement, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  [ground.rain.visible, ground.splash.visible] = shown;
  const ray = new THREE.Raycaster();
  const seen = (from, to) => {
    const found = [];
    for (let degrees = 90; degrees <= 160; degrees += 0.25) {
      const a = (degrees * Math.PI) / 180;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      for (let out = from; out <= to; out += 0.1) {
        const t = (ISLE.shore + out / Math.min(ISLE.rx, ISLE.rz)) / reach(dx, dz);
        const point = new THREE.Vector3(dx * t, SLFulmar.SEA_Y, dz * t);
        const screen = point.clone().project(camera);
        if (Math.abs(screen.x) > 0.97 || Math.abs(screen.y) > 0.97 || screen.z > 1) continue;
        const distance = camera.position.distanceTo(point);
        if (distance > 25) continue;
        ray.set(camera.position, point.clone().sub(camera.position).normalize());
        const hit = ray.intersectObject(level.root, true)[0];
        if (hit && hit.distance < distance - 0.05) continue;
        const column = Math.floor(((screen.x + 1) / 2) * canvas.width);
        const row = Math.floor(((1 - screen.y) / 2) * canvas.height);
        const i = (row * canvas.width + column) * 4;
        found.push(0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]);
      }
    }
    return found.sort((a, b) => a - b);
  };
  const [line, open] = [seen(0.2, 0.7), seen(4, 7)];
  const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const usual = open[open.length >> 1];
  return {
    samples: [line.length, open.length],
    line: +mean(line).toFixed(1),
    open: +mean(open).toFixed(1),
    lineBright: +(line.filter((v) => v > usual * 1.8).length / line.length).toFixed(3),
    openBright: +(open.filter((v) => v > usual * 1.8).length / open.length).toFixed(3),
  };
};

const walkRedraws = ([x, z]) => {
  const { renderer, render } = __G;
  const { shadowMap } = renderer;
  const original = shadowMap.render;
  let redraws = 0;
  shadowMap.render = function (lights, ...rest) {
    if (this.needsUpdate && lights.length) redraws++;
    return original.call(this, lights, ...rest);
  };
  moveTo(x, z);
  render.frame(0.016);
  redraws = 0;
  for (let i = 1; i <= 40; i++) {
    moveTo(x - i * 0.5, z);
    render.frame(0.016);
  }
  shadowMap.render = original;
  return redraws;
};

const heldShadow = ([x, z]) => {
  const G = __G;
  const { THREE, renderer, scene, render, ground } = G;
  const { shadowMap } = renderer;
  const original = shadowMap.render;
  let redraws = 0;
  shadowMap.render = function (lights, ...rest) {
    if (this.needsUpdate && lights.length) redraws++;
    return original.call(this, lights, ...rest);
  };
  const frame = () => {
    const before = redraws;
    render.frame(0.016);
    return redraws > before;
  };
  moveTo(x, z);
  const centre = new THREE.Vector3(x + 3, G.player.pos.y + 1.5, z);
  const box = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshStandardMaterial());
  box.position.copy(centre);
  box.castShadow = true;
  G.level.root.add(box);
  G.events.emit("shadows:stale");
  SLLevelCells.enabled = false;
  const away = new THREE.Vector3(-render.sunDir.x, 0, -render.sunDir.z).normalize();
  const across = new THREE.Vector3(-away.z, 0, away.x);
  const edge = centre.clone().addScaledVector(away, 3.5).addScaledVector(across, 1.5 * (Math.abs(across.x) + Math.abs(across.z))).setY(G.player.pos.y);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2);
  camera.position.set(edge.x, edge.y + 1, edge.z);
  camera.up.set(0, 0, -1);
  camera.lookAt(edge.x, edge.y, edge.z);
  camera.updateMatrixWorld(true);
  camera.layers.mask = G.camera.layers.mask;
  const target = new THREE.WebGLRenderTarget(64, 64, { type: THREE.FloatType });
  const picture = () => {
    const shown = [ground.rain.visible, ground.splash.visible];
    ground.rain.visible = ground.splash.visible = false;
    const pixels = new Float32Array(64 * 64 * 4);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, 64, 64, pixels);
    renderer.setRenderTarget(null);
    [ground.rain.visible, ground.splash.visible] = shown;
    return Array.from({ length: 64 * 64 }, (_, i) => pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2]);
  };
  for (let i = 0; i < 6 && !frame(); i++);
  frame();
  frame();
  const before = picture();
  const sunBefore = render.sun.position.clone();
  moveTo(x - 8, z);
  const movedRedrew = frame();
  const moved = picture();
  const shifted = render.sun.position.distanceTo(sunBefore);
  const nextRedrew = frame();
  const next = picture();
  box.removeFromParent();
  box.geometry.dispose();
  box.material.dispose();
  target.dispose();
  G.events.emit("shadows:stale");
  SLLevelCells.enabled = true;
  shadowMap.render = original;
  const sorted = [...before].sort((a, b) => a - b);
  const middle = (sorted[40] + sorted[sorted.length - 40]) / 2;
  const shaded = (list) => list.filter((v) => v < middle).length / list.length;
  return {
    contrast: (sorted[sorted.length - 40] - sorted[40]) / sorted[sorted.length - 40],
    shaded: [before, moved, next].map(shaded),
    changed: [moved, next].map((list) => list.filter((v, i) => v < middle !== before[i] < middle).length / list.length),
    redrew: [movedRedrew, nextRedrew],
    shifted,
  };
};

const climbRedraws = () => {
  const { renderer, render, level } = __G;
  const { shadowMap } = renderer;
  const original = shadowMap.render;
  let redraws = 0;
  shadowMap.render = function (lights, ...rest) {
    if (this.needsUpdate && lights.length) redraws++;
    return original.call(this, lights, ...rest);
  };
  const after = (on) => {
    level.climb.set(on);
    redraws = 0;
    for (let i = 0; i < 4; i++) {
      render.frame(0.016);
    }
    return redraws;
  };
  render.frame(0.016);
  const found = [after(true), after(true), after(false)];
  shadowMap.render = original;
  return found;
};

const higherPreset = async (browser, spot) => {
  const { page, errors } = await openGame(browser, { viewport, params: { q: "medium", dynres: "0" } });
  await page.evaluate(carryCamera);
  const yard = await page.evaluate(walkRedraws, [3, 4]);
  await page.evaluate(visit, "island");
  const island = await page.evaluate(walkRedraws, spot);
  const held = await page.evaluate(heldShadow, spot);
  assert.deepEqual({ yard, island }, { yard: MEDIUM_REDRAWS, island: MEDIUM_REDRAWS }, "shadow redraws in 40 frames of walking on Medium");
  assert.ok(held.shifted > 1, `the shadow area did not move on Medium: ${JSON.stringify(held)}`);
  assert.deepEqual(held.redrew, [false, true], `moving forced a shadow redraw on Medium: ${JSON.stringify(held)}`);
  assert.ok(held.changed.every((share) => share < 0.01), `the shadow jumped on Medium: ${JSON.stringify(held)}`);
  assert.deepEqual(errors, []);
  await page.close();
  return island;
};

module.exports = {
  name: "fulmar-weather",
  async run(browser) {
    const { page, errors } = await openGame(browser, { viewport });
    await page.evaluate(carryCamera);
    const boot = await page.evaluate(sunNow);
    const yard = await page.evaluate(visit, "yard");
    const ship = await page.evaluate(visit, "ship");
    assert.equal(ship.seaY, -5.6);
    const island = await page.evaluate(visit, "island");
    assert.deepEqual([island.ok, island.area, island.seaY], [true, "island", -1.6], "the sea is at the wrong height on the island");
    assert.deepEqual(await page.evaluate(hitBelow, [0, 45]), { surface: "water", y: -1.6 });

    const had = new Set([...yard.programs, ...ship.programs].map((p) => p.key));
    const added = island.programs.filter((p) => !had.has(p.key));
    assert.ok(added.length <= 1 && added.every((p) => p.baker), `the island compiles new programs: ${added.map((p) => p.key.slice(0, 80)).join(" | ")}`);

    const shore = await page.evaluate(foam);
    assert.ok(shore.band > shore.open * 1.5 && shore.bandBright > 0.1, `no foam along the shore: ${JSON.stringify(shore)}`);
    assert.ok(shore.past < shore.open * 1.15 && shore.pastBright < shore.openBright + 0.01, `foam 6 m further out: ${JSON.stringify(shore)}`);

    const wet = await page.evaluate(rain, { ...RAIN_VIEWS, ...ROOM_VIEWS });
    for (const open of ["grass", "grassDrops", "sea", "slope"]) assert.ok(wet[open] > 0, `no rain in ${open}: ${JSON.stringify(wet)}`);
    for (const dry of ["aboveSea", "underSlope", ...Object.keys(ROOM_VIEWS)]) assert.equal(wet[dry], 0, `rain in ${dry}: ${JSON.stringify(wet)}`);

    const walking = await openGame(browser, { viewport, params: { walk: "island" } });
    const beach = await walking.page.evaluate(beachView);
    assert.deepEqual(walking.errors, []);
    await walking.page.close();
    assert.ok(beach.samples[0] > 100 && beach.samples[1] > 100, `the shore is not in view: ${JSON.stringify(beach)}`);
    assert.ok(beach.line > beach.open * 1.4 && beach.lineBright > beach.openBright + 0.2, `the waterline does not show from the beach: ${JSON.stringify(beach)}`);

    const spots = await page.evaluate(() => SLFulmar.SPOTS);
    const toured = await page.evaluate(awayFromPlayer, spots.cliff);
    assert.ok(toured.toCamera < LOW_SHADOW_STEP + 0.15 && toured.toPlayer > 40, `the shadow area is not around the camera: ${JSON.stringify(toured)}`);
    const stands = [];
    for (const name of ["jetty", "cliff"]) {
      const at = await page.evaluate(standAt, spots[name]);
      const off = Math.hypot(at.target[0] - at.player[0], at.target[1] - at.player[1]);
      assert.ok(off < LOW_SHADOW_STEP + 0.15, `at the ${name} the shadow area is ${off.toFixed(2)} m from the player`);
      const { open, shaded } = await page.evaluate(boxShadow);
      assert.ok(shaded < open * 0.8, `no shadow at the ${name}: ${shaded} with the box, ${open} without`);
      stands.push(at);
    }
    const near = await page.evaluate(standAt, [spots.cliff[0] - 8, spots.cliff[1]]);
    stands.push(near);
    assert.notDeepEqual(near.camera, stands[1].camera, "the shadow camera did not move");

    const islandRedraws = await page.evaluate(walkRedraws, spots.cliff);
    const held = await page.evaluate(heldShadow, spots.cliff);
    assert.ok(held.shifted > 1, `the shadow area did not move: ${JSON.stringify(held)}`);
    assert.deepEqual(held.redrew, [true, false], `one step did not draw the shadow map once: ${JSON.stringify(held)}`);
    assert.ok(held.contrast > 0.2 && held.shaded[0] > 0.2 && held.shaded[0] < 0.8, `no shadow edge in the picture: ${JSON.stringify(held)}`);
    assert.ok(held.changed.every((share) => share < 0.01), `the shadow jumped: ${JSON.stringify(held)}`);

    assert.deepEqual(await page.evaluate(climbRedraws), [1, 0, 1], "showing or hiding the container does not redraw the shadow map");

    assert.equal((await page.evaluate(visit, "ship")).seaY, -5.6, "the sea is wrong on the ship after the island");
    await page.evaluate(visit, "yard");
    const back = await page.evaluate(sunNow);
    assert.deepEqual(back, boot, "the sun did not return to where it was");
    const home = await page.evaluate(standAt, [3, 4]);
    assert.deepEqual(await page.evaluate(sunNow), boot, "the yard's shadow follows the player");
    assert.equal(await page.evaluate(() => __G.ground.sea.geometry.attributes.position.getY(0) + __G.ground.sea.position.y).then((y) => +y.toFixed(3)), yard.seaY);

    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (v) => v.map((c) => c / Math.hypot(...v));
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    const towards = unit(boot.position.map((v, i) => v - boot.target[i]));
    const right = unit(cross([0, 1, 0], towards));
    const up = cross(towards, right);
    for (const at of stands) {
      assert.deepEqual(at.size.map((v) => v.toFixed(3)), home.size.map((v) => v.toFixed(3)), "the shadow area changed size");
      const moved = at.camera.map((v, i) => v - home.camera[i]);
      for (const [axis, pixel] of [[right, at.pixel[0]], [up, at.pixel[1]]]) {
        const steps = dot(moved, axis) / pixel;
        assert.ok(Math.abs(steps - Math.round(steps)) < 0.001, `the shadow camera moved ${steps} pixels`);
      }
    }
    const yardRedraws = await page.evaluate(walkRedraws, [3, 4]);
    assert.equal(yardRedraws, 0, "walking redraws the yard's shadow map on Low");
    assert.ok(islandRedraws >= 2 && islandRedraws <= 4, `${islandRedraws} shadow redraws in 20 m of walking on the island`);
    assert.deepEqual(errors, []);
    const medium = await higherPreset(browser, spots.cliff);
    return [`${medium} shadow redraws in 40 frames on Medium`, `${islandRedraws} shadow redraws in 20 m of walking on the island, ${yardRedraws} in the yard`, `waterline ${beach.line} against ${beach.open} for open water`, `foam ${(shore.band / shore.open).toFixed(1)}x open water, ${Math.round(shore.bandBright * 100)}% bright in the band`];
  },
};
