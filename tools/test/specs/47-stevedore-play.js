const assert = require("assert/strict");
const { openGame } = require("../harness");
const { report } = require("../../analyze");
const { island } = require("./43-stevedore-fight");

const viewport = { width: 480, height: 270 };
const FIGHT = "rifleman:3,mechanic:1,foreman:1";
const ROLES = ["rifleman", "mechanic", "foreman"];

async function close({ page, errors }) {
  assert.deepEqual(errors, []);
  await page.close();
}

async function looksForRoomNowAndThen(browser, notes) {
  const opened = await openGame(browser, { params: { walk: "island", fight: FIGHT, step: "1" }, viewport });
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    const { nav } = G.physics;
    await G.game.start({ skipIntro: true, mode: "mission" });
    const muster = SLStevedores.muster;
    const find = nav.findPath;
    let calls = 0;
    SLStevedores.muster = (order) => (calls++, muster(order));
    nav.findPath = () => null;
    const run = (seconds) => {
      for (let i = 0; i < seconds * 30; i++) {
        T.god();
        T.sim(1, 1 / 30);
      }
    };
    run(5);
    const stuck = calls;
    nav.findPath = find;
    run(4);
    SLStevedores.muster = muster;
    return { stuck, after: calls, robots: G.enemies.list.filter((e) => e.alive && e.type === "stevedore").length };
  });
  assert.ok(got.stuck >= 1 && got.stuck <= 2, `${got.stuck} tries in 5 s with nowhere to put them`);
  assert.deepEqual([got.after - got.stuck, got.robots], [1, 5], "they do not come once there is room");
  notes.push("with nowhere to put them it looks again every 3 s");
  await close(opened);
}

async function countsHitsPerRole(browser, notes) {
  const opened = await openGame(browser, { params: { step: "1" }, viewport });
  await opened.page.evaluate(installYard);
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    const V = G.THREE.Vector3;
    await T.start("first-light");
    T.god();
    T.sim(2);
    Y.clear();
    G.events.emit("weapon:trigger", { gun: "pac9" });
    let shots = 0;
    for (const [role, hits] of [["rifleman", 2], ["mechanic", 1], ["foreman", 3]]) {
      const e = G.enemies.spawn("stevedore", Y.near(G.player.pos.clone(), 8), { role, passive: true });
      for (let i = 1; i <= hits; i++) {
        if (i === hits) e.hp = 0.1;
        G.combat.hitEnemy({ enemy: e, part: "body", point: e.pos.clone().setY(e.pos.y + 1), dist: 8 }, new V(1, 0, 0), { damage: 1, shot: { id: ++shots, gun: "pac9", ads: false } });
      }
      await null;
      Y.clear();
    }
    const now = SLStats.finish("quit");
    const old = JSON.parse(JSON.stringify(now));
    for (const g of Object.values(old.guns)) Object.assign(g, { stk: { stevedore: [9] }, ttk: { stevedore: [1] } });
    const screen = (runs) => {
      localStorage.setItem("saltline.runs", JSON.stringify({ v: 1, runs }));
      SLStats.close();
      SLStats.open();
      const table = document.querySelector(".sl-stats table");
      const head = [...table.querySelectorAll("thead th")].map((th) => th.textContent);
      const row = [...table.querySelectorAll("tbody tr")].find((tr) => /pac-?9/i.test(tr.textContent));
      return Object.fromEntries([...row.children].map((cell, i) => [head[i], cell.textContent]));
    };
    return { now, old, oldScreen: screen([old]), screen: screen([old, now]) };
  });
  const { stk, ttk } = got.now.guns.pac9;
  assert.deepEqual(stk, { rifleman: [2], mechanic: [1], foreman: [3] });
  assert.deepEqual(Object.keys(ttk), ["rifleman", "mechanic", "foreman"]);
  assert.equal(got.screen.Rifleman, "2", JSON.stringify(got.screen));
  assert.equal(got.oldScreen.Kills, "3", "an old log does not open");
  const text = report([got.old, got.now]);
  assert.match(text, /Rifleman stk +Foreman stk/);
  notes.push("hits per kill are kept per role, and an old log still opens");
  await close(opened);
}

