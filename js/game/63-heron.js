const SLHeron = (() => {
  const SPEC = {
    joint: 650,
    core: 1300,
    rail: SLHeronModel.TRAVEL,
    railSpeed: 1.4,
    reach: { min: SLHeronModel.REACH.min, perJoint: 4 },
    sweep: { reach: 14, back: 1.1, turn: 1.2, arc: 1.1, slower: 0.25, damage: 45, every: [6, 8], width: 1.25, height: 2.4, low: 0.8, arm: 3, follow: 1.7, push: 6.5 },
    throw: { grab: 1.1, carry: 0.7, ring: 1.6, release: 0.7, radius: 3.2, damage: 60, every: [5, 7], everyOpen: [3.5, 5], range: 60, memory: 0.6, outside: 0.9, tell: 3, text: "Control: your rounds just glance off from in there. Get to the door.", far: "Control: you are too far out. Your rounds do nothing from there. Get closer." },
    call: { type: "stevedore", role: "rifleman", count: 2, every: 22, after: 2, maxAlive: 4, seek: 2, door: [[28.4, -2.4], [28.4, 0.4]] },
    stun: { pause: 0.8, immune: 4 },
    sink: { down: 1.6, open: 0.8 },
    cover: 1.2,
    crouched: 0.85,
    hit: { joint: [1.05, 0.95], shell: 1.5, core: 0.95 },
    wreck: { gone: 4, buckle: 1.1, smoke: [0.35, 0.6], player: 0.4 },
    last: {
      clear: 4,
      tell: 3,
      beside: 0.5,
      aside: 0.85,
      push: 10,
      pull: 12,
      gravity: 9.81,
      snag: { turn: 4.6, speed: 17, lift: 4, most: 1.3 },
      spin: { lift: 12, gather: 0.4, turns: 1, jerk: 0.8, frays: [0.4, 0.62, 0.8, 0.92] },
      hit: { steeper: 26, shift: -0.2, above: 3 },
      land: { steeper: 13, shift: -0.5, above: 0 },
      rock: 0.6,
      coast: 2.4,
      text: "Control: it's out of control! Get away from the cliff!",
    },
  };
  const STACK = [43, 1.5];
  const HIP_Z = 1.9;
  const DIG = { reach: SLHeronModel.REACH.held, turns: Array.from({ length: 36 }, (_, i) => (i * Math.PI) / 18), room: 0.3, step: 0.5, speed: 2.5, pull: 7, free: 7.6, ease: 20, junk: 1.1, player: 3.5, again: 1 };
  const FULL = SPEC.joint * 2 + SPEC.core;
  const THROWING = ["grab", "carry", "throw"];
  const IDLE = { reach: 9, lift: 8, openLift: 10 };
  const { CONTAINER } = SLHeronModel;
  const CENTRE = CONTAINER.hang + CONTAINER.height / 2;

  let remains = null;

  const between = ([low, high]) => low + Math.random() * (high - low);
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const toward = (from, to, step) => from + clamp(to - from, -step, step);
  const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

  function sweepMark(reach) {
    const { arc, width } = SPEC.sweep;
    const line = 0.25;
    const near = SPEC.reach.min;
    const edge = arc + Math.asin(width / reach);
    const flat = [new ut.RingGeometry(reach - line, reach, 48, 1, -edge, 2 * edge), new ut.RingGeometry(near - line, near, 24, 1, -arc, 2 * arc)];
    const spoke = (angle, from, to, wide, aside = 0) => flat.push(new ut.PlaneGeometry(to - from, wide).translate((from + to) / 2, aside, 0).rotateZ(angle));
    for (const side of [-1, 1]) spoke(side * arc, near - line, Math.sqrt(reach * reach - width * width), line, side * (width - line / 2));
    for (let i = -2; i <= 2; i++) spoke((i * arc) / 3, near + 0.6, reach - 0.8, 0.1);
    return Tr(flat, false).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
  }

  function make(pos, spec, kit) {
    const n = __G;
    const { physics, fx } = n;
    const V = (x = 0, y = 0, z = 0) => new ut.Vector3(x, y, z);
    remains && remains._deactivate();
    const b = kit.base("heron", pos, spec);
    const scale = ((spec.hp || FULL) / FULL) * b.hpMul;
    const jointHp = Math.round(SPEC.joint * scale);
    b.title = "HERON";
    b.subtitle = "Walking gantry crane";
    b.intro = spec.radio || "Control: that crane is walking. Shoot the two red joints on its neck, and hide behind a container when you hear the horn.";
    b.maxHp = b.hp = jointHp * 2 + Math.round(SPEC.core * scale);
    b.hitR2 = 9;
    b.hitY = 3;
    b.pos.y = physics.groundHeight(pos[0], pos[1], 3);

    const home = b.pos.clone();
    const model = SLHeronModel.build();
    b.group.add(model.group);
    model.group.position.copy(home);

    const glow = kit.emissive(0xff3018, 3);
    glow.transparent = true;
    glow.depthWrite = false;
    glow.side = ut.DoubleSide;
    const ring = new ut.Mesh(new ut.RingGeometry(SPEC.throw.radius - 0.25, SPEC.throw.radius, 48).rotateX(-Math.PI / 2), glow);
    ring.name = "heron-ring";
    const flying = new ut.Group();
    flying.name = "heron-flying";
    const cargo = model.container.clone();
    cargo.position.set(0, CENTRE, 0);
    cargo.visible = true;
    flying.add(cargo);
    ring.visible = flying.visible = false;
    const marks = [0, 1, 2].map((lost) => sweepMark(SPEC.sweep.reach - lost * SPEC.reach.perJoint));
    const mark = new ut.Mesh(marks[0], glow);
    mark.name = "heron-mark";
    mark.visible = false;
    kit.add(ring, flying, mark);

    const boxes = [];
    const box = () => {
      const made = physics.addBox([0, 0, 0], [1, 1, 1], { surface: "metal", noNav: true });
      made.moves = true;
      boxes.push(made);
      return made;
    };
    const legs = [-1, 1].map((side, i) => ({
      side,
      leg: model.legs[i],
      foot: box(),
      struts: [-1.1, 1.1].flatMap((off) => [true, false].flatMap((lower) => [0, 1].map((half) => ({ off, lower, half, box: box() })))),
    }));
    const body = box();
    const strips = [-1, 1].map((side) => {
      const [a, c] = [home.z + side * 4.3, home.z + side * 6.6];
      const reach = SPEC.rail + 2.15;
      return physics.addBox([home.x - reach, home.y, Math.min(a, c)], [home.x + reach, home.y + 2, Math.max(a, c)], { routeOnly: true });
    });

    const arm = { turn: spec.yaw || 0, reach: IDLE.reach, lift: IDLE.lift };
    const joints = SPEC.hit.joint.map((radius, i) => ({ part: `joint${i}`, center: V(), radius, open: true, hp: jointHp, i }));
    const core = { part: "core", center: V(), radius: SPEC.hit.shell, open: false };
    const parts = [...joints, core];
    const shut = parts.map(({ part, center, radius }) => ({ part, center, radius, open: false }));
    const stumps = [];
    const wait = { sweep: 3, throw: 4.5, call: SPEC.call.every };
    const hookAt = V();
    const hookWas = V();
    const wristAt = V();
    const wristWas = V();
    const seen = { at: V(), age: Infinity };
    const target = V();
    const from = V();
    const spot = V();
    const flight = { on: false, t: 0, released: false, spin: 0, loose: false, speed: 0 };
    const called = [];
    const pose = { rail: 0, turn: 0, reach: 0, lift: 0, sink: 0, open: 0, held: false, dig: false, swing: 0, buckle: 0, step: Infinity };
    const source = { rail: 0, turn: 0, reach: 0, dig: false };
    let side = 1;
    let aim = 0;
    let swing = 0;
    let hurt = false;
    let easing = false;
    let hold = 0;
    let immune = 0;
    let coming = 0;
    let look = 0;
    let seek = 0;
    let deep = false;
    let tooFar = false;
    let toldFar = false;
    let glance = 0;
    let smoke = 0;
    let wreck = 0;
    let bangs = 0;
    let lies = false;
    let coasting = 0;
    let motor = null;
    let last = null;

    const limit = () => (last || !b.alive) ? SLHeronModel.REACH.max : SPEC.sweep.reach - stumps.length * SPEC.reach.perJoint;
    const flat = (x, z) => Math.hypot(x - b.pos.x, z - b.pos.z);
    const yawTo = (x, z) => Math.atan2(x - b.pos.x, z - b.pos.z);

    function fit(box, x, half, y0, y1, z0, z1, thick) {
      box.min.set(x - half, Math.min(y0, y1), Math.min(z0, z1) - thick);
      box.max.set(x + half, Math.max(y0, y1), Math.max(z0, z1) + thick);
    }

    function fitBoxes() {
      const { x, y, z } = b.pos;
      const hipY = model.deck.position.y;
      for (const { side, foot, struts, leg } of legs) {
        fit(foot, x, 2.15, y, y + 1.15, z + side * 5, z + side * 5, 0.6);
        for (const { box, off, lower, half } of struts) {
          const low = (lower ? leg.shank : leg.thigh).position;
          const topY = lower ? leg.thigh.position.y : hipY;
          const topZ = lower ? leg.thigh.position.z : HIP_Z;
          const from = half / 2;
          const to = from + 0.5;
          fit(box, x + off, 0.32, y + low.y + (topY - low.y) * from, y + low.y + (topY - low.y) * to, z + side * (low.z + (topZ - low.z) * from), z + side * (low.z + (topZ - low.z) * to), 0.32);
        }
      }
      fit(body, x, 1.5, y + hipY - 0.4, y + hipY + 3.4, z, z, 1.5);
    }

    function place(dt = 0) {
      pose.step = easing ? DIG.ease * dt : Infinity;
      pose.rail = b.pos.x - home.x;
      pose.turn = arm.turn;
      pose.reach = Math.min(arm.reach, limit());
      pose.lift = arm.lift;
      model.pose(pose);
      if (!model.behind() && !THROWING.includes(b.state)) easing = false;
      model.group.updateMatrixWorld(true);
      hookAt.setFromMatrixPosition(model.hook.matrixWorld);
      wristAt.setFromMatrixPosition(model.joints[1].matrixWorld);
      for (const joint of joints) joint.center.setFromMatrixPosition(model.joints[joint.i].matrixWorld);
      core.center.setFromMatrixPosition(model.core.matrixWorld);
    }

    function moveTo(rail) {
      b.pos.x = home.x + clamp(rail, -SPEC.rail, SPEC.rail);
      place();
      fitBoxes();
    }

    function sinkTo(share) {
      pose.sink = share;
      place();
      fitBoxes();
    }

    const enters = (start, d, low, high) => (Math.abs(d) < 1e-6 ? (start < low || start > high ? Infinity : 0) : Math.min((low - start) / d, (high - start) / d));
    const leaves = (start, d, low, high) => (Math.abs(d) < 1e-6 ? 1 : Math.max((low - start) / d, (high - start) / d));

    function covered() {
      const p = n.player.pos;
      const { x, z } = b.pos;
      const dx = p.x - x;
      const dz = p.z - z;
      const height = p.y + SPEC.cover;
      const under = Math.min(1, SPEC.reach.min / (Math.hypot(dx, dz) || 1));
      for (const wall of physics.boxes) {
        const { min, max } = wall;
        if (max.y <= height || min.y >= height || boxes.includes(wall)) continue;
        const near = Math.max(under, enters(x, dx, min.x, max.x), enters(z, dz, min.z, max.z));
        const far = Math.min(1, leaves(x, dx, min.x, max.x), leaves(z, dz, min.z, max.z));
        if (near <= far) return true;
      }
      return false;
    }

    const roomOf = ({ x, y, z }) => SLFulmar.ROOMS.find((r) => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2 && y >= (r.y || 0) - 1 && y < (r.y || 0) + r.h);

    function throwAt() {
      const p = n.player.pos;
      if (flat(p.x, p.z) > SPEC.throw.range) return null;
      const room = roomOf(p);
      if (!room) return spot.copy(p);
      const eye = V(p.x, p.y + 1.62, p.z);
      const found = n.enemies.nearestPart(b, eye, SPEC.throw.range + 20);
      if (!found) return null;
      const [dx, dz] = [found.point.x - eye.x, found.point.z - eye.z];
      const length = Math.hypot(dx, dz) || 1;
      const out = Math.min(leaves(eye.x, dx, room.x - room.w / 2, room.x + room.w / 2), leaves(eye.z, dz, room.z - room.d / 2, room.z + room.d / 2)) + SPEC.throw.outside / length;
      return spot.set(eye.x + dx * out, p.y, eye.z + dz * out);
    }

    const isClosed = () => deep || tooFar;

    function onImpact({ box, enemy, part }) {
      if (box && box.moves && boxes.includes(box)) fx.eraseDecals(box);
      if (!tooFar || toldFar || last || enemy !== b || part !== "shield") return;
      toldFar = true;
      n.hud && n.hud.radio && n.hud.radio(SPEC.throw.far, 4);
    }

    function watch(dt) {
      seen.age += dt;
      look -= dt;
      if (look > 0) return;
      look = 0.2;
      const at = throwAt();
      const p = n.player.pos;
      tooFar = !roomOf(p) && !at;
      deep = !!roomOf(p) && !(at && Math.hypot(at.x - p.x, at.z - p.z) <= SPEC.throw.radius);
      if (deep && at && !last && glance >= 0 && (glance += 0.2) >= SPEC.throw.tell) {
        glance = -1;
        n.hud && n.hud.radio && n.hud.radio(SPEC.throw.text, 4);
      }
      if (!at) return;
      seen.at.copy(at);
      seen.age = 0;
    }

    function sendLooking(dt) {
      seek -= dt;
      if (seek > 0 || (!isClosed() && seen.age < SPEC.throw.memory) || !n.player.alive) return;
      seek = SPEC.call.seek;
      for (const { enemy, id } of called) {
        if (!enemy.alive || enemy.id !== id || enemy.mode === "engage") continue;
        enemy.lastKnown.copy(n.player.pos);
        enemy.mode = "investigate";
        enemy.modeT = 9;
      }
    }

    function roll(wanted, step) {
      const from = b.pos.x - home.x;
      const rail = toward(from, wanted, step);
      if (Math.abs(rail - from) <= 1e-5) return;
      b.pos.x = home.x + rail;
      fitBoxes();
    }

    function reachFor(turn, reach, lift, dt, turnRate, speed = 7) {
      const waits = easing && model.behind() > 0;
      if (!waits) arm.turn += clamp(turnBy(arm.turn, turn), -turnRate * dt, turnRate * dt);
      if (!waits || pose.held || b.state !== "grab") arm.reach = toward(arm.reach, reach, speed * dt);
      arm.lift = toward(arm.lift, lift, speed * dt);
      if (pose.dig && arm.lift > DIG.free) comeFree();
    }

    function comeFree() {
      pose.dig = false;
      easing = true;
    }

    function enter(state) {
      b.state = state;
      b.stateT = 0;
    }

    function sweepReach() {
      const p = n.player.pos;
      const turn = yawTo(p.x, p.z);
      const wanted = clamp(flat(p.x, p.z), SPEC.reach.min, limit());
      let best = wanted;
      let lowest = Infinity;
      for (let back = 0; back < 0.9; back += 0.2) {
        const reach = Math.max(SPEC.reach.min, wanted - back);
        const lift = model.liftAt(turn, reach, p.y + SPEC.sweep.low);
        if (lift < p.y + 1.2) return reach;
        if (lift >= lowest) continue;
        lowest = lift;
        best = reach;
      }
      return best;
    }

    function startSweep() {
      const p = n.player.pos;
      wait.sweep = between(SPEC.sweep.every);
      side = -side;
      aim = yawTo(p.x, p.z);
      mark.geometry = marks[stumps.length];
      mark.position.set(b.pos.x, home.y + 0.06, b.pos.z);
      mark.rotation.y = aim;
      kit.play("heron_horn", core.center, 1.2);
      enter("back");
    }

    function back(dt) {
      const p = n.player.pos;
      const start = aim - side * SPEC.sweep.arc;
      const reach = sweepReach();
      reachFor(start, reach, p.y + 3, dt, 3.6, 12);
      if (b.stateT < SPEC.sweep.back || Math.abs(turnBy(arm.turn, start)) > 0.03) return;
      arm.turn = start;
      arm.reach = reach;
      swing = SPEC.sweep.turn / (1 - SPEC.sweep.slower) ** stumps.length;
      hurt = false;
      kit.play("whiz", hookAt, 1.4, 0.4);
      enter("sweep");
    }

    function sweep(dt) {
      if (b.stateT < SPEC.sweep.follow - SPEC.sweep.back) arm.reach = toward(arm.reach, sweepReach(), 6 * dt);
      const k = Math.min(1, b.stateT / swing);
      arm.turn = aim + side * SPEC.sweep.arc * (2 * k * k * (3 - 2 * k) - 1);
      arm.lift = n.player.pos.y + 3 - (3 - SPEC.sweep.low) * Math.min(1, k * 4);
      if (k >= 1) enter("rest");
    }

    function passes(share) {
      const { x, y, z } = n.player.pos;
      const [ax, ay, az] = [hookWas.x + (wristWas.x - hookWas.x) * share, hookWas.y + (wristWas.y - hookWas.y) * share, hookWas.z + (wristWas.z - hookWas.z) * share];
      const dx = hookAt.x + (wristAt.x - hookAt.x) * share - ax;
      const dy = hookAt.y + (wristAt.y - hookAt.y) * share - ay;
      const dz = hookAt.z + (wristAt.z - hookAt.z) * share - az;
      const along = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const height = ay + dy * along - y;
      return Math.hypot(ax + dx * along - x, az + dz * along - z) <= SPEC.sweep.width && height <= SPEC.sweep.height && height >= -0.5;
    }

    function touch() {
      const p = n.player;
      if (hurt || !p.alive || flat(p.pos.x, p.pos.z) > limit()) return;
      const length = hookAt.distanceTo(wristAt) || 1;
      let near = false;
      for (let d = 0; d <= SPEC.sweep.arm && !near; d += 0.5) near = passes(d / length);
      if (!near || covered()) return;
      hurt = true;
      p.damage(SPEC.sweep.damage * b.dmgMul, b.pos, "heron");
      const [sin, cos] = [Math.sin(arm.turn), Math.cos(arm.turn)];
      p.vel.x += (cos * side + sin * 0.3) * SPEC.sweep.push;
      p.vel.z += (-sin * side + cos * 0.3) * SPEC.sweep.push;
      p.vel.y = 4;
      p.onGround = false;
      p.addShake(0.6);
      kit.play("container_bang", p.pos, 1);
    }

    const canThrow = () => seen.age < SPEC.throw.memory && flat(seen.at.x, seen.at.z) < SPEC.throw.range;

    function digWalls() {
      const [reachX, reachZ] = [SPEC.rail + DIG.reach + 4, DIG.reach + 4];
      return physics.boxes.filter(({ min, max, bulletOnly }) => !bulletOnly && max.y > DIG.junk && min.y < 2 && max.x > home.x - reachX && min.x < home.x + reachX && max.z > b.pos.z - reachZ && min.z < b.pos.z + reachZ);
    }

    function digSpot(rail, walls) {
      const p = n.player.pos;
      const half = CONTAINER.length / 2;
      const free = (turn) => {
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        const [x, z] = [home.x + rail + sin * DIG.reach, b.pos.z + cos * DIG.reach];
        if (Math.hypot(p.x - x, p.z - z) < DIG.player) return false;
        for (let along = -1; along <= 1; along += 0.25)
          for (let across = -1; across <= 1; across++) {
            const px = x + cos * along * half + (sin * across * CONTAINER.width) / 2;
            const pz = z - sin * along * half + (cos * across * CONTAINER.width) / 2;
            for (const wall of walls) {
              const { min, max } = wall;
              const moved = boxes.includes(wall) ? rail - (b.pos.x - home.x) : 0;
              if (px > min.x + moved - DIG.room && px < max.x + moved + DIG.room && pz > min.z - DIG.room && pz < max.z + DIG.room) return false;
            }
          }
        return model.fits(rail, turn, DIG.reach);
      };
      const near = (turn) => Math.abs(turnBy(arm.turn, turn));
      return DIG.turns.filter(free).reduce((best, turn) => (best === null || near(turn) < near(best) ? turn : best), null);
    }

    function findSource() {
      const [x, z] = STACK;
      const away = flat(x, z);
      source.dig = away > limit() || away < SLHeronModel.REACH.held;
      source.rail = b.pos.x - home.x;
      source.turn = source.dig ? null : yawTo(x, z);
      source.reach = source.dig ? DIG.reach : away;
      const from = source.rail;
      const walls = source.dig ? digWalls() : null;
      for (let step = 0; source.turn === null && step <= 2 * SPEC.rail; step += DIG.step)
        for (const rail of [from + step, from - step]) {
          if (source.turn !== null || Math.abs(rail) > SPEC.rail) continue;
          source.rail = rail;
          source.turn = digSpot(rail, walls);
        }
      return source.turn !== null;
    }

    function lower(dt) {
      const lift = source.dig ? SLHeronModel.LIFT.dig : 4;
      roll(source.rail, DIG.speed * dt);
      reachFor(source.turn, source.reach, lift, dt, 4.5, 14);
      return Math.abs(b.pos.x - home.x - source.rail) < 0.01 && Math.abs(turnBy(arm.turn, source.turn)) < 0.03 && Math.abs(arm.reach - source.reach) < 0.1 && (!source.dig || arm.lift < lift + 0.05) && Math.abs(model.behind()) < 0.05;
    }

    function pickUp() {
      pose.held = true;
      pose.dig = source.dig;
      kit.play("container_bang", hookAt, 0.7, 1.3);
      if (!source.dig) return;
      for (let along = -1; along <= 1; along++) {
        spot.set(hookAt.x + Math.cos(arm.turn) * along * 2.2, b.pos.y + 0.2, hookAt.z - Math.sin(arm.turn) * along * 2.2);
        fx.dust(spot, null, 3);
        fx.debris(spot, { count: 8, color: 0x5c4c39, size: 0.24, speed: 6, spread: 1.4 });
      }
    }

    function startThrow() {
      if (!findSource()) {
        wait.throw = DIG.again;
        if (b.state === "grab") enter("idle");
        return;
      }
      easing = true;
      wait.throw = between(core.open ? SPEC.throw.everyOpen : SPEC.throw.every);
      enter("grab");
    }

    function grab(dt) {
      if (pose.held) reachFor(source.turn, SLHeronModel.REACH.held, 8, dt, 3.6, pose.dig ? DIG.pull : 12);
      else if (lower(dt) && b.stateT >= SPEC.throw.grab * 0.5) pickUp();
      if (pose.held && !pose.dig && b.stateT >= SPEC.throw.grab) enter("carry");
    }

    function carry(dt) {
      reachFor(yawTo(seen.at.x, seen.at.z), SLHeronModel.REACH.held, 11, dt, 3.6, 9);
      if (b.stateT < SPEC.throw.carry) return;
      const { x, y, z } = throwAt() || seen.at;
      target.set(x, physics.groundHeight(x, z, y + 0.5), z);
      ring.position.set(x, target.y + 0.06, z);
      ring.visible = true;
      Object.assign(flight, { on: true, t: 0, released: false });
      kit.play("telegraph", ring.position, 1.2, 0.7);
      enter("throw");
    }

    function hang() {
      flying.position.copy(hookAt);
      flying.position.y -= CENTRE;
      flying.rotation.set(0, arm.turn, 0);
      flying.visible = true;
      pose.held = false;
    }

    function release() {
      flight.released = true;
      hang();
      from.copy(flying.position);
      flight.spin = Math.random() < 0.5 ? -1 : 1;
      kit.play("whiz", hookAt, 1.4, 0.5);
    }

    function throwing(dt) {
      const out = b.stateT < SPEC.throw.release;
      reachFor(yawTo(target.x, target.z), out ? SLHeronModel.REACH.held : limit(), out ? 12 : 7, dt, 3.6, out ? 4 : 14);
      if (b.stateT > SPEC.throw.release + 0.5) enter("rest");
    }

    function cancelFlight() {
      flight.on = false;
      ring.visible = flying.visible = mark.visible = false;
      pose.held = pose.dig = flight.released = flight.loose = false;
    }

    function endAttacks() {
      if (!flight.released) return cancelFlight();
      ring.visible = mark.visible = false;
    }

    function letGo() {
      const { held, dig } = pose;
      endAttacks();
      if (!held) return;
      pose.dig = dig;
      easing = true;
      hang();
      const { x, z } = flying.position;
      target.set(x, physics.groundHeight(x, z, hookAt.y), z);
      Object.assign(flight, { on: true, released: true, loose: true, speed: 0 });
    }

    function drops(dt) {
      flight.speed += SPEC.last.gravity * dt;
      flying.position.y -= flight.speed * dt;
      if (flying.position.y <= target.y + CONTAINER.height / 2) land();
    }

    const harmless = () => b.beaten || !b.alive || flight.loose;

    function land() {
      const p = n.player;
      const { held, dig } = pose;
      const safe = harmless();
      cancelFlight();
      if (safe) Object.assign(pose, { held, dig });
      spot.copy(target);
      spot.y += 0.3;
      fx.dust(spot, null, 4);
      fx.smoke(spot, { size: 2.4, life: 1.6, color: 0x8f877b, rise: 0.5, count: 6 });
      fx.debris(spot, { count: 28, color: 0xb5551c, size: 0.7, speed: 9, spread: 2, plates: true });
      fx.debris(spot, { count: 12, color: 0x3a3d42, size: 0.4, speed: 12, spread: 2, plates: true });
      kit.play("container_bang", spot, 1.6, 0.7);
      p.addShake(Math.max(0, 0.7 - spot.distanceTo(p.pos) / 40));
      if (safe || !p.alive || Math.hypot(p.pos.x - target.x, p.pos.z - target.z) > SPEC.throw.radius || Math.abs(p.pos.y - target.y) > 2.5) return;
      const height = p.crouching ? SPEC.crouched : SPEC.cover + 0.02;
      spot.y = target.y + height;
      if (physics.lineOfSight(spot, V(p.pos.x, p.pos.y + height, p.pos.z))) p.damage(SPEC.throw.damage * b.dmgMul, target, "heron");
    }

    function fly(dt) {
      if (!flight.on) return;
      if (flight.loose) return drops(dt);
      flight.t += dt;
      glow.opacity = 0.45 + 0.55 * Math.abs(Math.sin(flight.t * 9));
      if (!flight.released && flight.t >= SPEC.throw.release) release();
      if (flight.released) {
        const k = Math.min(1, (flight.t - SPEC.throw.release) / (SPEC.throw.ring - SPEC.throw.release));
        flying.position.lerpVectors(from, target, k);
        flying.position.y += CONTAINER.height * 0.5 * k + Math.sin(k * Math.PI) * 5;
        flying.rotation.z = Math.sin(k * Math.PI) * 0.7 * flight.spin;
        flying.rotation.x = Math.sin(k * Math.PI) * 0.3;
      }
      if (flight.t >= SPEC.throw.ring - 1e-6) land();
    }

    const helpersAlive = () => called.filter(({ enemy, id }) => enemy.alive && enemy.id === id).length;

    function sendHelpers() {
      const { type, role, count, maxAlive, door } = SPEC.call;
      const free = Math.min(count, maxAlive - helpersAlive());
      for (let i = 0; i < free; i++) {
        const [x, z] = door[i % door.length];
        const at = physics.nav.nearest(x, z) || V(x, 0, z);
        const how = { role, state: "alert", target: n.player.pos };
        const enemy = n.enemies.spawn(type, at, how);
        enemy && called.push({ enemy, id: enemy.id });
      }
    }

    function call(dt) {
      if (coming > 0) {
        coming -= dt;
        coming <= 0 && sendHelpers();
      }
      if (wait.call > 0 || coming > 0) return;
      wait.call = SPEC.call.every;
      if (helpersAlive() >= SPEC.call.maxAlive) return;
      coming = SPEC.call.after;
      const [[x, z]] = SPEC.call.door;
      kit.play("gate_alarm", spot.set(x, 4, z), 1.3);
      n.hud && n.hud.warn && n.hud.warn("Gate alarm: more of them from the hall", 2.4);
    }

    function idle(dt) {
      const p = n.player.pos;
      const away = flat(p.x, p.z);
      const swayed = Math.sin(b.t * 0.8);
      reachFor(yawTo(p.x, p.z), IDLE.reach + swayed, (core.open ? IDLE.openLift : IDLE.lift) + swayed * 0.4, dt, 1.4, 5);
      const wanted = away < 5 ? (p.x > home.x ? -SPEC.rail : SPEC.rail) : away > 10 ? clamp(p.x - home.x, -SPEC.rail, SPEC.rail) : b.pos.x - home.x;
      roll(wanted, SPEC.railSpeed * dt);
      if (hold > 0 || !n.player.alive || flight.on) return;
      const sweeps = wait.sweep <= 0 && away <= limit() + 1;
      const throws = wait.throw <= 0 && canThrow();
      if (sweeps && (!throws || wait.sweep <= wait.throw)) startSweep();
      else if (throws) startThrow();
    }

    function sinking(dt) {
      const { down, open } = SPEC.sink;
      reachFor(arm.turn, 6, IDLE.openLift, dt, 0, 6);
      pose.sink = clamp(b.stateT / down, 0, 1);
      pose.sink *= pose.sink;
      pose.open = clamp((b.stateT - down) / open, 0, 1);
      fitBoxes();
      if (pose.open < 1) return;
      core.open = true;
      core.radius = shut.at(-1).radius = SPEC.hit.core;
      enter("idle");
    }

    function smokeFrom(dt) {
      smoke -= dt;
      if (smoke > 0 || !stumps.length) return;
      smoke = 0.14;
      for (const { center } of stumps) {
        fx.smoke(center, { size: 1.8, life: 2.2, color: 0x141416, rise: 1.6, count: 1, alpha: 0.75 });
        if (Math.random() < 0.25) fx.sparks(center, null, 14);
      }
    }

    function showBar() {
      const label = last ? "OUT OF CONTROL" : core.open ? "SHOOT THE CORE" : b.state === "sink" ? "IT OPENS" : "SHOOT THE RED JOINTS";
      kit.showBar(`${b.title} · ${label}`, b.hp / b.maxHp, false);
    }

    const steps = { idle, back, sweep, grab, carry, throw: throwing, sink: sinking, last: lastThrow, rest: (dt) => (reachFor(arm.turn, IDLE.reach, IDLE.lift, dt, 0, 6), b.stateT > 0.6 && enter("idle")) };

    function fight(dt) {
      b.t += dt;
      immune -= dt;
      b.stateT += dt;
      if (b.state === "intro") return b.stateT >= 0 ? enter("idle") : undefined;
      watch(dt);
      if (hold > 0) hold -= dt;
      else for (const key in wait) wait[key] -= dt;
      hookWas.copy(hookAt);
      wristWas.copy(wristAt);
      const swinging = b.state === "sweep";
      steps[b.state](dt);
      place(dt);
      swinging && touch();
      mark.visible = b.state === "back" || b.state === "sweep";
      if (mark.visible) glow.opacity = 0.45 + 0.55 * Math.abs(Math.sin(b.stateT * 9));
      if (!b.alive) return;
      fly(dt);
      last || call(dt);
      sendLooking(dt);
      smokeFrom(dt);
      showBar();
    }

    function fallApart(dt) {
      collapse(dt);
      if (!b.active) return;
      place(dt);
      lies || fitBoxes();
      fly(dt);
      smokeFrom(dt);
    }

    function collapse(dt) {
      wreck += dt;
      if (pose.sink < 1) pose.sink = Math.min(1, pose.sink + dt / SPEC.sink.down);
      else if (pose.buckle < 1) {
        pose.buckle = Math.min(1, (pose.buckle ** 0.5 + dt / SPEC.wreck.buckle) ** 2);
        if (pose.buckle === 1) hitGround();
      }
      arm.turn += coasting * dt;
      coasting = coasting < 0.08 ? 0 : coasting * Math.exp(-SPEC.last.coast * dt);
      pose.swing = toward(pose.swing, 0, 3 * dt);
      reachFor(arm.turn, 6, 0.5, dt, 0, 9);
      if (wreck > bangs * 0.7 && bangs < 5) {
        bangs++;
        spot.copy(core.center);
        spot.x += (Math.random() - 0.5) * 3;
        spot.y += (Math.random() - 0.5) * 2;
        fx.explosion(spot, bangs === 5 ? 2.4 : 1.3);
        kit.play(bangs === 5 ? "explosion_big" : "explosion", spot, 1.1);
      }
      if (!lies && ((pose.buckle === 1 && arm.lift <= 0.5 && !coasting) || wreck > SPEC.wreck.gone)) lieDown();
      if (wreck > SPEC.wreck.gone && !b.alive) becomeWreck();
    }

    function hitGround() {
      for (const side of [-1, 1]) {
        spot.set(b.pos.x, home.y + 0.3, b.pos.z + side * 4);
        fx.dust(spot, null, 4);
      }
      kit.play("container_bang", b.pos, 1.8, 0.4);
      n.player.addShake(Math.max(0, 0.8 - b.pos.distanceTo(n.player.pos) / 45));
    }

    function lieDown() {
      lies = true;
      coasting = 0;
      quiet();
      model.whip(0, 0);
      place();
      fitBoxes();
      for (const strip of strips) physics.removeBox(strip);
      strips.length = 0;
      for (const { box: old } of legs.flatMap(({ struts }) => struts)) {
        physics.removeBox(old);
        boxes.splice(boxes.indexOf(old), 1);
      }
      for (const { at, wide, tall } of model.bulk()) {
        const made = box();
        made.min.set(at.x - wide, at.y - tall, at.z - wide);
        made.max.set(at.x + wide, at.y + tall, at.z + wide);
      }
      for (const made of boxes) made.noNav = false;
      crush(inWreck);
      if (inWreck(n.player.pos)) moveAside();
    }

    function inWreck({ x, y, z }) {
      const { player: room } = SPEC.wreck;
      return boxes.some(({ min, max }) => x > min.x - room && x < max.x + room && z > min.z - room && z < max.z + room && y < max.y - 0.05 && y + 1.8 > min.y);
    }

    function crush(under) {
      for (const e of [...n.enemies.list]) {
        if (e.isBoss || !under(e.pos)) continue;
        if (e.alive) e.damage(1e5, e.pos.clone(), V(0, -1, 0), "body", "blast");
        else if (e.fallen) e._writeOff();
      }
    }

    function moveAside() {
      const p = n.player;
      const free = physics.nav.nearest(p.pos.x, p.pos.z);
      if (!free) return;
      p.pos.set(free.x, physics.groundHeight(free.x, free.z, 1), free.z);
      p.vel.set(0, 0, 0);
    }

    function becomeWreck() {
      kit.unlist(b);
      last && last.thrown.removeFromParent();
      kit.remove(ring, flying, mark);
      model.scorch();
      remains = b;
      b.smoulder = smoulder;
    }

    function smoulder(dt) {
      smoke -= dt;
      if (smoke > 0) return;
      smoke = between(SPEC.wreck.smoke);
      const { center } = Math.random() < 0.7 ? core : joints[Math.floor(Math.random() * joints.length)];
      fx.smoke(center, { size: 1.2, life: 3, color: 0x141416, rise: 1.1, count: 1, alpha: 0.5 });
    }

    function quiet() {
      motor && motor.stop(0.5);
      motor = null;
    }

    function restingPose({ steeper, shift, above }) {
      const { wreck: rest } = n.level.climb;
      const { length, height } = CONTAINER;
      const at = V(length / 2, -height / 2, 0).applyQuaternion(rest.quaternion).add(rest.position);
      const [x, z] = SLFulmar.CONTAINER.along;
      const up = new ut.Quaternion().setFromAxisAngle(V(x, 0, z).cross(V(0, 1, 0)).normalize(), ut.MathUtils.degToRad(steeper));
      const position = rest.position.clone().sub(at).applyQuaternion(up).add(at);
      position.x += x * shift;
      position.y += above;
      position.z += z * shift;
      return { position, quaternion: up.multiply(rest.quaternion) };
    }

    function swingAt(speed) {
      let swing = 0;
      for (let i = 0; i < 12; i++) swing = Math.atan((speed * speed * (SLHeronModel.REACH.held + CENTRE * Math.sin(swing))) / SPEC.last.gravity);
      return swing;
    }

    function planTear(hit) {
      const { gravity, spin } = SPEC.last;
      const { x, y, z } = hit.position;
      const away = flat(x, z);
      let speed = 3.5;
      let plan = null;
      for (let i = 0; i < 24; i++) {
        const swing = swingAt(speed);
        const radius = SLHeronModel.REACH.held + CENTRE * Math.sin(swing);
        const height = b.pos.y + spin.lift - CENTRE * Math.cos(swing);
        const seconds = Math.sqrt((2 * (height - y)) / gravity);
        const far = Math.sqrt(away * away - radius * radius);
        plan = { speed, seconds, turn: yawTo(x, z) - Math.atan2(far, radius) };
        speed += (far / seconds / radius - speed) * 0.6;
      }
      return plan;
    }

    function startLast() {
      const { climb } = n.level;
      const thrown = climb.wreck.clone();
      thrown.name = "heron-thrown";
      thrown.position.set(0, -CENTRE, 0);
      thrown.rotation.set(0, 0, 0);
      const { held, dig } = pose;
      endAttacks();
      Object.assign(pose, { held, dig });
      coming = 0;
      parts.length = shut.length = 0;
      stumps.push(core);
      b.beaten = true;
      model.container.children[0].visible = false;
      model.container.add(thrown);
      const hit = restingPose(SPEC.last.hit);
      last = { climb, thrown, hit, land: restingPose(SPEC.last.land), rest: climb.wreck, plan: planTear(hit), phase: "snag", t: 0, near: 0, told: false, frays: 0 };
      motor = n.player.alive && n.audio && n.audio.loop ? n.audio.loop("relay_hum", { pos: core.center, gain: 1.6, pitch: 0.6, ref: 12, fade: 9 }) : null;
      fx.explosion(core.center, 2.2);
      fx.sparks(core.center, null, 40);
      kit.play("explosion_big", core.center, 1.1);
      n.player.addShake(Math.max(0, 0.7 - core.center.distanceTo(n.player.pos) / 40));
      enter("last");
      if (held) dig ? (last.phase = "pull") : startSpin();
    }

    function pull(dt) {
      waitForRoom(dt);
      const { pull: speed, spin: { lift } } = SPEC.last;
      arm.lift = toward(arm.lift, lift, speed * dt);
      motor && motor.setPitch(0.6 + last.t * 0.5);
      if (arm.lift < lift) return;
      comeFree();
      startSpin();
    }

    function snag(dt) {
      const { snag: how } = SPEC.last;
      waitForRoom(dt);
      const [x, z] = STACK;
      const turn = yawTo(x, z);
      const reach = Math.min(flat(x, z), SLHeronModel.REACH.max);
      arm.turn += clamp(turnBy(arm.turn, turn), -how.turn * dt, how.turn * dt);
      arm.reach = toward(arm.reach, reach, how.speed * dt);
      arm.lift = toward(arm.lift, how.lift, how.speed * dt);
      motor && motor.setPitch(0.6 + last.t * 0.5);
      if (Math.random() < dt * 14) fx.sparks(hookAt, null, 10);
      const there = Math.abs(turnBy(arm.turn, turn)) < 0.05 && Math.abs(arm.reach - reach) < 0.2 && arm.lift < how.lift + 0.2;
      if (!there && last.t < how.most) return;
      pose.held = true;
      fx.sparks(hookAt, null, 40);
      fx.dust(hookAt, null, 3);
      kit.play("container_bang", hookAt, 1.4, 0.8);
      startSpin();
    }

    function startSpin() {
      const { gather, turns } = SPEC.last.spin;
      const { plan } = last;
      const full = 2 * Math.PI;
      const from = arm.turn;
      const total = ((((plan.turn - from) % full) + full) % full) + full * turns;
      const seconds = total / plan.speed / (1 - gather / 2);
      Object.assign(last, { phase: "spin", t: 0, from, total, seconds, due: seconds });
    }

    function turned(time) {
      const { from, total, seconds, plan } = last;
      const { gather, jerk } = SPEC.last.spin;
      if (time >= seconds) return from + total + plan.speed * (time - seconds);
      const k = time / seconds;
      const smooth = (k < gather ? (k * k) / (2 * gather) : k - gather / 2) / (1 - gather / 2);
      return from + total * smooth + jerk * k * (1 - k) ** 2 * Math.sin(k * 10 * Math.PI);
    }

    function fray() {
      last.frays++;
      fx.sparks(hookAt, null, 24);
      kit.play("container_bang", hookAt, 0.7, 1.9);
    }

    function spin(dt) {
      const { spin: how } = SPEC.last;
      const { plan, seconds } = last;
      const near = waitForRoom(dt);
      if (last.t >= last.due && near) last.due += (2 * Math.PI) / plan.speed;
      const tears = last.t >= last.due;
      const time = tears ? last.due : last.t;
      const share = Math.min(1, time / seconds / how.gather);
      arm.turn = turned(time);
      arm.reach = toward(arm.reach, SLHeronModel.REACH.held, 14 * dt);
      arm.lift = toward(arm.lift, how.lift, 14 * dt);
      pose.swing = swingAt(plan.speed * share);
      motor && motor.setPitch(0.7 + 2.6 * share);
      const wanted = time < seconds ? how.frays.filter((at) => time / seconds > at).length : how.frays.length + Math.floor(((time - seconds) * plan.speed) / Math.PI);
      if (wanted > last.frays) {
        fray();
        kit.play("container_bang", b.pos, 0.9, 0.35);
      }
      model.whip(b.t, last.frays ? 0.25 : 0);
      if (Math.random() < dt * 8) fx.sparks(joints[0].center, null, 12);
      tears && tear(last.t - last.due);
    }

    function waitForRoom(dt) {
      const p = n.player;
      const { x, z } = last.rest.position;
      const near = Math.hypot(p.pos.x - x, p.pos.z - z) < SPEC.last.clear;
      last.near = near ? last.near + dt : 0;
      if (near && !last.told && last.near >= SPEC.last.tell) {
        last.told = true;
        n.hud && n.hud.radio && n.hud.radio(SPEC.last.text, 4);
      }
      return near || !p.alive;
    }

    function tear(late) {
      const { thrown, hit, plan } = last;
      place();
      const start = thrown.getWorldPosition(V());
      const turnFrom = thrown.getWorldQuaternion(new ut.Quaternion());
      const { gravity } = SPEC.last;
      const seconds = Math.sqrt((2 * (start.y - hit.position.y)) / gravity);
      const speed = hit.position.clone().sub(start).divideScalar(seconds).setY(0);
      const change = hit.quaternion.clone().multiply(turnFrom.clone().invert());
      if (change.w < 0) change.set(-change.x, -change.y, -change.z, -change.w);
      let angle = 2 * Math.acos(Math.min(1, change.w));
      const axis = V(change.x, change.y, change.z).normalize();
      if (angle < 2) angle -= 2 * Math.PI;
      Object.assign(last, { phase: "flight", t: 0, start, turnFrom, seconds, speed, axis, angle });
      cargo.visible = false;
      flying.add(thrown);
      flying.position.set(0, 0, 0);
      flying.rotation.set(0, 0, 0);
      flying.visible = true;
      pose.held = false;
      coasting = plan.speed;
      fx.sparks(hookAt, null, 40);
      kit.play("explosion", hookAt, 0.9, 1.6);
      kit.play("whiz", hookAt, 1.5, 0.4);
      fall(late);
    }

    function fall(dt) {
      last.t += dt;
      const { thrown, start, speed, seconds, axis, angle, turnFrom } = last;
      const time = Math.min(last.t, seconds);
      thrown.position.copy(start).addScaledVector(speed, time);
      thrown.position.y -= (SPEC.last.gravity * time * time) / 2;
      thrown.quaternion.setFromAxisAngle(axis, (angle * time) / seconds).multiply(turnFrom);
      if (last.t < seconds) return;
      hitCliff();
      last.phase = "drop";
      last.t -= seconds;
    }

    const topEnd = () => V(-CONTAINER.length / 2, 0, 0).applyQuaternion(last.thrown.quaternion).add(last.thrown.position);

    function hitCliff() {
      const at = topEnd();
      fx.dust(at, null, 4);
      fx.smoke(at, { size: 2.6, life: 1.8, color: 0x8f877b, rise: 0.2, count: 7 });
      fx.debris(at, { count: 30, color: 0x55514a, size: 0.34, speed: 8, spread: 3 });
      kit.play("container_bang", at, 2, 0.6);
      kit.play("explosion", at, 0.8);
      n.player.addShake(Math.max(0.2, 0.9 - at.distanceTo(n.player.pos) / 40));
    }

    function drop(dt) {
      last.t += dt;
      const { thrown, hit, land } = last;
      const { gravity } = SPEC.last;
      const seconds = Math.sqrt((2 * (hit.position.y - land.position.y)) / gravity);
      const time = Math.min(last.t, seconds);
      thrown.position.lerpVectors(hit.position, land.position, time / seconds);
      thrown.position.y = hit.position.y - (gravity * time * time) / 2;
      thrown.quaternion.slerpQuaternions(hit.quaternion, land.quaternion, time / seconds);
      if (last.t < seconds) return;
      lands();
      last.phase = "rock";
      last.t -= seconds;
    }

    function lands() {
      crush(underLast);
      const [x, z] = SLFulmar.CONTAINER.low;
      for (const side of [-1.6, 0, 1.6]) {
        spot.set(x + side * 0.67, 0.4, z - side * 0.74);
        fx.dust(spot, null, 4);
        fx.smoke(spot, { size: 3, life: 2.2, color: 0x8f877b, rise: 0.6, count: 6 });
      }
      kit.play("container_bang", spot, 2, 0.5);
      n.player.addShake(Math.max(0.2, 0.8 - spot.distanceTo(n.player.pos) / 40));
    }

    function rock(dt) {
      last.t += dt;
      const { land, rock: seconds } = SPEC.last;
      const left = 1 - Math.min(1, last.t / seconds);
      const { position, quaternion } = restingPose({ steeper: land.steeper * left * left * Math.abs(Math.cos((1 - left) * 2.5 * Math.PI)), shift: land.shift * left * left, above: 0 });
      last.thrown.position.copy(position);
      last.thrown.quaternion.copy(quaternion);
      if (left > 0) return;
      last.climb.set(true);
      flying.visible = false;
      crush(underLast);
      if (underLast(n.player.pos)) moveAside();
      kit.play("container_bang", last.thrown.position, 1, 0.45);
      die();
    }

    const underLast = ({ x, y, z }, margin = SPEC.last.beside) => y < SLFulmar.CONTAINER.highTop && last.climb.over(x, z, margin);

    function keepOut(dt) {
      const p = n.player;
      if (!p.alive || !underLast(p.pos, SPEC.last.aside)) return;
      const { x, y, z } = p.pos;
      const { low, along: [ax, az], length, width } = SLFulmar.CONTAINER;
      const { aside, push } = SPEC.last;
      const run = clamp((x - low[0]) * ax + (z - low[1]) * az, -aside, length + aside);
      const across = (z - low[1]) * ax - (x - low[0]) * az;
      const [far, wide] = [aside + 0.05, width / 2 + aside + 0.05];
      let best = null;
      for (const [toRun, toAcross] of [[-far, across], [run, wide], [run, -wide], [-far, wide], [-far, -wide]]) {
        const at = V(low[0] + ax * toRun - az * toAcross, y, low[1] + az * toRun + ax * toAcross);
        const away = Math.hypot(at.x - x, at.z - z);
        if (physics.nav.isWalkable(at.x, at.z) && (!best || away < best.away)) best = { at, away };
      }
      if (!best) return;
      const share = Math.min(1, (push * dt) / best.away);
      p.pos.x += (best.at.x - x) * share;
      p.pos.z += (best.at.z - z) * share;
    }

    const phases = { snag, pull, spin, flight: fall, drop, rock };

    function lastThrow(dt) {
      if (last.phase === "snag" || last.phase === "pull" || last.phase === "spin") last.t += dt;
      else {
        keepOut(dt);
        collapse(dt);
        lies || fitBoxes();
        lies || model.whip(b.t, Math.max(0.05, 1.4 - wreck));
      }
      phases[last.phase](dt);
    }

    const canOpenTheWay = () => spec.lastThrow !== false && !!n.level.climb && !n.level.climb.object.visible;

    function die() {
      letGo();
      coming = 0;
      stumps.includes(core) || stumps.push(core);
      kit.finishDeath(b);
    }

    function loseJoint(joint) {
      const { center, i } = joint;
      joint.hp = 0;
      const at = parts.indexOf(joint);
      parts.splice(at, 1);
      shut.splice(at, 1);
      stumps.push(joint);
      model.loseJoint(i);
      for (const spread of [[0, 1, 0], [1, 0.2, 0], [-1, 0.2, 0], [0, 0.2, 1]]) fx.sparks(center, spot.set(...spread), 40);
      fx.smoke(center, { size: 3.2, life: 2.4, color: 0x141416, rise: 1, count: 8, alpha: 0.8 });
      fx.debris(center, { count: 18, color: 0xa3120c, size: 0.2, speed: 8, spread: 2 });
      kit.play("explosion", center, 1);
      if (stumps.length < joints.length) return void (b.state === "grab" && !pose.held && startThrow());
      letGo();
      kit.play("container_bang", b.pos, 1.5, 0.5);
      enter("sink");
    }

    function damage(amount, point, dir, name) {
      if (!b.alive || last || isClosed()) return false;
      const part = parts.find((p) => p.part === name) || parts[0];
      if (!part.open) return false;
      if (part === core) b.hp = Math.max(0, b.hp - amount);
      else {
        const taken = Math.min(part.hp, amount);
        part.hp -= taken;
        b.hp -= taken;
      }
      n.events.emit("enemy:hit", { enemy: b, point, part: "body" });
      if (part !== core && part.hp <= 0) loseJoint(part);
      if (b.hp > 0) return false;
      if (canOpenTheWay()) {
        startLast();
        return true;
      }
      die();
      return true;
    }

    const forget = [n.events.on("impact", onImpact), n.events.on("player:dead", quiet)];

    b.stateT = -1.5;
    Object.assign(b, {
      boxes,
      wait,
      hookAt,
      covered,
      throwAt,
      arm,
      moveTo,
      sinkTo,
      damage,
      hitParts: () => (isClosed() ? shut : parts),
      stun() {
        if (immune > 0) return false;
        hold = SPEC.stun.pause;
        immune = SPEC.stun.immune;
        return true;
      },
      _update: (dt) => b.active && (b.alive ? fight(dt) : fallApart(dt)),
      _deactivate() {
        b.active = b.alive = false;
        b.smoulder = null;
        quiet();
        if (remains === b) remains = null;
        forget.forEach((off) => off());
        last && last.thrown.removeFromParent();
        kit.remove(b.group, ring, flying, mark);
        ring.geometry.dispose();
        marks.forEach((shape) => shape.dispose());
        glow.dispose();
        model.dispose();
        for (const box of [...boxes, ...strips]) physics.removeBox(box);
        kit.unlist(b);
      },
    });
    place();
    fitBoxes();
    return b;
  }

  SLBosses.register("heron", make);

  return { SPEC };
})();
