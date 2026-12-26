const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
const { openGame, root } = require("../harness");

const FILE = path.join(root, "js", "game", "57-squad.js");
const viewport = { width: 480, height: 270 };

const helpers = () => {
  const { physics, level, THREE } = __G;
  const EYE = 1.62;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const S = {
    checks: 0,
    most: 0,
    V,
    nav: physics.nav,
    ground: (x, z, top = 20) => physics.groundHeight(x, z, top),
    target(x, z, y = S.ground(x, z)) {
      return { pos: V(x, y, z), eye: V(x, y + EYE, z) };
    },
    member: (id, x, z, range = [8, 24]) => ({ id, pos: V(x, S.ground(x, z, 2), z), range }),
    squad(options = {}) {
      const sees = options.sees || ((a, b) => physics.lineOfSight(a, b));
      const made = SLSquad.create({
        nav: physics.nav,
        cover: level.coverPoints,
        ...options,
        sees(a, b) {
          S.checks++;
          return sees(a, b);
        },
      });
      const counted = (name) => (member, target) => {
        S.checks = 0;
        const point = made[name](member, target);
        S.most = Math.max(S.most, S.checks);
        return point;
      };
      return { ...made, pick: counted("pick"), flank: counted("flank") };
    },
    frame() {
      __G.time.frame++;
      __G.time.t += 1 / 60;
    },
    around: ({ pos }) =>
      Array.from({ length: 24 }, (_, i) => V(pos.x + Math.cos((i * Math.PI) / 12) * 0.7, pos.y + 1.5, pos.z + Math.sin((i * Math.PI) / 12) * 0.7)),
    faults(point, target, [min, max] = [8, 24]) {
      if (!point) return ["no point"];
      const { pos, side, low } = point;
      const up = (h) => V(pos.x, pos.y + h, pos.z);
      const far = Math.hypot(pos.x - target.pos.x, pos.z - target.pos.z);
      const found = [];
      physics.lineOfSight(target.eye, up(0.9)) && found.push("seen");
      far >= min && far <= max ? 0 : found.push(`${far.toFixed(1)} m away`);
      physics.nav.isWalkable(pos.x, pos.z) || found.push("not walkable");
      side === 1 || side === -1 || found.push(`side ${side}`);
      typeof low === "boolean" || found.push(`low ${low}`);
      const from = low ? [up(1.5)] : S.around(point);
      from.some((p) => physics.lineOfSight(p, target.eye)) || found.push(low ? "blind standing" : "blind leaning");
      return found;
    },
    block({ pos }) {
      const off = (b) => Math.hypot(Math.max(0, Math.abs(pos.x - b.x) - b.w / 2), Math.max(0, Math.abs(pos.z - b.z) - b.d / 2));
      const near = SLFulmar.BLOCKS.filter((b) => !b.y).sort((a, b) => off(a) - off(b))[0];
      return `${near.kind} ${near.x} ${near.z}`;
    },
    closest(points) {
      return Math.min(...points.flatMap((a, i) => points.slice(i + 1).map((b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z))));
    },
    handMade(cover, sees = (from) => from.y === 1.5) {
      const nav = { isWalkable: () => true, clearLine: () => true };
      return S.squad({ nav, sees, cover: cover.map(([x, z]) => V(x, 0, z)) });
    },
    aim: (x, z) => ({ pos: V(x, 0, z), eye: V(x, EYE, z) }),
    ask(squad, members, target, frames, how = "pick") {
      let got = [];
      for (let i = 0; i < frames; i++) {
        S.frame();
        got = members.map((m) => squad[how](m, target));
      }
      return got;
    },
  };
  window.S = S;
};

async function onTheRange(page, notes) {
  const r = await page.evaluate(() => {
    const spots = [];
    for (let z = -26; z <= -12; z += 2) for (let x = -28; x <= 2; x += 3) spots.push([x, z]);
    const free = spots.filter(([x, z]) => S.nav.isWalkable(x, z));
    const open = Array.from({ length: 30 }, (_, i) => free[Math.floor((i * free.length) / 30)]);
    const bad = [];
    for (const [x, z] of open) {
      S.frame();
      const target = S.target(x, z);
      const faults = S.faults(S.squad().pick(S.member(1, -13, -20), target), target);
      faults.length && bad.push(`${x} ${z}: ${faults}`);
    }
    return { asked: open.length, bad };
  });
  assert.equal(r.asked, 30);
  assert.ok(r.bad.length <= 3, `${30 - r.bad.length} of 30 player positions give cover\n${r.bad.join("\n")}`);
  notes.push(`${30 - r.bad.length} of 30 player positions on the range give cover within 8 to 24 m`);
}

