const assert = require("assert/strict");
const { openGame } = require("../harness");
const parts = require("./42-boss-parts");
const fulmar = require("./32-fulmar");

const OPEN = [-0.87, 0.49];
const BEHIND = [31.6, 23.2];
const DUG = { slowest: 3.13, mean: 2.98 };
const near = (value, wanted, by) => Math.abs(value - wanted) <= by;

function helpers() {
  const { THREE, enemies, physics, player, events, audio, game } = __G;
  const never = 1e9;
  const sounds = [];
  const hits = [];
  const play = audio.play;
  audio.play = function (name, ...rest) {
    sounds.push({ name, t: F.t });
    return play.call(this, name, ...rest);
  };
  events.on("player:hit", (e) => hits.push({ amount: e.amount, t: F.t }));
  const railSpeed = SLHeron.SPEC.railSpeed;
  const F = {
    t: 0,
    sounds,
    hits,
    boss: null,
    V: (...a) => new THREE.Vector3(...a),
    fight({ difficulty = "hard", rails = false, lastThrow = false } = {}) {
      enemies.clear();
      game.difficulty = difficulty;
      SLHeron.SPEC.railSpeed = rails ? railSpeed : 0;
      F.stand(29.7, 16.7);
      const boss = (F.boss = SLBosses.spawn("heron", [38, 12], { lastThrow }));
      F.quiet();
      F.run(2);
      F.forget();
      return boss;
    },
    quiet: () => Object.assign(F.boss.wait, { sweep: never, throw: never, call: never }),
    forget() {
      sounds.length = hits.length = 0;
    },
    stand(x, z) {
      T.place(x, physics.groundHeight(x, z, 1), z);
      player.invulnerable = false;
      __G.weapon.enabled = true;
    },
    swing() {
      F.boss.wait.sweep = 0;
      F.run(0.1);
      F.until(() => F.boss.state === "idle", 6);
      F.quiet();
      return F.hits.filter((h) => h.amount === 45).length;
    },
    behindWall(x, z) {
      const { x: bx, z: bz } = F.boss.pos;
      const length = Math.hypot(x - bx, z - bz);
      const walls = physics.boxes.filter((b) => !F.boss.boxes.includes(b) && b.min.y < 1.2 && b.max.y > 1.2);
      for (let d = SLHeronModel.REACH.min; d <= length; d += 0.02) {
        const [px, pz] = [bx + ((x - bx) * d) / length, bz + ((z - bz) * d) / length];
        if (walls.some(({ min, max }) => px > min.x && px < max.x && pz > min.z && pz < max.z)) return true;
      }
      return false;
    },
    away(d) {
      const { x, z } = F.boss.pos;
      F.stand(x - 0.87 * d, z + 0.49 * d);
    },
    step() {
      T.sim(1, 1 / 60);
      F.t += 1 / 60;
    },
    run(seconds, each) {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        F.step();
        if (each && each() === false) return false;
      }
      return true;
    },
    until(test, most = 10) {
      const from = F.t;
      while (F.t - from < most) {
        if (test()) return F.t - from;
        F.step();
      }
      return null;
    },
    lose(...list) {
      for (const i of list) F.boss.damage(F.boss.maxHp / 4, F.boss.pos.clone(), F.V(0, 0, -1), `joint${i}`);
    },
    open() {
      F.lose(0, 1);
      return F.until(() => F.part("core").open);
    },
    part: (name) => F.boss.hitParts().find((p) => p.part === name),
    named: (name) => {
      let found = null;
      __G.scene.traverse((o) => o.name === name && (found = o));
      return found;
    },
    onHook: () => F.named("heron-hook").getObjectByName("heron-container"),
    at: (name) => sounds.filter((s) => s.name === name).map((s) => s.t),
    helpers: () => enemies.list.filter((e) => e.alive && !e.isBoss),
    left() {
      const root = __G.scene.getObjectByName("bosses");
      return { boxes: physics.boxes.length, routes: physics.routeBlocks.length, models: root.children.length, enemies: enemies.list.length, bars: document.querySelectorAll(".sl-bar.boss").length };
    },
  };
  window.F = F;
}

async function health(page, notes) {
  const r = await page.evaluate(() =>
    ["hard", "standard", "brutal"].map((difficulty) => {
      const boss = F.fight({ difficulty });
      const start = boss.hp;
      let dealt = 0;
      const wear = (name) => {
        for (let i = 0; i < 1000 && boss.alive && F.part(name); i++) {
          boss.damage(10, boss.pos.clone(), F.V(0, 0, -1), name);
          dealt += 10;
        }
      };
      boss.damage(500, boss.pos.clone(), F.V(0, 0, -1), "core");
      const early = start - boss.hp;
      wear("joint0");
      const half = boss.hp;
      wear("joint1");
      F.until(() => F.part("core").open);
      wear("core");
      return { start, max: boss.maxHp, early, half, dealt, alive: boss.alive };
    }),
  );
  for (const [i, total] of [2600, 2080, 3380].entries()) {
    assert.equal(r[i].start, total);
    assert.equal(r[i].max, total);
    assert.equal(r[i].early, 0, "the closed core loses health");
    assert.equal(r[i].half, total * 0.75, "a joint is not a quarter of the health");
    assert.ok(near(r[i].dealt, total, 25), `it takes ${r[i].dealt} damage`);
    assert.equal(r[i].alive, false);
  }
  notes.push("2600, 2080 and 3380 damage kill it");
}

async function sweep(page, notes) {
  const r = await page.evaluate(([bx, bz]) => {
    const swing = (setup, difficulty) => {
      const boss = F.fight({ difficulty });
      setup(boss);
      F.forget();
      boss.wait.sweep = 0;
      let turned = null;
      let low = 99;
      F.run(4.5, () => {
        if (boss.state === "sweep") {
          turned ??= F.t;
          low = Math.min(low, boss.hookAt.y);
        }
      });
      const { x, z } = __G.player.pos;
      return { horn: F.at("heron_horn"), turned, low, hits: F.hits.slice(), at: [x, z] };
    };
    const out = { open: swing(() => F.away(13.5)), brutal: swing(() => F.away(9), "brutal"), cover: swing(() => F.stand(bx, bz)) };
    out.reach = [[], [0], [0, 1]].map((lost) =>
      [-0.4, 0.8].map((more) =>
        swing((boss) => {
          F.lose(...lost);
          lost.length === 2 && F.until(() => F.part("core").open);
          F.away([14, 10, 6][lost.length] + more);
        }).hits.length,
      ),
    );
    const walls = [];
    let start = null;
    for (let i = 0; i < 4; i++) {
      const { physics, player } = __G;
      let boxes = [];
      const s = swing(() => {
        F.away(9);
        const { x, z } = player.pos;
        boxes = [
          physics.addBox([x - 0.7, 0, z - 1.6], [x + 0.7, 3, z - 1.3]),
          physics.addBox([x - 0.7, 0, z + 1.3], [x + 0.7, 3, z + 1.6]),
        ];
        start = [x, z];
      });
      walls.push([s.hits.length, s.at[1] - start[1]]);
      boxes.forEach((b) => physics.removeBox(b));
    }
    out.walls = walls;
    return out;
  }, BEHIND);
  assert.equal(r.open.horn.length, 1, "no horn");
  assert.ok(r.open.turned - r.open.horn[0] >= 1, `the arm moves ${(r.open.turned - r.open.horn[0]).toFixed(2)} s after the horn`);
  assert.deepEqual(r.open.hits.map((h) => h.amount), [45], "the swing does not hurt once for 45");
  assert.ok(r.open.low < 2, `the hook passes ${r.open.low.toFixed(1)} m high`);
  assert.deepEqual(r.brutal.hits.map((h) => h.amount), [54]);
  assert.deepEqual(r.cover.hits, [], "the swing hurts through a container");
  assert.equal(r.cover.horn.length, 1, "it never swung at the container");
  assert.deepEqual(r.reach, [[1, 0], [1, 0], [1, 0]], "the reach is not 14, 10 and 6 m");
  for (const [count, along] of r.walls) {
    assert.equal(count, 1);
    assert.ok(Math.abs(along) < 1.4, `thrown through a wall: ${along}`);
  }
  assert.ok(Math.hypot(...r.open.at.map((v, i) => v - [38 - 0.87 * 13.5, 12 + 0.49 * 13.5][i])) > 1, "the player is not thrown back");
  notes.push(`horn ${(r.open.turned - r.open.horn[0]).toFixed(1)} s before the swing, hook ${r.open.low.toFixed(1)} m high at 13.5 m, one hit of 45, none behind a container, reach 14/10/6`);
}

async function yard(page, notes) {
  const all = await page.evaluate(() => {
    F.fight();
    const out = [];
    for (let a = 0; a < 48; a++)
      for (const d of [6, 9, 12]) {
        const [x, z] = [38 + Math.sin((a * Math.PI) / 24) * d, 12 + Math.cos((a * Math.PI) / 24) * d];
        if (!__G.physics.nav.isWalkable(x, z) || SLFulmar.ROOMS.some((b) => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2)) continue;
        F.stand(x, z);
        F.forget();
        out.push([+x.toFixed(1), +z.toFixed(1), F.swing(), F.behindWall(x, z)]);
      }
    return out;
  });
  const r = all.filter(([, , , hidden]) => !hidden);
  const behind = all.filter(([, , , hidden]) => hidden);
  assert.ok(behind.length > 5, `only ${behind.length} covered spots`);
  assert.deepEqual(behind.filter(([, , hits]) => hits), [], "the swing hits through a wall");
  const east = r.filter(([x]) => x > 42).length;
  assert.ok(east > 4, `the forklift under the crane covers the east side: ${east} open spots`);
  const missed = r.filter(([, , hits]) => !hits);
  assert.ok(r.length > 25, `only ${r.length} open spots`);
  assert.ok(missed.length <= r.length * 0.05, `the swing misses ${missed.length} of ${r.length} open spots: ${JSON.stringify(missed)}`);
  notes.push(`a swing reaches ${r.length - missed.length} of ${r.length} open spots in the yard; left out: ${missed.map(([x, z]) => `${x} ${z}`).join(", ") || "none"}`);
}

async function beside(page, notes) {
  const r = await page.evaluate(() => {
    const boss = F.fight();
    const found = { exposed: [], covered: [] };
    const blocked = (x, z, b) => {
      const steps = 400;
      for (let i = 0; i <= steps; i++) {
        const [px, pz] = [38 + ((x - 38) * i) / steps, 12 + ((z - 12) * i) / steps];
        if (Math.abs(px - b.x) < b.w / 2 && Math.abs(pz - b.z) < b.d / 2) return true;
      }
      return false;
    };
    const containers = SLFulmar.BLOCKS.filter((b) => b.kind === "container" && !b.y);
    for (const b of containers)
      for (const away of [0.5, 1, 1.5])
        for (const along of [-0.35, 0, 0.35])
          for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const [x, z] = [b.x + sx * (b.w / 2 + away) + (sx ? 0 : along * b.w), b.z + sz * (b.d / 2 + away) + (sz ? 0 : along * b.d)];
            if (Math.hypot(x - 38, z - 12) > 13 || containers.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.35 && Math.abs(z - o.z) < o.d / 2 + 0.35)) continue;
            const hidden = containers.some((o) => blocked(x, z, o));
            F.stand(x, z);
            F.forget();
            found[hidden ? "covered" : "exposed"].push([+x.toFixed(1), +z.toFixed(1), away, F.swing()]);
          }
    return found;
  });
  assert.ok(r.exposed.length >= 12 && r.covered.length >= 10, `${r.exposed.length} exposed and ${r.covered.length} covered places`);
  assert.deepEqual(r.exposed.filter((p) => !p[3]), [], "the swing misses a player on the exposed side of a container");
  assert.deepEqual(r.covered.filter((p) => p[3]), [], "the swing hits behind a container");
  notes.push(`0.5 to 1.5 m from a container: hit at all ${r.exposed.length} exposed places, at none of ${r.covered.length} behind it`);
}

