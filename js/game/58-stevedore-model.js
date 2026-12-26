const SLStevedoreModel = (() => {
  const ANKLE = 0.08;
  const THIGH = 0.43;
  const SHIN = 0.4;
  const UPPER = 0.29;
  const HAND = 0.33;
  const HIP = { x: 0.1, y: -0.04 };
  const SHOULDER = { x: 0.205, y: 0.4 };
  const STAND = 0.925;
  const SQUAT = 0.34;
  const TOE = 0.17;
  const HEEL = -0.08;
  const EYES = { y: 0.118, z: 0.1 };
  const SLOTS = ["body", "cloth", "gun", "face"];
  const SIDES = ["L", "R"].map((side, i) => ({ side, s: i ? -1 : 1, foot: i, upper: `arm${side}`, fore: `fore${side}`, thigh: `leg${side}`, shin: `shin${side}`, sole: `foot${side}` }));

  const SPEC = {
    raise: 0.18,
    punch: 0.75,
    swing: { slow: 0.46, perSpeed: 0.085, min: 0.18, max: 0.42, both: 0.12 },
    lift: { base: 0.07, perSpeed: 0.02 },
    settle: 0.05,
    jump: 0.8,
    step: 0.45,
    sink: 0.45,
    tiptoe: 0.65,
  };

  const PAINT = {
    lime: [1.25, 2, 0.04],
    orange: [2.1, 0.5, 0.03],
    tape: [1.9, 1.9, 1.85],
    cloth: [0.085, 0.11, 0.17],
    dark: [0.06, 0.065, 0.075],
    black: [0.018, 0.019, 0.022],
    steel: [0.62, 0.63, 0.65],
    boot: [0.07, 0.05, 0.035],
    glove: [0.13, 0.11, 0.09],
    yellow: [2, 1.15, 0.05],
    blue: [0.12, 0.42, 1.5],
    white: [1.9, 1.9, 1.85],
    amber: [2, 0.8, 0.03],
    charge: [1.7, 0.3, 0.004],
    metal: [1, 1, 1],
    bright: [2.2, 2.2, 2.3],
  };

  const CLOTH = { paints: ["cloth", "lime", "orange", "glove"], brighter: [25, 23.5, 20.7] };

  const ROLES = {
    rifleman: { scale: 1, vest: "lime", helmet: "yellow", twoHands: true, gun: rifle },
    mechanic: { scale: 1, vest: "orange", helmet: "blue", twoHands: false, gun: wrench, extra: toolBelt },
    foreman: { scale: 2.05 / 1.85, vest: "orange", helmet: "white", twoHands: true, gun: heavyGun, extra: battery, wide: 1.3, deep: 1.15, shoulder: 0.265, armoured: true },
  };

  const MOODS = {
    patrol: [0xffffff, 3],
    search: [0xff5a00, 1.5],
    fight: [0xff0400, 1.6],
    repaired: [0xffc400, 1.7],
  };

  const { PI } = Math;
  const V = (x = 0, y = 0, z = 0) => new ut.Vector3(x, y, z);
  const Q = () => new ut.Quaternion();
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const smooth = (v) => {
    const t = clamp(v, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function put(geometry, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) {
    return geometry.applyMatrix4(new ut.Matrix4().compose(V(x, y, z), Q().setFromEuler(new ut.Euler(rx, ry, rz)), V(sx, sy, sz)));
  }
  function box(w, h, d, bevel = 0.008) {
    if (bevel < 0.007) return new ut.BoxGeometry(w, h, d);
    const half = [w / 2, h / 2, d / 2];
    const corner = (signs, face) => signs.map((s, axis) => s * (half[axis] - (axis === face ? 0 : bevel)));
    const corners = [];
    const signs = [-1, 1];
    const out = [];
    const flat = (points) => {
      const [a, b, c, e] = points.map((p) => V(...p));
      const outward = b.clone().sub(a).cross(c.clone().sub(a)).dot(a) > 0;
      const list = outward ? [a, b, c, ...(e ? [a, c, e] : [])] : [a, c, b, ...(e ? [a, e, c] : [])];
      list.forEach((p) => out.push(p.x, p.y, p.z));
    };
    for (const x of signs) for (const y of signs) for (const z of signs) corners.push([x, y, z]);
    for (const c of corners) flat([0, 1, 2].map((face) => corner(c, face)));
    for (let face = 0; face < 3; face++) {
      const [i, j] = [0, 1, 2].filter((axis) => axis !== face);
      const at = (values) => values.reduce((c, [axis, v]) => ((c[axis] = v), c), [0, 0, 0]);
      for (const s of signs) flat([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => corner(at([[face, s], [i, a], [j, b]]), face)));
      for (const a of signs)
        for (const b of signs) flat([[-1, i], [1, i], [1, j], [-1, j]].map(([s, side]) => corner(at([[face, s], [i, a], [j, b]]), side)));
    }
    const geometry = new ut.BufferGeometry();
    geometry.setAttribute("position", new ut.Float32BufferAttribute(out, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const tube = (r0, r1, length, sides = 12) => new ut.CylinderGeometry(r0, r1, length, sides);
  const limb = (r, length, sides = 10) => new ut.CapsuleGeometry(r, length, 2, sides);
  const turned = (points, sides = 16) => new ut.LatheGeometry([...points].sort((a, b) => a[1] - b[1]).map(([r, y]) => new ut.Vector2(r, y)), sides);
  const ALONG_X = [0, 0, PI / 2];
  const ALONG_Z = [PI / 2, 0, 0];

  function skeleton() {
    const rig = new Oh();
    rig.bone("hips", null, 0, STAND, 0);
    rig.bone("chest", "hips", 0, 0.12, 0);
    rig.bone("head", "chest", 0, 0.5, 0);
    for (const [side, s] of [["L", 1], ["R", -1]]) {
      rig.bone(`arm${side}`, "chest", s * SHOULDER.x, SHOULDER.y, 0);
      rig.bone(`fore${side}`, `arm${side}`, 0, -UPPER, 0);
      rig.bone(`leg${side}`, "hips", s * HIP.x, HIP.y, 0);
      rig.bone(`shin${side}`, `leg${side}`, 0, -THIGH, 0);
      rig.bone(`foot${side}`, `shin${side}`, 0, -SHIN, 0);
    }
    rig.bone("gun", "chest", 0, 0, 0);
    return rig;
  }

  function visor(radius, height, half) {
    const out = new ut.CylinderGeometry(radius, radius, height, 14, 1, true, -half, half * 2);
    return out.applyMatrix4(new ut.Matrix4().makeScale(1, 1, 1.02));
  }

  function head(add, helmet) {
    add("head", tube(0.056, 0.066, 0.13, 12), "dark", [0, 0.01, -0.012]);
    for (const s of [-1, 1]) add("head", tube(0.009, 0.009, 0.13, 6), "steel", [s * 0.045, 0.01, 0.05], [0.12, 0, s * 0.1]);
    add("head", new ut.SphereGeometry(1, 14, 9), "cloth", [0, 0.125, -0.022], [0, 0, 0], [0.088, 0.112, 0.105]);
    add("head", box(0.146, 0.17, 0.1, 0.02), "dark", [0, 0.115, 0.035]);
    add("head", box(0.156, 0.19, 0.022, 0.008), "steel", [0, 0.105, 0.088]);
    add("head", box(0.136, 0.17, 0.014, 0.005), "black", [0, 0.105, 0.098]);
    add("head", visor(0.119, 0.136, 1.36), "black", [0, EYES.y - 0.006, 0]);
    for (const s of [-1, 1]) {
      add("head", put(tube(0.042, 0.042, 0.03, 12), [0, 0, 0], ALONG_X), "dark", [s * 0.088, 0.125, -0.005]);
      add("head", put(tube(0.03, 0.03, 0.036, 10), [0, 0, 0], ALONG_X), helmet, [s * 0.09, 0.125, -0.005]);
    }
    const dome = new ut.SphereGeometry(1, 18, 6, 0, PI * 2, 0, PI / 2);
    add("head", dome, helmet, [0, 0.182, -0.008], [0, 0, 0], [0.118, 0.123, 0.145]);
    add("head", tube(1, 1, 0.012, 18), helmet, [0, 0.184, 0.004], [0, 0, 0], [0.126, 1, 0.16]);
    add("head", box(0.15, 0.01, 0.06, 0.004), helmet, [0, 0.182, 0.15], [0.14, 0, 0]);
    add("head", put(new ut.TorusGeometry(1, 0.07, 5, 16, PI), [0, 0, 0], [0, PI / 2, 0]), helmet, [0, 0.184, -0.008], [0, 0, 0], [0.12, 0.112, 0.138]);
    return put(visor(0.124, 0.106, 1.3), [0, EYES.y - 0.01, 0]);
  }

  const VEST = [[0.163, -0.04], [0.166, 0.03], [0.182, 0.15], [0.201, 0.28], [0.197, 0.37], [0.15, 0.442], [0.09, 0.468]];

  function strap(middle, wide, deep) {
    const heights = [0.17, 0.24, 0.31, 0.37, 0.405, 0.435, 0.455];
    const radius = (y) => {
      const i = VEST.findIndex(([, top]) => top >= y);
      const [[r0, y0], [r1, y1]] = [VEST[i - 1], VEST[i]];
      return mix(r0, r1, (y - y0) / (y1 - y0));
    };
    const row = (y, front) =>
      [-1, 1].map((edge) => {
        const x = middle + edge * 0.02;
        const r = radius(y) + 0.007;
        return V(x * wide, y + 0.004, front * 0.68 * deep * Math.sqrt(Math.max(0.0002, r * r - x * x)));
      });
    const rows = [...heights.map((y) => row(y, 1)), ...heights.reverse().map((y) => row(y, -1))];
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const [[a, b], [c, d]] = [rows[i - 1], rows[i]];
      for (const p of [a, b, d, a, d, c]) out.push(p.x, p.y, p.z);
    }
    const geometry = new ut.BufferGeometry();
    geometry.setAttribute("position", new ut.Float32BufferAttribute(out, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function torso(add, { vest, wide = 1, deep = 1, armoured }) {
    const flat = [wide, 1, 0.68 * deep];
    add("hips", turned([[0.001, -0.12], [0.11, -0.1], [0.158, -0.03], [0.155, 0.05], [0.146, 0.1]]), "cloth", [0, 0, 0], [0, 0, 0], [1, 1, 0.72]);
    add("hips", tube(0.156, 0.16, 0.04, 16), "black", [0, 0.055, 0], [0, 0, 0], [1, 1, 0.74]);
    add("hips", box(0.05, 0.04, 0.012, 0.004), "steel", [0, 0.055, 0.118]);
    add("chest", turned([[0.135, -0.07], [0.142, 0], [0.165, 0.14], [0.185, 0.28], [0.182, 0.37], [0.14, 0.43], [0.065, 0.47], [0.05, 0.49]]), "cloth", [0, 0, 0], [0, 0, 0], flat);
    add("chest", turned(VEST), vest, [0, 0, 0], [0, 0, 0], flat);
    for (const [r, y] of [[0.176, 0.05], [0.19, 0.16]]) add("chest", tube(r + 0.006, r, 0.045, 16), "tape", [0, y, 0], [0, 0, 0], flat);
    for (const s of [-1, 1]) add("chest", strap(s * 0.1, wide, deep), "tape");
    if (armoured) return chestPlate(add);
    add("chest", box(0.1, 0.4, 0.03, 0.008), "dark", [0, 0.18, 0.126], [-0.05, 0, 0]);
    for (let i = 0; i < 6; i++) add("chest", box(0.084, 0.016, 0.02, 0.004), "steel", [0, 0.03 + i * 0.055, 0.137], [-0.05, 0, 0]);
    add("chest", put(tube(0.026, 0.026, 0.02, 10), [0, 0, 0], ALONG_Z), "steel", [0, 0.37, 0.12]);
    add("chest", tube(0.068, 0.092, 0.075, 14), "cloth", [0, 0.482, -0.006]);
  }

  function chestPlate(add) {
    add("chest", box(0.27, 0.19, 0.07, 0.02), "steel", [0, 0.28, 0.158]);
    add("chest", box(0.22, 0.014, 0.008, 0), "black", [0, 0.27, 0.196]);
    add("chest", box(0.17, 0.07, 0.045, 0), "steel", [0, 0.11, 0.15]);
    for (const s of [-1, 1]) for (const y of [0.22, 0.34]) add("chest", box(0.028, 0.028, 0.012, 0), "black", [s * 0.105, y, 0.196]);
    add("chest", tube(0.112, 0.145, 0.1, 14), "steel", [0, 0.485, -0.012]);
  }

  function arm(add, side, { shoulder = SHOULDER.x, armoured }) {
    const [upper, fore] = [`arm${side}`, `fore${side}`];
    const s = side === "L" ? 1 : -1;
    const [pad, plate] = armoured ? [[0.15, 0.055, 0.2], [0.042, 0.18, 0.17]] : [[0.12, 0.03, 0.15], [0.026, 0.15, 0.14]];
    add("chest", box(...pad, 0.01), "white", [s * (0.208 + shoulder - SHOULDER.x), 0.468, 0], [0, 0, -s * 0.3]);
    add(upper, put(tube(0.05, 0.05, 0.09, 8), [0, 0, 0], ALONG_X), "steel", [s * 0.012, 0, 0]);
    add(upper, box(...plate, 0.01), "white", [s * 0.072, -0.03, 0], [0, 0, s * 0.1]);
    add(upper, limb(0.05, 0.15), "cloth", [s * 0.004, -0.12, 0]);
    add(upper, tube(0.053, 0.055, 0.03, 10), "tape", [s * 0.004, -0.15, 0]);
    add(upper, tube(0.026, 0.026, 0.07, 8), "steel", [0, -0.255, 0]);
    add(fore, put(tube(0.041, 0.041, 0.075, 12), [0, 0, 0], ALONG_X), "steel");
    add(fore, put(tube(0.024, 0.024, 0.085, 8), [0, 0, 0], ALONG_X), "black");
    add(fore, tube(0.027, 0.022, 0.2, 8), "steel", [0, -0.13, 0]);
    add(fore, box(0.062, 0.15, 0.05, 0.014), "white", [0, -0.125, 0.018]);
    add(fore, tube(0.011, 0.011, 0.18, 6), "bright", [0, -0.12, -0.034]);
    add(fore, tube(0.034, 0.031, 0.035, 10), "black", [0, -0.235, 0]);
    add(fore, box(0.046, 0.085, 0.074, 0.014), "glove", [0, -0.29, 0]);
    add(fore, box(0.05, 0.05, 0.056, 0.012), "glove", [-s * 0.012, -0.345, 0.006]);
    add(fore, box(0.026, 0.058, 0.024, 0.008), "glove", [-s * 0.022, -0.3, 0.046], [-0.5, 0, 0]);
  }

  function leg(add, side) {
    const [thigh, shin, foot] = [`leg${side}`, `shin${side}`, `foot${side}`];
    add(thigh, turned([[0.001, 0.09], [0.06, 0.07], [0.092, 0], [0.09, -0.1], [0.074, -0.26], [0.066, -0.37], [0.001, -0.39]], 12), "cloth");
    add(shin, put(tube(0.052, 0.052, 0.112, 14), [0, 0, 0], ALONG_X), "steel");
    add(shin, put(tube(0.03, 0.03, 0.122, 8), [0, 0, 0], ALONG_X), "black");
    add(shin, turned([[0.001, -0.04], [0.058, -0.05], [0.067, -0.14], [0.062, -0.26], [0.058, -0.34]], 12), "cloth");
    add(shin, box(0.085, 0.2, 0.03, 0.01), "steel", [0, -0.16, 0.055]);
    add(shin, tube(0.071, 0.069, 0.032, 12), "tape", [0, -0.275, 0]);
    add(shin, tube(0.056, 0.06, 0.1, 12), "boot", [0, -0.355, 0]);
    add(foot, box(0.1, 0.075, 0.15, 0.022), "boot", [0, -0.03, 0]);
    add(foot, box(0.104, 0.056, 0.15, 0.02), "boot", [0, -0.042, 0.1]);
    add(foot, box(0.108, 0.018, 0.265, 0.005), "black", [0, -0.071, 0.045]);
  }

  function toolBelt(add) {
    for (const s of [-1, 1]) {
      add("hips", box(0.05, 0.12, 0.1, 0.012), "boot", [s * 0.172, 0, 0.01]);
      add("hips", tube(0.012, 0.012, 0.16, 6), "steel", [s * 0.18, 0.05, 0.02], [0.1, 0, 0]);
    }
    add("hips", box(0.13, 0.1, 0.05, 0.012), "boot", [0, 0.01, -0.135]);
    add("hips", box(0.024, 0.14, 0.02, 0.005), "yellow", [0.03, 0.06, -0.145]);
  }

  function battery(add, glow) {
    add("chest", box(0.34, 0.42, 0.13, 0.02), "dark", [0, 0.19, -0.24]);
    for (const y of [0.01, 0.19, 0.37]) add("chest", box(0.36, 0.045, 0.15, 0.01), "amber", [0, y, -0.24]);
    for (const s of [-1, 1]) {
      add("chest", box(0.03, 0.44, 0.15, 0.008), "steel", [s * 0.165, 0.19, -0.24]);
      add("chest", tube(0.026, 0.026, 0.05, 10), "steel", [s * 0.09, 0.42, -0.24]);
      add("chest", new ut.TorusGeometry(0.075, 0.014, 5, 10, PI), "black", [s * 0.13, 0.42, -0.16], [0, PI / 2, 0]);
      add("chest", box(0.15, 0.045, 0.19, 0.014), "white", [s * 0.27, 0.49, 0], [0, 0, -s * 0.3]);
      for (const y of [0.1, 0.28]) glow.push(["chest", put(box(0.11, 0.034, 0.006, 0.002), [s * 0.075, y, -0.318]), PAINT.charge]);
    }
  }

  function rifle(add) {
    const y = 0.065;
    add(box(0.034, 0.1, 0.045, 0.01), "black", [0, -0.01, -0.004], [0.25, 0, 0]);
    add(box(0.05, 0.07, 0.32, 0.01), "metal", [0, y, 0.06]);
    add(box(0.044, 0.085, 0.15, 0.014), "black", [0, y - 0.008, -0.165]);
    add(box(0.034, 0.13, 0.055, 0.008), "metal", [0, -0.02, 0.105], [-0.18, 0, 0]);
    add(box(0.056, 0.056, 0.17, 0.01), "black", [0, y - 0.004, 0.29]);
    add(tube(0.013, 0.013, 0.2, 10), "bright", [0, y, 0.45], ALONG_Z);
    add(tube(0.02, 0.02, 0.07, 10), "metal", [0, y, 0.545], ALONG_Z);
    add(box(0.024, 0.04, 0.1, 0.006), "black", [0, y + 0.055, 0.04]);
    add(box(0.03, 0.036, 0.08, 0.006), "metal", [0, y + 0.09, 0.03]);
    add(box(0.053, 0.016, 0.12, 0.004), "yellow", [0, y + 0.012, 0.1]);
    return { tip: [0, y, 0.58], stock: 0.25, support: [0, 0.03, 0.27] };
  }

  function heavyGun(add) {
    const y = 0.07;
    add(box(0.04, 0.1, 0.05, 0.01), "black", [0, -0.01, -0.004], [0.25, 0, 0]);
    add(box(0.09, 0.11, 0.36, 0.014), "metal", [0, y, 0.08]);
    add(box(0.06, 0.1, 0.15, 0.014), "black", [0, y - 0.01, -0.165]);
    add(tube(0.085, 0.085, 0.09, 16), "metal", [0, -0.04, 0.13], ALONG_X);
    add(tube(0.05, 0.05, 0.1, 12), "amber", [0, -0.04, 0.13], ALONG_X);
    add(tube(0.045, 0.045, 0.2, 12), "black", [0, y, 0.35], ALONG_Z);
    for (let i = 0; i < 4; i++) add(tube(0.052, 0.052, 0.014, 12), "metal", [0, y, 0.28 + i * 0.045], ALONG_Z);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3 + PI / 2;
      add(tube(0.013, 0.013, 0.3, 8), "bright", [Math.cos(a) * 0.024, y + Math.sin(a) * 0.024, 0.57], ALONG_Z);
    }
    add(tube(0.05, 0.05, 0.04, 12), "metal", [0, y, 0.7], ALONG_Z);
    add(box(0.03, 0.03, 0.16, 0.006), "black", [0, y + 0.085, 0.08]);
    return { tip: [0, y, 0.72], stock: 0.25, support: [0, 0.03, 0.25] };
  }

  function wrench(add) {
    const y = 0.06;
    add(box(0.038, 0.12, 0.045, 0.012), "black", [0, -0.005, 0]);
    add(box(0.06, 0.035, 0.09, 0.01), "yellow", [0, -0.075, 0.005]);
    add(tube(0.042, 0.042, 0.15, 14), "metal", [0, y, 0.02], ALONG_Z);
    add(tube(0.045, 0.045, 0.03, 14), "yellow", [0, y, -0.03], ALONG_Z);
    add(tube(0.026, 0.04, 0.05, 12), "metal", [0, y, 0.12], ALONG_Z);
    add(tube(0.012, 0.012, 0.09, 8), "bright", [0, y, 0.18], ALONG_Z);
    add(tube(0.024, 0.024, 0.05, 6), "metal", [0, y, 0.235], ALONG_Z);
    return { tip: [0, y, 0.26], stock: 0.25, support: [0, 0.03, 0.12] };
  }

  const models = new Map();
  let users = 0;

  function modelOf(name) {
    if (models.has(name)) return models.get(name);
    const role = ROLES[name];
    const rig = skeleton();
    const add = (bone, geometry, paint, ...where) => {
      const cloth = CLOTH.paints.includes(paint);
      rig.add(cloth ? "cloth" : "body", bone, put(geometry, ...where), cloth ? PAINT[paint].map((v, i) => v * CLOTH.brighter[i]) : PAINT[paint]);
    };
    const glow = [["head", head(add, role.helmet)]];
    torso(add, role);
    for (const side of ["L", "R"]) {
      arm(add, side, role);
      leg(add, side);
    }
    role.extra && role.extra(add, glow);
    const gun = role.gun((geometry, paint, ...where) => rig.add("gun", "gun", put(geometry, ...where), PAINT[paint]));
    for (const [bone, geometry, color = [1, 1, 1]] of glow) rig.add("face", bone, geometry, color, false);
    const model = { ...rig.build(SLOTS), gun };
    models.set(name, model);
    return model;
  }

  const ZONES = [
    ["weak", "head", [0, 0.14, 0], null, 0.17],
    ["body", "chest", [0, 0.33, 0], [0, 0, 0], 0.2],
    ["body", "hips", [0, 0.02, 0], null, 0.18],
    ["body", "armL", [0, 0, 0], [0, -UPPER, 0], 0.08],
    ["body", "foreL", [0, 0, 0], [0, -HAND, 0], 0.08],
    ["arm", "armR", [0, 0, 0], [0, -UPPER, 0], 0.08],
    ["arm", "foreR", [0, 0, 0], [0, -HAND, 0], 0.08],
    ...["L", "R"].flatMap((side) => [
      ["leg", `leg${side}`, [0, 0, 0], [0, -THIGH, 0], 0.11],
      ["leg", `shin${side}`, [0, 0, 0], [0, -SHIN, 0], 0.09],
      ["leg", `foot${side}`, [0, -0.02, 0.03], null, 0.12],
    ]),
  ];
  const BROAD_CHEST = ["body", "chest", [0.08, 0.33, 0], [-0.08, 0.33, 0], 0.2];
  const BATTERY = ["battery", "chest", [0, 0.27, -0.24], [0, 0.11, -0.24], 0.17];

  const LYING = {
    hips: [-PI / 2, 0, 0],
    chest: [0.06, 0, 0.08],
    head: [0.1, 0, 0.35],
    armL: [0.12, 0, 0.95],
    foreL: [-0.25, 0, 0.3],
    armR: [0.12, 0, -0.6],
    foreR: [-0.2, 0, -0.3],
    legL: [0.12, 0, 0.16],
    shinL: [0.03, 0, 0],
    footL: [0.6, 0.35, 0],
    legR: [-0.55, 0, -0.12],
    shinR: [1.2, 0, 0],
    footR: [0.1, -0.2, 0],
    gun: [-PI / 2, 0.3, PI / 2],
  };
  const LYING_ON_BATTERY = {
    ...LYING,
    chest: [0.02, 0, 0.05],
    head: [-0.12, 0, 0.35],
    legL: [0.3, 0, 0.16],
    shinL: [0.08, 0, 0],
    legR: [-0.3, 0, -0.12],
    armL: [0.4, 0, 0.95],
    armR: [0.4, 0, -0.6],
  };
  const GUN_LYING = V(-0.5, 0.05, -0.04);
  const LEGS = SIDES.flatMap(({ thigh, shin, sole }) => [thigh, shin, sole]);
  const [lying, lyingOnBattery] = [[LYING, 0.155], [LYING_ON_BATTERY, 0.29]].map(([pose, height]) => {
    const turns = Object.entries(pose).map(([name, angles]) => [name, Q().setFromEuler(new ut.Euler(...angles))]);
    const named = Object.fromEntries(turns);
    const hips = V(0, height, 0.1);
    const feet = SIDES.map(({ s, thigh, shin, sole }) => {
      const q = named.hips.clone().multiply(named[thigh]);
      const p = V(s * HIP.x, HIP.y, 0).applyQuaternion(named.hips).add(hips);
      p.add(V(0, -THIGH, 0).applyQuaternion(q));
      q.multiply(named[shin]);
      p.add(V(0, -SHIN, 0).applyQuaternion(q));
      return { p, q: q.multiply(named[sole]) };
    });
    return { turns: turns.filter(([name]) => !LEGS.includes(name)), hips, feet };
  });

  const [dir, bend, hinge, upperDir, lowerDir, axisY, axisZ] = Array.from({ length: 7 }, () => V());
  const basis = new ut.Matrix4();
  const turnTo = new ut.Euler();
  const back = Q();

  function face3(q, x, y) {
    axisZ.crossVectors(x, y);
    return q.setFromRotationMatrix(basis.makeBasis(x, y, axisZ));
  }

  function solveLimb(root, target, l1, l2, pole, sign, upper, lower) {
    dir.subVectors(target, root);
    const far = clamp(dir.length(), Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.9995);
    dir.normalize();
    bend.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    const cos = clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1);
    upperDir.copy(dir).multiplyScalar(cos).addScaledVector(bend, Math.sqrt(1 - cos * cos));
    lowerDir.copy(dir).multiplyScalar(far).addScaledVector(upperDir, -l1).normalize();
    hinge.crossVectors(bend, dir).multiplyScalar(sign);
    face3(upper, hinge, axisY.copy(upperDir).negate());
    face3(lower, hinge, axisY.copy(lowerDir).negate());
  }

  const pointAlong = (q, yaw, pitch) => q.setFromEuler(turnTo.set(-pitch, yaw, 0, "YXZ"));

  function walker(ground) {
    const feet = [1, -1].map((side) => ({ side, p: V(), from: V(), to: V(), yaw: 0, fromYaw: 0, pitch: 0, toe: 0 }));
    const vel = V();
    const last = V();
    const spot = V();
    let swinging = null;
    let previous = feet[1];
    let t = 0;
    let time = 0.3;
    let wait = 0;
    let ready = false;

    function neutral(out, foot, group, stance, turn, after) {
      const yaw = group.rotation.y + turn * after;
      const k = group.scale.x;
      const { x, z } = stance[foot.side];
      const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
      out.set(group.position.x + (x * cos + z * sin) * k + vel.x * after, 0, group.position.z + (z * cos - x * sin) * k + vel.z * after);
      return yaw;
    }

    function level(spot, group) {
      const y = ground(spot.x, spot.z, group.position.y + 0.6);
      spot.y = Math.abs(y - group.position.y) > SPEC.step ? group.position.y : y;
    }

    function plant(group, stance) {
      for (const foot of feet) {
        foot.yaw = neutral(foot.p, foot, group, stance, 0, 0);
        level(foot.p, group);
        foot.pitch = 0;
      }
      swinging = null;
      ready = true;
    }

    const wrong = (foot, group, stance, turn) => {
      const yaw = neutral(spot, foot, group, stance, turn, 0);
      return Math.hypot(spot.x - foot.p.x, spot.z - foot.p.z) + Math.abs(yaw - foot.yaw) * 0.12;
    };

    function begin(foot, speed, limps) {
      const { slow, perSpeed, min, max } = SPEC.swing;
      time = clamp(slow - perSpeed * speed, min, max) * (limps ? (foot.side > 0 ? 1.25 : 0.75) : 1);
      foot.from.copy(foot.p);
      foot.fromYaw = foot.yaw;
      swinging = foot;
      t = 0;
    }

    function update(group, stance, { speed, turn, legOff }, dt) {
      const moved = ready ? spot.subVectors(group.position, last) : spot.set(0, 0, 0);
      const far = moved.length();
      last.copy(group.position);
      if (!ready || far > SPEC.jump) {
        vel.set(0, 0, 0);
        plant(group, stance);
        return;
      }
      if (dt <= 0) return;
      for (const foot of feet) foot.p.y = clamp(foot.p.y, group.position.y - SPEC.jump, group.position.y + SPEC.jump);
      vel.lerp(moved.multiplyScalar(1 / dt).setY(0), 1 - Math.exp(-dt * 18));
      const moving = speed > 0.05 || Math.abs(turn) > 0.05;
      if (!swinging) {
        wait -= dt;
        const next = previous === feet[0] ? feet[1] : feet[0];
        const worst = wrong(feet[0], group, stance, turn) > wrong(feet[1], group, stance, turn) ? feet[0] : feet[1];
        if (moving && wait <= 0 && (speed > 0.05 || wrong(next, group, stance, turn) > 0.03)) begin(next, speed, legOff);
        else if (!moving && wrong(worst, group, stance, turn) > SPEC.settle) begin(worst, 1.4, false);
        if (!swinging) return;
      }
      const foot = swinging;
      t = Math.min(1, t + dt / time);
      const stay = moving ? (time * (1 + 2 * SPEC.swing.both)) / 2 : 0;
      const toYaw = neutral(foot.to, foot, group, stance, turn, (1 - t) * time + stay);
      level(foot.to, group);
      const k = smooth(t);
      const arc = Math.sin(PI * t);
      const lift = (legOff && foot.side > 0 ? 0.035 : SPEC.lift.base + SPEC.lift.perSpeed * speed) * Math.pow(arc, 0.7);
      foot.p.lerpVectors(foot.from, foot.to, k);
      const rise = foot.to.y - foot.from.y;
      foot.p.y = foot.from.y + rise * smooth(rise > 0 ? t * 1.8 : t * 1.8 - 0.8) + lift;
      foot.yaw = mix(foot.fromYaw, toYaw, k);
      foot.pitch = speed > 0.05 ? 0.5 * arc * Math.cos(PI * t) : 0;
      if (t >= 1) {
        foot.p.y = foot.to.y;
        foot.pitch = 0;
        previous = foot;
        swinging = null;
        wait = time * SPEC.swing.both;
      }
    }

    function reset() {
      vel.set(0, 0, 0);
      swinging = null;
      previous = feet[1];
      t = 0;
      time = 0.3;
      wait = 0;
      ready = false;
    }

    return {
      feet,
      update,
      reset,
      get stanceSide() {
        return swinging ? -swinging.side : 0;
      },
    };
  }

  function facePaint(mats) {
    const paint = mats.emissive(0xffffff, 1).clone();
    const glow = { value: 1 };
    paint.vertexColors = true;
    paint.userData.glow = glow;
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.slGlow = glow;
      shader.fragmentShader = `uniform float slGlow;\n${shader.fragmentShader.replace("#include <color_fragment>", "if (vColor.r > 1.5) diffuseColor.rgb = vColor.rgb * slGlow;\nelse diffuseColor.rgb *= vColor.rgb;")}`;
    };
    paint.customProgramCacheKey = () => "sl-stevedore-face";
    return paint;
  }

  function build(mats, { ground = (x, z, top) => __G.physics.groundHeight(x, z, top) } = {}) {
    const paint = facePaint(mats);
    const materials = {
      body: mats.get("armor_white", { triplanar: true, vertexColors: true }),
      cloth: mats.get("glove_fabric", { triplanar: true, vertexColors: true }),
      gun: mats.get("gunmetal", { triplanar: true, vertexColors: true }),
      face: paint,
    };
    const rig = z5(modelOf("rifleman"), materials, { radius: 1.6, center: [0, 0.95, 0] });
    const { group, mesh, bones } = rig;
    group.name = "stevedore";
    users++;

    const walk = walker(ground);
    const muzzle = new ut.Object3D();
    bones.gun.add(muzzle);
    const at = Object.fromEntries(Object.keys(bones).map((name) => [name, { p: V(), q: Q() }]));
    const hands = { L: V(), R: V() };
    const gunAim = { p: V(), q: Q() };
    const gunRest = { p: V(), q: Q() };
    const stance = { 1: { x: 0, z: 0 }, [-1]: { x: 0, z: 0 } };
    const [joint, sole, spare, pole] = [V(), V(), V(), V()];
    const footQ = Q();
    const START = { raise: 0, lift: STAND, sway: 0, stoop: 0, work: 0, act: null, actT: 0, clock: 0, ease: 0 };
    const pose = { ...START };
    const punch = { out: 0, weight: 0, twist: 0, pitch: 0, lunge: 0 };
    const [shoulder, eyes, ankle] = [V(), V(), V()];
    const rest = Object.values(bones).map((bone) => ({ bone, p: bone.position.clone(), q: bone.quaternion.clone() }));
    let disposed = false;
    let role = ROLES.rifleman;
    let gun = modelOf("rifleman").gun;
    let zones = [];
    let hits = [];

    const fixed = (parent, name, x, y, z, q) => {
      at[name].p.set(x, y, z).applyQuaternion(at[parent].q).add(at[parent].p);
      q && at[name].q.copy(q);
      return at[name];
    };
    const inChest = (out, x, y, z) => out.set(x, y, z).applyQuaternion(at.chest.q).add(at.chest.p);
    const local = (name, parent) => bones[name].quaternion.copy(back.copy(at[parent].q).invert()).multiply(at[name].q);

    function setOutfit(name) {
      if (!ROLES[name]) throw new Error(`stevedore: no role ${name}`);
      const model = modelOf(name);
      role = ROLES[name];
      gun = model.gun;
      mesh.geometry = model.geometry;
      group.scale.setScalar(role.scale);
      bones.armL.position.x = role.shoulder || SHOULDER.x;
      bones.armR.position.x = -bones.armL.position.x;
      muzzle.position.fromArray(gun.tip);
      const list = name === "foreman" ? [...ZONES.filter(([, bone]) => bone !== "chest"), BROAD_CHEST, BATTERY] : ZONES;
      zones = list.map(([part, bone, a, b, radius]) => ({
        bone: bones[bone],
        from: [V(...a), b && V(...b)],
        zone: b ? { part, a: V(), b: V(), radius: radius * role.scale } : { part, center: V(), radius: radius * role.scale },
      }));
      hits = zones.map(({ zone }) => zone);
    }

    function placeFeet(state, low, moving) {
      const still = 1 - moving;
      const wide = state.aim ? 0.15 : 0.05;
      for (const side of [1, -1]) {
        const outer = Math.max(0, -side * state.lean);
        stance[side].x = side * (0.105 + 0.03 * low) - state.lean * (outer ? 0.34 : 0.04);
        stance[side].z = side * still * mix(wide, 0.17, low);
      }
      const toe = SPEC.tiptoe * smooth(low) * still * (1 - pose.work);
      const rear = walk.feet[1];
      rear.toe = toe;
    }

    function ankleOf(foot, out) {
      const yaw = foot.yaw - group.rotation.y;
      const ahead = TOE * (1 - Math.cos(foot.toe)) + ANKLE * Math.sin(foot.toe);
      group.worldToLocal(out.copy(foot.p));
      out.x += Math.sin(yaw) * ahead;
      out.z += Math.cos(yaw) * ahead;
      out.y += TOE * Math.sin(foot.toe) + ANKLE * Math.cos(foot.toe);
      return out;
    }

    function placeTorso(state, low, moving) {
      const { aim, lean } = state;
      const raised = pose.raise;
      const aimYaw = aim ? clamp(aim.yaw, -1.4, 1.4) : 0;
      const aimPitch = aim ? clamp(aim.pitch, -1, 1) : 0;
      const limp = state.legOff ? 0.07 * (walk.stanceSide > 0 ? 1 : 0.3) : 0;
      const blade = role.twoHands && !state.armOff ? -0.5 * raised : 0;
      const run = Math.min(0.24, state.speed * 0.045) * moving;
      const breath = Math.sin(pose.clock * 1.6) * 0.008;

      const height = mix(STAND, SQUAT, low) - 0.02 * raised - Math.abs(lean) * 0.04 - limp * 0.4;
      pose.sway += (walk.stanceSide * 0.028 * moving - pose.sway) * pose.ease;
      at.hips.p.set(-lean * (lean < 0 ? mix(0.27, 0.37, raised) : 0.27) + pose.sway, height, -0.1 * low + punch.lunge);
      at.hips.q.setFromEuler(turnTo.set(0.3 * low + run * 0.4, aimYaw * 0.35 + blade * 0.3, lean * 0.14 + limp, "ZYX"));

      let reach = pose.lift + (height - pose.lift) * pose.ease;
      for (const { s, thigh: bone, foot } of SIDES) {
        fixed("hips", bone, s * HIP.x, HIP.y, 0);
        ankleOf(walk.feet[foot], sole);
        const flat = Math.hypot(sole.x - at[bone].p.x, sole.z - at[bone].p.z);
        const most = (THIGH + SHIN) * 0.995;
        const top = sole.y + Math.sqrt(Math.max(0.01, most * most - flat * flat));
        reach = Math.min(reach, height + top - at[bone].p.y);
      }
      reach = Math.max(reach, height - SPEC.sink);
      pose.lift = reach;
      at.hips.p.y = reach;

      fixed("hips", "chest", 0, 0.12, 0);
      const pitch = 1.08 * low * (1 - 0.12 * raised) + run + breath - aimPitch * 0.4 * (1 - low) + punch.pitch + pose.stoop;
      at.chest.q.setFromEuler(turnTo.set(pitch, aimYaw * 0.9 + blade + punch.twist, lean * 0.46 + limp * 0.3, "ZYX"));
      const k = smooth(pose.raise);
      const nod = aim ? -aimPitch * mix(0.9, 1, k) : 0.06 + 0.1 * low + pose.stoop * 0.8;
      at.head.q.setFromEuler(turnTo.set(nod, aimYaw, mix(lean * 0.16, 0.42 + lean * 0.1, k), "YXZ"));
      fixed("chest", "head", 0, 0.5, 0);
      if (k <= 0 || !aim) return;
      pointAlong(gunAim.q, aim.yaw, aim.pitch);
      inChest(shoulder, -0.115, 0.44, 0.07);
      eyes.set(0, 0.105, 0.03).applyQuaternion(gunAim.q).add(shoulder);
      joint.set(0, EYES.y, EYES.z).applyQuaternion(at.head.q);
      eyes.sub(joint).sub(at.head.p).clampLength(0, 0.12);
      at.head.p.addScaledVector(eyes, k);
    }

    function placeGun(state) {
      const { aim } = state;
      const oneHand = !role.twoHands;
      if (oneHand) return;
      pointAlong(gunAim.q, aim ? aim.yaw : 0, aim ? aim.pitch : 0);
      inChest(gunAim.p, -0.115, 0.44, 0.07).add(spare.set(0, -gun.tip[1], gun.stock).applyQuaternion(gunAim.q));
      pointAlong(gunRest.q, 0.85, -0.62).premultiply(at.chest.q);
      inChest(gunRest.p, -0.13, 0.1, role.armoured ? 0.27 : 0.22);
      const k = smooth(pose.raise);
      at.gun.p.lerpVectors(gunRest.p, gunAim.p, k);
      at.gun.q.slerpQuaternions(gunRest.q, gunAim.q, k);
      hands.R.copy(at.gun.p);
      hands.L.fromArray(gun.support).applyQuaternion(at.gun.q).add(at.gun.p);
    }

    function hang(side, moving, limp) {
      const s = side === "L" ? 1 : -1;
      const opposite = walk.feet[s > 0 ? 1 : 0];
      const swing = limp ? 0 : clamp(group.worldToLocal(sole.copy(opposite.p)).z, -0.4, 0.4) * 0.75 * moving;
      inChest(joint, s * (role.shoulder || SHOULDER.x), SHOULDER.y, 0);
      hands[side].set(joint.x + s * 0.06, joint.y - (limp ? 0.612 : 0.56 - Math.abs(swing) * 0.25), joint.z + (limp ? 0 : 0.07) + swing);
    }

    function placeHands(state, moving) {
      const free = !role.twoHands;
      if (free || state.armOff) hang("L", moving, false);
      if (free || state.armOff) hang("R", moving, state.armOff);
      if (state.act === "repair") {
        const beat = pose.clock * 9;
        if (!state.armOff) hands.R.set(-0.06 + Math.sin(beat * 0.31) * 0.03, 0.36 + Math.sin(beat) * 0.03, at.chest.p.z + 0.5);
        hands.L.set(0.14, 0.3, at.chest.p.z + 0.5);
      }
      if (punch.weight > 0) {
        spare.set(mix(0.3, 0, punch.out), at.chest.p.y + mix(0.2, 0.36, punch.out), mix(0, 0.92, punch.out));
        hands.L.lerp(spare, punch.weight);
      }
      if (!free) return;
      at.gun.p.copy(hands.R);
      const working = state.act === "repair";
      pointAlong(at.gun.q, 0, working ? -0.5 : -1.05);
    }

    function solve() {
      for (const { side, s, upper, fore, thigh, shin, sole: foot, foot: index } of SIDES) {
        fixed("chest", upper, s * (role.shoulder || SHOULDER.x), SHOULDER.y, 0);
        pole.set(s * 0.55, -0.75, -0.55);
        solveLimb(at[upper].p, hands[side], UPPER, HAND, pole, -1, at[upper].q, at[fore].q);

        const step = walk.feet[index];
        ankleOf(step, sole);
        const toe = step.yaw - group.rotation.y;
        fixed("hips", thigh, s * HIP.x, HIP.y, 0);
        pole.set(Math.sin(toe) + s * 0.18, 0, Math.cos(toe));
        solveLimb(at[thigh].p, sole, THIGH, SHIN, pole, 1, at[thigh].q, at[shin].q);
        footQ.setFromEuler(turnTo.set(step.pitch + step.toe, toe + s * 0.08 * (1 - step.toe / SPEC.tiptoe), 0, "YXZ"));
        at[foot].q.copy(footQ);

        local(upper, "chest");
        local(fore, upper);
        local(thigh, "hips");
        local(shin, thigh);
        local(foot, shin);
      }
      bones.hips.position.copy(at.hips.p);
      bones.hips.quaternion.copy(at.hips.q);
      local("chest", "hips");
      local("head", "chest");
      local("gun", "chest");
      bones.head.position.copy(at.head.p).sub(at.chest.p).applyQuaternion(back.copy(at.chest.q).invert());
      bones.gun.position.copy(at.gun.p).sub(at.chest.p).applyQuaternion(back.copy(at.chest.q).invert());
    }

    function fall(k) {
      if (k <= 0) return;
      const { turns, hips, feet } = role === ROLES.foreman ? lyingOnBattery : lying;
      for (const [name, q] of turns) bones[name].quaternion.slerp(q, k);
      bones.hips.position.lerp(hips, k);
      bones.gun.position.lerp(GUN_LYING, k);
      at.hips.p.copy(bones.hips.position);
      at.hips.q.copy(bones.hips.quaternion);
      for (const { s, thigh, shin, sole: foot, foot: index } of SIDES) {
        fixed("hips", thigh, s * HIP.x, HIP.y, 0);
        ankleOf(walk.feet[index], ankle).lerp(feet[index].p, k);
        at[foot].q.slerp(feet[index].q, k);
        for (const z of [HEEL, TOE]) ankle.y = Math.max(ankle.y, -spare.set(0, -ANKLE, z).applyQuaternion(at[foot].q).y);
        pole.set(s * 0.18, k, 1 - k);
        solveLimb(at[thigh].p, ankle, THIGH, SHIN, pole, 1, at[thigh].q, at[shin].q);
        local(thigh, "hips");
        local(shin, thigh);
        local(foot, shin);
      }
    }

    function punching(state, dt) {
      if (state.act !== pose.act) {
        pose.act = state.act;
        pose.actT = 0;
      }
      pose.actT += dt;
      const t = pose.act === "punch" ? pose.actT / SPEC.punch : 1;
      const out = smooth((t - 0.3) / 0.16) * (1 - smooth((t - 0.62) / 0.38));
      const wind = smooth(t / 0.28) * (1 - smooth((t - 0.3) / 0.12));
      const weight = smooth(t / 0.2) * (1 - smooth((t - 0.66) / 0.34));
      punch.out = out;
      punch.weight = weight;
      punch.twist = wind * 0.55 - out * 0.7;
      punch.pitch = out * 0.16;
      punch.lunge = out * 0.13 - wind * 0.03;
    }

    function setPose(state, dt) {
      pose.clock += dt;
      pose.ease = 1 - Math.exp(-dt * 14);
      const aiming = state.aim && role.twoHands && !state.armOff && state.act !== "repair" && state.act !== "punch";
      pose.raise = clamp(pose.raise + (aiming ? dt : -dt) / SPEC.raise, 0, 1);
      const working = state.act === "repair" ? 1 : 0;
      pose.stoop += (working * 0.35 - pose.stoop) * pose.ease;
      pose.work += (working - pose.work) * pose.ease;
      const buckle = smooth(state.down / 0.45);
      const low = Math.max(state.crouch, buckle * 0.9, pose.work * 0.55);
      const moving = clamp(state.speed / 0.5, 0, 1);
      punching(state, dt);

      group.updateWorldMatrix(true, false);
      placeFeet(state, low, moving);
      walk.update(group, stance, state, dt);
      placeTorso(state, low, moving);
      placeGun(state);
      placeHands(state, moving);
      solve();
      fall(smooth((state.down - 0.35) / 0.65));
      bones.gun.scale.setScalar(state.armOff ? 1e-4 : 1);
      group.updateMatrixWorld(true);
    }

    function hitZones() {
      for (const { bone, from, zone } of zones) {
        (zone.center || zone.a).copy(from[0]).applyMatrix4(bone.matrixWorld);
        from[1] && zone.b.copy(from[1]).applyMatrix4(bone.matrixWorld);
      }
      return hits;
    }

    function reset() {
      Object.assign(pose, START);
      walk.reset();
      for (const { bone, p, q } of rest) {
        bone.position.copy(p);
        bone.quaternion.copy(q);
      }
      bones.gun.scale.setScalar(1);
      group.updateMatrixWorld(true);
      face.set("patrol");
      face.glow(1);
    }

    const face = {
      material: paint,
      set(mood) {
        const [color, power] = MOODS[mood];
        paint.color.setHex(color).multiplyScalar(power);
      },
      glow(strength) {
        paint.userData.glow.value = strength;
      },
    };

    function dispose() {
      if (disposed) return;
      disposed = true;
      rig.skeleton.dispose();
      paint.dispose();
      if (--users === 0) for (const { geometry } of models.values()) geometry.dispose();
    }

    setOutfit("rifleman");
    face.set("patrol");
    return { group, bones, face, muzzle, setOutfit, setPose, hitZones, reset, dispose };
  }

  return { build, ROLES, MOODS, SPEC, ANKLE, HAND };
})();
