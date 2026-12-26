const assert = require("assert/strict");
const { openGame } = require("../harness");

const OLD_BOSSES = {
  mastiff: { direct: 130, "launcher 2": 50.1, "frag 2": 99.55, "launcher 3.5": 19.96, "frag 3.5": 69.74, arc: 3.85, "arc aside": 7.7, "arc jump": 1.93, harpoon: 91, melee: 52.5 },
  albatross: { direct: 130, "launcher 2": 39.37, "frag 2": 78.22, "launcher 3.5": 15.68, "frag 3.5": 54.8, arc: 6.05, "arc aside": 6.05, "arc jump": 3.02, harpoon: 143, melee: 41.25 },
  shielded: { direct: 0, "launcher 2": 0, "frag 2": 0, "launcher 3.5": 0, "frag 3.5": 0, arc: 0, "arc aside": 0, "arc jump": 0, harpoon: 0, melee: 0 },
  hound: { direct: 106.79, "launcher 2": 71.58, "frag 2": 142.22, "launcher 3.5": 28.52, "frag 3.5": 99.63, arc: 11, "arc aside": 11, "arc jump": 5.5, harpoon: 260, melee: 75 },
  gull: { direct: 121.35, "launcher 2": 71.58, "frag 2": 142.22, "launcher 3.5": 28.52, "frag 3.5": 99.63, arc: 11, "arc aside": 11, "arc jump": 5.5, harpoon: 260, melee: 75 },
};

function helpers() {
  const G = __G;
  const { THREE, enemies, combat, events } = G;
  const V = (...a) => new THREE.Vector3(...a);
  const AT = [38, 10, 12];
  const spot = (x, y, z) => V(AT[0] + x, AT[1] + y, AT[2] + z);
  const heard = [];
  let shots = 0;
  let sparks = 0;
  const realSparks = G.fx.sparks;
  G.fx.sparks = (...a) => (sparks++, realSparks.apply(G.fx, a));
  events.on("impact", (e) => e.part === "shield" && sparks++);
  events.on("player:hitEnemy", (e) => heard.push({ part: e.part, damage: e.damage }));

  const P = {
    V,
    spot,
    boss: null,
    begin(parts) {
      enemies.clear();
      const pos = V(AT[0], 0, AT[2]);
      SLBosses.register("test-parts", () => {
        const boss = { isBoss: true, kind: "test-parts", type: "test-parts", title: "TEST", alive: true, active: true, mode: "engage", modeT: 0, lastKnown: V(), yaw: 0, hp: 1e6, maxHp: 1e6, pos, group: new THREE.Group(), hits: [] };
        boss.hitParts = () => parts.map(({ part, at, radius = 1, open }) => ({ part, center: spot(...at), radius, open }));
        boss.damage = (amount, point, dir, part) => {
          boss.hits.push([part, +amount.toFixed(3)]);
          boss.hp -= amount;
          return false;
        };
        boss._update = () => {};
        boss._deactivate = () => {
          boss.active = boss.alive = false;
          enemies.list.splice(enemies.list.indexOf(boss), 1);
        };
        return boss;
      });
      return (P.boss = SLBosses.spawn("test-parts", [0, 0]));
    },
    after(attack) {
      const { boss } = P;
      boss.hits.length = 0;
      heard.length = 0;
      sparks = 0;
      const before = combat.stats.hits;
      attack();
      return { hits: boss.hits.slice(), sparked: sparks > 0, heard: heard.slice(), counted: combat.stats.hits - before };
    },
    special(id, origin, dir) {
      const { def } = SLArsenal.byId[id];
      SLSpecialFire.fire(def.fire, { id: `test-${++shots}`, gun: id, ads: false, origin: origin.clone(), dir: dir.clone().normalize(), muzzle: origin.clone(), def });
      for (let i = 0; i < 300; i++) SLSpecialFire.update(1 / 60);
      SLSpecialFire.clear();
    },
    blast(at, id) {
      const { radius, size, damage } = id === "frag" ? SLThrow.SPEC.frag : { ...SLLauncher.SPEC, damage: SLArsenal.byId.gl4.def.damage };
      const shot = id === "frag" ? undefined : { id: `test-${++shots}`, gun: id, ads: false, origin: at.clone() };
      SLThrow.blast(at.clone(), { radius, damage, size, source: id === "frag" ? "frag" : "launcher", shot });
    },
    helper(x, y, z) {
      const gull = enemies.spawn("gull", spot(x, y, z), { state: "alert" });
      gull.pos.copy(spot(x, y, z));
      gull.hp = 1e6;
      gull._update = () => {};
      return gull;
    },
    rifle: (from, to) => combat.playerShot(from, to.clone().sub(from).normalize(), { damage: 20 }),
    melee: (from, to) => combat.playerMelee(from, to.clone().sub(from).normalize()),
  };
  window.P = P;
}