async function follows(page, notes) {
  const r = await page.evaluate(() => {
    const steps = {};
    for (const [name, by] of [["towards", -2.4], ["away", 2.4], ["still", 0]]) {
      const boss = F.fight();
      F.away(9);
      F.forget();
      boss.wait.sweep = 0;
      F.until(() => boss.state === "sweep");
      F.quiet();
      const { x, z } = __G.player.pos;
      for (let i = 1; i <= 24; i++) {
        __G.player.pos.set(x - (0.87 * by * i) / 24, 0, z + (0.49 * by * i) / 24);
        F.step();
      }
      F.until(() => boss.state === "idle");
      steps[name] = F.hits.map((h) => h.amount);
    }
    return steps;
  });
  assert.deepEqual(r, { towards: [45], away: [45], still: [45] }, "one step dodges the swing");
  notes.push("running 2.4 m towards or away does not dodge the swing");
}

async function reaches(page, notes) {
  const SPOTS = { container: [30.1, 26.2], door: [28.4, -1], far: [-11, 14] };
  const r = await page.evaluate((spots) => {
    const { player, enemies, input } = __G;
    const read = input.update;
    const out = {};
    const play = ([x, z], dodge) => {
      const boss = F.fight({ rails: true });
      Object.assign(boss.wait, { sweep: 3, throw: 4.5, call: 1e9 });
      F.stand(x, z);
      F.forget();
      let goal = null;
      let lost = 0;
      let slow = 0;
      input.update = function (step) {
        read.call(this, step);
        const off = goal ? Math.hypot(goal[0] - player.pos.x, goal[1] - player.pos.z) : 0;
        this.move.x = 0;
        this.move.y = off > 0.2 ? 1 : 0;
        if (off > 0.2) player.yaw = Math.atan2(player.pos.x - goal[0], player.pos.z - goal[1]);
      };
      const ring = F.named("heron-ring");
      const nav = __G.physics.nav;
      F.run(25, () => {
        slow = (slow + 1) % 30;
        const joint = F.part("joint0");
        if (!slow && joint) boss.damage(8, joint.center, F.V(0, 0, -1), "joint0");
        player.health = 100;
        if (!dodge) return;
        if (!ring.visible) return void (goal = [x, z]);
        const away = ([gx, gz]) => Math.hypot(gx - ring.position.x, gz - ring.position.z);
        if (goal && away(goal) > 3.7) return;
        const ways = Array.from({ length: 16 }, (_, i) => [player.pos.x + Math.sin((i * Math.PI) / 8) * 4.5, player.pos.z + Math.cos((i * Math.PI) / 8) * 4.5]);
        goal = ways.filter((to) => nav.isWalkable(...to) && nav.clearLine(player.pos, F.V(to[0], 0, to[1]))).sort((a, b) => away(b) - away(a))[0] || goal;
      });
      input.update = read;
      for (const h of F.hits) lost += h.amount;
      return { lost, throws: F.at("telegraph").length, thrown: F.hits.filter((h) => h.amount === 60).length, where: player.pos.toArray().map((v) => +v.toFixed(1)) };
    };
    for (const [name, spot] of Object.entries(spots)) out[name] = { stays: play(spot, false), leaves: play(spot, true) };
    enemies.clear();
    return out;
  }, SPOTS);
  for (const [name, { stays, leaves }] of Object.entries(r)) {
    assert.ok(stays.lost >= 60 && stays.thrown >= 1, `a player who stays (${name}) loses ${stays.lost}: ${JSON.stringify(stays)}`);
    assert.ok(leaves.throws >= 2 && leaves.thrown === 0, `a player who leaves the ring (${name}) is hit: ${JSON.stringify(leaves)}`);
  }
  notes.push(`in 25 s a player who stays loses ${Object.entries(r).map(([name, { stays }]) => `${stays.lost} (${name})`).join(", ")}; leaving each ring costs nothing`);
}

async function hidden(page, notes) {
  const r = await page.evaluate(() => {
    const { physics, enemies, player } = __G;
    const boss = F.fight();
    const out = { deep: [], open: 0, near: 0, closed: 0 };
    const dangerous = (x, z) => {
      const at = boss.throwAt();
      return !!at && Math.hypot(at.x - x, at.z - z) < SLHeron.SPEC.throw.radius;
    };
    for (const [rail, turn] of [[-5, 0], [0, 0], [5, 0]].flatMap(([a, b]) => [[a, b], [a, b + 2]]))
      for (let x = 1.5; x < 28.6; x += 1.5)
        for (let z = -9; z < 7.6; z += 1.5) {
          if (!physics.nav.isWalkable(x, z)) continue;
          boss.moveTo(rail);
          boss.arm.turn = turn;
          boss.moveTo(rail);
          F.stand(x, z);
          F.run(0.3);
          const found = enemies.nearestPart(boss, F.V(x, 1.62, z), 80);
          if (!found) continue;
          out.open++;
          if (!boss.hitParts().some((p) => p.open)) out.closed++;
          else dangerous(x, z) ? out.near++ : out.deep.push([rail, turn, x, z]);
        }
    const quiet = (x, z, seed = 1) => {
      const random = Math.random;
      Math.random = () => {
        seed = (seed * 48271) % 2147483647;
        return seed / 2147483647;
      };
      const b = F.fight();
      F.stand(x, z);
      F.run(1);
      Object.assign(b.wait, { throw: 0, sweep: 1e9, call: 0 });
      F.forget();
      F.run(3);
      const [helper] = F.helpers();
      const from = helper && helper.pos.distanceTo(player.pos);
      let fired = 0;
      for (let i = 0; i < 60; i++) {
        F.run(0.2);
        fired += F.helpers().filter((e) => e.los && e.es === "burst").length;
        player.health = 100;
      }
      const eye = F.V(player.pos.x, 1.62, player.pos.z);
      const before = b.hp;
      for (const { center } of b.hitParts()) __G.combat.playerShot(eye, center.clone().sub(eye).normalize(), { damage: 50 });
      Math.random = random;
      return { hurt: before - b.hp, open: b.hitParts().filter((p) => p.open).length, rings: F.at("telegraph").length, fired, from, to: helper ? helper.pos.distanceTo(player.pos) : null };
    };
    out.inside = quiet(4, -8);
    out.far = Array.from({ length: 20 }, (_, i) => quiet(-46, 5, 100 + i));
    out.away = out.far[0];
    enemies.clear();
    return out;
  });
  assert.deepEqual([r.inside.rings, r.away.rings], [0, 0], "it throws at a player out of reach");
  assert.deepEqual([r.inside.hurt, r.inside.open, r.away.hurt, r.away.open], [0, 0, 0, 0], "it can be hurt from a place it cannot throw at");
  assert.ok(r.inside.fired > 2, `the helpers do not shoot at the player in the hall: ${JSON.stringify(r)}`);
  const walks = r.far.map(({ from, to }) => [Math.round(from), Math.round(to)]);
  assert.ok(r.far.every(({ from, to }) => from > 40 && to < from * 0.75), `a helper does not come to a player far away, metres before and after 12 s: ${walks.join(" ")}`);
  assert.ok(r.near > 5 && r.closed > 5, `it can be hurt from ${r.near} places in the hall, not from ${r.closed}`);
  assert.deepEqual(r.deep, [], "it can be hurt from a place in the hall that no throw reaches");
  notes.push(`the crane can be seen from ${r.open} places in the hall: it can be hurt from ${r.near}, all within reach of a throw, and not from the other ${r.closed}`);
}

async function digs(page, notes) {
  const { out: r, room } = await page.evaluate(() => {
    const out = [];
    let room = 0;
    for (const lost of [[], [0], [0, 1]])
      for (const rail of [-5, -2.5, 0, 2.5, 5]) {
        const boss = F.fight();
        F.lose(...lost);
        if (lost.length === 2) F.until(() => F.part("core").open);
        F.run(1);
        boss.moveTo(rail);
        F.stand(24, 20);
        boss.wait.throw = 0;
        const box = F.onHook();
        F.until(() => box.visible);
        const at = box.children[0].getWorldPosition(F.V());
        const stack = Math.hypot(at.x - 43, at.z - 1.5);
        out.push({ lost: lost.length, rail, top: +(at.y + 2.59).toFixed(2), stack: +stack.toFixed(2) });
        F.quiet();
      }
    const boss = F.fight();
    F.lose(0);
    boss.moveTo(-5);
    F.stand(28.4, 12);
    boss.wait.throw = 0;
    boss.wait.sweep = 1e9;
    F.until(() => F.onHook().visible);
    const at = F.onHook().children[0].getWorldPosition(F.V());
    room = Math.hypot(at.x - __G.player.pos.x, at.z - __G.player.pos.z);
    return { out, room };
  });
  assert.ok(room > 3, `a container is dug out ${room.toFixed(1)} m from the player`);
  for (const one of r) assert.ok(one.top <= 0.3 || one.stack < 1.2, `a container appears from nothing: ${JSON.stringify(one)}`);
  assert.ok(r.some((one) => one.stack < 1.2) && r.some((one) => one.top <= 0.3), JSON.stringify(r));
  notes.push(`it takes ${r.filter((one) => one.stack < 1.2).length} of ${r.length} containers from the stack and digs the others out`);
}

async function easesOut(page, notes) {
  const r = await page.evaluate(() => {
    const out = [];
    for (const lost of [[], [0], [0, 1]])
      for (const rail of [-5, -2.5, 0, 2.5, 5])
        for (const turn of [0, 2, 4]) {
          const boss = F.fight();
          F.lose(...lost);
          if (lost.length === 2) F.until(() => F.part("core").open);
          F.run(1);
          boss.moveTo(rail);
          boss.arm.turn = turn;
          boss.moveTo(rail);
          F.stand(24, 20);
          F.run(0.1);
          boss.wait.throw = 0;
          F.until(() => boss.state === "grab");
          F.quiet();
          const from = F.t;
          const was = boss.hookAt.clone();
          const one = { lost: lost.length, rail, turn, dug: false, step: 0, up: 0 };
          F.until(() => {
            const step = boss.hookAt.distanceTo(was);
            if (step > one.step) Object.assign(one, { step, at: `${boss.state} ${F.onHook().visible ? "held" : "empty"} ${boss.stateT.toFixed(2)}` });
            one.up = Math.max(one.up, Math.abs(boss.hookAt.y - was.y));
            was.copy(boss.hookAt);
            one.dug ||= F.onHook().visible && boss.hookAt.y < 3;
            return F.named("heron-flying").visible;
          }, 12);
          one.secs = +(F.t - from).toFixed(2);
          for (const key of ["step", "up"]) one[key] = +one[key].toFixed(2);
          out.push(one);
        }
    return out;
  });
  const dug = r.filter((one) => one.dug);
  assert.ok(dug.length >= 20, `it digs only ${dug.length} times`);
  const rough = r.filter((one) => one.step > 1.1 || one.up > 0.5);
  assert.deepEqual(rough, [], "the arm jumps with a container");
  const slow = Math.max(...dug.map((one) => one.secs));
  assert.ok(slow <= DUG.slowest + 0.4, `from the grab to the throw it takes ${slow} s: ${JSON.stringify(dug)}`);
  const mean = dug.reduce((sum, one) => sum + one.secs, 0) / dug.length;
  assert.ok(mean <= DUG.mean + 0.4, `from the grab to the throw it takes ${mean.toFixed(2)} s on average`);
  notes.push(`${dug.length} containers dug out, the arm moves at most ${Math.max(...r.map((one) => one.step))} m a frame, ${mean.toFixed(2)} s from the grab to the throw`);
}

