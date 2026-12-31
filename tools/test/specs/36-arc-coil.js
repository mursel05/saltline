const assert = require("assert/strict");
const { openGame } = require("../harness");

function installYard() {
  const G = __G;
  const V = G.THREE.Vector3;
  const P = G.player;
  const pinned = [];
  const loops = [];
  G.audio.loop = (name, opts) => {
    const loop = { name, opts, alive: !0, setPos() {}, setGain() {}, setPitch() {}, stop: () => (loop.alive = !1) };
    loops.push(loop);
    return loop;
  };
  const Y = {
    loops,
    spot: null,
    begin() {
      SLCampaign.state.op = "first-light";
      G.game.start({ skipIntro: !0, mode: "mission" });
      SLStealth.settle();
      T.sim(5, 1 / 60);
      T.god();
      Y.clear();
    },
    clear() {
      pinned.splice(0).forEach(([e, update]) => (e._update = update));
      G.enemies.clear();
      SLVariants.reset();
    },
    findSpot() {
      let best = null;
      for (let x = -36; x <= 28; x++)
        for (let z = -28; z <= 28; z++) {
          if (!G.physics.nav.isWalkable(x, z) || G.physics.groundHeight(x, z, 0.8) > 0.3) continue;
          const eye = new V(x, 1.6, z);
          for (let a = 0; a < 32 && !(best && best.clear === 9); a++) {
            const yaw = (a / 32) * Math.PI * 2;
            let clear = 0;
            for (let o = -4; o <= 4; o++) {
              const d = new V(-Math.sin(yaw + o * 0.12), 0, -Math.cos(yaw + o * 0.12));
              [1.6, 0.5].every((y) => !G.physics.raycast(eye.clone().setY(y), d, 10.5)) && clear++;
            }
            (!best || clear > best.clear) && (best = { x, z, yaw, clear });
          }
        }
      return (Y.spot = best);
    },
    stand() {
      T.tp(Y.spot.x, Y.spot.z);
      P.vel.set(0, 0, 0);
      P.yaw = Y.spot.yaw;
      P.pitch = 0;
      T.sim(1, 1 / 60);
    },
    at(ahead, right = 0, y = 0) {
      const s = Math.sin(Y.spot.yaw);
      const c = Math.cos(Y.spot.yaw);
      return new V(Y.spot.x - s * ahead + c * right, y, Y.spot.z - c * ahead - s * right);
    },
    pin(type, ahead, right = 0, opts = {}) {
      const e = G.enemies.spawn(type, Y.at(ahead, right, opts.hover || 0), { state: "alert", yaw: Y.spot.yaw, ...opts });
      e.hp = 1e6;
      pinned.push([e, e._update]);
      e._update = () => {};
      return e;
    },
    centre: (e) => e.pos.clone().setY(e.pos.y + (e.hitY ?? (e.type === "hound" ? 0.6 : 0))),
    aim(point, turn = 0) {
      const d = point.clone().sub(P.eye);
      P.yaw = Math.atan2(-d.x, -d.z) + turn;
      P.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    },
    hold(on) {
      const ev = new MouseEvent(on ? "mousedown" : "mouseup", { button: 0, bubbles: !0 });
      on ? G.renderer.domElement.dispatchEvent(ev) : dispatchEvent(ev);
    },
    arm() {
      Y.hold(!1);
      SLArsenal.equip(G, "ac2", "pac4");
      G.weapon.equip("rifle");
      T.sim(90, 1 / 60);
    },
    burn(steps, dt, point, each = () => {}, turn = 0) {
      Y.hold(!0);
      for (let i = 0; i < steps; i++) {
        point && Y.aim(typeof point === "function" ? point() : point, turn);
        T.sim(1, dt);
        if (each(i + 1) === !1) break;
      }
      Y.hold(!1);
    },
    lines: () => {
      const root = G.scene.getObjectByName("arc-coil");
      return root ? root.children.filter((o) => o.visible).length : -1;
    },
    humming: () => loops.filter((l) => l.alive && l.name === "relay_hum" && !l.opts.pos).length,
    key(code, key) {
      dispatchEvent(new KeyboardEvent("keydown", { code, key }));
      T.sim(2, 1 / 60);
      dispatchEvent(new KeyboardEvent("keyup", { code, key }));
    },
  };
  window.Y = Y;
}

