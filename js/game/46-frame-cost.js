const SLDepthFirst = (() => {
  const WORLD_LAYER = 5;
  const GUN_LAYER = 6;
  const HAND_LAYER = 1;
  const desktop = !matchMedia("(pointer: coarse)").matches;

  let material = null;
  let count = 0;
  let enabled = desktop;

  function hidesWhatIsBehind(mesh) {
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    return list.every((m) => m.isMeshStandardMaterial && !m.transparent && !m.alphaTest && m.depthWrite && m.depthTest && m.side === ut.FrontSide);
  }

  function mark(level, scene) {
    count = 0;
    level.root.traverse((o) => {
      if (!o.isMesh || !o.material.userData || !o.material.userData.sl || !hidesWhatIsBehind(o)) return;
      o.layers.enable(WORLD_LAYER);
      count++;
    });
    scene.traverse((o) => {
      if (!o.isLight) return;
      if (o.layers.isEnabled(0)) o.layers.enable(WORLD_LAYER);
      if (o.layers.isEnabled(HAND_LAYER)) o.layers.enable(GUN_LAYER);
    });
  }

  function markGun(camera) {
    let marked = 0;
    camera.traverseVisible((o) => {
      if (!o.isMesh || !o.layers.isEnabled(HAND_LAYER)) return;
      const solid = hidesWhatIsBehind(o);
      solid ? o.layers.enable(GUN_LAYER) : o.layers.disable(GUN_LAYER);
      solid && marked++;
    });
    return marked;
  }

  function drawLayer(renderer, scene, camera, layer) {
    const mask = camera.layers.mask;
    camera.layers.set(layer);
    try {
      renderer.render(scene, camera);
    } finally {
      camera.layers.mask = mask;
    }
  }

  function draw(renderer, scene, camera, gunScene, gunCamera, gl) {
    if (!enabled || !count) return;
    material ||= new ut.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const { background, overrideMaterial } = scene;
    const shadows = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    scene.background = null;
    scene.overrideMaterial = material;
    try {
      if (markGun(camera)) {
        gl.depthRange(0, 0.05);
        drawLayer(renderer, gunScene, gunCamera, GUN_LAYER);
        gl.depthRange(0, 1);
      }
      drawLayer(renderer, scene, camera, WORLD_LAYER);
    } finally {
      gl.depthRange(0, 1);
      scene.background = background;
      scene.overrideMaterial = overrideMaterial;
      renderer.shadowMap.needsUpdate = shadows;
    }
  }

  return {
    mark,
    draw,
    get count() {
      return count;
    },
    get enabled() {
      return enabled;
    },
    set enabled(v) {
      enabled = v;
    },
  };
})();

const SLWarmup = (() => {
  let stage = null;

  async function programsReady(renderer) {
    const { programs } = renderer.info;
    while (!programs.every((program) => program.isReady())) await new Promise((done) => setTimeout(done, 10));
    programs.forEach((program) => program.getUniforms());
  }

  function showEverything(scene) {
    const lit = new Set();
    scene.traverseVisible((o) => o.isLight && lit.add(o));
    const undo = [];
    const set = (o, key, value) => {
      if (o[key] === value) return;
      undo.push([o, key, o[key]]);
      o[key] = value;
    };
    scene.traverse((o) => {
      if (o.isLight) return void set(o, "visible", lit.has(o));
      set(o, "visible", true);
      set(o, "frustumCulled", false);
    });
    return () => undo.reverse().forEach(([o, key, value]) => (o[key] = value));
  }

  function samples() {
    const box = new ut.BoxGeometry(0.1, 0.1, 0.1);
    const white = new ut.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.needsUpdate = true;
    const shapes = [];
    for (const map of [null, white]) {
      const solid = new ut.MeshStandardMaterial({ map });
      shapes.push(new ut.InstancedMesh(box, solid, 1), new ut.Mesh(box, solid));
    }
    shapes.push(new ut.Mesh(box, __G.mats.get("paint_white", { triplanar: true, vertexColors: true })));
    for (const shape of shapes) shape.castShadow = true;
    for (const side of [ut.FrontSide, ut.DoubleSide])
      for (const transparent of [false, true])
        shapes.push(new ut.Mesh(box, new ut.MeshBasicMaterial({ side, transparent, depthWrite: !transparent })));
    shapes.push(new ut.Mesh(box, new ut.MeshBasicMaterial({ map: white, transparent: true, depthWrite: false, fog: false })));
    return shapes;
  }

  function buildStage() {
    const built = new ut.Group();
    built.position.y = -60;
    built.add(...samples());
    for (const build of [SLBossModels.mastiff, SLBossModels.albatross]) {
      const body = new ut.Group();
      built.add(body);
      build(body);
    }
    return built;
  }

  async function run(scene, compile, drawFrame) {
    stage ||= buildStage();
    scene.add(stage);
    const restore = showEverything(scene);
    try {
      await compile();
      drawFrame();
      drawFrame();
    } finally {
      restore();
      stage.removeFromParent();
      stage.traverse((o) => o.geometry && o.geometry.dispose());
    }
  }

  function searchPath({ level, physics }) {
    const from = level.playerStart?.pos;
    if (!from) return;
    const away = ({ pos }) => Math.hypot(pos.x - from.x, pos.z - from.z);
    const [far] = (level.enemySpawns || []).filter((spawn) => spawn.type === "ground").sort((a, b) => away(b) - away(a));
    far && physics.nav.findPath(from, far.pos);
  }

  return { run, programsReady, searchPath };
})();
