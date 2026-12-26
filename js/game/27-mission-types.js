var SLMissionTypes = (() => {
  let k = null;
  let n = null;
  let T = null;
  let P = null;
  const shootables = new Map();

  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const tag = (e) => ({ e, id: e.id });
  const live = (t) => !!t && !!t.e && t.e.alive && t.e.id === t.id;
  const clock = (t) => {
    t = Math.max(0, Math.ceil(t));
    return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  };

  function create(kit) {
    k = kit;
    n = kit.n;
    T = n.THREE;
    SLBossModels.bind(n);
    P = SLBossModels.parts;
    n.events.on("impact", (e) => {
      if (!e || e.from !== "player" || !e.box) return;
      const h = shootables.get(e.box);
      h && h(e);
    });
    return { elim, hunt, nests, defuse, recon, payload };
  }

  function play(name, pos, gain = 1, pitch = 1) {
    try {
      n.audio && n.audio.play && n.audio.play(name, { pos, gain, pitch, jitter: 0.04 });
    } catch {}
  }

  function boom(pos, size, radius, damage) {
    try {
      n.fx.explosion(pos, size);
      n.fx.debris(pos, { count: 18, color: 0x2b2e33, size: 0.11, speed: 10, spread: 1.8 });
    } catch {}
    if (radius)
      try {
        n.combat.explode(pos, radius, damage, "explosive");
      } catch {}
  }

  function place(group, x, z, rot = 0) {
    group.position.set(x, k.ground(x, z), z);
    group.rotation.y = rot;
    k.root.add(group);
    group.updateMatrixWorld(!0);
    return group;
  }

  function solid(group, boxes, opts = {}) {
    const out = [];
    const b = new T.Box3();
    for (const [min, max] of boxes) {
      b.min.fromArray(min);
      b.max.fromArray(max);
      b.applyMatrix4(group.matrixWorld);
      const c = k.addCollider(b.min.clone(), b.max.clone(), { surface: "metal", noNav: !0, ...opts });
      c && out.push(c);
    }
    return out;
  }

  function glowPulse(mat) {
    const base = mat.color.clone();
    return (f) => mat.color.copy(base).multiplyScalar(f);
  }

  function spawnAt(type, x, z, opts = {}) {
    const p = V3(x, 0, z);
    if (SLKinds[type].ground) {
      try {
        if (!n.physics.nav.isWalkable(x, z)) {
          const q = n.physics.nav.randomPoint(p, 3);
          q && p.set(q.x, 0, q.z);
        }
      } catch {}
    } else p.y = k.ground(x, z, 3) + (opts.alt || 6 + Math.random() * 2);
    try {
      const dressed = SLVariants.assign(type, { state: "patrol", ...opts });
      return n.enemies.spawn(type, p, type === "stevedore" ? SLStevedores.assignRole(dressed) : dressed);
    } catch {
      return null;
    }
  }

  function nearPoint(x, z, r) {
    try {
      const q = n.physics.nav.randomPoint(V3(x, 0, z), r);
      if (q) return [q.x, q.z];
    } catch {}
    const a = Math.random() * Math.PI * 2;
    return [x + Math.cos(a) * r * 0.6, z + Math.sin(a) * r * 0.6];
  }

  function threatsOn(pos, range = 22) {
    const eye = V3(pos.x, pos.y + 0.9, pos.z);
    let dmg = 0;
    for (const e of n.enemies.list) {
      if (!e.alive || e.passive || e.isBoss || e.stunned || e.unarmed) continue;
      if (e.mode !== "engage" && (SLStealth.quiet || e.mode !== "investigate")) continue;
      const d = e.pos.distanceTo(pos);
      if (d > range) continue;
      let los = !1;
      try {
        los = n.physics.lineOfSight(V3(e.pos.x, e.pos.y + 1, e.pos.z), eye);
      } catch {}
      los && (dmg += (SLKinds[e.type]?.ground ? 2 : 1.4) * (d < 8 ? 1.5 : 1) * (e.numbers?.escortMul || 1));
    }
    return dmg;
  }

  function hostilesNear(pos, r) {
    for (const e of n.enemies.list)
      if (e.alive && !e.passive && !e.isBoss && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) < r && Math.abs(e.pos.y - pos.y) < 4) return !0;
    return !1;
  }

  function elim(spec) {
    const [cx, cz] = spec.pos;
    const center = V3(cx, k.ground(cx, cz), cz);
    const R = spec.radius || 10;
    const label = spec.label || "area";
    const { stand } = spec;
    const queue = [];
    for (const [type, count] of Object.entries(spec.enemies || { hound: 3 })) for (let i = 0; i < count; i++) queue.push(type);
    const total = queue.length;
    const group = [];
    let killed = 0;
    let retryT = 0;
    let entered = !1;
    let revealT = spec.reveal ?? 20;
    const spawnQueued = () => {
      for (let i = queue.length - 1; i >= 0; i--) {
        const type = queue[i];
        const place = stand?.[type]?.[queue.slice(0, i).filter((other) => other === type).length];
        const [x, z] = place || nearPoint(cx, cz, R * 0.7);
        const e = spawnAt(type, x, z, { patrolRadius: R * 0.6, yaw: place ? stand.yaw : Math.random() * 6.28 });
        if (!e) continue;
        place && SLKinds[type].ground && (e.waitT = Infinity);
        group.push(tag(e));
        queue.splice(i, 1);
      }
    };
    return {
      spec,
      text: () => `Clear the ${label} (${killed}/${total})`,
      start() {
        spawnQueued();
        for (const [type, posts] of Object.entries(spec.watch || {})) for (const [x, z] of posts) spawnAt(type, x, z, { patrolRadius: R * 0.6 });
        api().radio(spec.radio || `Hostiles holding the ${label}. Clear them out.`, 4);
      },
      update(dt) {
        if (queue.length && (retryT -= dt) <= 0) {
          retryT = 1;
          spawnQueued();
        }
        for (const t of group)
          if (!t.dead && !live(t) && !SLStevedores.mayReturn(t.e, t.id)) {
            SLStevedores.writeOff(t.e, t.id);
            t.dead = !0;
            killed++;
            api().objectiveDone("elim", killed, total);
          }
        const p = k.player();
        if (p && !entered && k.dist2(p.pos, center) < (spec.approach ?? R + 6)) {
          entered = !0;
          api().message(spec.enterMsg || `Contact at the ${label}`, 2.4);
        }
        entered && (revealT -= dt);
        api().setObjective(this.text());
      },
      markers() {
        const left = group.filter((t) => live(t) || SLStevedores.mayReturn(t.e, t.id));
        if (left.length && (!entered || (revealT > 0 && left.length > 2))) return [{ id: "elim-area", short: "CLR", label, pos: center, kind: "target" }];
        return left.map((t, i) => ({ id: "elim" + i, short: "X", label: "Hostile", pos: t.e.pos, kind: "target" }));
      },
      isDone: () => !queue.length && killed >= total,
      dispose() {},
    };
  }

  function crest(e) {
    const rig = e.rig;
    if (!rig || !rig.group) return null;
    const g = new T.Group();
    const red = P.glow(0xff2a14, 9);
    const dark = P.mat("gunmetal", 0x2a2d31);
    P.box(0.07, 0.05, 0.62, red, g, 0, 0, -0.05, 0, 0, 0);
    P.cylY(0.012, 0.012, 0.55, dark, g, 0.09, 0.27, -0.32);
    P.mesh(new T.SphereGeometry(0.035, 8, 6), red, g, 0.09, 0.56, -0.32);
    for (const sx of [-1, 1]) P.box(0.04, 0.12, 0.18, red, g, sx * 0.2, -0.04, 0.12);
    g.position.set(0, 1.02, 0);
    g.traverse((m) => m.isMesh && (m.castShadow = !1));
    (rig.body || rig.group).add(g);
    return g;
  }

  function hunt(spec) {
    const name = spec.name || "Alpha";
    const goal = spec.goal || `Hunt the pack ${name.toLowerCase()}s`;
    const hpMul = spec.hpMul || 2.6;
    const PING = spec.ping || 9;
    const later = spec.targets.map(([x, z], i) => ({ i, x, z }));
    const pending = later.splice(0, spec.nextAfter ? 1 : later.length);
    const alphas = [];
    const total = spec.targets.length;
    let killed = 0;
    let pingT = 2;
    let retryT = 0;
    let nextT = 0;
    const watch = (spec.watch || []).slice();
    const release = (from) => {
      const s = later[0];
      const at = SLStealth.outOfSight("hound", from, s.x, s.z);
      if (!at) return (nextT = 1);
      const how = SLStealth.quiet ? {} : { state: "alert", target: from };
      if (!spawnAlpha({ ...s, x: at.x, z: at.z }, from, how)) return (nextT = 1);
      later.shift();
      nextT = spec.nextAfter;
    };
    const spawnAlpha = (s, from, how = {}) => {
      const e = spawnAt("hound", s.x, s.z, { patrolRadius: spec.roam || 8, variant: null, ...how });
      if (!e) return null;
      e.hp = Math.round(e.hp * hpMul);
      e.maxHp = e.hp;
      e.elite = !0;
      alphas.push({ i: s.i, t: tag(e), mark: e.pos.clone(), crest: crest(e), dead: !1 });
      for (const type of spec.escorts || []) {
        const hidden = (SLStealth.quiet || spec.nextAfter) && SLStealth.escortSpot(type, from, s.x, s.z);
        const [x, z] = hidden ? [hidden.x, hidden.z] : killed ? [s.x, s.z] : nearPoint(s.x, s.z, 3.5);
        spawnAt(type, x, z, { patrolRadius: (spec.roam || 8) + 2, ...how });
      }
      return e;
    };
    const spawnPending = () => {
      for (let j = pending.length - 1; j >= 0; j--) {
        spawnAlpha(pending[j], n.level.playerStart.pos) && pending.splice(j, 1);
      }
    };
    const unCrest = (a) => {
      a.crest && a.crest.parent && a.crest.parent.remove(a.crest);
      a.crest = null;
      a.t.e.elite = !1;
    };
    return {
      spec,
      text: () => (total === 1 ? `Hunt the ${name.toLowerCase()}` : `${goal} (${killed}/${total})`),
      start() {
        spawnPending();
        api().radio(spec.radio ?? `Three ${name.toLowerCase()}s are running the packs. Their positions ping every few seconds. Put them down.`, 4.6);
      },
      update(dt) {
        if (pending.length && (retryT -= dt) <= 0) {
          retryT = 1;
          spawnPending();
        }
        while (watch.length && SLVariants.awake(watch[0].variant)) {
          const { type, variant, pos } = watch.shift();
          spawnAt(type, pos[0], pos[1], { variant, patrolRadius: spec.roam || 8 });
        }
        const p = k.player();
        if (later.length && killed && p && !k.failed() && (nextT -= dt) <= 0) release(p.pos);
        pingT -= dt;
        const ping = pingT <= 0;
        ping && (pingT = PING);
        for (const a of alphas) {
          if (a.dead) continue;
          if (!live(a.t)) {
            a.dead = !0;
            unCrest(a);
            killed++;
            api().objectiveDone("hunt", killed, total);
            if (killed < total) {
              spec.nextAfter ? (nextT = spec.nextAfter) : api().wave(killed - 1);
              api().radio(SLStealth.quiet ? spec.quietLine || `${name} down, and the pack has not noticed.` : killed === 1 ? spec.firstLine || `${name} down. The rest of the pack is coming for you.` : `Another ${name.toLowerCase()} down. One left.`, 3.4);
            } else api().radio(spec.allLine || `Last ${name.toLowerCase()} is scrap. The packs have gone deaf.`, 3.4);
            continue;
          }
          const near = p && k.dist2(p.pos, a.t.e.pos) < 16;
          (near || ping) && a.mark.copy(a.t.e.pos);
        }
        api().setObjective(this.text());
      },
      markers: () =>
        alphas.filter((a) => !a.dead).map((a) => ({ id: "alpha" + a.i, short: "A", label: name, pos: a.mark, kind: "target" })),
      isDone: () => !pending.length && killed >= total,
      dispose() {
        for (const a of alphas) unCrest(a);
      },
    };
  }

  function dockModel(sign) {
    const g = new T.Group();
    const dark = P.mat("steel_dark", 0x3d4146);
    const gun = P.mat("gunmetal", 0x2a2d31);
    const orange = P.mat("armor_orange", 0xc1661a);
    const stripes = P.mat("hazard_stripes", 0xd29a17);
    const bare = P.mat("steel_bare", 0xb4b8bb);
    const rubber = P.mat("rubber", 0x101010);
    const coil = P.glow(0xff5a24, 5);
    const core = P.glow(0xff3a18, 7);
    const lampMat = P.glow(0xff2a1a, 9);
    P.box(2.8, 0.22, 2.2, dark, g, 0, 0.11, 0);
    P.box(2.9, 0.06, 0.18, stripes, g, 0, 0.25, 1.05);
    P.box(1.7, 0.04, 1.5, rubber, g, 0, 0.24, 0.25);
    for (const x of [-0.55, 0, 0.55]) P.box(0.07, 0.03, 1.3, coil, g, x, 0.27, 0.25);
    const meshes = [];
    const pylons = [];
    for (const sx of [-1, 1]) {
      const pylon = new T.Group();
      pylon.position.set(sx * 1.15, 0.22, -0.1);
      g.add(pylon);
      pylons.push(pylon);
      P.prism(
        [
          [-0.35, 0],
          [-0.35, 1.7],
          [-0.15, 2.0],
          [0.3, 2.0],
          [0.35, 1.6],
          [0.35, 0],
        ],
        0.34,
        orange,
        pylon,
      );
      for (let i = 0; i < 3; i++) P.mesh(new T.TorusGeometry(0.2, 0.045, 8, 20), coil, pylon, -sx * 0.19, 0.55 + i * 0.42, 0.05, 0, Math.PI / 2, 0);
      P.label(sign, 0.55, pylon, sx * 0.18, 1.25, 0, sx * (Math.PI / 2), "black");
      P.bolts(pylon, bare, sx * 0.175, 0.25, [-0.2, 0.2]);
    }
    const gantry = new T.Group();
    gantry.position.set(0, 2.3, -0.1);
    g.add(gantry);
    P.box(2.66, 0.22, 0.4, gun, gantry, 0, 0, 0);
    P.box(2.7, 0.05, 0.42, stripes, gantry, 0, 0.13, 0);
    P.cylY(0.06, 0.06, 0.5, bare, gantry, 0, -0.35, 0);
    P.box(0.7, 0.12, 0.3, dark, gantry, 0, -0.62, 0);
    for (const sx of [-1, 1]) P.box(0.06, 0.3, 0.2, gun, gantry, sx * 0.32, -0.8, 0);
    const lamp = P.mesh(new T.SphereGeometry(0.08, 10, 8), lampMat, gantry, 0, 0.22, 0.22);
    const coreG = new T.Group();
    coreG.position.set(0, 0.22, -0.82);
    g.add(coreG);
    P.cylY(0.44, 0.48, 0.25, dark, coreG, 0, 0.12, 0);
    const glass = P.cylY(0.28, 0.28, 0.9, core, coreG, 0, 0.7, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + Math.PI / 4;
      P.box(0.08, 1.0, 0.08, gun, coreG, Math.cos(a) * 0.36, 0.7, Math.sin(a) * 0.36);
    }
    P.cylY(0.42, 0.38, 0.14, dark, coreG, 0, 1.22, 0);
    const hoses = [-1, 1].map((sx) =>
      P.tube(
        [
          [sx * 0.3, 0.75, -0.8],
          [sx * 0.75, 0.32, -0.62],
          [sx * 1.0, 0.6, -0.3],
        ],
        0.04,
        rubber,
        g,
      ),
    );
    g.traverse((m) => m.isMesh && meshes.push(m));
    return {
      group: g,
      gantry,
      glass,
      lamp,
      pulse: [glowPulse(coil), glowPulse(core)],
      wreck() {
        coil.color.setHex(0x1a0f0a);
        core.color.setHex(0x120a08);
        lamp.visible = !1;
        glass.visible = !1;
        gantry.rotation.z = 0.32;
        gantry.position.y = 1.95;
        gantry.position.x = 0.25;
        for (const m of meshes) m.material === orange && (m.material = dark);
      },
      flatten() {
        const crush = (part, position, rotation, scale) => (part.position.set(...position), part.rotation.set(...rotation), part.scale.set(...scale));
        crush(pylons[0], [-1, 0.33, 0.42], [0, 0.12, -Math.PI / 2], [0.35, 1, 1]);
        crush(pylons[1], [1.05, 0.33, -0.42], [0, 0.1, Math.PI / 2], [0.35, 1, 1]);
        crush(gantry, [0.1, 0.36, 0], [Math.PI / 2, 0.02, 0.35], [1, 1, 0.3]);
        crush(coreG, [-0.55, 0.33, -0.8], [0, 0.12, -Math.PI / 2], [0.2, 1, 1]);
        for (const hose of hoses) hose.visible = !1;
      },
      boxes: [
        [
          [-1.4, 0, -1.1],
          [1.4, 0.27, 1.1],
        ],
        [
          [-1.32, 0, -0.45],
          [-0.98, 2.3, 0.25],
        ],
        [
          [0.98, 0, -0.45],
          [1.32, 2.3, 0.25],
        ],
        [
          [-1.33, 2.18, -0.3],
          [1.33, 2.46, 0.1],
        ],
        [
          [-0.48, 0, -1.3],
          [0.48, 1.5, -0.34],
        ],
      ],
    };
  }

  const PRINTS = {
    hound: { plural: "Hounds", dock: "kennel docks", unit: "KENNEL DOCK", sign: "K9 DOCK" },
    stevedore: { plural: "Stevedores", dock: "assembly docks", unit: "ASSEMBLY DOCK", sign: "S7 DOCK" },
  };
  const ROLE_NAMES = { rifleman: "Rifleman", mechanic: "Mechanic", foreman: "Foreman" };
  const nameOf = (e) => ROLE_NAMES[e.role] || "Hound";
  const STEP_OUT = 1.2;

  function nests(spec) {
    const kind = spec.kind || "hound";
    const prints = PRINTS[kind];
    const HP = spec.hp || 380;
    const EVERY = spec.every || 13;
    const MAX_OUT = spec.maxOut || 2;
    const WAKE = spec.wake || 48;
    const sites = spec.sites.map(([x, z, rot], i) => {
      const m = dockModel(prints.sign);
      place(m.group, x, z, rot || 0);
      const front = V3(Math.sin(rot || 0), 0, Math.cos(rot || 0));
      const s = {
        i,
        m,
        hp: HP,
        alive: !0,
        rot: rot || 0,
        pos: V3(x, m.group.position.y + 1.1, z),
        door: [x + front.x * 2.2, z + front.z * 2.2],
        spawnT: 3 + i * 2.5,
        out: [],
        flash: 0,
        boxes: [],
      };
      s.boxes = solid(m.group, m.boxes, { noNav: !spec.blockPaths });
      for (const b of s.boxes) shootables.set(b, (e) => hit(s, e.damage ?? ((n.weapon && n.weapon.damage) || 26)));
      return s;
    });
    const total = sites.length;
    let wrecked = 0;
    let bar = null;
    let barT = 0;
    let barSite = null;
    let printedSaid = !1;
    function hit(s, amt) {
      if (!s.alive || k.failed()) return;
      s.hp -= amt;
      s.flash = 0.09;
      barSite = s;
      barT = 2.6;
      s.hp <= 0 && wreck(s);
    }
    function wreck(s) {
      s.alive = !1;
      s.hp = 0;
      for (const b of s.boxes) shootables.delete(b);
      boom(s.pos.clone(), 1.9, 5, 80);
      s.m.wreck();
      spec.blockPaths && clearWay(s);
      play("explosion_big", s.pos, 1);
      wrecked++;
      api().objectiveDone("nest", wrecked, total);
      if (wrecked < total) api().radio(wrecked === 1 ? spec.firstLine || "Dock is scrap. That is one less printer." : `${total - wrecked} dock left.`, 3);
    }
    function besideDock(s) {
      const free = n.physics.nav.nearest(...s.door);
      return free ? [free.x, free.z] : s.door;
    }
    function print(s, target) {
      const [x, z] = spec.blockPaths ? besideDock(s) : s.door;
      const how = { state: "alert", target, ...(kind === "stevedore" && { role: "rifleman" }) };
      if (kind !== "stevedore" || spec.blockPaths) return spawnAt(kind, x, z, how);
      const e = spawnAt(kind, s.pos.x, s.pos.z, { ...how, yaw: s.rot });
      return e && Object.assign(e, { path: [V3(x, e.pos.y, z)], wp: 0, planT: STEP_OUT });
    }
    const counts = (t) => live(t) || SLStevedores.mayReturn(t.e, t.id);
    function clearWay(s) {
      s.m.flatten();
      const [, ...standing] = s.boxes;
      for (const b of standing) {
        k.removeCollider(b);
        n.fx.eraseDecals(b);
      }
    }
    return {
      spec,
      text: () => `Destroy the ${spec.label || prints.dock} (${wrecked}/${total})`,
      start() {
        api().radio(spec.radio || `Those docks are printing ${prints.plural}. Shoot them to scrap or blow them. Explosives do the most damage.`, 4.6);
      },
      update(dt) {
        const p = k.player();
        const t = n.time ? n.time.t : performance.now() / 1000;
        for (const s of sites) {
          if (!s.alive) continue;
          const f = 0.55 + 0.45 * Math.sin(t * 3 + s.i) + (s.flash > 0 ? 2 : 0) + (1 - s.hp / HP) * 0.6 * Math.sin(t * 23);
          s.m.pulse[0](Math.max(0.15, f));
          s.m.pulse[1](Math.max(0.3, f * 1.2));
          s.flash -= dt;
          s.m.lamp.visible = Math.sin(t * 6 + s.i) > 0;
          s.out = s.out.filter(counts);
          if (!p || k.dist2(p.pos, s.pos) > WAKE) continue;
          s.spawnT -= dt;
          if (s.spawnT > 0) continue;
          s.spawnT = EVERY;
          if (s.out.length >= MAX_OUT) continue;
          const e = print(s, p.pos);
          if (!e) continue;
          s.out.push(tag(e));
          s.flash = 0.4;
          play("container_bang", s.pos, 0.7, 1.3);
          if (!printedSaid) {
            printedSaid = !0;
            api().message(`A dock printed a ${nameOf(e)}`, 2.2);
          }
        }
        if (barT > 0) {
          barT -= dt;
          bar || (bar = k.makeBar("boss"));
          bar && bar.set((spec.unit || prints.unit) + (barSite.alive ? "" : " — DESTROYED"), barSite.hp / HP);
        } else if (bar) {
          bar.remove();
          bar = null;
        }
        api().setObjective(this.text());
      },
      markers: () => sites.filter((s) => s.alive).map((s) => ({ id: "nest" + s.i, short: "KD", label: "Dock", pos: s.pos, kind: "target" })),
      onExplosion(e) {
        for (const s of sites) {
          if (!s.alive) continue;
          const d = s.pos.distanceTo(e.pos);
          const r = (e.size || 1) * 3.6;
          d < r && hit(s, 300 * (1 - d / r));
        }
      },
      isDone: () => wrecked >= total,
      dispose() {
        for (const s of sites) for (const b of s.boxes) shootables.delete(b);
        bar && (bar.remove(), (bar = null));
      },
      sites,
    };
  }

  function chargeModel() {
    const g = new T.Group();
    g.name = "charge";
    const dark = P.mat("steel_dark", 0x3d4146);
    const gun = P.mat("gunmetal", 0x2a2d31);
    const red = P.mat("paint_red", 0xa02a20);
    const stripes = P.mat("hazard_stripes", 0xd29a17);
    const rubber = P.mat("rubber", 0x101010);
    const bare = P.mat("steel_bare", 0xb4b8bb);
    const lightMat = P.glow(0xff2a1a, 10);
    const screenMat = P.glow(0xff4a20, 4);
    P.box(0.95, 0.42, 0.62, dark, g, 0, 0.21, 0);
    P.box(0.97, 0.05, 0.64, stripes, g, 0, 0.4, 0);
    for (const x of [-0.27, 0, 0.27]) P.cylZ(0.11, 0.11, 0.56, red, g, x, 0.54, 0, 12);
    for (const z of [-0.19, 0.19]) P.box(0.84, 0.035, 0.06, rubber, g, 0, 0.66, z);
    P.box(0.3, 0.18, 0.16, gun, g, 0.18, 0.78, 0.1);
    const screen = P.box(0.2, 0.08, 0.012, screenMat, g, 0.18, 0.8, 0.185);
    P.cylY(0.008, 0.008, 0.45, bare, g, 0.31, 1.08, 0.06, 6);
    const light = P.mesh(new T.SphereGeometry(0.045, 10, 8), lightMat, g, 0.31, 1.32, 0.06);
    for (const [x, c] of [
      [-0.04, 0xc8281e],
      [0.02, 0x2860c8],
    ])
      P.tube(
        [
          [0.1 + x, 0.74, 0.12],
          [x - 0.1, 0.72, 0.2],
          [x - 0.22, 0.62, 0.12],
        ],
        0.012,
        new T.MeshStandardMaterial({ color: c, roughness: 0.6 }),
        g,
      );
    P.label("DANGER", 0.5, g, 0, 0.21, 0.315, 0, "red");
    return { group: g, light, lightMat, screen, screenMat };
  }

  function detonatorModel() {
    const g = new T.Group();
    g.name = "detonator";
    const bare = P.mat("steel_bare", 0xb4b8bb);
    P.box(0.34, 0.3, 0.26, P.mat("paint_red", 0xa02a20), g, 0, 0.15, 0);
    P.box(0.36, 0.05, 0.28, P.mat("hazard_stripes", 0xd29a17), g, 0, 0.29, 0);
    P.cylY(0.014, 0.014, 0.22, bare, g, 0, 0.42, 0, 8);
    P.box(0.26, 0.035, 0.035, bare, g, 0, 0.53, 0);
    P.mesh(new T.SphereGeometry(0.02, 8, 6), P.glow(0xff2a1a, 10), g, 0.12, 0.33, 0.09);
    return g;
  }

  function defuse(spec) {
    const label = spec.label || "surge charge";
    const bombs = spec.bombs.map(([x, z, rot, secs], i) => {
      const m = chargeModel();
      place(m.group, x, z, rot || 0);
      const b = k.beacon(0xff3a22);
      b.position.copy(m.group.position);
      k.root.add(b);
      return { i, m, beacon: b, t: secs, state: "armed", pos: V3(x, m.group.position.y + 0.5, z), beepT: 0, on: !1 };
    });
    const total = bombs.length;
    let safe = 0;
    const armed = () => bombs.filter((b) => b.state === "armed");
    function disarm(b) {
      if (b.state !== "armed") return;
      b.state = "safe";
      b.beacon.visible = !1;
      b.m.lightMat.color.setHex(0x30ff60).multiplyScalar(6);
      b.m.screenMat.color.setHex(0x30ff60).multiplyScalar(2);
      b.m.light.visible = !0;
      safe++;
      api().objectiveDone("defuse", safe, total);
      play("relay_cut", b.pos, 0.9, 1.2);
      if (safe < total) {
        api().wave(safe - 1);
        api().radio(safe === 1 ? spec.firstLine || "One charge safe. They know what you are doing now." : `${total - safe} charge left. Move.`, 3.2);
      }
    }
    function detonate(b) {
      b.state = "blown";
      b.m.group.visible = !1;
      b.beacon.visible = !1;
      boom(b.pos.clone(), 2.6, 9, 220);
      play("explosion_big", b.pos, 1.4);
      api().fail(spec.failText || `A ${label} went off`);
    }
    return {
      spec,
      text() {
        const a = armed();
        if (!a.length) return `All ${label}s safe`;
        return `Defuse the ${label}s (${safe}/${total}) — next blows in ${clock(Math.min(...a.map((b) => b.t)))}`;
      },
      start() {
        api().radio(spec.radio || `Charges on the timer. Get to each one and pull the detonator.`, 4.4);
      },
      targets: () =>
        armed().map((b) => ({ key: "bomb" + b.i, pos: b.pos, range: 1.9, hold: spec.hold || 3.2, label: "Defuse charge", done: () => disarm(b) })),
      update(dt) {
        if (k.failed()) return;
        const p = k.player();
        for (const b of armed()) {
          b.t -= dt;
          const every = b.t < 10 ? 0.25 : b.t < 30 ? 0.55 : 1.1;
          b.beepT -= dt;
          if (b.beepT <= 0) {
            b.beepT = every;
            b.on = !0;
            p && k.dist2(p.pos, b.pos) < 26 && play("ui_click", b.pos, b.t < 10 ? 1 : 0.6, 1.9);
          } else if (b.beepT < every * 0.6) b.on = !1;
          b.m.light.visible = b.on;
          b.m.screen.visible = b.t > 10 || b.on;
          if (b.t <= 0) {
            detonate(b);
            return;
          }
        }
        api().setObjective(this.text());
      },
      markers: () => armed().map((b) => ({ id: "bomb" + b.i, short: clock(b.t), label: "Charge", pos: b.pos, kind: b.t < 30 ? "boss" : "task" })),
      onExplosion() {},
      isDone: () => safe >= total,
      dispose() {},
      bombs,
    };
  }

  function roostModel() {
    const g = new T.Group();
    const white = P.mat("armor_white", 0xd8d8d0);
    const red = P.mat("paint_red", 0xa02a20);
    const gun = P.mat("gunmetal", 0x2a2d31);
    const dark = P.mat("steel_dark", 0x3d4146);
    const bare = P.mat("steel_bare", 0xb4b8bb);
    const lightMat = P.glow(0xff2a1a, 10);
    const perchMat = P.glow(0xff6a2a, 4);
    const H = 7.2;
    const segs = 4;
    const seg = (H - 0.3) / segs;
    const w = 0.32;
    P.box(1.3, 0.3, 1.3, dark, g, 0, 0.15, 0);
    P.label("ROOST", 0.7, g, 0, 0.16, 0.655, 0, "white");
    const mast = new T.Group();
    g.add(mast);
    for (let i = 0; i < segs; i++) {
      const y = 0.3 + i * seg + seg / 2;
      for (const [x, z] of [
        [-w, -w],
        [w, -w],
        [w, w],
        [-w, w],
      ])
        P.cylY(0.045, 0.045, seg, i % 2 ? white : red, mast, x, y, z, 6);
      const len = Math.hypot(w * 2, seg);
      const ang = Math.atan2(w * 2, seg);
      for (const s of [-1, 1]) {
        P.box(0.025, len, 0.025, gun, mast, 0, y, s * w, 0, 0, ang * s);
        P.box(0.025, len, 0.025, gun, mast, s * w, y, 0, ang * s, 0, 0);
      }
    }
    P.box(1.5, 0.1, 1.5, gun, mast, 0, H, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const arm = new T.Group();
      arm.position.set(0, H - 0.05, 0);
      arm.rotation.y = a;
      mast.add(arm);
      P.box(0.08, 0.08, 1.1, gun, arm, 0, 0, 1.15);
      P.mesh(new T.TorusGeometry(0.26, 0.035, 6, 18), perchMat, arm, 0, 0.02, 1.62, Math.PI / 2, 0, 0);
      P.box(0.3, 0.05, 0.3, dark, arm, 0, -0.06, 1.62);
    }
    P.mesh(new T.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), white, mast, 0, H + 0.55, 0.25, -Math.PI / 2 + 0.25, 0, 0);
    P.cylY(0.05, 0.05, 0.5, gun, mast, 0, H + 0.3, 0);
    P.cylY(0.015, 0.015, 1.4, bare, mast, 0, H + 0.9, -0.2, 6);
    const light = P.mesh(new T.SphereGeometry(0.1, 10, 8), lightMat, mast, 0, H + 1.65, -0.2);
    return { group: g, mast, top: H + 0.7, light, lightMat, perchMat };
  }

  function recon(spec) {
    const TAG = spec.time || 1.3;
    const RANGE = spec.range || 80;
    const roosts = spec.targets.map(([x, z, rot], i) => {
      const m = roostModel();
      place(m.group, x, z, rot || 0);
      const base = m.group.position.clone();
      const top = V3(x, base.y + m.top, z);
      const boxes = solid(m.group, [
        [
          [-0.66, 0, -0.66],
          [0.66, 0.3, 0.66],
        ],
        [
          [-0.38, 0.3, -0.38],
          [0.38, 7.2, 0.38],
        ],
      ]);
      return { i, m, base, top, mark: V3(x, base.y + m.top - 1.6, z), t: 0, tagged: !1, beacon: null, gone: !1, fallT: -1, boxes };
    });
    const total = roosts.length;
    let tagged = 0;
    let bar = null;
    let hintT = 0;
    let strikeT = -1;
    let gone = 0;
    const fwd = V3();
    const eye = V3();
    const to = V3();
    function mark(r) {
      r.tagged = !0;
      r.t = TAG;
      tagged++;
      const b = k.beacon(0x58e07a);
      b.position.copy(r.base);
      k.root.add(b);
      r.beacon = b;
      r.m.perchMat.color.setHex(0x58e07a).multiplyScalar(4);
      play("relay_cut", r.top, 0.8, 1.3);
      api().objectiveDone("recon", tagged, total);
      api().message(`${spec.unit || "Roost"} tagged (${tagged}/${total})`, 2);
      if (tagged < total) api().wave(tagged - 1);
      else {
        strikeT = 0;
        n.events.emit("mission:loud", {});
        api().radio(spec.strikeLine || "All roosts painted. Strike inbound. Keep your head down.", 3.6);
      }
    }
    function strike(r) {
      r.gone = !0;
      r.fallT = 0;
      gone++;
      r.beacon && (r.beacon.visible = !1);
      boom(r.top.clone(), 2.4, 10, 320);
      boom(V3(r.base.x, r.base.y + 1, r.base.z), 1.8, 6, 160);
      play("explosion_big", r.top, 1.3);
      for (const b of r.boxes) k.removeCollider(b);
    }
    return {
      spec,
      text: () => (strikeT >= 0 ? "Strike inbound — stay clear of the roosts" : `Tag the ${(spec.unit || "roost").toLowerCase()}s through your sights (${tagged}/${total})`),
      start() {
        api().radio(spec.radio || "Aim down sights on each roost mast and hold until it is painted. Line of sight, no closer than you need.", 4.6);
      },
      update(dt) {
        if (strikeT >= 0) {
          strikeT += dt;
          for (const r of roosts) !r.gone && strikeT > 2.4 + r.i * 0.9 && strike(r);
          for (const r of roosts) {
            if (r.fallT < 0 || r.fallT > 1.6) continue;
            r.fallT += dt;
            const f = Math.min(1, r.fallT / 1.4);
            r.m.mast.rotation.x = f * f * 1.45;
            r.m.mast.position.y = -f * 0.6;
          }
          bar && (bar.remove(), (bar = null));
          return;
        }
        const p = k.player();
        const cam = n.camera;
        if (!p || !p.alive || !cam) return;
        cam.getWorldDirection(fwd);
        cam.getWorldPosition(eye);
        const aiming = (p.ads || 0) > 0.6 || !!(n.input && n.input.ads);
        let best = null;
        let bestA = 1e9;
        for (const r of roosts) {
          if (r.tagged) continue;
          to.copy(r.top).sub(eye);
          const d = to.length();
          if (d > RANGE) continue;
          const a = Math.acos(Math.max(-1, Math.min(1, fwd.dot(to) / d)));
          const tol = Math.max(0.045, Math.atan(1.4 / d));
          a < tol && a < bestA && ((best = r), (bestA = a));
        }
        let clear = !1;
        if (best)
          try {
            to.copy(eye).sub(best.top).normalize().multiplyScalar(0.9).add(best.top);
            clear = n.physics.lineOfSight(eye, to);
          } catch {
            clear = !0;
          }
        for (const r of roosts) if (!r.tagged && r !== best) r.t = Math.max(0, r.t - dt * 0.8);
        if (best && clear && aiming) {
          best.t += dt;
          best.t >= TAG && mark(best);
        } else if (best) {
          best.t = Math.max(0, best.t - dt * 0.8);
          hintT -= dt;
          if (hintT <= 0) {
            hintT = 6;
            api().message(clear ? "Aim down sights to tag the roost" : "No line of sight to the roost", 2);
          }
        }
        const show = best && best.t > 0 && !best.tagged ? best : null;
        if (show) {
          bar || (bar = k.makeBar("uplink"));
          bar && bar.set("PAINTING TARGET", show.t / TAG);
        } else if (bar) {
          bar.remove();
          bar = null;
        }
        api().setObjective(this.text());
      },
      markers: () => roosts.filter((r) => !r.tagged).map((r) => ({ id: "roost" + r.i, short: "RT", label: spec.unit || "Roost", pos: r.mark, kind: "task" })),
      isDone: () => strikeT > 2.4 + total * 0.9 + 1.2 && gone >= total,
      dispose() {
        bar && (bar.remove(), (bar = null));
      },
      roosts,
    };
  }

  function muleModel() {
    const g = new T.Group();
    const orange = P.mat("armor_orange", 0xc1661a);
    const dark = P.mat("steel_dark", 0x3d4146);
    const gun = P.mat("gunmetal", 0x2a2d31);
    const stripes = P.mat("hazard_stripes", 0xd29a17);
    const rubber = P.mat("rubber", 0x101010);
    const bare = P.mat("steel_bare", 0xb4b8bb);
    const lamp = P.glow(0xfff1d0, 7);
    const coil = P.glow(0x47c8ff, 6);
    const amber = P.glow(0xffa020, 9);
    const body = new T.Group();
    body.position.y = 0.36;
    g.add(body);
    P.prism(
      [
        [-1.15, 0],
        [-1.15, 0.42],
        [-0.95, 0.55],
        [0.9, 0.55],
        [1.15, 0.3],
        [1.15, 0],
      ],
      1.25,
      orange,
      body,
    );
    P.box(1.32, 0.16, 2.2, dark, body, 0, 0.05, 0);
    for (const z of [-1.2, 1.2]) P.box(1.3, 0.14, 0.1, stripes, body, 0, 0.12, z);
    for (const sx of [-1, 1]) {
      P.box(0.22, 0.08, 0.03, lamp, body, sx * 0.4, 0.3, 1.16);
      P.label("MULE", 0.62, body, sx * 0.64, 0.28, 0.1, sx * (Math.PI / 2), "black");
      P.label("EMP", 0.3, body, sx * 0.64, 0.28, -0.75, sx * (Math.PI / 2), "white");
    }
    P.box(0.8, 0.06, 0.06, coil, body, 0, 0.52, 0.98);
    P.box(0.95, 0.08, 1.5, gun, body, 0, 0.6, -0.1);
    for (const z of [-0.65, 0.45]) P.box(0.9, 0.18, 0.1, gun, body, 0, 0.7, z);
    P.cylZ(0.34, 0.34, 1.35, bare, body, 0, 0.98, -0.1, 20);
    for (const z of [-0.8, 0.6]) P.cylZ(0.37, 0.37, 0.08, dark, body, 0, 0.98, z, 20);
    for (const z of [-0.5, -0.1, 0.3]) P.mesh(new T.TorusGeometry(0.36, 0.035, 8, 24), coil, body, 0, 0.98, z);
    for (const z of [-0.65, 0.45]) P.box(0.78, 0.04, 0.06, rubber, body, 0, 1.33, z);
    P.cylY(0.03, 0.03, 0.42, gun, body, 0.45, 0.76, -0.98, 8);
    P.cylY(0.07, 0.08, 0.1, gun, body, 0.45, 0.98, -0.98, 10);
    const spin = new T.Group();
    spin.position.set(0.45, 1.06, -0.98);
    body.add(spin);
    P.box(0.05, 0.06, 0.13, amber, spin, 0.05, 0, 0);
    P.box(0.05, 0.06, 0.13, amber, spin, -0.05, 0, 0);
    P.cylY(0.012, 0.012, 0.9, bare, body, -0.5, 1.0, -1.0, 6);
    const wheels = [];
    for (const sx of [-1, 1])
      for (const z of [-0.75, 0, 0.75]) {
        const w = new T.Group();
        w.position.set(sx * 0.7, 0.33, z);
        g.add(w);
        P.cylX(0.33, 0.24, rubber, w, 0, 0, 0, 18);
        P.cylX(0.17, 0.26, bare, w, 0, 0, 0, 10);
        P.box(0.27, 0.5, 0.06, gun, w, 0, 0, 0);
        wheels.push(w);
      }
    return { group: g, body, wheels, spin, coilPulse: glowPulse(coil), coil };
  }

  function coreModel() {
    const g = new T.Group();
    const dark = P.mat("steel_dark", 0x3d4146);
    const gun = P.mat("gunmetal", 0x2a2d31);
    const stripes = P.mat("hazard_stripes", 0xd29a17);
    const rubber = P.mat("rubber", 0x101010);
    const red = P.glow(0xff2a14, 6);
    P.box(1.6, 0.18, 1.2, gun, g, 0, 0.09, 0);
    P.box(1.4, 2.2, 1.0, dark, g, 0, 1.28, 0);
    P.box(1.44, 0.08, 1.04, stripes, g, 0, 0.26, 0);
    for (let i = 0; i < 6; i++) P.box(1.08, 0.05, 0.02, red, g, 0, 0.62 + i * 0.24, 0.51);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) P.box(0.02, 0.4, 0.7, gun, g, sx * 0.71, 0.75 + i * 0.45, 0);
    P.box(1.2, 0.12, 0.8, gun, g, 0, 2.44, 0);
    const lamp = P.mesh(new T.SphereGeometry(0.09, 10, 8), red, g, 0, 2.6, 0);
    P.label("HARBORMASTER", 1.1, g, 0, 2.25, 0.505, 0, "white");
    for (const sx of [-1, 1])
      P.tube(
        [
          [sx * 0.5, 0.4, -0.5],
          [sx * 0.8, 0.12, -1.0],
          [sx * 1.4, 0.06, -1.6],
        ],
        0.06,
        rubber,
        g,
      );
    return {
      group: g,
      lamp,
      off() {
        red.color.setHex(0x1a0806);
      },
      boxes: [
        [
          [-0.8, 0, -0.6],
          [0.8, 2.5, 0.6],
        ],
      ],
    };
  }

  function payload(spec) {
    const label = spec.label || "Mule";
    const HP = spec.hp || 420;
    const SPEED = spec.speed || 1.5;
    const R = spec.radius || 7.5;
    const m = muleModel();
    const from = V3(spec.from[0], 0, spec.from[1]);
    const to = V3(spec.to[0], 0, spec.to[1]);
    const via = (spec.via || []).map(([x, z]) => V3(x, 0, z));
    let route = null;
    try {
      route = n.physics.nav.findPath(via.at(-1) || from, to);
    } catch {}
    const pts = [from.clone(), ...via, ...(route && route.length ? route : [to.clone()])];
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const L = cum[cum.length - 1] || 1;
    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2] || from;
    const dir = Math.atan2(last.x - prev.x, last.z - prev.z);
    const core = spec.core ? n.level.core : coreModel();
    if (!spec.core) {
      place(core.group, last.x + Math.sin(dir) * 2.6, last.z + Math.cos(dir) * 2.6, dir + Math.PI);
      solid(core.group, core.boxes);
    }
    const corePos = spec.core ? core.pos.clone() : V3(core.group.position.x, core.group.position.y + 1.2, core.group.position.z);
    place(m.group, from.x, from.z, Math.atan2(pts[1].x - from.x, pts[1].z - from.z));
    const pos = m.group.position;
    const waves = spec.waveAt || [0.22, 0.48, 0.74];
    const st = { s: 0, hp: HP, state: "waiting", wi: 0, dmgT: 0.5, repairCd: 0, bar: null, arrivedT: -1, flash: null, said: {} };
    const guards = (spec.guards || []).map((g) => ({ ...g, near: g.near || 14, came: !1 }));
    for (const g of guards) SLStevedores.awaited.add(g);
    const pct = () => Math.min(100, Math.round((st.s / L) * 100));
    function at(s, out) {
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const a = pts[i - 1];
      const b = pts[i];
      const seg = cum[i] - cum[i - 1] || 1;
      const f = Math.max(0, Math.min(1, (s - cum[i - 1]) / seg));
      out.x = a.x + (b.x - a.x) * f;
      out.z = a.z + (b.z - a.z) * f;
      return Math.atan2(b.x - a.x, b.z - a.z);
    }
    function say(key, fn) {
      st.said[key] || ((st.said[key] = !0), fn());
    }
    function callGuards() {
      for (const g of guards) {
        const [x, z] = g.pos;
        const [dx, dz] = [pos.x - x, pos.z - z];
        if (g.came || Math.hypot(dx, dz) > g.near) continue;
        g.came = !!spawnAt(g.type, x, z, { role: g.role, state: "alert", target: pos, yaw: Math.atan2(dx, dz), awaited: true });
        g.came && SLStevedores.awaited.delete(g);
      }
    }
    function repair() {
      st.hp = Math.min(HP, st.hp + HP * 0.35);
      st.repairCd = 12;
      api().message(`${label} patched up`, 2);
    }
    function hurt(v) {
      if (st.arrivedT >= 0 || st.hp <= 0 || k.failed()) return;
      st.hp -= v;
      if (st.hp <= 0) {
        st.hp = 0;
        boom(V3(pos.x, pos.y + 0.8, pos.z), 2, 0, 0);
        m.group.visible = !1;
        api().fail(spec.failText || `The ${label} was destroyed`);
      }
    }
    function arrive() {
      st.arrivedT = 0;
      st.state = "arrived";
      play("mus_impact", pos, 1);
      play("explosion_big", corePos, 0.9, 0.7);
      const mat = new T.MeshBasicMaterial({ color: new T.Color(0x47c8ff).multiplyScalar(3), transparent: !0, opacity: 0.6, depthWrite: !1 });
      st.flash = new T.Mesh(new T.SphereGeometry(1, 24, 16), mat);
      st.flash.position.copy(corePos);
      k.root.add(st.flash);
      for (const e of n.enemies.list)
        e.alive && !e.isBoss && e.pos.distanceTo(corePos) < 16 && e.damage(1e4, e.pos.clone(), V3(0, 1, 0), "body");
      core.off();
      core.lamp && (core.lamp.visible = !1);
      spec.calm && api().calm(spec.calm);
      st.bar && (st.bar.remove(), (st.bar = null));
      api().objectiveDone("payload", 1, 1);
      api().radio(spec.doneLine || "EMP away. The core is fried.", 3.4);
    }
    return {
      spec,
      text() {
        if (st.state === "arrived") return `${label} delivered`;
        if (st.state === "contested") return `Clear the hostiles off the ${label} (${pct()}%)`;
        if (st.state === "waiting") return `Stay with the ${label} — it only moves with you (${pct()}%)`;
        return `Escort the ${label} to the core (${pct()}%)`;
      },
      start() {
        st.bar = k.makeBar("hostage");
        api().radio(spec.radio || `The ${label} moves when you are close and stops when hostiles are on it. Keep it alive.`, 4.6);
      },
      targets() {
        if (st.state === "arrived" || st.repairCd > 0 || st.hp > HP * 0.7) return [];
        return [{ key: "repair", pos: V3(pos.x, pos.y + 0.5, pos.z), range: 2.6, hold: 2.4, label: `Repair the ${label}`, done: repair }];
      },
      update(dt) {
        if (st.arrivedT >= 0) {
          st.arrivedT += dt;
          if (st.flash) {
            const f = Math.min(1, st.arrivedT / 1);
            st.flash.scale.setScalar(1 + f * 15);
            st.flash.material.opacity = 0.6 * (1 - f);
            f >= 1 && (k.root.remove(st.flash), (st.flash = null));
          }
          return;
        }
        if (k.failed()) return;
        const p = k.player();
        const near = p && p.alive && k.dist2(p.pos, pos) < (st.state === "moving" ? R + 1.5 : R) && Math.abs(p.pos.y - pos.y) < 3;
        callGuards();
        const contested = hostilesNear(pos, 6);
        st.state = contested ? "contested" : near ? "moving" : "waiting";
        st.repairCd -= dt;
        if (st.state === "moving") {
          st.s = Math.min(L, st.s + SPEED * dt);
          const yaw = at(st.s, pos);
          pos.y += (k.ground(pos.x, pos.z, pos.y + 1) - pos.y) * Math.min(1, dt * 10);
          let dy = yaw - m.group.rotation.y;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          m.group.rotation.y += dy * Math.min(1, dt * 4);
          for (const w of m.wheels) w.rotation.x += (SPEED * dt) / 0.33;
          m.spin.rotation.y += dt * 9;
          say("moving", () => api().message(`${label} rolling`, 1.8));
        } else if (st.state === "contested") say("contested", () => api().message(`Hostiles on the ${label} — it has stopped`, 2.4));
        m.coilPulse(0.7 + 0.3 * Math.sin((n.time ? n.time.t : 0) * 4));
        while (st.wi < waves.length && st.s / L >= waves[st.wi]) api().wave(st.wi++);
        st.dmgT -= dt;
        if (st.dmgT <= 0) {
          st.dmgT = 0.5;
          const d = threatsOn(pos);
          d && hurt(d * 0.6 * (api().hostageDamageMul ? api().hostageDamageMul() : 1));
        }
        st.bar && st.bar.set(`${label.toUpperCase()} · ${pct()}%`, st.hp / HP);
        st.s >= L && arrive();
        api().setObjective(this.text());
      },
      markers() {
        if (st.state === "arrived") return [];
        return [
          { id: "mule", short: "MU", label, pos, kind: "hostage" },
          { id: "mule-core", short: "CORE", label: "Core", pos: corePos, kind: "task" },
        ];
      },
      onExplosion(e) {
        const d = pos.distanceTo(e.pos);
        const r = (e.size || 1) * 3.2;
        d < r && hurt(70 * (1 - d / r));
      },
      isDone: () => st.arrivedT > 1.4,
      dispose() {
        for (const g of guards) SLStevedores.awaited.delete(g);
        st.bar && (st.bar.remove(), (st.bar = null));
        st.flash && (k.root.remove(st.flash), (st.flash = null));
      },
      mule: { pos, st, length: L },
    };
  }

  const api = () => k.api;

  function consoleModel() {
    const g = new T.Group();
    g.name = "console";
    g.userData.colliders = [{ min: [-0.31, 0, -0.65], max: [0.31, 1.46, 0.65] }];
    const dark = P.mat("steel_dark", 0x2c3036);
    const bare = P.mat("steel_bare", 0xb4b8bb);
    P.box(0.5, 0.92, 1.2, dark, g, 0, 0.46, 0);
    P.box(0.62, 0.05, 1.3, bare, g, 0, 0.94, 0);
    P.box(0.08, 0.5, 1.2, dark, g, 0.2, 1.21, 0);
    const screens = new T.Group();
    screens.name = "screens";
    g.add(screens);
    for (const z of [-0.36, 0, 0.36]) P.box(0.012, 0.3, 0.3, P.glow(0xff3a22, 2.2), screens, 0.154, 1.23, z);
    P.box(0.2, 0.05, 0.2, P.mat("hazard_stripes", 0xd29a17), g, -0.14, 0.98, 0);
    P.cylY(0.06, 0.07, 0.08, P.mat("paint_red", 0xa02a20), g, -0.14, 1.04, 0, 12);
    return g;
  }
  return { create, shootables, chargeModel, detonatorModel, consoleModel };
})();
