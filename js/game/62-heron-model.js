const SLHeronModel = (() => {
  const { PI } = Math;
  const TRAVEL = 5;
  const GAUGE = 5;
  const HIP = { y: 7.2, z: 1.9, x: 1.1 };
  const SINK = 3.3;
  const BUCKLE = { drop: 1.1, roll: 0.2 };
  const ANKLE = 0.95;
  const SHANK = 3.5;
  const THIGH = 3.9;
  const NECK = { y: 3.55, z: 1.8, lower: 7, upper: 6.5 };
  const BEAK = { out: 3.15, down: 2.75 };
  const CORE = { y: 2, z: 2.6, radius: 0.85 };
  const REACH = { min: 3.5, max: 14, held: 5.5 };
  const LIFT = { min: 0.45, max: 13.5, held: 3.9, dig: 1.05 };
  const DOOR = { x: 1.62, z: 1.35, floor: 1.02, top: 3.02, open: 1.62 };
  const BOX = { name: "container20", color: "orange", seed: 402, wear: 1, height: 2.59, drop: 1.05, half: 3.1 };
  const CONTAINER = { length: 6.06, width: 2.44, height: BOX.height, hang: BOX.drop };
  const HEAD = { taller: 0.5, from: 0.7 };
  const KEEP_OFF = { above: 1, overTip: 0.6, gap: 1.05, tip: 0.2, held: 1.3, slope: 4, tipSlope: 12, dug: 40 };
  const SOLID = ["hall", "container", "wall"];
  const HALL_RIDGE = 2.2;

  const YELLOW = [1.45, 0.72, 0.025];
  const DEEP = [0.7, 0.27, 0.01];
  const GREY = [0.23, 0.26, 0.3];
  const DARK = [0.06, 0.065, 0.075];
  const STEEL = [0.55, 0.56, 0.58];
  const RED = [1.15, 0.045, 0.025];
  const BLACK = [0.014, 0.014, 0.016];

  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const V = (x, y, z) => new ut.Vector3(x, y, z);
  const UP = V(0, 1, 0);

  function girder(from, to, [w0, d0], [w1, d1], cut = 0.14, across = V(1, 0, 0)) {
    const a = V(...from);
    const b = V(...to);
    const along = b.clone().sub(a).normalize();
    const side = across.clone().addScaledVector(along, -across.dot(along)).normalize();
    const depth = along.clone().cross(side);
    const ring = (at, w, d) => {
      const c = Math.min(w, d) * cut;
      return [[w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c], [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c], [-w / 2 + c, -d / 2]].map(([x, y]) => at.clone().addScaledVector(side, x).addScaledVector(depth, y));
    };
    const [low, high] = [ring(a, w0, d0), ring(b, w1, d1)];
    const spots = [];
    const tri = (...corners) => corners.forEach((p) => spots.push(p.x, p.y, p.z));
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      tri(low[i], low[j], high[j]);
      tri(low[i], high[j], high[i]);
      if (i > 1) {
        tri(low[0], low[i], low[i - 1]);
        tri(high[0], high[i - 1], high[i]);
      }
    }
    const out = new ut.BufferGeometry();
    out.setAttribute("position", new ut.Float32BufferAttribute(spots, 3));
    out.computeVertexNormals();
    return out;
  }

  const block = (w, h, d, x, y, z, cut) => girder([x, y - h / 2, z], [x, y + h / 2, z], [w, d], [w, d], cut);

  function drum(r, length, [x, y, z], axis = "x", seg = 16, r1 = r) {
    const out = new ut.CylinderGeometry(r1, r, length, seg);
    if (axis === "x") out.rotateZ(PI / 2);
    if (axis === "z") out.rotateX(PI / 2);
    return out.translate(x, y, z);
  }

  function rod(from, to, r, seg = 8) {
    const [a, b] = [V(...from), V(...to)];
    const out = new ut.CylinderGeometry(r, r, a.distanceTo(b), seg);
    out.applyQuaternion(new ut.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()));
    return out.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  }

  function hull(profile, width) {
    const outline = new ut.Shape(profile.map(([z, y]) => new ut.Vector2(z, y)));
    const bevel = 0.09;
    const out = new ut.ExtrudeGeometry(outline, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1 });
    return out.rotateY(-PI / 2).translate(width / 2 - bevel, 0, 0);
  }

  function piece() {
    const lists = { paint: [], stripes: [] };
    const add = (slot, geometry, color) => {
      const plain = geometry.index ? geometry.toNonIndexed() : geometry;
      const count = plain.attributes.position.count;
      const out = new ut.BufferGeometry();
      out.setAttribute("position", plain.attributes.position);
      out.setAttribute("normal", plain.attributes.normal);
      out.setAttribute("uv", new ut.BufferAttribute(new Float32Array(count * 2), 2));
      if (color) out.setAttribute("color", new ut.BufferAttribute(new Float32Array(count * 3).map((_, i) => color[i % 3]), 3));
      lists[slot].push(out);
    };
    const self = {
      paint: (color, ...geometries) => (geometries.forEach((g) => add("paint", g, color)), self),
      stripes: (...geometries) => (geometries.forEach((g) => add("stripes", g)), self),
      lists,
    };
    return self;
  }

  const bothSides = (make) => [-1, 1].flatMap(make);

  function carriage() {
    const p = piece();
    for (const z of [-GAUGE, GAUGE]) {
      const s = Math.sign(z);
      p.paint(GREY, girder([-2.1, 0.62, z], [2.1, 0.62, z], [0.5, 0.95], [0.5, 0.95], 0.2, UP));
      for (const x of [-1.62, -0.62, 0.62, 1.62]) {
        for (const side of [-0.6, 0.6]) p.paint(DARK, drum(0.36, 0.16, [x, 0.41, z + side], "z", 16)).paint(STEEL, drum(0.13, 0.22, [x, 0.41, z + side], "z", 8));
        p.paint(DARK, drum(0.09, 1.3, [x, 0.41, z], "z", 6));
      }
      for (const x of [-HIP.x, HIP.x]) {
        p.paint(YELLOW, girder([x, 0.7, z], [x, ANKLE + 0.18, z], [0.9, 1.1], [0.62, 0.7]));
        p.paint(DARK, drum(0.34, 0.86, [x, ANKLE, z], "x", 14));
      }
      p.stripes(block(0.18, 0.62, 1.25, -2.12, 0.5, z), block(0.18, 0.62, 1.25, 2.12, 0.5, z));
      p.paint(GREY, girder([-0.55, 1.02, z + s * 0.1], [0.55, 1.02, z + s * 0.1], [0.4, 0.5], [0.4, 0.5], 0.15, UP));
    }
    return p;
  }

  function strut(length, [w0, d0], [w1, d1], top) {
    const p = piece();
    for (const x of [-HIP.x, HIP.x]) {
      p.paint(YELLOW, girder([x, 0.15, 0], [x, length - 0.1, 0], [w0, d0], [w1, d1]));
      p.paint(DARK, drum(top, 0.92, [x, length, 0], "x", 18)).paint(STEEL, drum(top * 0.5, 1.02, [x, length, 0], "x", 10));
      for (const at of [0.3, 0.68]) p.paint(DEEP, girder([x, length * at, 0], [x, length * at + 0.16, 0], [w0 + 0.12, d0 + 0.12], [w0 + 0.12, d0 + 0.12]));
    }
    return p;
  }

  function shank() {
    const p = strut(SHANK, [0.38, 0.46], [0.5, 0.66], 0.5);
    p.paint(GREY, rod([-HIP.x, 0.9, 0], [HIP.x, 2.2, 0], 0.07), rod([HIP.x, 0.9, 0], [-HIP.x, 2.2, 0], 0.07));
    for (const x of [-HIP.x, HIP.x]) p.paint(DARK, rod([x, 0.5, -0.42], [x, 1.9, -0.46], 0.12)).paint(STEEL, rod([x, 1.8, -0.46], [x, 3.1, -0.42], 0.07));
    return p;
  }

  function thigh() {
    const p = strut(THIGH, [0.52, 0.68], [0.6, 0.95], 0.46);
    for (const x of [-HIP.x, HIP.x]) p.paint(DARK, rod([x, 0.5, -0.5], [x, 2.1, -0.66], 0.14)).paint(STEEL, rod([x, 2, -0.64], [x, 3.4, -0.6], 0.08));
    return p;
  }

  function deck() {
    const p = piece();
    for (const x of [-HIP.x, HIP.x]) p.paint(YELLOW, girder([x, 0, -1.75], [x, 0, 1.75], [0.62, 0.85], [0.62, 0.85]));
    for (const z of [-1.25, 1.25]) p.paint(GREY, girder([-HIP.x, 0, z], [HIP.x, 0, z], [0.6, 0.5], [0.6, 0.5], 0.14, UP));
    p.paint(GREY, drum(1.45, 0.3, [0, 0.35, 0], "y", 28)).paint(DARK, drum(1.28, 0.36, [0, 0.62, 0], "y", 28));
    for (const z of [-1.25, 1.25]) p.stripes(block(2.9, 0.3, 0.08, 0, 0.12, z + Math.sign(z) * 0.36));
    return p;
  }

  function body() {
    const p = piece();
    p.paint(GREY, drum(1.5, 0.22, [0, 0.86, 0], "y", 28));
    p.paint(GREY, hull([[1.3, 0.98], [1.3, 3.35], [0.5, 3.6], [-1.2, 3.35], [-3, 2.65], [-4.5, 1.85], [-4.7, 1.35], [-3.2, 0.98]], 2.3));
    p.paint(YELLOW, hull([[3.3, 3.05], [3.05, 3.42], [1.5, 3.62], [0.4, 3.62], [0.2, 3.05]], 3.3));
    p.paint(DEEP, hull([[4, 3.05], [3.3, 3.32], [2.6, 3.32], [2.6, 3.05]], 1.3));
    for (const s of [-1, 1]) {
      p.paint(YELLOW, hull([[2.7, 3.3], [2.35, 3.95], [1.5, 4.05], [0.3, 3.7], [-1.4, 3.3], [-1.4, 2.8], [2.5, 2.8]], 0.42).translate(s * 1.05, 0, 0));
      for (let i = 0; i < 4; i++) {
        const [x0, y0, z0, x1, y1, z1] = [s * (1.62 - i * 0.05), 3 - i * 0.44, 1.05 - i * 0.3, s * (1.5 - i * 0.09), 2.3 - i * 0.24, -4.35 + i * 0.62];
        const split = 0.72;
        const mid = [x0 + (x1 - x0) * split, y0 + (y1 - y0) * split, z0 + (z1 - z0) * split];
        p.paint(i % 2 ? DEEP : YELLOW, girder([x0, y0, z0], mid, [0.16, 0.62], [0.13, 0.5]));
        p.paint(GREY, girder(mid, [x1, y1, z1], [0.13, 0.5], [0.08, 0.16]));
      }
      p.paint(DARK, drum(0.62, 0.3, [s * 1.35, NECK.y, NECK.z], "x", 18)).paint(STEEL, drum(0.3, 0.42, [s * 1.35, NECK.y, NECK.z], "x", 10));
      p.paint(DARK, girder([s * 1.45, 1, 1.25], [s * 1.45, 3.05, 1.25], [0.34, 0.34], [0.34, 0.34]));
      p.paint(DARK, drum(0.2, 0.95, [s * 0.7, 3.75, -1.7], "y", 10));
    }
    for (let i = 0; i < 3; i++) p.paint(i === 1 ? DARK : GREY, girder([(i - 1) * 0.72, 1.6, -4.2], [(i - 1) * 1.05, 1.15, -5.2], [0.62, 0.7], [0.42, 0.16]));
    p.paint(DARK, block(2.9, 0.1, 2.35, 0, 3.04, 2.3), block(2.6, 2, 0.14, 0, 2, 1.36));
    p.paint(STEEL, drum(1.05, 0.16, [0, CORE.y, 1.48], "z", 24)).paint(BLACK, drum(0.92, 0.18, [0, CORE.y, 1.5], "z", 24));
    for (const a of [0.25, 0.75, 1.25, 1.75].map((k) => k * PI)) p.paint(DARK, rod([Math.cos(a) * 1.05, CORE.y + Math.sin(a) * 0.95, 1.45], [Math.cos(a) * 0.7, CORE.y + Math.sin(a) * 0.62, CORE.z - 0.1], 0.08));
    for (const up of [-0.55, 0.5]) p.paint(BLACK, new ut.TorusGeometry(Math.sqrt((CORE.radius + 0.05) ** 2 - up * up), 0.06, 5, 24).rotateX(PI / 2).translate(0, CORE.y + up, CORE.z));
    p.stripes(block(2.2, 0.34, 0.08, 0, 2.05, -4.3));
    return p;
  }

  function door(s) {
    const p = piece();
    const [x, z] = [s * DOOR.x, DOOR.z];
    const at = (px, pz) => [px * s - x, pz - z];
    const wall = (from, to, y0, y1, thick, color) => {
      const [a, b] = [at(...from), at(...to)];
      p.paint(color, girder([a[0], (y0 + y1) / 2, a[1]], [b[0], (y0 + y1) / 2, b[1]], [y1 - y0, thick], [y1 - y0, thick], 0.2, UP));
    };
    const prow = [0.02, 3.98];
    const cheek = [1.62, 3.05];
    wall([1.62, 1.35], cheek, DOOR.floor, DOOR.top, 0.16, YELLOW);
    wall(cheek, prow, DOOR.floor, DOOR.top, 0.16, YELLOW);
    for (const y of [1.45, 2.05, 2.65]) wall([1.66, 3.16], [0.1, 4.07], y - 0.12, y + 0.12, 0.14, DEEP);
    const floor = new ut.Shape([[0, 1.25], [1.6, 1.25], [1.6, 3.05], [0, 3.95]].map(([px, pz]) => new ut.Vector2(px * s - x, -(pz - z))));
    p.paint(GREY, new ut.ExtrudeGeometry(floor, { depth: 0.12, bevelEnabled: false }).rotateX(-PI / 2).translate(0, DOOR.floor - 0.06, 0));
    p.paint(DARK, drum(0.16, 2.1, [0, 2.02, 0], "y", 10));
    return p;
  }

  function vertebrae(p, length, [w0, d0], [w1, d1], count, from) {
    const size = (k) => [w0 + (w1 - w0) * k, d0 + (d1 - d0) * k];
    p.paint(DARK, girder([0, 0, 0.2], [0, 0, length - 0.2], size(0).map((v) => v * 0.62), size(1).map((v) => v * 0.62)));
    const step = (length - from - 0.75) / count;
    for (let i = 0; i < count; i++) {
      const z = from + i * step;
      const [a, b] = [size(z / length), size((z + step) / length)];
      p.paint(YELLOW, girder([0, 0, z], [0, 0, z + step * 0.84], a.map((v) => v * 1.08), b.map((v) => v * 0.94)));
      p.paint(DEEP, girder([0, a[1] * 0.5, z + step * 0.1], [0, a[1] * 0.5 + 0.02, z + step * 0.62], [a[0] * 0.42, 0.3], [a[0] * 0.3, 0.12]));
    }
    for (const s of [-1, 1]) p.paint(STEEL, rod([s * w0 * 0.34, -d0 * 0.6, 0.5], [s * w1 * 0.34, -d1 * 0.62, length - 0.8], 0.055, 6));
    return p;
  }

  function lowerNeck() {
    const p = piece();
    p.paint(DARK, drum(0.55, 1.75, [0, 0, 0], "x", 18));
    vertebrae(p, NECK.lower, [1.05, 1.2], [0.86, 0.95], 5, 0.45);
    p.paint(DARK, rod([0, -0.75, 0.6], [0, -0.85, 2.9], 0.19, 10)).paint(STEEL, rod([0, -0.84, 2.8], [0, -0.55, 4.9], 0.11, 8));
    p.paint(DARK, drum(0.42, 1.3, [0, 0, NECK.lower], "x", 16));
    return p;
  }

  function upperNeck() {
    const p = vertebrae(piece(), NECK.upper, [0.84, 0.92], [0.62, 0.66], 5, 0.75);
    p.paint(DARK, drum(0.36, 1.2, [0, 0, NECK.upper], "x", 16));
    return p;
  }

  function raise(geometry) {
    const at = geometry.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) * (1 + HEAD.taller * clamp(at.getZ(i) - HEAD.from, 0, 1)));
    geometry.computeVertexNormals();
    return geometry;
  }

  function headShape() {
    const p = piece();
    const tip = Math.hypot(BEAK.out, BEAK.down);
    p.paint(DARK, girder([0, 0, -0.3], [0, 0.05, 0.9], [0.6, 0.6], [0.8, 0.8]));
    p.paint(YELLOW, girder([0, 0.16, 0.72], [0, 0.2, 1.35], [0.85, 0.85], [1.08, 1.2]), girder([0, 0.2, 1.35], [0, 0.1, 2.35], [1.08, 1.2], [0.7, 0.66]));
    p.paint(DEEP, girder([0, 0.82, 0.55], [0, 0.6, 2.1], [0.34, 0.24], [0.2, 0.16]));
    p.paint(DARK, girder([0, 0.16, 2.3], [0, 0.03, tip], [0.72, 0.44], [0.1, 0.12]));
    p.paint(STEEL, girder([0, -0.24, 2], [0, -0.06, tip - 0.3], [0.52, 0.3], [0.08, 0.08]));
    for (const s of [-1, 1]) {
      p.paint(BLACK, girder([s * 0.44, 0.36, 1.2], [s * 0.36, 0.3, 2.05], [0.3, 0.5], [0.14, 0.34]));
      p.paint(DARK, rod([s * 0.3, 0.8, 1.1], [s * 0.5, 1.5, -0.6], 0.06, 6), rod([s * 0.5, 1.5, -0.6], [s * 0.54, 1.45, -2], 0.04, 6));
    }
    p.stripes(girder([0, 0.16, 2.42], [0, 0.135, 2.8], [0.73, 0.46], [0.65, 0.41]));
    for (const list of Object.values(p.lists)) for (const geometry of list) raise(geometry);
    return p;
  }

  const eyes = () => bothSides((s) => [girder([s * 0.57, 0.38, 1.34], [s * 0.46, 0.33, 1.9], [0.1, 0.22], [0.08, 0.15], 0.2)].map(raise));

  function jointShape(size) {
    const p = piece();
    p.paint(RED, drum(0.8 * size, 1.9, [0, 0, 0], "x", 20));
    for (const s of [-1, 1]) {
      p.paint(RED, drum(0.96 * size, 0.26, [s * 0.86, 0, 0], "x", 20));
      p.paint(DARK, drum(0.4 * size, 0.12, [s * 1, 0, 0], "x", 12));
      for (let i = 0; i < 6; i++) p.paint(STEEL, drum(0.07, 0.1, [s, Math.cos((i * PI) / 3) * 0.6 * size, Math.sin((i * PI) / 3) * 0.6 * size], "x", 6));
    }
    return p;
  }

  const jointGlow = (size) => bothSides((s) => [new ut.TorusGeometry(0.82 * size, 0.06, 5, 20).rotateY(PI / 2).translate(s, 0, 0)]);

  function hookShape() {
    const p = piece();
    p.paint(STEEL, rod([0, 0.05, 0], [0, -0.16, 0], 0.09, 8));
    p.paint(RED, drum(0.17, 0.2, [0, -0.2, 0], "x", 12));
    return p;
  }

  function cableShape(length) {
    const p = piece();
    p.paint(STEEL, rod([0, 0, 0], [0, -length, 0], 0.035, 6));
    return p;
  }

  function floor() {
    const p = piece();
    p.paint(DARK, block(5.9, 0.08, 2.3, 0, 0.16, 0));
    for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) p.paint(DEEP, block(0.14, 0.12, 2.3, x, 0.07, 0));
    return p;
  }

  function spreader() {
    const p = piece();
    const y = -BOX.drop + 0.16;
    p.paint(YELLOW, girder([-2.9, y, 0], [2.9, y, 0], [0.26, 0.5], [0.26, 0.5], 0.14, UP));
    for (const x of [-2.9, 2.9]) p.paint(DARK, block(0.3, 0.3, 2.3, x, y, 0));
    for (const x of [-2, 2]) for (const z of [-0.2, 0.2]) p.paint(DARK, rod([0, -0.18, 0], [x, y, z], 0.035, 6));
    return p;
  }

  function build() {
    const { mats } = __G;
    const owned = [];
    const keep = (thing) => (owned.push(thing), thing);
    const materials = { paint: mats.get("paint_white", { triplanar: true, vertexColors: true }), stripes: mats.get("hazard_stripes", { triplanar: true }) };
    const light = (hex, power) => keep(mats.emissive(hex, power).clone());

    const node = (parent, name) => {
      const out = new ut.Group();
      out.name = name;
      parent.add(out);
      return out;
    };
    const show = (geometry, material, parent, shadow = true) => {
      const mesh = new ut.Mesh(keep(SLWeld.weldGeometry(ut, geometry)), material);
      mesh.castShadow = mesh.receiveShadow = shadow;
      parent.add(mesh);
      return mesh;
    };
    const put = (made, parent) => {
      for (const [slot, list] of Object.entries(made.lists)) if (list.length) show(Tr(list, false), materials[slot], parent);
      return parent;
    };
    const lit = (list, material, parent) => show(list.length > 1 ? Tr(list, false) : list[0], material, parent, false);

    const group = new ut.Group();
    group.name = "heron";
    const base = put(carriage(), node(group, "heron-carriage"));
    const legs = [-1, 1].map((s) => {
      const side = node(base, "heron-leg");
      side.rotation.y = s > 0 ? 0 : PI;
      return { shank: put(shank(), node(side, "heron-shank")), thigh: put(thigh(), node(side, "heron-thigh")) };
    });
    const hips = put(deck(), node(base, "heron-deck"));
    const turret = node(hips, "heron-turret");
    const torso = put(body(), node(turret, "heron-body"));
    const doors = [-1, 1].map((s) => {
      const leaf = put(door(s), node(turret, "heron-door"));
      leaf.position.set(s * DOOR.x, 0, DOOR.z);
      return leaf;
    });
    const core = lit([new ut.IcosahedronGeometry(CORE.radius, 2)], light(0xff2e04, 3), turret);
    core.name = "heron-core";
    core.position.set(0, CORE.y, CORE.z);

    const lower = put(lowerNeck(), node(turret, "heron-neck"));
    lower.position.set(0, NECK.y, NECK.z);
    const upper = put(upperNeck(), node(turret, "heron-neck"));
    const head = put(headShape(), node(turret, "heron-head"));
    lit(eyes(), light(0xff0a02, 2.4), head);
    const joints = [1, 0.88].map((size) => {
      const joint = put(jointShape(size), node(turret, "heron-joint"));
      lit(jointGlow(size), light(0xff0a04, 2.4), joint);
      return joint;
    });
    const hook = put(hookShape(), node(turret, "heron-hook"));
    const container = node(hook, "heron-container");
    const box = A_(__G, BOX.name, { color: BOX.color, seed: BOX.seed, wear: BOX.wear });
    box.position.y = -BOX.drop - BOX.height;
    container.add(put(floor(), box));
    const frame = put(spreader(), node(hook, "heron-spreader"));

    const CABLE = { parts: 5, length: 0.55 };
    const cable = [];
    for (let i = 0; i < CABLE.parts; i++) {
      const link = put(cableShape(CABLE.length), node(cable[i - 1] || hook, "heron-cable"));
      if (i) link.position.y = -CABLE.length;
      cable.push(link);
    }
    cable[0].visible = false;

    const state = { rail: 0, yaw: 0, reach: 9, lift: 9, sink: 0, open: 0, held: false, dig: false, swing: 0, buckle: 0, step: Infinity, shown: 9, behind: 0 };
    const solids = SLFulmar.BLOCKS.filter((b) => SOLID.includes(b.kind)).map((b) => ({ ...b, top: (b.y || 0) + b.h + (b.kind === "hall" ? HALL_RIDGE : 0) }));
    const rooms = SLFulmar.ROOMS.filter((r) => r.kind === "hall").map((r) => ({ ...r, top: r.h + HALL_RIDGE }));
    const near = [...rooms, ...solids.filter((b) => b.kind !== "hall")];

    const elbow = { z: 0, y: 0 };
    const wrist = { z: 0, y: 0 };
    function bend(reach, lift, hipY) {
      const fromY = hipY + NECK.y;
      let dz = reach - BEAK.out - NECK.z;
      let dy = lift + BEAK.down - fromY;
      const far = Math.hypot(dz, dy);
      const d = clamp(far, NECK.lower - NECK.upper + 0.3, NECK.lower + NECK.upper - 0.05);
      dz /= far;
      dy /= far;
      const a = (NECK.lower ** 2 + d * d - NECK.upper ** 2) / (2 * d);
      const h = Math.sqrt(Math.max(0, NECK.lower ** 2 - a * a));
      elbow.z = NECK.z + dz * a - dy * h;
      elbow.y = fromY + dy * a + dz * h;
      wrist.z = NECK.z + dz * d;
      wrist.y = fromY + dy * d;
    }

    function tooLow(x, y, z, gap) {
      const share = clamp((KEEP_OFF.gap - gap) / (KEEP_OFF.gap - KEEP_OFF.tip), 0, 1);
      const above = state.held ? KEEP_OFF.held : KEEP_OFF.above + (KEEP_OFF.overTip - KEEP_OFF.above) * share;
      const slope = state.dig ? KEEP_OFF.dug : KEEP_OFF.slope + (KEEP_OFF.tipSlope - KEEP_OFF.slope) * share;
      for (let i = 0; i < near.length; i++) {
        const b = near[i];
        if (b.top + above <= y) continue;
        const away = Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2 - gap), Math.max(0, Math.abs(z - b.z) - b.d / 2 - gap));
        if (b.top + above - slope * away > y) return true;
      }
      return false;
    }

    function lineTooLow(sin, cos, z0, y0, z1, y1, from, to) {
      const { x, y, z } = group.position;
      for (let k = 0; k <= 8; k++) {
        const r = z0 + ((z1 - z0) * k) / 8;
        if (tooLow(x + state.rail + sin * r, y + y0 + ((y1 - y0) * k) / 8, z + cos * r, from + ((to - from) * k) / 8)) return true;
      }
      return false;
    }

    function blocked(reach, lift, hipY) {
      bend(reach, lift, hipY);
      const sin = Math.sin(state.yaw);
      const cos = Math.cos(state.yaw);
      const tipZ = wrist.z + BEAK.out;
      const tipY = wrist.y - BEAK.down;
      const gap = state.held ? KEEP_OFF.held : KEEP_OFF.gap;
      if (lineTooLow(sin, cos, elbow.z, elbow.y, wrist.z, wrist.y, gap, gap) || lineTooLow(sin, cos, wrist.z, wrist.y, tipZ, tipY, gap, state.held ? gap : KEEP_OFF.tip)) return true;
      if (!state.held) return false;
      const { x, y, z } = group.position;
      for (let k = -2; k <= 2; k++) {
        const s = (k * BOX.half) / 2;
        if (tooLow(x + state.rail + sin * tipZ + cos * s, y + tipY - BOX.drop - BOX.height, z + cos * tipZ - sin * s, gap)) return true;
      }
      return false;
    }

    function safeLift(reach, lift, hipY) {
      if (!blocked(reach, lift, hipY)) return lift;
      let low = lift;
      let high = LIFT.max + 1.5;
      for (let i = 0; i < 9; i++) {
        const mid = (low + high) / 2;
        if (blocked(reach, mid, hipY)) low = mid;
        else high = mid;
      }
      return high;
    }

    function liftAt(turn, reach, lift) {
      const was = state.yaw;
      state.yaw = turn;
      const found = safeLift(reach, clamp(lift, LIFT.min, LIFT.max), HIP.y - SINK * state.sink);
      state.yaw = was;
      return found;
    }

    function fits(rail, turn, reach) {
      const was = { ...state };
      Object.assign(state, { rail, yaw: turn, held: true, dig: true });
      const clear = !blocked(reach, LIFT.dig, HIP.y - SINK * state.sink);
      Object.assign(state, was);
      return clear;
    }

    function aim(part, z0, y0, z1, y1) {
      part.position.set(0, y0, z0);
      part.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
    }

    function place() {
      const { rail, yaw, sink, open, held, swing, buckle } = state;
      const hipY = HIP.y - SINK * sink - BUCKLE.drop * buckle;
      const roll = BUCKLE.roll * buckle;
      base.position.x = rail;
      hips.position.y = hipY;
      hips.rotation.x = roll;
      turret.rotation.y = yaw;

      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];
        const hipZ = HIP.z * Math.cos(roll);
        const top = hipY - (i ? 1 : -1) * HIP.z * Math.sin(roll);
        const out = hipZ - GAUGE;
        const up = top - ANKLE;
        const d = Math.hypot(out, up);
        const a = (SHANK ** 2 + d * d - THIGH ** 2) / (2 * d);
        const h = Math.sqrt(Math.max(0, SHANK ** 2 - a * a));
        const kneeZ = GAUGE + (out * a + up * h) / d;
        const kneeY = ANKLE + (up * a - out * h) / d;
        leg.shank.position.set(0, ANKLE, GAUGE);
        leg.shank.rotation.x = Math.atan2(kneeZ - GAUGE, kneeY - ANKLE);
        leg.thigh.position.set(0, kneeY, kneeZ);
        leg.thigh.rotation.x = Math.atan2(hipZ - kneeZ, top - kneeY);
      }
      doors[0].rotation.y = -DOOR.open * open;
      doors[1].rotation.y = DOOR.open * open;

      const reach = clamp(state.reach, held ? REACH.held : REACH.min, REACH.max);
      const safe = safeLift(reach, clamp(state.lift, held ? (state.dig ? LIFT.dig : LIFT.held) : LIFT.min, LIFT.max), hipY);
      state.shown = clamp(safe, state.shown - state.step, state.shown + state.step);
      state.behind = safe - state.shown;
      const lift = state.shown + Math.cos(yaw) * reach * Math.sin(roll);
      bend(reach, lift, hipY);
      const elbowY = elbow.y - hipY;
      const wristY = wrist.y - hipY;
      const tipZ = wrist.z + BEAK.out;
      const tipY = wristY - BEAK.down;
      aim(lower, NECK.z, NECK.y, elbow.z, elbowY);
      aim(upper, elbow.z, elbowY, wrist.z, wristY);
      aim(head, wrist.z, wristY, tipZ, tipY);
      joints[0].position.copy(upper.position);
      joints[1].position.copy(head.position);
      joints[0].rotation.x = lower.rotation.x;
      joints[1].rotation.x = upper.rotation.x;
      hook.position.set(0, tipY, tipZ);
      hook.rotation.x = -swing;
      container.visible = frame.visible = held;
    }

    function pose({ rail = state.rail, turn = state.yaw, reach = state.reach, lift = state.lift, sink = state.sink, open = state.open, held = state.held, dig = state.dig, swing = state.swing, buckle = state.buckle, step = Infinity }) {
      state.rail = clamp(rail, -TRAVEL, TRAVEL);
      state.yaw = turn;
      state.reach = reach;
      state.lift = lift;
      state.sink = clamp(sink, 0, 1);
      state.open = clamp(open, 0, 1);
      state.held = !!held;
      state.dig = !!dig;
      state.swing = swing;
      state.buckle = clamp(buckle, 0, 1.1);
      state.step = step;
      place();
    }
    place();

    function whip(time, force) {
      cable[0].visible = force > 0;
      cable.forEach((link, i) => {
        link.rotation.x = Math.sin(time * 15 - i * 1.2) * force * (0.5 + i * 0.12);
        link.rotation.z = Math.cos(time * 11 - i * 0.9) * force * 0.4;
      });
    }

    const SCORCHED = 0.3;
    const glowing = owned.filter((thing) => thing.isMaterial);

    function scorch() {
      for (const material of glowing) {
        material.color.setScalar(0);
        material.emissive && material.emissive.setScalar(0);
      }
      const done = new Set();
      group.traverse((o) => {
        const color = o.isMesh && owned.includes(o.geometry) && o.geometry.attributes.color;
        if (!color || done.has(color)) return;
        done.add(color);
        for (let i = 0; i < color.array.length; i++) color.array[i] *= SCORCHED;
        color.needsUpdate = true;
      });
    }

    function bulk() {
      const out = [];
      const row = (part, from, to, wide, tall = wide) => {
        const [a, b] = [V(...from), V(...to)];
        const count = Math.max(1, Math.ceil(a.distanceTo(b) / (wide * 1.8)));
        for (let i = 0; i <= count; i++) out.push({ at: part.localToWorld(a.clone().lerp(b, i / count)), wide, tall });
      };
      group.updateMatrixWorld(true);
      row(turret, [0, 1.6, -4.6], [0, 1.7, -3.4], 0.5);
      row(turret, [0, 2, -3], [0, 2, -1.6], 0.85);
      for (const side of [-0.65, 0.65]) row(turret, [side, 2.35, -0.6], [side, 2.35, 3], 0.7, 1.35);
      for (const side of [-1.15, 1.15]) row(turret, [side, 2.1, 0.6], [side, 1.9, -3.4], 0.45, 0.95);
      for (const leaf of doors) {
        row(leaf, [0, 2.02, 0], [0, 2.02, 1.6], 0.3, 1);
        row(leaf, [0, 2.02, 1.8], [-Math.sign(leaf.position.x) * 1.5, 2.02, 2.6], 0.3, 1);
      }
      for (const { shank, thigh } of legs)
        for (const x of [-HIP.x, HIP.x]) {
          row(shank, [x, 0.2, 0], [x, SHANK, 0], 0.36);
          row(thigh, [x, 0.2, 0], [x, THIGH, 0], 0.42);
        }
      row(lower, [0, 0, 0.4], [0, 0, NECK.lower - 0.4], 0.45);
      row(upper, [0, 0, 0], [0, 0, NECK.upper], 0.38);
      row(head, [0, 0.2, 0.2], [0, 0.2, 2.4], 0.42);
      row(head, [0, 0.05, 2.8], [0, 0, Math.hypot(BEAK.out, BEAK.down) - 0.2], 0.2);
      return out;
    }

    let disposed = false;
    return {
      group,
      legs,
      deck: hips,
      turret,
      joints,
      core,
      hook,
      container,
      pose,
      behind: () => state.behind,
      liftAt,
      fits,
      rail: (rail) => pose({ rail }),
      turn: (turn) => pose({ turn }),
      arm: (reach, lift) => pose({ reach, lift }),
      sink: (sink) => pose({ sink }),
      open: (open) => pose({ open }),
      grab: (held) => pose({ held }),
      hasJoint: (i) => joints[i].visible,
      whip,
      scorch,
      bulk,
      loseJoint: (i) => void (joints[i].visible = false),
      dispose() {
        if (disposed) return;
        disposed = true;
        owned.forEach((thing) => thing.dispose());
      },
    };
  }

  return { build, TRAVEL, REACH, LIFT, CONTAINER };
})();