async function letsGo(page, notes) {
  const r = await page.evaluate(() => {
    const { player } = __G;
    const flying = F.named.bind(null, "heron-flying");
    const moments = {
      dig: (boss) => F.onHook().visible && boss.hookAt.y < 2,
      lifted: (boss) => boss.state === "grab" && F.onHook().visible && boss.hookAt.y > 5,
      carry: (boss) => boss.state === "carry" && boss.stateT > 0.3,
      ring: () => F.named("heron-ring").visible,
    };
    const out = [];
    for (const how of ["killed", "joint"])
      for (const [when, ready] of Object.entries(moments))
        for (const rail of [-5, 0, 5]) {
          const boss = F.fight();
          F.lose(0);
          if (how === "killed") F.open();
          F.run(1);
          boss.moveTo(rail);
          F.stand(24, 20);
          boss.wait.throw = 0;
          const one = { how, when, rail };
          out.push(one);
          if (F.until(() => ready(boss), 12) === null) {
            one.missed = true;
            continue;
          }
          F.quiet();
          F.forget();
          const held = F.onHook().children[0].getWorldPosition(F.V());
          F.stand(held.x, held.z);
          player.health = player.maxHealth;
          const was = boss.hookAt.clone();
          how === "killed" ? boss.damage(1e5, boss.pos.clone(), F.V(0, 0, -1), "core") : F.lose(1);
          one.alive = boss.alive;
          one.shown = flying().visible;
          one.off = +flying().children[0].children[0].getWorldPosition(F.V()).distanceTo(held).toFixed(2);
          Object.assign(one, { step: 0, up: 0, fell: 0, low: held.y });
          let y = null;
          F.run(3.5, () => {
            one.step = Math.max(one.step, boss.hookAt.distanceTo(was));
            one.up = Math.max(one.up, boss.hookAt.y - was.y);
            was.copy(boss.hookAt);
            if (!flying().visible) return;
            const at = flying().position.y;
            if (y !== null) one.fell = Math.max(one.fell, y - at);
            one.low = Math.min(one.low, at);
            y = at;
          });
          one.gone = !flying().visible && !F.onHook().visible;
          one.ring = F.named("heron-ring").visible;
          one.bang = F.at("container_bang").length;
          one.hurt = F.hits.length;
          for (const key of ["step", "up", "fell", "low"]) one[key] = +one[key].toFixed(2);
        }
    return out;
  });
  const seen = r.filter((one) => !one.missed);
  for (const how of ["killed", "joint"]) for (const when of ["dig", "lifted", "carry", "ring"]) assert.ok(seen.some((one) => one.how === how && one.when === when), `never ${how} during ${when}`);
  for (const one of seen) {
    const told = JSON.stringify(one);
    assert.equal(one.alive, one.how === "joint", told);
    assert.ok(one.shown && one.off < 0.05, `the container it held vanishes or jumps: ${told}`);
    assert.ok(one.step < 0.6 && one.up < 0.6, `the arm jumps: ${told}`);
    assert.ok(one.fell < 0.4 && one.low < 8 && one.gone && one.bang, `the container does not fall: ${told}`);
    assert.ok(!one.ring && one.hurt === 0, `a dropped container leaves a ring or hurts: ${told}`);
  }
  notes.push(`killed or broken ${seen.length} times with a container in its grip: it drops where it hangs, hurts nobody, and the arm moves at most ${Math.max(...seen.map((one) => one.step))} m a frame`);
}

async function distance(page, notes) {
  const r = await page.evaluate(() => {
    const { physics, combat, enemies, hud } = __G;
    const said = [];
    const radio = hud.radio;
    hud.radio = (text, ...rest) => (said.push(text), radio.call(hud, text, ...rest));
    const shoot = (away) => {
      const out = { places: 0, hurt: 0, rings: 0 };
      for (let a = 0; a < 360 && out.places < 6; a += 3) {
        const [x, z] = [38 + Math.sin((a * Math.PI) / 180) * away, 12 + Math.cos((a * Math.PI) / 180) * away];
        if (!physics.nav.isWalkable(x, z) || SLFulmar.ROOMS.some((b) => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2)) continue;
        const boss = F.fight();
        F.stand(x, z);
        F.run(0.5);
        const eye = F.V(x, player().y + 1.62, z);
        const found = enemies.nearestPart(boss, eye, 90);
        if (!found) continue;
        out.places++;
        const before = boss.hp;
        combat.playerShot(eye, found.point.clone().sub(eye).normalize(), { damage: 50, range: 300 });
        out.hurt += boss.hp < before;
      }
      return out;
    };
    const player = () => __G.player.pos;
    const out = { near: shoot(55), saidNear: said.length };
    out.far = shoot(65);
    out.said = said.slice();
    hud.radio = radio;
    enemies.clear();
    return out;
  });
  assert.ok(r.near.places > 0 && r.far.places > 0, JSON.stringify(r));
  assert.equal(r.near.hurt, r.near.places, `at 55 m: ${JSON.stringify(r.near)}`);
  assert.equal(r.far.hurt, 0, `it is hurt from 65 m: ${JSON.stringify(r.far)}`);
  assert.equal(r.saidNear, 0);
  assert.equal(r.said.length, r.far.places, "one hint per fight");
  assert.match(r.said[0], /too far/i);
  notes.push(`it is hurt from ${r.near.places} places 55 m away and from none of ${r.far.places} at 65 m, where the radio says so`);
}

async function interrupted(page, notes) {
  const r = await page.evaluate(() => {
    const lose = (state) => {
      const boss = F.fight();
      F.lose(0);
      F.stand(24, 20);
      boss.wait.throw = 0;
      F.until(() => (state === "flight" ? F.named("heron-flying").visible : state === "ring" ? F.named("heron-ring").visible : boss.state === state));
      F.quiet();
      F.run(0.1);
      F.forget();
      F.lose(1);
      F.run(5);
      const calm = [F.named("heron-ring").visible, F.named("heron-flying").visible, F.onHook().visible, boss.state, F.part("core").open];
      boss.wait.throw = 0;
      F.until(() => F.named("heron-ring").visible);
      F.quiet();
      const from = F.t;
      const flies = F.until(() => F.named("heron-flying").visible);
      F.until(() => !F.named("heron-ring").visible);
      return { calm, flies, down: F.t - from, hits: F.hits.length };
    };
    const first = [];
    for (const rail of [-5, -2.5, 0, 2.5, 5]) {
      const boss = F.fight();
      F.run(1);
      boss.moveTo(rail);
      F.stand(24, 20);
      boss.wait.throw = 0;
      F.until(() => boss.state === "grab");
      F.quiet();
      const box = F.onHook();
      F.run(0.05);
      const early = !box.visible;
      F.lose(0);
      F.until(() => box.visible, 6);
      const at = box.children[0].getWorldPosition(F.V());
      const landed = F.until(() => F.at("container_bang").length > 1, 8);
      first.push({ rail, early, seen: box.visible || landed !== null, top: +(at.y + 2.59).toFixed(2), stack: +Math.hypot(at.x - 43, at.z - 1.5).toFixed(2) });
    }
    return { first, grab: lose("grab"), carry: lose("carry"), ring: lose("ring"), flight: lose("flight") };
  });
  const { first, ...second } = r;
  for (const one of first) assert.ok(one.early && one.seen && (one.top <= 0.3 || one.stack < 1.2), `the first joint lost during a grab: a container appears from nothing: ${JSON.stringify(first)}`);
  for (const [when, one] of Object.entries(second)) {
    assert.deepEqual(one.calm, [false, false, false, "idle", true], `a joint lost during ${when} leaves something`);
    assert.ok(near(one.flies, 0.7, 0.05) && near(one.down, 1.6, 0.05), `the next throw after ${when}: ${JSON.stringify(one)}`);
  }
  notes.push("a joint lost during a grab, a ring or a flight leaves nothing, and the next throw is whole");
}

async function stuckThings(page, notes) {
  const r = await page.evaluate(() => {
    const boss = F.fight();
    const { combat, fx, physics } = __G;
    const [foot] = boss.boxes;
    const marks = [];
    const erase = fx.eraseDecals;
    fx.eraseDecals = (box) => (marks.push(box), erase(box));
    const from = F.V(38, 0.6, 21);
    const hit = physics.raycast(from, F.V(0, 0, -1), 20);
    combat.playerShot(from, F.V(0, 0, -1), { damage: 20 });
    fx.eraseDecals = erase;
    const shot = { id: 1, gun: "hp1", ads: true, origin: from.clone(), dir: F.V(0, 0, -1), muzzle: from.clone(), def: SLArsenal.GUNS.find((g) => g.id === "hp1").def };
    SLSpecialFire.fire(shot.def.fire, shot);
    F.run(1.5);
    const bolts = SLHarpoon.bolts.map((b) => [b.state, +b.pos.y.toFixed(2)]);
    SLSpecialFire.clear();
    return { crane: boss.boxes.includes(hit.box), erased: marks.some((b) => boss.boxes.includes(b)), bolts, foot: !!foot };
  });
  assert.deepEqual([r.crane, r.erased], [true, true], "a bullet hole stays on the crane");
  assert.ok(r.bolts.length === 1 && r.bolts[0][0] === "lying" && r.bolts[0][1] < 0.2, `a bolt stays on the crane: ${JSON.stringify(r.bolts)}`);
  notes.push("no bullet hole stays on the crane, and bolts drop off it");
}

async function thrown(page, notes) {
  const r = await page.evaluate(() => {
    const drop = (aside, difficulty) => {
      const boss = F.fight({ difficulty });
      boss.wait.throw = 0;
      F.until(() => F.named("heron-ring")?.visible);
      const from = F.t;
      const ring = F.named("heron-ring");
      const at = ring.position.clone();
      const off = Math.hypot(at.x - __G.player.pos.x, at.z - __G.player.pos.z);
      F.stand(at.x - aside, at.z);
      F.forget();
      let flew = 0;
      F.until(() => {
        F.named("heron-flying").visible && flew++;
        return !ring.visible;
      }, 4);
      const down = F.t - from;
      F.run(1.5);
      return { off, down, flew, hits: F.hits.map((h) => ({ ...h, t: h.t - from })), gone: !F.named("heron-flying").visible };
    };
    return { middle: drop(0), edge: drop(3), outside: drop(3.4), standard: drop(0, "standard") };
  });
  assert.ok(r.middle.off < 0.1, "the ring is not where the player stands");
  assert.deepEqual(r.middle.hits.map((h) => h.amount), [60]);
  assert.ok(near(r.middle.hits[0].t, 1.6, 0.05), `${r.middle.hits[0].t} s between ring and impact`);
  assert.deepEqual(r.edge.hits.map((h) => h.amount), [60], "no damage inside the ring");
  assert.deepEqual(r.outside.hits, [], "damage outside the ring");
  assert.deepEqual(r.standard.hits.map((h) => h.amount), [48]);
  for (const one of Object.values(r)) assert.ok(one.flew > 20 && one.gone, "the container does not fly or stays in the yard");
  notes.push(`the container lands ${r.middle.hits[0].t.toFixed(2)} s after the ring: 60 inside, nothing outside`);
}

async function core(page, notes) {
  const r = await page.evaluate(() => {
    const { combat } = __G;
    const boss = F.fight();
    const shoot = (name) => {
      const { center } = F.part(name);
      const { x, z } = boss.pos;
      const out = center.clone().sub(F.V(x, center.y, z)).setY(0).normalize();
      const eye = F.V(x, 1.62, z).addScaledVector(out, 12);
      const before = boss.hp;
      const hit = combat.playerShot(eye, center.clone().sub(eye).normalize(), { damage: 20 });
      return [hit && hit.part, before - boss.hp];
    };
    const closed = shoot("core");
    const time = F.open();
    const joints = boss.hitParts().map((p) => p.part);
    const open = [];
    for (let i = 0; i < 6; i++) {
      F.run(0.5);
      open.push(shoot("core"));
    }
    return { closed, time, joints, open };
  });
  assert.deepEqual(r.closed, ["shield", 0], "the core can be hurt in phase 1");
  assert.ok(r.time !== null && r.time <= 3, `the front opens after ${r.time} s`);
  assert.deepEqual(r.joints, ["core"], "a lost joint can still be hit");
  for (const one of r.open) assert.deepEqual(one, ["core", 20], "the open core cannot be hit from 12 m");
  notes.push(`the front opens ${r.time.toFixed(1)} s after the second joint and the core is hit from 12 m`);
}