async function damage(page, notes) {
  const burn = await page.evaluate(() => {
    const w = __G.weapon;
    Y.clear();
    Y.stand();
    Y.arm();
    const h = Y.pin("hound", 6);
    const hp = h.hp;
    const out = {};
    let first = 0;
    Y.burn(360, 1 / 60, Y.centre(h), (i) => {
      first ||= w.ammo < 30 ? i : 0;
      i === 120 && (out.perSecond = (hp - h.hp) / 2);
      !out.empty && w.ammo === 0 && (out.empty = i);
      if (out.empty && !out.back && w.ammo > 0) return ((out.back = i), !1);
    });
    out.offAfter = (out.empty - first) / 60;
    out.backAfter = (out.back - out.empty) / 60;
    return out;
  });
  assert.ok(Math.abs(burn.perSecond - 110) <= 6, `damage per second ${JSON.stringify(burn)}`);
  assert.ok(Math.abs(burn.offAfter - 3) <= 0.15 && Math.abs(burn.backAfter - 2.5) <= 0.15, `heat ${JSON.stringify(burn)}`);
  notes.push(`${burn.perSecond.toFixed(0)} damage a second, off after ${burn.offAfter.toFixed(2)} s, back after ${burn.backAfter.toFixed(2)} s`);

  const jump = await page.evaluate(() => {
    Y.clear();
    Y.stand();
    Y.arm();
    const all = [Y.pin("hound", 5), Y.pin("hound", 5.5, 2), Y.pin("hound", 5.5, -2.4), Y.pin("hound", 8, 3)];
    const hp = all.map((h) => h.hp);
    let lines = 0;
    Y.burn(60, 1 / 60, Y.centre(all[0]), () => (lines = Math.max(lines, Y.lines())));
    const lost = all.map((h, i) => hp[i] - h.hp);
    window.__lines = lines;
    return lost.map((l) => l / (lost[0] || 1));
  });
  assert.deepEqual(jump.map((share) => Math.round(share * 10) / 10), [1, 0.5, 0.5, 0]);
  assert.equal(await page.evaluate(() => window.__lines), 3, "three enemies hit, but not three arcs drawn");
  notes.push("jumps to the 2 nearest for half the damage");

  const rate = await page.evaluate(() =>
    [30, 144].map((fps) => {
      Y.clear();
      Y.stand();
      Y.arm();
      const h = Y.pin("hound", 6);
      const hp = h.hp;
      Y.burn(fps * 2, 1 / fps, Y.centre(h));
      return hp - h.hp;
    }),
  );
  assert.ok(rate[0] > 0 && Math.abs(rate[0] - rate[1]) / rate[1] <= 0.05, `damage in 2 s at 30 and 144 steps: ${rate}`);
  notes.push(`2 s at 30 and 144 steps a second: ${rate.join(" and ")} damage`);
}

async function reach(page, notes) {
  const range = await page.evaluate(() => {
    const G = __G;
    const hurt = (ahead, { turn = 0, wall = !1, yaw = 0 } = {}) => {
      Y.clear();
      Y.stand();
      Y.arm();
      const h = Y.pin("hound", ahead, 0, { yaw: Y.spot.yaw + yaw });
      let box = null;
      if (wall) {
        const m = Y.at(ahead / 2);
        box = G.physics.addBox(m.clone().add(new G.THREE.Vector3(-1.5, 0, -1.5)), m.clone().add(new G.THREE.Vector3(1.5, 4, 1.5)), { surface: "concrete" });
      }
      const hp = h.hp;
      Y.burn(30, 1 / 60, Y.centre(h), undefined, turn);
      box && G.physics.removeBox(box);
      return hp - h.hp;
    };
    const deg = Math.PI / 180;
    return {
      near: hurt(8.5),
      far: hurt(9.5),
      farSideways: hurt(9.5, { yaw: Math.PI / 2 }),
      wall: hurt(7, { wall: !0 }),
      beside: hurt(8, { turn: 5 * deg }),
      wide: hurt(8, { turn: 9 * deg }),
    };
  });
  assert.ok(range.near > 0 && range.beside > 0, `the arc misses in range ${JSON.stringify(range)}`);
  assert.deepEqual([range.far, range.farSideways, range.wall, range.wide], [0, 0, 0, 0], JSON.stringify(range));
  notes.push("reaches 8.5 m but not 9.5 m, not through a wall, and bends 5 degrees but not 9");

  const shield = await page.evaluate(() => {
    Y.clear();
    Y.stand();
    Y.arm();
    const h = Y.pin("hound", 6, 0, { variant: "shield" });
    h.vs.plate = h.vs.plateMax = 1e6;
    const hp = h.hp;
    Y.burn(70, 1 / 60, Y.centre(h));
    return { hp: hp - h.hp, plate: 1e6 - h.vs.plate, stunned: !!h.stunned };
  });
  assert.ok(shield.hp === 0 && shield.plate >= 100, `shield ${JSON.stringify(shield)}`);
  assert.equal(shield.stunned, !1, "the arc stunned a Hound through its shield");

  const objects = await page.evaluate(() => {
    const G = __G;
    const V = G.THREE.Vector3;
    Y.clear();
    Y.arm();
    const face = (box, centre) => {
      for (let d = 2.5; d <= 7; d += 0.5)
        for (let a = 0; a < 6.28; a += 0.2) {
          const x = centre.x + Math.cos(a) * d;
          const z = centre.z + Math.sin(a) * d;
          if (!G.physics.nav.isWalkable(x, z)) continue;
          T.tp(x, z);
          G.player.vel.set(0, 0, 0);
          T.sim(1, 1 / 60);
          const hit = G.physics.raycast(G.player.eye, centre.clone().sub(G.player.eye).normalize(), 9);
          if (hit && hit.box === box) return !0;
        }
      return !1;
    };
    const once = (point) => Y.burn(3, 1 / 60, point);
    const barrel = G.explosives.items.find((b) => b.alive && b.kind === "barrel" && face(b.box, b.pos));
    const hp = barrel.hp;
    once(barrel.pos);
    const out = { barrel: hp - barrel.hp };

    const op = SLOperations.byId["first-light"];
    const tasks = op.tasks;
    op.tasks = [{ type: "nests", sites: [[-3, -4, 0]] }];
    G.game.start({ skipIntro: !0, mode: "mission" });
    SLStealth.settle();
    T.sim(5, 1 / 60);
    T.god();
    op.tasks = tasks;
    Y.clear();
    Y.arm();
    const seen = [];
    for (const [box, hit] of SLMissionTypes.shootables) SLMissionTypes.shootables.set(box, (e) => (seen.push(e.damage), hit(e)));
    const box = [...SLMissionTypes.shootables.keys()].find((b) => face(b, new V().addVectors(b.min, b.max).multiplyScalar(0.5)));
    Y.clear();
    out.dockFound = !!box;
    box && once(new V().addVectors(box.min, box.max).multiplyScalar(0.5));
    out.dock = seen;

    Y.begin();
    Y.stand();
    Y.arm();
    const m = Y.at(5);
    const mine = SLVariants.lay(m.x, m.z);
    T.sim(2, 1 / 60);
    once(mine.pos);
    out.mine = SLVariants.mines.includes(mine);
    return out;
  });
  assert.equal(objects.barrel, 11, `barrel ${JSON.stringify(objects)}`);
  assert.ok(objects.dockFound && objects.dock.length === 1 && objects.dock[0] === 11, `kennel dock ${JSON.stringify(objects)}`);
  assert.equal(objects.mine, !1, "a mine in the arc did not go off");
  notes.push("a shield takes the arc; barrels and docks take 11 a hit; mines go off");
}

