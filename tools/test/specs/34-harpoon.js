const assert = require("assert/strict");
const { openGame } = require("../harness");

function helpers() {
  const G = __G;
  const V = (x, y, z) => new G.THREE.Vector3(x, y, z);
  const H = (window.H = {
    V,
    deploy() {
      SLCampaign.state.op = "first-light";
      G.game.start({ skipIntro: !0, mode: "mission" });
      SLStealth.settle();
      T.sim(5, 1 / 60);
      T.god();
      G.enemies.clear();
      T.tp(-3, 6);
      SLArsenal.equip(G, "hp1", "pac4");
      G.weapon.equip("rifle");
      T.sim(90, 1 / 60);
    },
    shoot(origin, dir) {
      SLSpecialFire.fire("harpoon", {
        id: ++H.serial,
        gun: "hp1",
        ads: !1,
        origin: origin.clone(),
        dir: dir.clone().normalize(),
        muzzle: origin.clone().add(V(0.1, -0.1, 0)),
        def: G.weapon.rigs.rifle.def,
      });
      return SLHarpoon.bolts[SLHarpoon.bolts.length - 1];
    },
    serial: 1000,
    coast(seconds) {
      for (let i = 0; i < Math.round(seconds * 60); i++) SLSpecialFire.update(1 / 60);
    },
    gull(x, y, z) {
      const e = G.enemies.spawn("gull", V(x, y, z), { passive: !0, state: "patrol" });
      e.pos.set(x, y, z);
      e.hp = 1e5;
      return e;
    },
    slot: () => G.weapon.rigs.rifle.slot,
    ground: (pos) => G.physics.groundHeight(pos.x, pos.z, pos.y + 0.01),
    trigger() {
      G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: !0 }));
      T.sim(1, 1 / 60);
      dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: !0 }));
    },
  });
}

async function flight(page, notes) {
  const r = await page.evaluate(() => {
    const { V } = H;
    H.deploy();
    const bolt = H.shoot(V(-30, 30, 0), V(1, 0, 0));
    let t = 0;
    while (bolt.pos.x < 10 && t < 2) {
      SLSpecialFire.update(1 / 240);
      t += 1 / 240;
    }
    const out = { at40: t, drop: 30 - bolt.pos.y };
    SLSpecialFire.clear();

    const gulls = [-20, -17, -14, -11, -8].map((x) => H.gull(x, 30, 0));
    const line = H.shoot(V(-26, 30, 0), V(1, 0.01, 0));
    H.coast(0.4);
    out.damage = gulls.slice(0, 4).map((g) => 1e5 - g.hp);
    out.fifth = 1e5 - gulls[4].hp;
    out.stopped = line.state;
    H.coast(4);
    out.lay = { state: line.state, height: line.pos.y - H.ground(line.pos), below: line.pos.y < 29, listed: SLHarpoon.bolts.includes(line) };
    return out;
  });
  assert.ok(r.at40 > 0.4 && r.at40 < 0.65, `40 m took ${r.at40} s`);
  assert.ok(r.drop > 0.3 && r.drop < 1, `it dropped ${r.drop} m over 40 m`);
  assert.deepEqual(r.damage.map(Math.round), [260, 208, 166, 133], "four in a line");
  assert.equal(r.fifth, 0, "a fifth enemy was hit");
  assert.notEqual(r.stopped, "flying", "the bolt flew on after the fourth enemy");
  assert.deepEqual([r.lay.state, r.lay.listed, r.lay.below], ["lying", !0, !0], JSON.stringify(r.lay));
  assert.ok(Math.abs(r.lay.height - 0.03) < 0.02, `it lies ${r.lay.height} m above the ground`);
  notes.push(`40 m in ${r.at40.toFixed(2)} s with ${r.drop.toFixed(2)} m of drop; four in a line take 260, 208, 166, 133`);
}