function oldBosses() {
  const { enemies, combat } = __G;
  const out = {};
  const at = [38, 12];
  for (const [name, kind, setup] of [
    ["mastiff", "mastiff", {}],
    ["albatross", "albatross", { shield: false }],
    ["shielded", "albatross", { shield: true }],
    ["hound", null, {}],
    ["gull", null, {}],
  ]) {
    const rows = {};
    const run = (label, attack) => {
      enemies.clear();
      const e = kind ? SLBosses.spawn(kind, at) : enemies.spawn(name, P.V(at[0], name === "gull" ? 4 : 0, at[1]), { state: "alert" });
      Object.assign(e, { state: "test", mode: "engage", hp: 1e5, _update() {} }, setup);
      kind === "albatross" && e.pos.set(at[0], 6, at[1]);
      const mid = e.pos.clone().setY(e.pos.y + (e.hitY ?? (name === "hound" ? 0.6 : 0)));
      attack(e, mid);
      rows[label] = +(1e5 - e.hp).toFixed(2);
      e.active && e._deactivate();
    };
    const from = (mid, d) => mid.clone().add(P.V(0, 0, d));
    const toward = P.V(0, 0, -1);
    run("direct", (e, mid) => P.special("gl4", from(mid, 3), toward));
    for (const d of [2, 3.5]) {
      run(`launcher ${d}`, (e) => P.blast(e.pos.clone().add(P.V(0, 0.3, d)), "gl4"));
      run(`frag ${d}`, (e) => P.blast(e.pos.clone().add(P.V(0, 0.3, d)), "frag"));
    }
    run("arc", (e, mid) => P.special("ac2", from(mid, 5), toward));
    run("arc aside", (e, mid) => P.special("ac2", from(mid, 8), P.V(Math.sin(0.1), 0, -Math.cos(0.1))));
    run("arc jump", (e, mid) => {
      const gull = P.helper(0, 0, 0);
      gull.pos.copy(mid).add(P.V(0, 0, 3.5));
      P.special("ac2", from(mid, 8), toward);
    });
    run("harpoon", (e, mid) => P.special("hp1", from(mid, 5), toward));
    run("melee", (e, mid) => combat.playerMelee(P.V(mid.x, e.pos.y + 1.6, mid.z + 2), toward));
    out[name] = rows;
  }
  enemies.clear();
  return out;
}

function attacks() {
  const { V, spot } = P;
  const place = { open: [0, 0, 0], closed: [12, 0, 0] };
  const near = (part, d) => spot(...place[part]).add(V(0, 0, 1 + d));
  const middle = (part) => spot(...place[part]);
  const aside = (from, to, angle) => to.clone().sub(from).normalize().applyAxisAngle(V(0, 1, 0), angle);
  const weapons = {
    rifle: { hit: (p) => P.rifle(near(p, 20), middle(p)), miss: () => P.rifle(near("open", 20).add(V(5, 0, 0)), middle("open").add(V(5, 0, 0))) },
    harpoon: { hit: (p) => P.special("hp1", near(p, 4), V(0, 0, -1)), miss: () => P.special("hp1", near("open", 4).add(V(5, 0, 0)), V(0, 0, -1)) },
    direct: { hit: (p) => P.special("gl4", near(p, 4), V(0, 0, -1)), miss: () => P.special("gl4", near("open", 4).add(V(6, 0, 0)), V(0, 0, 1)) },
    splash: { hit: (p) => P.blast(near(p, 1), "gl4"), miss: () => P.blast(near("open", SLLauncher.SPEC.radius + 0.2), "gl4") },
    frag: { hit: (p) => P.blast(near(p, 2), "frag"), miss: () => P.blast(near("open", SLThrow.SPEC.frag.radius + 0.2), "frag") },
    "arc on the part": { hit: (p) => P.special("ac2", near(p, 6), V(0, 0, -1)), miss: () => P.special("ac2", near("open", 9.3), V(0, 0, -1)) },
    "arc by aim": {
      hit: (p) => P.special("ac2", near(p, 8), aside(near(p, 8), middle(p), 0.16)),
      miss: () => P.special("ac2", near("open", 8), aside(near("open", 8), middle("open"), 0.3)),
    },
    "arc jump": {
      hit: (p) => {
        const gull = P.helper(place[p][0], 0, 5);
        P.special("ac2", spot(place[p][0], 0, 10), V(0, 0, -1));
        gull._deactivate();
        gull.alive = false;
        __G.enemies.list.splice(__G.enemies.list.indexOf(gull), 1);
      },
      miss: () => {
        const gull = P.helper(0, 0, 6.4);
        P.special("ac2", spot(0, 0, 11.4), V(0, 0, -1));
        gull._deactivate();
        gull.alive = false;
        __G.enemies.list.splice(__G.enemies.list.indexOf(gull), 1);
      },
    },
    melee: { hit: (p) => P.melee(near(p, 1.5), middle(p)), miss: () => P.melee(near("open", 2.6), middle("open")) },
  };
  const out = {};
  for (const [name, { hit, miss }] of Object.entries(weapons)) {
    P.begin([
      { part: "joint", at: place.open, open: true },
      { part: "shell", at: place.closed, open: false },
    ]);
    out[name] = { open: P.after(() => hit("open")), closed: P.after(() => hit("closed")), miss: P.after(miss) };
  }
  return { out, launcher: SLLauncher.SPEC.radius, frag: SLThrow.SPEC.frag };
}

