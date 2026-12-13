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

module.exports = {
  name: "ship",
  async run(browser) {
    const { page, errors } = await openGame(browser, { viewport: { width: 480, height: 270 } });
    assert.ok(await page.evaluate(() => SLAreas.ensure("ship")));

    const d = await page.evaluate(deck);
    assert.ok(d.sternToBow > 0, "a ground enemy cannot get from the stern to the bow");
    for (const lanes of d.lanes) {
      assert.equal(lanes.length, 4, `expected four lanes, found ${lanes}`);
      assert.ok(lanes.every((w) => w >= 3), `a lane is too narrow: ${lanes}`);
    }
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

    assert.deepEqual(errors, []);
    return [`${d.tris} triangles, lanes ${d.lanes.map((l) => l.join("/")).join(" and ")} m, ${d.spawns.ground.length}+${d.spawns.air.length} spawns`];
  },
};
