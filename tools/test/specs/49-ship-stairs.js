const assert = require("assert/strict");
const { openGame } = require("../harness");

const PAIRS = {
  yard: [[-30, 18, 20, -20], [0, 0, 28, 20], [-19, -25, 24, 6], [10, 14, -34, -10]],
  island: [[-55, 5, 28, -10], [-29, 1, 1, 24], [-47, 5, 40, 10], [-2, -19, -32, -9]],
  ship: [[38, 0, -36, 0], [-29.5, 6.15, 24, 1.4], [-21.4, 3.4, -27, 12], [6, 2.6, -21.5, -6]],
};
const RECORDED = {
  yard: [
    "-26.25 0 18.25, -22.75 0 16.25, -11.75 0 16.25, -4.25 0 6.75, 3.25 0 6.25, 8.25 0 6.25, 8.25 0 -0.25, 9.25 0 -7.25, 17.25 0 -12.75, 20 0 -20",
    "4.75 0 -1.25, 14.75 0 -0.75, 17.25 0 0.25, 20.25 0 -0.25, 21.25 0 -1.25, 24.75 0 -1.25, 24.75 0 1.25, 22.75 0 1.75, 22.75 0 3.75, 25.25 0 6.75, 25.25 0 7.75, 26.75 0 8.25, 28 0 20",
    "-18.75 0 -12.25, -16.75 0 -9.25, -10.25 0 -8.75, -8.75 0 -7.25, -8.75 0 -6.25, -2.25 0 -4.75, 0.25 0 -1.75, 14.75 0 -0.75, 17.25 0 0.25, 20.25 0 -0.25, 21.25 0 -1.25, 24.75 0 -1.25, 24.75 0 1.25, 22.75 0 1.75, 22.75 0 3.75, 24 0 6",
    "8.75 0 14.25, 9.25 0 6.25, 7.75 0 2.75, 7.75 0 -0.25, 6.75 0 -1.25, -15.75 0 -1.25, -23.25 0 -2.75, -31.25 0 -9.25, -34 0 -10",
  ],
  island: [
    "-51.25 0 4.25, -42.25 0 0.75, -24.25 0 -10.25, -22.25 0 -10.25, -21.25 0 -12.75, -14.25 0 -17.25, 4.75 0 -19.25, 28.25 0 -10.75",
    "-21.25 0 1.75, -21.25 0 5.25, -22.75 0 5.75, -22.75 0 12.25, -13.25 0 22.25, -4.75 0 22.75, -4.25 0 23.75, 1 0 24",
    "-32.75 0 12.75, -31.25 0 14.25, -20.25 0 15.25, -18.25 0 17.25, -14.75 0 17.25, 10.25 0 10.25, 40 0 10",
    "-14.25 0 -17.25, -21.75 0 -12.25, -22.25 0 -10.25, -32 0 -9",
  ],
  ship: [
    "38.25 0 1.25, 35.75 0 1.25, 35.25 0 0.25, 16.75 0 0.25, 14.25 0 -2.25, -2.25 0 -2.25, -3.75 0 -3.75, -16.25 0 -2.75, -17.75 0 -0.25, -36 0 0",
    "-27.75 0 6.25, -25.25 0 4.75, -20.25 0 4.75, -20.25 0 5.25, -17.75 0 5.25, -16.75 0 3.75, -11.75 0 3.75, -2.75 0 2.25, -0.75 0 0.75, -0.25 0 -2.25, 14.25 0 -2.25, 24 0 1.4",
    "-20.25 0 4.75, -20.25 0 5.25, -17.75 0 5.25, -16.75 0 3.75, -1.25 0 3.25, -1.25 0 10.25, -3.25 0 11.75, -27 0 12",
    "3.75 0 2.25, -0.25 0 2.25, -1.75 0 -1.75, -3.75 0 -3.75, -17.75 0 -2.75, -17.75 0 -5.75, -20.25 0 -5.75",
  ],
};

const recordPaths = (pairs) => pairs.map(([ax, az, bx, bz]) => (__G.physics.nav.findPath(new __G.THREE.Vector3(ax, 0, az), new __G.THREE.Vector3(bx, 0, bz)) || []).map((p) => [p.x, p.y, p.z].map((v) => +v.toFixed(2)).join(" ")).join(", "));

const load = async (page, id) => {
  await page.evaluate((op) => T.start(op), id);
  await page.waitForFunction(() => __G.game.state === "playing", null, { timeout: 90000 });
};

const helpers = () => {
  const G = __G;
  const { physics } = G;
  const V = (...a) => new G.THREE.Vector3(...a);
  window.N = {
    V,
    nav: physics.nav,
    round: (p) => [p.x, p.y, p.z].map((v) => +v.toFixed(2)),
    places: { control: V(-21.5, 0, 5), bow: V(36, 0, 3), deck: V(-27, 2.9, 5), bridge: V(-23, 5.8, 3), port: V(-29, 5.8, -12), starboard: V(-29, 5.8, 12) },
    walk(path, from) {
      const taken = new Set(path.filter((p) => p.stair).map((p) => p.stair.id));
      let length = 0;
      let last = from;
      let bad = null;
      for (const p of path) {
        const along = p.stair && last.stair === p.stair;
        if (!along && !physics.lineOfSight(V(last.x, last.y + 0.6, last.z), V(p.x, p.y + 0.6, p.z))) bad ||= [N.round(last), N.round(p)];
        if (!along && Math.abs(last.y - p.y) > 0.3) bad ||= ["height", N.round(last), N.round(p)];
        length += along ? Math.abs(p.s - last.s) : last.distanceTo(p);
        last = p;
      }
      return { taken: [...taken], length: +length.toFixed(1), end: N.round(last), bad };
    },
  };
};