async function weapons(page, notes) {
  const r = await page.evaluate(() => {
    const { combat } = __G;
    const out = {};
    for (const part of ["joint0", "joint1", "core"]) {
      const boss = F.fight();
      part === "core" && F.open();
      F.stand(29.7, 22);
      const { center, radius } = F.part(part);
      const side = center.clone().sub(F.V(boss.pos.x, center.y, boss.pos.z)).setY(0).normalize();
      if (part !== "core") side.set(side.z, 0, -side.x);
      const from = center.clone().addScaledVector(side, radius + 2.5);
      const dir = side.clone().negate();
      const lost = (attack) => {
        const before = boss.hp;
        attack();
        return before - boss.hp;
      };
      out[part] = {
        harpoon: lost(() => P.special("hp1", from, dir)),
        launcher: lost(() => P.special("gl4", from, dir)),
        arc: lost(() => P.special("ac2", from, dir)),
        scope: lost(() => combat.playerShot(from.clone().addScaledVector(side, 3), dir, { damage: SLArsenal.byId.lr3.def.damage })),
        frag: lost(() => P.blast(from.clone().addScaledVector(side, -1), "frag")),
        rifle: lost(() => combat.playerShot(from, dir, { damage: 28 })),
      };
    }
    return out;
  });
  for (const [part, list] of Object.entries(r)) for (const [weapon, damage] of Object.entries(list)) assert.ok(damage > 0, `${weapon} does not hurt ${part}: ${JSON.stringify(r)}`);
  notes.push("harpoon, launcher, arc coil, scope rifle, rifle and frag hurt both joints and the open core");
}

async function calls(page, notes) {
  const r = await page.evaluate(() => {
    const { enemies } = __G;
    const boss = F.fight();
    F.stand(31, 24);
    const spawned = [];
    const off = __G.events.on("enemy:spawn", ({ enemy }) => spawned.push({ t: F.t, type: enemy.type, role: enemy.role, state: enemy.mode, at: [enemy.pos.x, enemy.pos.z], walkable: __G.physics.nav.isWalkable(enemy.pos.x, enemy.pos.z) }));
    const most = [];
    for (let i = 0; i < 4; i++) {
      boss.wait.call = 0;
      F.run(0.1);
      F.quiet();
      T.god();
      F.run(2.5);
      most.push(F.helpers().length);
    }
    const alarm = F.at("gate_alarm");
    const [first] = F.helpers();
    first.damage(1e5, first.pos.clone(), F.V(0, 0, -1), "body");
    const count = spawned.length;
    boss.wait.call = 0;
    F.run(0.1);
    F.quiet();
    F.run(2.5);
    const out = { most, alarm, spawned: spawned.slice(0, count), after: F.helpers().length, more: spawned.length - count, };
    const real = enemies.spawn;
    enemies.spawn = (type) => (asked.push(type), null);
    const asked = [];
    enemies.list.filter((e) => !e.isBoss).forEach((e) => (e.alive = false));
    boss.wait.call = 0;
    F.run(0.1);
    F.quiet();
    F.run(2.5);
    out.asked = asked;
    out.none = F.helpers().length;
    enemies.spawn = real;
    typeof off === "function" && off();
    return out;
  });
  assert.deepEqual(r.most, [2, 4, 4, 4], "the number of helpers");
  assert.ok(near(r.spawned[0].t - r.alarm[0], 2, 0.1), `helpers come ${r.spawned[0].t - r.alarm[0]} s after the alarm`);
  for (const one of r.spawned) {
    assert.deepEqual([one.type, one.role, one.state], ["stevedore", "rifleman", "investigate"], "a helper is not a Rifleman on the way to the player");
    assert.ok(one.walkable && Math.abs(one.at[0] - 28.5) < 2 && Math.abs(one.at[1] + 1) < 3, `a helper starts at ${one.at}`);
  }
  assert.equal(r.after, 4);
  assert.equal(r.more, 1, "a call brings more than four");
  assert.deepEqual([r.asked, r.none], [["stevedore", "stevedore"], 0], "something else comes when no Rifleman is free");
  notes.push("two Riflemen come out of the east door 2 s after the alarm, never more than four");
}

async function stunned(page, notes) {
  const r = await page.evaluate(() => {
    const wait = (stun) => {
      const boss = F.fight();
      boss.wait.sweep = 0.3;
      const took = stun && __G.enemies.stun(boss, 1.2);
      const again = stun && __G.enemies.stun(boss, 1.2);
      return { took, again, t: F.until(() => boss.state !== "idle") };
    };
    const [plain, held] = [wait(false), wait(true)];
    const boss = F.fight();
    F.away(9);
    boss.wait.sweep = 0;
    F.run(0.2);
    __G.enemies.stun(boss, 1.2);
    F.run(3);
    return { plain, held, hits: F.hits.length };
  });
  assert.ok(near(r.held.t - r.plain.t, 0.8, 0.05), `the stun holds it for ${r.held.t - r.plain.t} s`);
  assert.deepEqual([r.held.took, r.held.again], [true, false], "it can be stunned again and again");
  assert.equal(r.hits, 1, "a stun stops a swing that has begun");
  notes.push("a stun holds the next attack for 0.8 s and never stops one that has begun");
}

async function solid(page, notes) {
  const r = await page.evaluate(() => {
    const { physics, player } = __G;
    __G.enemies.clear();
    const free = physics.nav.isWalkable(38, 17);
    const stuck = [];
    let tried = 0;
    let shot = null;
    let pushed = 0;
    for (const rail of [-5, 0, 5]) {
      const boss = F.fight();
      boss.moveTo(rail);
      F.run(0.1);
      shot ??= physics.raycast(F.V(38 + rail - 6, 1, 17), F.V(1, 0, 0), 12);
      const ways = [-5, 0, 5].map((x) => [physics.nav.isWalkable(38 + x, 7), physics.nav.isWalkable(38 + x, 17)]).flat();
      if (ways.some(Boolean)) stuck.push("route");
      const spots = [];
      for (const side of [-1, 1]) for (const x of [-2.6, -0.5, 0.5, 2.6]) for (const z of [3.6, 5, 6.2, 7.5]) spots.push([38 + rail + x, 12 + side * z]);
      for (const [x, z] of spots) {
        boss.sinkTo(0);
        F.stand(x, z);
        for (let i = 0; i <= 20; i++) {
          boss.sinkTo(i / 20);
          F.step();
        }
        F.run(0.3);
        const { pos } = player;
        const inside = boss.boxes.some((b) => pos.x > b.min.x + 0.05 && pos.x < b.max.x - 0.05 && pos.z > b.min.z + 0.05 && pos.z < b.max.z - 0.05 && pos.y + 1.7 > b.min.y && pos.y + 0.5 < b.max.y);
        pushed += Math.hypot(pos.x - x, pos.z - z) > 0.1;
        const start = pos.clone();
        let far = 0;
        for (let a = 0; a < 8 && far < 2.5; a++) {
          pos.copy(start);
          for (let i = 0; i < 90; i++) {
            player.vel.set(Math.sin((a * Math.PI) / 4) * 4, player.vel.y - 0.3, Math.cos((a * Math.PI) / 4) * 4);
            physics.moveCapsule(pos, player.vel, 1 / 60, 0.38, 1.8, true);
          }
          far = Math.max(far, Math.hypot(pos.x - start.x, pos.z - start.z));
        }
        tried++;
        if (inside || far < 2.5) stuck.push([rail, x, z, inside, +far.toFixed(1)]);
      }
    }
    const boss = F.fight();
    const high = Math.max(...boss.boxes.map((b) => b.max.y));
    boss.sinkTo(1);
    const low = Math.max(...boss.boxes.map((b) => b.max.y));
    __G.enemies.clear();
    return { stuck, tried, shot: shot && shot.dist, pushed, free, after: physics.nav.isWalkable(38, 17), high, low };
  });
  assert.ok(r.free && r.after, "the yard is not free without the boss");
  assert.deepEqual(r.stuck, [], "stuck in the Heron");
  assert.ok(r.shot > 2 && r.shot < 5, `a bullet passes the leg: ${r.shot}`);
  assert.ok(r.pushed > 0, "nobody is pushed out of a leg");
  assert.ok(r.high - r.low > 2.5, "the collision does not sink");
  notes.push(`the legs stop bullets, players and routes; nobody is stuck in ${r.tried} places while it sinks`);
}

async function rails(page, notes) {
  const r = await page.evaluate(() => {
    const boss = F.fight({ rails: true });
    T.god();
    const xs = [];
    for (const [x, z] of [[29.7, 16.7], [47, 10], [38, 12], [31, 24]]) {
      F.stand(x, z);
      T.god();
      F.run(8, () => void xs.push([boss.pos.x, boss.pos.z]));
    }
    const under = Math.abs(boss.pos.x - 38);
    F.stand(boss.pos.x, 12);
    T.god();
    F.run(6);
    return { min: Math.min(...xs.map((p) => p[0])), max: Math.max(...xs.map((p) => p[0])), z: [...new Set(xs.map((p) => p[1]))], away: Math.hypot(boss.pos.x - __G.player.pos.x, boss.pos.z - __G.player.pos.z), under };
  });
  assert.ok(r.min >= 33 - 1e-6 && r.max <= 43 + 1e-6 && r.max - r.min > 3, `it moves from ${r.min} to ${r.max}`);
  assert.deepEqual(r.z, [12], "it leaves its rails");
  assert.ok(r.away > 3.5, `somebody under it stays ${r.away.toFixed(1)} m away from the arm`);
  notes.push(`it moves between ${r.min.toFixed(1)} and ${r.max.toFixed(1)} on its rails`);
}

async function standing(page, notes) {
  const r = await page.evaluate(async ([bx, bz]) => {
    const { player, enemies } = __G;
    const { every } = SLHeron.SPEC.call;
    const wait = (x, z) => {
      enemies.clear();
      __G.game.difficulty = "hard";
      SLHeron.SPEC.railSpeed = 1.4;
      SLHeron.SPEC.call.every = 1e9;
      F.stand(x, z);
      F.boss = SLBosses.spawn("heron", [38, 12], { lastThrow: false });
      F.forget();
      const from = F.t;
      let low = 100;
      F.run(30, () => ((low = Math.min(low, player.health)), player.alive));
      return { alive: player.alive, t: F.t - from, low, hits: F.hits.map((h) => Math.round(h.amount)) };
    };
    const cover = wait(bx, bz);
    const open = wait(29.7, 16.7);
    SLHeron.SPEC.call.every = every;
    const after = { state: __G.game.state };
    await __G.game.start({ skipIntro: true, mode: "mission" });
    F.run(0.2);
    after.left = F.left();
    return { cover, open, after };
  }, BEHIND);
  assert.ok(r.cover.hits.length && r.cover.hits.every((amount) => amount === 60), `behind a container only throws hurt: ${JSON.stringify(r.cover)}`);
  assert.equal(r.open.alive, false, `30 s in the open do not kill: ${JSON.stringify(r.open)}`);
  assert.deepEqual([r.after.left.models, r.after.left.enemies, r.after.left.bars], [0, 0, 0], "something stays after death and a restart");
  notes.push(`standing in the open kills after ${r.open.t.toFixed(0)} s; behind a container only throws hurt: ${r.cover.hits.join(", ")}`);
}

async function leaves(page, notes) {
  const r = await page.evaluate(async () => {
    const { enemies, game, physics, explosives } = __G;
    enemies.clear();
    explosives.reset();
    const clean = F.left();
    const busy = () => {
      const boss = F.fight();
      boss.wait.call = 0;
      F.run(0.1);
      F.quiet();
      F.run(2.2);
      boss.wait.call = 0;
      boss.wait.throw = 0;
      F.until(() => F.named("heron-flying").visible);
      return boss;
    };
    const out = { clean };
    const late = () => {
      F.forget();
      F.run(3);
      explosives.reset();
      return { sounds: F.sounds.filter((s) => /heron|gate_alarm/.test(s.name)).length, ...F.left() };
    };
    busy();
    enemies.clear();
    out.cleared = late();
    busy();
    await game.start({ skipIntro: true, mode: "mission" });
    out.restarted = late();
    const boss = busy();
    F.lose(0, 1);
    F.until(() => F.part("core").open);
    F.forget();
    boss.wait.throw = 0;
    F.until(() => F.named("heron-ring").visible);
    F.helpers().forEach((e) => (e.damage(1e5, e.pos.clone(), F.V(0, 1, 0), "body"), 0));
    boss.damage(1e5, boss.pos.clone(), F.V(0, 0, -1), "core");
    F.forget();
    out.ring = F.named("heron-ring").visible;
    F.run(12);
    out.dead = F.left();
    out.hurt = F.hits.length;
    const memory = [];
    for (let i = 0; i < 6; i++) {
      F.fight().wait.throw = 0;
      F.until(() => F.named("heron-ring").visible);
      window.__step = 2;
      while (window.__step > 0) await new Promise((r) => setTimeout(r, 20));
      enemies.clear();
      window.__step = 2;
      while (window.__step > 0) await new Promise((r) => setTimeout(r, 20));
      memory.push(__G.renderer.info.memory.geometries);
    }
    out.memory = memory;
    busy();
    return out;
  });
  const { sounds: a, ...cleared } = r.cleared;
  const { sounds: b, ...restarted } = r.restarted;
  assert.deepEqual([a, b], [0, 0], "a sound comes after the fight");
  assert.deepEqual(cleared, r.clean, "clearing leaves something behind");
  assert.deepEqual(restarted, r.clean, "a restart leaves something behind");
  assert.equal(r.ring, false, "the ring stays after its death");
  assert.equal(r.hurt, 0, "it hurts after its death");
  assert.deepEqual([r.dead.models, r.dead.routes, r.dead.bars], [r.clean.models + 1, r.clean.routes, r.clean.bars], "its death leaves more than the wreck");
  assert.equal(new Set(r.memory.slice(1)).size, 1, `geometry stays behind: ${r.memory}`);
  await page.evaluate(() => {
    T.finishIntro();
    __G.game.pause();
    document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
  });
  await page.waitForFunction(() => T.screen() === "title", null, { timeout: 20000 });
  const quit = await page.evaluate(() => F.left());
  assert.deepEqual([quit.models, quit.enemies, quit.bars, quit.routes], [0, 0, 0, 0], "quitting leaves something behind");
  notes.push("after its death only the wreck is left; restart and quitting leave no ring, container, sound, helper, model or collision");
}

