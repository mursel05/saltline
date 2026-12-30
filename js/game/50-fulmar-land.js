const SLFulmarLand = (() => {
  const { HEADLAND, TOP, RIDGE, JETTY, SPAN, SEA_Y, SHORE_FALL, STAIR, LANDING, CONTAINER, reach, smooth, shoreHeight, onHeadland, ridge, runs } = SLFulmar;
  const GUARD_TOP = 40;
  const RIDGE_TOP = 5;
  const RIDGE_FACE = Math.floor(RIDGE.front);
  const RIDGE_FADE = [18, 32];
  const SEABED = -5;
  const HIDDEN = -4;
  const BUMP = 0.3;
  const HEADLAND_CELL = 0.25;
  const WEDGE_GAP = 0.3;
  const SLAB_THICKNESS = 0.3;
  const SLAB_PROUD = 0.13;
  const WORKS = { minX: 0, maxX: 48, minZ: -12, maxZ: 20 };
  const SAND_FROM = 0.8;
  const GUARD_REACH = 0.937;
  const GUARD_CELL = 0.75;
  const JETTY_GUARD = 0.5;
  const JETTY_LEDGE = 0.3;
  const NEIGHBOURS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dz) => [dx, dz]));
  const BOULDERS = [
    [-35, -29.4, 0.9],
    [-30.5, -29.6, 0.65],
    [-22.5, -29.5, 1.05],
    [-15.5, -29.6, 0.7],
    [-9, -29.4, 0.95],
    [-2.5, -29.6, 0.8],
    [2.5, -29.5, 1],
    [12, -29.4, 0.9],
    [12.2, -25.6, 1],
    [15.4, -22.3, 0.8],
    [27.6, -20.8, 0.6],
    [31.8, -22.2, 0.75],
    [34, -26.5, 1],
    [34.3, -29.6, 1.05],
  ];
  const RIDGE_ROCKS_TO = 16;
  const RAIL = 0.95;
  const BROKEN_NORTH_STEPS = 2;
  const STAIR_POSTS = [
    [26.4, 5.2],
    [22, 8.6],
  ];
  const RUBBLE = [
    [30.5, -14.2, 1.9, 0.5, 0.3],
    [35.4, -19.6, 2.2, -0.4, -0.25],
    [37.4, -16.6, 1.6, 1.1, 0.4],
    [27.6, -14.4, 1.4, 1.4, -0.5],
  ];
  const CONTAINER_POSE = { position: [31.28, 1.25, -18.67], roll: 5, yaw: -42, tilt: -30, height: 2.59 };
  const CELL = 0.5;
  const SKID_COLOR = 0x3f382f;
  const DIRT_COLOR = 0x5c4c39;
  const SKID = { from: 2.9, to: 9.5, step: 0.55, halfWidth: 0.34, sides: [-0.95, 0.95] };
  const DIRT_MOUNDS = [
    [0.2, -1.75, 0.85],
    [0.1, 1.8, 0.9],
    [-1.2, -1.7, 0.7],
    [-1.3, 1.75, 0.75],
    [0.9, -1.3, 0.55],
    [0.8, 1.4, 0.5],
  ];

  const dry = (x, z) => reach(x, z) <= GUARD_REACH || onHeadland(x, z);
  const screenedFrom = RIDGE.west + 1;
  const screenedTo = Math.min(...HEADLAND.map(([x]) => x)) - 1;
  const screened = (x, z) => z < RIDGE.front - 1 && x > screenedFrom && x < screenedTo;
  const guarded = (x, z) => !dry(x, z) && !screened(x, z) && NEIGHBOURS.some(([dx, dz]) => dry(x + dx, z + dz));
  const wobble = (x, z) => Math.sin(x * 0.31 + z * 0.17) + Math.sin(x * 0.13 - z * 0.37 + 2) + 0.6 * Math.sin(x * 0.71 + z * 0.53);
  const ridgeHeight = (x, z) => SEABED + (5.55 - SEABED + 0.17 * wobble(x, z)) * (1 - smooth(0.96, 1.08, reach(x, z))) * (1 - smooth(...RIDGE_FADE, x));
  const jitter = (a, b) => {
    const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const steps = (from, to, size) => {
    const count = Math.ceil((to - from) / size);
    return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
  };

  function face(sheet, corners, towards) {
    const [a, b, c] = corners;
    const u = b.map((v, i) => v - a[i]);
    const w = c.map((v, i) => v - a[i]);
    const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...normal) < 1e-6) return;
    const [nx, ny, nz] = normal.map(Math.abs);
    const horizontal = ny >= nx && ny >= nz;
    const ordered = normal.reduce((sum, v, i) => sum + v * towards[i], 0) < 0 ? [a, c, b] : corners;
    for (const [x, y, z] of ordered) {
      sheet.position.push(x, y, z);
      sheet.uv.push(...(horizontal ? [x, -z] : nx > nz ? [z, y] : [x, y]));
    }
  }

  function quad(sheet, a, b, c, d, towards) {
    face(sheet, [a, b, d], towards);
    face(sheet, [b, c, d], towards);
  }

  function rockQuad(sheet, a, b, c, d, towards, seed) {
    if (jitter(...seed) < 0.5) quad(sheet, a, b, c, d, towards);
    else quad(sheet, b, c, d, a, towards);
  }

  function sheets(t, parent) {
    const byMaterial = new Map();
    const of = (material) => byMaterial.get(material) || byMaterial.set(material, { position: [], uv: [] }).get(material);
    const commit = () => {
      for (const [material, { position, uv }] of byMaterial) {
        const geometry = new t.THREE.BufferGeometry();
        geometry.setAttribute("position", new t.THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute("uv", new t.THREE.Float32BufferAttribute(uv, 2));
        geometry.computeVertexNormals();
        t.add(geometry, material, { parent });
      }
    };
    return { of, commit };
  }

  function guards() {
    const { minX, maxX } = JETTY;
    const minZ = JETTY.minZ - JETTY_LEDGE;
    const maxZ = JETTY.maxZ + JETTY_LEDGE;
    const offTheDeck = runs(guarded, GUARD_CELL).flatMap(([x0, z0, x1, z1]) => {
      if (x0 >= maxX || z1 <= minZ || z0 >= maxZ) return [[x0, z0, x1, z1]];
      return [
        [x0, z0, x1, minZ],
        [x0, maxZ, x1, z1],
      ].filter(([, from, , to]) => to > from);
    });
    const ashore = (z) => {
      let x = minX;
      while (reach(x, z) > GUARD_REACH) x += 0.05;
      return x;
    };
    return [
      ...offTheDeck,
      [minX - JETTY_GUARD, minZ - JETTY_GUARD, ashore(minZ), minZ],
      [minX - JETTY_GUARD, maxZ, ashore(maxZ), maxZ + JETTY_GUARD],
      [minX - JETTY_GUARD, minZ, minX, maxZ],
    ];
  }

  const bankEdge = ([x, , z]) => reach(x, z) - SHORE_FALL.from;
  const sandEdge = ([x, , z]) => SAND_FROM - reach(x, z);
  const worksEdge = ([x, , z]) =>
    Math.max(WORKS.minX - x, x - WORKS.maxX, WORKS.minZ - z, z - WORKS.maxZ) +
    0.9 * Math.sin(x * 0.47 + z * 0.29) +
    0.5 * Math.sin(z * 0.83 - x * 0.31 + 1);

  function split(polygon, edge) {
    const inside = [];
    const outside = [];
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      const from = edge(a);
      const to = edge(b);
      (from < 0 ? inside : outside).push(a);
      if (from < 0 === to < 0) return;
      const crossing = a.map((v, k) => v + ((b[k] - v) * from) / (from - to));
      inside.push(crossing);
      outside.push(crossing);
    });
    return [inside, outside];
  }

  function cover(sheet, polygon) {
    for (let i = 2; i < polygon.length; i++) face(sheet, [polygon[0], polygon[i - 1], polygon[i]], [0, 1, 0]);
  }

  function ground(mesh) {
    const at = (x, z) => [x, shoreHeight(x, z), z];
    for (let x = -SPAN.x; x < SPAN.x; x++)
      for (let z = -SPAN.z; z < SPAN.z; z++) {
        const [a, b, c, d] = [at(x, z), at(x, z + 1), at(x + 1, z + 1), at(x + 1, z)];
        for (const corners of [[a, b, d], [b, c, d]]) {
          if (corners.every(([, y]) => y <= HIDDEN)) continue;
          const [top, bank] = split(corners, bankEdge).map((part) => part.map(([px, , pz]) => at(px, pz)));
          const [sand, inland] = split(top, sandEdge);
          const [earth, grass] = split(inland, worksEdge);
          cover(mesh.of("island_sand"), bank);
          cover(mesh.of("island_sand"), sand);
          cover(mesh.of("island_earth"), earth);
          cover(mesh.of("island_grass"), grass);
        }
      }
  }

  function headlandRing() {
    return HEADLAND.flatMap(([ax, az], i) => {
      const [bx, bz] = HEADLAND[(i + 1) % HEADLAND.length];
      const length = Math.hypot(bx - ax, bz - az);
      let normal = [(bz - az) / length, (ax - bx) / length];
      if (!onHeadland((ax + bx) / 2 + normal[0] * 0.1, (az + bz) / 2 + normal[1] * 0.1)) normal = normal.map((v) => -v);
      return steps(0, 1, 0.9 / length)
        .slice(0, -1)
        .map((s) => ({ x: ax + (bx - ax) * s, z: az + (bz - az) * s, inward: normal, corner: s === 0 }));
    });
  }

  function headland(t, mesh) {
    const ring = headlandRing();
    const levels = [SEABED, SEA_Y, 0, 1.2, 2.4, 3.6, 4.8, 6, 7.1, 8.1, TOP];
    const recess = (i, y) => {
      if (y <= 0) return BUMP * jitter(i, y);
      if (y === TOP) return -0.05 + 0.17 * jitter(i, y);
      return (jitter(i, y) < 0.5 ? -0.12 : 0.19) + 0.08 * jitter(y, i + 7);
    };
    const rows = levels.map((y) =>
      ring.map(({ x, z, inward, corner }, i) => {
        const inner = y > 0 && y < TOP;
        const depth = recess(i, y);
        const slide = inner && !corner ? 0.6 * (jitter(i + 3, y) - 0.5) : 0;
        const lift = inner ? 0.7 * (jitter(y, i) - 0.5) : 0;
        return [x + inward[0] * depth - inward[1] * slide, y + lift, z + inward[1] * depth + inward[0] * slide];
      }),
    );
    const centre = [0, 1].map((k) => HEADLAND.reduce((sum, p) => sum + p[k], 0) / HEADLAND.length);
    ring.forEach(({ inward }, i) => {
      const next = (i + 1) % ring.length;
      const out = [-inward[0], 0, -inward[1]];
      for (let level = 1; level < levels.length; level++)
        rockQuad(mesh.of("island_rock"), rows[level - 1][i], rows[level - 1][next], rows[level][next], rows[level][i], out, [i, level]);
      face(mesh.of("island_grass"), [[centre[0], TOP, centre[1]], rows[levels.length - 1][i], rows[levels.length - 1][next]], [0, 1, 0]);
    });
    ring.forEach(({ x, z, inward, corner }, i) => {
      if (corner) return;
      for (const [band, from, to] of [[11, 0.2, 3.8], [17, 3.8, TOP]]) {
        if (jitter(i, band) > 0.4) continue;
        const radius = 0.6 + 0.8 * jitter(band, i);
        const y = Math.min(from + (to - from) * jitter(i + band, 5), TOP - 1.9 * radius);
        const depth = SLAB_THICKNESS * radius - SLAB_PROUD;
        const facing = Math.atan2(inward[0], inward[1]);
        rock(t, mesh.of("island_rock"), [x + inward[0] * depth, y, z + inward[1] * depth], radius, [1, 1.9, SLAB_THICKNESS], facing);
      }
    });
  }

  function rock(t, sheet, centre, radius, scale, yaw) {
    const geometry = new t.THREE.IcosahedronGeometry(radius, 0);
    const { array } = geometry.attributes.position;
    for (let i = 0; i < array.length; i += 3) {
      const [x, y, z] = [array[i], array[i + 1], array[i + 2]].map((v) => Math.round((v / radius) * 1000));
      const reachOut = 0.65 + 0.35 * jitter(x + yaw, y * 0.37 + z * 0.71);
      for (let axis = 0; axis < 3; axis++) array[i + axis] *= reachOut;
    }
    geometry.scale(...scale);
    geometry.rotateY(yaw);
    geometry.translate(...centre);
    for (let i = 0; i < array.length; i += 9) {
      const corners = [0, 3, 6].map((k) => [array[i + k], array[i + k + 1], array[i + k + 2]]);
      const outwards = centre.map((v, axis) => (corners[0][axis] + corners[1][axis] + corners[2][axis]) / 3 - v);
      face(sheet, corners, outwards);
    }
    geometry.dispose();
  }

  function ridgeRocks(t, mesh) {
    const sheet = mesh.of("island_rock");
    for (let x = RIDGE.west + 1; x < RIDGE_ROCKS_TO; x += 2.3) {
      const radius = 0.8 + 0.8 * jitter(x, 23);
      rock(t, sheet, [x, 0.6 + 2.4 * jitter(x, 29), RIDGE_FACE - radius * 0.9], radius, [1, 1.7, 0.9], x * 3.1);
      const crest = 0.5 + 0.55 * jitter(x, 31);
      rock(t, sheet, [x + 0.8, 6.3 - 1.1 * crest, RIDGE_FACE - 0.6 - crest - jitter(x, 37)], crest, [1.2, 1, 1], x * 1.7);
    }
  }

  function boulders(t, mesh) {
    for (const [x, z, radius] of BOULDERS) {
      rock(t, mesh.of("island_rock"), [x, 0.2 * radius, z], radius, [1, 0.75, 1], x + z);
      const half = 0.72 * radius;
      t.col(x - half, 0, z - half, x + half, Math.min(1, 0.85 * radius), z + half, "concrete");
    }
  }

  function cliffs(mesh) {
    const rock = mesh.of("island_rock");
    const xs = steps(RIDGE.west, RIDGE_FADE[1], 1);
    const zs = steps(-SPAN.z, RIDGE_FACE, 1);
    const at = (x, z) => [x, ridgeHeight(x, z), z];
    const buried = (corners) => corners.every(([x, y, z]) => y <= Math.max(HIDDEN, shoreHeight(x, z)));
    for (let i = 1; i < xs.length; i++)
      for (let k = 1; k < zs.length; k++) {
        const corners = [at(xs[i - 1], zs[k - 1]), at(xs[i - 1], zs[k]), at(xs[i], zs[k]), at(xs[i], zs[k - 1])];
        if (!buried(corners)) quad(rock, ...corners, [0, 1, 0]);
      }
    const wall = (from, to, inward, towards) => {
      const column = ([x, z]) => {
        const foot = shoreHeight(x, z);
        const height = Math.max(foot, ridgeHeight(x, z));
        return [0, 0.25, 0.5, 0.75, 1].map((s) => {
          const inner = s > 0 && s < 1;
          const depth = inner ? -0.2 + 0.6 * (0.6 * jitter(Math.floor((x + z) / 3), 3) + 0.4 * jitter(x + z, s)) : 0;
          const slide = inner ? 0.7 * (jitter(s, x + z) - 0.5) : 0;
          const rise = inner ? 0.18 * (jitter(x - z, s) - 0.5) : 0;
          return [x + inward[0] * depth + Math.abs(inward[1]) * slide, foot + (height - foot) * (s + rise), z + inward[1] * depth + Math.abs(inward[0]) * slide];
        });
      };
      const [left, right] = [column(from), column(to)];
      for (let level = 1; level < left.length; level++)
        rockQuad(rock, left[level - 1], right[level - 1], right[level], left[level], towards, [from[0] + from[1], level]);
    };
    for (let i = 1; i < xs.length; i++) wall([xs[i - 1], RIDGE_FACE], [xs[i], RIDGE_FACE], [0, -1], [0, 0, 1]);
    for (let k = 1; k < zs.length; k++) wall([RIDGE.west, zs[k - 1]], [RIDGE.west, zs[k]], [1, 0], [-1, 0, 0]);
  }

  function collision(t) {
    const invisible = { playerOnly: true, noNav: true };
    const boxes = (areas, bottom, top, options, surface = "concrete") => {
      for (const [minX, minZ, maxX, maxZ] of areas) t.col(minX, bottom, minZ, maxX, top, maxZ, surface, options);
    };
    boxes(guards(), 0, GUARD_TOP, invisible);
    boxes(runs(onHeadland, HEADLAND_CELL), 0, TOP, {}, "dirt");
    const behind = runs(ridge);
    boxes(behind, 0, RIDGE_TOP);
    boxes(behind, RIDGE_TOP, GUARD_TOP, invisible);
  }

  function post(t, x, z, height) {
    t.cyl("steel_dark", 0.18, height, x, height / 2, z, { seg: 10 });
    t.col(x - 0.16, 0, z - 0.16, x + 0.16, height, z + 0.16, "metal");
  }

  function stairs(t) {
    const { z, foot, step, rise, first, count, width } = STAIR;
    const sides = [z - width / 2, z + width / 2];
    const end = foot - count * step;
    const treadTop = (i) => first + i * rise;
    const treadMiddle = (i) => foot - (i + 0.5) * step;
    for (let i = 0; i < count; i++) {
      const [x0, x1, top] = [foot - (i + 1) * step, foot - i * step, treadTop(i)];
      t.slab("concrete", x0 - 0.03, top - rise, sides[0], x1 + 0.03, top, sides[1]);
      t.col(x0, top - rise, sides[0], x1, top, sides[1], "concrete");
      sides.forEach((side, s) => {
        if (s === 0 && i < BROKEN_NORTH_STEPS) return;
        t.col(x0, top, side - 0.06, x1, top + RAIL, side + 0.06, "metal", { playerOnly: true, noNav: true });
      });
    }
    sides.forEach((side, s) => {
      const from = s === 0 ? BROKEN_NORTH_STEPS : 0;
      t.rod("steel_rust", [foot + 0.3, first - 0.6, side], [end - 0.2, treadTop(count) - 0.45, side], 0.12);
      t.rod("paint_yellow", [treadMiddle(from), treadTop(from) + RAIL, side], [treadMiddle(count - 1), treadTop(count - 1) + RAIL, side], 0.045);
      for (let i = from; i < count; i += 3) t.rod("paint_yellow", [treadMiddle(i), treadTop(i), side], [treadMiddle(i), treadTop(i) + RAIL, side], 0.035);
      for (const [x, height] of STAIR_POSTS) post(t, x, side, height);
    });
    t.rod("steel_rust", [foot + 0.3, first - 0.6, sides[1]], [foot + 1.2, first - 1.8, sides[1] + 0.3], 0.08);
    t.rod("paint_yellow", [treadMiddle(BROKEN_NORTH_STEPS), treadTop(BROKEN_NORTH_STEPS) + RAIL, sides[0]], [foot - 0.2, first + 0.7, sides[0] - 0.35], 0.045);
    for (const [at, droop] of [[0.3, 0.25], [1, 0.45], [1.7, 0.15], [2.3, 0.35]])
      t.rod("steel_rust", [foot, first - rise / 2, sides[0] + at], [foot + 0.35, first - rise / 2 - droop, sides[0] + at + 0.08], 0.018);
  }

  function landing(t) {
    const { minX, maxX, minZ, maxZ } = LANDING;
    t.slab("concrete", minX, TOP - 0.4, minZ, maxX, TOP + 0.02, maxZ);
    t.col(minX, TOP - 0.4, minZ, maxX, TOP, maxZ, "concrete");
    for (const x of [minX + 0.4, maxX - 0.4]) post(t, x, maxZ - 0.4, TOP - 0.2);
  }

  function rubble(t) {
    for (const [x, z, length, yaw, tilt] of RUBBLE) {
      t.box("concrete", length, 0.25, 0.75, x, 0.1, z, { r: [0, yaw, tilt * 0.25] });
      t.col(x - 0.3, 0, z - 0.3, x + 0.3, 0.22, z + 0.3, "concrete", { noNav: true });
    }
  }

  function runUnderContainer(x, z) {
    const { low, along, length, width } = CONTAINER;
    const [dx, dz] = [x - low[0], z - low[1]];
    const run = dx * along[0] + dz * along[1];
    const side = dz * along[0] - dx * along[1];
    return run >= 0 && run <= length && Math.abs(side) <= width / 2 ? run : null;
  }

  function footprint() {
    const { low, length, width, lowTop, highTop } = CONTAINER;
    const span = length + width;
    const found = [];
    for (let column = Math.floor((low[0] - span) / CELL); column * CELL < low[0] + span; column++)
      for (let row = Math.floor((low[1] - span) / CELL); row * CELL < low[1] + span; row++) {
        const run = runUnderContainer((column + 0.5) * CELL, (row + 0.5) * CELL);
        if (run !== null)
          found.push([column * CELL, row * CELL, (column + 1) * CELL, (row + 1) * CELL, lowTop + ((highTop - lowTop) * run) / length]);
      }
    return found;
  }

  function skid(t, parent) {
    const { low, along } = CONTAINER;
    const behind = (distance, side) => [low[0] - along[0] * distance - along[1] * side, low[1] - along[1] * distance + along[0] * side];
    const mesh = sheets(t, parent);
    const scraped = mesh.of(t.G.mats.get("island_earth", { color: SKID_COLOR }));
    const { from, to, step, halfWidth, sides } = SKID;
    for (const side of sides) {
      const edges = steps(from, to, step).map((distance) => {
        const half = halfWidth * Math.sqrt((to - distance) / (to - from)) * (0.6 + 0.8 * jitter(distance, side));
        const middle = side + 0.3 * (jitter(side, distance) - 0.5);
        return [middle - half, middle + half].map((across) => {
          const [x, z] = behind(distance, across);
          return [x, 0.012, z];
        });
      });
      for (let i = 1; i < edges.length; i++) quad(scraped, edges[i - 1][0], edges[i - 1][1], edges[i][1], edges[i][0], [0, 1, 0]);
    }
    mesh.commit();
    const dirt = t.G.mats.get("island_earth", { color: DIRT_COLOR });
    for (const [distance, side, radius] of DIRT_MOUNDS) {
      const mound = new t.THREE.DodecahedronGeometry(radius, 0);
      mound.scale(1.3, 0.4, 1.1);
      const [x, z] = behind(distance, side);
      t.add(mound, dirt, { p: [x, 0.03, z], r: [0, distance * 5 + side, 0], parent });
    }
  }

  function container(t) {
    const { position, roll, yaw, tilt, height } = CONTAINER_POSE;
    const radians = t.THREE.MathUtils.degToRad;
    const object = new t.THREE.Group();
    object.name = "fallen-container";
    object.visible = false;
    const wreck = new t.THREE.Group();
    wreck.position.set(...position);
    wreck.rotation.set(radians(roll), radians(yaw), radians(tilt), "YZX");
    const shell = t.G.props.build("container20", { color: "teal", seed: 410, wear: 0.8, doors: 0 });
    shell.position.y = -height / 2;
    wreck.add(shell);
    t.box("steel_rust", 6.04, 0.05, 2.4, 0, 0.025 - height / 2, 0, { parent: wreck });
    object.add(wreck);
    skid(t, object);
    wreck.updateMatrix();
    const down = new t.THREE.Vector3(0, -height / 2, 0).applyMatrix4(wreck.matrix);
    const normal = new t.THREE.Vector3(0, 1, 0).applyQuaternion(wreck.quaternion);
    const bottomAt = (x, z) => Math.max(0, down.y - (normal.x * (x - down.x) + normal.z * (z - down.z)) / normal.y);
    const raised = (x, z) => runUnderContainer(x, z) !== null && bottomAt(x, z) > WEDGE_GAP;
    const collide = () => [
      ...footprint().map(([minX, minZ, maxX, maxZ, top]) => t.col(minX, bottomAt((minX + maxX) / 2, (minZ + maxZ) / 2), minZ, maxX, top, maxZ, "metal")),
      ...runs(raised, CELL).map(([minX, minZ, maxX, maxZ]) => {
        const top = Math.max(...[minX, maxX].flatMap((x) => [minZ, maxZ].map((z) => bottomAt(x, z))));
        return t.col(minX, 0, minZ, maxX, top, maxZ, "metal", { playerOnly: true, noNav: true });
      }),
    ];
    let boxes = [];
    const set = (on) => {
      if (on === object.visible) return;
      object.visible = on;
      if (on) boxes = collide();
      else {
        boxes.forEach((box) => t.G.physics.removeBox(box));
        boxes = [];
      }
      t.G.events.emit("shadows:stale");
    };
    const over = (x, z, margin = 0) => {
      const { low, along, length, width } = CONTAINER;
      const [dx, dz] = [x - low[0], z - low[1]];
      const run = dx * along[0] + dz * along[1];
      return run >= -margin && run <= length + margin && Math.abs(dz * along[0] - dx * along[1]) <= width / 2 + margin;
    };
    return { object, wreck, over, set, get boxes() { return boxes; } };
  }

  function build(t) {
    const mesh = sheets(t);
    ground(mesh);
    headland(t, mesh);
    cliffs(mesh);
    ridgeRocks(t, mesh);
    boulders(t, mesh);
    mesh.commit();
    collision(t);
    stairs(t);
    landing(t);
    rubble(t);
  }

  return { build, container };
})();