async function fightComesAndComesBack(browser, notes) {
  const opened = await openGame(browser, { params: { walk: "island", fight: FIGHT, step: "1" }, viewport });
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    const saved = () => ["saltline.campaign.v1", "saltline.runs", "saltline.holdout.best"].map((key) => localStorage.getItem(key));
    const before = saved();
    await G.game.start({ skipIntro: true, mode: "mission" });
    const run = (seconds) => {
      for (let i = 0; i < seconds * 30; i++) {
        T.god();
        T.sim(1, 1 / 30);
      }
    };
    const robots = () => G.enemies.list.filter((e) => e.alive && e.type === "stevedore");
    const look = () =>
      robots().map((e) => ({
        role: e.role,
        far: Math.hypot(e.home.x - G.player.pos.x, e.home.z - G.player.pos.z),
        way: !!G.physics.nav.findPath(e.home, G.player.pos),
      }));
    run(1);
    const first = look();
    robots()
      .slice(1)
      .forEach((e) => e.damage(1e5, e.pos.clone().setY(e.pos.y + 1), new G.THREE.Vector3(0, 1, 0), "body", "blast"));
    run(6);
    const oneLeft = robots().length;
    for (const e of robots()) e.damage(1e5, e.pos.clone().setY(e.pos.y + 1), new G.THREE.Vector3(0, 1, 0), "body", "blast");
    run(6);
    const second = look();
    G.events.emit("game:state", { state: "title" });
    return { first, oneLeft, second, saved: saved(), before, log: SLStats.current };
  });
  for (const list of [got.first, got.second]) {
    assert.deepEqual(list.map((r) => r.role).sort(), ["foreman", "mechanic", "rifleman", "rifleman", "rifleman"]);
    for (const { role, far, way } of list) assert.ok(far > 20 && far < 30 && way, `a ${role} came ${far.toFixed(1)} m away, way to the player: ${way}`);
  }
  assert.equal(got.oneLeft, 1, "new robots came while one was still standing");
  assert.deepEqual(got.saved, got.before, "the walk saved something");
  assert.ok(!got.log, "the walk is logged");
  notes.push(`five robots come ${Math.min(...got.first.map((r) => r.far)).toFixed(0)} to ${Math.max(...got.first.map((r) => r.far)).toFixed(0)} m away, and again when all are down`);
  await close(opened);
}

async function badFightOrders(browser, notes) {
  const orders = [
    ["rifleman:-1", 0],
    ["rifleman:0", 0],
    ["abc", 0],
    ["constructor:1,toString:2", 0],
    ["rifleman:2.5,mechanic:-3,foreman:abc", 2],
    ["rifleman:1e9,foreman:4", 8],
  ];
  const loads = [orders[3], orders[5]];
  for (const [fight, expected] of loads) {
    const opened = await openGame(browser, { params: { walk: "island", fight, step: "1" }, viewport });
    const got = await opened.page.evaluate(async () => {
      const G = __G;
      const muster = SLStevedores.muster;
      let calls = 0;
      SLStevedores.muster = (order) => (calls++, muster(order));
      await G.game.start({ skipIntro: true, mode: "mission" });
      for (let i = 0; i < 90; i++) {
        T.god();
        T.sim(1, 1 / 30);
      }
      return { calls, robots: G.enemies.list.filter((e) => e.alive && e.type === "stevedore").length, intro: SLOperations.current.radio.intro };
    });
    assert.equal(got.robots, expected, `fight=${fight} brings ${got.robots} robots`);
    assert.equal(got.calls, expected ? 1 : 0, `fight=${fight} mustered ${got.calls} times`);
    assert.equal(got.intro.includes("Nothing is moving"), !expected, `fight=${fight} says "${got.intro}"`);
    if (!expected) {
      const counted = await opened.page.evaluate((list) => list.map((order) => SLStevedores.roster(order).length), orders.map(([order]) => order));
      assert.deepEqual(counted, orders.map(([, count]) => count));
    }
    await close(opened);
  }
  notes.push("a bad fight order is a plain walk, counts are whole and at most eight");
}

function installYard() {
  const G = __G;
  const V = G.THREE.Vector3;
  window.Y = {
    clear() {
      G.enemies.clear();
      SLStevedores.reset();
    },
    near(at, far) {
      const eye = at.clone().setY(at.y + 1.4);
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const p = new V(at.x + Math.sin(a) * far, at.y, at.z + Math.cos(a) * far);
        if (!G.physics.nav.isWalkable(p.x, p.z)) continue;
        p.y = G.physics.groundHeight(p.x, p.z, at.y + 1);
        if ([1, 1.6].every((h) => G.physics.lineOfSight(p.clone().setY(p.y + h), eye))) return p;
      }
      throw new Error("no spot with a line of sight");
    },
    armed(type, at, more = {}) {
      const e = G.enemies.spawn(type, at, more);
      e.mode = "engage";
      return e;
    },
    kinds: [
      ["hound", {}],
      ["stevedore", { role: "rifleman" }],
      ["stevedore", { role: "foreman" }],
      ["stevedore", { role: "mechanic" }],
    ],
    hurts(at, read) {
      return Y.kinds.map(([type, more]) => {
        Y.clear();
        const e = Y.armed(type, Y.near(at, 11), more);
        const before = read();
        for (let i = 0; i < 20 && read() === before; i++) T.tick(1);
        const lost = before - read();
        e.damage(1e5, e.pos.clone().setY(e.pos.y + 1), new V(0, 1, 0), "body", "blast");
        Y.clear();
        return lost;
      });
    },
  };
}