async function frames(page, notes) {
  const r = await page.evaluate(() => {
    const boss = F.fight();
    const lists = [boss.hitParts(), boss.hitParts()];
    const same = lists[0] === lists[1] && lists[0].every((p, i) => p === lists[1][i] && p.center === lists[1][i].center);
    F.stand(4, -8);
    F.run(0.5);
    const shut = [boss.hitParts(), boss.hitParts()];
    const closed = shut[0] === shut[1] && shut[0].length === 3 && shut[0].every((p, i) => !p.open && p.center === lists[0][i].center && p.part === lists[0][i].part);
    F.stand(29.7, 16.7);
    F.run(0.5);
    F.lose(0);
    F.stand(4, -8);
    F.run(0.5);
    const left = [boss.hitParts().map((p) => p.part).join(), boss.hitParts() === shut[0]];
    const lights = [];
    boss.group.parent.traverse((o) => o.isLight && lights.push(o));
    return { same, closed, left, lights: lights.length };
  });
  assert.equal(r.same, true, "hitParts() makes new objects");
  assert.equal(r.closed, true, "hitParts() makes new objects while closed");
  assert.deepEqual(r.left, ["joint1,core", true]);
  assert.equal(r.lights, 0);
  notes.push("hitParts() reuses its objects; no lights");
}

async function lastThrow(page, notes) {
  const r = await page.evaluate(async () => {
    const { enemies, level, player, hud, physics } = __G;
    const { climb } = level;
    const said = [];
    const radio = hud.radio;
    hud.radio = function (text, ...rest) {
      said.push({ text, t: F.t });
      return radio.call(this, text, ...rest);
    };
    const spot = climb.wreck.getWorldPosition(F.V());
    const flying = () => F.named("heron-flying").visible;
    const ring = () => F.named("heron-ring").visible;
    const ending = (options) => {
      climb.set(false);
      const boss = F.fight({ lastThrow: true, ...options });
      F.open();
      Object.assign(boss.wait, { sweep: 0, throw: 0, call: 0 });
      return boss;
    };
    const finish = () => F.boss.damage(1e5, F.boss.pos.clone(), F.V(0, 0, -1), "core");
    const out = {};

    const { THREE } = __G;
    const label = () => document.body.textContent.includes("LAST THROW");
    const cliff = SLFulmar.HEADLAND.map(([x, z]) => new THREE.Vector2(x, z));
    const inCliff = ({ x, y, z }) => {
      if (y >= SLFulmar.TOP) return 0;
      let inside = false;
      let depth = 99;
      cliff.forEach((a, i) => {
        const b = cliff[(i + 1) % cliff.length];
        if (a.y > z !== b.y > z && x < a.x + ((z - a.y) / (b.y - a.y)) * (b.x - a.x)) inside = !inside;
        const along = Math.min(1, Math.max(0, ((x - a.x) * (b.x - a.x) + (z - a.y) * (b.y - a.y)) / a.distanceToSquared(b)));
        depth = Math.min(depth, Math.hypot(x - a.x - along * (b.x - a.x), z - a.y - along * (b.y - a.y)));
      });
      return inside ? depth : 0;
    };
    const accident = (rail, turn, carrying) => {
      const boss = ending();
      boss.moveTo(rail);
      boss.arm.turn = turn;
      F.stand(24, 20);
      if (carrying) F.until(() => F.onHook().visible, 15);
      F.quiet();
      const walls = physics.boxes.filter((box) => !boss.boxes.includes(box) && box.max.y - box.min.y < 39);
      const one = { rail, carrying, killed: finish(), hp: boss.hp, again: finish(), alive: boss.alive, parts: boss.hitParts().length, ring: 0, label: 0, low: 99 };
      F.forget();
      const from = F.t;
      const path = [];
      let turned = 0;
      let was = boss.arm.turn;
      let q = null;
      F.until(() => {
        if (climb.object.visible) return true;
        ring() && one.ring++;
        label() && one.label++;
        turned += boss.arm.turn - was;
        was = boss.arm.turn;
        const thrown = F.named("heron-thrown");
        if (!thrown) return false;
        const at = thrown.getWorldPosition(F.V());
        q = thrown.getWorldQuaternion(new THREE.Quaternion());
        path.push({ at, q, t: F.t, fly: flying(), held: F.onHook().visible, alive: boss.alive, turned });
        return false;
      }, 25);
      one.seconds = F.t - from;
      const last = path.at(-1);
      const first = path.findIndex((step) => step.fly);
      one.snag = path.find((step) => step.held).t - from;
      one.turns = path[first].turned / Math.PI / 2;
      one.off = last.at.distanceTo(spot);
      one.rolled = last.q.angleTo(climb.wreck.getWorldQuaternion(new THREE.Quaternion()));
      one.aliveInFlight = last.alive;
      one.aliveAfter = boss.alive;
      const speed = (i) => path[i + 1].at.clone().sub(path[i].at).divideScalar(path[i + 1].t - path[i].t);
      const before = speed(first - 3).setY(0);
      const after = speed(first + 1);
      one.rise = after.y;
      after.setY(0);
      one.angle = THREE.MathUtils.radToDeg(before.angleTo(after));
      one.pace = after.length() / before.length();
      let hit = first + 2;
      one.bend = 0;
      for (; hit < path.length - 2; hit++) {
        const now = speed(hit);
        const step = path[hit + 1].t - path[hit].t;
        const pull = (now.y - speed(hit - 1).y) / step;
        if (Math.abs(pull + 9.81) > 1) break;
        one.bend = Math.max(one.bend, Math.hypot(now.x - after.x, now.z - after.z));
      }
      one.flight = path[hit].t - path[first].t;
      one.hitHigh = path[hit].at.y - spot.y;
      one.through = 0;
      one.inCliff = 0;
      for (const step of path.slice(first, hit))
        for (const x of [-3, -1.5, 0, 1.5, 3])
          for (const y of [-1.25, 0, 1.25])
            for (const z of [-1.2, 0, 1.2]) {
              const c = F.V(x, y, z).applyQuaternion(step.q).add(step.at);
              one.low = Math.min(one.low, c.y);
              one.inCliff = Math.max(one.inCliff, inCliff(c));
              for (const { min, max } of walls) one.through = Math.max(one.through, Math.min(c.x - min.x, max.x - c.x, c.y - min.y, max.y - c.y, c.z - min.z, max.z - c.z));
            }
      one.attacks = F.sounds.filter((s) => /heron_horn|gate_alarm|telegraph/.test(s.name)).length;
      one.hits = F.hits.length;
      one.shown = [ring(), flying()];
      F.run(8);
      one.open = climb.object.visible;
      one.left = F.left();
      return one;
    };
    out.accidents = [[0, 0, false], [-5, 2, false], [5, 4, false], [-5, 3, true], [0, 1, true], [5, 5, true]].map((from) => accident(...from));
    out.keepsClear = climb.boxes.every((one) => !F.boss.boxes.some((other) => ["x", "y", "z"].every((k) => one.min[k] < other.max[k] && one.max[k] > other.min[k])));
    climb.set(false);
    enemies.clear();
    out.clean = F.left();

    ending();
    F.stand(24, 20);
    said.length = 0;
    F.stand(spot.x + 2.4, spot.z + 2.6);
    out.nearBy = Math.hypot(player.pos.x - spot.x, player.pos.z - spot.z);
    finish();
    const from = F.t;
    F.forget();
    const stayed = F.run(8, () => !flying() && !climb.object.visible);
    out.waited = stayed;
    out.told = said.filter((s) => /cliff/i.test(s.text)).map((s) => s.t - from);
    F.stand(24, 20);
    out.goesOn = F.until(() => climb.object.visible);
    out.hurtWaiting = F.hits.length;

    ending();
    const rifleman = (x, z) => enemies.spawn("stevedore", F.V(x, 0, z), { role: "rifleman", state: "alert", target: player.pos });
    const crushed = [0, 1].map((i) => rifleman(spot.x + i * 0.8, spot.z + 0.8 - i * 0.6));
    const far = rifleman(20, 27);
    F.stand(24, 20);
    finish();
    F.until(flying, 15);
    F.run(1.2);
    F.helpers().forEach((e, i) => e !== far && e.pos.set(spot.x + (i ? 0.9 : 0), 0, spot.z + (i ? -0.4 : 0.4)));
    crushed[1].damage(1e5, crushed[1].pos.clone(), F.V(0, 0, 1), "body");
    out.lying = !!crushed[1].fallen;
    F.stand(spot.x + 0.4, spot.z + 1);
    const health = player.health;
    F.forget();
    F.until(() => climb.object.visible);
    out.crushed = crushed.map((e) => [e.alive, !!e.fallen]);
    out.farAlive = far.alive;
    const inside = () => climb.boxes.some((b) => player.pos.x + 0.3 > b.min.x && player.pos.x - 0.3 < b.max.x && player.pos.z + 0.3 > b.min.z && player.pos.z - 0.3 < b.max.z && player.pos.y < b.max.y - 0.05 && player.pos.y + 1.7 > b.min.y);
    out.inside = inside();
    far.damage(1e5, far.pos.clone(), F.V(0, 1, 0), "body");
    out.lost = health - player.health;
    const was = player.pos.clone();
    const [end] = T.stride([[36, -12]], { secs: 4 });
    out.walked = Math.hypot(end.x - was.x, end.z - was.z);
    enemies.clear();

    climb.set(false);
    F.fight({ lastThrow: false });
    F.open();
    out.plain = [finish(), F.boss.alive];
    F.run(6);
    out.plainClosed = !climb.object.visible;
    hud.radio = radio;
    return out;
  });
  for (const one of r.accidents) {
    const told = JSON.stringify(one);
    assert.deepEqual([one.killed, one.again, one.hp, one.alive, one.parts], [true, false, 0, true, 0], `it does not live until the container lies: ${told}`);
    assert.deepEqual([one.ring, one.label, one.attacks, one.hits, ...one.shown], [0, 0, 0, 0, false, false], `it still aims: ${told}`);
    assert.ok(one.turns >= 1 && one.turns < 2.7 && one.snag < 1.5 && one.seconds > 4.5 && one.seconds < 8.5, `the spin: ${told}`);
    assert.ok(one.angle < 10 && Math.abs(one.pace - 1) < 0.15 && Math.abs(one.rise) < 1, `it does not leave with the speed of the arm: ${told}`);
    assert.ok(one.bend < 0.05 && one.flight > 1 && one.hitHigh > 1.5, `the path bends: ${told}`);
    assert.ok(one.through < 0.2 && one.inCliff < 0.6 && one.low > 0, `it flies through something: ${told}`);
    assert.ok(one.off < 0.1 && one.rolled < 0.03, `it jumps into its place: ${told}`);
    assert.deepEqual([one.aliveInFlight, one.aliveAfter, one.open], [true, false, true], `it dies before the container lies or the way stays closed: ${told}`);
    assert.deepEqual([one.left.models, one.left.routes, one.left.enemies], [r.clean.models + 1, 0, 0], `more than the wreck stays: ${told}`);
  }
  assert.equal(r.keepsClear, true, "the wreck lies on the climb");
  assert.ok(r.nearBy < 4 && r.waited, `it throws at a player ${r.nearBy} m from the landing place`);
  assert.ok(r.told.length === 1 && near(r.told[0], 3, 0.1), `radio after ${r.told} s`);
  assert.ok(r.goesOn > 1.5 && r.goesOn < 7 && r.hurtWaiting === 0, `it goes on after ${r.goesOn} s, ${r.hurtWaiting} hits`);
  assert.deepEqual([r.lying, r.crushed, r.farAlive], [true, [[false, false], [false, false]], true], "enemies under the container");
  assert.ok(!r.inside && r.lost === 0 && r.walked > 2, `the player under the container: ${JSON.stringify(r)}`);
  assert.deepEqual([r.plain, r.plainClosed], [[true, false], true], "lastThrow: false still throws");
  const climbed = await page.evaluate(() => {
    __G.level.climb.set(false);
    F.fight({ lastThrow: true });
    F.open();
    F.stand(24, 20);
    F.boss.damage(1e5, F.boss.pos.clone(), F.V(0, 0, -1), "core");
    F.until(() => !F.boss.alive);
    F.run(6);
    F.stand(24, 20);
  }).then(() => page.evaluate(fulmar.climbRoute));
  assert.deepEqual([climbed.onContainer, climbed.onStairs, climbed.onTop, climbed.end], [true, true, true, 9], `no climb after the throw: ${JSON.stringify(climbed)}`);
  await page.evaluate(() => __G.level.climb.set(false));
  const span = (key, digits = 1) => [Math.min, Math.max].map((pick) => pick(...r.accidents.map((one) => one[key])).toFixed(digits)).join(" to ");
  notes.push(`the end: ${span("seconds")} s from the last hit to the open way, ${span("turns")} turns, the container leaves ${span("angle")} degrees beside the arm's direction with ${span("pace", 2)} of its speed, flies ${span("flight")} s and goes ${span("through", 2)} m into walls; then the climb to 9 m works; it waits for a player ${r.nearBy.toFixed(1)} m away and goes on after ${r.goesOn.toFixed(1)} s`);
}