async function redirect(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = H;
    H.deploy();
    const mirror = (p, keep) => (c) => {
      const { normal } = c.hit;
      p.vel.addScaledVector(normal, -2 * p.vel.dot(normal)).multiplyScalar(keep);
      return "redirect";
    };
    const thin = G.physics.addBox([5, 28, -3], [5.004, 34, 3], { surface: "metal" });
    const ball = { pos: V(4.9, 31, 0), vel: V(60, 0, 0), gravity: 0 };
    SLSpecialFire.fly(ball, 1 / 60, mirror(ball, 0.5));
    const out = { thin: { x: ball.pos.x, vx: ball.vel.x } };

    const stubborn = { pos: V(4.9, 31, 0), vel: V(60, 0, 0), gravity: 0 };
    let asked = 0;
    for (let i = 0; i < 30; i++) SLSpecialFire.fly(stubborn, 1 / 60, () => (asked++, "redirect"));
    out.stubborn = { x: stubborn.pos.x, asked };

    const side = G.physics.addBox([2, 28, 1], [8, 34, 1.004], { surface: "metal" });
    const corner = { pos: V(4.95, 31, 0.95), vel: V(60, 0, 60), gravity: 0 };
    let touched = 0;
    const turn = mirror(corner, 1);
    SLSpecialFire.fly(corner, 1 / 120, (c) => (touched++, turn(c)));
    out.corner = { x: corner.pos.x, z: corner.pos.z, vx: corner.vel.x, vz: corner.vel.z, touched };

    const near = G.physics.addBox([4.99, 28, -3], [4.995, 34, 3], { surface: "metal" });
    const slot = { pos: V(4.9975, 31, 0), vel: V(90, 0, 0), gravity: 0 };
    for (let i = 0; i < 60; i++) SLSpecialFire.fly(slot, 1 / 60, mirror(slot, 1));
    out.slot = slot.pos.x;

    const back = G.physics.addBox([4.9985, 28, -3], [4.9992, 34, 3], { surface: "metal" });
    const touching = { pos: V(4.9996, 31, 0), vel: V(60, 0, 0), gravity: 0 };
    out.touching = [];
    SLSpecialFire.fly(touching, 1 / 60, (c) => (out.touching.push(c.hit.box === thin ? "front" : c.hit.box === back ? "back" : "other"), mirror(touching, 1)(c)));
    out.touchingAt = touching.pos.x;
    for (const b of [thin, side, near, back]) G.physics.removeBox(b);
    return out;
  });
  assert.ok(Math.abs(r.thin.x - 4.55) < 0.02, `after the bounce it is at x ${r.thin.x}, not 4.55`);
  assert.equal(r.thin.vx, -30);
  assert.ok(r.stubborn.x < 5, `a shot that keeps its course went through the wall to ${r.stubborn.x}`);
  assert.ok(r.stubborn.asked < 1000, `asked ${r.stubborn.asked} times`);
  assert.equal(r.corner.touched, 2, "the corner was not touched twice");
  assert.ok(r.corner.vx < 0 && r.corner.vz < 0 && r.corner.x < 5 && r.corner.z < 1, `out of the corner ${JSON.stringify(r.corner)}`);
  assert.ok(r.slot > 4.995 && r.slot < 5, `left a 5 mm gap to x ${r.slot}`);
  assert.deepEqual(r.touching.slice(0, 2), ["front", "back"], "a shot fired against a wall missed the wall behind it");
  assert.ok(r.touchingAt > 4.9992 && r.touchingAt < 5, `fired against a wall it ended at x ${r.touchingAt}`);
  notes.push("a redirected shot turns at a 4 mm wall, in a corner and in a 5 mm gap without passing through");
}