async function eightMembers(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.target(-13, -20);
    const squad = S.squad();
    const members = Array.from({ length: 8 }, (_, i) => S.member(i + 1, -30 + i * 4, i % 2 ? -5 : 5));
    const points = S.ask(squad, members, target, 16);
    const faults = points.flatMap((p, i) => S.faults(p, target).map((f) => `${i + 1}: ${f}`));
    const held = squad.members();
    squad.leave(members[0]);
    return { faults, closest: S.closest(points.filter(Boolean)), held: held.map((m) => m.id), left: squad.members().length };
  });
  assert.deepEqual(r.faults, []);
  assert.ok(r.closest >= 2, `two members are ${r.closest} m apart`);
  assert.deepEqual([r.held, r.left], [[1, 2, 3, 4, 5, 6, 7, 8], 7]);
  notes.push(`eight members hold eight points, the closest two ${r.closest.toFixed(1)} m apart`);
}

async function flanking(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.target(-13, -20);
    const squad = S.squad();
    const main = [1, 2, 3].map((id) => S.member(id, -20 + id * 3, 2));
    const points = S.ask(squad, main, target, 3);
    const flanker = S.member(4, -14, 3);
    const way = ({ pos }) => [pos.x - target.pos.x, pos.z - target.pos.z];
    const unit = ([x, z]) => [x / Math.hypot(x, z), z / Math.hypot(x, z)];
    const sum = points.map((p) => unit(way(p))).reduce((a, b) => [a[0] + b[0], a[1] + b[1]]);
    const angle = (p) => {
      const [a, b] = [unit(sum), unit(way(p))];
      return (Math.acos(a[0] * b[0] + a[1] * b[1]) * 180) / Math.PI;
    };
    const point = S.ask(squad, [flanker], target, 4, "flank")[0];
    const again = S.ask(squad, [flanker], target, 1, "flank")[0];
    return { faults: S.faults(point, target), angle: point && angle(point), same: point && again.pos.distanceTo(point.pos) };
  });
  assert.deepEqual(r.faults, []);
  assert.ok(r.angle >= 70, `the flank is ${r.angle} degrees off`);
  assert.equal(r.same, 0, "the flank point changes while it is good");
  notes.push(`the flank is ${Math.round(r.angle)} degrees from the group`);
}

async function targetsAbove(page, notes) {
  const r = await page.evaluate(() => {
    const { level } = __G;
    const tried = {};
    const from = (name, target, starts) => {
      const points = starts.map(([x, z]) => S.ask(S.squad(), [S.member(1, x, z)], target, 15)[0]);
      tried[name] = { height: target.pos.y, points: points.map((p) => [...S.faults(p, target), ...(p && p.pos.y !== 0 ? [`at height ${p.pos.y}`] : [])]) };
    };
    from("headland", S.target(24, -21.6, 9), [[10, -18], [20, 14], [38, -2], [6, -20]]);
    level.climb.set(true);
    const { low, along, length } = SLFulmar.CONTAINER;
    const [x, z] = low.map((v, i) => v + (along[i] * length) / 2);
    from("container", S.target(x, z), [[10, -18], [34, 10], [38, -2], [44, 8]]);
    level.climb.set(false);
    return tried;
  });
  assert.equal(r.headland.height, 9);
  assert.ok(r.container.height > 1, `the container is ${r.container.height} m high`);
  assert.deepEqual([r.headland.points, r.container.points], [[[], [], [], []], [[], [], [], []]]);
  notes.push("targets on the headland's edge and on the container still give points on the ground");
}

