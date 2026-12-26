const SLAreas = (() => {
  const areas = new Map();
  let n = null;
  let current = "yard";
  let pending = null;

  function dispose(root) {
    root.removeFromParent();
    root.traverse((o) => {
      o.geometry && o.geometry.dispose();
      o.isInstancedMesh && o.dispose();
    });
  }

  function disposeLevel(level) {
    dispose(level.root);
    level.disposables.forEach((d) => d.dispose());
  }

  async function build(id) {
    const area = areas.get(id);
    n.physics.setArea(area.shape);
    const before = new Set(n.scene.children);
    try {
      n.level = await area.create(n);
      n.backdrop.setArea(id);
      n.ground.setArea(id, area.shape);
      n.physics.build();
      n.explosives = yE(n);
      current = id;
      n.render.followShadow(!!area.followShadow);
    } catch (e) {
      n.scene.children.filter((c) => !before.has(c)).forEach(dispose);
      throw e;
    }
  }

  async function dress(scene) {
    bootCover(!0);
    try {
      await fa(areas.get(current).label, 0.4);
      SLScenes.stage(scene);
      await fa(areas.get(current).label, 0.7);
      await n.render.warmAgain();
      return !0;
    } finally {
      bootCover(!1);
    }
  }

  async function swap(id, scene) {
    const previous = current;
    const { label } = areas.get(id);
    bootCover(!0);
    try {
      await fa(label, 0.1);
      n.game.clearField();
      SLScenes.unstage();
      n.explosives.dispose();
      disposeLevel(n.level);
      let ok = !0;
      try {
        await build(id);
      } catch (e) {
        console.error(`[areas] "${id}" failed`, e);
        ok = !1;
        await build(previous);
      }
      ok && SLScenes.stage(scene);
      await fa(label, 0.7);
      await n.render.onLevelReady();
      n.game.areaChanged();
      return ok;
    } finally {
      bootCover(!1);
    }
  }

  function isReady(id, scene = null) {
    if (pending || id !== current) return !1;
    SLScenes.isStaged(scene) || SLScenes.unstage();
    return SLScenes.isStaged(scene);
  }

  function ensure(id, scene = null) {
    if (pending) return pending.id === id && pending.scene === scene ? pending.done : pending.done.then(() => ensure(id, scene));
    if (isReady(id, scene)) return Promise.resolve(!0);
    const work = id === current ? dress(scene) : swap(id, scene);
    pending = { id, scene, done: work.finally(() => (pending = null)) };
    return pending.done;
  }

  return {
    init(game) {
      n = game;
    },
    register: (id, area) => areas.set(id, area),
    get: (id) => areas.get(id),
    exit: (id = current) => areas.get(id).exit,
    ensure,
    isReady,
    dispose,
    get current() {
      return current;
    },
    get busy() {
      return !!pending;
    },
  };
})();

SLAreas.register("yard", {
  label: "Back to the terminal",
  place: "Berth 4",
  hold: "Hold the berth",
  exit: { name: "boat", label: "Boat", cue: "boat", early: "the boat will not leave yet" },
  shape: YARD_SHAPE,
  create: Pg,
});
