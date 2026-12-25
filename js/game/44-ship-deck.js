const SLShip = (() => {
  const STERN = -41;
  const STEM = 41;
  const BOW = 43;
  const TAPER = 20;
  const BEAM = 13;
  const KEEL = -8;
  const SEA_Y = -5.6;
  const DEGREE = Math.PI / 180;
  const STERN_CUT = [11.5, 0.3];
  const BULWARK_FROM = 16;
  const BULWARK_TOP = 1.15;
  const RAIL_TOP = 1.1;
  const GUARD_TOP = 40;
  const BOX_HEIGHT = 2.59;

  const CREW = { minX: -31, maxX: -19, halfZ: 10, roof: 8.7, corridor: 1.6, midX: -25 };
  const START = { x: -38.4, z: 0 };
  const LADDER = { x: 37.6, z: 5.4 };
  const FUNNEL = { x: -34.6, z: 5.8, w: 3.6, d: 4.4, top: 13.5 };
  const CRANE = { x: 15.2, z: -7.1, r: 1.15, top: 9.5 };
  const CROSSING = { minX: -2.4, maxX: -0.4, halfZ: 9.4, y: 2.8, stairX: 0.1, width: 1, foot: 4.7, landing: 8 };
  const WINCHES = [
    { x: -38.8, z: -5.4 },
    { x: -38.8, z: 5.4 },
    { x: 34, z: -2.9 },
    { x: 34, z: 2.9 },
  ];
  const HATCHES = [
    { x: 19.5, z: 4.6, w: 4.8, d: 5.2 },
    { x: 24.6, z: -3.4, w: 4.8, d: 5.2 },
  ];
  const STACKS = [
    { x: -9.6, rows: [["port outer", -8.34, 2], ["port inner", -5.84, 3], ["middle", 0, 2], ["starboard inner", 5.84, 3, true], ["starboard outer", 8.34, 1]] },
    { x: 7, rows: [["port outer", -8.34, 1], ["port inner", -5.84, 2], ["middle", 0, 3], ["starboard inner", 5.84, 1], ["starboard outer", 8.34, 2, true]] },
  ];
  const COLORS = ["red", "blue", "green", "orange", "teal", "grey", "yellow", "white"];

  const SPOTS = {
    stern: [-37.5, 0],
    lanes: [-2.4, 3],
    crane: [17.4, -7.1],
    foredeck: [27, 2.6],
    bow: [37, 4.6],
    controlRoom: [-21.4, 3.4],
    cabins: [-27.2, 5],
    radioRoom: [-27.6, 5, 2.9],
    captain: [-25, -4, 2.9],
    bridge: [-23, 5, 5.8],
    climbs: {
      inside: [[-21.4, 5], [-19.5, 8], [-19.5, 9.36], [-23.8, 9.36], [-23.8, 8], [-19.5, 8], [-19.5, 9.36], [-23.8, 9.36], [-24.5, 5]],
      port: [[-18.4, -10.5], [-26, -10.5], [-27.4, -11.4], [-27.4, -8]],
      starboard: [[-18.4, 10.5], [-26, 10.5], [-27.4, 11.4], [-27.4, 8]],
    },
    crossing: { foot: [CROSSING.stairX, 4], top: [CROSSING.stairX, 8.7], middle: [-1.4, 0] },
  };

  const halfWidth = (x) => (x < -36 ? STERN_CUT[0] + (x - STERN) * STERN_CUT[1] : x < TAPER ? BEAM : BEAM * Math.sqrt(Math.max(0, 1 - ((x - TAPER) / (BOW - TAPER)) ** 2.1)));
  const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const HULL_XS = [STERN, -36, ...range(TAPER, 40, 1), ...range(40.25, BOW, 0.25)];
  const EDGE_XS = [...range(STERN, -36, 1), BULWARK_FROM, ...range(TAPER, 37, 1), ...range(37.25, STEM, 0.25)];

  const shape = {
    grid: { minX: -42, maxX: 44, minZ: -14, maxZ: 14 },
    bounds: { min: [STERN, 0, -BEAM], max: [STEM, 30, BEAM] },
    groundAt: (x, z) => x >= STERN && x <= BOW && Math.abs(z) <= halfWidth(x),
    seaY: SEA_Y,
    land: { minX: STERN, maxX: BOW, halfZ: BEAM, taper: TAPER, stern: STERN_CUT },
    surf: (x, z) => [x, SEA_Y, z],
  };

  const STILL = { roll: 0, pitch: 0 };
  let lean = 0;

  function sway(time) {
    const wave = (period, phase) => Math.sin((time / period) * Math.PI * 2 + phase);
    return {
      roll: DEGREE * (0.36 * wave(9.5, 0) + 0.14 * wave(6.1, 1.3)),
      pitch: DEGREE * (0.21 * wave(7.3, 0.8) + 0.09 * wave(4.7, 2.1)),
    };
  }

  function view(n, yaw, time) {
    if (!n.sway || SLAreas.current !== "ship") return STILL;
    const { roll, pitch } = sway(time);
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    return { roll: (roll + lean * DEGREE) * sin + pitch * cos, pitch: roll * cos - pitch * sin };
  }

  function hullPoint(angle, inset) {
    const reach = [Math.cos(angle) * BOW, Math.sin(angle) * BEAM];
    const inside = (x, z) => x >= STERN + inset && x <= STEM - inset && Math.abs(z) <= halfWidth(x) - inset;
    let t = 1;
    while (!inside(reach[0] * t, reach[1] * t)) t -= 0.005;
    return [reach[0] * t, reach[1] * t];
  }

  function outline() {
    const centred = ({ x, z, w, d }) => ({ x, z, w, h: d });
    const wall = 0.3;
    const depth = CREW.halfZ - CREW.corridor;
    const rooms = [[CREW.minX, CREW.midX - wall], [CREW.midX + wall, CREW.maxX]].flatMap(([x0, x1]) =>
      [-1, 1].map((side) => ({ x: (x0 + x1) / 2, z: side * (CREW.corridor + depth / 2), w: x1 - x0, h: depth })),
    );
    const walls = [
      ...rooms,
      ...STACKS.flatMap(({ x, rows }) => rows.map(([, z]) => ({ x, z, w: 12.2, h: 2.44 }))),
      ...HATCHES.map(centred),
      ...WINCHES.map(({ x, z }) => ({ x, z, w: 1.6, h: 2.4 })),
      centred(FUNNEL),
      { x: CRANE.x, z: CRANE.z, w: CRANE.r * 2, h: CRANE.r * 2 },
    ];
    const edge = HULL_XS.map((x) => [x, halfWidth(x)]);
    return { walls, hull: [...edge, ...edge.map(([x, z]) => [x, -z]).reverse()] };
  }

  function strip(t, material, xs, edge, facing) {
    const { THREE } = t;
    const position = [];
    const uv = [];
    const index = [];
    xs.forEach((x, i) => {
      for (const [px, py, pz] of edge(x)) {
        position.push(px, py, pz);
        uv.push(px, facing[1] ? pz : py);
      }
      const k = i * 2;
      i && index.push(k - 2, k - 1, k, k - 1, k + 1, k);
    });
    const corner = (i) => new THREE.Vector3().fromArray(position, index[i] * 3);
    const normal = corner(1).sub(corner(0)).cross(corner(2).sub(corner(0)));
    normal.dot(new THREE.Vector3(...facing)) < 0 && index.reverse();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return t.add(geometry, material);
  }

  function railing(t, points, y = 0, spacing = 2) {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1];
      const [bx, bz] = points[i];
      for (const h of [0.4, 0.75, RAIL_TOP]) t.rod("paint_white", [ax, y + h, az], [bx, y + h, bz], h === RAIL_TOP ? 0.03 : 0.02);
      const posts = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / spacing));
      for (let p = i === 1 ? 0 : 1; p <= posts; p++) t.cyl("paint_white", 0.03, RAIL_TOP, ax + ((bx - ax) * p) / posts, y + RAIL_TOP / 2, az + ((bz - az) * p) / posts, { seg: 6 });
    }
  }

  function guardRail(t, points, y) {
    railing(t, points, y);
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1];
      const [bx, bz] = points[i];
      t.col(Math.min(ax, bx) - 0.04, y, Math.min(az, bz) - 0.04, Math.max(ax, bx) + 0.04, y + RAIL_TOP, Math.max(az, bz) + 0.04, "metal", { playerOnly: true, noNav: true });
    }
  }

  function flight(t, { from, to, width, material = "steel_galv", rails = [-1, 1] }) {
    const rise = to[1] - from[1];
    const steps = Math.ceil(rise / 0.28);
    const alongX = Math.abs(to[0] - from[0]) > Math.abs(to[2] - from[2]);
    const axis = alongX ? 0 : 2;
    const side = alongX ? 2 : 0;
    const run = (to[axis] - from[axis]) / steps;
    for (let i = 0; i < steps; i++) {
      const top = from[1] + (rise * (i + 1)) / steps;
      const a = [0, Math.max(from[1], top - 0.3), 0];
      const b = [0, top, 0];
      a[axis] = from[axis] + run * i;
      b[axis] = from[axis] + run * (i + 1);
      a[side] = from[side] - width / 2;
      b[side] = from[side] + width / 2;
      t.slab(material, a[0], a[1], a[2], b[0], b[1], b[2]);
      t.col(...a, ...b, "metal");
    }
    for (const s of rails) {
      const shift = (p, up) => p.map((v, i) => (i === 1 ? v + up : i === side ? v + s * (width / 2 - 0.04) : v));
      t.rod("paint_yellow", shift(from, 0.95), shift(to, 0.95), 0.025);
      t.rod("paint_yellow", shift(from, 0), shift(from, 0.95), 0.025);
      t.rod("paint_yellow", shift(to, 0), shift(to, 0.95), 0.025);
    }
  }

  function solid(t, material, minX, minY, minZ, maxX, maxY, maxZ, opts) {
    t.slab(material, minX, minY, minZ, maxX, maxY, maxZ, opts);
    t.col(minX, minY, minZ, maxX, maxY, maxZ, "metal");
  }

  function hull(t) {
    strip(t, "paint_green", HULL_XS, (x) => [[x, 0, -halfWidth(x)], [x, 0, halfWidth(x)]], [0, 1, 0]);
    const bow = HULL_XS.filter((x) => x >= TAPER);
    const rake = (x) => x - Math.max(0, x - TAPER) * 0.16;
    const bilge = (x) => halfWidth(x) * (x > TAPER ? 0.8 : 0.97);
    for (const s of [-1, 1]) {
      strip(t, "hull_paint", HULL_XS, (x) => [[x, 0, s * halfWidth(x)], [rake(x), KEEL, s * bilge(x)]], [0, 0, s]);
      const xs = [BULWARK_FROM, ...bow];
      const wall = (inset) => (x) => [[x, BULWARK_TOP, s * Math.max(0, halfWidth(x) - inset)], [x, 0, s * Math.max(0, halfWidth(x) - inset)]];
      strip(t, "hull_paint", xs, wall(0), [0, 0, s]);
      strip(t, "paint_white", xs, wall(0.12), [0, 0, -s]);
      strip(t, "paint_white", xs, (x) => [[x, BULWARK_TOP, s * halfWidth(x)], [x, BULWARK_TOP, s * Math.max(0, halfWidth(x) - 0.12)]], [0, 1, 0]);
      railing(t, [STERN + 0.1, -36, BULWARK_FROM].map((x) => [x, s * (halfWidth(x) - 0.12)]));
    }
    strip(t, "hull_paint", HULL_XS, (x) => [[rake(x), KEEL, -bilge(x)], [rake(x), KEEL, bilge(x)]], [0, -1, 0]);
    solid(t, "hull_paint", STERN - 0.12, KEEL, -11.5, STERN, BULWARK_TOP, 11.5);
  }

  function guards(t) {
    const invisible = { playerOnly: true, noNav: true };
    for (let i = 1; i < EDGE_XS.length; i++) {
      const [a, b] = [EDGE_XS[i - 1], EDGE_XS[i]];
      const inner = Math.min(halfWidth(a), halfWidth(b));
      const outer = Math.max(halfWidth(a), halfWidth(b)) + 0.45;
      for (const s of [-1, 1]) {
        t.col(a, 0, s * (inner - 0.16), b, GUARD_TOP, s * outer, "metal", invisible);
        a >= BULWARK_FROM && t.col(a, 0, s * (inner - 0.12), b, BULWARK_TOP, s * outer, "metal", { noNav: true });
      }
    }
    t.col(STERN - 0.6, 0, -12.5, STERN + 0.1, GUARD_TOP, 12.5, "metal", invisible);
    t.col(STEM, 0, -6, BOW, GUARD_TOP, 6, "metal", invisible);
    t.col(STEM, 0, -6, BOW, BULWARK_TOP, 6, "metal", { noNav: true });
  }

  function walkLines(t) {
    const lane = STACKS[0].rows[4][1] + 1.22;
    for (const s of [-1, 1]) for (const z of [1.5, 4.34, lane + 0.28, 12.5]) t.quad("paint_yellow", 32, 0.1, -2, 0.012, s * z, "y+");
    t.quad("hazard_stripes", 2.4, 1.2, 38, 0.014, 6.2, "y+");
  }

  function winch(t, { x, z }) {
    t.slab("paint_green", x - 0.8, 0, z - 1.2, x + 0.8, 0.45, z + 1.2);
    t.cyl("steel_dark", 0.55, 1.7, x, 0.95, z, { axis: "z", seg: 14 });
    for (const s of [-1, 1]) t.cyl("steel_worn", 0.75, 0.1, x, 0.95, z + s * 0.85, { axis: "z", seg: 16 });
    t.cyl("rope", 0.62, 1.2, x, 0.95, z, { axis: "z", seg: 14 });
    t.col(x - 0.8, 0, z - 1.2, x + 0.8, 1.7, z + 1.2, "metal");
  }

  function lifeboat(t, x, z) {
    const hullShape = new t.THREE.SphereGeometry(1.35, 18, 12);
    hullShape.scale(2.1, 0.95, 1);
    t.add(hullShape, "paint_orange", { p: [x, 3.5, z], r: [0, 0, 0.06] });
    for (const s of [-1, 1]) {
      solid(t, "paint_white", x + s * 1.9 - 0.1, 0, z - 1.6, x + s * 1.9 + 0.1, 5.1, z - 1.4);
      t.slab("paint_white", x + s * 1.9 - 0.1, 5, z - 1.6, x + s * 1.9 + 0.1, 5.2, z + 0.1);
      t.rod("steel_dark", [x + s * 1.9, 5, z], [x + s * 1.9, 4.2, z], 0.025);
    }
  }

  function stern(t) {
    const { x, z, w, d, top } = FUNNEL;
    solid(t, "hull_paint", x - w / 2, 0, z - d / 2, x + w / 2, top, z + d / 2);
    t.slab("paint_yellow", x - w / 2 - 0.03, top - 3, z - d / 2 - 0.03, x + w / 2 + 0.03, top - 1.5, z + d / 2 + 0.03);
    for (const [dx, dz] of [[-0.6, -0.8], [0.6, 0.9]]) t.cyl("steel_dark", 0.4, 1.4, x + dx, top + 0.7, z + dz, { seg: 14 });
    lifeboat(t, -36.4, -8.9);
    t.place("crate_stack", -33.2, -3.9, 0.2, { seed: 11 });
    t.place("cable_reel", -40, 2.4, 1.5, { seed: 12 });
    t.place("toolbox_cart", -31.35, -6.4, Math.PI / 2, { seed: 13 });
    t.place("floodlight_stand", -39.6, 9.2, 2.4, { seed: 14 });
    for (const s of [-1, 1]) for (const bx of [-39.6, -36.6]) t.place("bollard_mooring", bx, s * (halfWidth(bx) - 0.8), 0, { seed: 15 });
  }

  function roof(t) {
    const y = CREW.roof;
    t.cyl("paint_white", 0.16, 6, -24, y + 3, 0);
    for (const [height, reach] of [[3.4, 2.6], [4.8, 1.8]]) t.slab("paint_white", -24.12, y + height, -reach, -23.88, y + height + 0.2, reach);
    t.cyl("paint_white", 0.5, 0.5, -21.2, y + 0.9, 3.4, { seg: 14 });
    t.cyl("paint_white", 0.2, 0.8, -21.2, y + 0.4, 3.4, { seg: 10 });
  }

  function containers(t) {
    let seed = 101;
    for (const [bay, { x, rows }] of STACKS.entries())
      for (const [row, [, z, high, split]] of rows.entries())
        for (let level = 0; level < high; level++) {
          const offsets = split ? [-3.07, 3.07] : [0];
          for (const dx of offsets) {
            const color = COLORS[(seed * 3 + row * 5 + bay) % COLORS.length];
            t.place(split ? "container20" : "container40", x + dx, z, 0, { color, seed: seed++, wear: 0.25 + (seed % 5) * 0.12, doors: 0 }, level * BOX_HEIGHT);
          }
        }
  }

  function crossing(t) {
    const { minX, maxX, halfZ, y, stairX, width, foot, landing } = CROSSING;
    const edge = stairX + width / 2;
    solid(t, "diamond_plate", minX, y - 0.1, -halfZ, maxX, y, halfZ);
    const posts = [[minX + 0.1, 4.4], [minX + 0.1, halfZ - 0.1], [edge - 0.1, halfZ - 0.1]];
    for (const s of [-1, 1]) {
      const near = Math.min(s * landing, s * halfZ);
      const far = Math.max(s * landing, s * halfZ);
      solid(t, "diamond_plate", maxX, y - 0.1, near, edge, y, far);
      flight(t, { from: [stairX, 0, s * foot], to: [stairX, y, s * landing], width });
      guardRail(t, [[maxX, 0], [maxX, s * landing]], y);
      guardRail(t, [[edge, s * landing], [edge, s * halfZ], [minX, s * halfZ], [minX, 0]], y);
      for (const [px, pz] of posts) solid(t, "steel_dark", px - 0.08, 0, s * pz - 0.08, px + 0.08, y - 0.1, s * pz + 0.08);
    }
  }

  function crane(t) {
    const { x, z, r, top } = CRANE;
    t.cyl("paint_yellow", r, top, x, top / 2, z, { rTop: 0.95, seg: 20 });
    t.col(x - r, 0, z - r, x + r, top, z + r, "metal");
    t.slab("paint_yellow", x - 1.7, top, z - 1.6, x + 1.7, top + 2.5, z + 1.6);
    t.slab("glass", x + 1.7, top + 0.9, z - 1.2, x + 1.73, top + 2.1, z + 1.2);
    const pitch = [0, -0.33, 0.28];
    const along = new t.THREE.Vector3(1, 0, 0).applyEuler(new t.THREE.Euler(...pitch));
    const tip = (d) => [x + along.x * d, top + 1.5 + along.y * d, z + along.z * d];
    t.box("paint_yellow", 19, 0.8, 0.8, ...tip(9.5), { r: pitch });
    const hook = tip(18.4);
    t.rod("steel_dark", hook, [hook[0], 7.4, hook[2]], 0.04);
    t.box("paint_yellow", 0.5, 0.8, 0.5, hook[0], 7, hook[2]);
  }

  function vent(t, x, z) {
    t.cyl("paint_white", 0.24, 0.95, x, 0.48, z, { seg: 12 });
    t.cyl("paint_white", 0.42, 0.24, x, 1.02, z, { rTop: 0.3, seg: 14 });
    t.col(x - 0.3, 0, z - 0.3, x + 0.3, 1.14, z + 0.3, "metal");
  }

  function foredeck(t) {
    for (const { x, z, w, d } of HATCHES) {
      t.slab("paint_grey", x - w / 2, 0, z - d / 2, x + w / 2, 0.85, z + d / 2);
      t.slab("steel_galv", x - w / 2 - 0.12, 0.85, z - d / 2 - 0.12, x + w / 2 + 0.12, 1.03, z + d / 2 + 0.12);
      for (const s of [-1, 0, 1]) t.slab("steel_dark", x + s * 1.5 - 0.05, 1.03, z - d / 2, x + s * 1.5 + 0.05, 1.07, z + d / 2);
      t.col(x - w / 2 - 0.12, 0, z - d / 2 - 0.12, x + w / 2 + 0.12, 1.03, z + d / 2 + 0.12, "metal");
    }
    t.cyl("paint_white", 0.17, 9, 37, 4.5, 0);
    t.col(36.83, 0, -0.17, 37.17, 9, 0.17, "metal");
    t.slab("paint_white", 36.9, 7.4, -1.5, 37.1, 7.6, 1.5);
    for (const s of [-1, 1]) {
      t.slab("steel_worn", 34.8, 0.02, s * 1.45 - 0.15, 39.4, 0.16, s * 1.45 + 0.15);
      t.place("bollard_mooring", 31.6, s * (halfWidth(31.6) - 1), 0, { seed: 31 });
      vent(t, 17, s * 12.2);
      vent(t, 31.2, s * 6.4);
    }
    t.place("crate_stack", 28.6, 7.6, -0.4, { seed: 32 });
    t.place("tarp_cargo", 19.4, -10.4, 0, { seed: 33 });
    t.place("pipe_stack", 24.4, 10.6, 0, { seed: 34 });
    t.place("floodlight_stand", 30.6, -8.6, 0.7, { seed: 35 });
  }

  function ladder(t) {
    const x = 38;
    const z = halfWidth(x) - 0.3;
    for (const s of [-1, 1]) {
      t.rod("paint_yellow", [x + s * 0.32, 0, z], [x + s * 0.32, 2, z], 0.035);
      t.rod("paint_yellow", [x + s * 0.32, 2, z], [x + s * 0.32, 2, z + 0.8], 0.035);
      t.rod("paint_yellow", [x + s * 0.32, 2, z + 0.8], [x + s * 0.32, KEEL, z + 0.8], 0.035);
    }
    for (const y of range(-6, 1.2, 0.4)) t.rod("paint_yellow", [x - 0.32, y, z + 0.8], [x + 0.32, y, z + 0.8], 0.02);
  }

  function laneCover(t) {
    const props = [
      ["crate_stack", -13.6, 2.1, 0.05],
      ["crate_wood", -5.4, -2.0, 0.3],
      ["pallet_stack", -12.4, -10.4, 0],
      ["ibc_tote", -6, 10.4, 0.1],
      ["crate_wood", 3.4, 3.8, -0.2],
      ["ibc_tote", 10.8, -3.8, 0],
      ["crate_stack", 2.6, -10.4, 0.1],
      ["pallet_stack", 11.4, 10.4, 0],
      ["cardboard_boxes", 10.6, 2.0, 0.4],
    ];
    props.forEach(([kind, x, z, yaw], i) => t.place(kind, x, z, yaw, { seed: 50 + i }));
    for (const [x, z] of [[-16.6, -4], [-4.4, 10.2], [12.6, 4], [16.2, 11], [26.6, -8.6], [-36.8, 10.4]]) t.place("barrel", x, z, 0, { color: "red", seed: 70 });
  }

  function spawns(at) {
    const ground = [
      [-32.8, -11, "stern"],
      [-32.4, 2, "stern"],
      [-25, 11.4, "lanes"],
      [-25, -11.4, "lanes"],
      [-17.3, 8, "lanes"],
      [-17.3, -8, "lanes"],
      [-26.4, -8.4, "crew"],
      [-20.2, -3, "crew"],
      [-27, 3, "crew"],
      [-23, 3.4, "crew"],
      [-9.6, 3, "lanes"],
      [-9.6, -3, "lanes"],
      [-2.8, -2.8, "lanes"],
      [-2.8, 11.4, "lanes"],
      [7, 11.4, "lanes"],
      [7, -11.4, "lanes"],
      [7, 3, "lanes"],
      [15, 0.4, "foredeck"],
      [22, -7.8, "foredeck"],
      [24, 2.4, "foredeck"],
      [28.6, 4.4, "foredeck"],
      [30, -3, "foredeck"],
      [36, -5, "foredeck"],
    ];
    const air = [
      [-38, 8, -15, "stern"],
      [-30, 15, 12, "stern"],
      [-14, 11, -16, "lanes"],
      [-12, 12, 4, "lanes"],
      [0, 10, 15, "lanes"],
      [8, 12, -4, "lanes"],
      [18, 9, 16, "foredeck"],
      [28, 11, 6, "foredeck"],
      [34, 8, -13, "foredeck"],
    ];
    return [
      ...ground.map(([x, z, zone]) => ({ type: "ground", zone, pos: at(x, 0, z) })),
      ...air.map(([x, y, z, zone]) => ({ type: "air", zone, pos: at(x, y, z) })),
    ];
  }

  function coverPoints(at) {
    const ends = STACKS.flatMap(({ x }) => [-1, 1].flatMap((end) => [-3, 3, -11.2, 11.2].map((z) => at(x + end * 6.8, 0, z))));
    const hatches = HATCHES.flatMap(({ x, z, w, d }) => [at(x + w / 2 + 0.9, 0, z), at(x - w / 2 - 0.9, 0, z), at(x, 0, z + d / 2 + 0.9), at(x, 0, z - d / 2 - 0.9)]);
    return [...ends, ...hatches, at(-33.2, 0, -2.4), at(17.2, 0, -7.1), at(-32, 0, 5.8)];
  }

  async function create(n) {
    const t = uw(n);
    const root = new n.THREE.Group();
    root.name = "level";
    n.scene.add(root);
    for (const part of [hull, guards, walkLines, stern, roof, containers, crossing, crane, foredeck, ladder, laneCover]) part(t);
    WINCHES.forEach((at) => winch(t, at));
    const crew = SLShipInterior.build(t);
    const relays = SLOperations.placeRelays(t, "ship");
    t.staticRoot.updateMatrixWorld(true);
    const { atlas } = mergeStatic(n, t, root);
    for (const { object } of relays) {
      object.remove(...object.children);
      t.dynRoot.add(object);
    }
    const at = (x, y, z) => new n.THREE.Vector3(x, y, z);
    const objectives = relays.map(({ id, label, zone, x, y, z, object }) => ({ id, label, zone, pos: at(x, y, z), object }));
    return {
      root,
      playerStart: { pos: at(START.x, 0, START.z), yaw: -Math.PI / 2 },
      objectives,
      relaysAll: objectives.slice(),
      extraction: { pos: at(LADDER.x, 0, LADDER.z), radius: 2.5 },
      enemySpawns: spawns(at),
      zones: [
        { name: "stern", min: [STERN, -BEAM], max: [CREW.minX, BEAM] },
        { name: "crew", min: [CREW.minX, -BEAM], max: [CREW.maxX, BEAM] },
        { name: "lanes", min: [CREW.maxX, -BEAM], max: [14, BEAM] },
        { name: "foredeck", min: [14, -BEAM], max: [BOW, BEAM] },
      ],
      interiorBoxes: [crew.box],
      shelters: crew.shelters,
      rooms: crew.rooms,
      cinematicPath: [
        { pos: [-39.5, 1.7, 2.5], look: [-20, 4, 0] },
        { pos: [-17.4, 1.7, 3], look: [10, 1.8, 3] },
        { pos: [-6, 1.6, 3], look: [14, 2.2, 3.2] },
        { pos: [-1.4, 4.6, 6], look: [20, 2.4, -2] },
        { pos: [14.4, 1.7, 2.2], look: [34, 2.4, -1] },
        { pos: [33, 1.8, 6], look: [0, 4.5, -1] },
      ],
      coverPoints: coverPoints(at),
      skylights: [],
      shedLights: crew.lights,
      barrelSpots: [[-16.4, 6.6], [4, -4.2], [12, -10.4], [22.4, 8.2], [28.6, -6.4], [-34.4, -6.4]],
      disposables: atlas.material ? [atlas.material, atlas.material.map] : [],
      placed: t.placed,
      explosives: t.explosives,
      groundSurfaceAt: () => "metal",
      update(dt) {
        atlas.update(dt);
        for (const tick of t.updaters) tick(dt);
      },
    };
  }

  return {
    create,
    shape,
    sway,
    view,
    outline,
    hullPoint,
    flight,
    guardRail,
    solid,
    SPOTS,
    CREW,
    START,
    LADDER,
    get lean() {
      return lean;
    },
    set lean(degrees) {
      lean = degrees;
    },
  };
})();

SLAreas.register("ship", {
  label: "Boarding the Kittiwake",
  place: "MV Kittiwake",
  hold: "Hold the deck",
  exit: { name: "bow ladder", label: "Ladder", cue: "ladder", early: "the boat below will not leave yet" },
  shape: SLShip.shape,
  create: SLShip.create,
});
