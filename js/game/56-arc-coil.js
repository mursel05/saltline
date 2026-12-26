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
  let scratch = null;
  let live = [];
  let hum = null;
  let clock = 0;
  let age = 0;
  let jitterT = 0;
  const contact = new Map();

  function init(game) {
    n = game;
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
    const vector = () => new T.Vector3();
    scratch = {
      muzzle: vector(),
      from: vector(),
      to: vector(),
      along: vector(),
      up: vector(),
      right: vector(),
      tangent: vector(),
      across: vector(),
      points: Array.from({ length: POINTS }, vector),
    };
    n.events.on("game:state", ({ state }) => state !== "playing" && stop());
    n.events.on("player:dead", stop);
  }

  const centre = (e, out = new T.Vector3()) => out.set(e.pos.x, e.pos.y + (e.hitY ?? (e.type === "hound" ? 0.6 : 0)), e.pos.z);
  const radius = (e) => (e.isBoss ? Math.sqrt(e.hitR2 || 1.7) : 0);
  const inRange = (from, e, range) => from.distanceTo(centre(e)) - radius(e) <= range;

  function strikePart(from, enemy, range, aim, cone) {
    const found = n.enemies.nearestPart(enemy, from, range, aim, cone);
    if (!found) return null;
    const dir = found.point.clone().sub(from);
    const dist = dir.length();
    dist > 1e-3 ? dir.divideScalar(dist) : dir.copy(found.normal).negate();
    return { dir, hit: { ...found, dist } };
  }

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
    if (direct && (direct.enemy.hitParts ? direct.dist <= range : inRange(origin, direct.enemy, range))) return { dir, hit: direct };
    let best = null;
    let closest = SPEC.cone;
    for (const e of n.enemies.list) {
      if (!e.alive) continue;
      if (e.hitParts) {
        const found = strikePart(origin, e, range, dir, SPEC.cone);
        const cos = found ? found.dir.dot(dir) : -1;
        if (cos >= closest) ((closest = cos), (best = found));
        continue;
      }
      if (!inRange(origin, e, range)) continue;
      const at = centre(e);
      const cos = at.clone().sub(origin).normalize().dot(dir);
      if (cos < closest || !n.physics.lineOfSight(origin, at)) continue;
      closest = cos;
      best = { enemy: e };
    }
    return best && (best.hit ? best : strike(origin, best.enemy));
  }

  function findJumps(target, from) {
    return n.enemies.list
      .filter((e) => e !== target && e.alive)
      .map((e) => {
        if (e.hitParts) {
          const part = strikePart(from, e, SPEC.jumpRange);
          return part && { part, dist: part.hit.dist };
        }
        const at = centre(e);
        const dist = from.distanceTo(at);
        return dist <= SPEC.jumpRange && n.physics.lineOfSight(from, at) && { enemy: e, dist };
      })
      .filter(Boolean)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, SPEC.jumps)
      .map((o) => o.part || strike(from, o.enemy));
  }

  const plain = (hit) => (hit.part === "weak" && !hit.enemy.isBoss ? { ...hit, part: "body" } : hit);

  function touch(enemy) {
    const c = contact.get(enemy);
    if (!c || clock - c.last > SPEC.contactGap) return contact.set(enemy, { from: clock, last: clock });
    c.last = clock;
    if (clock - c.from >= SPEC.contact - 1e-3 && n.enemies.stun(enemy, SPEC.stun)) contact.delete(enemy);
  }

  function findMine({ origin, dir, def }, target, wall) {
    const aimed = SLVariants.mineHit(origin, dir, Math.min(target ? target.hit.dist : def.range, wall ? wall.dist : Infinity));
    if (aimed) return { hit: aimed, dir };
    const bent = target && SLVariants.mineHit(origin, target.dir, target.hit.dist);
    return bent ? { hit: bent, dir: target.dir } : null;
  }

  function hitObject({ origin, dir, def }, wall) {
    if (!wall) return origin.clone().addScaledVector(dir, SPEC.idleLength);
    const { point, normal, dist, surface, box } = wall;
    const breakable = SLMissionTypes.shootables.has(box) || n.explosives.items.some((o) => o.alive && o.box === box);
    breakable && n.events.emit("impact", { point, normal, dist, surface, enemy: null, dir, from: "player", box, damage: def.damage, sparks: def.hitSparks });
    return point.clone();
  }

  function fire(shot) {
    if (!n.player.alive) return stop();
    const { origin, dir, def } = shot;
    const wall = n.physics.raycast(origin, dir, def.range);
    const target = findTarget(shot, def.range, wall);
    const mine = findMine(shot, target, wall);
    live = [];
    if (mine) live.push({ to: SLVariants.shootMine(mine.hit, mine.dir).point });
    else if (target) {
      const { enemy, point } = target.hit;
      const from = enemy.hitParts ? point.clone() : centre(enemy);
      const jumps = findJumps(enemy, from);
      const start = from.clone().sub(enemy.pos);
      live.push({ enemy, offset: point.clone().sub(enemy.pos) });
      for (const { hit } of jumps) live.push({ source: enemy, start, enemy: hit.enemy, offset: hit.point.clone().sub(hit.enemy.pos) });
      const result = n.combat.hitEnemy(plain(target.hit), target.dir, { damage: def.damage, weak: def.weak, shot });
      result.blocked || result.killed || touch(enemy);
      for (const { hit, dir: way } of jumps) n.combat.hitEnemy(plain(hit), way, { damage: def.damage * SPEC.jumpShare, weak: def.weak, shot });
      n.render.lightPool.flash(point, 0x5fa8ff, 14, 6, 0.1);
    } else live.push({ to: hitObject(shot, wall) });
    if (!n.player.alive) return stop();
    age = 0;
    hum ||= n.audio.loop("relay_hum", { gain: 0.9, pitch: 2.4, fade: 14, bus: "gun" });
    draw();
  }

  function draw() {
    const eye = n.camera.position;
    const { muzzle, from, to, along, up, right, tangent, across, points } = scratch;
    n.weapon.muzzleWorld(muzzle);
    arcs.forEach(({ mesh, width, bend }, i) => {
      const arc = live[i];
      mesh.visible = !!arc;
      if (!arc) return;
      arc.source ? from.copy(arc.source.pos).add(arc.start) : from.copy(muzzle);
      arc.enemy ? to.copy(arc.enemy.pos).add(arc.offset) : to.copy(arc.to);
      along.subVectors(to, from);
      const length = along.length();
      const size = Math.min(0.16, length * 0.07);
      Math.abs(along.y) > length * 0.9 ? up.set(1, 0, 0) : up.set(0, 1, 0);
      right.crossVectors(along, up).normalize();
      up.crossVectors(right, along).normalize();
      bend.forEach(([x, y], k) => {
        const t = k / (POINTS - 1);
        const free = Math.min(1, Math.sin(Math.PI * t) * 1.6) * size;
        points[k].copy(from).addScaledVector(along, t).addScaledVector(right, x * free).addScaledVector(up, y * free);
      });
      const position = mesh.geometry.attributes.position;
      points.forEach((p, k) => {
        tangent.subVectors(points[Math.min(POINTS - 1, k + 1)], points[Math.max(0, k - 1)]);
        across.subVectors(eye, p);
        across.crossVectors(tangent, across).normalize().multiplyScalar(width * 0.5);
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

  SLSpecialFire.register("arc", { init, fire, update, clear });
  return { SPEC };
})();