async function closes(page, notes) {
  const ways = await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(2);
    const { climb } = __G.level;
    const found = [];
    const state = (when) => {
      F.run(4);
      found.push([when, climb.object.visible, climb.boxes.length, F.left().models]);
    };
    const end = (until) => {
      climb.set(false);
      F.fight({ lastThrow: true });
      F.open();
      F.stand(24, 20);
      F.boss.damage(1e5, F.boss.pos.clone(), F.V(0, 0, -1), "core");
      F.until(until);
    };
    const inFlight = () => F.named("heron-flying").visible;
    const landed = () => climb.object.visible;
    for (const [name, until] of [["flight", inFlight], ["impact", landed]]) {
      end(until);
      await __G.game.start({ skipIntro: true, mode: "mission" });
      state(`restart after ${name}`);
      end(until);
      __G.player.damage(1e4, null, "fall");
      F.run(0.5);
      await __G.game.start({ skipIntro: true, mode: "mission" });
      state(`death after ${name}`);
    }
    end(inFlight);
    return found;
  });
  for (const [when, open, boxes, models] of ways) assert.deepEqual([open, boxes, models], [false, 0, 0], `the headland is open: ${when}`);
  const quit = async () => {
    await page.evaluate(() => {
      T.finishIntro();
      __G.game.pause();
      document.querySelector('.m-screen[data-s="paused"] [data-act="totitle"]').click();
    });
    await page.waitForFunction(() => T.screen() === "title", null, { timeout: 20000 });
    return page.evaluate(() => (F.run(3), [__G.level.climb.object.visible, F.left().models]));
  };
  assert.deepEqual(await quit(), [false, 0], "quitting during the flight opens the headland");
  await page.evaluate(async () => {
    await __G.game.start({ skipIntro: true, mode: "mission" });
    T.sim(2);
    __G.level.climb.set(true);
  });
  assert.deepEqual(await quit(), [false, 0], "quitting after the throw leaves the headland open");
  notes.push("restart, death and quitting close the headland, during the flight and after it");
}

async function lowCover(page, notes) {
  const r = await page.evaluate(() => {
    const { physics, player, input } = __G;
    let down = false;
    const read = input.update;
    input.update = function (step) {
      read.call(this, step);
      this.crouch = down;
    };
    const ring = () => F.named("heron-ring");
    const hurt = (height, crouch) => {
      const boss = F.fight();
      F.stand(24, 20);
      boss.wait.throw = 0;
      F.until(() => ring().visible, 15);
      const { x, z } = ring().position;
      const wall = physics.addBox([x - 1.5, 0, z + 1], [x + 1.5, height, z + 1.4], { surface: "metal", noNav: true });
      down = crouch;
      F.forget();
      F.until(() => {
        F.stand(x, z + 2);
        return !ring().visible;
      }, 4);
      down = false;
      physics.removeBox(wall);
      return F.hits.length;
    };
    const both = (height) => [hurt(height, false), hurt(height, true)];
    const crate = ([cx, cz], crouch) => {
      const boss = F.fight();
      const away = F.V(cx - 38, 0, cz - 12).normalize();
      const side = (d) => [cx + away.x * d, cz + away.z * d];
      F.stand(...side(-1.4));
      boss.wait.throw = 0;
      F.until(() => ring().visible, 15);
      down = crouch;
      F.forget();
      F.until(() => (F.stand(...side(1.2)), !ring().visible), 4);
      down = false;
      return F.hits.length;
    };
    const out = { low: both(0.8), knee: both(0.9), hip: both(1.05), waist: both(1.2), chest: both(1.35), high: both(1.6), health: player.alive };
    const CRATE = [40, -7];
    out.crate = [crate(CRATE, false), crate(CRATE, true)];
    F.fight();
    F.away(9);
    const { x, z } = player.pos;
    const toward = F.V(38 - x, 0, 12 - z).normalize();
    const [bx, bz] = [x + toward.x, z + toward.z];
    const box = physics.addBox([bx - 0.5, 0, bz - 0.5], [bx + 0.5, 1, bz + 0.5], { surface: "wood", noNav: true });
    down = true;
    F.run(1);
    out.swing = F.swing();
    physics.removeBox(box);
    const boss = F.fight();
    F.stand(CRATE[0] + 0.1, CRATE[1] - 1.2);
    F.run(1);
    F.forget();
    boss.wait.throw = 0;
    F.run(6);
    out.stays = F.hits.length;
    boss.wait.throw = 1e9;
    boss.wait.call = 0;
    F.run(0.1);
    F.quiet();
    F.forget();
    for (let i = 0; i < 75; i++) {
      player.health = 100;
      F.run(0.2);
    }
    out.shot = F.hits.length;
    input.update = read;
    __G.enemies.clear();
    return out;
  });
  const { crate, swing, stays, shot, ...heights } = r;
  assert.deepEqual(heights, { low: [1, 1], knee: [1, 0], hip: [1, 0], waist: [1, 0], chest: [0, 0], high: [0, 0], health: true }, "hits behind objects of 0.8 to 1.6 m, standing and crouched");
  assert.deepEqual(crate, [1, 0], "hits behind the crate in the works yard, standing and crouched");
  assert.equal(swing, 1, "the swing misses a player crouched behind a crate");
  assert.ok(stays >= 1, "a player who stays crouched behind a crate is never hit by a throw");
  assert.ok(shot >= 1, "the Riflemen never hit a player crouched behind a crate");
  notes.push(`an object of 0.9 to 1.2 m stops a thrown container for a crouched player only, a higher one also for a standing one; staying crouched behind a crate still costs the swing, the next throw and ${shot} shots in 15 s`);
}

async function mark(page, notes) {
  const r = await page.evaluate(() => {
    const { physics, player } = __G;
    const at = () => F.named("heron-mark");
    const out = { idle: null, sizes: [] };
    for (const lost of [[], [0], [0, 1]]) {
      const boss = F.fight();
      F.lose(...lost);
      if (lost.length === 2) F.until(() => F.part("core").open);
      F.run(1);
      F.away([13.5, 9.5, 5.5][lost.length]);
      out.idle ??= at().visible;
      F.forget();
      boss.wait.sweep = 0;
      F.until(() => boss.state === "back");
      F.quiet();
      const from = F.t;
      const seen = at().visible;
      let far = 0;
      const spot = at().geometry.attributes.position;
      const p = F.V();
      at().updateWorldMatrix(true, false);
      for (let i = 0; i < spot.count; i++) far = Math.max(far, p.fromBufferAttribute(spot, i).applyMatrix4(at().matrixWorld).setY(0).distanceTo(F.V(boss.pos.x, 0, boss.pos.z)));
      let shown = 0;
      F.until(() => (at().visible && (shown = F.t - from), boss.state === "idle"));
      out.sizes.push({ seen, far: +far.toFixed(2), shown, height: +at().getWorldPosition(p).y.toFixed(2), after: at().visible });
    }
    const place = (angle, d, sign, off) => {
      const { x, z } = F.boss.pos;
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      return [x + sin * d + cos * sign * off, z + cos * d - sin * sign * off];
    };
    const free = (spot) => physics.nav.isWalkable(...spot) && !F.behindWall(...spot);
    const { arc } = SLHeron.SPEC.sweep;
    const beside = (d, sign) => {
      F.fight();
      const base = Array.from({ length: 60 }, (_, i) => (i * Math.PI) / 30).find((a) => free(place(a, d, 1, 0)) && [0.6, 1.6].every((off) => free(place(a + sign * arc, d, sign, off))));
      return base === undefined ? null : [1.6, 0.6].map((off) => swingAt(base, d, sign, off));
    };
    const swingAt = (base, d, sign, off) => {
      const boss = F.fight();
      F.stand(...place(base, d, 1, 0));
      const { x, z } = player.pos;
      F.forget();
      boss.wait.sweep = 0;
      F.until(() => boss.state === "back");
      F.quiet();
      const spot = place(Math.atan2(x - boss.pos.x, z - boss.pos.z) + sign * arc, d, sign, off);
      F.until(() => (F.hits.length || F.stand(...spot), boss.state === "idle"));
      return F.hits.length;
    };
    out.sides = [6, 7, 8, 9, 10, 11, 12].flatMap((d) => [-1, 1].map((sign) => beside(d, sign)));
    const gone = (end) => {
      const boss = F.fight();
      F.away(9);
      boss.wait.sweep = 0;
      F.until(() => boss.state === "back");
      F.run(0.2);
      F.quiet();
      end(boss);
      F.run(0.1);
      return !!at()?.visible;
    };
    out.gone = [gone(() => F.lose(0, 1)), gone((boss) => boss.damage(1e5, boss.pos.clone(), F.V(0, 0, -1), "joint0")), gone(() => __G.enemies.clear())];
    __G.enemies.clear();
    return out;
  });
  assert.equal(r.idle, false, "the ground is marked without a swing");
  for (const [i, one] of r.sizes.entries()) {
    assert.ok(one.seen && !one.after && near(one.far, [14, 10, 6][i], 0.05) && one.height < 0.2, `the mark of the swing: ${JSON.stringify(r.sizes)}`);
    assert.ok(one.shown >= 1.7, `the mark goes ${one.shown.toFixed(2)} s after the horn starts, which sounds for 1.7 s`);
  }
  const sides = r.sides.filter(Boolean);
  assert.ok(sides.length >= 4, JSON.stringify(r.sides));
  assert.ok(sides.every(([out]) => out === 0) && sides.some(([, on]) => on === 1), `hits 1.6 and 0.6 m beside the outer line of the swing, which is marked to 1.25 m: ${JSON.stringify(r.sides)}`);
  assert.deepEqual([r.gone[0], r.gone[2]], [false, false], `the mark stays after the swing was broken off: ${r.gone}`);
  notes.push(`the ground the arm sweeps is marked to 14, 10 and 6 m for ${r.sizes[0].shown.toFixed(1)} s, from the horn on; nobody beside the mark is hit`);
}

