const SLHarpoon = (() => {
  const SPEC = {
    speed: 80,
    gravity: 5,
    pierce: 4,
    keep: 0.8,
    fromMuzzle: 0.1,
    maxFlight: 8,
    embed: 0.08,
    reach: 1.6,
    outOfReach: 2.2,
    dropAfter: 1,
    rest: 0.03,
    most: 24,
  };
  const GUN = "hp1";
  const bolts = [];
  let n = null;
  let T = null;
  let root = null;
  let parts = null;

  function init(game) {
    n = game;
    T = n.THREE;
    root = new T.Group();
    root.name = "harpoon";
    n.scene.add(root);
    const along = (geo, z) => geo.rotateX(Math.PI / 2).translate(0, 0, z);
    const metal = new T.MeshStandardMaterial({ color: 0xaeb4ba, roughness: 0.4, metalness: 0.8 });
    const orange = new T.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.6, metalness: 0.1 });
    parts = [
      [SLGeo.merge([along(new T.CylinderGeometry(0.013, 0.013, 0.52, 8), -0.33), along(new T.ConeGeometry(0.032, 0.09, 4), -0.045)]), metal],
      [SLGeo.merge([new T.BoxGeometry(0.075, 0.006, 0.11).translate(0, 0, -0.55), new T.BoxGeometry(0.006, 0.075, 0.11).translate(0, 0, -0.55)]), orange],
    ];
  }

  function syncTip() {
    const slot = n.weapon && n.weapon.rigs && n.weapon.rigs.rifle.slot;
    slot && slot.gunId === GUN && SLArsenal.showTip(GUN, slot.ammo > 0);
  }

  function draw(bolt) {
    const { mesh, pos, aim, offset, state, age } = bolt;
    mesh.position.copy(pos);
    state === "flying" && mesh.position.addScaledVector(offset, Math.max(0, 1 - age / SPEC.fromMuzzle));
    state === "stuck" && mesh.position.addScaledVector(aim, SPEC.embed);
    mesh.lookAt(mesh.position.x + aim.x, mesh.position.y + aim.y, mesh.position.z + aim.z);
  }

  function remove(bolt) {
    const i = bolts.indexOf(bolt);
    i >= 0 && bolts.splice(i, 1);
    root.remove(bolt.mesh);
  }

  function fire(shot) {
    const mesh = new T.Group();
    for (const [geometry, material] of parts) mesh.add(Object.assign(new T.Mesh(geometry, material), { castShadow: !0 }));
    const vel = shot.dir.clone().multiplyScalar(SPEC.speed);
    const bolt = {
      shot,
      mesh,
      state: "flying",
      age: 0,
      hits: 0,
      skip: new Set(),
      gravity: SPEC.gravity,
      pos: shot.origin.clone(),
      vel,
      aim: shot.dir.clone(),
      offset: shot.muzzle.clone().sub(shot.origin),
    };
    bolts.length >= SPEC.most && remove(bolts[0]);
    bolts.push(bolt);
    root.add(mesh);
    draw(bolt);
    syncTip();
  }

  function drop(bolt) {
    bolt.state === "stuck" && bolt.pos.addScaledVector(bolt.normal, 0.1);
    const { x, z } = bolt.pos;
    const { area } = n.physics;
    const ground = n.physics.groundHeight(x, z, bolt.pos.y + 0.01);
    const floor = area.landHeight && !area.groundAt(x, z) ? Math.max(ground, area.landHeight(x, z)) : ground;
    if (floor <= area.seaY) return remove(bolt);
    bolt.state = "falling";
    bolt.floor = floor + SPEC.rest;
    bolt.fall = 0;
    bolt.aim.y = 0;
    bolt.aim.lengthSq() < 1e-6 && bolt.aim.set(1, 0, 0);
    bolt.aim.normalize();
  }

  function stick(bolt, hit, dir) {
    const out = hit.point.clone().addScaledVector(hit.normal, 0.2);
    const height = hit.point.y - n.physics.groundHeight(out.x, out.z, hit.point.y + 0.01);
    bolt.state = "stuck";
    bolt.box = hit.box;
    bolt.normal = hit.normal.clone();
    bolt.aim.copy(dir);
    bolt.wait = hit.box?.moves ? 0 : height > SPEC.outOfReach ? SPEC.dropAfter : Infinity;
  }

  function strike(bolt, { kind, hit }) {
    const dir = bolt.vel.clone().normalize();
    bolt.aim.copy(dir);
    if (kind === "water") return (remove(bolt), "stop");
    if (kind === "mine") return (SLVariants.shootMine(hit, dir), drop(bolt), "stop");
    const { def, origin } = bolt.shot;
    const dist = origin.distanceTo(hit.point);
    if (kind === "wall") {
      n.events.emit("impact", { point: hit.point, normal: hit.normal, dist, surface: hit.surface, enemy: null, dir, from: "player", box: hit.box, damage: def.damage });
      stick(bolt, hit, dir);
      return "stop";
    }
    bolt.skip.add(hit.enemy);
    const damage = def.damage * SPEC.keep ** bolt.hits++;
    n.combat.hitEnemy({ ...hit, dist }, dir, { damage, weak: def.weak, throughShield: !0, shot: bolt.shot });
    if (bolt.hits < SPEC.pierce && !hit.enemy.isBoss) return "pass";
    drop(bolt);
    return "stop";
  }

  function pickUp(bolt) {
    const slot = n.weapon.rigs.rifle.slot;
    const p = n.player;
    if (bolt.state === "flying" || !p.alive || slot.gunId !== GUN || slot.reserve >= slot.carry.max) return;
    const above = bolt.pos.y - p.pos.y;
    if (Math.hypot(bolt.pos.x - p.pos.x, bolt.pos.z - p.pos.z) > SPEC.reach || above < -1 || above > SPEC.outOfReach + 0.2) return;
    slot.reserve++;
    remove(bolt);
    n.audio && n.audio.play && n.audio.play("reload_magin", { gain: 0.8, pitch: 0.8 });
  }

  function update(dt) {
    for (const bolt of [...bolts]) {
      if (bolt.state === "flying") {
        bolt.age += dt;
        bolt.age > SPEC.maxFlight ? remove(bolt) : SLSpecialFire.fly(bolt, dt, (contact) => strike(bolt, contact));
        bolt.state === "flying" && bolt.aim.copy(bolt.vel).normalize();
      } else if (bolt.state === "stuck") {
        bolt.wait -= dt;
        (bolt.wait <= 0 || (bolt.box && !n.physics.boxes.includes(bolt.box))) && drop(bolt);
      } else if (bolt.state === "falling") {
        bolt.fall += 9.8 * dt;
        bolt.pos.y = Math.max(bolt.floor, bolt.pos.y - bolt.fall * dt);
        bolt.pos.y <= bolt.floor && (bolt.state = "lying");
      }
      if (!bolts.includes(bolt)) continue;
      draw(bolt);
      pickUp(bolt);
    }
    syncTip();
  }

  function clear() {
    for (const bolt of [...bolts]) remove(bolt);
    syncTip();
  }

  SLSpecialFire.register("harpoon", { init, fire, update, clear });

  return { SPEC, bolts };
})();
