(() => {
  const { START, EXIT, onJetty, shape } = SLFulmar;
  const FAR_AWAY = 1e4;

  async function create(n) {
    const t = uw(n);
    const root = new n.THREE.Group();
    root.name = "level";
    n.scene.add(root);
    SLFulmarLand.build(t);
    t.staticRoot.updateMatrixWorld(true);
    const { atlas } = mergeStatic(n, t, root);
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
      disposables: atlas.material ? [atlas.material, atlas.material.map] : [],
      placed: t.placed,
      explosives: t.explosives,
      groundSurfaceAt: (x, z) => (onJetty(x, z) ? "wood" : "concrete"),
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
    create,
  });
})();