async function stunning(page, notes) {
  const stun = await page.evaluate(() => {
    const G = __G;
    Y.clear();
    Y.stand();
    Y.arm();
    const h = Y.pin("hound", 6);
    let first = 0;
    let on = 0;
    let off = 0;
    let again = 0;
    Y.burn(600, 1 / 60, Y.centre(h), (i) => {
      first ||= h.hp < 1e6 ? i : 0;
      G.weapon.ammo = 30;
      if (!on) h.stunned && (on = i);
      else if (!off) h.stunned || (off = i);
      else if (h.stunned) return ((again = i), !1);
    });
    return { after: (on - first) / 60, lasted: (off - on) / 60, againAfter: (again - off) / 60 };
  });
  assert.ok(Math.abs(stun.after - 0.8) <= 0.12 && Math.abs(stun.lasted - 1.2) <= 0.1 && stun.againAfter >= 4, `stun ${JSON.stringify(stun)}`);
  notes.push(`stuns after ${stun.after.toFixed(2)} s for ${stun.lasted.toFixed(2)} s, again ${stun.againAfter.toFixed(2)} s later`);

  const contact = await page.evaluate(() => {
    const stunnedWith = (pause) => {
      Y.clear();
      Y.stand();
      Y.arm();
      const h = Y.pin("hound", 6);
      const side = Y.pin("hound", 6.5, 2);
      let hit = !1;
      const see = () => {
        hit ||= !!h.stunned;
        window.__side ||= !!side.stunned;
      };
      Y.burn(33, 1 / 60, Y.centre(h), see);
      T.sim(pause, 1 / 60);
      Y.burn(28, 1 / 60, Y.centre(h), see);
      return hit;
    };
    return { short: stunnedWith(10), long: stunnedWith(30), jumped: !!window.__side };
  });
  assert.deepEqual(contact, { short: !0, long: !1, jumped: !1 }, "contact time");

  const attacks = await page.evaluate(() => {
    const G = __G;
    const ctx = G.enemies.debug.ctx;
    const out = {};
    const fired = [];
    G.events.on("enemy:fire", (ev) => fired.push(ev.enemy));
    G.events.on("enemy:snipe", (ev) => fired.push(ev.enemy));

    Y.clear();
    Y.stand();
    const [a, b, c] = [-3, 0, 3].map((right) => G.enemies.spawn("hound", Y.at(9, right), { state: "alert", yaw: Y.spot.yaw + Math.PI }));
    const ask = (e) => ((ctx.tokenT = -9), (ctx.lastType = ""), ctx.requestToken(e));
    a.mode = a.modeSeen = "engage";
    a.los = !0;
    out.tokens = [ask(a), ask(b), ask(c)];
    a.es = "tele";
    a.esT = 0.1;
    out.stunned = G.enemies.stun(a, 1.2);
    out.flag = a.stunned;
    out.twice = G.enemies.stun(a, 1.2);
    out.freed = [a.hasToken, ask(c)];
    const pos = a.pos.clone();
    const yaw = a.yaw;
    T.sim(60, 1 / 60);
    out.shots = fired.filter((e) => e === a).length;
    out.moved = a.pos.distanceTo(pos) + Math.abs(a.yaw - yaw);
    a.hp = 5;
    a.damage(10, a.pos.clone(), new G.THREE.Vector3(0, 0, 1), "body");
    T.sim(20, 1 / 60);
    out.dead = [a.alive, a.stunned, a.dieT > 0.2, G.enemies.stun(a, 1)];

    Y.clear();
    const again = G.enemies.spawn("hound", Y.at(9), { state: "alert" });
    G.enemies.stun(again, 1);
    Y.clear();
    const reused = G.enemies.spawn("hound", Y.at(9), { state: "alert" });
    out.reused = [reused === again, reused.stunned, G.enemies.stun(reused, 1)];

    Y.clear();
    const lunger = G.enemies.spawn("hound", Y.at(2.5), { state: "alert" });
    lunger.mode = lunger.modeSeen = "engage";
    lunger.es = "wind";
    lunger.esT = 0.02;
    G.enemies.stun(lunger, 0.5);
    const from = lunger.pos.clone();
    T.sim(29, 1 / 60);
    out.lunged = lunger.pos.distanceTo(from);

    Y.clear();
    const gull = G.enemies.spawn("gull", Y.at(8, 0, 5), { state: "alert", hover: 5 });
    T.sim(20, 1 / 60);
    gull.atk = "tele";
    gull.atkT = 0.05;
    fired.length = 0;
    const high = gull.pos.y;
    G.enemies.stun(gull, 1.2);
    T.sim(60, 1 / 60);
    out.gull = [gull.alive, Math.abs(gull.pos.y - high) < 0.05, fired.includes(gull)];

    Y.clear();
    const sniper = G.enemies.spawn("gull", Y.at(8, 0, 5), { state: "alert", hover: 5, variant: "sniper" });
    sniper.mode = "engage";
    sniper.los = !0;
    Object.assign(sniper.vs, { st: "aim", t: 0.5, lost: 0 });
    sniper.senseT = 1;
    T.sim(1, 1 / 60);
    out.line = [sniper.vx.laser.visible];
    G.enemies.stun(sniper, 1.2);
    out.line.push(sniper.vx.laser.visible, sniper.vx.glare.visible);
    T.sim(60, 1 / 60);
    out.line.push(sniper.vx.laser.visible, fired.includes(sniper));

    Y.clear();
    const calm = G.enemies.spawn("hound", Y.at(9), { passive: !0 });
    out.passive = G.enemies.stun(calm, 1);

    Y.clear();
    const far = Y.at(11);
    const boss = SLBosses.spawn("mastiff", [far.x, far.z], { hp: 9000 });
    for (let i = 0; i < 400 && boss.state === "intro"; i++) T.sim(1);
    const stood = boss.pos.clone();
    out.boss = G.enemies.stun(boss, 5);
    let went = 0;
    for (let i = 0; i < 160; i++) (T.sim(1), (went = Math.max(went, boss.pos.distanceTo(stood))));
    out.bossWent = went;
    SLBosses.reset && SLBosses.reset();
    Y.clear();
    return out;
  });
  assert.deepEqual(attacks.tokens, [!0, !0, !1], "the test did not use up the attack tokens");
  assert.deepEqual([attacks.stunned, attacks.flag, attacks.twice], [!0, !0, !1]);
  assert.deepEqual(attacks.freed, [!1, !0], "another Hound does not get the attack token");
  assert.equal(attacks.shots, 0, "a stunned Hound fired");
  assert.ok(attacks.moved < 0.001, `a stunned Hound moved ${attacks.moved}`);
  assert.deepEqual(attacks.dead, [!1, !1, !0, !1], "a Hound killed while stunned");
  assert.deepEqual(attacks.reused, [!0, !1, !0], "a new Hound starts with the old one's stun");
  assert.ok(attacks.lunged < 0.001, `a Hound stunned before its jump still went ${attacks.lunged} m`);
  assert.deepEqual(attacks.gull, [!0, !0, !1], "stunned Gull");
  assert.deepEqual(attacks.line, [!0, !1, !1, !1, !1], "sniper aim line");
  assert.equal(attacks.passive, !1);
  assert.ok(attacks.boss === !1 && attacks.bossWent > 0.3, `Mastiff ${attacks.boss}, went ${attacks.bossWent} m`);
  notes.push("a stun cancels shots, jumps and the sniper's aim line and frees the attack token; a Mastiff walks on");
}