async function everyWeapon(page, notes) {
  const { out, launcher, frag } = await page.evaluate(attacks);
  const expected = {
    rifle: 20,
    harpoon: 260,
    direct: 130,
    splash: 130 * (1 - 1 / launcher),
    frag: frag.damage * (1 - 2 / frag.radius),
    "arc on the part": 11,
    "arc by aim": 11,
    "arc jump": 5.5,
    melee: 75,
  };
  for (const [name, { open, closed, miss }] of Object.entries(out)) {
    assert.deepEqual(open.hits.map(([part]) => part), ["joint"], `${name}: the open part takes ${JSON.stringify(open.hits)}`);
    assert.ok(Math.abs(open.hits[0][1] - expected[name]) < 0.01, `${name}: the open part takes ${open.hits[0][1]}, not ${expected[name]}`);
    assert.ok(open.heard.some((h) => h.part === "joint"), `${name}: the hit is not reported under the part's name`);
    assert.deepEqual(closed.hits, [], `${name}: the closed part takes damage`);
    assert.ok(closed.sparked, `${name}: the closed part gives no spark`);
    assert.deepEqual([closed.heard.filter((h) => h.part !== "body"), closed.counted], [[], name === "arc jump" ? 1 : 0], `${name}: a closed part gives a hit marker or counts as a hit`);
    assert.deepEqual([miss.hits, miss.heard.filter((h) => h.part !== "body")], [[], []], `${name}: hits out of reach`);
  }
  notes.push(`${Object.keys(out).length} attacks hurt an open part 10 m up under its own name, spark on a closed one and miss out of reach`);
}

async function whichPart(page, notes) {
  const r = await page.evaluate(() => {
    const { spot, V } = P;
    const out = {};
    P.begin([{ part: "a", at: [0, 0, 0], open: true }, { part: "b", at: [4, 0, 0], open: true }]);
    out.two = P.after(() => P.blast(spot(1.8, 0, 0), "gl4")).hits.map(([part]) => part);
    P.begin([{ part: "a", at: [0, 0, 0], open: false }, { part: "b", at: [4, 0, 0], open: true }]);
    out.closer = P.after(() => P.blast(spot(1.8, 0, 0), "gl4"));

    const wall = SLFulmar.BLOCKS.find((b) => b.kind === "container" && !b.y);
    const far = Math.min(wall.w, wall.d) / 2 + 1.3;
    const side = wall.w < wall.d ? V(1, 0, 0) : V(0, 0, 1);
    const middle = V(wall.x, 1.2, wall.z);
    const behind = middle.clone().addScaledVector(side, far).sub(spot(0, 0, 0)).toArray();
    P.begin([{ part: "hidden", at: behind, open: true }]);
    out.wall = P.after(() => P.blast(middle.clone().addScaledVector(side, -far), "gl4")).hits;
    out.sameSide = P.after(() => P.blast(middle.clone().addScaledVector(side, far + 1.5), "gl4")).hits.length;

    const parts = [{ part: "shell", at: [0, 0, 0], radius: 3, open: false }, { part: "core", at: [0, 1, 0], radius: 0.8, open: true }];
    const inside = spot(0, -1.5, 0);
    P.begin(parts);
    out.inside = {
      rifle: P.after(() => P.rifle(inside, spot(0, 1, 0))),
      harpoon: P.after(() => P.special("hp1", inside, V(0, 1, 0))),
      grenade: P.after(() => P.special("gl4", inside, V(0, 1, 0))),
      arc: P.after(() => P.special("ac2", inside, V(0, 1, 0))),
      melee: P.after(() => P.melee(inside, spot(0, 1, 0))),
      blast: P.after(() => P.blast(inside, "frag")),
    };
    parts[0].open = true;
    out.opened = P.after(() => P.rifle(inside, spot(0, 1, 0))).hits;
    P.begin([{ part: "core", at: [0, 0, 0], radius: 3, open: true }]);
    out.within = {
      rifle: P.after(() => P.rifle(spot(0, 1, 0), spot(0, 9, 0))).hits,
      harpoon: P.after(() => P.special("hp1", spot(0, 1, 0), V(0, 1, 0))).hits,
      grenade: P.after(() => P.special("gl4", spot(0, 1, 0), V(0, 1, 0))).hits,
      arc: P.after(() => P.special("ac2", spot(0, 1, 0), V(0, 1, 0))).hits,
    };
    __G.enemies.clear();
    return out;
  });
  assert.deepEqual(r.two, ["a"], "one blast does not hurt the nearest part alone");
  assert.deepEqual([r.closer.hits, r.closer.sparked], [[], true], "a blast skips the closed part it is next to");
  assert.deepEqual([r.wall, r.sameSide], [[], 1], "a blast reaches a part behind a container");
  for (const [name, { hits, sparked }] of Object.entries(r.inside)) assert.deepEqual([hits, sparked], [[], true], `${name}: from inside a closed part`);
  assert.deepEqual(r.opened, [["shell", 20]], "a shot from inside an open part misses it");
  for (const [name, hits] of Object.entries(r.within)) assert.deepEqual(hits.map(([part]) => part), ["core"], `${name}: from inside an open part`);
  notes.push("a blast hurts only the nearest part with a free line, and nothing passes a closed part from inside");
}