async function plates(page, notes) {
  const r = await page.evaluate(() => {
    const { THREE, fx, scene } = __G;
    const boss = F.fight();
    F.stand(24, 20);
    boss.wait.throw = 0;
    F.until(() => F.named("heron-ring").visible, 15);
    F.quiet();
    fx.clear();
    F.until(() => !F.named("heron-ring").visible, 4);
    const out = { live: 0, round: 0, widest: 0, thick: 0, colors: [] };
    const m = new THREE.Matrix4();
    const [at, turn, size] = [F.V(), new THREE.Quaternion(), F.V()];
    const mesh = scene.getObjectByName("fx_plates");
    if (!mesh) return { ...out, round: fx.stats?.().debris };
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox.getSize(F.V());
    F.run(1.5, () => {
      fx.update(1 / 60);
      scene.getObjectByName("fx_debris").visible && out.round++;
      let live = 0;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        m.decompose(at, turn, size);
        if (size.x < 1e-3) continue;
        live++;
        const width = Math.max(size.x * box.x, size.z * box.z);
        out.thick = Math.max(out.thick, (size.y * box.y) / width);
        out.widest = Math.max(out.widest, width / at.distanceTo(__G.camera.position));
      }
      out.live = Math.max(out.live, live);
    });
    __G.enemies.clear();
    return out;
  });
  assert.ok(r.live >= 30, `${r.live} plates`);
  assert.equal(r.round, 0, "a thrown container breaks into round pieces");
  assert.ok(r.thick < 0.5, `a plate is ${r.thick} as thick as wide`);
  assert.ok(r.widest <= 0.2, `a plate ${r.widest} times as wide as its distance fills the view`);
  notes.push(`a thrown container breaks into ${r.live} flat plates, the widest ${r.widest.toFixed(2)} of its distance from the eye`);
}

async function floor(page, notes) {
  const r = await page.evaluate(() => {
    const { THREE } = __G;
    const seen = (object) => {
      const meshes = [];
      object.updateWorldMatrix(true, true);
      object.traverseVisible((o) => o.isMesh && meshes.push(o));
      const ray = new THREE.Raycaster();
      const { height, hang } = SLHeronModel.CONTAINER;
      const spots = [-2.5, -1.3, 0.1, 1.3, 2.5].flatMap((x) => [-0.9, 0.1, 0.9].map((z) => [x, z]));
      return spots.filter(([x, z]) => {
        const from = object.localToWorld(F.V(x, -hang - height - 2, z));
        const to = object.localToWorld(F.V(x, -hang - height / 2, z));
        ray.set(from, to.clone().sub(from).normalize());
        ray.far = from.distanceTo(to);
        return ray.intersectObjects(meshes, false).length > 0;
      }).length;
    };
    const boss = F.fight();
    F.stand(24, 20);
    boss.wait.throw = 0;
    F.until(() => F.onHook().visible, 15);
    const held = seen(F.onHook().parent);
    F.until(() => F.named("heron-flying").visible, 15);
    F.run(0.3);
    const flying = seen(F.named("heron-flying").children[0]);
    __G.enemies.clear();
    return { held, flying };
  });
  assert.deepEqual(r, { held: 15, flying: 15 }, "places of 15 where the container has a floor, on the hook and in the air");
  notes.push("the container has its floor on the hook and in the air");
}

async function crushes(page, notes) {
  const r = await page.evaluate(() => {
    const { enemies, level, player } = __G;
    const { climb } = level;
    const spot = climb.wreck.getWorldPosition(F.V());
    const kinds = [["hound"], ["stevedore", "rifleman"], ["stevedore", "mechanic"], ["stevedore", "foreman"]];
    const out = kinds.map(([type, role]) => {
      climb.set(false);
      const boss = F.fight({ lastThrow: true });
      F.open();
      F.stand(24, 20);
      const enemy = enemies.spawn(type, F.V(20, 0, 20), { role, state: "alert", target: player.pos });
      boss.damage(1e5, boss.hitParts()[0].center.clone(), F.V(0, 0, 1), "core");
      F.until(() => {
        player.health = player.maxHealth;
        enemy.pos.set(spot.x, 0, spot.z);
        return climb.object.visible;
      }, 20);
      return [role || type, climb.object.visible, enemy.alive, !!enemy.fallen];
    });
    climb.set(false);
    enemies.clear();
    return out;
  });
  assert.deepEqual(r, ["hound", "rifleman", "mechanic", "foreman"].map((name) => [name, true, false, false]), "who the last container leaves alive or repairable");
  notes.push("the last container crushes Hounds and every kind of Stevedore for good");
}

async function wreckStays(page, notes) {
  const r = await page.evaluate(async () => {
    const { THREE, enemies, physics, player, fx, level } = __G;
    const { climb } = level;
    enemies.clear();
    climb.set(false);
    __G.explosives.reset();
    const out = { clean: F.left() };
    const old = new Set(physics.boxes);
    const mine = () => physics.boxes.filter((b) => !old.has(b));
    const fall = (rail, turn, { x = 24, z = 20, secs = 6 } = {}) => {
      const boss = F.fight();
      F.open();
      F.stand(x, z);
      boss.damage(1e5, boss.pos.clone(), F.V(0, 0, -1), "core");
      boss.arm.turn = turn;
      boss.moveTo(rail);
      F.forget();
      F.run(secs);
      return boss;
    };

    const boss = fall(0, 2.4);
    out.dead = F.left();
    out.shown = !!F.named("heron") && F.named("heron").visible;
    const lit = [];
    out.shown && F.named("heron").traverseVisible((o) => o.isMesh && [].concat(o.material).forEach((m) => {
      const glow = m.isMeshBasicMaterial ? m.color : m.emissive;
      if (glow && glow.r + glow.g + glow.b > 0.01) lit.push(o.parent.name || o.name);
    }));
    out.lit = lit;
    const { smoke } = fx;
    let puffs = 0;
    fx.smoke = (...rest) => (puffs++, smoke(...rest));
    F.run(5, () => void SLBosses.update(1 / 60));
    fx.smoke = smoke;
    out.puffs = puffs;

    const meshes = [];
    out.shown && F.named("heron").traverseVisible((o) => o.isMesh && meshes.push(o));
    const ray = new THREE.Raycaster();
    const aims = { seen: 0, stopped: 0, targets: 0, holes: [] };
    for (let turn = 0; turn < 24; turn++)
      for (const from of [1.6, 6])
        for (const [dx, dy, dz] of [[0, 0.8, 0], [0, 4.5, 0], [0, 6, 0], [3, 2, -3], [4, 1.2, -4], [-2, 5, 2], [0, 1, 5], [0, 2, -5]]) {
          const a = (turn * Math.PI) / 12;
          const eye = F.V(38 + Math.sin(a) * 9, from, 12 + Math.cos(a) * 9);
          const dir = F.V(38 + dx, dy, 12 + dz).sub(eye).normalize();
          enemies.raycast(eye, dir, 60) && aims.targets++;
          ray.set(eye, dir);
          ray.far = 16;
          const seen = ray.intersectObjects(meshes, false)[0];
          if (!seen) continue;
          const hit = physics.raycast(eye, dir, 60);
          if (hit && hit.dist < seen.distance - 0.6) continue;
          aims.seen++;
          if (hit && hit.dist < seen.distance + 0.9) aims.stopped++;
          else aims.holes.push([seen.object.parent.name, ...seen.point.toArray().map((v) => +v.toFixed(1))].join(" "));
        }
    out.aims = aims;

    const head = F.named("heron-head");
    const tip = head ? head.localToWorld(F.V(0, 0, 2.4)) : F.V(42, 0, 8);
    out.through = [0, 1, 2, 3].map((i) => {
      const a = (i * Math.PI) / 4;
      const [ax, az] = [Math.sin(a) * 3, Math.cos(a) * 3];
      F.stand(tip.x - ax, tip.z - az);
      const [end] = T.stride([[tip.x + ax, tip.z + az]], { secs: 2, reach: 0.4 });
      return end.there && Math.abs(end.z - (tip.z + az)) < 0.5;
    });
    for (const [x, z] of [[38, 12], [38, 7.6], [tip.x + 1.2, tip.z]]) {
      F.stand(x, z);
      F.run(2);
    }
    out.hurt = F.hits.length;

    const grid = () => {
      const { blocked, w, minX, minZ, cell } = physics.nav._grid();
      return { blocked: blocked.slice(), at: (i) => [minX + ((i % w) + 0.5) * cell, minZ + (Math.floor(i / w) + 0.5) * cell] };
    };
    const places = { jetty: [-46, 5], doors: [27, -1], foot: [35.2, -14.6], stack: [38, -3], south: [38, 21], west: [27, 12], east: [44.5, 12], generator: [10, 24] };
    const route = (a, b) => {
      const path = physics.nav.findPath(F.V(...[a[0], 0, a[1]]), F.V(b[0], 0, b[1]));
      const last = path && path[path.length - 1];
      if (!last || Math.hypot(last.x - b[0], last.z - b[1]) > 1.5) return null;
      return path.reduce((sum, p, i) => sum + (i ? Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : Math.hypot(p.x - a[0], p.z - a[1])), 0);
    };
    const names = Object.keys(places);
    const pairs = names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b]));
    enemies.clear();
    climb.set(true);
    const free = grid();
    const before = pairs.map(([a, b]) => route(places[a], places[b]));
    out.unknown = pairs.filter((_, i) => before[i] === null);
    out.ways = [];
    out.sealed = [];
    out.blocks = [];
    for (const rail of [-5, 0, 5])
      for (let i = 0; i < 6; i++) {
        const turn = (i * Math.PI) / 3 + 0.3;
        fall(rail, turn, { secs: 4.5 });
        const now = grid();
        const near = mine().filter((b) => b.min.y < 2.2);
        let blocks = 0;
        for (let k = 0; k < now.blocked.length; k++) {
          if (!now.blocked[k] || free.blocked[k]) continue;
          blocks++;
          const [x, z] = now.at(k);
          if (!near.some(({ min, max }) => x > min.x - 1.1 && x < max.x + 1.1 && z > min.z - 1.1 && z < max.z + 1.1)) out.sealed.push([rail, i, +x.toFixed(1), +z.toFixed(1)]);
        }
        out.blocks.push(blocks);
        pairs.forEach(([a, b], k) => {
          const long = route(places[a], places[b]);
          if (long === null || long > before[k] + 12) out.ways.push([rail, i, a, b, Math.round(before[k]), long && +long.toFixed(0)]);
        });
        F.stand(27, 12);
        const path = physics.nav.findPath(player.pos.clone(), F.V(35.2, 0, -14.6)).map((p) => [p.x, p.z]);
        if (T.stride(path, { sprint: true, secs: 6, reach: 0.5 }).some((p) => !p.there)) out.ways.push([rail, i, "walk to the container"]);
      }
    out.boxes = mine().length - climb.boxes.length;

    out.under = [0.3, 2.4, 4.5].map((turn) => {
      const [x, z] = [38 + Math.sin(turn) * 5, 12 + Math.cos(turn) * 5];
      fall(0, turn, { x, z });
      const { min, max } = { min: player.pos.clone().addScalar(-0.3), max: player.pos.clone().add(F.V(0.3, 1.7, 0.3)) };
      return [mine().some((b) => b.min.x < max.x && b.max.x > min.x && b.min.y < max.y && b.max.y > min.y + 0.35 && b.min.z < max.z && b.max.z > min.z), player.alive, F.hits.length];
    });

    out.again = { boxes: 0 };
    climb.set(false);
    fall(0, 1);
    F.fight();
    out.next = { heron: 0, ...F.left() };
    __G.scene.traverse((o) => o.name === "heron" && out.next.heron++);
    enemies.clear();
    out.cleared = F.left();
    F.fight();
    out.fresh = F.left();
    enemies.clear();

    const settle = async () => {
      window.__step = 2;
      while (window.__step > 0) await new Promise((done) => setTimeout(done, 20));
    };
    const memory = [];
    for (let i = 0; i < 4; i++) {
      fall(0, 1);
      SLPickups.clear();
      await settle();
      enemies.clear();
      await settle();
      memory.push(__G.renderer.info.memory.geometries);
    }
    out.memory = memory;
    fall(0, 1);
    __G.game.clearField();
    out.quit = F.left();
    fall(0, 1);
    await __G.game.start({ skipIntro: true, mode: "mission" });
    enemies.clear();
    out.restarted = F.left();
    return out;
  });
  assert.equal(r.shown, true, "the wreck is gone");
  assert.deepEqual([r.dead.enemies, r.dead.bars, r.dead.models], [0, 0, 1], `what is left of it: ${JSON.stringify(r.dead)}`);
  assert.deepEqual(r.lit, [], "a part of the wreck still glows");
  assert.ok(r.puffs >= 5 && r.puffs <= 40, `${r.puffs} puffs of smoke in 5 s`);
  assert.equal(r.aims.targets, 0, "the wreck can be hit as an enemy");
  assert.ok(r.aims.seen > 100 && r.aims.stopped / r.aims.seen > 0.93, `${r.aims.stopped} of ${r.aims.seen} shots stop at the wreck: ${r.aims.holes.slice(0, 30).join("; ")}`);
  assert.deepEqual(r.through, [false, false, false, false], "the player walks through its head");
  assert.equal(r.hurt, 0, "the wreck hurts");
  assert.deepEqual(r.unknown, [], "places without a way before the fight");
  assert.deepEqual(r.sealed.slice(0, 12), [], `the wreck closes ground beside it: ${r.sealed.length}`);
  assert.deepEqual(r.ways, [], "the wreck closes a way");
  assert.ok(r.blocks.every((count) => count > 10), `enemies walk through the wreck: ${r.blocks}`);
  assert.deepEqual(r.under, [[false, true, 0], [false, true, 0], [false, true, 0]], "a player under the falling neck: stuck, alive, hits");
  assert.equal(r.next.heron, 1, "the old wreck stays beside the next Heron");
  assert.deepEqual(r.next, { heron: 1, ...r.fresh }, "the old wreck leaves something beside the next Heron");
  assert.deepEqual(r.cleared, r.clean, "clearing leaves something of the wreck");
  assert.deepEqual(r.restarted, r.clean, "a restart leaves something of the wreck");
  assert.deepEqual(r.quit, r.clean, "quitting or an area swap leaves something of the wreck");
  assert.equal(new Set(r.memory.slice(1)).size, 1, `geometry of the wreck stays behind: ${r.memory}`);
  notes.push(`the wreck stays dark and smoking, ${r.aims.stopped} of ${r.aims.seen} shots stop at it, ${r.boxes} boxes; no way closes in 18 places; gone on restart, quit, area swap and before the next Heron`);
}