async function hurtTheEscort(browser, notes) {
  const opened = await openGame(browser, { params: { unlockall: "1", step: "1" }, viewport });
  await opened.page.evaluate(installYard);
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    await T.start("dockworker");
    T.god();
    T.sim(2);
    Y.clear();
    const hostage = SLMissions.markers().find((m) => m.id === "hostage").pos;
    T.holdAt(hostage, 4);
    T.tp(hostage.x + 30, hostage.z + 30);
    const hostageLost = Y.hurts(hostage.clone(), () => SLMissions.escortHealth);
    await T.start("saltline-zero");
    T.god();
    T.sim(2);
    Y.clear();
    SLMissions.debugSkip();
    T.tick(1);
    const mule = T.marker("mule").pos;
    T.tp(mule.x + 40, mule.z);
    const width = () => parseFloat(document.querySelector(".sl-bar.hostage i").style.width);
    const muleLost = Y.hurts(mule.clone(), width);
    return { hostageLost, muleLost };
  });
  for (const [who, [hound, rifleman, foreman, mechanic]] of Object.entries(got)) {
    assert.ok(hound > 0 && Math.abs(rifleman - hound) < 0.01, `${who}: a Rifleman takes ${rifleman.toFixed(2)}, a Hound ${hound.toFixed(2)}`);
    assert.ok(Math.abs(foreman - 2 * hound) < 0.01, `${who}: a Foreman takes ${foreman.toFixed(2)}, a Hound ${hound.toFixed(2)}`);
    assert.equal(mechanic, 0, `${who}: a Mechanic hurts`);
  }
  notes.push("a Rifleman hurts a hostage and the Mule like a Hound, a Foreman twice as much, a Mechanic not at all");
  await close(opened);
}

async function namedInStatsAndOnScreen(browser, notes) {
  const opened = await openGame(browser, { params: { step: "1" }, viewport });
  await opened.page.evaluate(installYard);
  const got = await opened.page.evaluate(async (roles) => {
    const G = __G;
    const V = G.THREE.Vector3;
    await T.start("first-light");
    T.god();
    T.sim(2);
    Y.clear();
    const feed = [];
    for (const role of [...roles, "rifleman"]) {
      const e = G.enemies.spawn("stevedore", Y.near(G.player.pos.clone(), 8), { role, passive: true });
      e.damage(1e5, e.pos.clone().setY(e.pos.y + 1), new V(0, 1, 0), "body", "blast");
      T.sim(2);
      feed.push(document.body.textContent.toUpperCase().includes(`${role.toUpperCase()} DESTROYED`));
      Y.clear();
    }
    return { kills: SLStats.current.kills, feed };
  }, ROLES);
  assert.deepEqual(got.kills, { rifleman: 2, mechanic: 1, foreman: 1 });
  assert.deepEqual(got.feed, [true, true, true, true], "the kill feed does not name the role");
  notes.push("kills are counted and announced per role");
  await close(opened);
}

