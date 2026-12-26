const SLFulmar = (() => {
  const SEA_Y = -1.6;
  const ISLE = { rx: 60, rz: 43, walk: 0.944, shore: 0.96 };
  const JETTY = { minX: -62, maxX: -42, minZ: 3.3, maxZ: 6.7 };
  const START = { x: -57, z: 5 };
  const BOAT = { x: -57, z: 9 };
  const EXIT = { x: -60.4, z: 5 };
  const HEADLAND = [[13, -24], [18.2, -21.5], [24, -20.6], [30.5, -20.9], [33, -24], [34, -30], [31, -37], [24, -39], [16, -37], [12.5, -31]];
  const TOP = 9;
  const HALL_RIDGE = 2.2;
  const RIDGE = { front: -29.5, west: -38 };
  const SPAN = { x: 72, z: 52 };
  const SHORE_FALL = { from: 0.946, to: 1, depth: 5 };
  const JAMB = 0.5;
  const STAIR = { z: -17.5, foot: 27.9, step: 0.436, rise: 0.335, first: 4.5, count: 14, width: 2.6 };
  const LANDING = { minX: 18.4, maxX: 21.8, minZ: -23.6, maxZ: -16 };
  const CONTAINER = { low: [33.72, -16.47], along: [-0.743, -0.669], length: 5.28, width: 2.4, lowTop: 0.76, highTop: 3.81 };
  const SPOTS = {
    jetty: [-50, 5],
    beach: [-35, 20],
    village: [-23, 1],
    hutNorth: [-29, -2],
    hutWest: [-28, 10],
    range: [-13, -20],
    generator: [1, 24],
    hall: [15, 4.5],
    works: [32, 12],
    cliff: [35, -14],
  };
  const ROOMS = [
    { kind: "hut", x: -29, z: -2, w: 6, d: 4.4, h: 2.8, thick: 0.25, head: 2.2, doors: { south: [-29, 1.4] } },
    { kind: "hut", x: -28, z: 10, w: 4.4, d: 6, h: 2.8, thick: 0.25, head: 2.2, doors: { east: [10, 1.4] } },
    { kind: "generator", x: 1, z: 24, w: 9, d: 7, h: 4.2, thick: 0.3, head: 2.4, doors: { west: [24, 1.6], east: [24, 1.6] } },
    { kind: "hall", x: 15, z: -1, w: 28, d: 18, h: 7, thick: 0.4, head: 4.5, doors: { south: [15, 8], west: [-1, 6], east: [-1, 6] } },
    { kind: "control", x: 28, z: -32, y: TOP, w: 5, d: 4, h: 2.6, thick: 0.25, head: 2.2, doors: { west: [-32, 1.4] } },
  ];
  const blocks = (kind, h, list) => list.map(([x, z, w, d, y]) => ({ kind, x, z, w, d, h, ...(y && { y }) }));
  const BLOCKS = [
    ...ROOMS.flatMap(walls),
    ...blocks("hut", 2.8, [[-20, -4, 6, 4.4], [-19, 9, 6, 4.4], [-12, 2, 4.4, 6]]),
    ...blocks("well", 1, [[-23, 3.5, 1.2, 1.2]]),
    ...blocks("fence", 1.8, [
      [-13, -28.5, 34, 0.12],
      [-26.75, -11.5, 6.5, 0.12],
      [-8.25, -11.5, 24.5, 0.12],
      [-30, -20, 0.12, 17],
      [4, -25, 0.12, 7],
      [4, -15, 0.12, 7],
    ]),
    ...blocks("wall", 1.3, [[-24, -16, 5, 0.6], [-17, -23, 0.6, 5], [-11, -16, 5, 0.6], [-5, -24, 5, 0.6], [-1, -15, 0.6, 4]]),
    ...blocks("target", 2.2, [-27, -20, -13, -6, 1].map((x) => [x, -27, 1.3, 0.2])),
    ...blocks("tower", 5, [[-13, -13.4, 3, 3]]),
    ...blocks("tank", 3.4, [[-7, 25, 3, 3], [-10.5, 25, 3, 3]]),
    ...blocks("conveyor", 0.8, [[15, -1.2, 20, 1.6]]),
    ...blocks("core", 4, [[25.5, -1, 2.8, 2.8]]),
    ...blocks("container", 2.59, [[43, 0, 6.1, 2.4], [43, 3, 6.1, 2.4], [33, 21, 6.1, 2.4], [12, 13, 6.1, 2.4], [19, 15, 6.1, 2.4], [43, 1.5, 6.1, 2.4, 2.59]]),
    ...blocks("mast", 19, [[21.5, -31, 3.4, 3.4, TOP]]),
  ];

  function walls({ kind, x, z, y, w, d, h, thick, doors }) {
    return ["north", "south", "west", "east"].flatMap((side) => {
      const axis = side === "north" || side === "south" ? "x" : "z";
      const out = side === "north" || side === "west" ? -1 : 1;
      const across = axis === "x" ? z + (out * (d - thick)) / 2 : x + (out * (w - thick)) / 2;
      const centre = axis === "x" ? x : z;
      const half = axis === "x" ? w / 2 : d / 2 - thick;
      const piece = ([from, to, jamb]) => {
        const [middle, length] = [(from + to) / 2, to - from];
        const rect = axis === "x" ? { x: middle, z: across, w: length, d: thick } : { x: across, z: middle, w: thick, d: length };
        return { kind, ...rect, h, ...(y && { y }), axis, out, ...(jamb && { jamb }) };
      };
      if (!doors[side]) return [piece([centre - half, centre + half])];
      const [at, width] = doors[side];
      const [left, right] = [at - width / 2, at + width / 2];
      return [
        [centre - half, left - JAMB],
        [left - JAMB, left, true],
        [right, right + JAMB, true],
        [right + JAMB, centre + half],
      ].map(piece);
    });
  }

  function reach(x, z) {
    const u = x / ISLE.rx;
    const v = z / ISLE.rz;
    const a = Math.atan2(v, u);
    return Math.hypot(u, v) / (1 + 0.05 * Math.sin(3 * a + 1) + 0.035 * Math.sin(7 * a));
  }

  function onHeadland(x, z) {
    let inside = false;
    HEADLAND.forEach(([ax, az], i) => {
      const [bx, bz] = HEADLAND[(i + 1) % HEADLAND.length];
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) inside = !inside;
    });
    return inside;
  }

  const smooth = (from, to, v) => {
    const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
    return t * t * (3 - 2 * t);
  };
  const shoreHeight = (x, z) => -SHORE_FALL.depth * Math.min(1, Math.max(0, (reach(x, z) - SHORE_FALL.from) / (SHORE_FALL.to - SHORE_FALL.from)));

  const onJetty = (x, z) => x >= JETTY.minX && x <= JETTY.maxX && z >= JETTY.minZ && z <= JETTY.maxZ;
  const groundAt = (x, z) => reach(x, z) <= ISLE.walk || onJetty(x, z);
  const ridge = (x, z) => z < RIDGE.front && x > RIDGE.west && reach(x, z) <= ISLE.walk && !onHeadland(x, z);

  function runs(test, cell = 1) {
    const found = [];
    const columns = Math.ceil(SPAN.x / cell);
    const rows = Math.ceil(SPAN.z / cell);
    let above = new Map();
    for (let row = -rows; row < rows; row++) {
      const here = new Map();
      let from = null;
      for (let column = -columns; column <= columns; column++) {
        const inside = column < columns && test((column + 0.5) * cell, (row + 0.5) * cell);
        if (inside) from ??= column;
        else if (from !== null) {
          const key = `${from} ${column}`;
          const run = above.get(key) || found[found.push([from * cell, row * cell, column * cell, 0]) - 1];
          run[3] = (row + 1) * cell;
          here.set(key, run);
          from = null;
        }
      }
      above = here;
    }
    return found;
  }

  const COAST_POINTS = 90;
  const MAP_WALL_HEIGHT = 1.6;

  function outline() {
    const coast = Array.from({ length: COAST_POINTS }, (_, i) => {
      const a = (i / COAST_POINTS) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * ISLE.rx, Math.sin(a) * ISLE.rz];
      const inward = ISLE.walk / reach(x, z);
      return [x * inward, z * inward];
    });
    return {
      shore: coast,
      walls: BLOCKS.filter((b) => b.h > MAP_WALL_HEIGHT).map(({ x, z, w, d }) => ({ x, z, w, h: d })),
    };
  }

  const above = (kind, list, from, to) => {
    const { x, z, w, d } = list.find((b) => b.kind === kind);
    return { min: [x - w / 2, from, z - d / 2], max: [x + w / 2, to, z + d / 2] };
  };
  const hallHeight = ROOMS.find((room) => room.kind === "hall").h;
  const gulls = {
    x0: -63,
    x1: 60,
    z0: -41,
    z1: 40,
    keepOut: [above("mast", BLOCKS, TOP, TOP + BLOCKS.find((b) => b.kind === "mast").h), above("hall", ROOMS, hallHeight, hallHeight + HALL_RIDGE)],
  };

  const shape = {
    gulls,
    grid: { minX: -64, maxX: 62, minZ: -42, maxZ: 42 },
    bounds: { min: [-64, 0, -42], max: [62, 40, 42] },
    groundAt,
    seaY: SEA_Y,
    landHeight: shoreHeight,
    isle: ISLE,
    pathLimit: 40000,
    walkFrom: [START.x, START.z],
    surf: (x, z) => [x, SEA_Y, z],
  };

  return { SEA_Y, SHORE_FALL, ISLE, JETTY, START, EXIT, BOAT, HEADLAND, TOP, HALL_RIDGE, RIDGE, SPAN, STAIR, LANDING, CONTAINER, SPOTS, ROOMS, BLOCKS, reach, smooth, shoreHeight, onHeadland, onJetty, groundAt, ridge, runs, outline, shape, MAP_WALL_HEIGHT };
})();
