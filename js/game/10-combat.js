function xE(n) {
  let e = n.camera,
    t = () => (n.render && n.render.post) || i,
    i = {},
    s = zi.eye,
    o = Nt.standHeight,
    r = 0,
    a = 0,
    l = !0,
    c = 0,
    u = 0,
    f = 0,
    h = 0,
    p = 0,
    d = 0,
    m = 0,
    x = { x: 0, v: 0 },
    v = 0,
    y = 0,
    b = 0,
    g = 0,
    E = 0,
    M = 0,
    _ = 0,
    T = 99,
    w = 0,
    S = 0,
    R = 0,
    z = zi.fov,
    I = 0,
    L = "concrete",
    U = new K(),
    k = new _0(0, 0, 0, "YXZ"),
    C = new K(),
    A = {
      pos: new K(),
      eye: new K(),
      hitPos: new K(),
      lean: 0,
      leanReach: 0,
      vel: new K(),
      forward: new K(0, 0, -1),
      yaw: 0,
      pitch: 0,
      health: 100,
      maxHealth: 100,
      alive: !0,
      onGround: !0,
      sprinting: !1,
      crouching: !1,
      ads: 0,
      speed: 0,
      enabled: !0,
      invulnerable: !1,
      baseFov: zi.fov,
      hurtPulse: 0,
      lookScale: 1,
      lastSafe: C,
      tuning: Nt,
      reset(J) {
        let G = J || (n.level && n.level.playerStart) || { pos: new K(), yaw: 0 };
        (A.pos.copy(G.pos),
          (A.yaw = G.yaw || 0),
          (A.pitch = 0),
          A.vel.set(0, 0, 0),
          (A.health = A.maxHealth),
          (A.alive = !0),
          (A.onGround = !0),
          (A.sprinting = !1),
          (A.crouching = !1),
          (A.invulnerable = !1),
          (A.speed = 0),
          (s = zi.eye),
          (o = Nt.standHeight),
          (r = 0),
          (a = 0),
          (l = !0),
          (c = 0),
          (u = 0),
          (f = 0),
          (h = 0),
          (p = d = 0),
          (m = 0),
          (x.x = x.v = 0),
          (v = y = b = g = 0),
          (E = 0),
          (M = 0),
          (T = 99),
          (w = 0),
          (S = 0),
          (R = 0),
          (A.hurtPulse = 0),
          (A.lean = 0),
          (A.leanReach = 0),
          (A.carry = !1),
          A.hitPos.copy(A.pos),
          C.copy(A.pos));
        let te = t();
        ((te.damage = 0), (te.lowHealth = 0), (te.ads = 0), Q(0));
      },
      damage(J, G, src) {
        !A.alive ||
          A.invulnerable ||
          !(J > 0) ||
          ((A.health = Math.max(0, A.health - J)),
          (T = 0),
          (w = Math.min(1, w + 0.35 + J / 40)),
          A.addShake(0.22 + J / 70),
          n.events.emit("player:hit", { amount: J, fromPos: G, src: src || "other" }),
          A.health <= 0 && ((A.alive = !1), (R = 0), (A.sprinting = !1), n.events.emit("player:dead", { src })));
      },
      heal(J) {
        A.alive && (A.health = Math.min(A.maxHealth, A.health + J));
      },
      addRecoil(J = 0, G = 0) {
        let te = Nt.recoilKeep;
        ((A.pitch = Hn(A.pitch + J * te, -Nt.pitchLimit, Nt.pitchLimit)),
          (A.yaw += G * te),
          (v += J * (1 - te)),
          (y += G * (1 - te)),
          (v = Hn(v, -0.3, 0.3)),
          (y = Hn(y, -0.2, 0.2)),
          (E = Nt.recoilHold));
      },
      addShake(J = 0.3) {
        M = Math.min(1, M + J);
      },
      setFov(J) {
        A.baseFov = Hn(+J || zi.fov, 55, 100);
      },
      update: N,
    };
  n.events.on("explosion", (J) => {
    if (!J || !J.pos) return;
    let G = A.eye.distanceTo(J.pos),
      te = J.size || 1,
      oe = Is(1 - G / (14 + te * 10)) * (0.35 + 0.35 * te);
    oe > 0.01 && A.addShake(oe);
  });
  function F() {
    let J = n.physics && n.physics.boxes;
    if (!J) return !0;
    let G = zi.radius * 0.9,
      te = A.pos.y + Nt.crouchHeight - 0.05,
      oe = A.pos.y + Nt.standHeight;
    for (let ee = 0; ee < J.length; ee++) {
      let le = J[ee];
      if (
        !le.bulletOnly &&
        !(A.pos.x + G < le.min.x || A.pos.x - G > le.max.x || A.pos.z + G < le.min.z || A.pos.z - G > le.max.z) &&
        le.min.y < oe &&
        le.max.y > te
      )
        return !1;
    }
    return !0;
  }
  function H() {
    let J = A.pos.x,
      G = A.pos.z;
    try {
      if (n.ground && n.ground.isPuddle && A.pos.y < 0.05 && n.ground.isPuddle(J, G)) return "water";
    } catch {}
    if (L && L !== "concrete") return L;
    try {
      return (n.level && n.level.groundSurfaceAt && n.level.groundSurfaceAt(J, G)) || L || "concrete";
    } catch {
      return L || "concrete";
    }
  }
  function N(J) {
    let G = n.input,
      te = n.weapon || {};
    if (
      (te.stub || typeof te.ads != "number"
        ? ((I = j0(I, A.enabled && G.ads ? 1 : 0, 14, J)), (A.ads = I))
        : (A.ads = Is(te.ads)),
      !A.alive)
    ) {
      ((R += J), Z(J), Q(J), W(J));
      return;
    }
    let oe = A.enabled;
    ((A.lookScale = aimLook()),
      oe &&
        ((A.yaw -= G.look.dx * A.lookScale),
        (A.pitch = Hn(A.pitch - G.look.dy * A.lookScale, -Nt.pitchLimit, Nt.pitchLimit)),
        (A.yaw > Math.PI * 4 || A.yaw < -Math.PI * 4) && (A.yaw = A.yaw % (Math.PI * 2))),
      oe && G.crouch ? (A.crouching = !0) : A.crouching && F() && (A.crouching = !1),
      (o = A.crouching ? Nt.crouchHeight : Nt.standHeight));
    let le = oe ? G.move.x : 0,
      xe = oe ? G.move.y : 0,
      j = le * le + xe * xe > 0.01,
      O = oe && G.sprint && xe > 0.55 && Math.abs(le) < 0.6 && !A.crouching && A.ads < 0.35 && !G.fire && !A.carry;
    A.sprinting = (O && A.onGround && A.speed > Nt.walk * 0.6) || (O && !A.onGround && A.sprinting);
    let q = Nt.walk;
    (A.crouching ? (q = Nt.crouch) : O && (q = Nt.sprint),
      (q = u0(q, Math.min(q, Nt.ads), A.ads)),
      xe < 0 && (q *= u0(1, 0.82, -xe)),
      A.carry && (q *= 0.74));
    let ue = Math.sin(A.yaw),
      de = Math.cos(A.yaw);
    U.set(le * de - xe * ue, 0, -le * ue - xe * de).multiplyScalar(q);
    let $ = A.onGround ? (j ? Nt.accelGround : Nt.decelGround) : j ? Nt.accelAir : 0.6,
      se = U.x - A.vel.x,
      fe = U.z - A.vel.z;
    !A.onGround && !j && ((se = -A.vel.x), (fe = -A.vel.z));
    let me = Math.hypot(se, fe),
      ge = $ * J;
    (me <= ge || me < 1e-6
      ? (A.onGround || j) && ((A.vel.x = U.x), (A.vel.z = U.z))
      : ((A.vel.x += (se / me) * ge), (A.vel.z += (fe / me) * ge)),
      (r = A.onGround ? Nt.coyote : Math.max(0, r - J)),
      (a = oe && G.pressed("jump") ? Nt.jumpBuffer : Math.max(0, a - J)),
      a > 0 &&
        r > 0 &&
        (!A.crouching || F()) &&
        ((A.vel.y = Pz),
        (a = 0),
        (r = 0),
        (A.onGround = !1),
        (A.crouching = !1),
        (o = Nt.standHeight),
        n.events.emit("player:jump", { pos: A.pos })),
      (A.vel.y -= Nt.gravity * J * 0.5),
      A.vel.y < -40 && (A.vel.y = -40));
    let ce = A.vel.y,
      P = n.physics.moveCapsule(A.pos, A.vel, J, zi.radius, o, l) || {};
    P.onGround || (A.vel.y -= Nt.gravity * J * 0.5);
    let D = n.physics.bounds;
    if (
      (D &&
        ((A.pos.x = Hn(A.pos.x, D.min.x + 0.4, D.max.x - 0.4)), (A.pos.z = Hn(A.pos.z, D.min.z + 0.4, D.max.z - 0.4))),
      (A.onGround = !!P.onGround),
      P.surface && (L = P.surface),
      A.onGround)
    ) {
      if (!l && c > 0.12) {
        let Y = Math.max(0, -ce, u);
        ((x.v -= Math.min(Y * Nt.landDip, 3.2)),
          Y > 7.5 && A.addShake(Math.min(0.5, (Y - 7.5) * 0.06)),
          n.events.emit("player:land", { speed: Y, surface: H(), pos: A.pos }),
          Y > 13 && A.damage((Y - 13) * 7, null, "fall"),
          (f = 0.35));
      }
      ((c = 0), (u = 0), n.physics.groundSurrounds(A.pos.x, A.pos.z, 1.2) && A.pos.y > -0.5 && C.copy(A.pos));
    } else ((c += J), (u = Math.max(u, -A.vel.y)));
    ((l = A.onGround),
      A.pos.y < n.physics.area.seaY - 2.2 &&
        (A.pos.copy(C),
        A.vel.set(0, 0, 0),
        (A.onGround = !0),
        (l = !0),
        (M = 0.6),
        (A.yaw += Math.PI),
        A.damage(12, null, "water"),
        n.events.emit("player:rescued", {})),
      (A.speed = Math.hypot(A.vel.x, A.vel.z)));
    let B = A.crouching ? Nt.stride.crouch : A.sprinting ? Nt.stride.sprint : Nt.stride.walk;
    if (A.onGround && A.speed > 0.5) {
      let Y = f;
      ((f += (A.speed * J) / B),
        Math.floor(f) > Math.floor(Y) &&
          n.events.emit("player:step", { surface: H(), sprint: A.sprinting, pos: A.pos }));
    } else A.onGround && (f = j0(f, Math.round(f), 8, J));
    let X = A.onGround
      ? Is(A.speed / Nt.walk) * (A.sprinting ? Nt.bobSprint : 1) * u0(1, Nt.bobAds, A.ads) * (A.crouching ? 0.7 : 1)
      : 0;
    ((h = j0(h, X, 9, J)), (d = -Math.cos(f * Math.PI * 2) * Nt.bobY * h), (p = Math.sin(f * Math.PI) * Nt.bobX * h));
    let re = A.vel.x * de - A.vel.z * ue;
    ((m = j0(m, (-re / Nt.sprint) * Nt.rollStrafe * u0(1, 0.4, A.ads), 8, J)),
      (T += J),
      T > Nt.regenDelay && A.health < A.maxHealth && (A.health = Math.min(A.maxHealth, A.health + Nt.regenRate * J)),
      leanStep(J, oe && !A.sprinting ? G.lean || 0 : 0, de, ue),
      Q(J),
      W(J));
  }
  function leanStep(J, want, cosY, sinY) {
    let reach = 0;
    if (want) {
      let o0 = new K(A.pos.x, A.pos.y + s - 0.05, A.pos.z),
        dir = new K(cosY * want, 0, -sinY * want),
        hit = null;
      try {
        hit = n.physics.raycast(o0, dir, LEAN_DIST + 0.3);
      } catch {}
      reach = Math.max(0, Math.min(LEAN_DIST, (hit ? hit.dist : LEAN_DIST + 0.3) - 0.3));
    }
    ((A.lean = j0(A.lean, want, 11, J)), (A.leanReach = j0(A.leanReach, reach, 14, J)));
  }
  function Z(J) {
    (A.lean && ((A.lean = j0(A.lean, 0, 11, J)), (A.leanReach = j0(A.leanReach, 0, 14, J)))),
    ((A.vel.x = j0(A.vel.x, 0, 5, J)), (A.vel.z = j0(A.vel.z, 0, 5, J)), (A.vel.y -= Nt.gravity * J));
    try {
      let G = n.physics.moveCapsule(A.pos, A.vel, J, zi.radius, 0.6, l);
      l = !!(G && G.onGround);
    } catch {}
    (A.pos.y < n.physics.area.seaY - 1 && ((A.pos.y = n.physics.area.seaY - 1), (A.vel.y = 0)),
      (A.speed = 0),
      (A.sprinting = !1),
      (h = j0(h, 0, 10, J)),
      (p *= 0.9),
      (d *= 0.9));
  }
  function Q(J) {
    let G = A.crouching ? zi.crouchEye : zi.eye,
      te = 0,
      oe = 0;
    if (A.alive) J > 0 ? (s = j0(s, G, Nt.eyeRate, J)) : (s = G);
    else {
      let se = ou(0, 0.85, R),
        fe = se * se;
      ((G = u0(zi.eye, 0.22, fe)),
        (s = j0(s, G, 18, J)),
        (te = 1.15 * fe),
        (oe = -0.25 * se + 0.12 * Math.sin(se * Math.PI)));
    }
    if (J > 0) {
      let se = -x.x * 150 - x.v * 17;
      ((x.v += se * J),
        (x.x += x.v * J),
        (x.x = Hn(x.x, -Nt.landDipMax, 0.05)),
        (E -= J),
        E <= 0 && ((v = j0(v, 0, Nt.recoilRecover, J)), (y = j0(y, 0, Nt.recoilRecover, J))),
        (b = j0(b, v, Nt.recoilApply, J)),
        (g = j0(g, y, Nt.recoilApply, J)),
        (M = Math.max(0, M - Nt.shakeDecay * J)),
        (_ += J));
    }
    let ee = Math.sin(A.yaw),
      le = Math.cos(A.yaw);
    let lat = A.lean * A.leanReach;
    (A.eye.set(A.pos.x + (p + lat) * le, A.pos.y + s + d + x.x - Math.abs(A.lean) * 0.06, A.pos.z - (p + lat) * ee),
      A.hitPos.set(A.pos.x + lat * 0.8 * le, A.pos.y, A.pos.z - lat * 0.8 * ee));
    let xe = Hn(A.pitch + b, -1.55, 1.55),
      j = A.yaw + g;
    (k.set(xe, j, 0, "YXZ"), A.forward.set(0, 0, -1).applyEuler(k));
    let zoom = A.alive ? SLScope.zoomOf(n) : 1,
      scoped = SLScope.raised(A.ads, zoom);
    let O = M * M * u0(1, 1 / zoom, scoped),
      q = _,
      ue = O * Nt.shakePitch * (Math.sin(q * 43.1) + 0.6 * Math.sin(q * 71.7 + 1.3)),
      de = O * Nt.shakeYaw * (Math.sin(q * 37.3 + 2.1) + 0.6 * Math.sin(q * 83.9)),
      $ = O * Nt.shakeRoll * (Math.sin(q * 29.7 + 0.7) + 0.5 * Math.sin(q * 61.3 + 4));
    let swell = SLShip.view(n, j, _);
    if (
      (e.position.copy(A.eye),
      e.rotation.set(xe + ue + oe + x.x * 0.12 + swell.pitch * (1 - A.ads), j + de, m + $ + te + p * 0.35 - A.lean * LEAN_ROLL + swell.roll, "YXZ"),
      !n.params || !n.params.fov)
    ) {
      let hip = A.baseFov + (A.sprinting ? Nt.fovSprint : 0),
        se = zoom > 1 ? u0(hip, SLScope.fovAt(A.baseFov, zoom), scoped) : u0(hip, Nt.fovAds, A.ads),
        aiming = A.ads > 0.02 && (zoom > 1 || A.ads < 0.98);
      ((z = J > 0 ? j0(z, se, aiming ? 30 : 7, J) : se),
        Math.abs(e.fov - z) > 0.01 && ((e.fov = z), e.updateProjectionMatrix()));
    }
  }
  function aimLook() {
    let zoom = SLScope.zoomOf(n);
    return zoom > 1 ? u0(1, SLScope.lookAt(zoom), SLScope.raised(A.ads, zoom)) : u0(1, Nt.adsLook, A.ads);
  }
  function W(J) {
    ((w = Math.max(0, w - J * 1.9)), (A.hurtPulse = w));
    let G = A.alive ? ou(0.55, 0.12, A.health / A.maxHealth) : 1;
    S = j0(S, G, 4, J);
    let te = t();
    ((te.damage = w), (te.lowHealth = S), (te.ads = A.ads * (1 - SLScope.raised(A.ads, SLScope.zoomOf(n)))));
  }
  return A;
}
function ey(n) {
  let e = { shots: 0, hits: 0, kills: 0 },
    landed = new Set();
  function closedPart({ enemy, part }) {
    return !!enemy.hitParts && part === "shield";
  }
  function hitClosedPart({ enemy, point, normal, dist }, dir, more) {
    enemy.damage(0, point, dir, "shield", more.sparks);
    let impact = { point, normal: normal || dir.clone().negate(), dist, surface: "enemy", enemy, part: "shield", dir, from: "player", killed: !1, ...more };
    n.events.emit("impact", impact);
    return impact;
  }
  function hitEnemy(c, s, { damage: o, weak: wk, throughShield, shot } = {}) {
    let side = SLVariants.shieldHit(c.enemy, s);
    if (side === "block" && !throughShield) {
      SLVariants.blocked(c.enemy, c.point, s, o, shot);
      return {
        blocked: !0,
        killed: !1,
        dealt: 0,
        impact: { point: c.point, dist: c.dist, surface: "metal", enemy: null, dir: s, from: "player", shield: !0 },
      };
    }
    let sparks = shot && shot.def && shot.def.hitSparks;
    if (closedPart(c)) return { blocked: !0, killed: !1, dealt: 0, impact: hitClosedPart(c, s, { sparks }) };
    shot ? landed.has(shot.id) || (landed.add(shot.id), e.hits++) : e.hits++;
    let u = c.part === "weak" ? wk || 2.2 : side === "back" ? SLVariants.SPEC.shield.backMul : 1,
      sn = SLStealth.sneakMul(c.enemy),
      hpBefore = c.enemy.hp,
      f = c.enemy.damage(o * u * sn, c.point, s, c.part, sparks, throughShield ? { pierce: !0 } : void 0) === !0,
      dealt = Math.max(0, hpBefore - Math.max(0, c.enemy.hp)),
      part = c.part === "weak" && c.enemy.blunted ? "body" : c.part,
      h = {
        point: c.point,
        normal: c.normal || s.clone().negate(),
        dist: c.dist,
        surface: "enemy",
        enemy: c.enemy,
        part,
        dir: s,
        from: "player",
        killed: f,
        sparks,
      };
    n.events.emit("impact", h);
    n.events.emit("player:hitEnemy", {
      enemy: c.enemy,
      part,
      killed: f,
      weak: part === "weak",
      dist: c.dist,
      damage: dealt,
      shot: shot && { id: shot.id, gun: shot.gun, ads: shot.ads },
    });
    return { blocked: !1, killed: f, dealt, impact: h };
  }
  return (
    n.events.on("enemy:killed", () => {
      e.kills++;
    }),
    {
      stats: e,
      hitEnemy,
      reset() {
        e.shots = e.hits = e.kills = 0;
        landed.clear();
      },
      playerShot(i, s, { damage: o = 28, range: r = 300, impulse: a = 1, falloff: fo = null, weak: wk = 2.2 } = {}) {
        e.shots++;
        let l = n.physics.raycast(i, s, r),
          c = n.enemies.raycast(i, s, l ? l.dist : r),
          mh = SLVariants.mineHit(i, s, c ? c.dist : l ? l.dist : r);
        if (mh) return SLVariants.shootMine(mh, s);
        c && fo && c.dist > fo[0] && (o *= Math.max(fo[2], 1 - ((1 - fo[2]) * (c.dist - fo[0])) / (fo[1] - fo[0])));
        if (c) return hitEnemy(c, s, { damage: o, weak: wk }).impact;
        if (l) {
          let u = {
            point: l.point,
            normal: l.normal,
            dist: l.dist,
            surface: l.surface,
            enemy: null,
            dir: s,
            from: "player",
            box: l.box,
          };
          return (n.events.emit("impact", u), u);
        }
        return null;
      },
      playerMelee(i, s, { damage: o = 75, range: r = 2.3, arc: ar = 0.85 } = {}) {
        let fl = Math.hypot(s.x, s.z) || 1,
          fx = s.x / fl,
          fz = s.z / fl,
          best = null,
          bs = -1 / 0;
        for (let l of n.enemies.list) {
          if (!l.alive) continue;
          if (l.hitParts) {
            let p = n.enemies.nearestPart(l, i, r, s, Math.cos(ar));
            if (!p) continue;
            let dx = p.point.x - i.x,
              dz = p.point.z - i.z,
              d = Math.hypot(dx, dz),
              sc = (d > 1e-3 ? (dx * fx + dz * fz) / d : 1) * 2 - p.dist;
            sc > bs && ((bs = sc), (best = { e: l, d: p.dist, dx, dz, tp: p.point, part: p.part }));
            continue;
          }
          let rad = l.isBoss ? 1.7 : l.type === "hound" ? 0.65 : 0.45,
            dx = l.pos.x - i.x,
            dz = l.pos.z - i.z,
            d = Math.hypot(dx, dz),
            ay = l.pos.y + (l.type === "gull" ? 0 : l.isBoss ? 1 : (l.hitY ?? 0.55));
          if (d - rad > r || ay < i.y - 2 || ay > i.y + 0.9) continue;
          let dot = d > 1e-3 ? (dx * fx + dz * fz) / d : 1;
          if (dot < Math.cos(ar) && d > rad + 0.2) continue;
          let tp = new K(l.pos.x, ay, l.pos.z);
          if (!n.physics.lineOfSight(i, tp)) continue;
          let sc = dot * 2 - d;
          sc > bs && ((bs = sc), (best = { e: l, d, dx, dz, tp }));
        }
        if (!best) return null;
        let l = best.e,
          part = best.part || "body",
          dir = new K(best.dx, 0, best.dz),
          bk = !1;
        if ((dir.lengthSq() < 1e-6 ? dir.set(fx, 0, fz) : dir.normalize(), SLKinds[l.type]?.ground && !l.isBoss && l.mode !== "engage" && l.fwd)) {
          let px = -dir.x,
            pz = -dir.z;
          bk = l.fwd.x * px + l.fwd.z * pz < -0.25;
        }
        if (!bk && SLVariants.shieldHit(l, dir) === "block") return (SLVariants.blocked(l, best.tp, dir, o), { point: best.tp, dist: best.d, enemy: null, dir, melee: !0, blocked: !0 });
        if (closedPart({ enemy: l, part })) return { ...hitClosedPart({ enemy: l, point: best.tp, dist: best.d }, dir, { melee: !0 }), blocked: !0 };
        let dm = bk ? Math.max(o, l.hp + 1) : o,
          f = l.damage(dm, best.tp, dir, part, void 0, { melee: o, behind: bk }) === !0,
          h = {
            point: best.tp,
            normal: dir.clone().negate(),
            dist: best.d,
            surface: "enemy",
            enemy: l,
            part,
            dir,
            from: "player",
            melee: !0,
            killed: f,
          };
        return (
          n.events.emit("impact", h),
          n.events.emit("player:hitEnemy", { enemy: l, part, killed: f, weak: !1, melee: !0, takedown: bk && f }),
          { ...h, takedown: bk && f }
        );
      },
      enemyShot(i, s, { damage: o = 6, range: r = 200, src: sr = "enemy" } = {}) {
        let a = n.physics.raycast(i, s, r),
          l = a ? a.dist : r,
          c = n.player;
        if (c && c.alive) {
          let hp = c.hitPos || c.pos,
            u = a5.set(hp.x, c.pos.y + 1, hp.z);
          let f = u.sub(i).dot(s);
          if (f > 0 && f < l) {
            v1.copy(i).addScaledVector(s, f);
            let h = Math.abs(v1.y - (c.pos.y + 0.95));
            if (Math.hypot(v1.x - hp.x, v1.z - hp.z) < 0.38 && h < 0.95) return (c.damage(o, i, sr), !0);
          }
        }
        return (
          a &&
            n.events.emit("impact", {
              point: a.point,
              normal: a.normal,
              dist: a.dist,
              surface: a.surface,
              enemy: null,
              dir: s,
              from: "enemy",
              box: a.box,
            }),
          !1
        );
      },
      explode(i, s = 5, o = 80, r = "player", direct = null) {
        let hits = [];
        for (let l of n.enemies.list) {
          if (!l.alive || (r === "boss" && l.isBoss)) continue;
          if (l.hitParts) {
            let p = n.enemies.nearestPart(l, i, s);
            p && p.dist < s && (l.damage(o * (1 - p.dist / s), p.point, p.normal.clone().negate(), p.part), p.open && hits.push({ enemy: l, killed: !l.alive || !!l.beaten, part: p.part }));
            continue;
          }
          if (l === direct) {
            l.damage(o, l.pos, v1.copy(l.pos).sub(i).normalize(), "direct", "blast");
            hits.push({ enemy: l, killed: !l.alive });
            continue;
          }
          let c = l.pos.distanceTo(i);
          c < s &&
            n.physics.lineOfSight(i, a5.copy(l.pos).setY(l.pos.y + 0.5)) &&
            (l.damage(o * (1 - c / s), l.pos, v1.copy(l.pos).sub(i).normalize(), "body", "blast"), hits.push({ enemy: l, killed: !l.alive }));
        }
        let a = n.player;
        if (a && a.alive) {
          let l = a5
            .copy(a.pos)
            .setY(a.pos.y + 1)
            .distanceTo(i);
          l < s &&
            n.physics.lineOfSight(i, a5.copy(a.pos).setY(a.pos.y + 1)) &&
            a.damage(o * 0.5 * (1 - l / s), i, r === "enemy" ? "gull" : r === "boss" ? "boss" : r === "frag" ? "frag" : "explosion");
        }
        r === "explosive" && (e.blasts = (e.blasts || 0) + 1);
        return hits;
      },
    }
  );
}
var a5 = new K(),
  v1 = new K(),
  LEAN_DIST = 0.42,
  LEAN_ROLL = 0.17;
