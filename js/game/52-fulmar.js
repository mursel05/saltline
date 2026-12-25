(() => {
  const { ISLE, JETTY, START, EXIT, SEA_Y, shape } = SLFulmar;
  const FAR_AWAY = 1e4;

  function ground(t) {
    const depth = -SEA_Y;
    const land = t.cyl("concrete", 1, depth, 0, -depth / 2, 0, { seg: 64 });
    land.scale.set(ISLE.rx * ISLE.walk, 1, ISLE.rz * ISLE.walk);
    t.slab("concrete", JETTY.minX, SEA_Y, JETTY.minZ, JETTY.maxX, 0, JETTY.maxZ);
  }

  async function create(n) {
    const t = uw(n);
    const root = new n.THREE.Group();
    root.name = "level";
    n.scene.add(root);
    ground(t);
    root.add(t.staticRoot, t.dynRoot);
    const at = ({ x, z }) => new n.THREE.Vector3(x, 0, z);
    const nowhere = new n.THREE.Vector3(FAR_AWAY, FAR_AWAY, FAR_AWAY);
    return {
      root,
      playerStart: { pos: at(START), yaw: -Math.PI / 2 },
      objectives: [],
      relaysAll: [],
      extraction: { pos: at(EXIT), radius: 2.5 },
      enemySpawns: [],
      zones: [],
      interiorBoxes: [new n.THREE.Box3(nowhere, nowhere.clone())],
      shelters: [],
      rooms: [],
      cinematicPath: [],
      coverPoints: [],
      skylights: [],
      shedLights: [],
      barrelSpots: [],
      disposables: [],
      placed: t.placed,
      explosives: t.explosives,
      groundSurfaceAt: () => "concrete",
      update() {},
    };
  }

  SLAreas.register("island", {
    label: "Crossing to Fulmar Island",
    place: "Fulmar Island",
    hold: "Hold the island",
    exit: { name: "boat", label: "Boat", cue: "boat", early: "the boat will not leave yet" },
    shape,
    create,
  });
})();
