const SLVariants = (() => {
  const SPEC = {
    shield: { base: "hound", label: "Shield Hound", front: -0.45, back: 0.35, backMul: 1.6, plate: 0.6 },
    sniper: {
      base: "gull",
      label: "Sniper drone",
      hp: 36,
      range: 30,
      alt: 9.5,
      aim: 1.35,
      lock: 0.3,
      track: 6,
      cooldown: [4.5, 6.5],
      damage: 34,
      fireRange: 70,
      lose: 0.35,
    },
    mines: {
      base: "hound",
      label: "Mine-layer",
      hp: 120,
      gap: 5,
      perLayer: 4,
      max: 10,
      arm: 1.2,
      trigger: 2.2,
      fuse: 0.55,
      radius: 4.5,
      damage: 120,
      hitR: 0.32,
    },
  };
  const HOLDOUT = { shield: { from: 3, every: 3 }, sniper: { from: 4, every: 4 }, mines: { from: 5, every: 4 } };

  let n = null;
  let T = null;
  let root = null;
  let geo = null;
  let mats = null;
  const decorated = new WeakSet();
  const counters = {};
  const reached = new Set();
  const ZONE_NEAR = 6;
  let rulesKey = "";
  const mines = [];
  const shots = { sniper: 0, sniperHits: 0, blocked: 0, broken: 0, mines: 0, minesBlown: 0 };

  function init(game) {
    n = game;
    T = n.THREE;
    root = new T.Group();
    root.name = "variants";
    n.scene.add(root);
    const glow = (hex, k) => {
      const m = n.mats && n.mats.emissive ? n.mats.emissive(hex, k) : null;
      return m && m.isMaterial ? m : new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k) });
    };
    geo = {
      plate: new T.BoxGeometry(0.78, 0.62, 0.04),
      rim: new T.BoxGeometry(0.82, 0.05, 0.06),
      slot: new T.BoxGeometry(0.34, 0.05, 0.05),
      arm: new T.BoxGeometry(0.05, 0.05, 0.5),
      barrel: new T.CylinderGeometry(0.014, 0.018, 0.5, 8),
      scope: new T.CylinderGeometry(0.026, 0.026, 0.14, 10),
      laser: new T.CylinderGeometry(1, 1, 1, 6, 1, !0),
      rack: new T.BoxGeometry(0.3, 0.1, 0.36),
      mine: new T.CylinderGeometry(0.2, 0.22, 0.07, 14),
      cap: new T.CylinderGeometry(0.07, 0.07, 0.03, 10),
      led: new T.SphereGeometry(0.025, 8, 6),
      glare: new T.PlaneGeometry(1, 1),
    };
    geo.barrel.rotateX(Math.PI / 2);
    geo.scope.rotateX(Math.PI / 2);
    geo.laser.rotateX(Math.PI / 2);
    geo.laser.translate(0, 0, 0.5);
    mats = {
      plate: new T.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.42, metalness: 0.75 }),
      stripe: new T.MeshStandardMaterial({ color: 0xd8a21c, roughness: 0.6, metalness: 0.2 }),
      dark: new T.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5, metalness: 0.6 }),
      mine: new T.MeshStandardMaterial({ color: 0x3a3f2e, roughness: 0.6, metalness: 0.45 }),
      laser: new T.MeshBasicMaterial({ color: 0xff2a1a, transparent: !0, opacity: 0.5, depthWrite: !1, blending: T.AdditiveBlending, toneMapped: !1 }),
      led: glow(0xff2010, 8),
      ledOff: new T.MeshBasicMaterial({ color: 0x300804 }),
      glare: new T.MeshBasicMaterial({ map: glareTexture(), color: 0xff2a14, transparent: !0, depthWrite: !1, toneMapped: !1, fog: !1 }),
    };
    const list = (n.enemies && n.enemies.debug) || {};
    for (const e of [...(list.gulls || []), ...(list.hounds || [])]) wrap(e);
    n.events.on("enemy:spawn", (ev) => ev && ev.enemy && decorate(ev.enemy));
    n.events.on("explosion", (ev) => ev && ev.pos && chain(ev.pos));
    n.events.on("enemy:stun", ({ enemy }) => {
      if (enemy.variant !== "sniper" || !enemy.vs) return;
      Object.assign(enemy.vs, { st: "idle", cool: 1.5, flash: 0 });
      laser(enemy, 0);
    });
  }

  function glareTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.3, "rgba(255,255,255,0.95)");
    r.addColorStop(0.6, "rgba(255,255,255,0.4)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace || t.colorSpace;
    return t;
  }

  function play(name, pos, gain = 1, pitch = 1) {
    try {
      n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.03 });
    } catch {}
  }

  function rules() {
    const run = n && n.game && n.game.run;
    if (run && run.mode === "holdout") {
      const out = {};
      for (const [k, r] of Object.entries(HOLDOUT)) (run.wave || 0) >= r.from && (out[k] = r.every);
      return out;
    }
    const op = typeof SLOperations !== "undefined" && SLOperations.current;
    return (op && op.mods && op.mods.variants) || {};
  }

  const mods = () => (n.game.run.mode === "holdout" ? {} : SLOperations.current?.mods || {});

  function awake(kind) {
    const name = mods().variantZone?.[kind];
    if (!name || reached.has(kind)) return true;
    const zone = n.level.zones.find((z) => z.name === name);
    const { x, z } = n.player.pos;
    const [dx, dz] = [Math.max(zone.min[0] - x, x - zone.max[0], 0), Math.max(zone.min[1] - z, z - zone.max[1], 0)];
    if (Math.hypot(dx, dz) > ZONE_NEAR) return false;
    reached.add(kind);
    return true;
  }

  function free(kind) {
    if (!awake(kind)) return false;
    const most = mods().variantMax?.[kind];
    return !most || n.enemies.list.filter((e) => e.alive && e.variant === kind).length < most;
  }

  function assign(type, opts = {}) {
    if (!n || opts.variant !== undefined || opts.passive) return opts;
    const table = rules();
    const key = JSON.stringify(table);
    if (key !== rulesKey) {
      rulesKey = key;
      const seen = {};
      for (const [k, every] of Object.entries(table)) {
        const base = SPEC[k] && SPEC[k].base;
        if (!base) continue;
        counters[k] = Math.max(0, every - 1 - (seen[base] || 0));
        seen[base] = (seen[base] || 0) + 1;
      }
    }
    let pick = null;
    for (const [k, every] of Object.entries(table)) {
      if (!SPEC[k] || SPEC[k].base !== type) continue;
      counters[k] = (counters[k] || 0) + 1;
      if (pick || counters[k] < every) continue;
      counters[k] = 0;
      free(k) && (pick = k);
    }
    return pick ? { ...opts, variant: pick } : opts;
  }

  function scaleOf(type, key, base) {
    const t = n.enemies && n.enemies.TUNE && n.enemies.TUNE[type];
    return t && t[key] ? t[key] / base : 1;
  }

  function parts(e) {
    if (e.vx) return e.vx;
    const bones = e.rig && e.rig.bones;
    const vx = { shield: null, sniper: null, rack: null, laser: null };
    if (bones && e.type === "hound" && bones.turret) {
      const g = new T.Group();
      const plate = new T.Mesh(geo.plate, mats.plate.clone());
      plate.position.set(0, -0.16, 0.7);
      vx.plate = plate;
      const top = new T.Mesh(geo.rim, mats.stripe);
      top.position.set(0, 0.16, 0.7);
      const bot = new T.Mesh(geo.rim, mats.stripe);
      bot.position.set(0, -0.48, 0.7);
      const slot = new T.Mesh(geo.slot, mats.dark);
      slot.position.set(0, 0.04, 0.73);
      const arm = new T.Mesh(geo.arm, mats.dark);
      arm.position.set(0, 0.02, 0.45);
      g.add(plate, top, bot, slot, arm);
      for (const m of g.children) m.castShadow = !0;
      g.visible = !1;
      bones.turret.add(g);
      vx.shield = g;
      const r = new T.Group();
      const box = new T.Mesh(geo.rack, mats.dark);
      r.add(box);
      for (let i = 0; i < 3; i++) {
        const m = new T.Mesh(geo.mine, mats.mine);
        m.scale.setScalar(0.7);
        m.position.set(0, 0.07 + i * 0.05, 0);
        r.add(m);
      }
      const led = new T.Mesh(geo.led, mats.led);
      led.position.set(0.13, 0.08, -0.17);
      r.add(led);
      r.position.set(0, 0.16, -0.3);
      r.visible = !1;
      (bones.body || bones.turret).add(r);
      vx.rack = r;
    }
    if (bones && e.type === "gull" && bones.gun) {
      const g = new T.Group();
      const barrel = new T.Mesh(geo.barrel, mats.dark);
      barrel.position.set(0, -0.02, 0.36);
      const scope = new T.Mesh(geo.scope, mats.plate);
      scope.position.set(0, 0.035, 0.18);
      const ring = new T.Mesh(geo.cap, mats.led);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.02, 0.6);
      ring.scale.set(0.3, 1, 0.3);
      g.add(barrel, scope, ring);
      g.visible = !1;
      bones.gun.add(g);
      vx.sniper = g;
      const laser = new T.Mesh(geo.laser, mats.laser.clone());
      laser.visible = !1;
      laser.frustumCulled = !1;
      root.add(laser);
      vx.laser = laser;
      const glare = new T.Mesh(geo.glare, mats.glare.clone());
      glare.visible = !1;
      glare.frustumCulled = !1;
      glare.renderOrder = 5;
      root.add(glare);
      vx.glare = glare;
    }
    return (e.vx = vx);
  }

  function decorate(e) {
    if (!n || e.isBoss) return;
    const vx = parts(e);
    const v = e.variant || null;
    vx.shield && (vx.shield.visible = v === "shield");
    vx.rack && (vx.rack.visible = v === "mines");
    vx.sniper && (vx.sniper.visible = v === "sniper");
    vx.laser && (vx.laser.visible = !1);
    vx.glare && (vx.glare.visible = !1);
    e.vs = null;
    if (v === "sniper") {
      e.hp = Math.round(SPEC.sniper.hp * scaleOf("gull", "hp", 45));
      e.hoverFixed || (e.alt = SPEC.sniper.alt + Math.random() * 1.5);
      e.orbitR = SPEC.sniper.range;
      e.vs = { st: "idle", t: 0, cool: 1.5 + Math.random(), lost: 0, ap: new T.Vector3(), flash: 0 };
    } else if (v === "shield") {
      const hp = Math.round(SPEC.shield.plate * 140 * scaleOf("hound", "hp", 140));
      e.vs = { plate: hp, plateMax: hp };
      vx.plate && vx.plate.material.color.setHex(0x2c3138);
    } else if (v === "mines") {
      e.hp = Math.round(SPEC.mines.hp * scaleOf("hound", "hp", 140));
      e.vs = { last: e.pos.clone(), dist: 0, laid: 0 };
    }
  }

  function wrap(e) {
    if (decorated.has(e)) return;
    decorated.add(e);
    const update = e._update.bind(e);
    e._update = (dt) => {
      e.variant === "sniper" && e.alive && (e.cool = Math.max(e.cool, 1));
      update(dt);
      if (!e.variant || !e.vs) return;
      e.variant === "sniper" ? sniper(e, dt) : e.variant === "mines" && layer(e, dt);
    };
    const off = e._deactivate.bind(e);
    e._deactivate = () => {
      off();
      e.vx && e.vx.laser && (e.vx.laser.visible = !1);
      e.vx && e.vx.glare && (e.vx.glare.visible = !1);
    };
  }

  const tmp = { a: null, b: null };
  function chest(p, out) {
    const h = p.hitPos || p.pos;
    return out.set(h.x, p.pos.y + 1.1, h.z);
  }

  function sniper(e, dt) {
    const s = e.vs;
    const S = SPEC.sniper;
    const p = n.player;
    e.orbitR = S.range;
    if (!e.alive || !p) return laser(e, 0);
    tmp.a || ((tmp.a = new T.Vector3()), (tmp.b = new T.Vector3()));
    s.flash = Math.max(0, s.flash - dt);
    if (s.st === "idle") {
      s.cool -= dt;
      e.mode === "engage" &&
        e.los &&
        s.cool <= 0 &&
        p.alive !== !1 &&
        e.pos.distanceTo(p.pos) < S.fireRange &&
        ((s.st = "aim"),
        (s.t = S.aim),
        (s.lost = 0),
        chest(p, s.ap),
        n.events.emit("enemy:telegraph", { enemy: e, type: "sniper", time: S.aim + S.lock, pos: e.pos }));
    } else if (s.st === "aim") {
      s.t -= dt;
      s.lost = e.los ? 0 : s.lost + dt;
      if (s.lost > S.lose || e.mode !== "engage" || p.alive === !1) {
        s.st = "idle";
        s.cool = 1.5;
      } else {
        s.ap.lerp(chest(p, tmp.a), 1 - Math.exp(-S.track * dt));
        s.t <= 0 && ((s.st = "lock"), (s.t = S.lock));
      }
    } else if (s.st === "lock") {
      s.t -= dt;
      s.t <= 0 && fire(e);
    }
    laser(e, s.st === "aim" ? 1 : s.st === "lock" ? 2 : s.flash > 0 ? 3 : 0);
  }

  function fire(e) {
    const s = e.vs;
    const S = SPEC.sniper;
    const dir = tmp.b.copy(s.ap).sub(e.muzzle).normalize();
    const dmg = S.damage * Math.pow(scaleOf("gull", "boltDamage", 7), 0.6);
    const hit = !!(n.combat && n.combat.enemyShot(e.muzzle, dir, { damage: dmg, range: 120, src: "sniper" }));
    shots.sniper++;
    hit && shots.sniperHits++;
    n.fx && n.fx.muzzleFlash && n.fx.muzzleFlash(e.muzzle, dir, { scale: 0.9 });
    play("rifle_shot", e.muzzle, 0.9, 0.62);
    e.vel.addScaledVector(dir, -1.4);
    s.st = "idle";
    s.flash = 0.09;
    s.cool = S.cooldown[0] + Math.random() * (S.cooldown[1] - S.cooldown[0]);
    n.events.emit("enemy:snipe", { enemy: e, hit, damage: dmg });
  }

  function laser(e, mode) {
    const L = e.vx && e.vx.laser;
    const F = e.vx && e.vx.glare;
    if (!L) return;
    if (!mode) {
      L.visible = !1;
      F && (F.visible = !1);
      return;
    }
    const s = e.vs;
    const from = e.muzzle;
    const dir = tmp.b.copy(s.ap).sub(from);
    const want = dir.length() + 30;
    dir.normalize();
    const wall = n.physics.raycast(from, dir, want);
    const len = wall ? wall.dist : want;
    const t = (n.time && n.time.t) || 0;
    const w = mode === 1 ? 0.012 : mode === 2 ? (Math.sin(t * 60) > 0 ? 0.032 : 0.018) : 0.05;
    L.visible = !0;
    L.position.copy(from);
    L.scale.set(w, w, len);
    L.lookAt(tmp.a.copy(from).add(dir));
    L.material.opacity = mode === 1 ? 0.35 + 0.25 * (1 - s.t / SPEC.sniper.aim) : mode === 2 ? 0.9 : 1;
    if (F) {
      const cam = n.camera ? from.distanceTo(n.camera.position) : 20;
      const k = mode === 1 ? 0.5 + 0.5 * (1 - s.t / SPEC.sniper.aim) : mode === 2 ? (Math.sin(t * 40) > 0 ? 1.5 : 1.05) : 2;
      F.visible = !0;
      F.position.copy(from);
      n.camera && (F.position.add(tmp.a.copy(n.camera.position).sub(from).setLength(Math.min(0.6, cam * 0.5))), F.quaternion.copy(n.camera.quaternion));
      F.scale.setScalar(Math.max(0.35, cam * 0.045) * k);
      F.material.opacity = mode === 1 ? 0.75 : 1;
    }
  }

  function layer(e, dt) {
    const s = e.vs;
    const M = SPEC.mines;
    if (!e.alive) return;
    const dx = e.pos.x - s.last.x;
    const dz = e.pos.z - s.last.z;
    s.dist += Math.hypot(dx, dz);
    s.last.copy(e.pos);
    if (s.dist < M.gap) return;
    s.dist = 0;
    const own = mines.filter((m) => m.owner === e);
    if (own.length >= M.perLayer) return;
    mines.length >= M.max && remove(mines[0]);
    lay(e.pos.x, e.pos.z, e);
  }

  function lay(x, z, owner = null) {
    const y = n.physics.groundHeight(x, z, (owner ? owner.pos.y : 0) + 1);
    const g = new T.Group();
    const body = new T.Mesh(geo.mine, mats.mine);
    body.castShadow = !0;
    body.position.y = 0.035;
    const cap = new T.Mesh(geo.cap, mats.dark);
    cap.position.y = 0.085;
    const led = new T.Mesh(geo.led, mats.ledOff);
    led.position.set(0, 0.11, 0);
    g.add(body, cap, led);
    g.position.set(x, y, z);
    g.rotation.y = Math.random() * Math.PI * 2;
    root.add(g);
    const m = { pos: new T.Vector3(x, y + 0.06, z), owner, arm: SPEC.mines.arm, trig: -1, blink: 0, mesh: g, led };
    mines.push(m);
    shots.mines++;
    play("ui_click", m.pos, 0.6, 0.5);
    n.events.emit("mine:laid", { mine: m });
    return m;
  }

  function remove(m) {
    const i = mines.indexOf(m);
    i >= 0 && mines.splice(i, 1);
    root && root.remove(m.mesh);
  }

  function blow(m) {
    if (!mines.includes(m)) return;
    remove(m);
    shots.minesBlown++;
    const M = SPEC.mines;
    const at = m.pos.clone().setY(m.pos.y + 0.3);
    n.fx && n.fx.explosion && n.fx.explosion(at, 0.9);
    n.combat && n.combat.explode(at, M.radius, M.damage * Math.pow(scaleOf("hound", "shotDamage", 5), 0.5), "mine");
  }

  function chain(pos) {
    for (const m of mines.slice())
      m.trig < 0 && Math.hypot(m.pos.x - pos.x, m.pos.y - pos.y, m.pos.z - pos.z) < 2.6 && (m.trig = 0.12);
  }

  function updateMines(dt) {
    const p = n.player;
    const M = SPEC.mines;
    for (const m of mines.slice()) {
      if (m.arm > 0) {
        m.arm -= dt;
        continue;
      }
      if (m.trig < 0) {
        m.blink += dt;
        m.led.material = m.blink % 1.4 < 0.12 ? mats.led : mats.ledOff;
        if (p && p.alive !== !1 && !p.invisible) {
          const d = Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z);
          d < M.trigger &&
            Math.abs(p.pos.y - m.pos.y) < 1.6 &&
            ((m.trig = M.fuse), play("telegraph", m.pos, 1, 1.6), n.events.emit("mine:trip", { mine: m }));
        }
        continue;
      }
      m.trig -= dt;
      m.blink += dt;
      m.led.material = m.blink % 0.12 < 0.06 ? mats.led : mats.ledOff;
      m.trig <= 0 && blow(m);
    }
  }

  function shieldHit(e, dir) {
    if (!e || e.variant !== "shield" || !e.alive || !e.vs || e.vs.plate <= 0) return null;
    const a = e.yaw + (e.tyaw || 0);
    const l = Math.hypot(dir.x, dir.z) || 1;
    const d = (dir.x * Math.sin(a) + dir.z * Math.cos(a)) / l;
    return d < SPEC.shield.front ? "block" : d > SPEC.shield.back ? "back" : null;
  }

  function blocked(e, point, dir, dmg = 0, shot) {
    shots.blocked++;
    const s = e.vs;
    if (s && dmg > 0) {
      s.plate = Math.max(0, s.plate - dmg);
      const f = 1 - s.plate / s.plateMax;
      e.vx && e.vx.plate && e.vx.plate.material.color.setRGB(0.17 + f * 0.55, 0.19 + f * 0.12, 0.22 - f * 0.12);
      s.plate <= 0 && breakPlate(e, point);
    }
    n.events.emit("impact", {
      point: point.clone(),
      normal: dir.clone().negate(),
      dist: 0,
      surface: "metal",
      enemy: null,
      dir,
      from: "player",
      shield: !0,
      sparks: shot && shot.def && shot.def.hitSparks,
    });
    n.events.emit("enemy:shieldBlock", { enemy: e, point, shot });
    n.enemies && n.enemies.debug && n.enemies.debug.ctx && n.enemies.debug.ctx.provoke && n.enemies.debug.ctx.provoke(e);
  }

  function breakPlate(e, point) {
    shots.broken++;
    e.vx && e.vx.shield && (e.vx.shield.visible = !1);
    play("impact_metal", point, 1, 0.6);
    n.events.emit("enemy:shieldBreak", { enemy: e, point });
  }

  function mineHit(origin, dir, maxDist) {
    let best = null;
    let bd = maxDist;
    const r2 = SPEC.mines.hitR * SPEC.mines.hitR;
    for (const m of mines) {
      const ox = m.pos.x - origin.x;
      const oy = m.pos.y - origin.y;
      const oz = m.pos.z - origin.z;
      const t = ox * dir.x + oy * dir.y + oz * dir.z;
      if (t < 0 || t > bd) continue;
      const d2 = ox * ox + oy * oy + oz * oz - t * t;
      d2 < r2 && ((bd = t), (best = m));
    }
    return best ? { mine: best, dist: bd } : null;
  }

  function shootMine(hit, dir) {
    play("impact_metal", hit.mine.pos, 0.8, 1.2);
    blow(hit.mine);
    return { point: hit.mine.pos.clone(), dist: hit.dist, surface: "metal", enemy: null, dir, from: "player", mine: !0 };
  }

  function update(dt) {
    if (!n || dt <= 0) return;
    updateMines(dt);
  }

  function reset() {
    clear();
    rulesKey = "";
    reached.clear();
    for (const k of Object.keys(counters)) delete counters[k];
    for (const k of Object.keys(shots)) shots[k] = 0;
  }

  function clear() {
    for (const m of mines.slice()) remove(m);
    const list = (n && n.enemies && n.enemies.debug) || {};
    for (const e of list.gulls || []) e.vx && (e.vx.laser && (e.vx.laser.visible = !1), e.vx.glare && (e.vx.glare.visible = !1));
  }

  function label(e) {
    return (e && e.variant && SPEC[e.variant] && SPEC[e.variant].label) || null;
  }

  return {
    SPEC,
    HOLDOUT,
    init,
    reset,
    clear,
    update,
    assign,
    awake,
    rules,
    label,
    shieldHit,
    blocked,
    mineHit,
    shootMine,
    lay,
    blow,
    get mines() {
      return mines;
    },
    get shots() {
      return shots;
    },
  };
})();