async function outOfReach(page, notes) {
  const r = await page.evaluate(() => {
    const members = [[10, -18], [20, 14], [38, -2], [6, -20]].map(([x, z], i) => S.member(i, x, z));
    const squad = S.squad();
    const spend = (target, frames) => {
      const spent = [];
      let points = [];
      for (let i = 0; i < frames; i++) {
        S.frame();
        let frame = 0;
        points = members.map((m) => {
          const p = squad.pick(m, target);
          frame += S.checks;
          return p;
        });
        spent.push(frame);
      }
      return { points, total: spent.reduce((a, b) => a + b), most: Math.max(...spent) };
    };
    const hidden = S.target(24, -30, 9);
    const first = spend(hidden, 60);
    const minute = spend(hidden, 600);
    const step = spend(S.target(24.5, -30, 9), 60);
    const edge = spend(S.target(24, -21.6, 9), 30);
    return {
      none: [...first.points, ...minute.points].every((p) => p === null),
      most: Math.max(first.most, minute.most),
      first: first.total, perSecond: minute.total / 10, step: step.total,
      found: edge.points.filter(Boolean).length,
    };
  });
  assert.ok(r.none, "a target nobody can shoot gives a point");
  assert.ok(r.most <= 12, `the group made ${r.most} checks in a frame`);
  assert.ok(r.perSecond <= 13, `${r.perSecond} checks a second while there is nothing to find`);
  assert.ok(r.step <= 24, `a step of half a metre cost ${r.step} checks`);
  assert.ok(r.found >= 1, "nobody finds a point after the target comes to the edge");
  notes.push(`a target nobody can shoot gives null: ${r.first} checks in the first second, then ${r.perSecond} a second`);
}

async function hallDoor(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.target(15, 9.5);
    const members = Array.from({ length: 8 }, (_, i) => S.member(i, 6 + i * 3, 25));
    const points = S.ask(S.squad(), members, target, 8);
    const got = points.filter(Boolean);
    return { faults: got.flatMap((p) => S.faults(p, target)), blocks: got.map(S.block) };
  });
  assert.deepEqual(r.faults, []);
  assert.ok(r.blocks.length >= 4, `only ${r.blocks.length} of eight get a point: ${r.blocks}`);
  const blocks = new Set(r.blocks);
  assert.ok(blocks.size >= 3, `all behind ${[...blocks]}`);
  notes.push(`at the hall's south door ${r.blocks.length} of eight members get a point, behind ${blocks.size} things`);
}

async function turnsAndDrops(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.target(-13, -20);
    const squad = S.squad();
    const [a, b] = [S.member("a", -20, 2), S.member("b", -8, 2)];
    const spent = (member, at = target) => {
      const point = squad.pick(member, at);
      return { point, checks: S.checks };
    };
    S.frame();
    const first = spent(a);
    const early = spent(b);
    S.frame();
    const late = spent(b);
    const waits = spent(a);
    const out = {
      first: !!first.point, early: [early.point, early.checks], late: !!late.point,
      last: [waits.point.pos.distanceTo(first.point.pos), waits.checks],
    };
    const twin = { ...a, pos: a.pos.clone() };
    S.frame();
    out.twin = [squad.pick(twin, target).pos.distanceTo(first.point.pos), squad.members().length];

    const seen = S.target(first.point.pos.x, first.point.pos.z - 1);
    S.frame();
    const moved = squad.pick(a, seen);
    out.dropped = !moved || moved.pos.distanceTo(first.point.pos) > 0;
    out.good = moved ? S.faults(moved, seen) : [];

    first.point.pos.x += 50;
    out.own = __G.level.coverPoints.every((c) => Math.abs(c.x) < 60);

    const crowd = S.squad();
    const eight = Array.from({ length: 8 }, (_, i) => S.member(i, -30 + i * 4, 2));
    const served = new Set();
    for (let i = 0; i < 8; i++) {
      S.frame();
      for (const m of eight) (crowd.pick(m, target), S.checks && served.add(m.id));
    }
    out.served = served.size;

    for (const answer of [true, false]) {
      const blind = S.squad({ sees: () => answer });
      S.frame();
      out[answer] = blind.pick(S.member(1, -13, 0), target);
      S.frame();
      blind.flank(S.member(1, -13, 0), target);
    }
    S.frame();
    out.empty = S.squad({ cover: [] }).pick(a, target);
    return out;
  });
  assert.ok(r.first && r.late, "nobody got a point");
  assert.deepEqual(r.early, [null, 0], "a second member was served in the same frame");
  assert.deepEqual(r.last, [0, 0], "a waiting member does not get its last point");
  assert.deepEqual(r.twin, [0, 2], "members are not told apart by id");
  assert.ok(r.dropped, "a seen point is kept");
  assert.deepEqual(r.good, []);
  assert.ok(r.own, "changing a returned point moves the level's own");
  assert.equal(r.served, 8, "some members never get a turn");
  assert.deepEqual([r.true, r.false, r.empty], [null, null, null]);
  notes.push("one member is served a frame, in turn; the others keep their last point");
}