async function weakPoints(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const V = G.THREE.Vector3;
    const P = G.player;
    Y.clear();
    Y.stand();
    Y.arm();
    const e = Y.pin("hound", 4);
    const right = new V(Math.cos(Y.spot.yaw), 0, -Math.sin(Y.spot.yaw));
    let spot = null;
    for (let dy = -0.4; dy <= 0.8 && !spot; dy += 0.02)
      for (let dx = -0.4; dx <= 0.4 && !spot; dx += 0.02) {
        const at = Y.centre(e).addScaledVector(right, dx);
        at.y += dy;
        const hit = G.enemies.raycast(P.eye, at.clone().sub(P.eye).normalize(), 9);
        hit && hit.enemy === e && hit.part === "weak" && (spot = at);
      }
    const events = [];
    const off = G.events.on("player:hitEnemy", (ev) => events.push([ev.part, ev.weak]));
    const counted = () => (SLStats.current.guns.ac2 || { weak: 0 }).weak;
    const before = counted();
    spot && Y.burn(20, 1 / 60, spot);
    off();
    return { found: !!spot, hits: events.length > 0, weak: events.filter(([part, weak]) => weak || part === "weak").length, counted: counted() - before };
  });
  assert.deepEqual(r, { found: !0, hits: !0, weak: 0, counted: 0 }, "weak point of a hound");
  notes.push("an arc on a Hound's head is a body hit");
}

