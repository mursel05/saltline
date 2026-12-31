const SLLauncher = (() => {
  const SPEC = {
    speed: 28,
    lift: 0.08,
    gravity: 13,
    keep: 0.45,
    bounces: 1,
    fuse: 2.5,
    radius: 4.5,
    size: 1.1,
    clearance: 0.25,
    fromMuzzle: 0.1,
  };
  const grenades = [];
  let n = null;
  let T = null;
  let root = null;
  let parts = null;

  function init(game) {
    n = game;
    T = n.THREE;
    root = new T.Group();
    root.name = "launcher";
    n.scene.add(root);
    const along = (geo, z) => geo.rotateX(Math.PI / 2).translate(0, 0, z);
    const metal = new T.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.45, metalness: 0.7 });
    const orange = new T.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.6, metalness: 0.1 });
    parts = [
      [along(new T.CylinderGeometry(0.036, 0.036, 0.08, 12), -0.02), metal],
      [new T.SphereGeometry(0.036, 12, 8).translate(0, 0, 0.02), orange],
    ];
    n.events.on("player:dead", clear);
  }

  function play(name, pos, gain, pitch) {
    n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.05 });
  }

  function draw(g) {
    g.mesh.position.copy(g.pos).addScaledVector(g.offset, Math.max(0, 1 - g.age / SPEC.fromMuzzle));
    g.mesh.rotation.x = g.pitch - g.age * 9;
  }

  function remove(g) {
    const i = grenades.indexOf(g);
    i >= 0 && grenades.splice(i, 1);
    root.remove(g.mesh);
  }

  function fire(shot) {
    const mesh = new T.Group();
    for (const [geometry, material] of parts) mesh.add(Object.assign(new T.Mesh(geometry, material), { castShadow: !0 }));
    const vel = shot.dir.clone().multiplyScalar(SPEC.speed);
    vel.y += SPEC.speed * SPEC.lift;
    mesh.rotation.order = "YXZ";
    mesh.rotation.y = Math.atan2(shot.dir.x, shot.dir.z);
    const g = {
      shot,
      mesh,
      vel,
      age: 0,
      bounces: 0,
      gravity: SPEC.gravity,
      pitch: -Math.asin(Math.max(-1, Math.min(1, shot.dir.y))),
      pos: shot.origin.clone(),
      offset: shot.muzzle.clone().sub(shot.origin),
    };
    grenades.push(g);
    root.add(mesh);
    draw(g);
  }

  function detonate(g, at = g.pos, direct) {
    remove(g);
    SLThrow.blast(at.clone(), { radius: SPEC.radius, damage: g.shot.def.damage, size: SPEC.size, source: "launcher", shot: g.shot, direct });
  }

  function clearOf({ point, normal }, vel) {
    const from = point.clone().addScaledVector(vel, -1e-3 / vel.length());
    const wall = n.physics.raycast(from, normal, SPEC.clearance);
    return from.addScaledVector(normal, wall ? wall.dist / 2 : SPEC.clearance);
  }

  function strike(g, { kind, hit }) {
    if (kind === "water") {
      play("impact_water", hit.point, 0.8, 0.8);
      remove(g);
      return "stop";
    }
    if (kind === "mine") {
      SLVariants.shootMine(hit, g.vel.clone().normalize());
      if (!grenades.includes(g)) return "stop";
    }
    if (kind !== "wall") return (detonate(g, hit.point, hit.enemy && hit.enemy.isBoss ? hit.enemy : null), "stop");
    if (g.bounces >= SPEC.bounces) return (detonate(g, clearOf(hit, g.vel)), "stop");
    g.bounces++;
    g.vel.addScaledVector(hit.normal, -2 * g.vel.dot(hit.normal)).multiplyScalar(SPEC.keep);
    play(hit.box ? "shell_bounce_metal" : "shell_bounce", hit.point, 1, 0.5);
    return "redirect";
  }

  function update(dt) {
    for (const g of [...grenades]) {
      if (!grenades.includes(g)) continue;
      SLSpecialFire.fly(g, Math.min(dt, Math.max(0, SPEC.fuse - g.age)), (contact) => strike(g, contact));
      if (!grenades.includes(g)) continue;
      g.age += dt;
      g.age >= SPEC.fuse ? detonate(g) : draw(g);
    }
  }

  function clear() {
    for (const g of [...grenades]) remove(g);
  }

  SLSpecialFire.register("grenade", { init, fire, update, clear });

  return { SPEC, grenades };
})();