async function radioNamesThem(browser, notes) {
  const opened = await openGame(browser, { params: { step: "1" }, viewport });
  await opened.page.evaluate(installYard);
  const got = await opened.page.evaluate(async (roles) => {
    const G = __G;
    const said = [];
    const radio = G.hud.radio;
    G.hud.radio = (text, secs) => (said.push(text), radio.call(G.hud, text, secs));
    const hear = async (list) => {
      await T.start("first-light");
      T.god();
      Y.clear();
      said.length = 0;
      for (const [type, role] of list) {
        const e = G.enemies.spawn(type, Y.near(G.player.pos.clone(), 9), role ? { role } : {});
        const d = G.player.pos.clone().sub(e.pos);
        e.yaw = Math.atan2(d.x, d.z);
        e.fwd && e.fwd.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
        for (let i = 0; i < 100 && e.mode !== "engage"; i++) {
          T.god();
          T.sim(1);
        }
        for (let i = 0; i < 100; i++) {
          T.god();
          T.sim(1);
        }
        Y.clear();
      }
      return said.slice();
    };
    const noise = async (type, more) => {
      await T.start("first-light");
      T.god();
      Y.clear();
      said.length = 0;
      const e = G.enemies.spawn(type, Y.near(G.player.pos.clone(), 9), more);
      G.enemies.alert(e.pos.clone(), 1);
      G.events.emit("enemy:alert", { enemy: e, body: true });
      const heard = said.slice();
      const d = G.player.pos.clone().sub(e.pos);
      e.yaw = Math.atan2(d.x, d.z);
      e.fwd && e.fwd.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      for (let i = 0; i < 200 && e.mode !== "engage"; i++) {
        T.god();
        T.sim(1);
      }
      Y.clear();
      return { heard, seen: said.slice(), mode: e.mode };
    };
    const unseen = await noise("stevedore", { role: "rifleman" });
    const barked = await noise("hound", {});
    const spottedInTheQuiet = async () => {
      await T.start("first-light", { quiet: true });
      T.god();
      Y.clear();
      said.length = 0;
      const e = G.enemies.spawn("stevedore", Y.near(G.player.pos.clone(), 9), { role: "rifleman" });
      const d = G.player.pos.clone().sub(e.pos);
      e.yaw = Math.atan2(d.x, d.z);
      e.fwd.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      e.waitT = 1e6;
      for (let i = 0; i < 100 && e.mode !== "engage"; i++) {
        T.god();
        T.sim(1);
      }
      const before = { said: said.slice(), mode: e.mode, quiet: SLStealth.quiet };
      for (let i = 0; i < 200 && SLStealth.quiet; i++) {
        T.god();
        T.sim(1);
      }
      const after = { said: said.slice(), mode: e.mode, quiet: SLStealth.quiet };
      Y.clear();
      return { before, after };
    };
    const quiet = await spottedInTheQuiet();
    const robots = await hear([...roles, "rifleman"].map((role) => ["stevedore", role]));
    const hound = await hear([["hound"]]);
    return { robots, hound, unseen, barked, quiet };
  }, ROLES);
  assert.ok(!got.unseen.heard.some((line) => line.includes("seen you")), `a robot that only heard something: ${got.unseen.heard.join(" | ")}`);
  assert.ok(got.unseen.seen.some((line) => line.includes("It has seen you") && line.includes("Rifleman")), `then it sees the player: ${got.unseen.seen.join(" | ")}`);
  assert.ok(got.barked.heard.some((line) => line.includes("Gulls fly, Hounds walk")), `a Hound that hears something: ${got.barked.heard.join(" | ")}`);
  const { before, after } = got.quiet;
  assert.deepEqual([before.mode, before.quiet, after.mode, after.quiet], ["engage", true, "engage", false], JSON.stringify(got.quiet));
  assert.ok(!before.said.some((line) => line.includes("seen you")), `named before the alarm: ${before.said.join(" | ")}`);
  assert.equal(after.said.filter((line) => line.includes("It has seen you") && line.includes("Rifleman")).length, 1, `after the alarm: ${after.said.join(" | ")}`);
  const heard = got.robots.join(" | ");
  for (const name of ["Rifleman", "Mechanic", "Foreman"]) assert.equal(got.robots.filter((line) => line.includes(name)).length, 1, `${name} on the radio: ${heard}`);
  assert.ok(!heard.includes("Gulls fly"), heard);
  assert.ok(got.hound.some((line) => line.includes("Gulls fly, Hounds walk")), got.hound.join(" | "));
  notes.push("the radio names each role once, and the old line stays for Gulls and Hounds");
  await close(opened);
}

async function walksToEveryPlace(browser, notes) {
  const opened = await island(browser);
  const got = await opened.page.evaluate((roles) => {
    const G = __G;
    const V = S.V;
    G.player.alive = false;
    const at = ([x, z]) => new V(x, G.physics.groundHeight(x, z, 6), z);
    const places = { village: [-23, 1], hall: [15, 4.5], works: [32, 12] };
    const out = [];
    for (const role of roles)
      for (const [name, goal] of Object.entries(places)) {
        S.clear();
        const to = G.physics.nav.nearest(...goal);
        const e = G.enemies.spawn("stevedore", at(SLFulmar.SPOTS.jetty), { role, state: "alert", target: at([to.x, to.z]) });
        let seconds = 0;
        for (; seconds < 90 && Math.hypot(e.pos.x - to.x, e.pos.z - to.z) > 2.5; seconds += 1 / 30) {
          e.modeT = 10;
          G.time.t += 1 / 30;
          G.time.frame++;
          G.enemies.update(1 / 30);
        }
        out.push({ role, name, left: Math.hypot(e.pos.x - to.x, e.pos.z - to.z), seconds });
      }
    G.player.alive = true;
    return out;
  }, ROLES);
  for (const { role, name, left, seconds } of got) assert.ok(left <= 2.5, `a ${role} is still ${left.toFixed(1)} m from the ${name} after ${seconds.toFixed(0)} s`);
  notes.push(`from the jetty: ${got.map((r) => `${r.role} ${r.name} ${r.seconds.toFixed(0)} s`).join(", ")}`);
  await close(opened);
}