async function shieldAndBosses(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = H;
    H.deploy();
    const at = G.player.pos.clone().add(V(0, 0, -6));
    const h = G.enemies.spawn("hound", at, { passive: !0, variant: "shield", yaw: 0 });
    h.tyaw = 0;
    T.sim(1, 1 / 60);
    h.yaw = h.tyaw = 0;
    h.hp = 1e5;
    const dir = V(0, 0, -1);
    const out = { guards: SLVariants.shieldHit(h, dir), plateBefore: h.vs.plate };
    H.shoot(h.pos.clone().add(V(0, 0.55, 3)), dir);
    H.coast(0.2);
    out.dealt = 1e5 - h.hp;
    out.plateAfter = h.vs.plate;

    const boss = (kind, lift) => {
      SLSpecialFire.clear();
      G.enemies.clear();
      for (const x of [...SLBosses.list]) x._deactivate();
      SLBosses.spawn(kind, [-3, 0], { hp: 9000 });
      const b = SLBosses.list[0];
      for (let i = 0; i < 400 && b.state === "intro"; i++) b._update(0.05);
      b.pos.set(-3, 30, 0);
      const behind = H.gull(-3, 30 + lift, -8);
      const events = [];
      const off = G.events.on("player:hitEnemy", (ev) => events.push(ev.damage));
      const hp = b.hp;
      const bolt = H.shoot(V(-3, 30 + lift, 12), V(0, 0, -1));
      H.coast(0.4);
      off();
      return { events, lost: hp - b.hp, behind: 1e5 - behind.hp, state: bolt.state };
    };
    out.mastiff = boss("mastiff", 1.4);
    out.albatross = boss("albatross", 0);
    for (const x of [...SLBosses.list]) x._deactivate();
    return out;
  });
  assert.equal(r.guards, "block", "the Hound does not face the shot");
  assert.ok(r.dealt >= 150 && r.plateBefore === r.plateAfter, `the shield stopped the bolt ${JSON.stringify(r)}`);
  for (const kind of ["mastiff", "albatross"]) {
    assert.equal(r[kind].events.length, 1, `${kind} was not hit exactly once: ${JSON.stringify(r[kind])}`);
    assert.equal(r[kind].behind, 0, `the bolt went through the ${kind}`);
    assert.notEqual(r[kind].state, "flying", `the ${kind} did not stop the bolt`);
  }
  assert.ok(r.mastiff.lost > 0, "the Mastiff took no damage");
  assert.equal(r.albatross.lost, 0, "the Albatross shield let damage through");
  notes.push("a shield Hound is hit from the front with its plate intact; both bosses stop the bolt");
}

async function walls(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = H;
    H.deploy();
    G.player.yaw = 0;
    G.player.pitch = 0;
    const eye = G.player.eye.clone();
    const wall = G.physics.addBox([eye.x - 1, eye.y - 2, eye.z - 0.5], [eye.x + 1, eye.y + 1, eye.z - 0.2], { surface: "metal" });
    const behind = H.gull(eye.x, eye.y, eye.z - 3);
    const close = H.shoot(eye, V(0, 0, -1));
    const out = {};
    H.coast(0.05);
    out.close = { lost: 1e5 - behind.hp, state: close.state, inWall: close.box === wall, z: close.pos.z - wall.max.z };
    G.physics.removeBox(wall);
    SLSpecialFire.clear();
    G.enemies.clear();

    const post = G.physics.addBox([10, 30, -1], [11, 33, 1], { surface: "metal" });
    const impacts = [];
    const off = G.events.on("impact", (e) => e.box === post && impacts.push({ damage: e.damage, from: e.from }));
    const stuck = H.shoot(V(2, 31, 0), V(1, 0, 0));
    H.coast(0.5);
    off();
    out.stuck = { state: stuck.state, inPost: stuck.box === post, x: stuck.pos.x, impacts };
    G.physics.removeBox(post);
    SLSpecialFire.clear();

    T.tp(-3, 6);
    const y = G.player.pos.y;
    const face = G.player.pos.x + 6;
    const tall = G.physics.addBox([face, y, 5], [face + 0.5, y + 8, 7], { surface: "metal" });
    const aim = (height) => H.shoot(V(face - 4, y + height, 6), V(1, 0, 0));
    const slot = H.slot();
    const low = aim(1.2);
    H.coast(0.5);
    const step = () => T.sim(1, 1 / 60);
    slot.reserve = 5;
    T.tp(low.pos.x - 1.8, 6);
    step();
    out.far = { reserve: slot.reserve, bolts: SLHarpoon.bolts.length, state: low.state };
    slot.reserve = 12;
    T.tp(low.pos.x - 1.4, 6);
    step();
    out.full = { reserve: slot.reserve, bolts: SLHarpoon.bolts.length };
    slot.reserve = 5;
    step();
    out.near = { reserve: slot.reserve, bolts: SLHarpoon.bolts.length };

    T.tp(-3, 6);
    const high = aim(4);
    H.coast(0.6);
    const before = { state: high.state, height: high.pos.y - y };
    H.coast(3);
    out.high = { before, state: high.state, height: high.pos.y - H.ground(high.pos) };

    SLSpecialFire.clear();
    const gone = aim(1.2);
    H.coast(0.3);
    G.physics.removeBox(tall);
    H.coast(2);
    out.unsupported = { state: gone.state, height: gone.pos.y - H.ground(gone.pos) };

    SLSpecialFire.clear();
    H.shoot(V(33, 2, 0), V(1, -0.5, 0));
    H.coast(1);
    out.sea = SLHarpoon.bolts.length;
    return out;
  });
  assert.equal(r.close.lost, 0, "the bolt passed through a wall in front of the player");
  assert.deepEqual([r.close.state, r.close.inWall], ["stuck", !0], JSON.stringify(r.close));
  assert.ok(Math.abs(r.close.z) < 0.01, `stuck ${r.close.z} m from the face`);
  assert.deepEqual([r.stuck.state, r.stuck.inPost], ["stuck", !0], JSON.stringify(r.stuck));
  assert.ok(Math.abs(r.stuck.x - 10) < 0.01);
  assert.deepEqual(r.stuck.impacts, [{ damage: 260, from: "player" }]);
  assert.deepEqual(r.far, { reserve: 5, bolts: 1, state: "stuck" }, "picked up from too far away");
  assert.deepEqual(r.full, { reserve: 12, bolts: 1 }, "picked up past 12");
  assert.deepEqual(r.near, { reserve: 6, bolts: 0 }, "not picked up from 1.4 m");
  assert.equal(r.high.before.state, "stuck", "a high bolt did not stay for a second");
  assert.ok(r.high.before.height > 3.5, JSON.stringify(r.high));
  assert.equal(r.high.state, "lying", "a bolt out of reach stayed in the wall");
  assert.ok(Math.abs(r.high.height - 0.03) < 0.02, JSON.stringify(r.high));
  assert.equal(r.unsupported.state, "lying", "a bolt floats where its wall was");
  assert.ok(Math.abs(r.unsupported.height - 0.03) < 0.02, JSON.stringify(r.unsupported));
  assert.equal(r.sea, 0, "a bolt in the sea is not lost");
  notes.push("bolts stick in walls, come back within 1.6 m up to 12, fall from out of reach and are lost in the sea");
}