async function halfHidden(page, notes) {
  const r = await page.evaluate(() => {
    const { spot, V } = P;
    const { physics, enemies } = __G;
    const low = SLFulmar.BLOCKS.find((b) => b.kind === "wall");
    const side = low.w < low.d ? V(1, 0, 0) : V(0, 0, 1);
    const at = (away, y) => V(low.x, y, low.z).addScaledVector(side, away);
    const local = (v) => v.sub(spot(0, 0, 0)).toArray();
    const out = {};
    const try3 = (part, from) => {
      P.begin([part]);
      const aim = spot(...part.at).sub(from).normalize();
      const found = enemies.nearestPart(P.boss, from, 7, aim, 0.9);
      return {
        blocked: !physics.lineOfSight(from, spot(...part.at).sub(from).setLength(from.distanceTo(spot(...part.at)) - part.radius).add(from)),
        clear: found && physics.lineOfSight(from, found.point),
        near: found && found.point.distanceTo(spot(...part.at)) <= part.radius + 1e-6,
        blast: P.after(() => P.blast(from, "frag")).hits.map(([name]) => name),
      };
    };
    out.wall = try3({ part: "low", at: local(at(-1.4, 0.9)), radius: 0.9, open: true }, at(1.6, 1.62));
    out.ground = try3({ part: "sunk", at: local(at(8, -0.5)), radius: 0.9, open: true }, at(10, 0.2));
    P.begin([{ part: "low", at: local(at(-1.4, 0.2)), radius: 0.5, open: true }]);
    out.hidden = P.after(() => P.blast(at(1.6, 0.5), "frag")).hits;
    enemies.clear();
    return out;
  });
  for (const name of ["wall", "ground"]) assert.deepEqual(r[name], { blocked: true, clear: true, near: true, blast: [{ wall: "low", ground: "sunk" }[name]] }, `a half hidden part (${name})`);
  assert.deepEqual(r.hidden, [], "a hidden part is hit through the wall");
  notes.push("a part half behind a low wall or half in the ground is still hit");
}

async function oldShield(page, notes) {
  const r = await page.evaluate(() => {
    const { enemies, combat, events } = __G;
    enemies.clear();
    const boss = SLBosses.spawn("albatross", [38, 12]);
    Object.assign(boss, { state: "test", shield: true, _update() {} });
    boss.pos.set(38, 6, 12);
    const heard = [];
    events.on("player:hitEnemy", (e) => heard.push([e.part, e.damage]));
    const before = combat.stats.hits;
    P.rifle(P.V(38, 6, 25), P.V(38, 6, 12));
    enemies.clear();
    return { heard, counted: combat.stats.hits - before };
  });
  assert.deepEqual(r, { heard: [["shield", 0]], counted: 1 }, "the rifle on the Albatross shield behaves differently");
  notes.push("a rifle shot on the Albatross shield is counted as before");
}

async function unchanged(page, notes) {
  const now = await page.evaluate(oldBosses);
  assert.deepEqual(now, OLD_BOSSES, "an old enemy takes other damage than before");
  notes.push("Mastiff, Albatross, Hound and Gull take the damage recorded before parts existed");
}

module.exports = {
  name: "boss-parts",
  helpers,
  oldBosses,
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { step: "1", walk: "island", q: "low" }, viewport: { width: 480, height: 270 } });
    await page.evaluate(async () => {
      await __G.game.start({ skipIntro: true, mode: "mission" });
      T.sim(2);
      T.god();
      __G.enemies.clear();
    });
    await page.evaluate(helpers);
    for (const part of [unchanged, oldShield, everyWeapon, whichPart, halfHidden]) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