async function stunnedBodies(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const V = G.THREE.Vector3;
    const spawn = (type) => {
      Y.clear();
      Y.stand();
      const e = G.enemies.spawn(type, Y.at(9, 0, type === "gull" ? 5 : 0), { state: "alert", hover: 5, yaw: Y.spot.yaw + Math.PI });
      T.sim(5, 1 / 60);
      e.hp = 1e5;
      return e;
    };
    const pelt = (e) => {
      const dir = new V(0, 0, 1);
      for (let i = 0; i < 30; i++) e.damage(11, e.pos.clone(), dir, "body");
    };
    const springs = (e) => [e.sL, e.sR, e.sP, e.sY].reduce((sum, s) => sum + Math.abs(s.v), 0);
    const out = {};

    const gull = spawn("gull");
    G.enemies.stun(gull, 1.2);
    pelt(gull);
    out.gull = gull.vel.length();
    gull.hp = 5;
    gull.damage(11, gull.pos.clone(), new V(0, 0, 1), "body");
    out.shotDown = gull.vel.length();

    const hound = spawn("hound");
    for (const s of [hound.sL, hound.sR, hound.sP, hound.sY]) s.v = 0;
    G.enemies.stun(hound, 1.2);
    pelt(hound);
    out.hound = springs(hound);

    const awake = spawn("hound");
    for (const s of [awake.sL, awake.sR, awake.sP, awake.sY]) s.v = 0;
    awake.damage(11, awake.pos.clone(), new V(0, 0, 1), "body");
    out.awake = springs(awake);
    Y.clear();
    return out;
  });
  assert.equal(r.gull, 0, `a stunned Gull gathers speed ${JSON.stringify(r)}`);
  assert.ok(r.shotDown < 8, `a stunned Gull is flung when it dies ${JSON.stringify(r)}`);
  assert.equal(r.hound, 0, `a stunned Hound stores the hits ${JSON.stringify(r)}`);
  assert.ok(r.awake > 0, `hits no longer move a Hound ${JSON.stringify(r)}`);
  notes.push("hits on a stunned Gull or Hound do not pile up");
}

async function warningEye(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const out = {};
    for (const type of ["hound", "gull"]) {
      Y.clear();
      Y.stand();
      const e = G.enemies.spawn(type, Y.at(9, 0, type === "gull" ? 5 : 0), { state: "alert", hover: 5, yaw: Y.spot.yaw + Math.PI });
      T.sim(5, 1 / 60);
      e.flare = 1;
      e._update(1 / 60);
      const lit = e.lens.color.r / e.lensC[0];
      G.enemies.stun(e, 1.2);
      T.sim(3, 1 / 60);
      out[type] = [lit, e.lens.color.r / e.lensC[0]];
    }
    Y.clear();
    return out;
  });
  for (const type of ["hound", "gull"]) {
    assert.ok(r[type][0] > 2, `the ${type}'s eye was not lit ${r[type]}`);
    assert.ok(r[type][1] < 1.3, `a stunned ${type} keeps its warning eye ${r[type]}`);
  }
  notes.push("a stun puts out the warning eye");
}

async function albatrossShield(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    Y.clear();
    Y.stand();
    Y.arm();
    SLBosses.clear();
    const at = Y.at(7);
    const b = SLBosses.spawn("albatross", [at.x, at.z], { hp: 9000 });
    for (let i = 0; i < 400 && b.state === "intro"; i++) b._update(0.05);
    b._update = () => {};
    b.pos.set(at.x, 1.6, at.z);
    const burn = (shield) => {
      b.shield = shield;
      T.sim(90, 1 / 60);
      const hp = b.hp;
      Y.burn(40, 1 / 60, b.pos);
      return hp - b.hp;
    };
    const out = { shielded: burn(!0), open: burn(!1) };
    SLBosses.clear();
    Y.clear();
    return out;
  });
  assert.equal(r.shielded, 0, `the arc gets through the Albatross shield ${JSON.stringify(r)}`);
  assert.ok(r.open > 0, `the arc does not reach the Albatross ${JSON.stringify(r)}`);
  notes.push("the Albatross shield blocks the arc");
}

