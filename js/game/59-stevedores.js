const SLStevedores = (() => {
  const ROLES = {
    rifleman: { hp: 100, damage: 5 },
    mechanic: { hp: 80, damage: 0 },
    foreman: { hp: 320, damage: 6 },
  };
  const EVERY = { mechanic: 4, foreman: 8 };
  const SPEC = {
    height: 1.8,
    width: 0.56,
    depth: 0.36,
    hitY: 0.9,
    hitR: 0.32,
    hitR2: 1.5,
    eye: 1.6,
    notice: 0.55,
    face: [6, 3.6, 0.5],
    fallTime: 0.5,
    sinkRate: 0.22,
    sunk: 3.2,
  };

  let n = null;
  let spawned = 0;

  const tune = () => Object.fromEntries(Object.entries(ROLES).map(([role, numbers]) => [role, { ...numbers }]));

  function scale(target, base, hpMul, damageMul) {
    for (const [role, { hp, damage }] of Object.entries(base.stevedore))
      target.stevedore[role] = { hp: hp * hpMul, damage: damage * damageMul };
  }

  const inPlay = (role) => n.enemies.list.some((e) => e.alive && e.type === "stevedore" && e.role === role);

  function assignRole(opts = {}) {
    if (opts.role || opts.passive) return opts;
    const every = { ...EVERY, ...(SLOperations.current.mods || {}).roles };
    const due = Object.entries(every)
      .filter(([role, k]) => k && (spawned + 1) % k === 0 && !inPlay(role))
      .sort((a, b) => b[1] - a[1])[0];
    return { ...opts, role: due ? due[0] : "rifleman", counted: true };
  }

  function buildBody(mats) {
    const T = n.THREE;
    const { width, height, depth } = SPEC;
    const shell = new T.BoxGeometry(width, height, depth).translate(0, height / 2, 0);
    shell.setAttribute("color", new T.BufferAttribute(new Float32Array(shell.attributes.position.count * 3).fill(1), 3));
    const face = new T.BoxGeometry(0.24, 0.07, 0.02).translate(0, SPEC.eye, depth / 2 + 0.01);
    const lens = mats.lensBase.clone();
    const tilt = new T.Group();
    for (const mesh of [new T.Mesh(shell, mats.metal), new T.Mesh(face, lens)]) {
      mesh.castShadow = mesh.receiveShadow = true;
      tilt.add(mesh);
    }
    const group = new T.Group();
    group.rotation.order = "YXZ";
    group.add(tilt);
    group.visible = false;
    return { group, tilt, lens };
  }

  function create(ctx, numbers, mats) {
    n = ctx.G;
    const T = n.THREE;
    const rig = buildBody(mats);
    const low = new T.Vector3();
    const high = new T.Vector3();
    const up = new T.Vector3(0, 1, 0);
    const e = {
      id: 0,
      type: "stevedore",
      role: "rifleman",
      rig,
      pos: rig.group.position,
      lens: rig.lens,
      lensC: SPEC.face.slice(),
      hitY: SPEC.hitY,
      hitR2: SPEC.hitR2,
      active: false,
      alive: false,
      passive: false,
      hp: 0,
      yaw: 0,
      speed: 0,
      yawRate: 0,
      push: new T.Vector3(),
      es: "move",
      cool: 0,
      flare: 0,
      loop: null,
      mode: "patrol",
      modeT: 0,
      los: false,
      seeT: 0,
      noSeeT: 0,
      senseT: 0,
      exposure: 0,
      hasToken: false,
      home: new T.Vector3(),
      lastKnown: new T.Vector3(),
      sensor: new T.Vector3(),
      fwd: new T.Vector3(0, 0, 1),
      dieT: 0,
      sink: 0,
      get unarmed() {
        return !numbers.stevedore[e.role].damage;
      },
      damage(amount, point, dir, part) {
        if (!e.alive) return false;
        e.hp -= amount;
        n.events.emit("enemy:hit", { enemy: e, point, part: part || "body" });
        ctx.provoke(e);
        if (e.hp > 0) return false;
        die();
        return true;
      },
      _activate(pos, opts = {}) {
        opts.counted && spawned++;
        e.role = opts.role || "rifleman";
        e.hp = numbers.stevedore[e.role].hp;
        e.active = e.alive = true;
        e.passive = !!opts.passive;
        e.pos.copy(pos);
        e.pos.y = n.physics.groundHeight(pos.x, pos.z, pos.y + 1);
        e.home.copy(e.pos);
        e.yaw = opts.yaw ?? ctx.rng() * Math.PI * 2;
        e.mode = opts.state === "alert" ? "investigate" : "patrol";
        e.modeT = 10;
        e.lastKnown.copy(opts.target || (n.player ? n.player.pos : pos));
        e.los = e.hasToken = false;
        e.seeT = e.noSeeT = e.exposure = e.dieT = e.sink = 0;
        e.senseT = ctx.rng() * 0.2;
        e.lens.color.setRGB(...e.lensC);
        rig.tilt.rotation.set(0, 0, 0);
        rig.tilt.position.set(0, 0, 0);
        rig.group.rotation.set(0, e.yaw, 0);
        rig.group.visible = true;
        face();
      },
      _deactivate() {
        e.active = e.alive = false;
        rig.group.visible = false;
        ctx.releaseToken(e);
      },
      _raycast(origin, dir, max, hit) {
        low.copy(e.pos).y += SPEC.hitR;
        high.copy(e.pos).y += SPEC.height - SPEC.hitR;
        if (!ZS(origin, dir, low, high, SPEC.hitR, max, hit)) return false;
        hit.part = "body";
        hit.enemy = e;
        return true;
      },
      _update(dt) {
        if (!e.alive) return lie(dt);
        face();
        ctx.think(e, dt, SPEC.notice);
      },
    };

    function face() {
      e.fwd.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      e.sensor.set(e.pos.x, e.pos.y + SPEC.eye, e.pos.z);
    }

    function die() {
      e.alive = false;
      ctx.releaseToken(e);
      e.lens.color.setRGB(0.02, 0.02, 0.02);
      n.fx.sparks(e.sensor, up, 16);
      n.fx.debris(e.sensor, { count: 4 });
      n.events.emit("enemy:killed", { enemy: e, pos: e.pos, type: "stevedore" });
      ctx.addWreck(e);
    }

    function lie(dt) {
      e.dieT += dt;
      const fallen = Math.min(1, e.dieT / SPEC.fallTime) ** 2;
      rig.tilt.rotation.x = (-Math.PI / 2) * fallen;
      rig.tilt.position.y = (SPEC.depth / 2) * fallen;
      if (!e.sink) return;
      e.sink += dt;
      e.pos.y -= SPEC.sinkRate * dt;
      e.sink > SPEC.sunk && ctx.retire(e);
    }

    return e;
  }

  return {
    tune,
    scale,
    create,
    assignRole,
    reset() {
      spawned = 0;
    },
  };
})();
