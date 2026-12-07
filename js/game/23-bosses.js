var SLBosses = (() => {
  let n = null;
  let T = null;
  let root = null;
  const bosses = [];
  const shots = [];
  const marks = [];
  let bar = null;
  const tmpA = () => new T.Vector3();
  const DIFF = { standard: { hp: 0.8, dmg: 0.8 }, hard: { hp: 1, dmg: 1 }, brutal: { hp: 1.3, dmg: 1.2 } };

  function init(game) {
    n = game;
    T = n.THREE;
    root = new T.Group();
    root.name = "bosses";
    n.scene.add(root);
    const clear = n.enemies.clear.bind(n.enemies);
    n.enemies.clear = () => {
      clear();
      wipe();
    };
  }

  function emissive(hex, k) {
    try {
      const m = n.mats.emissive(hex, k);
      if (m) return m.clone();
    } catch {}
    return new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k) });
  }

  const std = (color, metal = 0.5, rough = 0.5) => new T.MeshStandardMaterial({ color, metalness: metal, roughness: rough });

  function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = !0;
    m.receiveShadow = !0;
    parent && parent.add(m);
    return m;
  }

  function cyl(r0, r1, h, mat, x = 0, y = 0, z = 0, parent, seg = 14) {
    const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = !0;
    parent && parent.add(m);
    return m;
  }

  function sphere(r, mat, x = 0, y = 0, z = 0, parent) {
    const m = new T.Mesh(new T.SphereGeometry(r, 18, 12), mat);
    m.position.set(x, y, z);
    parent && parent.add(m);
    return m;
  }

  function play(name, pos, gain = 1, pitch = 1) {
    try {
      n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.04 });
    } catch {}
  }

  function topBar(title) {
    const box0 = SLOperations.hudTop();
    if (!box0) return null;
    const el = document.createElement("div");
    el.className = "sl-bar boss";
    el.innerHTML = "<span></span><div><i></i><u></u></div>";
    box0.prepend(el);
    return {
      set(label, v, shield) {
        el.querySelector("span").textContent = label;
        el.querySelector("i").style.width = Math.max(0, v) * 100 + "%";
        el.classList.toggle("shielded", !!shield);
      },
      remove() {
        el.remove();
      },
    };
  }

  function worldPoint(b, x, y, z, out) {
    const c = Math.cos(b.yaw);
    const s = Math.sin(b.yaw);
    return out.set(b.pos.x + x * c + z * s, b.pos.y + y, b.pos.z - x * s + z * c);
  }

  function base(kind, pos, spec) {
    const d = DIFF[(n.game && n.game.difficulty) || "hard"] || DIFF.hard;
    const b = {
      isBoss: !0,
      kind,
      type: kind,
      id: 9000 + bosses.length,
      alive: !0,
      active: !0,
      passive: !1,
      mode: "engage",
      modeT: 0,
      lastKnown: tmpA(),
      pos: new T.Vector3(pos[0], 0, pos[1]),
      yaw: spec.yaw || 0,
      hp: 1,
      maxHp: 1,
      dmgMul: d.dmg,
      hpMul: d.hp,
      state: "intro",
      stateT: 1.5,
      cd: 2,
      t: 0,
      group: new T.Group(),
      summoned: 0,
      hitR2: 7,
      hitY: 1.5,
    };
    root.add(b.group);
    return b;
  }

  function killFx(b, big) {
    const p = b.pos.clone();
    p.y += big ? 1.6 : 1;
    try {
      n.fx.explosion(p, big ? 2.4 : 1.4);
      n.fx.debris(p, { count: 24, color: 0x2b2e33, size: 0.14, speed: 12, spread: 2 });
    } catch {}
    play("explosion_big", p, 1.2);
  }

  function finishDeath(b) {
    b.alive = !1;
    b.state = "dead";
    b.stateT = 0;
    bar && (bar.remove(), (bar = null));
    n.events.emit("enemy:killed", { enemy: b, pos: b.pos, type: b.kind });
    n.events.emit("boss:dead", { boss: b });
    play("mus_impact", b.pos, 1);
  }

  function summon(b, type, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 3;
      const p = new T.Vector3(b.pos.x + Math.cos(a) * r, type === "gull" ? b.pos.y + 3 : 0, b.pos.z + Math.sin(a) * r);
      if (type === "hound")
        try {
          if (!n.physics.nav.isWalkable(p.x, p.z)) p.set(b.pos.x, 0, b.pos.z);
        } catch {}
      try {
        n.enemies.spawn(type, p, { state: "alert", target: n.player.pos });
      } catch {}
    }
    n.hud && n.hud.warn && n.hud.warn(`${b.title} called reinforcements`, 2.6);
  }

  function aimAt(from, to, spread, out) {
    out.copy(to).sub(from).normalize();
    out.x += (Math.random() - 0.5) * 2 * spread;
    out.y += (Math.random() - 0.5) * 2 * spread;
    out.z += (Math.random() - 0.5) * 2 * spread;
    return out.normalize();
  }

  function playerTarget(out) {
    const p = n.player;
    const hp = p.hitPos || p.pos;
    return out.set(hp.x, p.pos.y + 1.05, hp.z);
  }

  function addMortar(from, target, dmg) {
    const ringMat = emissive(0xff3018, 3);
    ringMat.transparent = !0;
    ringMat.depthWrite = !1;
    ringMat.side = T.DoubleSide;
    const r = new T.Mesh(new T.RingGeometry(2.6, 2.85, 40), ringMat);
    r.rotation.x = -Math.PI / 2;
    const gy = n.physics.groundHeight(target.x, target.z, target.y + 4);
    r.position.set(target.x, gy + 0.06, target.z);
    root.add(r);
    const shell = sphere(0.16, emissive(0xffb050, 6), from.x, from.y, from.z, root);
    marks.push({ ring: r, shell, from: from.clone(), to: new T.Vector3(target.x, gy, target.z), t: 0, dur: 1.5 + Math.random() * 0.4, dmg });
  }

  function addRocket(from, dir, dmg) {
    const g = new T.Group();
    cyl(0.07, 0.07, 0.55, std(0xd8d8d0, 0.4, 0.5), 0, 0, 0, g, 8).rotation.x = Math.PI / 2;
    const tail = sphere(0.12, emissive(0xff8a30, 10), 0, 0, -0.32, g);
    g.position.copy(from);
    root.add(g);
    shots.push({ kind: "rocket", obj: g, tail, pos: from.clone(), dir: dir.clone(), speed: 15, life: 5, dmg, smokeT: 0 });
  }

  function blast(pos, radius, dmg, size) {
    try {
      n.fx.explosion(pos, size);
    } catch {}
    try {
      n.combat.explode(pos, radius, dmg, "boss");
    } catch {}
  }

  function updateProjectiles(dt) {
    const target = tmpA();
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      if (m.wave) continue;
      m.t += dt;
      const k = Math.min(1, m.t / m.dur);
      m.shell.position.lerpVectors(m.from, m.to, k);
      m.shell.position.y += Math.sin(k * Math.PI) * 9;
      m.ring.material.opacity = 0.35 + 0.65 * Math.abs(Math.sin(m.t * 10));
      m.ring.scale.setScalar(1.15 - 0.3 * k);
      if (k >= 1) {
        const p = m.to.clone();
        p.y += 0.3;
        blast(p, 3.4, m.dmg, 1.1);
        root.remove(m.ring, m.shell);
        marks.splice(i, 1);
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.life -= dt;
      if (n.player && n.player.alive) {
        playerTarget(target);
        const want = target.sub(s.pos).normalize();
        s.dir.lerp(want, Math.min(1, dt * (s.life > 4.3 ? 0.8 : 1.5))).normalize();
      }
      const step = s.speed * dt;
      let hit = null;
      try {
        hit = n.physics.raycast(s.pos, s.dir, step);
      } catch {}
      const pl = n.player;
      const near = pl && pl.alive && s.pos.distanceTo(playerTarget(tmpA())) < 1.3;
      if (hit || near || s.life <= 0 || s.pos.y < -1) {
        const p = hit ? hit.point : s.pos;
        blast(p.clone(), 3.2, s.dmg, 0.9);
        root.remove(s.obj);
        shots.splice(i, 1);
        continue;
      }
      s.pos.addScaledVector(s.dir, step);
      s.obj.position.copy(s.pos);
      s.obj.lookAt(tmpA().copy(s.pos).add(s.dir));
      s.smokeT -= dt;
      if (s.smokeT <= 0) {
        s.smokeT = 0.05;
        try {
          n.fx.smoke(s.pos.clone(), { size: 0.22, life: 0.9, color: 0x9a9690, rise: 0.3 });
        } catch {}
      }
    }
  }

  function mastiff(pos, spec) {
    const b = base("mastiff", pos, spec);
    b.title = "MASTIFF";
    b.subtitle = "Harbormaster heavy walker";
    b.intro = spec.radio || "Control: heavy walker inbound — the Mastiff. Its armor is too thick up front. Hit the glowing reactor on its back, or bait a charge into a wall.";
    b.maxHp = b.hp = Math.round((spec.hp || 2600) * b.hpMul);
    b.hitR2 = 7.5;
    b.hitY = 1.55;
    b.vel = new T.Vector3();
    b.onGround = !0;
    b.walk = 0;
    b.speed = 0;
    b.headYaw = 0;
    b.headPitch = 0;
    b.stagger = 0;
    b.armorFlash = 0;
    const g = b.group;
    const dark = std(0x2a2d31, 0.65, 0.42);
    const plate = std(0x7d838a, 0.55, 0.45);
    const hazard = std(0xd29a17, 0.2, 0.55);
    const rubber = std(0x141414, 0.1, 0.9);
    const body = new T.Group();
    body.position.y = 1.5;
    g.add(body);
    box(1.7, 0.9, 2.8, dark, 0, 0, 0, body);
    box(1.85, 0.22, 2.5, plate, 0, 0.55, -0.05, body);
    box(1.9, 0.5, 0.25, hazard, 0, -0.05, 1.42, body);
    box(0.25, 0.7, 2.2, plate, 0.95, 0, 0, body);
    box(0.25, 0.7, 2.2, plate, -0.95, 0, 0, body);
    for (let i = 0; i < 5; i++) box(1.95, 0.06, 0.12, hazard, 0, 0.67, -1 + i * 0.45, body);
    const cage = new T.Group();
    cage.position.set(0, 0.85, -1.15);
    body.add(cage);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      box(0.06, 0.55, 0.06, dark, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, cage);
    }
    const coreMat = emissive(0xff7a1a, 7);
    b.core = sphere(0.36, coreMat, 0, 0, 0, cage);
    b.coreMat = coreMat;
    const head = new T.Group();
    head.position.set(0, 0.45, 1.45);
    body.add(head);
    box(1.15, 0.65, 0.95, plate, 0, 0, 0.1, head);
    box(1.2, 0.18, 1.0, dark, 0, 0.38, 0.05, head);
    const eyeMat = emissive(0xff2a12, 9);
    for (const x of [-0.32, 0.32]) sphere(0.07, eyeMat, x, 0.08, 0.6, head);
    b.eyeMat = eyeMat;
    b.barrels = [];
    for (const x of [-0.42, 0.42]) {
      const br = cyl(0.09, 0.11, 1.3, dark, x, -0.12, 0.85, head, 10);
      br.rotation.x = Math.PI / 2;
      b.barrels.push(br);
    }
    b.head = head;
    const pod = new T.Group();
    pod.position.set(0, 0.75, -0.25);
    body.add(pod);
    box(1.1, 0.45, 0.8, dark, 0, 0.1, 0, pod);
    for (let i = 0; i < 6; i++) {
      const t0 = cyl(0.08, 0.08, 0.25, rubber, -0.36 + (i % 3) * 0.36, 0.38, -0.15 + Math.floor(i / 3) * 0.3, pod, 8);
      t0.rotation.x = 0;
    }
    b.pod = pod;
    b.body = body;
    b.legs = [];
    for (const [sx, sz] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const hip = new T.Group();
      hip.position.set(sx * 1.05, 1.35, sz * 1.0);
      g.add(hip);
      const th = box(0.34, 0.85, 0.42, plate, 0, -0.38, 0, hip);
      th.rotation.x = 0;
      const knee = new T.Group();
      knee.position.set(0, -0.78, 0);
      hip.add(knee);
      box(0.3, 0.7, 0.34, dark, 0, -0.32, 0, knee);
      box(0.55, 0.14, 0.62, rubber, 0, -0.66, 0.04, knee);
      hip.userData = { knee, sz, phase: sx * sz > 0 ? 0 : Math.PI };
      b.legs.push(hip);
    }
    const laserMat = emissive(0xff2010, 6);
    laserMat.transparent = !0;
    laserMat.opacity = 0.75;
    laserMat.depthWrite = !1;
    b.laser = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 1, 6, 1, !0), laserMat);
    b.laser.visible = !1;
    root.add(b.laser);

    b._raycast = (o, d, max, out) => {
      let hit = !1;
      const pW = tmpA();
      if (KS(o, d, worldPoint(b, 0, 2.35, -1.15, pW), 0.46, max, out)) ((out.part = "weak"), (out.enemy = b), (hit = !0));
      if (KS(o, d, worldPoint(b, 0, 1.95, 1.55, pW), 0.62, max, out)) ((out.part = "armor"), (out.enemy = b), (hit = !0));
      const a = worldPoint(b, 0, 1.5, -1.25, tmpA());
      const c = worldPoint(b, 0, 1.5, 1.1, tmpA());
      if (ZS(o, d, a, c, 0.9, max, out)) ((out.part = "body"), (out.enemy = b), (hit = !0));
      return hit;
    };
    b.damage = (amt, point, dir, part) => {
      if (!b.alive) return !1;
      if (b.state === "intro") {
        b.armorFlash = 0.12;
        return !1;
      }
      let k = part === "armor" ? 0.35 : part === "weak" ? 1.15 : 0.7;
      b.state === "stunned" && (k *= 1.7);
      b.hp -= amt * k;
      part === "armor" && (b.armorFlash = 0.12);
      n.events.emit("enemy:hit", { enemy: b, point, part: part === "armor" ? "body" : part || "body" });
      if (b.hp <= 0) {
        b.hp = 0;
        finishDeath(b);
        return !0;
      }
      return !1;
    };
    b._deactivate = () => {
      b.active = !1;
      b.alive = !1;
      root.remove(b.group);
      root.remove(b.laser);
      unlist(b);
    };
    b._update = (dt) => b.active && mastiffUpdate(b, dt);
    placeGround(b);
    return b;
  }

  function placeGround(b) {
    try {
      b.pos.y = n.physics.groundHeight(b.pos.x, b.pos.z, 3);
    } catch {}
    b.group.position.copy(b.pos);
    b.group.rotation.y = b.yaw;
  }

  function turnTo(b, yaw, rate, dt) {
    let d = yaw - b.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    b.yaw += Math.max(-rate * dt, Math.min(rate * dt, d));
    return Math.abs(d);
  }

  function walkMove(b, dirX, dirZ, speed, dt) {
    b.vel.x += (dirX * speed - b.vel.x) * Math.min(1, dt * 4);
    b.vel.z += (dirZ * speed - b.vel.z) * Math.min(1, dt * 4);
    b.vel.y -= 20 * dt;
    let r = { hitWall: !1, onGround: !0 };
    const before = b.pos.clone();
    try {
      r = n.physics.moveCapsule(b.pos, b.vel, dt, 1.15, 2.3, b.onGround) || r;
    } catch {
      b.pos.x += b.vel.x * dt;
      b.pos.z += b.vel.z * dt;
    }
    b.onGround = !!r.onGround;
    b.onGround && b.vel.y < 0 && (b.vel.y = 0);
    const B = n.physics.bounds;
    if (B) {
      b.pos.x = Math.max(B.min.x + 1.5, Math.min(B.max.x - 1.5, b.pos.x));
      b.pos.z = Math.max(B.min.z + 1.5, Math.min(B.max.z - 1.5, b.pos.z));
    }
    const moved = Math.hypot(b.pos.x - before.x, b.pos.z - before.z);
    b.speed = moved / Math.max(dt, 1e-4);
    return { wall: r.hitWall, moved, want: speed * dt };
  }

  function mastiffUpdate(b, dt) {
    b.t += dt;
    const p = n.player;
    const tgt = playerTarget(tmpA());
    const dx = tgt.x - b.pos.x;
    const dz = tgt.z - b.pos.z;
    const dist = Math.hypot(dx, dz);
    const yawTo = Math.atan2(dx, dz);
    const hpFrac = b.hp / b.maxHp;
    const enraged = hpFrac < 0.33;
    if (!b.alive) {
      b.stateT += dt;
      if (b.stateT < 1.4 && Math.floor(b.stateT * 3) !== Math.floor((b.stateT - dt) * 3)) killFx(b, b.stateT > 1);
      b.body.rotation.z += (0.25 - b.body.rotation.z) * dt * 2;
      b.group.position.y -= dt * (b.stateT > 3 ? 0.35 : 0);
      b.coreMat.color.multiplyScalar(0.95);
      b.laser.visible = !1;
      if (b.stateT > 9) b._deactivate();
      return;
    }
    if (bar) bar.set(`${b.title} — ${b.subtitle.toUpperCase()}`, hpFrac, !1);
    for (const th of [0.66, 0.33])
      if (hpFrac < th && b.summoned < (th === 0.66 ? 1 : 2)) {
        b.summoned++;
        summon(b, "hound", enraged ? 3 : 2);
      }
    const glow = b.state === "stunned" ? 14 + 6 * Math.sin(b.t * 20) : b.state === "charge-wind" ? 9 + 5 * Math.sin(b.t * 30) : 6;
    b.coreMat.color.setRGB(1, 0.48, 0.1).multiplyScalar(glow);
    b.eyeMat.color.setRGB(1, 0.16, 0.07).multiplyScalar(b.armorFlash > 0 ? 18 : 9);
    b.armorFlash -= dt;
    b.stateT -= dt;
    b.cd -= dt * (enraged ? 1.45 : 1);
    let moveX = 0;
    let moveZ = 0;
    let moveSpeed = 0;
    b.laser.visible = !1;
    switch (b.state) {
      case "intro":
        if (b.stateT <= 0) ((b.state = "walk"), (bar = bar || topBar(b.title)), play("alert", b.pos, 1.2, 0.6));
        break;
      case "walk": {
        turnTo(b, yawTo, 1.5, dt);
        const want = dist > 15 ? 1 : dist < 8 ? -0.6 : 0;
        const side = Math.sin(b.t * 0.4) > 0 ? 1 : -1;
        const fx = Math.sin(b.yaw);
        const fz = Math.cos(b.yaw);
        moveX = fx * want + fz * side * 0.5;
        moveZ = fz * want - fx * side * 0.5;
        const L = Math.hypot(moveX, moveZ) || 1;
        moveX /= L;
        moveZ /= L;
        moveSpeed = enraged ? 3.4 : 2.6;
        if (b.cd <= 0 && p && p.alive) chooseMastiffAttack(b, dist, enraged);
        break;
      }
      case "cannon-wind": {
        turnTo(b, yawTo, 2.2, dt);
        const m = worldPoint(b, 0, 1.85, 2.4, tmpA());
        const to = tgt.clone();
        b.laser.visible = !0;
        const L = m.distanceTo(to);
        b.laser.position.copy(m).lerp(to, 0.5);
        b.laser.scale.set(1, L, 1);
        b.laser.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(m).normalize());
        if (b.stateT <= 0) ((b.state = "cannon"), (b.stateT = 0), (b.shotsLeft = enraged ? 12 : 8));
        break;
      }
      case "cannon": {
        turnTo(b, yawTo, 1.4, dt);
        if (b.stateT <= 0 && b.shotsLeft > 0) {
          b.stateT = 0.085;
          b.shotsLeft--;
          const side = b.shotsLeft % 2 ? -0.42 : 0.42;
          const m = worldPoint(b, side, 1.82, 2.45, tmpA());
          const dir = aimAt(m, tgt, 0.035, tmpA());
          let hitP = null;
          try {
            n.combat.enemyShot(m, dir, { damage: 7 * b.dmgMul, range: 120 });
            const h = n.physics.raycast(m, dir, 120);
            hitP = h ? h.point : m.clone().addScaledVector(dir, 60);
            n.fx.muzzleFlash && n.fx.muzzleFlash(m, dir, { scale: 1.3 });
            n.fx.tracer && n.fx.tracer(m, hitP);
          } catch {}
          play("hound_fire", m, 1.2, 0.7);
          b.barrels[b.shotsLeft % 2].position.z = 0.7;
        }
        for (const br of b.barrels) br.position.z += (0.85 - br.position.z) * Math.min(1, dt * 12);
        if (b.shotsLeft <= 0 && b.stateT <= 0) ((b.state = "walk"), (b.cd = 2.6 + Math.random()));
        break;
      }
      case "charge-wind":
        turnTo(b, yawTo, 3, dt);
        b.body.rotation.x = -0.12;
        if (b.stateT <= 0) {
          b.state = "charge";
          b.stateT = 1.9;
          b.chargeDir = new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));
          b.chargeHit = !1;
          b.stuckT = 0;
          play("container_bang", b.pos, 0.8, 0.6);
        }
        break;
      case "charge": {
        b.body.rotation.x = -0.18;
        const r = walkMove(b, b.chargeDir.x, b.chargeDir.z, 12.5, dt);
        if (!b.chargeHit && p && p.alive && Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 2.3) {
          b.chargeHit = !0;
          p.damage(30 * b.dmgMul, b.pos);
          p.vel.x += b.chargeDir.x * 10;
          p.vel.z += b.chargeDir.z * 10;
          p.vel.y = 4;
          p.onGround = !1;
          p.addShake(0.8);
        }
        r.moved < r.want * 0.35 ? (b.stuckT += dt) : (b.stuckT = 0);
        if (b.stuckT > 0.08 && b.stateT < 1.75) {
          b.state = "stunned";
          b.stateT = 3.4;
          b.body.rotation.x = 0.1;
          play("container_bang", b.pos, 1.3, 0.45);
          p && p.addShake(Math.max(0, 0.7 - Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) / 30));
          try {
            n.fx.sparks && n.fx.sparks(worldPoint(b, 0, 1.6, 1.7, tmpA()), new T.Vector3(0, 1, 0), 24);
          } catch {}
          n.hud && n.hud.warn && n.hud.warn("Mastiff stunned — hit the reactor!", 2.4);
        } else if (b.stateT <= 0) ((b.state = "walk"), (b.cd = 1.8), (b.body.rotation.x = 0));
        return finishPose(b, dt);
      }
      case "stunned":
        b.body.rotation.x += (0.16 - b.body.rotation.x) * dt * 6;
        b.smokeT = (b.smokeT || 0) - dt;
        if (b.smokeT <= 0) {
          b.smokeT = 0.15;
          try {
            n.fx.smoke(worldPoint(b, 0, 2.4, -1.15, tmpA()), { size: 0.5, life: 1.4, color: 0x2a2a2a, rise: 1.2 });
          } catch {}
        }
        if (b.stateT <= 0) ((b.state = "walk"), (b.cd = 1.2), (b.body.rotation.x = 0));
        break;
      case "mortar-wind":
        turnTo(b, yawTo, 1.2, dt);
        b.pod.rotation.x += (-0.7 - b.pod.rotation.x) * Math.min(1, dt * 5);
        if (b.stateT <= 0) {
          const count = enraged ? 6 : 4;
          for (let i = 0; i < count; i++) {
            const off = i === 0 ? 0 : 2 + Math.random() * 3;
            const a = Math.random() * Math.PI * 2;
            const t = new T.Vector3(tgt.x + Math.cos(a) * off, tgt.y, tgt.z + Math.sin(a) * off);
            addMortar(worldPoint(b, 0, 2.5, -0.25, tmpA()), t, 110 * b.dmgMul);
          }
          play("explosion", b.pos, 0.6, 1.6);
          b.state = "mortar-rec";
          b.stateT = 1;
        }
        break;
      case "mortar-rec":
        b.pod.rotation.x += (0 - b.pod.rotation.x) * Math.min(1, dt * 3);
        if (b.stateT <= 0) ((b.state = "walk"), (b.cd = 2.4 + Math.random()));
        break;
      case "stomp-wind":
        b.body.position.y += (1.95 - b.body.position.y) * Math.min(1, dt * 6);
        if (b.stateT <= 0) {
          b.body.position.y = 1.5;
          const ringMat = emissive(0xffc070, 4);
          ringMat.transparent = !0;
          ringMat.depthWrite = !1;
          ringMat.side = T.DoubleSide;
          const rg = new T.Mesh(new T.RingGeometry(0.6, 1, 40), ringMat);
          rg.rotation.x = -Math.PI / 2;
          rg.position.set(b.pos.x, b.pos.y + 0.08, b.pos.z);
          root.add(rg);
          marks.push({ ring: rg, shell: new T.Object3D(), from: b.pos.clone(), to: b.pos.clone(), t: 0, dur: 0.01, dmg: 0, wave: !0 });
          if (p && p.alive && p.onGround && Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 5.5) {
            p.damage(26 * b.dmgMul, b.pos);
            p.vel.y = 5;
            p.onGround = !1;
          }
          p && p.addShake(0.6);
          play("container_bang", b.pos, 1.3, 0.5);
          b.state = "walk";
          b.cd = 1.6;
        }
        break;
    }
    moveSpeed ? walkMove(b, moveX, moveZ, moveSpeed, dt) : walkMove(b, 0, 0, 0, dt);
    finishPose(b, dt);
  }

  function chooseMastiffAttack(b, dist, enraged) {
    let los = !0;
    try {
      los = n.physics.lineOfSight(worldPoint(b, 0, 1.9, 1.8, tmpA()), n.player.eye);
    } catch {}
    const r = Math.random();
    if (dist < 5.5) ((b.state = "stomp-wind"), (b.stateT = 0.65), play("telegraph", b.pos, 1, 0.6));
    else if (los && dist < 22 && r < 0.38) ((b.state = "charge-wind"), (b.stateT = enraged ? 0.75 : 1.05), play("telegraph", b.pos, 1.2, 0.5));
    else if (!los || r < 0.62) ((b.state = "mortar-wind"), (b.stateT = 0.7));
    else ((b.state = "cannon-wind"), (b.stateT = enraged ? 0.6 : 0.9), play("telegraph", b.pos, 1, 0.8));
  }

  function finishPose(b, dt) {
    b.group.position.copy(b.pos);
    b.group.rotation.y = b.yaw;
    b.walk += dt * Math.min(6, b.speed) * 1.25;
    const s = Math.min(1, b.speed / 3);
    for (const h of b.legs) {
      const ph = Math.sin(b.walk + h.userData.phase);
      h.rotation.x = ph * 0.42 * s;
      h.userData.knee.rotation.x = Math.max(0, -ph) * 0.6 * s;
    }
    b.body.position.y = b.state === "stomp-wind" ? b.body.position.y : 1.5 + Math.abs(Math.sin(b.walk)) * 0.06 * s;
    const p = n.player;
    if (p) {
      const hp = worldPoint(b, 0, 1.95, 1.45, tmpA());
      const dx = p.eye.x - hp.x;
      const dy = p.eye.y - hp.y;
      const dz = p.eye.z - hp.z;
      let ly = Math.atan2(dx, dz) - b.yaw;
      ly = Math.atan2(Math.sin(ly), Math.cos(ly));
      b.head.rotation.y += (Math.max(-1, Math.min(1, ly)) - b.head.rotation.y) * Math.min(1, dt * 5);
      b.head.rotation.x += (-Math.atan2(dy, Math.hypot(dx, dz)) - b.head.rotation.x) * Math.min(1, dt * 5);
    }
  }

  function albatross(pos, spec) {
    const b = base("albatross", pos, spec);
    b.title = "ALBATROSS";
    b.subtitle = "The Harbormaster's warden";
    b.intro = spec.radio || "Control: that's the Harbormaster itself — the Albatross. Bullets won't get through its shield. Wait for it to vent heat, then hit the core underneath.";
    b.maxHp = b.hp = Math.round((spec.hp || 2400) * b.hpMul);
    b.hitR2 = 12;
    b.hitY = 0;
    b.center = new T.Vector3(pos[0], 0, pos[1]);
    b.orbit = Math.random() * Math.PI * 2;
    b.alt = 11;
    b.altWant = 11;
    b.pos.set(pos[0], 26, pos[1]);
    b.shield = !0;
    b.salvos = 0;
    b.phaseT = 0;
    b.cd = 3;
    const g = b.group;
    const hull = std(0xe8e6e0, 0.35, 0.4);
    const dark = std(0x24272b, 0.6, 0.45);
    const accent = std(0xcf3b1c, 0.25, 0.5);
    box(2.2, 0.8, 3.4, hull, 0, 0, 0, g);
    box(1.6, 0.5, 2.6, dark, 0, -0.55, 0, g);
    box(2.3, 0.12, 0.6, accent, 0, 0.46, 1.1, g);
    box(0.5, 0.35, 0.9, dark, 0, 0.1, 1.95, g);
    const eye = emissive(0xff3a18, 10);
    sphere(0.12, eye, 0, 0.1, 2.42, g);
    b.rotors = [];
    for (const [sx, sz] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const arm = box(1.5, 0.16, 0.3, dark, sx * 1.6, 0.15, sz * 1.25, g);
      arm.rotation.y = sx * sz * 0.5;
      const ring0 = new T.Mesh(new T.TorusGeometry(0.95, 0.07, 8, 28), hull);
      ring0.rotation.x = Math.PI / 2;
      ring0.position.set(sx * 2.4, 0.2, sz * 1.9);
      g.add(ring0);
      const rot = new T.Group();
      rot.position.copy(ring0.position);
      g.add(rot);
      for (let i = 0; i < 3; i++) {
        const bl = box(1.75, 0.03, 0.16, dark, 0, 0, 0, rot);
        bl.rotation.y = (i / 3) * Math.PI;
      }
      b.rotors.push(rot);
    }
    for (const sx of [-1, 1]) {
      const podm = box(0.45, 0.45, 1.4, dark, sx * 1.35, -0.45, 0.2, g);
      podm.rotation.z = 0;
    }
    const coreMat = emissive(0x4fd4ff, 5);
    b.coreMat = coreMat;
    b.core = sphere(0.5, coreMat, 0, -0.95, -0.2, g);
    const shieldMat = new T.MeshBasicMaterial({
      color: new T.Color(0x3ab8ff).multiplyScalar(0.55),
      transparent: !0,
      opacity: 0.22,
      depthWrite: !1,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    });
    b.shieldMesh = new T.Mesh(new T.SphereGeometry(3.3, 28, 18), shieldMat);
    g.add(b.shieldMesh);
    b.loop = null;
    try {
      b.loop = n.audio && n.audio.loop ? n.audio.loop("gull_rotor", { pos: b.pos, gain: 0.9 }) : null;
      b.loop && b.loop.setPitch && b.loop.setPitch(0.45);
    } catch {}
    b._raycast = (o, d, max, out) => {
      if (b.shield) {
        if (KS(o, d, b.pos, 3.3, max, out)) {
          out.part = "shield";
          out.enemy = b;
          return !0;
        }
        return !1;
      }
      let hit = !1;
      const c = worldPoint(b, 0, -0.95, -0.2, tmpA());
      if (KS(o, d, c, 0.62, max, out)) ((out.part = "weak"), (out.enemy = b), (hit = !0));
      const a = worldPoint(b, 0, 0, -1.6, tmpA());
      const f = worldPoint(b, 0, 0, 1.8, tmpA());
      if (ZS(o, d, a, f, 1.05, max, out)) ((out.part = "body"), (out.enemy = b), (hit = !0));
      return hit;
    };
    b.damage = (amt, point, dir, part) => {
      if (!b.alive) return !1;
      if (part === "shield" || b.shield) {
        b.shieldHit = 0.12;
        try {
          point && n.fx.sparks && n.fx.sparks(point, dir ? dir.clone().negate() : new T.Vector3(0, 1, 0), 4);
        } catch {}
        return !1;
      }
      b.hp -= amt * (part === "weak" ? 1.2 : 0.55);
      n.events.emit("enemy:hit", { enemy: b, point, part: part || "body" });
      if (b.hp <= 0) {
        b.hp = 0;
        finishDeath(b);
        return !0;
      }
      return !1;
    };
    b._deactivate = () => {
      b.active = !1;
      b.alive = !1;
      root.remove(b.group);
      try {
        b.loop && b.loop.stop();
      } catch {}
      b.loop = null;
      unlist(b);
    };
    b._update = (dt) => b.active && albatrossUpdate(b, dt);
    b.group.position.copy(b.pos);
    return b;
  }

  function albatrossUpdate(b, dt) {
    b.t += dt;
    for (const r of b.rotors) r.rotation.y += dt * (b.alive ? 28 : 4);
    b.loop && b.loop.setPos && b.loop.setPos(b.pos);
    const tgt = playerTarget(tmpA());
    if (!b.alive) {
      b.stateT += dt;
      b.vy = (b.vy || 0) - 9 * dt;
      b.pos.y = Math.max(n.physics.groundHeight(b.pos.x, b.pos.z, b.pos.y + 1) + 0.6, b.pos.y + b.vy * dt);
      b.group.rotation.z += dt * 1.4;
      b.group.position.copy(b.pos);
      b.shieldMesh.visible = !1;
      if (Math.floor(b.stateT * 3) !== Math.floor((b.stateT - dt) * 3) && b.stateT < 2.4) killFx(b, b.stateT > 1.8);
      if (b.stateT > 8) b._deactivate();
      return;
    }
    const hpFrac = b.hp / b.maxHp;
    const enraged = hpFrac < 0.3;
    if (bar) bar.set(`${b.title} — ${b.shield ? "SHIELDED" : "VENTING — FIRE!"}`, hpFrac, b.shield);
    for (const th of [0.7, 0.4])
      if (hpFrac < th && b.summoned < (th === 0.7 ? 1 : 2)) {
        b.summoned++;
        summon(b, "gull", enraged ? 4 : 3);
      }
    b.stateT -= dt;
    b.shieldHit = Math.max(0, (b.shieldHit || 0) - dt);
    switch (b.state) {
      case "intro":
        b.altWant = 11;
        if (b.pos.y < 13) ((b.state = "assault"), (bar = bar || topBar(b.title)), play("alert", b.pos, 1.3, 0.5));
        break;
      case "assault":
        b.cd -= dt * (enraged ? 1.5 : 1);
        if (b.cd <= 0) {
          b.cd = 2.6 + Math.random();
          if (Math.random() < 0.55) {
            const count = enraged ? 7 : 5;
            for (let i = 0; i < count; i++) {
              const dir = tmpA().set((Math.random() - 0.5) * 0.7, 0.12 + Math.random() * 0.25, 1);
              const c = Math.cos(b.yaw);
              const s = Math.sin(b.yaw);
              const wd = new T.Vector3(dir.x * c + dir.z * s, dir.y, -dir.x * s + dir.z * c).normalize();
              (b.rockets || (b.rockets = [])).push({ t: i * 0.14, side: i % 2 ? 1 : -1, dir: wd });
            }
            play("hound_fire", b.pos, 1.4, 0.5);
          } else {
            b.sweep = enraged ? 18 : 12;
            b.sweepT = 0;
          }
          b.salvos++;
          if (b.salvos >= (enraged ? 3 : 2)) {
            b.state = "vent";
            b.stateT = enraged ? 5 : 7;
            b.shield = !1;
            b.salvos = 0;
            b.altWant = 5.5;
            n.hud && n.hud.warn && n.hud.warn("Albatross venting — shield down!", 2.6);
            play("telegraph", b.pos, 1.3, 0.4);
          }
        }
        break;
      case "vent":
        b.smokeT = (b.smokeT || 0) - dt;
        if (b.smokeT <= 0) {
          b.smokeT = 0.08;
          try {
            n.fx.smoke(worldPoint(b, 0, -0.9, -0.2, tmpA()), { size: 0.6, life: 1.2, color: 0xd8dde0, rise: -0.6 });
          } catch {}
        }
        if (b.stateT <= 0) {
          b.state = "assault";
          b.shield = !0;
          b.altWant = 11;
          b.cd = 1.5;
          play("telegraph", b.pos, 1, 1.4);
        }
        break;
    }
    if (b.rockets && b.rockets.length)
      for (let i = b.rockets.length - 1; i >= 0; i--) {
        const r = b.rockets[i];
        r.t -= dt;
        if (r.t > 0) continue;
        b.rockets.splice(i, 1);
        addRocket(worldPoint(b, r.side * 1.35, -0.45, 0.9, tmpA()), r.dir, 60 * b.dmgMul);
      }
    if (b.sweep > 0) {
      b.sweepT -= dt;
      if (b.sweepT <= 0) {
        b.sweepT = 0.11;
        b.sweep--;
        const from = worldPoint(b, 0, 0.1, 2.4, tmpA());
        const dir = aimAt(from, tgt, 0.06, tmpA());
        try {
          n.enemies.debug.ctx.fireBolt(from, dir, b);
          n.fx.muzzleFlash && n.fx.muzzleFlash(from, dir, { scale: 0.8 });
        } catch {}
        play("gull_fire", from, 1, 0.75);
      }
    }
    b.orbit += dt * (b.state === "vent" ? 0.08 : enraged ? 0.32 : 0.24);
    const rad = b.state === "vent" ? 9 : 13;
    const want = tmpA().set(b.center.x + Math.cos(b.orbit) * rad, 0, b.center.z + Math.sin(b.orbit) * rad);
    const B = n.physics.bounds;
    if (B) {
      want.x = Math.max(B.min.x + 3, Math.min(B.max.x - 3, want.x));
      want.z = Math.max(B.min.z + 3, Math.min(B.max.z - 3, want.z));
    }
    b.alt += (b.altWant - b.alt) * Math.min(1, dt * 0.8);
    const gy = n.physics.groundHeight(want.x, want.z, 30);
    want.y = Math.max(gy, 0) + b.alt + Math.sin(b.t * 1.3) * 0.4;
    b.pos.lerp(want, Math.min(1, dt * 0.9));
    const yaw = Math.atan2(tgt.x - b.pos.x, tgt.z - b.pos.z);
    turnTo(b, yaw, 1.4, dt);
    b.group.position.copy(b.pos);
    b.group.rotation.set(b.state === "vent" ? 0.12 : 0.05, b.yaw, Math.sin(b.t * 0.9) * 0.06);
    const sm = b.shieldMesh.material;
    b.shieldMesh.visible = b.shield;
    sm.opacity = 0.16 + (b.shieldHit > 0 ? 0.3 : 0) + 0.05 * Math.sin(b.t * 5);
    b.coreMat.color.setRGB(0.3, 0.83, 1).multiplyScalar(b.shield ? 4 : 14 + 6 * Math.sin(b.t * 18));
  }

  function spawn(kind, pos, spec = {}) {
    if (!n) return null;
    const make = kind === "albatross" ? albatross : mastiff;
    const b = make(pos, spec);
    bosses.push(b);
    n.enemies.list.push(b);
    bar = bar || topBar(b.title);
    play("mus_riser", b.pos, 1);
    return b;
  }

  function unlist(b) {
    const L = n.enemies.list;
    const i = L.indexOf(b);
    i >= 0 && L.splice(i, 1);
  }

  function wipe() {
    for (const b of bosses) b.active && b._deactivate();
    bosses.length = 0;
    for (const s of shots) root.remove(s.obj);
    shots.length = 0;
    for (const m of marks) root.remove(m.ring, m.shell);
    marks.length = 0;
    bar && (bar.remove(), (bar = null));
  }

  function update(dt) {
    if (!n) return;
    updateProjectiles(dt);
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      if (!m.wave) continue;
      m.t += dt;
      m.ring.scale.setScalar(1 + m.t * 9);
      m.ring.material.opacity = Math.max(0, 1 - m.t * 2);
      if (m.t > 0.5) (root.remove(m.ring), marks.splice(i, 1));
    }
  }

  return {
    init,
    spawn,
    update,
    clear: wipe,
    get list() {
      return bosses;
    },
  };
})();
