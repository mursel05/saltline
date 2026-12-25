const assert = require("assert/strict");
const { openGame } = require("../harness");

function helpers() {
  const G = __G;
  const V = (x, y, z) => new G.THREE.Vector3(x, y, z);
  const L = (window.L = {
    V,
    deploy() {
      SLCampaign.state.op = "first-light";
      G.game.start({ skipIntro: !0, mode: "mission" });
      SLStealth.settle();
      T.sim(5, 1 / 60);
      T.god();
      G.enemies.clear();
      T.tp(-3, 6);
      SLArsenal.equip(G, "gl4", "pac4");
      G.weapon.equip("rifle");
      T.sim(90, 1 / 60);
      L.booms.length = 0;
    },
    booms: [],
    serial: 1000,
    shoot(origin, dir) {
      SLSpecialFire.fire("grenade", {
        id: ++L.serial,
        gun: "gl4",
        ads: !1,
        origin: origin.clone(),
        dir: dir.clone().normalize(),
        muzzle: origin.clone().add(V(0.1, -0.1, 0)),
        def: G.weapon.rigs.rifle.def,
      });
      return SLLauncher.grenades[SLLauncher.grenades.length - 1];
    },
    burst(at) {
      const g = L.shoot(at, V(0, 0, -1));
      g.vel.set(0, 0, 0);
      g.gravity = 0;
      g.age = 2.5;
      SLSpecialFire.update(1 / 60);
    },
    coast(seconds) {
      for (let i = 0; i < Math.round(seconds * 60); i++) SLSpecialFire.update(1 / 60);
    },
    enemy(kind, x, y, z) {
      const e = G.enemies.spawn(kind, V(x, y, z), { passive: !0, state: "patrol" });
      e.pos.set(x, y, z);
      e.hp = 1e5;
      return e;
    },
    lost: (e) => 1e5 - e.hp,
    face(target) {
      const p = G.player;
      const d = target.clone().sub(p.eye);
      p.yaw = Math.atan2(-d.x, -d.z);
      p.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      T.sim(1, 1 / 60);
    },
    trigger() {
      G.renderer.domElement.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: !0 }));
      T.sim(1, 1 / 60);
      dispatchEvent(new MouseEvent("mouseup", { button: 0, bubbles: !0 }));
    },
    left() {
      let meshes = 0;
      const root = G.scene.getObjectByName("launcher");
      root && root.traverse((o) => o.isMesh && meshes++);
      return [SLLauncher.grenades.length, meshes];
    },
  });
  G.events.on("explosion", (e) => L.booms.push({ x: e.pos.x, y: e.pos.y, z: e.pos.z, size: e.size }));
}

async function gun(page) {
  const r = await page.evaluate(() => {
    L.deploy();
    const g = SLArsenal.byId.gl4;
    if (!g) return null;
    const { name, kind, blurb, unlockAfter, model, pitch, gain, recoilMul, def } = g;
    const root = __G.weapon.rigs.rifle.root;
    return { entry: { name, kind, blurb, unlockAfter, model, pitch, gain, recoilMul }, def: { ...def }, ammo: [__G.weapon.ammo, __G.weapon.reserve, __G.weapon.magSize], shown: root.visible };
  });
  assert.ok(r, "there is no gl4 in the gun table");
  assert.deepEqual(r.entry, {
    name: "GL-4 Depth Charge",
    kind: "Grenade Launcher",
    blurb: "Four grenades that bounce once. Clears what hides behind cover, and hurts you too.",
    unlockAfter: "landfall",
    model: "launcher",
    pitch: 0.5,
    gain: 1,
    recoilMul: 1.8,
  });
  assert.deepEqual(r.def, {
    fire: "grenade",
    magSize: 4,
    reserve: 12,
    carry: { max: 12, box: 4 },
    rpm: 75,
    damage: 130,
    range: 80,
    auto: !1,
    adsTime: 0.22,
    flashLight: 12,
    flashScale: 0.4,
    spread: { hip: 0.02, ads: 0.004 },
  });
  assert.deepEqual(r.ammo, [4, 12, 4]);
}

