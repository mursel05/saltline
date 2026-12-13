const SLShip = (() => {
  const STERN = -41;
  const BOW = 40;
  const HALF_WIDTH = 13;

  const shape = {
    grid: { minX: -42, maxX: 41, minZ: -14, maxZ: 14 },
    bounds: { min: [STERN, 0, -HALF_WIDTH], max: [BOW, 30, HALF_WIDTH] },
    groundAt: (x, z) => x >= STERN && x <= BOW && Math.abs(z) <= HALF_WIDTH,
  };

  async function create(n) {
    const builder = uw(n);
    const root = new n.THREE.Group();
    root.name = "level";
    n.scene.add(root);
    builder.box("steel_dark", BOW - STERN, 0.4, HALF_WIDTH * 2, (STERN + BOW) / 2, -0.2, 0);
    root.add(builder.staticRoot, builder.dynRoot);
    const at = (x, y, z) => new n.THREE.Vector3(x, y, z);
    return {
      root,
      playerStart: { pos: at(-38, 0, 0), yaw: -Math.PI / 2 },
      objectives: [],
      relaysAll: [],
      extraction: { pos: at(38, 0, 0), radius: 2.5 },
      enemySpawns: [
        { type: "ground", pos: at(20, 0, 0) },
        { type: "air", pos: at(10, 8, 0) },
      ],
      zones: [],
      interiorBoxes: [],
      cinematicPath: [],
      coverPoints: [],
      skylights: [],
      shedLights: [],
      barrelSpots: [],
      disposables: [],
      placed: builder.placed,
      explosives: builder.explosives,
      groundSurfaceAt: () => "metal",
      update() {},
    };
  }

  return { create, shape };
})();

SLAreas.register("ship", { label: "Boarding the Kittiwake", shape: SLShip.shape, create: SLShip.create });
