const SLStevedores = (() => {
  const ROLES = {
    rifleman: {
      hp: 100,
      shotDamage: 5,
      burst: 3,
      burstGap: 0.11,
      telegraph: 0.5,
      cooldown: [1.6, 2.6],
      runSpeed: 4.2,
      patrolSpeed: 1.4,
      range: [8, 24],
      spreadFar: 0.1,
      spreadNear: 0.04,
      hold: [3, 5],
      punch: 12,
      punchRange: 1.6,
      punchWarn: 0.45,
    },
    mechanic: { hp: 80, shotDamage: 0, runSpeed: 4.4, patrolSpeed: 1.4, keepBehind: 6, repairTime: 4, repairRange: 1.4 },
    foreman: {
      hp: 320,
      shotDamage: 4,
      burst: 12,
      burstGap: 0.09,
      telegraph: 0.7,
      cooldown: [2.2, 3.2],
      walkSpeed: 1.6,
      patrolSpeed: 1.1,
      turnRate: 1.4,
      aimTurn: 1,
      sprayTurn: 0.15,
      settle: 0.8,
      arc: 0.35,
      range: [4, 26],
      spreadFar: 0.08,
      spreadNear: 0.06,
      front: 0.3,
      battery: 3,
      escortMul: 2,
      unbreakable: true,
      unrepairable: true,
      flash: 1.4,
    },
  };
  const EVERY = { mechanic: 4, foreman: 8 };
  const LIMB = { arm: { hp: 40, flag: "armOff" }, leg: { hp: 45, flag: "legOff" } };
  const SPEC = {
    hitY: 0.9,
    hitR2: 1.8,
    eye: 1.6,
    peekEye: 1.5,
    chest: 1,
    aimHeight: 1.42,
    notice: 0.55,
    fallTime: 0.9,
    sinkRate: 0.22,
    sunk: 3.2,
    accel: 9,
    brake: 14,
    turn: 7,
    turnMax: 6,
    arrive: 0.3,
    replan: 0.6,
    retry: 1,
    moved: 0.6,
    stuck: 0.8,
    stride: 0.8,
    apart: 0.9,
    push: 8,
    lean: 0.7,
    stepOut: 0.4,
    stepSpeed: 1.6,
    still: 4,
    flankAfter: 6,
    flankPatience: 3,
    noPost: 0.4,
    refugeEvery: 1,
    guns: 3,
    beats: 10,
    atPost: 0.5,
    fleeEvery: 0.5,
    fleeStep: 2.5,
    hidden: 0.9,
    wayEvery: 1.5,
    wayShort: 2,
    wayRise: 1.2,
    punchReach: 0.35,
    punchTime: 0.75,
    punchSlack: 0.3,
    punchCool: 0.7,
    look: 2.2,
    hurry: 8,
    roam: 6,
    fallen: 15,
    riseTime: 1.1,
    reach: 0.9,
    standOff: 0.7,
    slack: 0.3,
    tendBeat: 0.5,
    sparkBeat: 0.2,
    skipFor: 2,
    blinkRate: 1.6,
    steps: [1, 0.66, 0.4, 0.22],
    fan: [0, 0.25, -0.25],
    front: 1.5,
    safe: 18,
    gain: 3,
    rethink: 1,
    nearAim: 2,
    behind: Math.PI / 2,
    proud: 0.05,
    aimGain: 20,
    facing: 0.5,
    clankEvery: 0.1,
    jolt: 0.18,
    flare: 3,
    most: 8,
    musterRing: [25, 23, 27, 21, 29],
    musterAngles: 48,
    musterGap: 3,
  };
  const REST = { speed: 0, turn: 0, aim: null, crouch: 0, lean: 0, down: 0, armOff: false, legOff: false, act: null };

  let n = null;
  let spawned = 0;
  const awaited = new Set();
  let squad = null;
  let squadLevel = null;
  let flanker = null;
  let stillSince = null;
  let anchor = null;
  let target = null;
  let searchedAt = -1;
  const searchers = [];
  const AWAY = [0, 0.8, -0.8, 1.6, -1.6];
  const UP = { x: 0, y: 1, z: 0 };

  const tune = () => Object.fromEntries(Object.entries(ROLES).map(([role, numbers]) => [role, { ...numbers }]));

  function scale(out, base, hpMul, damageMul) {
    for (const [role, numbers] of Object.entries(base.stevedore)) {
      const scaled = { ...numbers, hp: numbers.hp * hpMul, shotDamage: numbers.shotDamage * damageMul };
      numbers.punch && (scaled.punch = numbers.punch * damageMul);
      out.stevedore[role] = scaled;
    }
  }

  const inPlay = (role) => n.enemies.list.some((e) => e.alive && e.type === "stevedore" && e.role === role);
  const mayReturn = (e, id) => e.id === id && !!e.fallen && inPlay("mechanic");
  const holds = (role) => n.enemies.list.some((e) => e.type === "stevedore" && e.role === role && (e.alive || mayReturn(e, e.id)));

  function full() {
    if (!awaited.size) return false;
    const taken = n.enemies.list.filter((e) => e.type === "stevedore" && (e.alive || mayReturn(e, e.id))).length;
    return taken >= SPEC.most - awaited.size;
  }

  function writeOff(e, id = e.id) {
    e.id === id && e.fallen && e._writeOff();
  }

  function replace(role) {
    for (const e of n.enemies.list) e.type === "stevedore" && e.role === role && writeOff(e);
  }

  function assignRole(opts = {}) {
    if (opts.role || opts.passive) return opts;
    const every = { ...EVERY, ...(SLOperations.current.mods || {}).roles };
    const due = Object.entries(every)
      .filter(([role, k]) => k && (spawned + 1) % k === 0 && !holds(role))
      .sort((a, b) => b[1] - a[1])[0];
    due && replace(due[0]);
    return { ...opts, role: due ? due[0] : "rifleman", counted: true };
  }

  function roster(order) {
    return (order || "")
      .split(",")
      .map((part) => part.split(":"))
      .flatMap(([role, count]) => (Object.hasOwn(ROLES, role) ? Array(Math.max(0, Math.min(SPEC.most, Math.floor(+count || 0)))).fill(role) : []))
      .slice(0, SPEC.most);
  }

  function muster(order) {
    const roles = roster(order);
    const { nav } = n.physics;
    const at = n.player.pos;
    const start = n.rng() * Math.PI * 2;
    const taken = [];
    for (const far of SPEC.musterRing)
      for (let i = 0; i < SPEC.musterAngles && taken.length < roles.length; i++) {
        const angle = start + (i / SPEC.musterAngles) * Math.PI * 2;
        const spot = at.clone().set(at.x + Math.sin(angle) * far, at.y, at.z + Math.cos(angle) * far);
        if (!nav.isWalkable(spot.x, spot.z) || taken.some((other) => flat(other, spot) < SPEC.musterGap) || !nav.findPath(spot, at)) continue;
        spot.y = n.physics.groundHeight(spot.x, spot.z, at.y + SPEC.wayRise);
        taken.push(spot);
        n.enemies.spawn("stevedore", spot, { role: roles[taken.length - 1], state: "alert", target: at, yaw: Math.atan2(at.x - spot.x, at.z - spot.z) });
      }
  }

  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

  function cover() {
    if (squad && squadLevel === n.level) return squad;
    squadLevel = n.level;
    squad = SLSquad.create({
      nav: n.physics.nav,
      cover: n.level.coverPoints || [],
      time: n.time,
      sees: (a, b) => n.physics.lineOfSight(a, b),
    });
    return squad;
  }

  function setFlanker(e) {
    if (flanker && flanker.member) flanker.member.pos = flanker.pos;
    flanker = e;
    if (e) e.member.pos = e.flankFrom.copy(e.pos);
  }

  function watchPlayer() {
    const { pos, eye } = n.player;
    target ||= { pos: new n.THREE.Vector3(), eye: new n.THREE.Vector3() };
    target.pos.copy(pos);
    target.eye.copy(eye || pos);
    anchor ||= new n.THREE.Vector3();
    if (stillSince === null || flat(anchor, pos) > SPEC.still) {
      anchor.copy(pos);
      stillSince = n.time.t;
      setFlanker(null);
    }
    if (flanker && (!flanker.alive || flanker.mode !== "engage" || flanker.armOff)) setFlanker(null);
  }

  function leavePost(e) {
    squad && squad.leave(e.member);
    flanker === e && setFlanker(null);
    e.hasPost = e.hasRefuge = false;
    e.noPostT = e.refugeAt = 0;
  }

  function mood(e, wanted) {
    const name = e.repaired ? "repaired" : wanted;
    if (e.mood === name) return;
    e.mood = name;
    e.body.face.set(name);
    const { r, g, b } = e.lens.color;
    e.lensC[0] = r;
    e.lensC[1] = g;
    e.lensC[2] = b;
  }

  const glare = (e, gain) => e.lens.color.setRGB(e.lensC[0] * gain, e.lensC[1] * gain, e.lensC[2] * gain);

  const maySearch = (e) => n.time.t - e.failedAt >= SPEC.retry;

  const leaveQueue = () => (searchers.shift().queued = false);

  function turnToSearch(e) {
    const { frame } = n.time;
    e.askedAt = frame;
    if (!e.queued) {
      e.queued = true;
      searchers.push(e);
    }
    while (searchers[0] !== e && searchers[0].askedAt < frame - 1) leaveQueue();
    if (searchers[0] !== e || searchedAt === frame) return false;
    leaveQueue();
    searchedAt = frame;
    return true;
  }

  function plan(e, goal) {
    if (!maySearch(e) || !turnToSearch(e)) return;
    e.goal.copy(goal);
    e.path = n.physics.nav.findPath(e.pos, e.goal);
    e.wp = 0;
    e.there = false;
    e.lost = !e.path;
    e.planT = SPEC.replan;
    e.lost && (e.failedAt = n.time.t);
  }

  function cornerDone(e) {
    const corner = e.path[e.wp];
    const away = flat(corner, e.pos);
    return away < 0.2 || (away < 0.55 && n.physics.nav.clearLine(e.pos, e.path[e.wp + 1]));
  }

  function go(e, goal, speed) {
    const left = flat(goal, e.pos);
    if (left < SPEC.arrive) {
      e.path = null;
      e.lost = false;
      return true;
    }
    const moved = flat(goal, e.goal) > SPEC.moved;
    if (e.there && !moved) return true;
    if (e.planT <= 0 && (moved || !e.path)) plan(e, goal);
    if (!e.path) return false;
    while (e.wp < e.path.length - 1 && cornerDone(e)) e.wp++;
    const next = e.path[e.wp];
    const dx = next.x - e.pos.x;
    const dz = next.z - e.pos.z;
    const far = Math.hypot(dx, dz);
    if (e.wp === e.path.length - 1 && far < SPEC.arrive) {
      e.path = null;
      e.there = true;
      return !moved;
    }
    const pace = Math.min(speed, 0.6 + left * 4) * (e.legOff ? 0.5 : 1);
    e.want.set((dx / far) * pace, 0, (dz / far) * pace);
    return false;
  }

  function faceTo(e, point) {
    e.faceYaw = Math.atan2(point.x - e.pos.x, point.z - e.pos.z);
  }

  function wander(e, dt) {
    const numbers = e.numbers;
    if (e.mode === "patrol") {
      mood(e, "patrol");
      if (e.waitT > 0) e.waitT -= dt;
      else {
        if (!e.roaming) {
          const spot = n.physics.nav.randomPoint(e.home, SPEC.roam);
          spot && e.roam.copy(spot);
          e.roaming = !!spot;
        }
        if (!e.roaming || go(e, e.roam, numbers.patrolSpeed) || e.lost) {
          e.roaming = false;
          e.waitT = 1.5 + e.rng() * 3;
        }
      }
      return;
    }
    mood(e, "search");
    const far = flat(e.lastKnown, e.pos);
    const fast = numbers.runSpeed || numbers.walkSpeed;
    if (far > SPEC.look && !go(e, e.lastKnown, far > SPEC.hurry ? fast : Math.min(fast, numbers.patrolSpeed * 1.4)) && !e.lost) return;
    e.scan += dt;
    e.faceYaw = e.yaw + Math.sin(e.scan * 0.8) * 0.9;
  }

  function takePost(e, dt) {
    const flanking = flanker === e;
    const point = cover()[flanking ? "flank" : "pick"](e.member, target);
    if (point) {
      if (!e.hasPost || flat(point.pos, e.post) > 0.1) e.blindT = 0;
      e.post.copy(point.pos);
      e.side = point.side;
      e.low = point.low;
      e.hasPost = true;
      e.hasRefuge = false;
      e.noPostT = 0;
      return;
    }
    e.hasPost = false;
    e.noPostT += dt;
    if (flanking && e.noPostT > SPEC.flankPatience) {
      setFlanker(null);
      stillSince = n.time.t;
    }
    if (e.noPostT > SPEC.noPost && n.time.t >= e.refugeAt) findRefuge(e);
  }

  function findRefuge(e) {
    e.refugeAt = n.time.t + SPEC.refugeEvery;
    const spots = n.level.coverPoints || [];
    let best = null;
    let bestFar = Infinity;
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i];
      const far = flat(spot, e.pos);
      if (far >= bestFar || !n.physics.nav.isWalkable(spot.x, spot.z) || crowded(e, spot)) continue;
      e.probe.copy(spot).y += SPEC.hidden;
      if (n.physics.lineOfSight(target.eye, e.probe)) continue;
      best = spot;
      bestFar = far;
    }
    e.hasRefuge = !!best;
    best && e.refuge.copy(best);
  }

  function crowded(e, spot) {
    for (const other of n.enemies.list)
      if (other !== e && other.alive && other.type === "stevedore" && flat(other.hasRefuge ? other.refuge : other.pos, spot) < SPEC.apart) return true;
    return false;
  }

  function toCover(e, dt) {
    takePost(e, dt);
    const goal = e.hasPost ? e.post : e.hasRefuge ? e.refuge : null;
    if (!goal) return e.noPostT > SPEC.noPost ? "open" : "held";
    if (go(e, goal, e.numbers.runSpeed)) return "held";
    return e.lost ? "open" : "moving";
  }

  function escape(e, floor) {
    const { nav } = n.physics;
    const spots = n.level.coverPoints || [];
    let best = null;
    let bestFar = Infinity;
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i];
      const far = flat(spot, e.pos);
      if (far >= bestFar || flat(spot, target.pos) < floor || !nav.isWalkable(spot.x, spot.z) || !nav.clearLine(e.pos, spot) || crowded(e, spot)) continue;
      best = spot;
      bestFar = far;
    }
    if (best) return !!e.flee.copy(best);
    const away = Math.atan2(e.pos.x - target.pos.x, e.pos.z - target.pos.z);
    for (let i = 0; i < AWAY.length; i++) {
      e.flee.set(e.pos.x + Math.sin(away + AWAY[i]) * SPEC.fleeStep, e.pos.y, e.pos.z + Math.cos(away + AWAY[i]) * SPEC.fleeStep);
      if (flat(e.flee, target.pos) >= floor && nav.isWalkable(e.flee.x, e.flee.z) && nav.clearLine(e.pos, e.flee)) return true;
    }
    return false;
  }

  function retreat(e, floor = 0) {
    if (n.time.t >= e.fleeAt) {
      e.fleeAt = n.time.t + SPEC.fleeEvery;
      e.fleeing = escape(e, floor);
    }
    const far = e.fleeing ? flat(e.flee, e.pos) : 0;
    if (far < SPEC.arrive) {
      e.es = "cover";
      e.duck = 1;
      return;
    }
    const pace = Math.min(e.numbers.runSpeed, 0.6 + far * 4) * (e.legOff ? 0.5 : 1);
    e.es = "move";
    e.duck = 0;
    e.want.set(((e.flee.x - e.pos.x) / far) * pace, 0, ((e.flee.z - e.pos.z) / far) * pace);
  }

  const atPost = (e) => e.hasPost && flat(e.post, e.pos) <= SPEC.atPost;

  function peekFrom(e) {
    if (!atPost(e)) return e.sensor.set(e.pos.x, e.pos.y + SPEC.eye, e.pos.z);
    const by = e.low ? 0 : SPEC.lean * e.side;
    const dx = target.pos.x - e.post.x;
    const dz = target.pos.z - e.post.z;
    const far = Math.hypot(dx, dz) || 1;
    return e.sensor.set(e.post.x - (dz / far) * by, e.post.y + SPEC.peekEye, e.post.z + (dx / far) * by);
  }

  const clearShot = (e) => n.physics.lineOfSight(e.sensor, target.eye) && !SLThrow.blocks(e.sensor, target.eye);

  function sheltered(e) {
    if (e.hasPost) return flat(e.post, e.pos) < 1;
    return e.hasRefuge && flat(e.refuge, e.pos) < 1;
  }

  function standDown(e) {
    const [low, high] = e.numbers.cooldown;
    e.ctx.releaseToken(e);
    e.es = "cover";
    e.cool = low + e.rng() * (high - low);
    e.blindT = 0;
    glare(e, 1);
  }

  function gunsUp() {
    let up = 0;
    for (const other of n.enemies.list) if (other.alive && other.type === "stevedore" && (other.es === "warn" || other.es === "burst")) up++;
    return up;
  }

  function warn(e) {
    if (gunsUp() >= SPEC.guns || !e.ctx.requestToken(e)) return;
    e.es = "warn";
    e.esT = e.numbers.telegraph;
    markAim(e);
    e.beat = -1;
    warnGlare(e);
    n.events.emit("enemy:telegraph", { enemy: e, type: e.type, time: e.numbers.telegraph, pos: e.pos });
  }

  function warnGlare(e) {
    const beat = Math.floor((e.numbers.telegraph - e.esT) * SPEC.beats);
    const lit = beat % 2 === 0;
    if (beat !== e.beat) {
      e.beat = beat;
      const [r, g, b] = e.lensC;
      lit ? e.lens.color.setRGB(r * 2.5 + 5, g * 2.5 + 3.5, b * 2.5 + 2.5) : glare(e, 0.25);
    }
    if (!lit) return;
    e.body.muzzle.getWorldPosition(e.muzzle);
    e.dir.copy(target.eye).sub(e.muzzle).normalize();
    n.fx.sparks(e.muzzle, e.dir, 0);
  }

  function shoot(e, dt) {
    if (flanker === null && n.time.t - stillSince >= SPEC.flankAfter && (e.es === "cover" || e.es === "move")) setFlanker(e);
    if (e.es === "warn" || e.es === "burst") return attack(e, dt);
    const stance = toCover(e, dt);
    peekFrom(e);
    if (stance === "moving") {
      e.es = "move";
      return;
    }
    e.es = "cover";
    faceTo(e, target.pos);
    e.duck = sheltered(e) ? 1 : 0;
    const open = stance === "open";
    if (n.player.alive === false || (!open && e.cool > 0)) return;
    if (e.los && clearShot(e)) {
      e.cool <= 0 && warn(e);
      return;
    }
    open && retreat(e);
    if (e.cool > 0) return;
    e.blindT += dt;
    if (e.blindT < e.hold) return;
    const [low, high] = e.numbers.hold;
    e.hold = low + e.rng() * (high - low);
    e.blindT = 0;
    leavePost(e);
  }

  function markAim(e) {
    const at = n.player.hitPos || n.player.pos;
    e.mark.height = n.player.pos.y + SPEC.chest;
    e.mark.far = Math.max(SPEC.nearAim, flat(at, e.pos));
  }

  const bearing = (e) => Math.abs(wrap(Math.atan2(target.pos.x - e.pos.x, target.pos.z - e.pos.z) - e.yaw));
  const offAim = (e) => !!e.numbers.arc && bearing(e) > e.numbers.arc;

  function attack(e, dt) {
    faceTo(e, target.pos);
    peekFrom(e);
    e.duck = 0;
    const leaning = atPost(e) && !e.low;
    leaning && stepOut(e);
    e.leanTo = leaning ? e.side : 0;
    e.aiming = true;
    const committed = !!e.numbers.sprayTurn;
    if (n.player.alive === false || (!committed && (!e.los || offAim(e) || SLThrow.blocks(e.sensor, target.eye)))) return standDown(e);
    if (committed && bearing(e) < SPEC.behind && clearShot(e)) markAim(e);
    e.esT -= dt;
    if (e.es === "warn") {
      if (e.esT > 0) return warnGlare(e);
      e.es = "burst";
      e.shots = e.numbers.burst;
      glare(e, 2.5);
    } else if (e.esT > 0) return;
    if (e.shots <= 0 || (!committed && !clearShot(e))) return standDown(e);
    fire(e);
    e.esT = e.numbers.burstGap;
    if (--e.shots > 0) return;
    if (!e.numbers.settle) return standDown(e);
    e.esT = e.numbers.settle;
    glare(e, 1);
  }

  function stepOut(e) {
    const dx = e.sensor.x - e.post.x;
    const dz = e.sensor.z - e.post.z;
    const x = e.post.x + dx * (SPEC.stepOut / SPEC.lean) - e.pos.x;
    const z = e.post.z + dz * (SPEC.stepOut / SPEC.lean) - e.pos.z;
    const far = Math.hypot(x, z);
    if (far < 0.08 || !n.physics.nav.isWalkable(e.pos.x + x, e.pos.z + z)) return;
    const pace = Math.min(SPEC.stepSpeed, far * 5);
    e.want.set((x / far) * pace, 0, (z / far) * pace);
  }

  function fire(e) {
    const { player } = n;
    const at = player.hitPos || player.pos;
    const { muzzle, dir, end, numbers } = e;
    e.body.muzzle.getWorldPosition(muzzle);
    if (numbers.sprayTurn) end.set(e.pos.x + Math.sin(e.yaw) * e.mark.far, e.mark.height, e.pos.z + Math.cos(e.yaw) * e.mark.far);
    else end.set(at.x, player.pos.y + SPEC.chest, at.z);
    dir.copy(end).sub(muzzle).normalize();
    const spread = (numbers.spreadFar + (numbers.spreadNear - numbers.spreadFar) * e.exposure) * (1 + e.ctx.playerSpeed * 0.3);
    dir.x += (e.rng() - 0.5) * 2 * spread;
    dir.y += (e.rng() - 0.5) * 2 * spread;
    dir.z += (e.rng() - 0.5) * 2 * spread;
    dir.normalize();
    const barrier = buried(e);
    if (barrier) {
      muzzle.copy(barrier.point).addScaledVector(barrier.normal, SPEC.proud);
      n.events.emit("impact", { point: barrier.point, normal: barrier.normal, dist: barrier.dist, surface: barrier.surface, enemy: null, dir, from: "enemy", box: barrier.box });
    } else {
      const wall = n.physics.raycast(muzzle, dir, 200);
      const reach = muzzle.distanceTo(end);
      const hit = n.combat.enemyShot(muzzle, dir, { damage: numbers.shotDamage, range: 200, src: "stevedore" });
      end.copy(muzzle).addScaledVector(dir, hit ? reach : wall ? wall.dist : 90);
      n.fx.tracer(muzzle, end, { color: 16760944, speed: 260, width: 0.035 });
    }
    n.fx.muzzleFlash(muzzle, dir, { scale: numbers.flash || 0.9 });
    n.render && n.render.lightPool && n.render.lightPool.flash(muzzle, 16756832, 22, 7, 0.05);
    n.events.emit("enemy:fire", { enemy: e, pos: muzzle, dir, type: e.type });
  }

  function buried(e) {
    const { muzzle, axis, way } = e;
    axis.set(e.pos.x, muzzle.y, e.pos.z);
    const length = axis.distanceTo(muzzle);
    return n.physics.raycast(axis, way.copy(muzzle).sub(axis).divideScalar(length), length);
  }

  function reaches(e) {
    const path = n.physics.nav.findPath(e.pos, target.pos);
    if (!path) {
      e.failedAt = n.time.t;
      return false;
    }
    const end = path[path.length - 1];
    const ground = n.physics.groundHeight(end.x, end.z, target.pos.y + 0.6);
    if (flat(end, target.pos) > SPEC.wayShort || Math.abs(ground - target.pos.y) > SPEC.wayRise) return false;
    e.goal.copy(target.pos);
    e.path = path;
    e.wp = 0;
    e.there = e.lost = false;
    e.planT = SPEC.replan;
    return true;
  }

  function brawl(e, dt) {
    if (e.es === "punch") return punch(e, dt);
    if (n.time.t >= e.wayAt && maySearch(e) && turnToSearch(e)) {
      e.wayAt = n.time.t + SPEC.wayEvery;
      e.blocked = !reaches(e);
    }
    if (e.blocked) {
      const stance = toCover(e, dt);
      e.es = stance === "moving" ? "move" : "cover";
      if (stance === "moving") return;
      faceTo(e, target.pos);
      e.duck = sheltered(e) ? 1 : 0;
      stance === "open" && seen(e) && retreat(e);
      return;
    }
    leavePost(e);
    e.es = "rush";
    faceTo(e, target.pos);
    if (withinArm(e, 0)) {
      if (e.cool > 0) return;
      e.es = "punch";
      e.esT = 0;
      e.struck = false;
      n.events.emit("enemy:telegraph", { enemy: e, type: e.type, time: e.numbers.punchWarn, pos: e.pos, melee: true });
      return;
    }
    e.faceYaw = null;
    go(e, target.pos, e.numbers.runSpeed);
  }

  function seen(e) {
    e.probe.set(e.pos.x, e.pos.y + SPEC.chest, e.pos.z);
    return n.physics.lineOfSight(target.eye, e.probe);
  }

  function withinArm(e, slack) {
    if (n.player.alive === false) return false;
    if (flat(e.pos, target.pos) > e.numbers.punchRange + slack || Math.abs(target.pos.y - e.pos.y) > SPEC.wayRise) return false;
    e.probe.set(e.pos.x, e.pos.y + SPEC.chest, e.pos.z);
    e.end.set(target.pos.x, target.pos.y + SPEC.chest, target.pos.z);
    return n.physics.lineOfSight(e.probe, e.end);
  }

  function punch(e, dt) {
    const { punchWarn } = e.numbers;
    faceTo(e, target.pos);
    e.esT += dt;
    if (e.esT >= punchWarn - SPEC.punchReach) e.act = "punch";
    if (!e.struck && e.esT >= punchWarn) {
      e.struck = true;
      if (withinArm(e, SPEC.punchSlack)) {
        n.player.damage(e.numbers.punch, e.pos, "stevedore");
        n.events.emit("enemy:melee", { enemy: e, pos: e.pos });
      }
    }
    if (e.esT < punchWarn - SPEC.punchReach + SPEC.punchTime) return;
    e.es = "rush";
    e.act = null;
    e.cool = SPEC.punchCool;
  }

  function offDuty(e, dt) {
    if (e.es !== "move" || e.hasPost || e.hasRefuge) {
      leavePost(e);
      e.ctx.releaseToken(e);
      e.es = "move";
      glare(e, 1);
    }
    wander(e, dt);
  }

  function rifleman(e, dt) {
    if (e.mode !== "engage" || !n.player) return offDuty(e, dt);
    mood(e, "fight");
    watchPlayer();
    e.armOff ? brawl(e, dt) : shoot(e, dt);
  }

  function foreman(e, dt) {
    if (e.mode !== "engage" || !n.player) return offDuty(e, dt);
    mood(e, "fight");
    watchPlayer();
    if (e.es === "warn" || e.es === "burst") {
      attack(e, dt);
      if (e.es === "cover") e.es = "stand";
      return;
    }
    const [near, far] = e.numbers.range;
    const away = flat(target.pos, e.pos);
    const closing = !e.los || (away > near && target.pos.y - e.pos.y <= SPEC.wayRise);
    if (closing) go(e, e.los ? target.pos : e.lastKnown, e.numbers.walkSpeed);
    e.es = e.want.lengthSq() > 0 ? "move" : "stand";
    if (e.los) faceTo(e, target.pos);
    if (e.cool > 0 || !e.los || away > far || offAim(e) || n.player.alive === false) return;
    peekFrom(e);
    clearShot(e) && warn(e);
  }

  const tended = (e) => {
    const h = e.healer;
    return !!h && h.alive && !h.stunned && h.patient === e && h.es === "repair";
  };

  const claimed = (e) => {
    const h = e.healer;
    return !!h && h.alive && !h.stunned && h.patient === e;
  };

  function release(e) {
    const p = e.patient;
    if (!p) return;
    p.healer === e && (p.healer = null);
    e.patient = null;
    e.work = 0;
    e.es === "repair" && (e.es = "move");
  }

  function patientOf(e) {
    const p = e.patient;
    if (!p) return null;
    if (p.id === e.patientId && p.fallen && p.healer === e && (e.es === "repair" || p.fallen.left > e.numbers.repairTime)) return p;
    release(e);
    return null;
  }

  function choose(e) {
    let best = null;
    let bestFar = Infinity;
    for (const other of n.enemies.list) {
      if (other.type !== "stevedore" || other.alive || !other.fallen || claimed(other)) continue;
      if (other.id === e.skipId && n.time.t < e.skipUntil) continue;
      const far = flat(e.pos, other.pos);
      if (far >= bestFar || other.fallen.left <= e.numbers.repairTime + far / e.numbers.runSpeed) continue;
      best = other;
      bestFar = far;
    }
    if (!best) return null;
    e.patient = best;
    e.patientId = best.id;
    best.healer = e;
    return best;
  }

  function approach(e, p) {
    const { chestAt, spot } = e;
    const far = flat(chestAt, e.pos);
    if (far <= SPEC.reach) return true;
    const by = SPEC.standOff / far;
    spot.set(chestAt.x + (e.pos.x - chestAt.x) * by, p.pos.y, chestAt.z + (e.pos.z - chestAt.z) * by);
    n.physics.nav.isWalkable(spot.x, spot.z) || spot.copy(p.pos);
    if (go(e, spot, e.numbers.runSpeed) && far <= e.numbers.repairRange) return true;
    if (e.lost && flat(e.goal, spot) <= SPEC.moved) {
      e.skipId = p.id;
      e.skipUntil = n.time.t + SPEC.skipFor;
      release(e);
    }
    return false;
  }

  function tend(e, dt) {
    const p = patientOf(e) || choose(e);
    if (!p) return false;
    mood(e, e.mode === "engage" ? "fight" : "search");
    p.body.bones.chest.getWorldPosition(e.chestAt);
    const kneeling = e.es === "repair" && flat(e.chestAt, e.pos) <= e.numbers.repairRange + SPEC.slack;
    if (!kneeling) {
      e.es = "move";
      if (!approach(e, p)) return true;
      e.es = "repair";
      e.work = e.beatAt = e.sparkAt = 0;
      e.path = null;
    }
    faceTo(e, e.chestAt);
    e.act = "repair";
    e.duck = 1;
    e.work += dt;
    if (e.work >= e.beatAt) {
      e.beatAt += SPEC.tendBeat;
      n.events.emit("enemy:repair", { enemy: p, by: e, pos: e.chestAt, type: "stevedore" });
    }
    if (e.work >= e.sparkAt) {
      e.sparkAt += SPEC.sparkBeat;
      n.fx.sparks(e.chestAt, UP, 5);
    }
    if (e.work < e.numbers.repairTime) return true;
    release(e);
    p._revive(e);
    return true;
  }

  function guardOf(e) {
    let best = null;
    let bestFar = Infinity;
    for (const other of n.enemies.list) {
      if (other === e || !other.alive || other.passive || other.type !== "stevedore" || other.role === e.role) continue;
      const far = flat(e.pos, other.pos) - (other === e.guard ? 3 : 0);
      if (far >= bestFar) continue;
      best = other;
      bestFar = far;
    }
    return (e.guard = best);
  }

  function behind(e, guard) {
    const dx = e.pos.x - target.pos.x;
    const dz = e.pos.z - target.pos.z;
    const far = Math.hypot(dx, dz) || 1;
    const x = guard.pos.x - target.pos.x;
    const z = guard.pos.z - target.pos.z;
    const along = (x * dx + z * dz) / far;
    return along > 0 && along < far - 0.5 && Math.abs(x * dz - z * dx) / far < SPEC.front;
  }

  function follow(e, guard) {
    const { keepBehind, runSpeed } = e.numbers;
    if (behind(e, guard) && flat(e.pos, guard.pos) <= keepBehind + 1) {
      e.es = "cover";
      e.duck = 1;
      return true;
    }
    const away = Math.atan2(guard.pos.x - target.pos.x, guard.pos.z - target.pos.z);
    for (let a = 0; a < SPEC.fan.length; a++)
      for (let i = 0; i < SPEC.steps.length; i++) {
        const by = keepBehind * SPEC.steps[i];
        e.spot.set(guard.pos.x + Math.sin(away + SPEC.fan[a]) * by, guard.pos.y, guard.pos.z + Math.cos(away + SPEC.fan[a]) * by);
        if (!n.physics.nav.isWalkable(e.spot.x, e.spot.z) || !n.physics.nav.clearLine(guard.pos, e.spot)) continue;
        const there = go(e, e.spot, runSpeed);
        e.es = there ? "cover" : "move";
        return there || !e.lost;
      }
    return false;
  }

  function findHideout(e) {
    const spots = n.level.coverPoints || [];
    const now = flat(e.pos, target.pos);
    const away = Math.max(now, Math.min(SPEC.safe, now + SPEC.gain));
    let best = null;
    let bestFar = Infinity;
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i];
      const far = flat(spot, e.pos);
      if (far >= bestFar || flat(spot, target.pos) < away || !n.physics.nav.isWalkable(spot.x, spot.z) || crowded(e, spot)) continue;
      e.probe.copy(spot).y += SPEC.hidden;
      if (n.physics.lineOfSight(target.eye, e.probe)) continue;
      best = spot;
      bestFar = far;
    }
    e.hasRefuge = !!best;
    best && e.refuge.copy(best);
  }

  function hide(e) {
    if (n.time.t >= e.refugeAt) {
      e.refugeAt = n.time.t + SPEC.rethink;
      findHideout(e);
    }
    if (!e.hasRefuge) return retreat(e, flat(e.pos, target.pos) - SPEC.slack);
    const there = go(e, e.refuge, e.numbers.runSpeed);
    if (e.lost) return retreat(e, flat(e.pos, target.pos) - SPEC.slack);
    e.es = there ? "cover" : "move";
    e.duck = there ? 1 : 0;
  }

  function lieLow(e) {
    mood(e, "search");
    e.es = "cover";
    e.duck = 1;
  }

  function mechanic(e, dt) {
    const engaged = e.mode === "engage" && !!n.player;
    engaged && watchPlayer();
    if (e.mode !== "patrol" && !SLStealth.quiet && tend(e, dt)) return;
    release(e);
    if (!engaged) {
      if (e.mode === "search" && !guardOf(e)) return lieLow(e);
      e.es = "move";
      return wander(e, dt);
    }
    mood(e, "fight");
    const guard = guardOf(e);
    if (!guard || !follow(e, guard)) hide(e);
    e.speed < 0.2 && faceTo(e, target.pos);
  }

  const BRAINS = { rifleman, mechanic, foreman };

  function locomote(e, dt) {
    const wanted = e.want.length();
    if (wanted > 0) e.heading.copy(e.want).divideScalar(wanted);
    e.pace += clamp(wanted - e.pace, -SPEC.brake * dt, SPEC.accel * dt);
    const yaw = e.faceYaw ?? (wanted > 0 ? Math.atan2(e.heading.x, e.heading.z) : e.yaw);
    const { turnRate, aimTurn, sprayTurn } = e.numbers;
    const planted = e.es === "warn" ? aimTurn : e.es === "burst" ? sprayTurn : 0;
    const most = planted || turnRate || SPEC.turnMax;
    e.yawRate = clamp(wrap(yaw - e.yaw) * (planted ? SPEC.aimGain : SPEC.turn), -most, most);
    e.yaw += e.yawRate * dt;

    let x = e.pos.x + e.heading.x * e.pace * dt;
    let z = e.pos.z + e.heading.z * e.pace * dt;
    for (const other of n.enemies.list) {
      if (other === e || !other.alive || other.type !== "stevedore") continue;
      const far = flat(e.pos, other.pos);
      if (far >= SPEC.apart) continue;
      const by = ((SPEC.apart - far) * SPEC.push * dt) / (far || 1);
      x += far ? (e.pos.x - other.pos.x) * by : (e.id % 2 ? 1 : -1) * dt;
      z += (e.pos.z - other.pos.z) * by;
    }
    const player = n.player;
    const near = player ? flat(e.pos, player.pos) : Infinity;
    if (near < SPEC.apart && near > 0) {
      const by = ((SPEC.apart - near) * SPEC.push * dt) / near;
      x += (e.pos.x - player.pos.x) * by;
      z += (e.pos.z - player.pos.z) * by;
    }

    const nav = n.physics.nav;
    if ((x !== e.pos.x || z !== e.pos.z) && !nav.isWalkable(x, z)) [x, z] = navStep(nav, e.pos, x, z, dt);
    const gone = Math.hypot(x - e.pos.x, z - e.pos.z);
    e.speed = dt > 0 ? gone / dt : 0;
    e.pos.x = x;
    e.pos.z = z;
    e.pos.y = ease(e.pos.y, n.physics.groundHeight(x, z, e.pos.y + 0.6), 12, dt);

    if (wanted > 0.5 && e.speed < wanted * 0.2) {
      e.stuckT += dt;
      if (e.stuckT > SPEC.stuck) {
        e.path = null;
        e.planT = 0;
        e.stuckT = 0;
      }
    } else e.stuckT = 0;

    e.walked += gone;
    if (e.walked < SPEC.stride) return;
    e.walked = 0;
    n.events.emit("enemy:step", { pos: e.pos, type: e.type, enemy: e, speed: e.speed });
  }

  function pose(e, dt) {
    const { state, aim } = e;
    state.speed = e.speed;
    state.turn = e.yawRate;
    state.crouch = ease(state.crouch, e.duck, 10, dt);
    state.lean = ease(state.lean, e.leanTo, 10, dt);
    state.armOff = e.armOff;
    state.legOff = e.legOff;
    state.act = e.act;
    state.aim = null;
    if (e.aiming && target) {
      const dx = target.pos.x - e.pos.x;
      const dz = target.pos.z - e.pos.z;
      aim.yaw = e.numbers.sprayTurn ? 0 : wrap(Math.atan2(dx, dz) - e.yaw);
      const held = e.numbers.sprayTurn && (e.es === "warn" || e.es === "burst");
      aim.pitch = Math.atan2((held ? e.mark.height : target.pos.y + SPEC.chest) - e.pos.y - SPEC.aimHeight, held ? e.mark.far : Math.hypot(dx, dz));
      state.aim = aim;
    }
    e.body.group.rotation.y = e.yaw;
    e.body.setPose(state, dt);
  }

  function create(ctx, numbers, mats) {
    n = ctx.G;
    const T = n.THREE;
    const body = SLStevedoreModel.build(n.mats);
    body.group.rotation.order = "YXZ";
    body.group.visible = false;
    const up = new T.Vector3(0, 1, 0);
    const e = {
      id: 0,
      type: "stevedore",
      role: "rifleman",
      ctx,
      rng: ctx.rng,
      body,
      rig: body,
      pos: body.group.position,
      lens: body.face.material,
      lensC: [0, 0, 0],
      mood: null,
      hitY: SPEC.hitY,
      hitR2: SPEC.hitR2,
      active: false,
      alive: false,
      passive: false,
      hp: 0,
      yaw: 0,
      speed: 0,
      pace: 0,
      yawRate: 0,
      push: new T.Vector3(),
      es: "move",
      esT: 0,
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
      want: new T.Vector3(),
      heading: new T.Vector3(0, 0, 1),
      faceYaw: null,
      goal: new T.Vector3(),
      path: null,
      wp: 0,
      planT: 0,
      there: false,
      lost: false,
      stuckT: 0,
      failedAt: -Infinity,
      queued: false,
      askedAt: 0,
      beat: -1,
      flee: new T.Vector3(),
      fleeing: false,
      fleeAt: 0,
      walked: 0,
      roam: new T.Vector3(),
      roaming: false,
      waitT: 0,
      scan: 0,
      member: null,
      flankFrom: new T.Vector3(),
      post: new T.Vector3(),
      hasPost: false,
      side: 1,
      low: false,
      noPostT: 0,
      refuge: new T.Vector3(),
      hasRefuge: false,
      refugeAt: 0,
      blindT: 0,
      hold: 0,
      shots: 0,
      wayAt: 0,
      blocked: false,
      struck: false,
      armOff: false,
      legOff: false,
      armHurt: 0,
      legHurt: 0,
      beyondRepair: false,
      repaired: false,
      fallen: null,
      grave: { left: 0 },
      healer: null,
      patient: null,
      patientId: 0,
      guard: null,
      work: 0,
      beatAt: 0,
      sparkAt: 0,
      skipId: 0,
      skipUntil: 0,
      rising: 0,
      jolt: 0,
      clankAt: 0,
      chestAt: new T.Vector3(),
      spot: new T.Vector3(),
      duck: 0,
      leanTo: 0,
      aiming: false,
      act: null,
      state: { ...REST },
      aim: { yaw: 0, pitch: 0 },
      muzzle: new T.Vector3(),
      axis: new T.Vector3(),
      way: new T.Vector3(),
      mark: { height: 0, far: 0 },
      dir: new T.Vector3(),
      end: new T.Vector3(),
      probe: new T.Vector3(),
      dieT: 0,
      sink: 0,
      get numbers() {
        return numbers.stevedore[e.role];
      },
      get unarmed() {
        return e.armOff || !e.numbers.shotDamage;
      },
      damage(amount, point, dir, part, cause, how) {
        if (!e.alive) return false;
        let struck = part || "body";
        e.blunted = false;
        if (e.numbers.front) [amount, struck] = armoured(amount, point, dir, struck, cause, how);
        e.hp -= amount;
        n.events.emit("enemy:hit", { enemy: e, point, part: struck });
        ctx.provoke(e);
        if (e.hp <= 0) {
          die(part === "weak" || cause === "blast");
          return true;
        }
        hurtLimb(amount, part);
        return false;
      },
      _activate(pos, opts = {}) {
        opts.counted && spawned++;
        e.role = opts.role || "rifleman";
        const own = e.numbers;
        e.hp = own.hp;
        e.active = e.alive = true;
        e.passive = !!opts.passive;
        e.yaw = opts.yaw ?? ctx.rng() * Math.PI * 2;
        e.mode = opts.state === "alert" ? "investigate" : "patrol";
        e.lastKnown.copy(opts.target || (n.player ? n.player.pos : pos));
        e.senseT = ctx.rng() * 0.2;
        e.cool = 0.6 + ctx.rng();
        e.hold = own.hold ? own.hold[0] + ctx.rng() * (own.hold[1] - own.hold[0]) : 0;
        e.waitT = ctx.rng() * 1.5;
        e.repaired = false;
        body.group.visible = true;
        e.pos.copy(pos);
        e.pos.y = n.physics.groundHeight(pos.x, pos.z, pos.y + 1);
        e.home.copy(e.pos);
        refresh();
        mood(e, "patrol");
        senses();
      },
      _revive(by) {
        e.alive = e.repaired = true;
        e.hp = e.numbers.hp / 2;
        e.mode = by.mode === "engage" ? "engage" : "investigate";
        e.lastKnown.copy(by.lastKnown);
        e.senseT = e.cool = e.waitT = 0;
        e.stunSafe = -9;
        refresh();
        e.rising = SPEC.riseTime;
        e.state.down = 1;
        body.setPose(e.state, 1 / 60);
        mood(e, "repaired");
        senses();
        n.events.emit("enemy:repaired", { enemy: e, by, pos: e.pos, type: "stevedore" });
      },
      _writeOff() {
        e.fallen = e.healer = null;
        e.beyondRepair = true;
        e.lens.color.setRGB(0.02, 0.02, 0.02);
        ctx.addWreck(e);
      },
      _deactivate() {
        e.active = e.alive = false;
        e.fallen = e.healer = null;
        e.rising = 0;
        release(e);
        body.group.visible = false;
        leavePost(e);
        ctx.releaseToken(e);
      },
      _raycast(origin, dir, max, hit) {
        const zones = body.hitZones();
        let found = false;
        for (const zone of zones) {
          if (zone.part !== "weak" || !KS(origin, dir, zone.center, zone.radius, max, hit)) continue;
          hit.part = "weak";
          hit.enemy = e;
          return true;
        }
        for (const zone of zones) {
          if (zone.part === "weak") continue;
          const struck = zone.center ? KS(origin, dir, zone.center, zone.radius, max, hit) : ZS(origin, dir, zone.a, zone.b, zone.radius, max, hit);
          if (!struck) continue;
          hit.part = zone.part;
          hit.enemy = e;
          found = true;
        }
        return found;
      },
      _update(dt) {
        if (!e.alive) return lie(dt);
        if (e.rising > 0) return rise(dt);
        e.cool -= dt;
        e.planT -= dt;
        e.want.set(0, 0, 0);
        e.faceYaw = null;
        e.duck = e.leanTo = 0;
        e.aiming = false;
        senses();
        ctx.think(e, dt, SPEC.notice);
        const brain = BRAINS[e.role];
        if (brain && !e.passive) {
          if (e.es !== "punch") e.act = null;
          brain(e, dt);
          locomote(e, dt);
        }
        e.jolt > 0 && flare(dt);
        pose(e, dt);
      },
    };

    function refresh() {
      e.modeT = 10;
      e.los = e.hasToken = false;
      e.seeT = e.noSeeT = e.exposure = e.dieT = e.sink = 0;
      e.es = "move";
      e.speed = e.pace = e.yawRate = e.planT = e.stuckT = e.walked = e.scan = 0;
      e.path = e.faceYaw = e.act = e.mood = null;
      e.there = e.lost = e.roaming = e.hasPost = e.hasRefuge = e.blocked = false;
      e.noPostT = e.refugeAt = e.blindT = e.wayAt = e.fleeAt = 0;
      e.fleeing = false;
      e.failedAt = -Infinity;
      e.armOff = e.legOff = e.beyondRepair = e.aiming = false;
      e.armHurt = e.legHurt = e.duck = e.leanTo = 0;
      e.fallen = e.healer = e.patient = e.guard = null;
      e.work = e.rising = e.skipUntil = e.jolt = e.clankAt = 0;
      e.member = { id: e.id, pos: e.pos, range: e.numbers.range };
      Object.assign(e.state, REST);
      body.group.rotation.set(0, e.yaw, 0);
      body.reset();
      body.setOutfit(e.role);
    }

    function facing(dir) {
      const flatLength = Math.hypot(dir.x, dir.z);
      if (flatLength < 1e-3) return "side";
      const towards = -(dir.x * Math.sin(e.yaw) + dir.z * Math.cos(e.yaw)) / flatLength;
      if (towards >= SPEC.facing) return "front";
      return towards <= -SPEC.facing ? "back" : "side";
    }

    function armoured(amount, point, dir, part, cause, how) {
      const { front, battery } = e.numbers;
      const side = facing(dir);
      const stab = how && how.melee;
      if (stab) amount = stab;
      if (side === "back" ? stab || part === "battery" : stab && how.behind) {
        react(point, dir);
        return [amount * battery, "battery"];
      }
      const struck = part === "battery" ? "body" : part;
      if (side !== "front" || (how && how.pierce)) return [amount, struck];
      e.blunted = struck === "weak";
      clank(point, dir, typeof cause === "number" ? cause : 1);
      return [amount * front, struck];
    }

    function clank(point, dir, share) {
      if (n.time.t < e.clankAt) return;
      e.clankAt = n.time.t + SPEC.clankEvery;
      e.probe.copy(point);
      if (e.probe.y < e.pos.y + SPEC.chest / 2) e.probe.y = e.pos.y + SPEC.chest;
      e.end.copy(dir).negate().normalize();
      n.fx.sparks(e.probe, e.end, Math.max(3, Math.round(12 * share)));
      n.events.emit("enemy:armor", { enemy: e, pos: e.probe, type: "stevedore" });
    }

    function react(point, dir) {
      if (n.time.t < e.clankAt) return;
      e.clankAt = n.time.t + SPEC.clankEvery;
      e.jolt = SPEC.jolt;
      body.strips.flare(SPEC.flare);
      if (e.es !== "warn") e.lens.color.setRGB(e.lensC[0] * 3 + 5, e.lensC[1] * 3 + 3.5, e.lensC[2] * 3 + 2.5);
      e.probe.copy(point);
      e.end.copy(dir).negate().normalize();
      n.fx.sparks(e.probe, e.end, 14);
      n.fx.debris(e.probe, { count: 2 });
      n.events.emit("enemy:battery", { enemy: e, pos: e.probe, type: "stevedore" });
    }

    function flare(dt) {
      e.jolt -= dt;
      if (e.jolt > 0) return;
      body.strips.flare(1);
      if (e.es === "warn") return;
      glare(e, e.es === "burst" ? 2.5 : 1);
    }

    function rise(dt) {
      e.rising = Math.max(0, e.rising - dt);
      e.cool -= dt;
      senses();
      ctx.think(e, dt, SPEC.notice);
      e.speed = e.yawRate = 0;
      e.state.down = e.rising / SPEC.riseTime;
      pose(e, dt);
    }

    function senses() {
      e.fwd.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      if (e.armOff || e.es === "move" || !atPost(e)) e.sensor.set(e.pos.x, e.pos.y + SPEC.eye, e.pos.z);
    }

    function hurtLimb(amount, part) {
      const limb = LIMB[part];
      if (!limb || e[limb.flag] || e.numbers.unbreakable) return;
      const taken = `${part}Hurt`;
      e[taken] += amount;
      if (e[taken] < limb.hp) return;
      e[limb.flag] = true;
      if (part === "arm") {
        leavePost(e);
        glare(e, 1);
        ctx.releaseToken(e);
        e.es = "move";
        e.cool = 0;
      }
      n.events.emit("enemy:part", { enemy: e, part });
    }

    function die(beyondRepair) {
      e.alive = false;
      e.beyondRepair = beyondRepair || e.repaired || !!e.numbers.unrepairable;
      e.fallen = e.beyondRepair ? null : e.grave;
      e.grave.left = SPEC.fallen;
      e.dieT = e.state.down * SPEC.fallTime;
      e.rising = 0;
      release(e);
      leavePost(e);
      ctx.releaseToken(e);
      e.lens.color.setRGB(0.02, 0.02, 0.02);
      body.strips.flare(0.01);
      e.state.aim = null;
      e.state.act = null;
      e.probe.set(e.pos.x, e.pos.y + SPEC.eye, e.pos.z);
      n.fx.sparks(e.probe, up, 16);
      n.fx.debris(e.probe, { count: 4 });
      n.events.emit("enemy:killed", { enemy: e, pos: e.pos, type: "stevedore" });
      e.fallen || ctx.addWreck(e);
    }

    function smoulder(dt) {
      e.fallen.left -= dt;
      if (e.fallen.left <= 0) return e._writeOff();
      if (tended(e)) {
        const { work, numbers } = e.healer;
        const done = work / numbers.repairTime;
        body.face.set("repaired");
        e.lens.color.multiplyScalar(Math.floor(work * (6 + 10 * done)) % 2 ? 0.08 : 0.5 + done);
        return;
      }
      glare(e, (n.time.t * SPEC.blinkRate + e.id * 0.37) % 1 < 0.5 ? 0.2 : 0.03);
    }

    function lie(dt) {
      e.dieT += dt;
      if (e.dieT < SPEC.fallTime + 0.3) {
        e.state.speed = e.state.turn = 0;
        e.state.armOff = e.armOff;
        e.state.legOff = e.legOff;
        e.state.down = Math.min(1, e.dieT / SPEC.fallTime);
        body.setPose(e.state, dt);
      }
      e.fallen && smoulder(dt);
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
    muster,
    roster,
    assignRole,
    mayReturn,
    awaited,
    full,
    writeOff,
    reset() {
      spawned = 0;
      awaited.clear();
      squad = flanker = stillSince = null;
      searchedAt = -1;
      while (searchers.length) leaveQueue();
    },
    get flanker() {
      return flanker;
    },
  };
})();