async function sides(page, notes) {
  const r = await page.evaluate(() => {
    const side = (target, openAt) => {
      const point = S.handMade([[0, 0]], (from, to) => from.y === 1.5 && openAt(from)).pick(S.member(1, 0, 0), S.aim(...target));
      S.frame();
      return point && [point.side, point.low];
    };
    S.frame();
    return {
      southRight: side([0, 10], (p) => p.x < -0.5),
      southLeft: side([0, 10], (p) => p.x > 0.5),
      eastRight: side([10, 0], (p) => p.z > 0.5),
      eastLeft: side([10, 0], (p) => p.z < -0.5),
    };
  });
  assert.deepEqual(r, { southRight: [1, false], southLeft: [-1, false], eastRight: [1, false], eastLeft: [-1, false] });
  notes.push("side 1 is the member's right when it faces the target");
}

async function noFences(page, notes) {
  const r = await page.evaluate(() => {
    const solid = [...SLFulmar.BLOCKS.filter((b) => b.kind !== "fence" && !b.y), ...SLFulmar.ROOMS.filter((b) => !b.y)];
    const off = (p, b) => {
      const [dx, dz] = [Math.abs(p.x - b.x) - b.w / 2, Math.abs(p.z - b.z) - b.d / 2];
      return Math.max(dx, dz) < 0 ? -Math.max(dx, dz) : Math.hypot(Math.max(0, dx), Math.max(0, dz));
    };
    return __G.level.coverPoints.filter((p) => Math.min(...solid.map((b) => off(p, b))) > 1.7).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  });
  assert.deepEqual(r, [], "cover points with nothing solid beside them");
  notes.push("every cover point stands beside something solid, none beside a fence alone");
}

async function silentMembers(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.aim(0, 0);
    const [a, b] = [S.member("a", 0, 14), S.member("b", 0, 14)];
    const squad = S.handMade([[0, 12]]);
    const held = S.ask(squad, [a], target, 1)[0];
    const early = S.ask(squad, [b], target, 100)[0];
    const late = S.ask(squad, [b], target, 100)[0];
    const crowd = S.handMade([[0, 12], [0, -12], [12, 0]]);
    for (let i = 0; i < 200; i++) S.ask(crowd, [a, b, S.member(`new ${i}`, 0, 14)], target, 1);
    S.ask(crowd, [a, b], target, 125);
    const living = crowd.members().map((m) => m.id);
    const slow = S.handMade([[0, 12]]);
    S.ask(slow, [a], target, 1);
    let waited = 0;
    for (; waited < 10 && !slow.pick(b, target); waited += 0.4) {
      __G.time.frame++;
      __G.time.t += 0.4;
    }
    return { held: !!held, early, late: !!late, living, slow: waited > 2 && waited < 3 };
  });
  assert.deepEqual(r, { held: true, early: null, late: true, living: ["a", "b"], slow: true });
  notes.push("a member that is silent for 2 s gives its point back, 200 passing members leave nothing behind");
}