async function mines(page) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = H;
    H.deploy();
    const mine = SLVariants.lay(-3, 0);
    const from = mine.pos.clone().add(V(0, 1.5, 2));
    const blown = SLVariants.shots.minesBlown;
    H.shoot(from, mine.pos.clone().sub(from));
    H.coast(0.2);
    return { blown: SLVariants.shots.minesBlown - blown, left: SLVariants.mines.length };
  });
  assert.deepEqual(r, { blown: 1, left: 0 }, "the mine did not go off");
}

async function gunAndAmmo(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    H.deploy();
    const gun = SLArsenal.byId.hp1;
    const rig = G.weapon.rigs.rifle;
    const tip = rig.root.getObjectByName("hp1-tip");
    const out = {
      entry: { name: gun.name, kind: gun.kind, blurb: gun.blurb, unlockAfter: gun.unlockAfter, model: gun.model, pitch: gun.pitch, gain: gun.gain, recoilMul: gun.recoilMul },
      def: { ...gun.def },
      ammo: [G.weapon.ammo, G.weapon.reserve, G.weapon.magSize],
      loaded: tip.visible,
    };
    let start = null;
    let done = null;
    let frame = 0;
    const off = G.events.on("weapon:reload", (ev) => (ev.phase === "start" ? (start = frame) : ev.phase === "done" && (done = frame)));
    H.trigger();
    out.flying = SLHarpoon.bolts.length;
    T.sim(1, 1 / 60);
    out.empty = tip.visible;
    for (; frame < 400 && done === null; frame++) T.sim(1, 1 / 60);
    off();
    T.sim(1, 1 / 60);
    out.reload = (done - start) / 60;
    out.reloaded = [G.weapon.ammo, G.weapon.reserve, tip.visible];

    const time = (id) => {
      SLArsenal.equip(G, id, "pac4");
      G.weapon.equip("rifle");
      T.sim(90, 1 / 60);
      G.weapon.ammo = 0;
      let from = null;
      let to = null;
      let at = 0;
      const stop = G.events.on("weapon:reload", (ev) => (ev.phase === "start" ? (from = at) : ev.phase === "done" && (to = at)));
      for (; at < 400 && to === null; at++) T.sim(1, 1 / 60);
      stop();
      return { seconds: (to - from) / 60, own: G.weapon.rigs.rifle.reloadTime(!0) };
    };
    out.pac9 = time("pac9");
    T.sim(2, 1 / 60);
    out.tipOnOtherGun = tip.visible;
    return out;
  });
  assert.deepEqual(r.entry, {
    name: "HP-1 Gaff",
    kind: "Harpoon Gun",
    blurb: "One heavy bolt that goes through four enemies and any shield. Walk over it to take it back.",
    unlockAfter: "three-short",
    model: "harpoon",
    pitch: 0.55,
    gain: 1.1,
    recoilMul: 2.6,
  });
  assert.deepEqual(r.def, {
    fire: "harpoon",
    magSize: 1,
    reserve: 12,
    carry: { max: 12, box: 2 },
    rpm: 60,
    damage: 260,
    weak: 1.5,
    range: 160,
    auto: !1,
    adsTime: 0.24,
    reloadTime: 2.4,
    flashLight: 10,
    flashScale: 0.3,
    spread: { hip: 0.02, ads: 0.0008, moveHip: 0.012, moveAds: 0.003 },
  });
  assert.deepEqual(r.ammo, [1, 12, 1]);
  assert.equal(r.flying, 1, "the trigger fired no bolt");
  assert.deepEqual([r.loaded, r.empty, r.reloaded], [!0, !1, [1, 11, !0]], "the tip does not follow the ammo");
  assert.ok(Math.abs(r.reload - 2.4) <= 0.1, `reload took ${r.reload} s`);
  assert.ok(Math.abs(r.pac9.seconds - r.pac9.own) <= 0.05, `pac9 reload changed ${JSON.stringify(r.pac9)}`);
  assert.equal(r.tipOnOtherGun, !1, "the bolt tip shows on another gun");
  notes.push(`reload ${r.reload.toFixed(2)} s; the tip shows only while the gun is loaded`);
}