const floors = () => {
  const { nav, places, V } = N;
  const level = (x, y, z) => nav.floor(V(x, y, z));
  const free = (x, y, z) => nav.isWalkable(x, z, y);
  const routes = {};
  for (const [a, from] of Object.entries(places))
    for (const [b, to] of Object.entries(places)) {
      if (a === b) continue;
      const path = nav.findPath(from, to);
      routes[`${a} ${b}`] = path && N.walk(path, from);
    }
  const roam = [places.deck, places.bridge].map((at) => Array.from({ length: 60 }, () => nav.randomPoint(at, 12)).every((p) => p.y === at.y && free(p.x, p.y, p.z)));
  const container = __G.physics.boxes.find((b) => b.max.y > 2.4 && b.max.y < 5 && b.min.y < 0.2 && b.max.x - b.min.x > 5 && b.min.x > -15);
  const top = [(container.min.x + container.max.x) / 2, container.max.y, (container.min.z + container.max.z) / 2];
  const stair = nav.stairs[0];
  const middle = Object.assign(stair.at(stair.length / 2, V()), { stair, s: stair.length / 2 });
  return {
    levels: { deck: level(-27, 2.9, 5), bridge: level(-23, 5.8, 3), wing: level(-29, 5.8, 12), under: level(-29, 0, 12), container: level(...top), roof: level(-25, 8.82, 0), beside: level(-10, 5.8, 0) },
    free: { deck: free(-27, 2.9, 5), bridge: free(-23, 5.8, 3), wing: free(-29, 5.8, 12), door: free(-21.5, 2.9, -0.74) },
    blocked: { wall: free(-27, 2.9, -0.74), well: free(-22, 2.9, 9.4), hole: free(-24, 5.8, 10.5), edge: free(-29, 5.8, 12.8), under: free(-23, 0, 9.3) },
    lines: { room: nav.clearLine(V(-28, 2.9, 3), V(-28, 2.9, 7)), wall: nav.clearLine(V(-28, 2.9, 5), V(-21, 2.9, 1)), floors: nav.clearLine(V(-28, 0, 5), V(-28, 2.9, 5)) },
    nearest: N.round(nav.nearest(-27, -0.74, 2.9)),
    routes,
    roam,
    onStair: { found: nav.stairAt(middle).stair === stair, up: N.walk(nav.findPath(middle, places.bow), middle), down: N.walk(nav.findPath(places.bow, middle), places.bow), middle: N.round(middle) },
  };
};

function checkFloors(r) {
  assert.deepEqual(r.levels, { deck: 1, bridge: 2, wing: 2, under: 0, container: 0, roof: 0, beside: 0 });
  assert.deepEqual(Object.values(r.free), [true, true, true, true], JSON.stringify(r.free));
  assert.deepEqual(Object.values(r.blocked), [false, false, false, false, false], JSON.stringify(r.blocked));
  assert.deepEqual(r.lines, { room: true, wall: false, floors: false });
  assert.equal(r.nearest[1], 2.9);
  assert.deepEqual(r.roam, [true, true], "a random point leaves its floor");
  for (const [name, route] of Object.entries(r.routes)) assert.ok(route && !route.bad, `no clear way for ${name}: ${JSON.stringify(route)}`);
  const over = (name) => r.routes[name].taken.join();
  assert.deepEqual([over("control deck"), over("control bridge"), over("deck bridge")], ["0", "0,1", "1"]);
  assert.equal(over("bow port"), "2", "the bow to the port wing does not take the outer stairs");
  assert.equal(over("bow starboard"), "3");
  assert.equal(over("port bow"), "2");
  assert.ok(r.onStair.found && !r.onStair.up.bad && !r.onStair.down.bad, JSON.stringify(r.onStair));
  assert.deepEqual(r.onStair.down.end, r.onStair.middle);
}

module.exports = {
  name: "ship-stairs",
  async run(browser) {
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" }, viewport: { width: 480, height: 270 } });
    for (const [area, op] of [["yard", "first-light"], ["island", "landfall"], ["ship", "quiet-boarding"]]) {
      await load(page, op);
      assert.deepEqual(await page.evaluate(recordPaths, PAIRS[area]), RECORDED[area], `paths in the ${area} changed`);
    }
    await page.evaluate(helpers);
    checkFloors(await page.evaluate(floors));
    assert.deepEqual(errors, []);
    await page.close();
    return ["paths on one level are the recorded ones", "every room of the ship has a way over the stairs"];
  },
};
