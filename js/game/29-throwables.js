const SLThrow = (() => {
  const SPEC = {
    frag: { name: "Frag", max: 2, fuse: 3, speed: 17, lift: 0.22, bounce: 0.38, radius: 7, damage: 200, size: 1.25 },
    smoke: { name: "Smoke", max: 2, fuse: 1.2, speed: 15, lift: 0.24, bounce: 0.25, cloud: 4.4, life: 12, grow: 1.4, fade: 2.2 },
  };
  const KINDS = ["frag", "smoke"];
  const WIND = 0.16;
  const RECOVER = 0.3;
  const GRAVITY = 13;
  const STEP = 1 / 90;

  let n = null;
  let T = null;
  let root = null;
  let hud = null;
  let hudKey = "";
  let geo = null;
  let mats = null;
  let hold = null;
  const count = { frag: SPEC.frag.max, smoke: SPEC.smoke.max };
  const live = [];
  const clouds = [];
  const thrown = { frag: 0, smoke: 0 };

  function init(game) {
    n = game;
    T = n.THREE;
    root = new T.Group();
    root.name = "throwables";
    n.scene.add(root);
    geo = {
      frag: new T.IcosahedronGeometry(0.055, 1),
      smoke: new T.CylinderGeometry(0.038, 0.038, 0.14, 12),
    };
    mats = {
      frag: new T.MeshStandardMaterial({ color: 0x3b4430, roughness: 0.55, metalness: 0.35 }),
      smoke: new T.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.5, metalness: 0.5 }),
    };
  }

  function play(name, pos, gain = 1, pitch = 1) {
    try {
      n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.05 });
    } catch {}
  }

  function message(text) {
    n.hud && n.hud.message && n.hud.message(text, 1.2);
  }

  function reset() {
    clear();
    for (const k of KINDS) count[k] = SPEC[k].max;
    thrown.frag = thrown.smoke = 0;
    render(!0);
  }

  function clear() {
    for (const p of live) root && root.remove(p.mesh);
    live.length = 0;
    for (const c of clouds) c.mesh && root && root.remove(c.mesh);
    clouds.length = 0;
    hold && n.weapon && n.weapon.offhand(!1);
    hold = null;
  }

  function refill() {
    const short = KINDS.filter((k) => count[k] < SPEC[k].max);
    if (!short.length) return null;
    const kind = short[Math.floor(Math.random() * short.length)];
    count[kind]++;
    render(!0);
    return kind;
  }

  function forward(out) {
    return out.set(0, 0, -1).applyQuaternion(n.camera.quaternion);
  }

  function start(kind) {
    const w = n.weapon;
    if (!count[kind]) return message(`No ${SPEC[kind].name.toLowerCase()} grenades`);
    if (!w || !w.canThrow || !w.canThrow()) return;
    count[kind]--;
    hold = { kind, t: 0, thrown: !1, after: 0 };
    w.offhand(!0);
    play("pistol_slide", n.player.eye, 0.55, 1.7);
    render(!0);
  }

  function release() {
    const p = n.player;
    const spec = SPEC[hold.kind];
    const fwd = forward(new T.Vector3());
    const right = new T.Vector3(-fwd.z, 0, fwd.x).normalize();
    const eye = (p.eye || p.pos).clone();
    const from = eye.clone().addScaledVector(fwd, 0.35).addScaledVector(right, 0.14);
    from.y -= 0.12;
    const d = from.clone().sub(eye);
    n.physics.raycast(eye, d.clone().normalize(), d.length() + 0.05) && from.copy(eye);
    const vel = fwd.multiplyScalar(spec.speed);
    vel.y += spec.speed * spec.lift;
    p.vel && vel.addScaledVector(p.vel, 0.6);
    const mesh = new T.Mesh(geo[hold.kind], mats[hold.kind]);
    mesh.position.copy(from);
    mesh.castShadow = !0;
    root.add(mesh);
    const fuse = hold.kind === "frag" ? spec.fuse - hold.t : spec.fuse;
    live.push({ kind: hold.kind, pos: from, vel, fuse, mesh, rest: !1, wet: !1, spin: new T.Vector3(Math.random() * 9, Math.random() * 9, 0) });
    thrown[hold.kind]++;
    n.events.emit("weapon:throw", { kind: hold.kind, cooked: hold.kind === "frag" ? hold.t : 0 });
    play("gear_rustle", eye, 0.9, 1.25);
    hold.thrown = !0;
    hold.after = 0;
  }

  function holdTick(dt) {
    const p = n.player;
    const w = n.weapon;
    if (!p || !p.alive) {
      w && w.offhand(!1);
      hold = null;
      return;
    }
    hold.t += dt;
    if (hold.thrown) {
      hold.after += dt;
      hold.after >= RECOVER && (w.offhand(!1), (hold = null));
      return;
    }
    if (hold.kind === "frag" && hold.t >= SPEC.frag.fuse) {
      const at = (p.eye || p.pos).clone().addScaledVector(forward(new T.Vector3()), 0.4);
      thrown.frag++;
      n.events.emit("weapon:throw", { kind: "frag", cooked: hold.t });
      frag(at);
      hold.thrown = !0;
      hold.after = 0;
      return;
    }
    const cooking = hold.kind === "frag" && n.input.down("frag");
    hold.t >= WIND && !cooking && release();
  }

  function move(pr, h) {
    const spec = SPEC[pr.kind];
    pr.vel.y -= GRAVITY * h;
    const len = pr.vel.length() * h;
    if (len < 1e-6) return;
    const dir = pr.vel.clone().normalize();
    const hit = n.physics.raycast(pr.pos, dir, len + 0.06);
    if (!hit) {
      pr.pos.addScaledVector(pr.vel, h);
      return;
    }
    pr.pos.copy(hit.point).addScaledVector(hit.normal, 0.06);
    if (hit.surface === "water") {
      pr.rest = !0;
      pr.wet = !0;
      pr.vel.set(0, 0, 0);
      play("impact_water", pr.pos, 0.6, 1.4);
      return;
    }
    const vn = pr.vel.dot(hit.normal);
    pr.vel.addScaledVector(hit.normal, -(1 + spec.bounce) * vn).multiplyScalar(0.72);
    Math.abs(vn) > 2.2 && play(hit.box ? "shell_bounce_metal" : "shell_bounce", pr.pos, Math.min(1, Math.abs(vn) / 9), 0.55);
    hit.normal.y > 0.6 && pr.vel.length() < 1.3 && ((pr.rest = !0), pr.vel.set(0, 0, 0));
  }

  function step(pr, dt) {
    if (!pr.rest) {
      let left = dt;
      while (left > 1e-6 && !pr.rest) {
        const h = Math.min(STEP, left);
        move(pr, h);
        left -= h;
      }
      const g = n.physics.groundHeight(pr.pos.x, pr.pos.z, pr.pos.y + 0.4);
      pr.pos.y < g - 0.2 && ((pr.pos.y = g + 0.06), (pr.rest = !0), pr.vel.set(0, 0, 0));
      pr.mesh.rotation.x += pr.spin.x * dt;
      pr.mesh.rotation.y += pr.spin.y * dt;
    }
    pr.mesh.position.copy(pr.pos);
    pr.mesh.position.y -= pr.wet ? 0.25 : 0;
    pr.fuse -= dt;
    return pr.fuse <= 0;
  }

  function frag(pos) {
    const { radius, damage, size } = SPEC.frag;
    const at = pos.clone();
    at.y += 0.25;
    return blast(at, { radius, damage, size, source: "frag" });
  }

  function creditShot(hits, before, at, shot) {
    const hurt = hits
      .map((h) => ({ ...h, dealt: before.get(h.enemy) - Math.max(0, h.enemy.hp) }))
      .filter((h) => h.killed || h.dealt > 0);
    hurt.length && n.combat.stats.hits++;
    const { id, gun, ads } = shot;
    for (const { enemy, killed, dealt, part = "body" } of hurt)
      n.events.emit("player:hitEnemy", { enemy, part, killed, weak: !1, dist: shot.origin.distanceTo(at), damage: dealt, shot: { id, gun, ads } });
  }

  function blast(at, { radius, damage, size, source, shot, direct }) {
    try {
      n.fx.explosion(at, size);
      n.fx.debris(at, { count: 16, color: 0x2a2d26, size: 0.07, speed: 11, spread: 1.6 });
    } catch {}
    const before = new Map(n.enemies.list.map((e) => [e, e.hp]));
    const hits = n.combat.explode(at, radius, damage, source, direct) || [];
    if (shot) creditShot(hits, before, at, shot);
    else for (const h of hits) n.events.emit("player:hitEnemy", { enemy: h.enemy, part: h.part || "body", killed: h.killed, weak: !1, grenade: source });
    const p = n.player;
    if (p && p.addShake) {
      const k = Math.max(0, 1 - p.pos.distanceTo(at) / 26);
      k > 0 && p.addShake(0.2 + 0.9 * k * k);
    }
    n.input && n.input.rumble && n.input.rumble(0.7, 0.9, 180);
    return hits;
  }

  function smoke(pr) {
    const c = { pos: pr.pos.clone(), t: 0, puff: 0, mesh: pr.mesh, r: 0 };
    const { x, z } = c.pos;
    const { area } = n.physics;
    const floor = n.physics.groundHeight(x, z, c.pos.y + 0.4);
    c.pos.y = area.landHeight && !area.groundAt(x, z) ? Math.max(floor, area.landHeight(x, z)) : floor;
    clouds.push(c);
    play("pistol_dry", c.pos, 1, 0.5);
    play("whiz", c.pos, 0.7, 0.35);
  }

  function cloudRadius(c) {
    const s = SPEC.smoke;
    if (c.t < 0) return 0;
    const grow = Math.min(1, c.t / s.grow);
    const fade = c.t > s.life - s.fade ? Math.max(0, (s.life - c.t) / s.fade) : 1;
    return s.cloud * grow * fade;
  }

  function cloudTick(c, dt) {
    const s = SPEC.smoke;
    c.t += dt;
    c.r = cloudRadius(c);
    if (c.t >= s.life) return !0;
    c.puff -= dt;
    const emit = c.t < s.life - s.fade * 0.6;
    while (emit && c.puff <= 0 && n.fx && n.fx.smoke) {
      c.puff += c.t < 1.2 ? 0.035 : 0.09;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * Math.max(0.4, c.r * 0.75);
      const at = new T.Vector3(c.pos.x + Math.cos(a) * r, c.pos.y + 0.3 + Math.random() * 1.9, c.pos.z + Math.sin(a) * r);
      n.fx.smoke(at, { size: 2.6 + Math.random() * 1.2, life: 2.8 + Math.random(), rise: 0.12, count: 1, alpha: 0.62, color: 0xa4a7aa });
    }
    return !1;
  }

  function blocks(a, b) {
    for (const c of clouds) {
      const r = c.r;
      if (r < 0.6) continue;
      const cx = c.pos.x;
      const cy = c.pos.y + 1.3;
      const cz = c.pos.z;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const L = dx * dx + dy * dy + dz * dz;
      const t = L > 1e-8 ? Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy + (cz - a.z) * dz) / L)) : 0;
      const px = a.x + dx * t - cx;
      const py = (a.y + dy * t - cy) * 0.7;
      const pz = a.z + dz * t - cz;
      if (px * px + py * py + pz * pz < r * r) return !0;
    }
    return !1;
  }

  function update(dt) {
    if (!n) return;
    const p = n.player;
    if (hold) holdTick(dt);
    else if (p && p.alive && n.input && n.input.pressed)
      for (const k of KINDS)
        if (n.input.pressed(k)) {
          start(k);
          break;
        }
    for (let i = live.length - 1; i >= 0; i--) {
      const pr = live[i];
      if (!step(pr, dt)) continue;
      live.splice(i, 1);
      if (pr.kind === "frag") {
        root.remove(pr.mesh);
        pr.wet ? play("impact_water", pr.pos, 1, 0.5) : frag(pr.pos);
      } else smoke(pr);
    }
    for (let i = clouds.length - 1; i >= 0; i--)
      if (cloudTick(clouds[i], dt)) {
        clouds[i].mesh && root.remove(clouds[i].mesh);
        clouds.splice(i, 1);
      }
    render(!1);
  }

  function keys() {
    const dev = n.input && n.input.device;
    return dev === "pad" ? { frag: "LB", smoke: "D-pad ↓" } : { frag: "G", smoke: "H" };
  }

  function render(force) {
    if (!n) return;
    const touch = !!(n.input && n.input.touch);
    const cook = hold && hold.kind === "frag" && !hold.thrown ? Math.max(0, SPEC.frag.fuse - hold.t).toFixed(1) : "";
    const k = keys();
    const key = [count.frag, count.smoke, touch, cook, k.frag].join("|");
    if (!force && key === hudKey) return;
    hudKey = key;
    for (const kind of KINDS) {
      const b = document.querySelector(`.t-${kind}`);
      b && ((b.dataset.n = String(count[kind])), b.classList.toggle("empty", !count[kind]));
    }
    if (!hud) {
      const host = document.querySelector(".h-ammo");
      if (!host) return;
      hud = document.createElement("div");
      hud.className = "h-throw";
      host.appendChild(hud);
    }
    hud.hidden = touch;
    hud.innerHTML = KINDS.map(
      (kind) =>
        `<span class="${count[kind] ? "" : "out"}${kind === "frag" && cook ? " cook" : ""}"><kbd>${k[kind]}</kbd>${SPEC[kind].name} <b>${
          kind === "frag" && cook ? cook + "s" : "×" + count[kind]
        }</b></span>`,
    ).join("");
  }

  return {
    SPEC,
    init,
    reset,
    clear,
    refill,
    update,
    blocks,
    frag,
    blast,
    get counts() {
      return { ...count };
    },
    get thrown() {
      return { ...thrown };
    },
    get holding() {
      return hold ? hold.kind : null;
    },
    get live() {
      return live.map((p) => ({ kind: p.kind, pos: p.pos.clone(), fuse: p.fuse, rest: p.rest }));
    },
    get clouds() {
      return clouds.map((c) => ({ pos: c.pos.clone(), r: c.r, t: c.t }));
    },
  };
})();
