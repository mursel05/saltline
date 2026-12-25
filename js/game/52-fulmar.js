(() => {
  const { START, EXIT, onJetty, shape } = SLFulmar;
  const CINEMATIC = [
    { pos: [-60, 1.8, 5.6], look: [-20, 2, 2] },
    { pos: [-48.1, 1.6, 4.1], look: [-16, 1.8, 2] },
    { pos: [-36, 1.6, 2.9], look: [-12, 1.6, 2] },
    { pos: [-34, 1.6, -4], look: [-20, 1.6, -12] },
    { pos: [-26, 1.9, -10], look: [2, 1.4, -21] },
    { pos: [-13.4, 2.7, -6.1], look: [-1.5, 1.6, -10.2] },
    { pos: [-2.9, 1.6, 5.4], look: [-5, 1.9, 0.5] },
    { pos: [6.3, 1.6, 18.6], look: [-8.5, 2.1, 11.2] },
    { pos: [9.5, 1.6, 30.5], look: [-12, 2.4, 22] },
    { pos: [7, 1.6, 19.8], look: [7.5, 2.2, 9.5] },
    { pos: [4.7, 1.6, 10], look: [24, 2, 12] },
    { pos: [14.8, 1.6, 10.1], look: [30, 2, 11] },
    { pos: [25.5, 1.6, 10.1], look: [42, 2, 9] },
    { pos: [36.1, 1.6, 13.9], look: [17.2, 2.8, 6.8] },
    { pos: [47, 1.6, 14.5], look: [14, 3, 10] },
    { pos: [48.5, 1.6, 0], look: [24, 8, -24] },
    { pos: [44.1, 1.6, -8.4], look: [20, 13, -30] },
  ];

  const GROUND_SPAWNS = {
    jetty: [[-47, 0], [-46, 11], [-40, -9]],
    village: [[-34, 4], [-23, -8.5], [-15, -2], [-23, 14], [-13, 10], [-36, 18]],
    range: [[-25, -21], [-13, -26], [-3, -20], [-8, -13.5], [8, -20]],
    works: [[36, 12], [42, 20], [38, -5], [28, 24], [46, -8], [8, 17], [-6, 30], [20, 27]],
    hall: [[5, 4], [15, -6], [24, 5], [8, -7]],
  };

  const AIR_SPAWNS = [
    [-44, 10, -12, "jetty"],
    [-38, 12, 20, "jetty"],
    [-20, 9, -8, "village"],
    [-12, 11, 14, "village"],
    [-22, 10, -26, "range"],
    [0, 12, -18, "range"],
    [8, 12, 22, "works"],
    [38, 11, 16, "works"],
    [44, 13, -10, "works"],
    [34, 16, -20, "works"],
  ];

  function spawns(at) {
    return [
      ...Object.entries(GROUND_SPAWNS).flatMap(([zone, list]) => list.map(([x, z]) => ({ type: "ground", zone, pos: at(x, 0, z) }))),
      ...AIR_SPAWNS.map(([x, y, z, zone]) => ({ type: "air", zone, pos: at(x, y, z) })),
    ];
  }

  function coverPoints(nav, at) {
    const gap = 1.1;
    return SLFulmar.BLOCKS.filter((b) => !b.axis && !b.y && b.kind !== "fence")
      .flatMap(({ x, z, w, d }) => [
        [x - w / 2 - gap, z],
        [x + w / 2 + gap, z],
        [x, z - d / 2 - gap],
        [x, z + d / 2 + gap],
      ])
      .filter(([x, z]) => nav.isWalkable(x, z))
      .map(([x, z]) => at(x, 0, z));
  }

  async function create(n) {
    const t = uw(n);
    const root = new n.THREE.Group();
    root.name = "level";
    n.scene.add(root);
    SLFulmarLand.build(t);
    const works = SLFulmarWorks.build(t);
    t.staticRoot.updateMatrixWorld(true);
    const { atlas } = mergeStatic(n, t, root);
    const climb = SLFulmarLand.container(t);
    root.add(climb.object);
    const at = (x, y, z) => new n.THREE.Vector3(x, y, z);
    return {
      root,
      climb,
      playerStart: { pos: at(START.x, 0, START.z), yaw: -Math.PI / 2 },
      objectives: [],
      relaysAll: [],
      extraction: { pos: at(EXIT.x, 0, EXIT.z), radius: 2.5 },
      enemySpawns: spawns(at),
      zones: [
        { name: "jetty", min: [-64, -42], max: [-38, 39] },
        { name: "village", min: [-38, -11.5], max: [-6, 39] },
        { name: "range", min: [-38, -42], max: [8, -11.5] },
        { name: "hall", min: [0, -11.5], max: [30, 9] },
        { name: "works", min: [-6, -42], max: [58, 39] },
      ],
      interiorBoxes: [works.box],
      shelters: works.shelters,
      rooms: [],
      cinematicPath: CINEMATIC,
      coverPoints: coverPoints(n.physics.nav, at),
      skylights: [],
      shedLights: works.lights,
      barrelSpots: [],
      disposables: atlas.material ? [atlas.material, atlas.material.map] : [],
      placed: t.placed,
      explosives: t.explosives,
      groundSurfaceAt: (x, z) => (onJetty(x, z) ? "wood" : "dirt"),
      update(dt) {
        atlas.update(dt);
      },
    };
  }

  SLAreas.register("island", {
    label: "Crossing to Fulmar Island",
    place: "Fulmar Island",
    hold: "Hold the island",
    exit: { name: "boat", label: "Boat", cue: "boat", early: "the boat will not leave yet" },
    shape,
    followShadow: true,
    create,
  });
})();