async function direct(page, notes) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    const hit = (kind, y) => {
      SLSpecialFire.clear();
      __G.enemies.clear();
      L.booms.length = 0;
      const e = L.enemy(kind, -20, 30, 0);
      const origin = V(-20, 30 + y, 10);
      const flight = 10 / 28;
      L.shoot(origin, V(0, (0.5 * 13 * flight * flight - 0.08 * 28 * flight) / 10, -1));
      L.coast(0.6);
      return { lost: L.lost(e), booms: L.booms.length, left: L.left() };
    };
    return { gull: hit("gull", 0), hound: hit("hound", 0.55) };
  });
  for (const kind of ["gull", "hound"]) {
    assert.ok(r[kind].lost >= 100, `a ${kind} hit directly lost ${r[kind].lost}`);
    assert.equal(r[kind].booms, 1);
    assert.deepEqual(r[kind].left, [0, 0]);
  }
  notes.push(`a direct hit costs a Gull ${Math.round(r.gull.lost)} and a Hound ${Math.round(r.hound.lost)}`);
}

async function flight(page) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    const g = L.shoot(V(-20, 60, 0), V(1, 0, 0));
    const start = { vx: g.vel.x, vy: g.vel.y };
    L.coast(1);
    const at = { x: g.pos.x + 20, y: g.pos.y - 60 };
    L.coast(1.45);
    const before = L.booms.length;
    L.coast(0.1);
    return { start, at, before, after: L.booms.length, size: L.booms[0] && L.booms[0].size, left: L.left() };
  });
  assert.ok(Math.abs(r.start.vx - 28) < 1e-6 && Math.abs(r.start.vy - 2.24) < 1e-6, JSON.stringify(r.start));
  assert.ok(Math.abs(r.at.x - 28) < 0.05 && Math.abs(r.at.y - (2.24 - 6.5)) < 0.05, `after a second ${JSON.stringify(r.at)}`);
  assert.deepEqual([r.before, r.after], [0, 1], "it does not go off after 2.5 s");
  assert.equal(r.size, 1.1);
  assert.deepEqual(r.left, [0, 0]);
}

async function bounce(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = L;
    L.deploy();
    const angle = (50 * Math.PI) / 180;
    const eye = V(-20, 31.6, 0);
    const aim = V(Math.cos(angle), 0, Math.sin(angle));
    const face = eye.x + 6 * aim.x;
    const floor = G.physics.addBox([-30, 29, -5], [-10, 30, 20], { surface: "metal" });
    const wall = G.physics.addBox([face, 30, -3], [face + 0.5, 34, 14], { surface: "metal" });
    const grenade = L.shoot(eye, aim);
    let last = grenade.vel.clone();
    let bounces = 0;
    let kept = 0;
    for (let i = 0; i < 700 && SLLauncher.grenades.length; i++) {
      SLSpecialFire.update(1 / 240);
      if (grenade.vel.x < 0 && last.x > 0) {
        bounces++;
        kept = grenade.vel.length() / last.length();
      }
      last = grenade.vel.clone();
    }
    const land = L.booms[0];
    const out = { bounces, kept, booms: L.booms.length, land, back: land && face - land.x };
    if (!land) return out;
    L.booms.length = 0;

    const crate = G.physics.addBox([land.x - 3, 30, land.z * 0.6], [land.x + 1.4, 32, land.z * 0.6 + 0.3], { surface: "wood" });
    const foe = L.enemy("hound", land.x, 30, land.z + 2);
    out.seen = G.physics.lineOfSight(eye, foe.pos.clone().setY(30.5));
    L.shoot(eye, aim);
    L.coast(2.6);
    out.hidden = { lost: L.lost(foe), booms: L.booms.length, at: L.booms[0], away: Math.hypot(land.x - foe.pos.x, land.z - foe.pos.z) };
    for (const b of [floor, wall, crate]) G.physics.removeBox(b);
    return out;
  });
  assert.equal(r.bounces, 1, `it bounced ${r.bounces} times`);
  assert.ok(Math.abs(r.kept - 0.45) < 0.02, `the bounce kept ${r.kept} of the speed`);
  assert.equal(r.booms, 1, "it did not go off at the next contact");
  assert.ok(r.back > 1 && r.land.y < 30.5, `it went off at ${JSON.stringify(r.land)}`);
  assert.equal(r.seen, !1, `the enemy is in view ${JSON.stringify(r)}`);
  assert.ok(Math.abs(r.hidden.away - 2) < 0.2, `the enemy stands ${r.hidden.away} m away`);
  assert.ok(r.hidden.booms === 1 && r.hidden.lost > 40, `the enemy behind the crate ${JSON.stringify(r)}`);
  notes.push(`off a wall 6 m away it keeps ${Math.round(r.kept * 100)}% of its speed and costs a hidden Hound 2 m from the landing ${Math.round(r.hidden.lost)}`);
}

