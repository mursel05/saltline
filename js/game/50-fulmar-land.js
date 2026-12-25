const SLFulmarLand = (() => {
  const { HEADLAND, JETTY, TOP, RIDGE, SPAN, SEA_Y, reach, smooth, shoreHeight, onHeadland, groundAt, ridge, runs } = SLFulmar;
  const GUARD_TOP = 40;
  const RIDGE_TOP = 5;
  const RIDGE_FACE = Math.floor(RIDGE.front);
  const RIDGE_FADE = [18, 32];
  const SEABED = -5;
  const HIDDEN = -4;
  const BUMP = 0.3;
  const WORKS = { minX: 0, maxX: 48, minZ: -12, maxZ: 20 };
  const SAND_FROM = 0.8;
  const PLAYER_RADIUS = 0.32;
  const REACHABLE = 0.5 - PLAYER_RADIUS;
  const CORNERS = [-REACHABLE, REACHABLE].flatMap((dx) => [-REACHABLE, REACHABLE].map((dz) => [dx, dz]));
  const NEIGHBOURS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dz) => [dx, dz]));

  const solid = (x, z) => groundAt(x, z) || onHeadland(x, z);
  const standable = (x, z) => CORNERS.every(([dx, dz]) => solid(x + dx, z + dz));
  const guarded = (x, z) => !standable(x, z) && NEIGHBOURS.some(([dx, dz]) => standable(x + dx, z + dz));
  const wobble = (x, z) => Math.sin(x * 0.31 + z * 0.17) + Math.sin(x * 0.13 - z * 0.37 + 2) + 0.6 * Math.sin(x * 0.71 + z * 0.53);
  const ridgeHeight = (x, z) => SEABED + (5.55 - SEABED + 0.17 * wobble(x, z)) * (1 - smooth(0.9, 1.08, reach(x, z))) * (1 - smooth(...RIDGE_FADE, x));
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

  function sheets(t) {
    const byMaterial = new Map();
    const of = (material) => byMaterial.get(material) || byMaterial.set(material, { position: [], uv: [] }).get(material);
    const commit = () => {
      for (const [material, { position, uv }] of byMaterial) {
        const geometry = new t.THREE.BufferGeometry();
        geometry.setAttribute("position", new t.THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute("uv", new t.THREE.Float32BufferAttribute(uv, 2));
        geometry.computeVertexNormals();
        t.add(geometry, material);
      }
    };
    return { of, commit };
  }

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
          const [sand, dry] = split(corners, sandEdge);
          const [earth, grass] = split(dry, worksEdge);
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
      return steps(0, 1, 1.5 / length)
        .slice(0, -1)
        .map((s) => ({ x: ax + (bx - ax) * s, z: az + (bz - az) * s, inward: normal }));
    });
  }

  function headland(mesh) {
    const ring = headlandRing();
    const levels = [SEABED, SEA_Y, 0, 1.8, 3.6, 5.4, 7.2, TOP];
    const rows = levels.map((y) =>
      ring.map(({ x, z, inward }, i) => {
        const depth = y === TOP ? 0 : BUMP * jitter(i, y);
        const lift = y > 0 && y < TOP ? 1.2 * (jitter(y, i) - 0.5) : 0;
        return [x + inward[0] * depth, y + lift, z + inward[1] * depth];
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
          const depth = inner ? BUMP * jitter(x + z, s) : 0;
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
    boxes(runs(guarded), 0, GUARD_TOP, invisible);
    boxes(runs(onHeadland, 0.5), 0, TOP, {}, "dirt");
    const behind = runs(ridge);
    boxes(behind, 0, RIDGE_TOP);
    boxes(behind, RIDGE_TOP, GUARD_TOP, invisible);
  }

  function jetty(t) {
    t.slab("wood_pallet", JETTY.minX, SEA_Y, JETTY.minZ, JETTY.maxX, 0.015, JETTY.maxZ);
  }

  function build(t) {
    const mesh = sheets(t);
    ground(mesh);
    headland(mesh);
    cliffs(mesh);
    mesh.commit();
    jetty(t);
    collision(t);
  }

  return { build };
})();
