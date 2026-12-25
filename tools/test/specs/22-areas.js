const assert = require("assert/strict");
const { openGame } = require("../harness");

const snapshot = () => {
  const G = __G;
  const grid = G.physics.nav._grid();
  const named = (name) => G.scene.children.filter((c) => c.name === name);
  return {
    area: SLAreas.current,
    grid: [grid.w, grid.h, grid.minX, grid.minZ, grid.blocked.reduce((h, v, i) => (v ? (h * 31 + i) | 0 : h), 7)].join(),
    boxes: G.physics.boxes.length,
    levels: named("level").length,
    levelIsCurrent: named("level")[0] === G.level.root,
    explosives: named("explosives").length,
    moored: G.backdrop.root.visible,
    quay: G.ground.apron.visible,
    foam: G.ground.seaUniforms.uQuay.value,
    beyondQuay: G.physics.groundHeight(34, 0, 5),
    memory: { ...G.renderer.info.memory },
  };
};

const SCRATCH_RELEASE_MS = 4500;

async function settled(page) {
  await page.evaluate(async () => {
    const from = __G.time.frame;
    const until = performance.now() + 60000;
    while (__G.time.frame < from + 4 && performance.now() < until) await new Promise((r) => setTimeout(r, 30));
  });
  return page.evaluate(snapshot);
}

async function go(page, id) {
  const ok = await page.evaluate((id) => SLAreas.ensure(id), id);
  return { ok, ...(await settled(page)) };
}

const shipState = () => {
  const G = __G;
  const { ground, render, physics } = G;
  const plain = (value) => (Array.isArray(value) ? value.map(plain) : value && value.toArray ? value.toArray() : value);
  const outline = (uniforms) =>
    Object.fromEntries(
      Object.entries(uniforms)
        .filter(([name]) => /^u(Quay|Isle|Land|Shore|BoxMin|BoxMax)$/.test(name))
        .map(([name, { value }]) => [name, plain(value)]),
    );
  T.tp(10, 0);
  render.frame(0.016);
  const { sun } = render;
  const { camera, mapSize } = sun.shadow;
  return {
    area: SLAreas.current,
    sea: outline(ground.seaUniforms),
    seaVertices: ground.sea.geometry.attributes.position.count,
    seaY: ground.sea.geometry.attributes.position.getY(0) + ground.sea.position.y,
    rain: outline(ground.rain.material.uniforms),
    deck: physics.groundHeight(36, 0, 5),
    beside: physics.groundHeight(0, 24, 5),
    sun: [...sun.position.toArray(), ...sun.target.position.toArray()],
    shadow: [camera.left, camera.right, camera.top, camera.bottom, camera.near, camera.far, mapSize.x, mapSize.y],
  };
};

const countHandlers = () => {
  const bus = __G.events;
  const { on, off } = bus;
  window.__handlers = 0;
  bus.on = (name, fn) => (window.__handlers++, on.call(bus, name, fn));
  bus.off = (name, fn) => (window.__handlers--, off.call(bus, name, fn));
};

