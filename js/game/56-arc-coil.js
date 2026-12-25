const SLArcCoil = (() => {
  const SPEC = {
    cone: Math.cos((6 * Math.PI) / 180),
    jumps: 2,
    jumpRange: 5,
    jumpShare: 0.5,
    contact: 0.8,
    contactGap: 0.3,
    stun: 1.2,
    idleLength: 3.5,
  };
  const POINTS = 12;
  const JITTER_EVERY = 0.035;
  const HOLD = 0.15;

  let n = null;
  let T = null;
  let arcs = [];
  let live = [];
  let hum = null;
  let clock = 0;
  let age = 0;
  let jitterT = 0;
  const contact = new Map();

  function init() {
    if (n) return;
    n = window.__G;
    T = n.THREE;
    const root = new T.Group();
    root.name = "arc-coil";
    const mat = new T.MeshBasicMaterial({
      color: new T.Color().setRGB(1.1, 2.6, 5.5),
      transparent: !0,
      depthWrite: !1,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    });
    arcs = Array.from({ length: SPEC.jumps + 1 }, (_, i) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(new Float32Array(POINTS * 6), 3).setUsage(T.DynamicDrawUsage));
      const index = [];
      for (let k = 0; k < POINTS - 1; k++) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
      geo.setIndex(index);
      const mesh = new T.Mesh(geo, mat);
      mesh.frustumCulled = !1;
      mesh.visible = !1;
      root.add(mesh);
      return { mesh, width: i ? 0.011 : 0.016, bend: Array.from({ length: POINTS }, () => [0, 0]) };
    });
    n.scene.add(root);
    n.events.on("game:state", ({ state }) => state !== "playing" && stop());
    n.events.on("player:dead", stop);
  }

  const centre = (e) => new T.Vector3(e.pos.x, e.pos.y + (e.hitY ?? (e.type === "hound" ? 0.6 : 0)), e.pos.z);
  const radius = (e) => (e.isBoss ? Math.sqrt(e.hitR2 || 1.7) : 0);
  const inRange = (from, e, range) => from.distanceTo(centre(e)) - radius(e) <= range;

  function strike(from, enemy) {
    const point = centre(enemy);
    const dir = point.clone().sub(from);
    const dist = dir.length() || 1e-3;
    dir.divideScalar(dist);
    const others = new Set(n.enemies.list.filter((e) => e !== enemy));
    const hit = n.enemies.raycast(from, dir, dist + 2, others);
    return { dir, hit: hit || { enemy, point, normal: dir.clone().negate(), dist, part: "body" } };
  }

  function findTarget({ origin, dir }, range, wall) {
    const direct = n.enemies.raycast(origin, dir, wall ? wall.dist : range);
    if (direct && inRange(origin, direct.enemy, range)) return { dir, hit: direct };
    let best = null;
    let closest = SPEC.cone;
    for (const e of n.enemies.list) {
      if (!e.alive || !inRange(origin, e, range)) continue;
      const at = centre(e);
      const cos = at.clone().sub(origin).normalize().dot(dir);
      if (cos < closest || !n.physics.lineOfSight(origin, at)) continue;
      closest = cos;
      best = e;
    }
    return best && strike(origin, best);
  }

  function findJumps(target) {
    const from = centre(target);
    return n.enemies.list
      .filter((e) => e !== target && e.alive)
      .map((e) => ({ enemy: e, at: centre(e) }))
      .map((o) => ({ ...o, dist: from.distanceTo(o.at) }))
      .filter((o) => o.dist <= SPEC.jumpRange && n.physics.lineOfSight(from, o.at))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, SPEC.jumps)
      .map((o) => o.enemy);
  }

  const plain = (hit) => (hit.part === "weak" && !hit.enemy.isBoss ? { ...hit, part: "body" } : hit);

  function touch(enemy) {
    const c = contact.get(enemy);
    if (!c || clock - c.last > SPEC.contactGap) return contact.set(enemy, { from: clock, last: clock });
    c.last = clock;
    if (clock - c.from >= SPEC.contact - 1e-3 && n.enemies.stun(enemy, SPEC.stun)) contact.delete(enemy);
  }

  function hitObject({ origin, dir, def }, wall) {
    const mine = SLVariants.mineHit(origin, dir, wall ? wall.dist : def.range);
    if (mine) return SLVariants.shootMine(mine, dir).point;
    if (!wall) return origin.clone().addScaledVector(dir, SPEC.idleLength);
    const { point, normal, dist, surface, box } = wall;
    const breakable = SLMissionTypes.shootables.has(box) || n.explosives.items.some((o) => o.alive && o.box === box);
    breakable && n.events.emit("impact", { point, normal, dist, surface, enemy: null, dir, from: "player", box, damage: def.damage, sparks: def.hitSparks });
    return point.clone();
  }

  function fire(shot) {
    init();
    const { origin, dir, def } = shot;
    const wall = n.physics.raycast(origin, dir, def.range);
    const target = findTarget(shot, def.range, wall);
    live = [];
    if (target) {
      const { enemy, point } = target.hit;
      const from = centre(enemy);
      const jumps = findJumps(enemy).map((e) => strike(from, e));
      live.push({ enemy, offset: point.clone().sub(enemy.pos) });
      for (const { hit } of jumps) live.push({ source: enemy, enemy: hit.enemy, offset: hit.point.clone().sub(hit.enemy.pos) });
      const result = n.combat.hitEnemy(plain(target.hit), target.dir, { damage: def.damage, weak: def.weak, shot });
      result.blocked || result.killed || touch(enemy);
      for (const { hit, dir: way } of jumps) n.combat.hitEnemy(plain(hit), way, { damage: def.damage * SPEC.jumpShare, weak: def.weak, shot });
      n.render.lightPool.flash(point, 0x5fa8ff, 14, 6, 0.1);
    } else live.push({ to: hitObject(shot, wall) });
    age = 0;
    hum ||= n.audio.loop("relay_hum", { gain: 0.9, pitch: 2.4, fade: 14, bus: "gun" });
    draw();
  }

  function draw() {
    const eye = n.camera.position;
    const muzzle = n.weapon.muzzleWorld(new T.Vector3());
    arcs.forEach(({ mesh, width, bend }, i) => {
      const arc = live[i];
      mesh.visible = !!arc;
      if (!arc) return;
      const from = arc.source ? centre(arc.source) : muzzle;
      const to = arc.enemy ? arc.enemy.pos.clone().add(arc.offset) : arc.to;
      const along = to.clone().sub(from);
      const size = Math.min(0.16, along.length() * 0.07);
      const up = Math.abs(along.y) > along.length() * 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const right = along.clone().cross(up).normalize();
      up.copy(right).cross(along).normalize();
      const points = bend.map(([x, y], k) => {
        const t = k / (POINTS - 1);
        const free = Math.min(1, Math.sin(Math.PI * t) * 1.6) * size;
        return from.clone().addScaledVector(along, t).addScaledVector(right, x * free).addScaledVector(up, y * free);
      });
      const position = mesh.geometry.attributes.position;
      points.forEach((p, k) => {
        const tangent = points[Math.min(POINTS - 1, k + 1)].clone().sub(points[Math.max(0, k - 1)]);
        const across = tangent.cross(eye.clone().sub(p)).normalize().multiplyScalar(width * 0.5);
        position.setXYZ(k * 2, p.x + across.x, p.y + across.y, p.z + across.z);
        position.setXYZ(k * 2 + 1, p.x - across.x, p.y - across.y, p.z - across.z);
      });
      position.needsUpdate = !0;
    });
  }

  function stop() {
    live = [];
    for (const { mesh } of arcs) mesh.visible = !1;
    hum && hum.stop();
    hum = null;
  }

  function clear() {
    stop();
    contact.clear();
  }

  function glow() {
    const { def, slot } = n.weapon.rigs.rifle;
    const coil = def.fire === "arc" && SLArsenal.glowOf(def.gunId);
    if (!coil) return;
    const heat = 1 - Math.max(0, slot.ammo) / def.magSize;
    coil.emissive.setRGB(1, 0.24, 0.04).multiplyScalar(0.05 + heat * heat * 3.5);
  }

  function update(dt) {
    if (!n) return;
    clock += dt;
    glow();
    if (!live.length) return;
    age += dt;
    if (!n.input.fire || n.weapon.state === "switching" || age > Math.max(HOLD, dt * 2)) return stop();
    jitterT -= dt;
    if (jitterT <= 0) {
      jitterT = JITTER_EVERY;
      for (const { bend } of arcs) for (const b of bend) ((b[0] = Math.random() * 2 - 1), (b[1] = Math.random() * 2 - 1));
    }
    draw();
  }

  SLSpecialFire.register("arc", { fire, update, clear });
  return { SPEC };
})();