async function fullReload(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    H.deploy();
    let frame = 0;
    const shots = [];
    const phases = {};
    const offFire = G.events.on("weapon:fire", () => shots.push(frame));
    const offReload = G.events.on("weapon:reload", (ev) => (phases[ev.phase] = frame));
    const step = () => {
      T.sim(1, 1 / 60);
      frame++;
    };
    const press = () => {
      G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: !0 }));
      step();
      dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: !0 }));
    };
    press();
    while (shots.length < 2 && frame < 400) {
      press();
      for (let i = 0; i < 3; i++) step();
    }
    const out = { cycle: (shots[1] - shots[0]) / 60 };

    const late = (before) => {
      H.deploy();
      shots.length = 0;
      delete phases.start;
      delete phases.done;
      press();
      while (phases.start === undefined) step();
      const due = phases.start + Math.round((2.4 - before) * 60);
      while (frame < due) step();
      press();
      for (let i = 0; i < 90; i++) step();
      return { shots: shots.length, after: shots.length > 1 ? (shots[1] - phases.done) / 60 : null };
    };
    out.early = late(0.5);
    out.late = late(0.08);

    SLArsenal.equip(G, "pac9", "pac4");
    G.weapon.equip("rifle");
    T.sim(90, 1 / 60);
    G.weapon.ammo = 10;
    delete phases.magin;
    delete phases.done;
    G.weapon.reloadNow();
    while (phases.magin === undefined && frame < 3000) step();
    shots.length = 0;
    press();
    for (let i = 0; i < 12; i++) step();
    out.pac9 = { shots: shots.length, finished: phases.done !== undefined, state: G.weapon.state };
    offFire();
    offReload();
    return out;
  });
  assert.ok(r.cycle >= 2.6 && r.cycle <= 2.9, `pressing fire cut the reload: ${r.cycle} s between shots`);
  assert.equal(r.early.shots, 1, `a press 0.5 s before the end was remembered ${JSON.stringify(r.early)}`);
  assert.ok(r.late.shots === 2 && r.late.after >= 0 && r.late.after <= 0.1, `a press at the end was lost ${JSON.stringify(r.late)}`);
  assert.deepEqual([r.pac9.shots, r.pac9.finished, r.pac9.state === "reloading"], [1, !1, !1], `pac9 no longer cuts its reload ${JSON.stringify(r.pac9)}`);
  notes.push(`pressing fire does not cut the reload: ${r.cycle.toFixed(2)} s between shots; the pac9 still cuts its own`);
}