module.exports = {
  name: "areas",
  async run(browser) {
    const { page, errors } = await openGame(browser, { viewport: { width: 480, height: 270 } });
    const boot = await settled(page);
    assert.equal(boot.area, "yard");
    await page.evaluate(countHandlers);

    const ship = await go(page, "ship");
    assert.deepEqual([ship.ok, ship.area], [true, "ship"]);
    assert.deepEqual([ship.levels, ship.levelIsCurrent, ship.explosives], [1, true, 1], "the yard is still in the scene on the ship");
    assert.deepEqual([ship.moored, ship.quay], [false, false], "the quay is still visible from the ship");
    assert.notEqual(ship.grid, boot.grid);

    const limits = await page.evaluate(() => {
      const G = __G;
      const V = G.THREE.Vector3;
      const down = new V(0, -1, 0);
      const surfaceAt = (x, z) => (G.physics.raycast(new V(x, 20, z), down, 60) || {}).surface;
      return {
        deck: G.physics.groundHeight(36, 0, 5),
        beside: G.physics.groundHeight(0, 24, 5),
        water: surfaceAt(0, 24),
        walk: G.physics.nav.isWalkable(34, 0),
        swim: G.physics.nav.isWalkable(0, 24),
      };
    });
    assert.deepEqual(limits, { deck: 0, beside: -5.6, water: "water", walk: true, swim: false }, "the ship's outline is wrong");

    const back = await go(page, "yard");
    assert.equal(back.grid, boot.grid, "the yard's walkable grid changed");
    assert.equal(back.boxes, boot.boxes, "the yard's collision changed");
    assert.deepEqual([back.moored, back.quay, back.levels, back.explosives], [true, true, 1, 1]);
    assert.deepEqual([back.foam, back.beyondQuay], [boot.foam, boot.beyondQuay], "the yard did not get its own water back");
    assert.deepEqual([boot.foam, boot.beyondQuay], [1, -1.6]);

    await go(page, "ship");
    const shipBefore = await page.evaluate(shipState);
    const island = await go(page, "island");
    assert.deepEqual([island.ok, island.area, island.levels, island.levelIsCurrent, island.explosives], [true, "island", 1, true, 1]);
    assert.deepEqual([island.moored, island.quay, island.foam], [false, false, 0], "the quay is still there on the island");
    await go(page, "yard");
    await page.waitForTimeout(SCRATCH_RELEASE_MS);
    const first = await settled(page);
    await go(page, "ship");
    assert.deepEqual(await page.evaluate(shipState), shipBefore, "the ship is not as before after the island");
    await go(page, "island");
    await go(page, "yard");
    await go(page, "ship");
    const last = await go(page, "yard");
    assert.equal(last.grid, boot.grid, "the yard's walkable grid changed after the island");
    assert.equal(last.boxes, boot.boxes, "the yard's collision changed after the island");
    assert.deepEqual(last.memory, first.memory, "swapping leaks geometry or textures");
    assert.equal(await page.evaluate(() => window.__handlers), 0, "swapping leaks event handlers");

    const doubled = await page.evaluate(async () => {
      let builds = 0;
      const ship = SLAreas.get("ship");
      SLAreas.register("counted", { ...ship, create: (n) => (builds++, ship.create(n)) });
      const results = await Promise.all([SLAreas.ensure("counted"), SLAreas.ensure("counted")]);
      return { builds, results, busy: SLAreas.busy, current: SLAreas.current };
    });
    assert.deepEqual(doubled, { builds: 1, results: [true, true], busy: false, current: "counted" }, "two taps built the area twice");

    const crossed = await page.evaluate(async () => {
      const results = await Promise.all([SLAreas.ensure("ship"), SLAreas.ensure("yard")]);
      return { results, current: SLAreas.current };
    });
    assert.deepEqual(crossed, { results: [true, true], current: "yard" }, "asking for another area during a swap ends on the wrong map");

    assert.deepEqual(errors, []);
    const broken = await page.evaluate(async () => {
      SLAreas.register("broken", {
        ...SLAreas.get("ship"),
        create: async (n) => {
          n.physics.addBox([0, 0, 0], [1, 1, 1], {});
          throw new Error("area test failure");
        },
      });
      const ok = await SLAreas.ensure("broken");
      return { ok, covered: !document.getElementById("boot").hidden && !document.getElementById("boot").classList.contains("done") };
    });
    const restored = await settled(page);
    assert.deepEqual([broken.ok, broken.covered], [false, false], "a failed area leaves the loading screen up");
    assert.deepEqual([restored.area, restored.boxes, restored.grid], ["yard", boot.boxes, boot.grid], "a failed area does not bring the yard back");
    assert.ok(errors.length && errors.every((e) => e.includes("area test failure")), `unexpected errors: ${errors}`);
    errors.length = 0;

    await go(page, "ship");
    const sailing = await page.evaluate(shipState);
    const sunk = await page.evaluate(async () => {
      SLAreas.register("broken-island", {
        ...SLAreas.get("island"),
        create: async (n) => {
          n.physics.addBox([0, 0, 0], [1, 1, 1], {});
          throw new Error("island test failure");
        },
      });
      return SLAreas.ensure("broken-island");
    });
    await settled(page);
    assert.equal(sunk, false);
    assert.deepEqual(await page.evaluate(shipState), sailing, "a failed island does not bring the ship back");
    assert.ok(errors.length && errors.every((e) => e.includes("island test failure")), `unexpected errors: ${errors}`);
    errors.length = 0;
    await go(page, "yard");

    const played = await page.evaluate(() => {
      T.start("first-light");
      T.god();
      const relays = __G.level.objectives.map((o) => o.pos);
      for (const r of relays) {
        const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([x, z]) => __G.physics.nav.isWalkable(r.x + x, r.z + z));
        T.tp(r.x + dx * 0.7, r.z + dz * 0.7);
        window.__hold = true;
        T.god();
        T.sim(60);
        window.__hold = false;
        T.sim(2);
      }
      const cut = __G.game.run.cut;
      const boat = __G.level.extraction.pos;
      T.tp(boat.x - 1, boat.z);
      T.god();
      T.sim(10);
      return { relays: relays.length, cut, state: __G.game.state };
    });
    assert.deepEqual(played, { relays: 3, cut: 3, state: "complete" }, "an operation cannot be finished after swapping back to the yard");
    assert.deepEqual(errors, []);
    return [`ten swaps hold at ${last.memory.geometries} geometries and ${last.memory.textures} textures`];
  },
};
