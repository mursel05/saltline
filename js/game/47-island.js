const SLIsland = (() => {
  const DISTANCE = 640;
  const HALF_WIDTH = 160;
  const COLUMNS = 180;
  const NEAR_SCALE = 1.8;
  const REVEAL_SECONDS = 8;
  const CLEAR_RAIN = 0.05;
  const LOSE_SECONDS = 1.2;
  const BELOW_SEA = 1.5;
  const PEAK = { at: -0.2, height: 33, north: 0.13, south: 0.3 };
  const HILLS = [
    { at: -0.5, height: 7, north: 0.16, south: 0.2 },
    { at: 0.42, height: 9, north: 0.22, south: 0.1 },
  ];
  const FORELAND = [
    { at: -0.62, height: 5, north: 0.12, south: 0.25 },
    { at: 0.14, height: 8, north: 0.2, south: 0.3 },
  ];
  const MAST = { height: 17, foot: 0.9, tip: 0.5, arms: [[0.62, 2.6], [0.8, 1.9]] };
  const LIGHT = { radius: 3.2, color: [7, 0.35, 0.12], segments: 12 };
  const MIST = [0.3, 0.21, 0.155];
  const FRONT = [0.045, 0.045, 0.056];
  const BACK = [0.1, 0.086, 0.09];

  let n = null;
  let root = null;
  let light = null;
  let material = null;
  let amount = 0;
  let change = 0;
  let rainBefore = 0;

  const slope = (u, { at, height, north, south }) => height / (1 + ((u - at) / (u < at ? north : south)) ** 2) ** 1.4;
  const hills = (u, list) => list.reduce((sum, hill) => sum + slope(u, hill), 0);
  const rough = (u, scale, seed) => ps((u + 2) * scale, 0.5, seed, 4) - 0.5;
  const crags = (u) => 1 - Math.abs(2 * ps((u + 2) * 9, 0.5, 53, 3) - 1) - 0.75;
  const shore = (u) => Math.min(1, (1 - Math.abs(u)) / 0.12) ** 0.6;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  function skyline(u) {
    const high = hills(u, [PEAK, ...HILLS]);
    const land = 5 + high + crags(u) * (5 + high * 0.4) + rough(u, 45, 23) * 3;
    return Math.max(0, land * shore(u));
  }

  function foreland(u) {
    const land = 4 + hills(u, FORELAND) + rough(u, 7, 37) * 9 + rough(u, 48, 41) * 2.6;
    return Math.min(skyline(u), Math.max(0, land * shore(u)));
  }

  function shell() {
    const position = [];
    const color = [];
    const index = [];
    return {
      point(z, y, rgb, alpha = 1) {
        position.push(0, y, z);
        color.push(...rgb, alpha);
        return position.length / 3 - 1;
      },
      quad: (a, b, c, d) => index.push(a, b, c, a, c, d),
      triangle: (...corners) => index.push(...corners),
      mesh(name) {
        const geometry = new n.THREE.BufferGeometry();
        geometry.setAttribute("position", new n.THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute("color", new n.THREE.Float32BufferAttribute(color, 4));
        geometry.setIndex(index);
        const mesh = new n.THREE.Mesh(geometry, material);
        mesh.name = name;
        return mesh;
      },
    };
  }

  function column(land, i) {
    const u = (i / COLUMNS) * 2 - 1;
    const z = u * HALF_WIDTH;
    const front = foreland(u);
    const top = skyline(u);
    const between = (t) => front + (top - front) * t;
    return [
      [land.point(z, -BELOW_SEA, MIST, 0.6), land.point(z, front * 0.35, mix(MIST, FRONT, 0.6)), land.point(z, front, FRONT)],
      [land.point(z, front, mix(MIST, BACK, 0.35)), land.point(z, between(0.4), mix(MIST, BACK, 0.8)), land.point(z, top, BACK)],
    ];
  }

  function mast(land) {
    const foot = skyline(PEAK.at) - 0.6;
    const z = PEAK.at * HALF_WIDTH;
    const bar = (y0, y1, half0, half1) =>
      land.quad(land.point(z - half0, y0, BACK), land.point(z + half0, y0, BACK), land.point(z + half1, y1, BACK), land.point(z - half1, y1, BACK));
    bar(foot, foot + MAST.height, MAST.foot, MAST.tip);
    for (const [at, half] of MAST.arms) bar(foot + MAST.height * at - 0.3, foot + MAST.height * at + 0.3, half, half);
    return [0, foot + MAST.height, z];
  }

  function outline() {
    const land = shell();
    let before = column(land, 0);
    for (let i = 1; i <= COLUMNS; i++) {
      const next = column(land, i);
      before.forEach((ridge, r) => {
        for (let k = 1; k < ridge.length; k++) land.quad(ridge[k - 1], next[r][k - 1], next[r][k], ridge[k]);
      });
      before = next;
    }
    const top = mast(land);
    return { mesh: land.mesh("outline"), top };
  }

  function lamp([x, y, z]) {
    const glow = shell();
    const center = glow.point(0, 0, LIGHT.color);
    const rim = Array.from({ length: LIGHT.segments }, (_, i) => {
      const angle = (i / LIGHT.segments) * Math.PI * 2;
      return glow.point(Math.cos(angle) * LIGHT.radius, Math.sin(angle) * LIGHT.radius, LIGHT.color, 0);
    });
    rim.forEach((corner, i) => glow.triangle(center, corner, rim[(i + 1) % rim.length]));
    const mesh = glow.mesh("signal");
    mesh.position.set(x - 1, y, z);
    mesh.renderOrder = 1;
    mesh.visible = !1;
    return mesh;
  }

  function init(game) {
    n = game;
    material = new n.THREE.MeshBasicMaterial({ vertexColors: !0, transparent: !0, depthWrite: !1, fog: !1 });
    root = new n.THREE.Group();
    root.name = "island";
    root.position.set(DISTANCE, SLShip.shape.seaY, 0);
    const { mesh, top } = outline();
    light = lamp(top);
    root.add(mesh, light);
    n.scene.add(root);
    set(0);
    n.events.on("objective:all", () => {
      if (SLOperations.current.island !== "reveal") return;
      rainBefore = n.ground.rainLevel;
      change = 1 / REVEAL_SECONDS;
    });
    n.events.on("player:dead", () => (change = -1 / LOSE_SECONDS));
  }

  function set(value) {
    amount = Math.min(1, Math.max(0, value));
    material.opacity = amount * amount * (3 - 2 * amount);
    root.visible = amount > 0;
  }

  function begin(mode) {
    change = 0;
    signal(!1);
    root.scale.setScalar(mode === "near" ? NEAR_SCALE : 1);
    set(mode === "near" ? 1 : 0);
  }

  function update(dt) {
    if (!change) return;
    set(amount + change * dt);
    change > 0 && n.ground.setRain(rainBefore + (CLEAR_RAIN - rainBefore) * amount);
    if (amount === (change > 0 ? 1 : 0)) change = 0;
  }

  function signal(on) {
    light.visible = !!on;
  }

  function lampAt() {
    return light.getWorldPosition(new K());
  }

  return {
    init,
    begin,
    update,
    set,
    signal,
    lampAt,
    get amount() {
      return amount;
    },
  };
})();