async function sparksOnSurfaces(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const V = G.THREE.Vector3;
    const tick = (point) => {
      let count = 0;
      Y.hold(!0);
      for (let i = 0; i < 10 && !count; i++) {
        Y.aim(point);
        G.fx.clear();
        T.sim(1, 1 / 60);
        G.weapon.ammo < 30 && (count = G.fx.stats().add);
      }
      Y.hold(!1);
      T.sim(2, 1 / 60);
      return count;
    };
    const count = (act) => {
      G.fx.clear();
      act();
      return G.fx.stats().add;
    };
    const dir = () => new V(-Math.sin(Y.spot.yaw), 0, -Math.cos(Y.spot.yaw));
    const out = {};

    Y.clear();
    Y.stand();
    Y.arm();
    const h = Y.pin("hound", 5, 0, { variant: "shield" });
    h.vs.plate = h.vs.plateMax = 1e6;
    out.shield = { arc: tick(Y.centre(h)), bullet: count(() => G.combat.hitEnemy({ enemy: h, point: Y.centre(h), dist: 5 }, dir(), { damage: 0 })) };

    Y.clear();
    Y.stand();
    Y.arm();
    const at = Y.at(4);
    const box = G.physics.addBox(at.clone().add(new V(-0.6, 0, -0.6)), at.clone().add(new V(0.6, 2, 0.6)), { surface: "metal" });
    SLMissionTypes.shootables.set(box, () => {});
    const middle = at.clone().add(new V(0, 1.2, 0));
    out.breakable = { arc: tick(middle), bullet: count(() => G.events.emit("impact", { point: middle, normal: dir().negate(), dir: dir(), dist: 4, surface: "metal", enemy: null, from: "player", box, damage: 0 })) };
    SLMissionTypes.shootables.delete(box);
    G.physics.removeBox(box);

    Y.clear();
    Y.stand();
    Y.arm();
    SLBosses.clear();
    const where = Y.at(7);
    const b = SLBosses.spawn("albatross", [where.x, where.z], { hp: 9000 });
    for (let i = 0; i < 400 && b.state === "intro"; i++) b._update(0.05);
    b._update = () => {};
    b.pos.set(where.x, 1.6, where.z);
    b.shield = !0;
    out.albatross = { arc: tick(b.pos), bullet: count(() => b.damage(10, b.pos.clone(), dir())) };
    SLBosses.clear();
    return out;
  });
  const seen = JSON.stringify(r);
  assert.ok(Object.values(r).every(({ arc }) => arc > 0 && arc <= 4), `an arc tick throws too much ${seen}`);
  assert.ok(r.shield.bullet >= 22 && r.breakable.bullet >= 22 && r.albatross.bullet === 5, `a bullet throws something else now ${seen}`);
  notes.push(`sparks a tick, arc and bullet: ${Object.entries(r).map(([k, v]) => `${k} ${v.arc}/${v.bullet}`).join(", ")}`);
}

async function sparks(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    Y.clear();
    Y.stand();
    Y.arm();
    const h = Y.pin("hound", 5);
    let arc = 0;
    Y.hold(!0);
    for (let i = 0; i < 10 && !arc; i++) {
      Y.aim(Y.centre(h));
      G.fx.clear();
      T.sim(1, 1 / 60);
      G.weapon.ammo < 30 && (arc = G.fx.stats().add);
    }
    Y.hold(!1);
    T.sim(2, 1 / 60);
    G.fx.clear();
    const point = Y.centre(h);
    G.events.emit("impact", { point, normal: new G.THREE.Vector3(0, 1, 0), dir: new G.THREE.Vector3(0, 0, -1), dist: 5, surface: "enemy", enemy: h, from: "player" });
    return { arc, bullet: G.fx.stats().add };
  });
  assert.ok(r.bullet >= 15, `a bullet throws ${r.bullet} sparks and flashes`);
  assert.ok(r.arc > 0 && r.arc <= 4, `one arc hit throws ${r.arc} sparks and flashes`);
  notes.push(`an arc hit throws ${r.arc} sparks, a bullet ${r.bullet}`);
}

async function heat(page, notes) {
  const heat = await page.evaluate(() => {
    const G = __G;
    const w = G.weapon;
    const out = {};
    const ready = () => (Y.clear(), Y.stand(), Y.arm());
    const cue = () => {
      G.hud.update(1 / 60);
      return [document.querySelector(".h-cue").textContent, document.querySelector(".h-ammo-r").textContent];
    };
    ready();
    Y.burn(60, 1 / 60);
    const warm = w.ammo;
    const reloads = [];
    const off = G.events.on("weapon:reload", (ev) => reloads.push(ev.phase));
    Y.key("KeyR", "r");
    out.reload = [warm, w.ammo, w.state === "reloading", w.reloadNow()];

    ready();
    Y.burn(200, 1 / 60, null, () => w.ammo > 0);
    out.cue = cue();
    T.sim(60, 1 / 60);
    out.stillOff = w.ammo;
    out.dry = reloads.length;
    typeof off === "function" && off();

    const back = (swap) => {
      ready();
      Y.burn(200, 1 / 60, null, () => w.ammo > 0);
      let frames = 0;
      for (; w.slots[0].ammo === 0 && frames < 400; frames++) {
        swap && frames === 5 && w.switchTo("pistol");
        swap && frames === 80 && w.switchTo("rifle");
        T.sim(1, 1 / 60);
      }
      return frames / 60;
    };
    out.back = [back(!1), back(!0)];

    ready();
    Y.burn(150, 1 / 60);
    out.before = w.ammo;
    T.sim(180, 1 / 60);
    out.after = w.ammo;
    w.switchTo("pistol");
    T.sim(90, 1 / 60);
    out.pistol = cue()[1];
    return out;
  });
  assert.ok(heat.reload[0] < 25 && heat.reload[1] === heat.reload[0] && !heat.reload[2] && !heat.reload[3], `reload key ${JSON.stringify(heat)}`);
  assert.deepEqual(heat.cue, ["Overheated", ""], "display at 0");
  assert.deepEqual([heat.stillOff, heat.dry], [0, 0], "an overheated gun reloads");
  assert.ok(Math.abs(heat.back[0] - 2.5) <= 0.05 && Math.abs(heat.back[1] - heat.back[0]) <= 0.02, `swapping changes the cooling ${heat.back}`);
  assert.ok(heat.before <= 6 && heat.after === 30, `3 s of rest: ${heat.before} to ${heat.after}`);
  assert.equal(heat.pistol, "\u221E");
  notes.push("no reload; swapping does not cool it faster; 3 s of rest refills it; at 0 it reads Overheated");
}