var vE = {
    barrel: { hp: 50, fuse: 1.6, size: 1.9, radius: 6.5, damage: 170, chain: 5.2 },
    gas_cylinders: { hp: 70, fuse: 1.1, size: 2.3, radius: 7.5, damage: 210, chain: 6 },
  },
  Dz = [
    [-12, 6.5],
    [-5, 1.5],
    [9, 7],
    [13, 13],
    [-14, 13],
    [1, 20],
    [11, 21],
    [-20, 19],
    [19, 9],
    [21, -6],
    [24, 11],
    [-21, -5],
    [0, -14.5],
    [-11, -21],
    [9, -24.5],
  ],
  xh = K;
function yE(n) {
  let e = new At();
  ((e.name = "explosives"), n.scene.add(e));
  let t = [],
    i = new Map(),
    s = n.rng && n.rng.fork ? n.rng.fork() : Math.random,
    o = new B0(),
    r = new B0(),
    a = new xh(),
    l = new xh(),
    c = new xh(0, 1, 0);
  function u(v) {
    let y = null;
    try {
      y = n.props.build(v.name, { ...(v.opts || {}), ...(v.name === "barrel" ? { color: "red" } : {}) });
    } catch (M) {
      return (console.warn("[explosives] build failed: " + M), null);
    }
    (y.position.set(v.x, v.y || 0, v.z), (y.rotation.y = v.yaw || 0), e.add(y), y.updateMatrixWorld(!0), o.makeEmpty());
    let b = y.userData.colliders || [];
    for (let M of b) (r.min.fromArray(M.min), r.max.fromArray(M.max), r.applyMatrix4(y.matrixWorld), o.union(r));
    if (o.isEmpty()) {
      let M = y.userData.size || [0.6, 0.9, 0.6];
      (o.min.set(v.x - M[0] / 2, v.y || 0, v.z - M[2] / 2),
        o.max.set(v.x + M[0] / 2, (v.y || 0) + M[1], v.z + M[2] / 2));
    }
    let g = vE[v.name] || vE.barrel,
      E = {
        def: v,
        obj: y,
        inst: null,
        kind: v.name,
        spec: g,
        min: o.min.clone(),
        max: o.max.clone(),
        pos: o.getCenter(new xh()),
        hp: g.hp,
        fuse: -1,
        alive: !0,
        box: null,
        leak: new xh(),
        leakDir: new xh(0, 1, 0),
        tick: 0,
      };
    return (t.push(E), f(E), E);
  }
  function f(v) {
    v.box || ((v.box = n.physics.addBox(v.min, v.max, { surface: "metal", tag: "explosive" })), i.set(v.box, v));
  }
  for (let v of (n.level && n.level.explosives) || []) u(v);
  try {
    let v = n.physics.nav,
      y = n.level && n.level.playerStart && n.level.playerStart.pos,
      b = (M, _) =>
        v.isWalkable(M, _) &&
        v.isWalkable(M + 0.3, _) &&
        v.isWalkable(M - 0.3, _) &&
        v.isWalkable(M, _ + 0.3) &&
        v.isWalkable(M, _ - 0.3),
      g = (M, _) =>
        M < 28 &&
        M > -37 &&
        Math.abs(_) < 27 &&
        (!v.isWalkable(M + 0.6, _) ||
          !v.isWalkable(M - 0.6, _) ||
          !v.isWalkable(M, _ + 0.6) ||
          !v.isWalkable(M, _ - 0.6)),
      E = 0;
    for (let [M, _] of (n.level && n.level.barrelSpots) || Dz) {
      let T = null,
        w = 1e9;
      for (let I = -3; I <= 3; I += 0.5)
        for (let L = -3; L <= 3; L += 0.5) {
          let U = M + L,
            k = _ + I,
            C = L * L + I * I;
          if (C >= w || !b(U, k) || !g(U, k) || (y && Math.hypot(U - y.x, k - y.z) < 7)) continue;
          let A = !1;
          for (let F of t)
            if (Math.hypot(F.pos.x - U, F.pos.z - k) < 1.1) {
              A = !0;
              break;
            }
          for (let F of (n.level && n.level.objectives) || [])
            F.pos && Math.hypot(F.pos.x - U, F.pos.z - k) < 2.2 && (A = !0);
          A || ((T = [U, k]), (w = C));
        }
      if (!T) continue;
      let [S, R] = T;
      v.isWalkable(S + 0.6, R)
        ? v.isWalkable(S - 0.6, R)
          ? v.isWalkable(S, R + 0.6)
            ? (R -= 0.2)
            : (R += 0.2)
          : (S -= 0.2)
        : (S += 0.2);
      let z =
        n.level &&
        n.level.interiorBoxes &&
        n.level.interiorBoxes[0] &&
        S > n.level.interiorBoxes[0].min.x &&
        S < n.level.interiorBoxes[0].max.x &&
        R > n.level.interiorBoxes[0].min.z &&
        R < n.level.interiorBoxes[0].max.z
          ? 0.03
          : 0;
      (u({ name: "barrel", x: S, y: z, z: R, yaw: s() * 6.28, opts: { seed: 100 + (E % 2) } }), E++);
    }
  } catch (v) {
    console.warn("[explosives] extra barrels skipped: " + ((v && v.message) || v));
  }
  let h = new Je().makeScale(0, 0, 0);
  try {
    let v = new Map();
    for (let y of t) {
      if ((y.obj.updateMatrixWorld(!0), y.kind !== "barrel")) {
        let b = ig(y.obj);
        (e.remove(y.obj), e.add(b), (y.obj = b));
        continue;
      }
      ((y.inst = []),
        y.obj.traverse((b) => {
          if (!b.isMesh || Array.isArray(b.material)) return;
          let g = b.geometry.uuid + "|" + b.material.uuid,
            E = v.get(g);
          (E ||
            v.set(g, (E = { geo: b.geometry, mat: b.material, cast: b.castShadow, recv: b.receiveShadow, list: [] })),
            E.list.push({ it: y, m: b.matrixWorld.clone() }));
        }),
        e.remove(y.obj));
    }
    for (let y of v.values()) {
      let b = new Wo(y.geo, y.mat, y.list.length);
      ((b.castShadow = y.cast),
        (b.receiveShadow = y.recv),
        (b.frustumCulled = !1),
        y.list.forEach((g, E) => {
          (b.setMatrixAt(E, g.m), g.it.inst.push({ im: b, i: E, m: g.m }));
        }),
        (b.instanceMatrix.needsUpdate = !0),
        e.add(b));
    }
  } catch (v) {
    console.error("[explosives] instancing failed, barrels stay as plain meshes: " + ((v && v.stack) || v));
    for (let y of t) y.inst && ((y.inst = null), y.obj.parent || e.add(y.obj));
  }
  function p(v, y) {
    if (!v.inst) {
      v.obj.visible = y;
      return;
    }
    for (let b of v.inst) (b.im.setMatrixAt(b.i, y ? b.m : h), (b.im.instanceMatrix.needsUpdate = !0));
  }
  function d(v, y, b, g) {
    if (v.alive) {
      if (((v.hp -= y), v.hp <= 0)) {
        v.fuse = v.fuse < 0 ? 0.06 : Math.min(v.fuse, 0.06);
        return;
      }
      v.fuse < 0 &&
        ((v.fuse = v.spec.fuse),
        b
          ? (v.leak.copy(b), v.leakDir.set(b.x - v.pos.x, 0.35, b.z - v.pos.z).normalize())
          : (v.leak.copy(v.pos), (v.leak.y = v.max.y), v.leakDir.copy(c)),
        n.events.emit("explosive:lit", { pos: v.pos, kind: v.kind }));
    }
  }
  let listeners = [
    n.events.on("impact", (v) => {
    let y = v && v.box && i.get(v.box);
    y && d(y, v.damage ?? (v.from === "player" ? (n.weapon && n.weapon.damage) || 26 : 9), v.point, v.dir);
  }),
    n.events.on("explosion", (v) => {
      if (!v || !v.pos) return;
      let y = 2.2 + (v.size || 1) * 1.6;
      for (let b of t) {
        if (!b.alive) continue;
        let g = b.pos.distanceTo(v.pos);
        if (g > y || g < 0.05) continue;
        let E = 0.14 + s() * 0.3 + g * 0.03;
        b.fuse = b.fuse < 0 ? E : Math.min(b.fuse, E);
      }
    }),
  ];
  function m(v) {
    ((v.alive = !1), (v.fuse = -1), p(v, !1), v.box && (n.physics.removeBox(v.box), i.delete(v.box), (v.box = null)));
    let y = v.spec;
    l.copy(v.pos);
    try {
      n.fx.explosion(l, y.size);
    } catch (g) {
      console.error("[explosives] fx.explosion threw", g);
    }
    try {
      n.fx.debris(l, { count: 14, color: v.kind === "barrel" ? 3804938 : 3159098, size: 0.09, speed: 9, spread: 1.4 });
    } catch {}
    try {
      n.combat.explode(l, y.radius, y.damage, "explosive");
    } catch (g) {
      console.error("[explosives] combat.explode threw", g);
    }
    let b = n.player;
    if (b && b.addShake) {
      let g = Math.max(0, 1 - b.pos.distanceTo(l) / 28);
      g > 0 && b.addShake(0.15 + 0.9 * g * g);
    }
    try {
      n.enemies.alert && n.enemies.alert(l, 60);
    } catch {}
    n.events.emit("explosive:blast", { pos: l, kind: v.kind });
  }
  return {
    items: t,
    root: e,
    dispose() {
      listeners.forEach((off) => off());
      SLAreas.dispose(e);
    },
    count() {
      let v = 0;
      for (let y of t) y.alive && v++;
      return v;
    },
    reset() {
      for (let v of t) ((v.alive = !0), (v.hp = v.spec.hp), (v.fuse = -1), p(v, !0), f(v));
      n.events.emit("explosive:reset", {});
    },
    debugBlast(v = 0, y = !0) {
      let b = t.filter((E) => E.alive),
        g = b[v % Math.max(1, b.length)];
      return (g && (y ? m(g) : d(g, 1, null, null)), g ? g.pos.clone() : null);
    },
    update(v) {
      for (let y = 0; y < t.length; y++) {
        let b = t[y];
        if (!(!b.alive || b.fuse < 0)) {
          if (((b.fuse -= v), b.fuse <= 0)) {
            m(b);
            continue;
          }
          if (((b.tick -= v), b.tick <= 0)) {
            b.tick = 0.07;
            try {
              (n.fx.sparks(b.leak, b.leakDir, 3),
                n.fx.smoke(b.leak, {
                  size: 0.3,
                  life: 0.9,
                  rise: 1.4,
                  count: 1,
                  color: 1381653,
                  vel: a.copy(b.leakDir).multiplyScalar(1.5),
                }),
                n.render && n.render.lightPool && n.render.lightPool.flash(b.leak, 16742944, 5, 4, 0.09));
            } catch {}
          }
        }
      }
    },
  };
}
var Zy = {};
ar(Zy, { create: () => I5, showcase: () => BD });
var Qo = {
  model: [8, 8, 440, 112],
  p_model: [456, 8, 300, 112],
  rack: [764, 8, 420, 150],
  p_rack: [1192, 8, 340, 120],
  qr: [1540, 8, 150, 150],
  cart: [1698, 8, 230, 150],
  warn: [8, 166, 640, 170],
  optic: [656, 166, 420, 84],
  light: [1084, 166, 420, 84],
  p_name: [1512, 166, 340, 78],
  p_cal: [656, 258, 340, 50],
  p_sn: [1004, 258, 340, 50],
  sn: [1352, 258, 400, 50],
  proof: [1760, 258, 200, 60],
  maker: [8, 344, 880, 56],
  cal: [896, 344, 880, 56],
  prop: [8, 408, 1100, 56],
  p_maker: [1116, 408, 880, 56],
  p_prop: [8, 472, 900, 56],
  safe: [916, 472, 96, 60],
  semi: [1020, 472, 96, 60],
  auto: [1124, 472, 96, 60],
  dots: [1228, 472, 96, 60],
  nm: [1332, 472, 660, 50],
  tag: [8, 610, 560, 200],
  arrow: [580, 610, 120, 60],
  index: [710, 610, 60, 60],
};
for (let n = 0; n < 20; n++) Qo["r" + (2 + n * 2)] = [8 + n * 100, 540, 92, 60];
var y1 = 2048,
  b1 = 1024;