async function pauses(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.target(-13, -20);
    const squad = S.squad();
    const main = Array.from({ length: 6 }, (_, i) => S.member(i + 1, -30 + i * 4, i % 2 ? -5 : 5));
    const flankers = [S.member(7, -6, -5), S.member(8, -2, 5)];
    const ask = (frames) => {
      for (let i = 0; i < frames; i++) {
        S.frame();
        main.forEach((m) => squad.pick(m, target));
        flankers.forEach((m) => squad.flank(m, target));
      }
      return squad.members().map((m) => `${m.id} ${m.point && m.point.pos.toArray()}`);
    };
    const before = ask(24);
    __G.time.t += 10;
    const first = squad.pick(main[3], target);
    const kept = squad.members().length;
    const after = ask(24);
    return { before, after, kept, first: !!first };
  });
  assert.equal(r.before.filter((m) => !m.endsWith("null")).length, 8, `not everyone holds a point: ${r.before}`);
  assert.deepEqual([r.first, r.kept, r.after], [true, 8, r.before], "a pause of 10 s reshuffles the group");
  notes.push("a pause of 10 s costs nobody its point");
}

async function fairRetries(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.aim(0, 0);
    const members = [1, 2, 3, 4].map((id) => S.member(id, id, 14));
    const empty = S.member("nothing in range", 0, 14, [100, 101]);
    let good = false;
    const squad = S.handMade([[0, 12], [0, -12]], (from) => good && from.y === 1.5);
    const retries = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let total = 0;
    for (let i = 0; i < 60 * 12.5; i++) {
      S.frame();
      squad.pick(empty, target);
      for (const m of members) {
        squad.pick(m, target);
        i > 30 && S.checks && retries[m.id]++;
        total += S.checks;
      }
    }
    good = true;
    let first = null;
    for (let i = 0; i < 90 && !first; i++) first = S.ask(squad, members, target, 1).findIndex(Boolean) + 1;
    first && squad.leave(members[first - 1]);
    const next = S.ask(squad, [S.member("next", 0, 14)], target, 6)[0];
    return { retries: Object.values(retries), total, first: !!first, next: !!next };
  });
  assert.ok(Math.min(...r.retries) >= 2 && Math.max(...r.retries) - Math.min(...r.retries) <= 1, `retries per member: ${r.retries}`);
  assert.ok(r.total <= 13 * 12 + 24, `${r.total} checks in 12 s`);
  assert.deepEqual([r.first, r.next], [true, true], "a spot that works again stays on the failed list");
  notes.push(`four members that find nothing retry in turn: ${r.retries.join(", ")} times in 12 s`);
}

async function alreadyFlanking(page, notes) {
  const r = await page.evaluate(() => {
    const target = S.aim(0, 0);
    const squad = S.handMade([[0, 12], [12, 0], [19.3, 5.2]]);
    const [north, east, late] = [S.member("n", 0, 13), S.member("e", 13, 0), S.member("late", 19, 6)];
    S.ask(squad, [north, east], target, 4);
    const before = squad.members().map((m) => m.point.pos.x);
    let kept = null;
    let joined = null;
    for (let i = 0; i < 9; i++) {
      S.frame();
      squad.pick(north, target);
      kept = squad.flank(east, target);
      if (i > 3) joined = squad.flank(late, target);
    }
    return { before, kept: kept.pos.x, joined: joined && joined.pos.x };
  });
  assert.deepEqual(r, { before: [0, 12], kept: 12, joined: 19.3 });
  notes.push("a member whose point already flanks counts as flanking");
}

module.exports = {
  name: "squad",
  async run(browser) {
    const notes = [];
    assert.ok(fs.existsSync(FILE), "57-squad.js does not exist");
    const words = fs.readFileSync(FILE, "utf8").match(/stevedore|hound|robot/gi);
    assert.equal(words, null, "57-squad.js names an enemy");
    const { page, errors } = await openGame(browser, { params: { walk: "island" }, viewport });
    await page.evaluate(async () => {
      await __G.game.start({ skipIntro: true, mode: "mission" });
      T.sim(2);
    });
    await page.evaluate(helpers);
    for (const part of [onTheRange, eightMembers, flanking, targetsAbove, outOfReach, hallDoor, turnsAndDrops, sides, noFences, silentMembers, pauses, fairRetries, alreadyFlanking]) await part(page, notes);
    const [most, cover] = await page.evaluate(() => [S.most, __G.level.coverPoints.length]);
    assert.ok(cover <= 150, `the island has ${cover} cover points`);
    assert.ok(most > 0 && most <= 12, `a call made ${most} sight checks`);
    notes.push(`at most ${most} sight checks in a call; ${cover} cover points on the island`);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
