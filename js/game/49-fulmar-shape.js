const SLFulmar = (() => {
  const SEA_Y = -1.6;
  const ISLE = { rx: 60, rz: 43, walk: 0.87, shore: 0.96 };
  const JETTY = { minX: -62, maxX: -42, minZ: 3.3, maxZ: 6.7 };
  const START = { x: -57, z: 5 };
  const EXIT = { x: -60.4, z: 5 };
  const HEADLAND = [[13, -24], [18.2, -21.5], [24, -20.6], [30.5, -20.9], [33, -24], [34, -30], [31, -37], [24, -39], [16, -37], [12.5, -31]];
  const TOP = 9;
  const RIDGE = { front: -29.5, west: -38 };
  const SPAN = { x: 72, z: 52 };
  const SHORE_FALL = { from: 0.88, to: 1.1, depth: 5 };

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
  const shoreHeight = (x, z) => -SHORE_FALL.depth * smooth(SHORE_FALL.from, SHORE_FALL.to, reach(x, z));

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

  const shape = {
    grid: { minX: -64, maxX: 58, minZ: -42, maxZ: 39 },
    bounds: { min: [-64, 0, -42], max: [58, 40, 39] },
    groundAt,
    seaY: SEA_Y,
    landHeight: shoreHeight,
    isle: ISLE,
    pathLimit: 40000,
    surf: (x, z) => [x, SEA_Y, z],
  };

  return { SEA_Y, ISLE, JETTY, START, EXIT, HEADLAND, TOP, RIDGE, SPAN, reach, smooth, shoreHeight, onHeadland, onJetty, groundAt, ridge, runs, shape };
})();