async function edges(page) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = L;
    L.deploy();
    const at = V(-20, 40, 0);
    const near = L.enemy("gull", -20, 40, 4.4);
    const far = L.enemy("gull", -20, 40, -4.6);
    const behind = L.enemy("gull", -17, 40, 0);
    const open = L.enemy("gull", -23, 40, 0);
    const wall = G.physics.addBox([-18.6, 37, -2], [-18.4, 43, 2], { surface: "metal" });
    L.burst(at);
    G.physics.removeBox(wall);
    return { near: L.lost(near), far: L.lost(far), behind: L.lost(behind), open: L.lost(open) };
  });
  assert.ok(r.near > 0, "an enemy at 4.4 m is not hurt");
  assert.equal(r.far, 0, "an enemy at 4.6 m is hurt");
  assert.equal(r.behind, 0, "the blast goes through a wall");
  assert.ok(r.open > 30, `an enemy at 3 m lost ${r.open}`);
}

async function player(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = L;
    L.deploy();
    const p = G.player;
    const at = () => p.pos.clone().add(V(0, 1, -1));
    p.invulnerable = !1;
    p.health = p.maxHealth;
    L.burst(at());
    const lost = p.maxHealth - p.health;
    p.health = 5;
    L.burst(at());
    const dead = !p.alive;
    T.sim(1, 1 / 60);
    const run = SLStats.finish("dead");
    return { lost, dead, reason: (run || JSON.parse(localStorage["saltline.runs"]).runs.pop()).reason };
  });
  assert.ok(r.lost >= 35 && r.lost <= 65, `a blast 1 m away cost the player ${r.lost}`);
  assert.ok(r.dead, "the player survived with 5 health");
  assert.match(r.reason, /explosion/i);
  notes.push(`a blast 1 m away costs the player ${Math.round(r.lost)}`);
}

async function closeWall(page) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = L;
    L.deploy();
    G.player.yaw = 0;
    G.player.pitch = 0;
    T.sim(1, 1 / 60);
    const eye = G.player.eye.clone();
    const wall = G.physics.addBox([eye.x - 2, eye.y - 2, eye.z - 0.3], [eye.x + 2, eye.y + 2, eye.z - 0.2], { surface: "metal" });
    const behind = L.enemy("gull", eye.x, eye.y, eye.z - 1.5);
    L.trigger();
    const fired = SLLauncher.grenades.length + L.booms.length;
    let deepest = Infinity;
    for (let i = 0; i < 200 && SLLauncher.grenades.length; i++) {
      deepest = Math.min(deepest, SLLauncher.grenades[0].pos.z - wall.max.z);
      SLSpecialFire.update(1 / 60);
    }
    G.physics.removeBox(wall);
    return { fired, deepest, boom: L.booms[0] && L.booms[0].z - wall.max.z, behind: L.lost(behind) };
  });
  assert.equal(r.fired, 1, "the trigger fired no grenade");
  assert.ok(r.deepest > 0, `the grenade went ${r.deepest} m into the wall`);
  assert.ok(r.boom > 0, "it went off behind the wall");
  assert.equal(r.behind, 0, "an enemy behind the wall was hurt");
}

async function water(page) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    L.shoot(V(33, 2, 0), V(1, -0.5, 0));
    L.coast(3);
    return { booms: L.booms.length, left: L.left() };
  });
  assert.deepEqual(r, { booms: 0, left: [0, 0] }, "a grenade in the sea went off or stayed");
}

async function objects(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = L;
    L.deploy();
    const barrel = G.explosives.items.find((b) => b.alive && b.kind === "barrel");
    const before = barrel.fuse;
    L.burst(barrel.pos.clone().add(V(0, 1.5, 0)));
    const lit = before < 0 && barrel.fuse >= 0;

    const op = SLOperations.OPS.find((o) => o.id === "first-light");
    const tasks = op.tasks;
    op.tasks = [{ type: "nests", sites: [[-3, -4, 0]] }];
    try {
      L.deploy();
      const site = SLMissions.current.sites[0];
      const hp = site.hp;
      L.burst(site.pos.clone().add(V(0, 0, 2.5)));
      const out = { lit, dock: hp - site.hp };
      const other = SLMissions.current.sites[0];
      other.hp = hp;
      SLThrow.frag(site.pos.clone().add(V(0, -0.25, 2.5)));
      return { ...out, frag: hp - other.hp };
    } finally {
      op.tasks = tasks;
    }
  });
  assert.ok(r.lit, "a barrel 1.5 m away was not set off");
  assert.ok(r.dock > 0, "a kennel dock was not hurt");
  assert.ok(r.frag > 0, "a frag no longer hurts a kennel dock");
  notes.push(`a barrel is set off and a kennel dock 2.5 m away loses ${Math.round(r.dock)} (a frag ${Math.round(r.frag)})`);
}