async function tipAfterClear(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    H.deploy();
    const tip = G.weapon.rigs.rifle.root.getObjectByName("hp1-tip");
    H.trigger();
    T.sim(1, 1 / 60);
    const empty = tip.visible;
    G.weapon.reset();
    SLSpecialFire.clear();
    return { empty, cleared: [H.slot().ammo, tip.visible] };
  });
  assert.deepEqual(r, { empty: !1, cleared: [1, !0] }, "the tip right after the harpoon is cleared");
  notes.push("clearing after a refill shows the tip at once");
}

async function lowAmmo(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    H.deploy();
    const cue = () => {
      G.hud.update(1 / 60);
      return document.querySelector(".h-cue").textContent;
    };
    const spare = [12, 5, 4, 1, 0].map((reserve) => {
      H.slot().reserve = reserve;
      return cue();
    });
    SLArsenal.equip(G, "pac9", "pac4");
    G.weapon.equip("rifle");
    T.sim(90, 1 / 60);
    G.weapon.ammo = 9;
    return { spare, carbine: cue() };
  });
  assert.deepEqual(r, { spare: ["", "", "Low ammo", "Low ammo", "Low ammo"], carbine: "Low ammo" }, "low ammo warning");
  notes.push("a loaded harpoon warns only at 4 spare bolts or fewer");
}

async function swapAndStats(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = H;
    const GRAVITY = 5;
    const SPEED = 80;
    const swapped = (target, prepare) => {
      H.deploy();
      const floor = 30;
      const feet = V(target.x + 32, floor, target.z);
      const platform = G.physics.addBox([feet.x - 1, floor - 0.5, feet.z - 1], [feet.x + 1, floor, feet.z + 1], {});
      T.place(feet.x, floor, feet.z);
      T.god();
      G.weapon.debug.ads = !0;
      T.sim(60, 1 / 60);
      const reset = prepare && prepare();
      const eye = G.player.eye;
      const flat = Math.hypot(target.x - eye.x, target.z - eye.z);
      const time = Math.hypot(flat, target.y - eye.y) / SPEED;
      G.player.yaw = Math.atan2(eye.x - target.x, eye.z - target.z);
      G.player.pitch = Math.atan2(target.y + 0.5 * GRAVITY * time * time - eye.y, flat);
      T.sim(1, 1 / 60);
      const range = eye.distanceTo(target);
      H.trigger();
      G.weapon.equip("pistol");
      for (let i = 0; i < 90; i++) {
        G.weapon.update(1 / 60);
        SLSpecialFire.update(1 / 60);
      }
      G.weapon.debug.ads = !1;
      G.physics.removeBox(platform);
      return { range, held: G.weapon.current, reset, run: JSON.parse(JSON.stringify(SLStats.current)) };
    };

    const barrel = G.explosives.items.find((b) => {
      if (!b.alive || b.kind !== "barrel") return !1;
      const eye = V(b.pos.x + 32, 31.7, b.pos.z);
      const d = b.pos.clone().sub(eye);
      const hit = G.physics.raycast(eye, d.clone().normalize(), d.length() + 1);
      return hit && hit.box === b.box;
    });
    const impacts = [];
    const off = G.events.on("impact", (e) => e.box && e.box === barrel.box && impacts.push(e.damage));
    const hp = barrel.hp;
    const atBarrel = swapped(barrel.pos.clone());
    off();
    const lost = hp - barrel.hp;

    let gull = null;
    const atGull = swapped(V(-20, 26, 0), () => {
      gull = H.gull(-20, 26, 0);
    });
    return { impacts, lost, barrel: atBarrel, gull: atGull, gullLost: 1e5 - gull.hp };
  });
  assert.ok(r.barrel.range > 35 && r.barrel.range < 50, `range ${r.barrel.range}`);
  assert.equal(r.barrel.held, "pistol");
  assert.deepEqual(r.impacts, [260], "the barrel did not take the bolt");
  assert.equal(r.lost, 260, "the barrel did not lose the bolt's damage");
  assert.equal(r.barrel.run.guns.hp1.shots, 1);
  assert.equal(r.gullLost, 260, "the gull did not take the bolt");
  const { hp1, pac4 = { shots: 0, hits: 0, dmg: 0 } } = r.gull.run.guns;
  assert.deepEqual([hp1.shots, hp1.hits, hp1.dmg], [1, 1, 260], `stats ${JSON.stringify(r.gull.run.guns)}`);
  assert.deepEqual([pac4.shots, pac4.hits, pac4.dmg], [0, 0, 0], "the sidearm was credited");
  assert.deepEqual([hp1.range.far[0], hp1.range.near[0]], [1, 0], "the hit distance is not the shot's range");
  notes.push("a bolt that lands after a swap still counts for the harpoon");
}