async function searchesBehindTheLoadingScreen(browser, notes) {
  const opened = await openGame(browser, { viewport });
  const got = await opened.page.evaluate(async () => {
    const G = __G;
    const { nav } = G.physics;
    const find = nav.findPath;
    const out = {};
    for (const area of ["island", "yard", "ship"]) {
      let searches = 0;
      nav.findPath = (a, b) => {
        const path = find.call(nav, a, b);
        searches += path && path.length ? 1 : 0;
        return path;
      };
      await SLAreas.ensure(area);
      out[area] = searches;
    }
    nav.findPath = find;
    return out;
  });
  for (const [area, searches] of Object.entries(got)) assert.ok(searches >= 1, `no path was searched while the ${area} loaded`);
  notes.push("a path is searched while each area loads");
  await close(opened);
}

async function walksThroughEveryDoor(browser, notes) {
  const opened = await island(browser);
  const got = await opened.page.evaluate((roles) => {
    const G = __G;
    const V = S.V;
    const { nav } = G.physics;
    G.player.alive = false;
    const doors = SLFulmar.ROOMS.filter((room) => !room.y).flatMap((room) =>
      Object.entries(room.doors).map(([side, [along, width]]) => {
        const across = side === "north" || side === "south";
        const out = side === "south" || side === "east" ? 1 : -1;
        const wall = across ? room.z + (out * room.d) / 2 : room.x + (out * room.w) / 2;
        const at = (step, shift = 0) => (across ? [along + shift, wall + out * step] : [wall + out * step, along + shift]);
        const beyond = (pos) => out * ((across ? pos.z : pos.x) - wall);
        return { name: `${room.kind} ${side}`, width, beyond, middle: at(0), at };
      }),
    );
    const out = [];
    const spot = ({ x, z }) => new V(x, G.physics.groundHeight(x, z, 1), z);
    for (const door of doors)
      for (const role of roles)
        for (const [way, side] of [["in", 1], ["out", -1]]) {
          S.clear();
          const a = nav.nearest(...door.at(2.2 * side));
          const clear = [0, 2.5, -2.5].map((shift) => door.at(-3.2 * side, shift)).find((point) => nav.isWalkable(...point));
          const b = nav.nearest(...(clear || door.at(-3.2 * side)));
          const e = G.enemies.spawn("stevedore", spot(a), { role, state: "alert", target: spot(b) });
          let seconds = 0;
          let near = Infinity;
          for (; seconds < 20 && !(door.beyond(e.pos) * side < -0.6); seconds += 1 / 30) {
            e.modeT = 10;
            G.time.t += 1 / 30;
            G.time.frame++;
            G.enemies.update(1 / 30);
            near = Math.min(near, Math.hypot(e.pos.x - door.middle[0], e.pos.z - door.middle[1]));
          }
          out.push({ door: door.name, width: door.width, role, way, past: -door.beyond(e.pos) * side, near, seconds });
        }
    G.player.alive = true;
    return out;
  }, ROLES);
  assert.equal(got.length, 7 * ROLES.length * 2);
  for (const { door, width, role, way, past, near, seconds } of got) assert.ok(past >= 0.6 && near <= width / 2, `a ${role} going ${way} at the ${door} door: ${past.toFixed(1)} m past the wall after ${seconds.toFixed(0)} s, ${near.toFixed(1)} m from the doorway`);
  notes.push(`all three roles pass the seven ground doorways both ways, slowest ${Math.max(...got.map((r) => r.seconds)).toFixed(1)} s`);
  await close(opened);
}

const parts = { badFightOrders, looksForRoomNowAndThen, countsHitsPerRole, walksThroughEveryDoor, searchesBehindTheLoadingScreen, fightComesAndComesBack, hurtTheEscort, namedInStatsAndOnScreen, radioNamesThem, walksToEveryPlace };

module.exports = {
  name: "stevedore-play",
  parts,
  async run(browser) {
    const notes = [];
    for (const part of Object.values(parts)) {
      await part(browser, notes);
    }
    return notes;
  },
};