async function mines(page) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    const mine = SLVariants.lay(-3, 0);
    const from = mine.pos.clone().add(V(0, 1.5, 2));
    const blown = SLVariants.shots.minesBlown;
    const way = mine.pos.clone().sub(from);
    const time = way.length() / 28;
    way.normalize();
    way.y += (0.5 * 13 * time) / 28 - 0.08;
    L.shoot(from, way);
    for (let i = 0; i < 60; i++) {
      SLSpecialFire.update(1 / 60);
      SLVariants.update(1 / 60);
    }
    return { blown: SLVariants.shots.minesBlown - blown, left: SLVariants.mines.length, grenades: SLLauncher.grenades.length };
  });
  assert.deepEqual(r, { blown: 1, left: 0, grenades: 0 });
}

async function albatross(page) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    for (const x of [...SLBosses.list]) x._deactivate();
    SLBosses.spawn("albatross", [-3, 0], { hp: 9000 });
    const b = SLBosses.list[0];
    for (let i = 0; i < 400 && b.state === "intro"; i++) b._update(0.05);
    b.pos.set(-3, 30, 0);
    const hits = __G.combat.stats.hits;
    const shot = (shield) => {
      b.shield = shield;
      const hp = b.hp;
      L.shoot(V(-3, 30, 12), V(0, 0.02, -1));
      L.coast(0.8);
      return hp - b.hp;
    };
    const out = { shielded: shot(!0), counted: __G.combat.stats.hits - hits, open: shot(!1), booms: L.booms.length };
    for (const x of [...SLBosses.list]) x._deactivate();
    return out;
  });
  assert.equal(r.shielded, 0, "the Albatross shield let the blast through");
  assert.equal(r.counted, 0, "a shot the shield stopped counts as a hit");
  assert.ok(r.open > 0, "the Albatross without its shield took no damage");
  assert.equal(r.booms, 2);
}

async function bossDirect(page, notes) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    const stand = (kind) => {
      SLSpecialFire.clear();
      __G.enemies.clear();
      for (const x of [...SLBosses.list]) x._deactivate();
      SLBosses.spawn(kind, [-3, 0], { hp: 9000 });
      const b = SLBosses.list[0];
      for (let i = 0; i < 400 && b.state === "intro"; i++) b._update(0.05);
      b.pos.set(-3, 30, 0);
      return b;
    };
    const direct = (kind, height, shield) => {
      const b = stand(kind);
      b.shield = shield;
      const hp = b.hp;
      const flight = 10 / 28;
      L.shoot(V(-3, 30 + height, 12), V(0, (0.5 * 13 * flight * flight - 0.08 * 28 * flight) / 10, -1));
      L.coast(0.8);
      return Math.round((hp - b.hp) * 100) / 100;
    };
    const out = { mastiff: direct("mastiff", 1.4), albatross: direct("albatross", 0, !1), shielded: direct("albatross", 0, !0) };
    const b = stand("mastiff");
    const hp = b.hp;
    SLThrow.frag(b.pos.clone().add(V(0, 0, 2)));
    out.frag = hp - b.hp;
    out.fragWant = 200 * (1 - Math.hypot(0.25, 2) / 7) * 0.7;
    for (const x of [...SLBosses.list]) x._deactivate();
    return out;
  });
  assert.deepEqual([r.mastiff, r.albatross, r.shielded], [130, 130, 0], `a direct hit on a boss ${JSON.stringify(r)}`);
  assert.ok(Math.abs(r.frag - r.fragWant) < 0.5, `a frag counts differently on a boss ${JSON.stringify(r)}`);
  notes.push("a direct hit costs either boss 130; a raised shield still blocks it");
}

