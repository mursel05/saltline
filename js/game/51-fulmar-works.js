const SLFulmarWorks = (() => {
  const { JETTY, BOAT, ROOMS, BLOCKS, TOP, HALL_RIDGE } = SLFulmar;
  const LAMP_COLOR = 16761994;
  const HULL = 0x8d3b2c;
  const HUT_PAINT = [0xa4563f, 0xbfa77e, 0x5f7f87, 0xa4563f, 0xbfa77e];
  const HUT_ROOF = ["steel_rust", "corrugated_roof", "steel_rust", "steel_rust", "corrugated_roof"];
  const CLADDING = { stretch: 2.5, relief: 0.5 };

  const paint = (t, color, material = "paint_white") => t.G.mats.get(material, { color });
  const blocksOf = (kind) => BLOCKS.filter((b) => b.kind === kind);
  const roomsOf = (kind) => ROOMS.filter((r) => r.kind === kind);
  const span = ({ x, z, w, d }) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];

  let switched = [];

  function box(t, material, block, surface = "concrete", opts) {
    const [x0, z0, x1, z1] = span(block);
    const y = block.y || 0;
    t.slab(material, x0, y, z0, x1, y + block.h, z1);
    t.col(x0, y, z0, x1, y + block.h, z1, surface, opts);
  }

  function walls(t, room, outer, inner, surface) {
    const holds = (b) => b.axis && Math.abs(b.x - room.x) < room.w / 2 && Math.abs(b.z - room.z) < room.d / 2;
    for (const block of blocksOf(room.kind).filter(holds)) {
      const { x, z, w, d, h, axis, out, jamb } = block;
      const y = block.y || 0;
      const [x0, z0, x1, z1] = span(block);
      const side = (material, towards) => {
        if (axis === "x") t.slab(material, x0, y, z, x1, y + h, z + (towards * d) / 2);
        else t.slab(material, x, y, z0, x + (towards * w) / 2, y + h, z1);
      };
      side(outer, out);
      side(inner, -out);
      t.col(x0, y, z0, x1, y + h, z1, surface, jamb ? { noNav: true } : {});
    }
    doorways(t, room, outer, inner, surface);
  }

  function doorways(t, room, outer, inner, surface) {
    const { x, z, w, d, h, thick, head, doors } = room;
    const y = room.y || 0;
    for (const [side, [at, width]] of Object.entries(doors)) {
      const alongX = side === "north" || side === "south";
      const out = side === "north" || side === "west" ? -1 : 1;
      const line = alongX ? z + (out * (d - thick)) / 2 : x + (out * (w - thick)) / 2;
      const rect = (a, b, low, high, from, to) => (alongX ? [a, low, from, b, high, to] : [from, low, a, to, high, b]);
      const [left, right] = [at - width / 2, at + width / 2];
      t.slab(outer, ...rect(left, right, y + head, y + h, line, line + (out * thick) / 2));
      t.slab(inner, ...rect(left, right, y + head, y + h, line - (out * thick) / 2, line));
      t.col(...rect(left, right, y + head, y + h, line - thick / 2, line + thick / 2), surface);
      const trim = (a, b, low, high) => t.slab("steel_dark", ...rect(a, b, low, high, line - thick / 2 - 0.03, line + thick / 2 + 0.03), { cast: false });
      trim(left - 0.08, left, y, y + head);
      trim(right, right + 0.08, y, y + head);
      trim(left - 0.08, right + 0.08, y + head, y + head + 0.1);
    }
  }

  function triangle(t, material, corners) {
    const position = [...corners, ...[corners[0], corners[2], corners[1]]].flat();
    const [a, b] = corners;
    const axis = a[0] === b[0] ? 2 : 0;
    const uv = [...corners, corners[0], corners[2], corners[1]].flatMap((p) => [p[axis], p[1]]);
    const geometry = new t.THREE.BufferGeometry();
    geometry.setAttribute("position", new t.THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new t.THREE.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    t.add(geometry, material);
  }

  function gable(t, { x, z, w, d, h }, roof, end, rise, over = 0.3) {
    const alongX = w >= d;
    const length = alongX ? w : d;
    const half = (alongX ? d : w) / 2;
    const reach = half + over;
    const angle = Math.atan2(rise, reach);
    const slope = Math.hypot(reach, rise);
    const at = (u, y, v) => (alongX ? [x + u, y, z + v] : [x + v, y, z + u]);
    for (const s of [-1, 1]) {
      const size = alongX ? [length + over * 2, 0.09, slope] : [slope, 0.09, length + over * 2];
      t.box(roof, ...size, ...at(0, h + rise / 2 + 0.05, (s * reach) / 2), { r: alongX ? [s * angle, 0, 0] : [0, 0, -s * angle] });
      const u = (s * length) / 2 - s * 0.02;
      triangle(t, end, [at(u, h, -half), at(u, h, half), at(u, h + rise * (half / reach), 0)]);
    }
    const ridge = alongX ? [length + over * 2, 0.12, 0.24] : [0.24, 0.12, length + over * 2];
    t.box("steel_dark", ...ridge, ...at(0, h + rise + 0.09, 0));
  }

  function jetty(t) {
    const { minX, maxX, minZ, maxZ } = JETTY;
    t.slab("wood_dark", minX, -0.22, minZ + 0.1, maxX, -0.04, maxZ - 0.1);
    for (let x = minX; x < maxX - 0.01; x += 0.5) t.slab("wood_pallet", x, -0.06, minZ, x + 0.47, 0.02, maxZ);
    for (let x = minX + 0.3; x < maxX; x += 3.8)
      for (const z of [minZ - 0.2, maxZ + 0.2]) {
        t.cyl("wood_dark", 0.2, 5.4, x, -2.35, z, { seg: 10 });
        t.cyl("rope", 0.23, 0.14, x, 0.2, z, { seg: 10 });
      }
    mooredBoat(t);
  }

  function mooredBoat(t) {
    const before = new Set(t.staticRoot.children);
    boat(t);
    const own = new t.THREE.Group();
    for (const o of t.staticRoot.children.filter((o) => !before.has(o))) own.add(o);
    own.updateMatrixWorld(true);
    const moored = SLWeld.weld(t.THREE, ig(own));
    moored.name = "moored-boat";
    moored.userData.noMerge = true;
    t.staticRoot.add(moored);
  }

  function boat(t) {
    const { x, z } = BOAT;
    const hull = paint(t, HULL);
    t.slab(hull, x - 3.2, -2.1, z - 1.2, x + 1.8, -0.55, z + 1.2);
    for (const y of [-2.1, -0.55]) triangle(t, hull, [[x + 1.8, y, z - 1.2], [x + 1.8, y, z + 1.2], [x + 3.6, y, z]]);
    for (const s of [-1, 1]) {
      triangle(t, hull, [[x + 1.8, -2.1, z + s * 1.2], [x + 3.6, -2.1, z], [x + 3.6, -0.55, z]]);
      triangle(t, hull, [[x + 1.8, -2.1, z + s * 1.2], [x + 3.6, -0.55, z], [x + 1.8, -0.55, z + s * 1.2]]);
      t.slab("paint_white", x - 3.25, -0.55, z + s * 1.2 - 0.08, x + 1.8, -0.4, z + s * 1.2 + 0.08);
    }
    t.slab("paint_white", x - 2.4, -0.55, z - 0.8, x - 0.4, 0.75, z + 0.8);
    t.slab("glass", x - 0.4, 0.05, z - 0.65, x - 0.37, 0.55, z + 0.65);
    t.slab("steel_dark", x - 2.55, 0.75, z - 0.95, x - 0.25, 0.85, z + 0.95);
    t.cyl("steel_galv", 0.04, 2.2, x - 1.4, 1.9, z, { seg: 8 });
    for (const s of [-1, 1]) t.add(new t.THREE.TorusGeometry(0.26, 0.09, 8, 16), "paint_orange", { p: [x - 1.4, 0.15, z + s * 0.86] });
    t.rod("rope", [x + 2.6, -0.45, z - 0.5], [-54, 0.25, JETTY.maxZ], 0.025);
    t.col(x - 3.25, -2.1, z - 1.25, x + 3.2, -0.45, z + 1.25, "wood", { noNav: true });
  }

  function battens(t, { x, z, w, d }, h, skip) {
    for (const side of ["north", "south", "west", "east"]) {
      const alongX = side === "north" || side === "south";
      const out = side === "north" || side === "west" ? -1 : 1;
      const length = alongX ? w : d;
      const line = alongX ? z + (out * d) / 2 : x + (out * w) / 2;
      const count = Math.round(length / 0.75);
      for (let i = 0; i <= count; i++) {
        const along = (alongX ? x : z) - length / 2 + (length * i) / count;
        if (skip.some(([s, at, width]) => s === side && Math.abs(along - at) < width / 2 + 0.1)) continue;
        const [px, pz] = alongX ? [along, line + out * 0.015] : [line + out * 0.015, along];
        t.box("wood_dark", alongX ? 0.07 : 0.03, h, alongX ? 0.03 : 0.07, px, h / 2, pz, { cast: false });
      }
    }
  }

  function shutter(t, side, x, z, y, width, height, material) {
    const alongX = side === "north" || side === "south";
    const out = side === "north" || side === "west" ? -1 : 1;
    const size = (wide, tall, deep) => (alongX ? [wide, tall, deep] : [deep, tall, wide]);
    const at = (depth) => (alongX ? [x, y + height / 2, z + out * depth] : [x + out * depth, y + height / 2, z]);
    t.box("wood_dark", ...size(width + 0.16, height + 0.16, 0.06), ...at(0.02));
    t.box(material, ...size(width, height, 0.05), ...at(0.05));
  }

  const FRONTS = [
    { door: ["south", 0], windows: [["south", -1.9], ["south", 1.9], ["west", 0]] },
    { door: ["south", 1], windows: [["south", -1.2], ["east", 0]] },
    { door: ["east", 0], windows: [["east", -2], ["east", 2], ["north", 0]] },
    { door: ["north", -1], windows: [["north", 1.3], ["west", 0]] },
    { door: ["west", 0.8], windows: [["west", -1.6], ["south", 0]] },
  ];

  function hut(t, { x, z, w, d, h }, index, open) {
    const faceAt = (side, shift) =>
      side === "north" || side === "south" ? [x + shift, z + ((side === "north" ? -1 : 1) * d) / 2] : [x + ((side === "west" ? -1 : 1) * w) / 2, z + shift];
    const { door, windows } = FRONTS[index];
    for (const [side, shift] of windows) shutter(t, side, ...faceAt(side, shift), 1.05, 0.8, 0.8, "glass");
    if (!open) shutter(t, door[0], ...faceAt(...door), 0, 1.1, 2.1, "steel_rust");
    const openings = [...windows.map(([side, shift]) => [side, shift, 1]), [door[0], door[1], 1.6]];
    const centre = (side) => (side === "north" || side === "south" ? x : z);
    battens(t, { x, z, w, d }, h, openings.map(([side, shift, width]) => [side, centre(side) + shift, width]));
    gable(t, { x, z, w, d, h }, HUT_ROOF[index], paint(t, HUT_PAINT[index]), 1.3);
    t.slab("concrete", x + w / 4 - 0.25, h, z - 0.25, x + w / 4 + 0.25, h + 1.7, z + 0.25);
  }

  function ceiling(t, { x, z, w, d, h }, material, surface) {
    const [x0, z0, x1, z1] = span({ x, z, w, d });
    t.slab(material, x0, h - 0.02, z0, x1, h + 0.08, z1);
    t.col(x0, h, z0, x1, h + 0.1, z1, surface);
  }

  function table(t, x, z, w, d) {
    t.slab("wood_dark", x - w / 2, 0.74, z - d / 2, x + w / 2, 0.82, z + d / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.slab("wood_dark", x + sx * (w / 2 - 0.1) - 0.04, 0, z + sz * (d / 2 - 0.1) - 0.04, x + sx * (w / 2 - 0.1) + 0.04, 0.74, z + sz * (d / 2 - 0.1) + 0.04);
    t.col(x - w / 2, 0, z - d / 2, x + w / 2, 0.82, z + d / 2, "wood");
    t.cyl("steel_worn", 0.09, 0.2, x, 0.92, z, { seg: 10 });
  }

  function cot(t, x, z, w, d) {
    t.slab("wood_dark", x - w / 2, 0.25, z - d / 2, x + w / 2, 0.38, z + d / 2);
    t.slab("tarp", x - w / 2 + 0.05, 0.38, z - d / 2 + 0.05, x + w / 2 - 0.05, 0.54, z + d / 2 - 0.05);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.slab("wood_dark", x + sx * (w / 2 - 0.06) - 0.04, 0, z + sz * (d / 2 - 0.06) - 0.04, x + sx * (w / 2 - 0.06) + 0.04, 0.6, z + sz * (d / 2 - 0.06) + 0.04);
    t.col(x - w / 2, 0, z - d / 2, x + w / 2, 0.54, z + d / 2, "wood");
  }

  function huts(t) {
    const open = roomsOf("hut");
    const solid = blocksOf("hut").filter((b) => !b.axis);
    for (const [index, room] of [[0, open[0]], [2, open[1]]]) {
      const inner = index === 0 ? paint(t, 0xd9c7a6, "wood_pallet") : t.MI("wood_pallet");
      walls(t, room, paint(t, HUT_PAINT[index]), inner, "wood");
      ceiling(t, room, inner, "wood");
      t.slab("wood_dark", room.x - room.w / 2 + 0.25, 0, room.z - room.d / 2 + 0.25, room.x + room.w / 2 - 0.25, 0.015, room.z + room.d / 2 - 0.25, { cast: false });
      hut(t, room, index, true);
    }
    for (const [index, block] of [[1, solid[0]], [3, solid[1]], [4, solid[2]]]) {
      box(t, paint(t, HUT_PAINT[index]), block, "wood");
      t.col(block.x - block.w / 2, block.h, block.z - block.d / 2, block.x + block.w / 2, block.h + 0.8, block.z + block.d / 2, "metal");
      hut(t, block, index, false);
    }
    cot(t, -30.6, -3.5, 2, 0.8);
    table(t, -27.1, -3.45, 1.3, 0.8);
    cot(t, -29.45, 8.3, 0.8, 2);
    table(t, -29.45, 12, 0.8, 1.3);
  }

  function well(t) {
    const { x, z, h } = blocksOf("well")[0];
    t.cyl("concrete_dirty", 0.6, h, x, h / 2, z, { seg: 16, open: true });
    t.cyl("concrete", 0.66, 0.12, x, h, z, { seg: 16, open: true });
    t.cyl("steel_dark", 0.5, 0.04, x, h - 0.3, z, { seg: 16 });
    for (const s of [-1, 1]) t.slab("wood_dark", x + s * 0.58 - 0.05, 0, z - 0.05, x + s * 0.58 + 0.05, 2.1, z + 0.05);
    t.cyl("wood_dark", 0.07, 1.3, x, 1.7, z, { axis: "x", seg: 8 });
    t.rod("rope", [x, 1.7, z], [x, 1.15, z], 0.015);
    gable(t, { x, z, w: 1.4, d: 0.9, h: 2.1 }, "steel_rust", "wood_dark", 0.4, 0.12);
    t.col(x - 0.6, 0, z - 0.6, x + 0.6, h, z + 0.6, "concrete");
  }

  function netRack(t, x, z, length) {
    for (const u of [0, length / 2, length]) {
      t.slab("wood_dark", x + u - 0.06, 0, z - 0.06, x + u + 0.06, 2, z + 0.06);
      t.col(x + u - 0.08, 0, z - 0.08, x + u + 0.08, 2, z + 0.08, "wood");
    }
    t.rod("wood_dark", [x, 1.95, z], [x + length, 1.95, z], 0.045);
    for (let u = 0.2; u < length; u += 0.28) t.rod("rope", [x + u, 1.95, z], [x + u + 0.25, 0.7 + 0.2 * Math.sin(u * 3), z + 0.18], 0.012);
    for (const y of [1.55, 1.15]) t.rod("rope", [x, y, z + 0.06], [x + length, y, z + 0.1], 0.012);
  }

  function dinghy(t, x, z, alongX) {
    const yaw = alongX ? 0 : Math.PI / 2;
    const [halfX, halfZ] = alongX ? [1.65, 0.6] : [0.6, 1.65];
    const shell = new t.THREE.SphereGeometry(0.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    shell.scale(2, 0.75, 0.7);
    t.add(shell, paint(t, 0x5f7f87), { p: [x, 0.02, z], r: [0, yaw, 0] });
    const keel = new t.THREE.TorusGeometry(0.82, 0.045, 6, 28, Math.PI);
    keel.scale(2, 0.75, 1);
    t.add(keel, "wood_dark", { p: [x, 0.02, z], r: [0, yaw, 0] });
    const gunwale = new t.THREE.TorusGeometry(0.8, 0.035, 6, 28);
    gunwale.rotateX(-Math.PI / 2);
    gunwale.scale(2, 1, 0.7);
    t.add(gunwale, "wood_dark", { p: [x, 0.05, z], r: [0, yaw, 0] });
    t.col(x - halfX, 0, z - halfZ, x + halfX, 0.6, z + halfZ, "wood");
  }

  function lampPost(t, x, z) {
    t.cyl("wood_dark", 0.09, 3.4, x, 1.7, z, { seg: 8 });
    t.slab("steel_dark", x - 0.05, 3.3, z - 0.05, x + 0.55, 3.38, z + 0.05);
    t.slab("steel_rust", x + 0.4, 3.12, z - 0.14, x + 0.68, 3.32, z + 0.14);
    t.col(x - 0.1, 0, z - 0.1, x + 0.1, 3.4, z + 0.1, "wood");
  }

  function village(t) {
    huts(t);
    well(t);
    netRack(t, -26.5, 16.5, 5);
    netRack(t, -40, -5, 4);
    dinghy(t, -37, 14, true);
    dinghy(t, -16.5, 14.5, false);
    for (const [x, z] of [[-24.5, -7.5], [-15.5, 3.5]]) lampPost(t, x, z);
    const props = [
      ["crate_wood", -25.2, -3.4, 0.2],
      ["pallet_stack", -16, -3.5, 0],
      ["crate_stack", -33, 9, 0.15],
      ["ibc_tote", -15.1, 9.6, 0],
      ["tire_stack", -32.8, 2.6, 0],
      ["cable_reel", -14.5, -7.6, 1.2],
      ["crate_wood", -43.5, 10.5, -0.3],
      ["pallet_stack", -44, -0.8, 0.1],
      ["crate_wood", -33.5, -7.8, 0.4],
    ];
    props.forEach(([kind, x, z, yaw], i) => t.place(kind, x, z, yaw, { seed: 300 + i }));
    for (const [x, z] of [[-43, 8.8], [-24.4, 5.4], [-17.2, 6], [-33.2, -1.2]]) t.place("barrel", x, z, 0, { color: "blue", seed: 320 });
  }

  function fence(t) {
    for (const block of blocksOf("fence")) {
      const [x0, z0, x1, z1] = span(block);
      const alongX = block.w > block.d;
      const length = alongX ? block.w : block.d;
      t.slab("chainlink", ...(alongX ? [x0, 0.08, block.z - 0.008, x1, block.h, block.z + 0.008] : [block.x - 0.008, 0.08, z0, block.x + 0.008, block.h, z1]), { cast: false });
      const posts = Math.ceil(length / 3);
      for (let i = 0; i <= posts; i++) t.cyl("steel_galv", 0.05, block.h + 0.1, alongX ? x0 + (length * i) / posts : block.x, (block.h + 0.1) / 2, alongX ? block.z : z0 + (length * i) / posts, { seg: 8 });
      t.rod("steel_galv", [alongX ? x0 : block.x, block.h, alongX ? block.z : z0], [alongX ? x1 : block.x, block.h, alongX ? block.z : z1], 0.035);
      t.col(x0, 0, z0, x1, block.h, z1, "metal", { playerOnly: true });
    }
  }

  function target(t, block) {
    const { x, z, w, h } = block;
    for (const s of [-1, 1]) t.slab("steel_dark", x + s * 0.45 - 0.05, 0, z - 0.05, x + s * 0.45 + 0.05, 0.9, z + 0.05);
    t.slab("paint_yellow", x - w / 2, 0.8, z - 0.05, x + w / 2, h, z + 0.05);
    for (const [radius, material, depth] of [[0.45, "paint_white", 0.06], [0.3, "paint_red", 0.07], [0.12, "paint_white", 0.08]]) t.cyl(material, radius, depth * 2, x, 1.5, z, { axis: "z", seg: 20 });
    t.col(x - w / 2, 0, z - 0.1, x + w / 2, h, z + 0.1, "metal");
  }

  function tower(t) {
    const block = blocksOf("tower")[0];
    const [x0, z0, x1, z1] = span(block);
    box(t, "concrete_dirty", block);
    t.slab("concrete", x0 - 0.2, 3.4, z0 - 0.2, x1 + 0.2, 3.6, z1 + 0.2);
    t.slab("glass", x0 + 0.3, 3.9, z0 - 0.02, x1 - 0.3, 4.6, z0);
    t.slab("steel_dark", x0 - 0.25, block.h, z0 - 0.25, x1 + 0.25, block.h + 0.15, z1 + 0.25);
    for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) {
      t.rod("paint_yellow", [ax, block.h + 1, az], [bx, block.h + 1, bz], 0.035);
      for (const s of [0, 0.5, 1]) t.rod("paint_yellow", [ax + (bx - ax) * s, block.h, az + (bz - az) * s], [ax + (bx - ax) * s, block.h + 1, az + (bz - az) * s], 0.03);
    }
    shutter(t, "north", block.x, z0, 0, 1.1, 2.1, "steel_rust");
  }

  function range(t) {
    fence(t);
    for (const block of blocksOf("wall")) {
      box(t, "concrete", block);
      t.slab("hazard_stripes", block.x - block.w / 2 - 0.01, block.h - 0.16, block.z - block.d / 2 - 0.01, block.x + block.w / 2 + 0.01, block.h + 0.01, block.z + block.d / 2 + 0.01);
    }
    for (const block of blocksOf("target")) target(t, block);
    tower(t);
    for (const x of [-27, -20, -13, -6, 1]) t.quad("paint_white", 0.12, 9, x + 2.5, 0.012, -20.5, "y+");
    const props = [["sandbags", -27, -13, 0], ["sandbags", -18.5, -19.5, 1.57], ["sandbags", 0.5, -23.5, 0.3], ["crate_wood", 2.4, -26.8, 0.2], ["tire_stack", -28.6, -26.6, 0], ["cable_reel", -8, -26, 0.4]];
    props.forEach(([kind, x, z, yaw], i) => t.place(kind, x, z, yaw, { seed: 340 + i }));
  }

  function tank(t, { x, z, w, h }) {
    const radius = w / 2;
    t.cyl("paint_white", radius, h, x, h / 2, z, { seg: 24 });
    t.cyl("steel_rust", radius + 0.04, 0.16, x, 0.7, z, { seg: 24 });
    t.cyl("steel_rust", radius + 0.04, 0.16, x, h - 0.5, z, { seg: 24 });
    t.cyl("steel_dark", radius * 0.95, 0.35, x, h + 0.17, z, { seg: 24, rTop: 0.3 });
    t.col(x - radius * 0.92, 0, z - radius * 0.92, x + radius * 0.92, h, z + radius * 0.92, "metal");
  }

  function overheadPipes(t) {
    const [from, to] = [[-10.5, 23.6], [-3.45, 22.2]];
    for (const py of [2.5, 2.95]) t.rod("steel_rust", [from[0], py, from[1]], [to[0], py, to[1]], 0.09);
    for (const [x, anchor] of [[-7, 23.55], [-3.9, null]]) {
      const z = from[1] + ((to[1] - from[1]) * (x - from[0])) / (to[0] - from[0]);
      t.slab("steel_dark", x - 0.04, 2.3, z - 0.14, x + 0.04, 3.1, z - 0.09);
      const [ax, az] = anchor ? [x, anchor] : [-3.45, z];
      t.rod("steel_dark", [x, 2.36, z - 0.11], [ax, 2.36, az], 0.04);
      t.rod("steel_dark", [x, 3.07, z - 0.11], [ax, 3.07, az], 0.04);
    }
  }

  function generatorHouse(t) {
    const room = roomsOf("generator")[0];
    const { x, z, w, d, h } = room;
    walls(t, room, paint(t, 0x8d9793, "concrete"), t.MI("concrete_painted"), "concrete");
    ceiling(t, room, t.MI("concrete"), "concrete");
    t.slab("steel_dark", x - w / 2 - 0.3, h + 0.08, z - d / 2 - 0.3, x + w / 2 + 0.3, h + 0.4, z + d / 2 + 0.3);
    t.col(x - w / 2, h + 0.1, z - d / 2, x + w / 2, h + 0.4, z + d / 2, "metal");
    t.slab(t.MI("floor_epoxy"), x - w / 2 + 0.3, 0, z - d / 2 + 0.3, x + w / 2 - 0.3, 0.015, z + d / 2 - 0.3, { cast: false });
    for (const px of [-1.5, 1, 3.5]) {
      t.cyl("steel_rust", 0.32, 3, px, h + 1.9, 26, { seg: 12 });
      t.cyl("steel_dark", 0.4, 0.15, px, h + 3.45, 26, { seg: 12 });
    }
    [[-1.1, 21.45], [3.1, 21.45], [-1.1, 26.55], [3.1, 26.55]].forEach(([px, pz], i) => t.place("generator", px, pz, 0, { seed: 360 + i }));
    for (const pz of [21, 27]) t.rod("steel_dark", [-3.1, 3.4, pz], [5.1, 3.4, pz], 0.07);
    for (const [px, pz] of [[-2.9, 22.4], [4.9, 25.6]]) {
      t.slab("paint_grey", px - 0.2, 0, pz - 0.5, px + 0.2, 1.9, pz + 0.5);
      t.col(px - 0.2, 0, pz - 0.5, px + 0.2, 1.9, pz + 0.5, "metal");
      t.box(t.G.mats.emissive(5308240, 3), 0.42, 0.06, 0.12, px, 1.5, pz, { cast: false, recv: false });
    }
    for (const block of blocksOf("tank")) tank(t, block);
    overheadPipes(t);
    t.place("gas_cylinders", 5.95, 26.6, 1.57, { seed: 370 });
    t.place("pallet_stack", -1.6, 29.4, 0.2, { seed: 371 });
    t.place("cable_reel", -10, 29, 0.9, { seed: 372 });
  }

  function broaden(t, material) {
    material.normalScale.setScalar(CLADDING.relief);
    t.staticRoot.traverse((mesh) => {
      if (mesh.material !== material) return;
      const geometry = mesh.geometry.clone();
      const { uv } = geometry.attributes;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / CLADDING.stretch);
      mesh.geometry = geometry;
    });
  }

  function hallShell(t) {
    const room = roomsOf("hall")[0];
    const { x, z, w, d, h } = room;
    const [x0, z0, x1, z1] = span(room);
    const outer = paint(t, 0xa5674a, "corrugated_roof");
    const inner = t.MI("corrugated_roof", { color: 0xaab0ad });
    walls(t, room, outer, inner, "metal");
    gable(t, room, paint(t, 0x7c8385, "corrugated_roof"), outer, HALL_RIDGE, 0.4);
    broaden(t, outer);
    const apex = h + HALL_RIDGE * (d / (d + 0.8));
    for (const px of [x0 + 0.05, x1 - 0.05]) triangle(t, inner, [[px, h, z0], [px, h, z1], [px, apex, z]]);
    t.col(x0, h, z0, x1, h + 0.2, z1, "metal");
    t.slab(t.MI("concrete"), x0 + 0.4, 0, z0 + 0.4, x1 - 0.4, 0.012, z1 - 0.4, { cast: false });
    for (let i = 0; i <= 4; i++) {
      const px = x0 + 0.55 + ((w - 1.1) * i) / 4;
      t.rod("steel_dark", [px, h - 0.2, z0 + 0.4], [px, h - 0.2, z1 - 0.4], 0.09);
      for (const s of [-1, 1]) {
        t.rod("steel_dark", [px, h - 0.2, z + s * (d / 2 - 0.4)], [px, h + HALL_RIDGE - 0.35, z], 0.07);
        t.rod("steel_dark", [px, h - 0.2, z + s * d * 0.22], [px, h + HALL_RIDGE * 0.5, z + s * d * 0.22], 0.05);
      }
    }
    const columns = [[8, z0 + 0.55], [15, z0 + 0.55], [22, z0 + 0.55], [8, z1 - 0.55], [22, z1 - 0.55]];
    for (const [px, pz] of columns) {
      t.slab("paint_yellow", px - 0.15, 0, pz - 0.15, px + 0.15, h - 0.2, pz + 0.15);
      t.col(px - 0.15, 0, pz - 0.15, px + 0.15, h - 0.2, pz + 0.15, "metal");
    }
    for (let px = x0 + 3; px < x1 - 2; px += 4.4)
      for (const [pz, side] of [[z0, "north"], [z1, "south"]]) if (side === "north" || Math.abs(px - x) > 5.2) shutter(t, side, px, pz, 4.7, 1.8, 1.1, "glass");
  }

  function conveyor(t) {
    const block = blocksOf("conveyor")[0];
    const [x0, z0, x1, z1] = span(block);
    t.slab("paint_grey", x0, 0.45, z0 + 0.1, x1, block.h - 0.08, z1 - 0.1);
    t.slab("rubber", x0, block.h - 0.08, z0 + 0.2, x1, block.h, z1 - 0.2);
    for (const pz of [z0 + 0.07, z1 - 0.07]) t.slab("paint_yellow", x0, block.h - 0.12, pz - 0.07, x1, block.h + 0.04, pz + 0.07);
    for (let px = x0 + 0.2; px < x1; px += 2.4) t.slab("steel_dark", px - 0.1, 0, z0 + 0.15, px + 0.1, 0.45, z1 - 0.15);
    t.col(x0, 0, z0, x1, block.h, z1, "metal");
    for (let px = 7; px <= 23; px += 4) {
      t.slab("armor_white", px - 0.4, 0.8, block.z - 0.3, px + 0.4, 1.5, block.z + 0.3);
      t.cyl("armor_white", 0.22, 0.34, px, 1.68, block.z, { seg: 12 });
      t.slab("armor_orange", px - 0.42, 1.2, block.z - 0.32, px + 0.42, 1.32, block.z + 0.32);
      t.col(px - 0.42, 0.8, block.z - 0.32, px + 0.42, 1.5, block.z + 0.32, "metal");
    }
  }

  function core(t) {
    const { x, z, w, h } = blocksOf("core")[0];
    const radius = w / 2;
    const glow = own(t, 6273988, 1.6, "core");
    t.cyl("steel_dark", radius, 0.6, x, 0.3, z, { seg: 20 });
    t.cyl(glow, radius * 0.6, h - 1.2, x, h / 2, z, { seg: 20, cast: false });
    for (let y = 1; y < h - 0.6; y += 0.7) t.cyl("steel_worn", radius * 0.75, 0.12, x, y, z, { seg: 20 });
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) t.rod("paint_grey", [x + dx * radius * 0.65, 0.5, z + dz * radius * 0.65], [x + dx * radius * 0.65, h - 0.4, z + dz * radius * 0.65], 0.09);
    t.cyl("steel_dark", radius * 0.9, 0.6, x, h - 0.3, z, { seg: 20 });
    t.rod("steel_dark", [x, h, z], [x, 7, z], 0.25);
    t.col(x - radius, 0, z - radius, x + radius, h, z + radius, "metal");
  }

  function arm(t, x, z, reach) {
    t.cyl("steel_dark", 0.45, 0.5, x, 0.25, z, { seg: 14 });
    t.rod("paint_orange", [x, 0.5, z], [x, 2.6, z + reach * 0.35], 0.16);
    t.rod("paint_orange", [x, 2.6, z + reach * 0.35], [x, 2.1, z + reach], 0.12);
    for (const [y, pz] of [[2.6, z + reach * 0.35], [2.1, z + reach]]) t.cyl("steel_dark", 0.22, 0.34, x, y, pz, { axis: "x", seg: 12 });
    t.col(x - 0.45, 0, z - 0.45, x + 0.45, 1.6, z + 0.45, "metal");
  }

  function hall(t) {
    hallShell(t);
    conveyor(t);
    core(t);
    arm(t, 12, -3.8, 1.9);
    arm(t, 18, -3.8, 1.9);
    arm(t, 9, 1.3, -1.9);
    for (const [px, pz] of [[8, -5], [20, 3]]) {
      for (const s of [-1, 1]) {
        t.quad("hazard_stripes", 3, 0.2, px, 0.016, pz + s * 1.5, "y+");
        t.quad("hazard_stripes", 0.2, 2.8, px + s * 1.4, 0.016, pz, "y+");
      }
    }
    for (const px of [4, 26]) {
      t.slab("paint_blue", px - 1.6, 0, -9.55, px + 1.6, 2.6, -8.9);
      for (const py of [0.9, 1.75, 2.6]) t.slab("steel_worn", px - 1.65, py - 0.06, -9.6, px + 1.65, py, -8.8);
      t.col(px - 1.65, 0, -9.6, px + 1.65, 2.6, -8.8, "metal");
    }
    const props = [["crate_stack", 3, 6.4, 0.1], ["pallet_stack", 6.5, 6.6, 0], ["cardboard_boxes", 23.5, 6.6, 0.3], ["crate_wood", 27, 6.4, -0.2], ["toolbox_cart", 14.5, -8.6, 0], ["forklift", 24, -7.2, 0.1], ["pallet", 17, -7.8, 0.3], ["ibc_tote", 11, -8.8, 0]];
    props.forEach(([kind, px, pz, yaw], i) => t.place(kind, px, pz, yaw, { seed: 380 + i }));
  }

  function works(t) {
    for (const z of [7, 17]) {
      for (const s of [-1, 1]) t.slab("steel_worn", 29.5, 0.005, z + s * 0.6 - 0.05, 45.5, 0.05, z + s * 0.6 + 0.05);
      for (let x = 29.8; x < 45.5; x += 0.9) t.slab("wood_dark", x - 0.14, 0, z - 0.9, x + 0.14, 0.025, z + 0.9, { cast: false });
      for (const x of [29.5, 45.5]) {
        t.slab("hazard_stripes", x - 0.2, 0, z - 0.8, x + 0.2, 0.35, z + 0.8);
        t.col(x - 0.2, 0, z - 0.8, x + 0.2, 0.35, z + 0.8, "metal");
      }
    }
    const colors = ["teal", "red", "yellow", "blue", "grey", "orange"];
    blocksOf("container").forEach(({ x, z, y }, i) => t.place("container20", x, z, 0, { color: colors[i], seed: 400 + i, wear: 0.35 + (i % 3) * 0.2, doors: 0 }, y || 0));
    const props = [
      ["pipe_stack", 37, 2, 0],
      ["forklift", 40, 12, 2.4],
      ["cable_reel", 27.5, 14, 0.3],
      ["crate_stack", 45, 20, 0.2],
      ["generator", 26, 22, 0],
      ["pallet_stack", 25, 12, 0],
      ["toolbox_cart", 34, 5, 0.6],
      ["jersey_barrier", 46.5, 9.5, 1.57],
      ["jersey_barrier", 25.5, 17.5, 1.57],
      ["floodlight_stand", 43.5, 23, 2.3],
      ["crate_wood", 40, -7, 0.3],
    ];
    props.forEach(([kind, x, z, yaw], i) => t.place(kind, x, z, yaw, { seed: 420 + i }));
    for (const [x, z] of [[31, 1], [45.5, -3.5], [23, 19.5]]) t.place("barrel", x, z, 0, { color: "red", seed: 440 });
  }

  function own(t, color, strength, name) {
    const material = t.G.mats.emissive(color, strength).clone();
    material.name = name;
    switched.push(material);
    return material;
  }

  function mast(t) {
    const { x, z, w, h } = blocksOf("mast")[0];
    const top = TOP + h;
    const width = (y) => (w / 2) * (1 - (y - TOP) / 26);
    const corner = (k, y) => [x + width(y) * [1, 1, -1, -1][k % 4], y, z + width(y) * [1, -1, -1, 1][k % 4]];
    for (let k = 0; k < 4; k++) {
      t.rod("paint_red", corner(k, TOP), corner(k, top), 0.11);
      for (let y = TOP; y < top - 1; y += 3.2) {
        t.rod("paint_white", corner(k, y), corner(k + 1, Math.min(top, y + 3.2)), 0.05);
        t.rod("paint_white", corner(k, y), corner(k + 1, y), 0.04);
      }
      const [px, , pz] = corner(k, TOP + 1);
      t.col(px - 0.2, TOP, pz - 0.2, px + 0.2, TOP + 4, pz + 0.2, "metal");
    }
    for (const [y, arm] of [[21, 3], [25, 2.2]]) {
      t.slab("paint_white", x - arm, y, z - 0.08, x + arm, y + 0.16, z + 0.08);
      for (const s of [-1, 1]) t.slab("paint_grey", x + s * arm - 0.12, y - 0.6, z - 0.18, x + s * arm + 0.12, y + 0.7, z + 0.18);
    }
    t.cyl("steel_dark", 0.12, 1, x, top + 0.4, z, { seg: 8 });
    t.add(new t.THREE.SphereGeometry(0.45, 14, 10), own(t, 16726815, 3, "mast-light"), { p: [x, top + 1.1, z] });
  }

  function controlHouse(t) {
    const room = roomsOf("control")[0];
    const { x, z, w, d, h, y } = room;
    walls(t, room, paint(t, 0xd4cfc0, "concrete"), paint(t, 0xe4e0d4, "concrete"), "concrete");
    t.slab("concrete_dirty", x - w / 2 + 0.25, y, z - d / 2 + 0.25, x + w / 2 - 0.25, y + 0.012, z + d / 2 - 0.25, { cast: false });
    t.slab("steel_dark", x - w / 2 - 0.2, y + h, z - d / 2 - 0.2, x + w / 2 + 0.2, y + h + 0.2, z + d / 2 + 0.2);
    t.col(x - w / 2, y + h, z - d / 2, x + w / 2, y + h + 0.2, z + d / 2, "metal");
    for (const px of [-1.2, 0.4, 1.6]) shutter(t, "south", x + px, z + d / 2, y + 1, 0.8, 0.8, "glass");
    t.slab("paint_grey", x + 1.5, y, z - 1.4, x + 2.2, y + 1, z + 1.4);
    t.col(x + 1.5, y, z - 1.4, x + 2.2, y + 1, z + 1.4, "metal");
    const screens = own(t, 5295034, 1.6, "hall-lamps");
    for (const pz of [-0.9, 0, 0.9]) t.box(screens, 0.4, 0.02, 0.6, x + 1.8, y + 1.015, z + pz, { cast: false, recv: false });
    t.add(new t.THREE.SphereGeometry(0.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), "paint_white", { p: [x + 1.2, y + h + 0.2, z - 0.6], r: [-0.7, 0, 0.4] });
    t.cyl("steel_galv", 0.05, 2.4, x - 1.8, y + h + 1.4, z - 1.4, { seg: 6 });
  }

  function lamps(t) {
    const tube = own(t, 16773328, 3, "hall-lamps");
    return [
      [8, 5, -1, 70, 7],
      [22, 5, -1, 70, 7],
      [1, 3, 24, 30, 4.2],
      [-28, 2.3, 10, 16, 2.8],
    ].map(([x, y, z, power, ceilingAt]) => {
      t.slab(tube, x - 0.45, y + 0.2, z - 0.07, x + 0.45, y + 0.26, z + 0.07, { cast: false, recv: false });
      t.rod("steel_dark", [x, y + 0.26, z], [x, ceilingAt, z], 0.015);
      const lamp = new t.THREE.PointLight(LAMP_COLOR, power, 13, 2);
      lamp.position.set(x, y, z);
      lamp.castShadow = false;
      lamp.layers.enable(1);
      t.dynRoot.add(lamp);
      return lamp;
    });
  }

  function switchOf(name, lights = []) {
    const full = switched.filter((material) => material.name === name).map((material) => ({ material, color: material.color.clone(), emissive: material.emissive?.clone() }));
    const powers = lights.map((lamp) => lamp.intensity);
    return (on) => {
      const share = on ? 1 : 0;
      for (const { material, color, emissive } of full) {
        material.color.copy(color).multiplyScalar(share);
        emissive && material.emissive.copy(emissive).multiplyScalar(share);
      }
      lights.forEach((lamp, i) => (lamp.intensity = powers[i] * share));
    };
  }

  function shareOf(name) {
    const turn = switchOf(name);
    let share = 1;
    return {
      set(next) {
        next === share || turn(next);
        share = next;
      },
      get share() {
        return share;
      },
    };
  }

  function build(t) {
    switched = [];
    for (const part of [jetty, village, range, generatorHouse, hall, works, controlHouse, mast]) part(t);
    const volume = ({ x, z, w, d }, height) => ({
      min: new t.THREE.Vector3(x - w / 2, 0, z - d / 2),
      max: new t.THREE.Vector3(x + w / 2, height, z + d / 2),
    });
    const [hallRoom] = roomsOf("hall");
    const lights = lamps(t);
    return {
      box: volume(hallRoom, hallRoom.h + HALL_RIDGE),
      shelters: [...roomsOf("hut"), ...roomsOf("generator")].map((room) => volume(room, room.h)),
      lights,
      mast: shareOf("mast-light"),
      core: shareOf("core"),
      power: switchOf("hall-lamps", lights),
      materials: switched,
    };
  }

  return { build };
})();