async function clearing(page) {
  const fired = () =>
    page.evaluate(() => {
      const { V } = H;
      H.shoot(V(-20, 30, 0), V(1, 0, 0));
      H.shoot(V(0, 2, 6), V(0, -1, 0));
      H.coast(0.05);
      return SLHarpoon.bolts.length;
    });
  const left = () =>
    page.evaluate(() => {
      let meshes = 0;
      __G.scene.getObjectByName("harpoon").traverse((o) => o.isMesh && meshes++);
      return [SLHarpoon.bolts.length, meshes];
    });
  await page.evaluate(() => H.deploy());
  assert.equal(await fired(), 2);
  await page.evaluate(() => document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click());
  assert.deepEqual(await left(), [0, 0], "quitting to the title keeps bolts");
  await page.evaluate(() => H.deploy());
  assert.equal(await fired(), 2);
  await page.evaluate(() => __G.game.start({ skipIntro: !0, mode: "mission" }));
  assert.deepEqual(await left(), [0, 0], "a restart keeps bolts");
}

async function beach(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { walk: "island" } });
  await page.evaluate(helpers);
  const r = await page.evaluate(async () => {
    const G = __G;
    const { V } = H;
    await G.game.start({ skipIntro: !0, mode: "mission" });
    T.god();
    SLArsenal.equip(G, "hp1", "pac4");
    G.weapon.equip("rifle");
    T.sim(90, 1 / 60);
    const { reach, ISLE, shoreHeight, SEA_Y } = SLFulmar;
    const down = new G.THREE.Raycaster();
    const drawnAt = (x, z) => {
      down.set(V(x, 20, z), V(0, -1, 0));
      const hit = down.intersectObject(G.level.root, !0).find((h) => h.object.material.name.startsWith("island_"));
      return hit ? hit.point.y : -Infinity;
    };
    const spot = (degrees, radius) => {
      const a = (degrees * Math.PI) / 180;
      const r = radius / reach(Math.cos(a), Math.sin(a));
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const fallAt = ([x, z]) => {
      SLSpecialFire.clear();
      const post = G.physics.addBox([x - 1, -2, z], [x + 1, 3, z + 0.1], { surface: "metal" });
      const bolt = H.shoot(V(x, 1.5, z - 1), V(0, 0, 1));
      H.coast(0.1);
      const stuck = bolt.state;
      G.physics.removeBox(post);
      H.coast(2);
      return { stuck, state: bolt.state, listed: SLHarpoon.bolts.includes(bolt), y: bolt.pos.y, drawn: drawnAt(bolt.pos.x, bolt.pos.z) };
    };
    const radius = [0.88, 0.9, 0.92, 0.94].find((v) => {
      const [x, z] = spot(100, v);
      return v > ISLE.walk && shoreHeight(x, z) < -0.3 && shoreHeight(x, z) > SEA_Y + 0.3;
    });
    return { radius, sand: fallAt(spot(100, radius)), sea: fallAt(spot(100, 1.3)) };
  });
  assert.ok(r.radius, "no sloping beach to test on");
  assert.deepEqual([r.sand.stuck, r.sand.state, r.sand.listed], ["stuck", "lying", !0], JSON.stringify(r.sand));
  assert.ok(Math.abs(r.sand.y - r.sand.drawn - 0.03) < 0.1, `on the beach it lies at ${r.sand.y}, the sand is drawn at ${r.sand.drawn}`);
  assert.equal(r.sea.listed, !1, `a bolt over the sea is not lost ${JSON.stringify(r.sea)}`);
  assert.deepEqual(errors, []);
  await page.close();
  notes.push(`a bolt that falls on the beach lies on the sand at ${r.sand.y.toFixed(2)} m, and over the sea it is lost`);
}

module.exports = {
  name: "harpoon",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    await page.evaluate(helpers);
    for (const part of [gunAndAmmo, fullReload, tipAfterClear, lowAmmo, flight, redirect, shieldAndBosses, walls, mines, swapAndStats, clearing]) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    await beach(browser, notes);
    return notes;
  },
};