async function mineDeath(page) {
  const r = await page.evaluate(() => {
    const { V } = L;
    L.deploy();
    const p = __G.player;
    const mine = SLVariants.lay(-3, 0);
    T.tp(-3, -1.2);
    const from = mine.pos.clone().add(V(0, 1.5, 2));
    const way = mine.pos.clone().sub(from);
    const time = way.length() / 28;
    way.normalize();
    way.y += (0.5 * 13 * time) / 28 - 0.08;
    p.invulnerable = !1;
    p.health = 1;
    L.booms.length = 0;
    L.shoot(from, way);
    L.coast(1);
    return { alive: p.alive, booms: L.booms.length, left: L.left() };
  });
  assert.deepEqual(r, { alive: !1, booms: 1, left: [0, 0] }, "after a mine kills the player");
}

async function stats(page, notes) {
  const r = await page.evaluate(() => {
    const G = __G;
    const { V } = L;
    L.deploy();
    T.tp(-35, 6);
    T.sim(1, 1 / 60);
    const ahead = V(-Math.sin(1.178), 0, -Math.cos(1.178));
    const spot = G.player.eye.clone().addScaledVector(ahead, 6);
    const foes = [-1, 0, 1].map((side) => L.enemy("gull", spot.x - ahead.z * side, spot.y, spot.z + ahead.x * side));
    const before = { ...G.combat.stats };
    L.face(spot);
    L.trigger();
    L.coast(1);
    const shot = { shots: G.combat.stats.shots - before.shots, hits: G.combat.stats.hits - before.hits };
    const run = JSON.parse(JSON.stringify(SLStats.current));
    const lost = foes.map(L.lost);

    G.enemies.clear();
    const at = V(-20, 40, 0);
    L.enemy("gull", -20, 40, 2);
    L.enemy("gull", -20, 40, -2);
    const hits = G.combat.stats.hits;
    SLThrow.frag(at);
    const after = JSON.parse(JSON.stringify(SLStats.current));
    return { lost, shot, gun: run.guns.gl4, grenades: run.grenades, frag: { combat: G.combat.stats.hits - hits, grenades: after.grenades.hits, gun: after.guns.gl4.hits } };
  });
  assert.ok(r.lost.every((x) => x > 0), `not all three were hurt ${JSON.stringify(r.lost)}`);
  assert.deepEqual(r.shot, { shots: 1, hits: 1 }, "the accuracy counts it wrong");
  assert.deepEqual([r.gun.shots, r.gun.hits], [1, 1]);
  const sum = r.lost.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(r.gun.dmg - sum) < 0.5, `credited ${r.gun.dmg} of ${sum}`);
  assert.equal(r.grenades.hits, 0, "the launcher was counted as a thrown grenade");
  assert.deepEqual(r.frag, { combat: 0, grenades: 2, gun: 1 }, "a frag counts differently");
  notes.push("one shot into three enemies is one shot and one hit for the gl4");
}

async function clearing(page) {
  const fired = () =>
    page.evaluate(() => {
      const { V } = L;
      L.shoot(V(-20, 30, 0), V(0, 1, 0));
      L.shoot(V(0, 30, 6), V(0, 1, 0));
      L.coast(0.05);
      return L.left()[0];
    });
  const quiet = () =>
    page.evaluate(() => {
      const left = L.left();
      L.booms.length = 0;
      L.coast(3);
      return [...left, L.booms.length];
    });
  await page.evaluate(() => L.deploy());
  assert.equal(await fired(), 2);
  await page.evaluate(() => document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click());
  assert.deepEqual(await quiet(), [0, 0, 0], "quitting to the title keeps a grenade");

  await page.evaluate(() => L.deploy());
  assert.equal(await fired(), 2);
  await page.evaluate(() => {
    __G.player.invulnerable = !1;
    __G.player.damage(1e4, null, "gull");
  });
  assert.deepEqual(await quiet(), [0, 0, 0], "dying keeps a grenade");

  await page.evaluate(() => L.deploy());
  assert.equal(await fired(), 2);
  await page.evaluate(() => T.start("quiet-boarding"));
  assert.equal(await page.evaluate(() => SLAreas.current), "ship");
  assert.deepEqual(await quiet(), [0, 0, 0], "swapping the area keeps a grenade");
}

module.exports = {
  name: "launcher",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1" } });
    await page.evaluate(helpers);
    for (const part of [gun, direct, flight, bounce, edges, player, closeWall, water, objects, mines, albatross, bossDirect, stats, mineDeath, clearing]) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