async function leaving(page, notes) {
  const left = await page.evaluate(() => {
    const G = __G;
    const out = {};
    const shots = [];
    G.events.on("weapon:fire", (ev) => shots.push(ev.sound));
    const start = () => {
      Y.clear();
      Y.stand();
      T.god();
      Y.arm();
      const h = Y.pin("hound", 6);
      Y.hold(!0);
      for (let i = 0; i < 20; i++) (Y.aim(Y.centre(h)), T.sim(1, 1 / 60));
      return [Y.humming(), Y.lines()];
    };
    const now = () => [Y.humming(), Y.lines()];
    const step = (name, stop) => {
      const on = start();
      stop();
      out[name] = [on, now()];
      Y.hold(!1);
    };
    step("letGo", () => (Y.hold(!1), T.sim(2, 1 / 60)));
    out.sound = [...new Set(shots)];

    Y.clear();
    Y.stand();
    Y.arm();
    const calm = G.enemies.spawn("hound", Y.at(-20), { yaw: Y.spot.yaw + Math.PI });
    calm.mode = "patrol";
    T.sim(20, 1 / 60);
    calm.mode = "patrol";
    Y.burn(2, 1 / 60);
    out.heard = calm.mode;

    step("swap", () => (G.weapon.switchTo("pistol"), T.sim(2, 1 / 60)));
    step("pause", () => G.game.pause());
    out.paused = G.game.state;
    document.querySelector('.m-screen[data-s="paused"] [data-act="resume"]').click();
    T.sim(30, 1 / 60);
    step("restart", () => G.game.start({ skipIntro: !0, mode: "mission" }));
    SLStealth.settle();
    T.sim(5, 1 / 60);
    step("quit", () => (G.game.pause(), document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click()));
    out.title = G.game.state;
    Y.begin();
    step("dead", () => ((G.player.invulnerable = !1), G.player.damage(1e4, null, "hound"), T.sim(2, 1 / 60)));
    out.dead.push(G.game.state);
    Y.begin();
    out.next = now();
    return out;
  });
  for (const name of ["letGo", "swap", "pause", "restart", "quit", "dead"])
    assert.deepEqual(left[name].slice(0, 2), [[1, 1], [0, 0]], `${name}: hum and arcs before and after ${JSON.stringify(left)}`);
  assert.deepEqual([left.paused, left.title, left.dead[2], left.next], ["paused", "title", "dead", [0, 0]]);
  assert.deepEqual(left.sound, [!1], "the arc plays a shot sound");
  assert.notEqual(left.heard, "patrol", "nobody hears the arc");
  notes.push("hum and arcs end on letting go, swap, pause, restart, quit and death");
}

async function bystanders(page, notes) {
  const lost = await page.evaluate(() => {
    const G = __G;
    const V = G.THREE.Vector3;
    const harm = (pos, health) => {
      Y.clear();
      let at = null;
      for (let d = 3; d <= 6 && !at; d += 0.5)
        for (let a = 0; a < 6.28 && !at; a += 0.2) {
          const p = new V(pos.x + Math.cos(a) * d, 0, pos.z + Math.sin(a) * d);
          p.y = G.physics.groundHeight(p.x, p.z, 1);
          const clear = [0.9, 1.4].every((y) => G.physics.lineOfSight(p.clone().setY(p.y + 1), pos.clone().setY(pos.y + y)));
          G.physics.nav.isWalkable(p.x, p.z) && clear && (at = p);
        }
      const h = G.enemies.spawn("hound", at, { state: "alert" });
      const update = h._update;
      h._update = () => {};
      const loss = () => {
        const before = health();
        T.tick(10);
        return before - health();
      };
      const out = [loss()];
      const stunned = G.enemies.stun(h, 1.2);
      T.tick(5);
      out.push(loss());
      for (let i = 0; i < 26; i++) G.enemies.update(0.05);
      T.tick(5);
      out.push(loss());
      h._update = update;
      return { out, stunned, over: !h.stunned };
    };

    T.start("dockworker");
    T.god();
    Y.clear();
    T.holdAt(T.marker("hostage").pos, 2.8);
    const hostage = harm(T.marker("hostage").pos, () => parseFloat(document.querySelector(".sl-bar.hostage i").style.width));

    T.start("saltline-zero");
    T.god();
    SLMissions.debugSkip();
    SLBosses.clear();
    const { pos, st } = SLMissions.current.mule;
    T.tp(pos.x + 30, pos.z + 20);
    return { hostage, mule: harm(pos, () => st.hp) };
  });
  for (const [who, { out, stunned, over }] of Object.entries(lost)) {
    assert.ok(stunned && over, `${who}: ${JSON.stringify(lost)}`);
    assert.ok(out[0] > 0, `the Hound does not hurt the ${who} at all: ${out}`);
    assert.equal(out[1], 0, `a stunned Hound still hurts the ${who}: ${out}`);
    assert.ok(Math.abs(out[2] - out[0]) < 0.01, `the ${who} loses ${out[2]} after the stun and ${out[0]} before`);
  }
  notes.push("a stunned Hound does not hurt a hostage or the Mule, and does again afterwards");
}