async function endsWell(page, notes) {
  const r = await page.evaluate(async () => {
    const { enemies, level, player, audio, game, physics } = __G;
    const { climb } = level;
    const spot = climb.wreck.getWorldPosition(F.V());
    const flying = () => F.named("heron-flying").visible;
    const start = (options = {}) => {
      climb.set(false);
      const boss = F.fight({ lastThrow: true, ...options });
      F.open();
      F.stand(24, 20);
      return boss;
    };
    const kill = () => F.boss.damage(1e5, F.boss.hitParts()[0].center.clone(), F.V(0, 0, 1), "core");
    const out = { motors: {}, walks: [], digs: [] };

    const { loop } = audio;
    const humming = new Set();
    audio.loop = function (name, ...rest) {
      if (name !== "relay_hum") return loop.call(this, name, ...rest);
      const one = { setPitch() {}, setPos() {}, setGain() {}, stop: () => humming.delete(one), alive: true };
      humming.add(one);
      return one;
    };
    const spinning = () => F.named("heron-thrown") && F.onHook().visible && !flying();
    const hums = async (name, act) => {
      start();
      kill();
      F.until(spinning, 15);
      F.run(0.3);
      const before = humming.size;
      await act();
      out.motors[name] = [before, humming.size];
    };
    await hums("death", () => player.damage(1e4, null, "fall"));
    F.run(2);
    out.motors.afterDeath = humming.size;
    await game.start({ skipIntro: true, mode: "mission" });
    T.sim(2);
    await hums("restart", () => game.start({ skipIntro: true, mode: "mission" }));
    T.sim(2);
    await hums("quit", () => game.clearField());
    await hums("end", () => F.until(() => climb.object.visible, 20) && F.run(5));
    audio.loop = loop;

    const { along: [ax, az], length } = SLFulmar.CONTAINER;
    const under = () => player.pos.y < SLFulmar.CONTAINER.highTop && climb.over(player.pos.x, player.pos.z, 0.3);
    const middle = { x: SLFulmar.CONTAINER.low[0] + (ax * length) / 2, z: SLFulmar.CONTAINER.low[1] + (az * length) / 2 };
    for (const [name, x, z, wait] of [["low end", middle.x - ax * 7, middle.z - az * 7, 0], ["east side", middle.x - az * 5, middle.z + ax * 5, 0], ["west side", middle.x + az * 5, middle.z - ax * 5, 0], ["late", middle.x - ax * 6, middle.z - az * 6, 0.9], ["inside", middle.x, middle.z, -1]]) {
      start();
      kill();
      F.until(flying, 20);
      const at = physics.nav.nearest(x, z);
      F.stand(wait < 0 ? x : at.x, wait < 0 ? z : at.z);
      const health = player.health;
      wait > 0 && F.run(wait);
      const read = __G.input.update;
      __G.input.update = function (dt) {
        read.call(this, dt);
        this.move.x = 0;
        this.move.y = 1;
      };
      const was = player.pos.clone();
      const one = { name, step: 0, close: 99, under: 0, secs: 0 };
      F.until(() => {
        player.yaw = Math.atan2(player.pos.x - middle.x, player.pos.z - middle.z);
        const step = Math.hypot(player.pos.x - was.x, player.pos.z - was.z);
        one.step = Math.max(one.step, step);
        one.close = Math.min(one.close, Math.hypot(player.pos.x - middle.x, player.pos.z - middle.z));
        one.secs += 1 / 60;
        if (one.secs > 0.5 && under()) one.under++;
        was.copy(player.pos);
        return climb.object.visible;
      }, 8);
      __G.input.update = read;
      one.end = 0;
      F.run(0.1, () => {
        one.end = Math.max(one.end, Math.hypot(player.pos.x - was.x, player.pos.z - was.z));
        was.copy(player.pos);
      });
      one.lost = health - player.health;
      one.free = !climb.boxes.some(({ min, max }) => player.pos.x + 0.3 > min.x && player.pos.x - 0.3 < max.x && player.pos.z + 0.3 > min.z && player.pos.z - 0.3 < max.z && player.pos.y < max.y - 0.05 && player.pos.y + 1.7 > min.y);
      out.walks.push(one);
    }

    const boss = start({ lastThrow: false });
    kill();
    const put = (type, role, x, z) => enemies.spawn(type, F.V(x, 0, z), { role, state: "alert", target: player.pos });
    const inWreck = [["hound"], ["stevedore", "rifleman"], ["stevedore", "mechanic"], ["stevedore", "foreman"], ["stevedore", "rifleman"]].map(([type, role]) => put(type, role, 20, 20));
    const outside = put("stevedore", "rifleman", 20, 27);
    inWreck[4].damage(1e5, inWreck[4].pos.clone(), F.V(0, 0, 1), "body");
    const placed = [[0, 5], [0, -5], [1.5, 5], [0.8, 5], [-0.8, -5]];
    const lying = !!inWreck[4].fallen;
    F.run(4, () => {
      player.health = player.maxHealth;
      inWreck.forEach((e, i) => e.pos.set(boss.pos.x + placed[i][0], 0, boss.pos.z + placed[i][1]));
      return !boss.boxes.some((box) => !box.noNav);
    });
    F.run(0.1);
    out.inWreck = [lying, inWreck.map((e) => [e.alive, !!e.fallen]), outside.alive];
    enemies.clear();

    for (const [rail, turn] of [[-5, 0], [5, 1.5], [0, 3], [5, 4.5]]) {
      const heron = start();
      heron.moveTo(rail);
      heron.arm.turn = turn;
      let dug = false;
      for (let i = 0; i < 5 && !dug; i++) {
        heron.wait.throw = 0;
        F.until(() => heron.state === "grab" && F.onHook().visible, 12);
        dug = F.onHook().visible && heron.hookAt.y < 3;
        if (!dug) F.until(() => heron.state === "idle", 8);
      }
      F.quiet();
      const was = heron.hookAt.clone();
      kill();
      const one = { dug, from: was.y, up: 0 };
      F.run(1.5, () => {
        one.up = Math.max(one.up, heron.hookAt.y - was.y);
        was.copy(heron.hookAt);
        player.health = player.maxHealth;
      });
      one.held = F.onHook().visible || flying();
      out.digs.push(one);
    }

    out.air = [true, false].map((lastThrow) => {
      const heron = start({ lastThrow });
      F.stand(24, 20);
      heron.wait.throw = 0;
      F.until(() => flying(), 15);
      F.run(0.15);
      const at = F.named("heron-flying").position;
      const landing = F.named("heron-ring").position.clone();
      F.stand(landing.x, landing.z);
      const health = player.health;
      F.quiet();
      F.forget();
      const was = at.clone();
      kill();
      const one = { shown: flying(), jump: 0, secs: 0, low: 99, ring: F.named("heron-ring").visible };
      F.until(() => {
        if (!flying()) return true;
        one.secs += 1 / 60;
        one.jump = Math.max(one.jump, at.distanceTo(was));
        one.low = at.distanceTo(landing);
        was.copy(at);
        return false;
      }, 3);
      one.bang = F.at("container_bang").length > 0;
      one.lost = health - player.health;
      one.goes = !lastThrow || F.until(() => climb.object.visible, 20) !== null;
      return one;
    });
    climb.set(false);
    enemies.clear();
    await game.start({ skipIntro: true, mode: "mission" });
    T.sim(2);
    return out;
  });
  assert.deepEqual(r.motors, { death: [1, 0], afterDeath: 0, restart: [1, 0], quit: [1, 0], end: [1, 0] }, "motors that hum before and after");
  for (const one of r.walks) {
    const told = JSON.stringify(one);
    assert.ok(one.step < 0.2 && one.end < 0.2, `the player is moved in one jump: ${told}`);
    assert.ok(one.under === 0 && one.free && one.lost === 0, `the player is under the container: ${told}`);
    assert.ok(one.close < 4.5, `the player never came near: ${told}`);
  }
  assert.deepEqual(r.inWreck, [true, Array(5).fill([false, false]), true], "who stands or lies inside the wreck");
  assert.ok(r.digs.filter((one) => one.dug).length >= 3, `it digs too rarely: ${JSON.stringify(r.digs)}`);
  for (const one of r.digs) assert.ok(one.up < 0.6 && one.held, `the arm jumps up: ${JSON.stringify(one)}`);
  for (const one of r.air) {
    const told = JSON.stringify(one);
    assert.ok(one.shown && one.secs > 0.2 && one.jump < 1.2 && one.low < 2 && one.bang, `the container in the air does not finish its fall: ${told}`);
    assert.ok(one.lost === 0 && !one.ring && one.goes, `after the win: ${told}`);
  }
  notes.push(`the motor stops on death, restart, quit and at the end; a player in the landing zone moves at most ${Math.max(...r.walks.map((one) => one.step)).toFixed(2)} m a frame; nobody stays in the wreck; the arm lifts at most ${Math.max(...r.digs.map((one) => one.up)).toFixed(2)} m a frame; a container in the air lands without harm`);
}

module.exports = {
  name: "heron-fight",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { step: "1", walk: "island", q: "low" }, viewport: { width: 480, height: 270 } });
    assert.equal(await page.evaluate(() => typeof SLHeron), "object", "63-heron.js does not exist");
    await page.evaluate(async () => {
      await __G.game.start({ skipIntro: true, mode: "mission" });
      T.sim(2);
      __G.enemies.clear();
    });
    await page.evaluate(parts.helpers);
    await page.evaluate(helpers);
    for (const part of [health, sweep, yard, beside, follows, reaches, hidden, digs, easesOut, letsGo, distance, interrupted, stuckThings, thrown, floor, plates, lowCover, mark, core, weapons, calls, stunned, solid, rails, frames, standing, lastThrow, crushes, endsWell, wreckStays, leaves, closes]) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
