const SLEquip = (() => {
  const ITEMS = [
    {
      id: "barrier",
      name: "Cover barrier",
      kind: "Deployable cover",
      blurb: "A waist-high steel wall. Crouch behind it, stand to shoot over it.",
      unlock: 0,
      hp: 480,
      reach: 1.7,
    },
    {
      id: "turret",
      name: "Sentry turret",
      kind: "Auto-turret",
      blurb: "Tracks and shoots machines in sight. Holds fire until the alarm goes up.",
      unlock: 2,
      hp: 150,
      reach: 1.6,
      ammo: 160,
      range: 24,
      damage: 11,
      rate: 7,
      accuracy: 0.8,
      turn: 5.5,
    },
  ];
  const WALL = { w: 2.3, h: 1.18, d: 0.3 };
  const MAX = 1;
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

  let n = null;
  let T = null;
  let root = null;
  let mats = null;
  let item = ITEMS[0];
  let count = MAX;
  const placed = [];

  function init(game) {
    n = game;
    T = n.THREE;
    root = new T.Group();
    root.name = "equipment";
    n.scene.add(root);
    mats = {
      steel: new T.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.5, metalness: 0.6 }),
      dark: new T.MeshStandardMaterial({ color: 0x1c1f23, roughness: 0.6, metalness: 0.5 }),
      stripe: new T.MeshStandardMaterial({ color: 0xd89a2b, roughness: 0.65, metalness: 0.15 }),
    };
    n.events.on("impact", (ev) => {
      if (!ev || ev.from !== "enemy" || !ev.box) return;
      const b = placed.find((p) => p.box === ev.box);
      b && hurt(b, 8);
    });
    n.events.on("explosion", (ev) => {
      if (!ev || !ev.pos) return;
      const r = (ev.size || 1) * 3;
      for (const p of placed.slice()) {
        const d = p.pos.distanceTo(p.pos.clone().set(ev.pos.x, ev.pos.y, ev.pos.z));
        d < r && hurt(p, 90 * (1 - d / r));
      }
    });
  }

  function play(name, pos, gain = 1, pitch = 1) {
    try {
      n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.04 });
    } catch {}
  }

  function mesh(w, h, d, mat, parent, x, y, z) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = !0;
    parent.add(m);
    return m;
  }

  function barrierModel() {
    const g = new T.Group();
    const { w, h, d } = WALL;
    for (const s of [-1, 0, 1]) mesh(w / 3 - 0.02, h - 0.14, 0.09, mats.steel, g, (s * w) / 3, h / 2 + 0.03, 0);
    mesh(w, 0.07, 0.14, mats.stripe, g, 0, h - 0.035, 0);
    mesh(w, 0.08, 0.16, mats.dark, g, 0, 0.04, 0);
    for (const s of [-1, 1]) {
      mesh(0.07, h, 0.13, mats.dark, g, s * (w / 2 - 0.035), h / 2, 0);
      const leg = mesh(0.06, 0.95, 0.05, mats.dark, g, s * (w / 2 - 0.3), 0.42, 0.17);
      leg.rotation.x = -0.42;
    }
    return { group: g };
  }

  function turretModel() {
    const g = new T.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const leg = new T.Mesh(new T.CylinderGeometry(0.022, 0.028, 0.66, 8), mats.dark);
      leg.position.set(Math.sin(a) * 0.2, 0.28, Math.cos(a) * 0.2);
      leg.rotation.set(Math.cos(a) * -0.62, 0, Math.sin(a) * 0.62);
      leg.castShadow = !0;
      g.add(leg);
    }
    const post = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.2, 12), mats.steel);
    post.position.y = 0.6;
    g.add(post);
    const head = new T.Group();
    head.position.y = 0.8;
    g.add(head);
    mesh(0.2, 0.2, 0.34, mats.steel, head, 0, 0, 0);
    mesh(0.21, 0.04, 0.2, mats.stripe, head, 0, 0.1, -0.03);
    mesh(0.13, 0.17, 0.2, mats.dark, head, 0.17, -0.02, 0);
    const barrel = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.42, 12), mats.dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, 0.36);
    barrel.castShadow = !0;
    head.add(barrel);
    const eyeMat = new T.MeshBasicMaterial({ color: 0x47c8ff });
    const eye = new T.Mesh(new T.SphereGeometry(0.026, 10, 8), eyeMat);
    eye.position.set(-0.06, 0.05, 0.175);
    head.add(eye);
    return { group: g, head, eyeMat };
  }

  function spot() {
    const p = n.player;
    const f = { x: -Math.sin(p.yaw), z: -Math.cos(p.yaw) };
    const x = p.pos.x + f.x * item.reach;
    const z = p.pos.z + f.z * item.reach;
    const y = n.physics.groundHeight(x, z, p.pos.y + 0.6);
    if (Math.abs(y - p.pos.y) > 0.5) return null;
    const along = Math.abs(f.x) > Math.abs(f.z);
    const sides = item.id === "barrier" ? [-1, 0, 1] : [0];
    const from = new T.Vector3(p.pos.x, p.pos.y + 0.7, p.pos.z);
    for (const s of sides) {
      const off = s * (WALL.w / 2 - 0.15);
      const to = new T.Vector3(x + (along ? 0 : off), y + 0.7, z + (along ? off : 0));
      if (!n.physics.lineOfSight(from, to)) return null;
      const g = n.physics.groundHeight(to.x, to.z, p.pos.y + 0.6);
      if (Math.abs(g - y) > 0.35) return null;
    }
    const yaw = item.id === "barrier" ? (along ? (f.x > 0 ? -Math.PI / 2 : Math.PI / 2) : f.z > 0 ? Math.PI : 0) : Math.atan2(f.x, f.z);
    return { pos: new T.Vector3(x, y, z), yaw, along };
  }

  function place() {
    const p = n.player;
    if (!count) return n.hud.message(`No ${item.name.toLowerCase()} left`, 1.4);
    if (!p.alive || p.carry) return;
    const s = p.onGround === !1 ? null : spot();
    if (!s) return n.hud.message("No room here", 1.4);
    const m = item.id === "barrier" ? barrierModel() : turretModel();
    m.group.position.copy(s.pos);
    m.group.rotation.y = s.yaw;
    root.add(m.group);
    const e = { item, pos: s.pos, yaw: s.yaw, hp: item.hp, model: m, box: null, ammo: item.ammo || 0, cool: 0.6, scanT: 0, hurtT: 0.5, target: null, aim: 0, pitch: 0, kills: 0 };
    if (item.id === "barrier") {
      const hx = (s.along ? WALL.d : WALL.w) / 2;
      const hz = (s.along ? WALL.w : WALL.d) / 2;
      e.box = n.physics.addBox(new T.Vector3(s.pos.x - hx, s.pos.y, s.pos.z - hz), new T.Vector3(s.pos.x + hx, s.pos.y + WALL.h, s.pos.z + hz), { surface: "metal", noNav: !0 });
    }
    placed.push(e);
    count--;
    play("container_bang", s.pos, 0.5, 1.7);
    play("gear_rustle", s.pos, 0.9, 0.9);
    n.hud.message(`${item.name} placed`, 1.4);
    n.events.emit("equipment:placed", { id: item.id, pos: s.pos });
  }

  function remove(e) {
    const i = placed.indexOf(e);
    i >= 0 && placed.splice(i, 1);
    root.remove(e.model.group);
    e.model.group.traverse((o) => o.geometry && o.geometry.dispose());
    e.model.eyeMat && e.model.eyeMat.dispose();
    e.box && n.physics.removeBox(e.box);
    e.box = null;
  }

  function hurt(e, amount) {
    e.hp -= amount;
    if (e.hp > 0) return;
    const at = e.pos.clone();
    at.y += 0.6;
    n.fx.sparks(at, new T.Vector3(0, 1, 0), 18);
    n.fx.smoke(at, { size: 0.8, life: 2 });
    play("impact_metal", at, 1, 0.5);
    n.hud.message(`${e.item.name} destroyed`, 1.8);
    remove(e);
  }

  function muzzle(e, out) {
    const c = Math.cos(e.pitch);
    out.set(e.pos.x + Math.sin(e.yaw) * c * 0.6, e.pos.y + 0.8 + Math.sin(e.pitch) * 0.6, e.pos.z + Math.cos(e.yaw) * c * 0.6);
    return out;
  }

  function center(enemy, out) {
    return out.copy(enemy.pos).setY(enemy.pos.y + (enemy.isBoss ? enemy.hitY || 1.4 : enemy.type === "hound" ? 0.6 : 0));
  }

  const usable = (e) => e.alive && !e.passive && e.active !== !1;

  function pickTarget(e) {
    const from = new T.Vector3(e.pos.x, e.pos.y + 0.9, e.pos.z);
    const at = new T.Vector3();
    let best = null;
    let bd = e.item.range;
    for (const t of n.enemies.list) {
      if (!usable(t)) continue;
      const d = center(t, at).distanceTo(from);
      if (d < bd && n.physics.lineOfSight(from, at)) ((bd = d), (best = t));
    }
    return best;
  }

  function drain(e) {
    const from = new T.Vector3(e.pos.x, e.pos.y + 0.8, e.pos.z);
    const at = new T.Vector3();
    let dmg = 0;
    for (const t of n.enemies.list) {
      if (!usable(t) || t.mode !== "engage") continue;
      const d = center(t, at).distanceTo(from);
      if (d < 16 && n.physics.lineOfSight(from, at)) dmg += (t.isBoss ? 9 : t.type === "hound" ? 3.2 : 2) * (d < 5 ? 1.8 : 1);
    }
    dmg && hurt(e, dmg);
  }

  function fire(e) {
    const from = muzzle(e, new T.Vector3());
    const at = center(e.target, new T.Vector3());
    const dir = at.clone().sub(from).normalize();
    const hit = n.rng() < e.item.accuracy;
    const end = hit ? at : at.addScaledVector(new T.Vector3(n.rng() - 0.5, n.rng() - 0.3, n.rng() - 0.5), 1.6);
    n.fx.tracer(from, end, { color: 16760944, speed: 240, width: 0.03 });
    n.fx.muzzleFlash && n.fx.muzzleFlash(from, dir, { scale: 0.4 });
    play("hound_fire", from, 0.5, 1.6);
    e.ammo--;
    e.cool = 1 / e.item.rate;
    if (!hit) return;
    const blocked = SLVariants.shieldHit(e.target, dir) === "block";
    e.target.damage(e.item.damage * (blocked ? 0.25 : 1), at, dir, "body") === !0 && e.kills++;
  }

  function turret(e, dt) {
    e.hurtT -= dt;
    if (e.hurtT <= 0) {
      e.hurtT = 0.5;
      SLStealth.quiet || drain(e);
      if (!placed.includes(e)) return;
    }
    const empty = e.ammo <= 0;
    e.model.eyeMat.color.setHex(empty ? 0x3a1512 : SLStealth.quiet ? 0xffb347 : 0x47c8ff);
    if (empty) {
      e.pitch += (-0.45 - e.pitch) * Math.min(1, dt * 3);
      e.model.head.rotation.set(-e.pitch, 0, 0);
      return;
    }
    e.scanT -= dt;
    if (e.scanT <= 0) {
      e.scanT = 0.25;
      e.target = SLStealth.quiet ? null : pickTarget(e);
    }
    e.cool -= dt;
    if (!e.target || !usable(e.target)) return;
    const at = center(e.target, new T.Vector3());
    const dx = at.x - e.pos.x;
    const dz = at.z - e.pos.z;
    const want = Math.atan2(dx, dz);
    const off = Math.atan2(Math.sin(want - e.yaw), Math.cos(want - e.yaw));
    const step = e.item.turn * dt;
    e.yaw += Math.max(-step, Math.min(step, off));
    e.pitch += (Math.atan2(at.y - e.pos.y - 0.8, Math.hypot(dx, dz)) - e.pitch) * Math.min(1, dt * 9);
    e.model.group.rotation.y = e.yaw;
    e.model.head.rotation.x = -e.pitch;
    Math.abs(off) < 0.14 && e.cool <= 0 && fire(e);
    e.ammo === 0 && n.hud.message(`${e.item.name} is empty`, 1.8);
  }

  function reset() {
    clear();
    item = byId[SLCampaign.equipment()] || ITEMS[0];
    count = MAX;
  }

  function clear() {
    for (const e of placed.slice()) remove(e);
  }

  function refill() {
    if (count >= MAX) return null;
    count++;
    return item.name;
  }

  function update(dt) {
    if (!n) return;
    n.input.pressed("equip") && place();
    for (const e of placed.slice()) e.item.id === "turret" && turret(e, dt);
  }

  return {
    ITEMS,
    byId,
    init,
    reset,
    clear,
    refill,
    update,
    get item() {
      return item;
    },
    get count() {
      return count;
    },
    get placed() {
      return placed;
    },
  };
})();