async function mineInFront(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const w = G.weapon;
    const P = G.player;
    let hits = 0;
    const off = G.events.on("player:hitEnemy", (ev) => ev.shot && ev.shot.gun === "ac2" && hits++);
    const tick = ({ turn = 0, ahead, onAim = !1 }) => {
      Y.clear();
      Y.stand();
      Y.arm();
      const h = Y.pin("hound", 6);
      Y.aim(Y.centre(h), turn);
      const way = onAim
        ? new G.THREE.Vector3(0, 0, -1).applyEuler(new G.THREE.Euler(P.pitch, P.yaw, 0, "YXZ"))
        : Y.centre(h).sub(P.eye).normalize();
      const mine = SLVariants.lay(Y.spot.x, Y.spot.z - 3);
      mine.pos.copy(P.eye).addScaledVector(way, ahead);
      hits = 0;
      Y.burn(10, 1 / 60, Y.centre(h), () => w.ammo === 30, turn);
      return { mine: SLVariants.mines.includes(mine), hits };
    };
    const deg = Math.PI / 180;
    const out = {
      direct: tick({ ahead: 3 }),
      assisted: tick({ ahead: 5, turn: 5 * deg }),
      crosshair: tick({ ahead: 4.5, turn: 5 * deg, onAim: !0 }),
    };
    Y.clear();
    Y.stand();
    Y.arm();
    const h = Y.pin("hound", 6);
    Y.aim(Y.centre(h), 5.5 * deg);
    const way = new G.THREE.Vector3(0, 0, -1).applyEuler(new G.THREE.Euler(P.pitch, P.yaw, 0, "YXZ"));
    const at = P.eye.clone().addScaledVector(way, 4);
    const half = new G.THREE.Vector3(0.1, 0.1, 0.1);
    const box = G.physics.addBox(at.clone().sub(half), at.clone().add(half), { surface: "concrete" });
    const mine = SLVariants.lay(Y.spot.x, Y.spot.z - 3);
    mine.pos.copy(P.eye).addScaledVector(way, 5);
    const resting = G.physics.raycast(P.eye, way, 9)?.box === box;
    hits = 0;
    Y.burn(10, 1 / 60, Y.centre(h), () => w.ammo === 30, 5.5 * deg);
    const behindWall = { resting, mine: SLVariants.mines.includes(mine), hits };
    G.physics.removeBox(box);
    off();
    Y.clear();
    return { ...out, behindWall };
  });
  const stopped = { mine: !1, hits: 0 };
  assert.deepEqual(r, { direct: stopped, assisted: stopped, crosshair: stopped, behindWall: { resting: !0, mine: !0, hits: 1 } }, "mines and the arc");
  notes.push("a mine in front of the target takes the arc; one behind a wall under the crosshair does not");
}

async function scratchVectors(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    Y.clear();
    Y.stand();
    Y.arm();
    const all = [Y.pin("hound", 5), Y.pin("hound", 5.5, 2), Y.pin("hound", 5.5, -2.4)];
    Y.hold(!0);
    for (let i = 0; i < 20; i++) {
      Y.aim(Y.centre(all[0]));
      T.sim(1, 1 / 60);
    }
    const proto = G.THREE.Vector3.prototype;
    const clone = proto.clone;
    let clones = 0;
    proto.clone = function () {
      clones++;
      return clone.call(this);
    };
    SLSpecialFire.update(1 / 60);
    proto.clone = clone;
    const lines = Y.lines();
    Y.hold(!1);
    return { lines, clones };
  });
  assert.deepEqual(r, { lines: 3, clones: 0 }, "vectors made while drawing three arcs");
  notes.push("drawing three arcs makes no new vectors");
}

async function mineDeath(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const P = G.player;
    Y.begin();
    Y.stand();
    Y.arm();
    const at = Y.at(2.5);
    const mine = SLVariants.lay(at.x, at.z);
    P.invulnerable = !1;
    P.health = 1;
    Y.burn(10, 1 / 60, mine.pos.clone(), () => P.alive);
    return { alive: P.alive, mine: SLVariants.mines.includes(mine), hum: Y.humming(), lines: Y.lines() };
  });
  assert.deepEqual(r, { alive: !1, mine: !1, hum: 0, lines: 0 }, "after the arc sets off a mine that kills the player");
  notes.push("a mine the arc sets off under the player leaves no hum or arc");
}

module.exports = {
  name: "arc-coil",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1" } });
    await page.evaluate(installYard);
    const setup = await page.evaluate(() => {
      Y.begin();
      return { gun: !!SLArsenal.byId.ac2, built: !!__G.scene.getObjectByName("arc-coil"), stun: typeof __G.enemies.stun, spot: Y.findSpot() };
    });
    assert.ok(setup.spot.clear === 9, `no open spot ${JSON.stringify(setup.spot)}`);
    assert.ok(setup.gun, "the AC-2 is not in the gun table");
    assert.ok(setup.built, "the arcs are not built at boot");
    assert.equal(setup.stun, "function", "enemies cannot be stunned");
    await damage(page, notes);
    await reach(page, notes);
    await stunning(page, notes);
    await heat(page, notes);
    await leaving(page, notes);
    await bystanders(page, notes);
    for (const part of [weakPoints, stunnedBodies, warningEye, albatrossShield, sparks, sparksOnSurfaces, mineInFront, scratchVectors, mineDeath]) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
