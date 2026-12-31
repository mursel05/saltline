const assert = require("assert/strict");
const { openGame } = require("../harness");

const MAX_TRIS = 450000;
const PLACE = [38, 0, 12];
const viewport = { width: 480, height: 270 };

function helpers(place) {
  const { THREE, renderer, scene, physics } = __G;
  const V = (...a) => new THREE.Vector3(...a);
  const ray = new THREE.Raycaster();
  const H = {
    V,
    build() {
      const heron = SLHeronModel.build();
      heron.group.position.set(...place);
      scene.add(heron.group);
      return heron;
    },
    drop(heron) {
      heron.group.removeFromParent();
      heron.dispose();
    },
    meshes(heron) {
      const list = [];
      heron.group.traverseVisible((o) => o.isMesh && list.push(o));
      return list;
    },
    pose(heron, { rail = 0, turn = 0, reach = 9, lift = 9, sink = 0, open = 0, held = false } = {}) {
      heron.grab(held);
      heron.rail(rail);
      heron.sink(sink);
      heron.open(open);
      heron.turn(turn);
      heron.arm(reach, lift);
      heron.group.updateMatrixWorld(true);
      return heron;
    },
    within(object, root) {
      for (let o = object; o; o = o.parent) if (o === root) return true;
      return false;
    },
    centre: (object) => new THREE.Box3().setFromObject(object).getCenter(V()),
    seen(heron, eye, target, radius, least) {
      const middle = H.centre(target);
      const side = V().subVectors(middle, eye).cross(V(0, 1, 0)).normalize();
      const list = H.meshes(heron);
      let count = 0;
      for (const [s, up] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) {
        const aim = middle.clone().addScaledVector(side, s * radius).add(V(0, up * radius, 0));
        ray.set(eye, aim.sub(eye).normalize());
        const [first] = ray.intersectObjects(list, false);
        if (first && H.within(first.object, target)) count++;
      }
      return count >= least;
    },
    points(heron) {
      const out = [];
      for (const mesh of H.meshes(heron)) {
        const { index, attributes } = mesh.geometry;
        const at = (i) => V().fromBufferAttribute(attributes.position, index ? index.getX(i) : i);
        const spots = new Map();
        const add = (p) => spots.set(p.toArray().map((v) => Math.round(v * 5)).join(), p);
        for (let i = 0; i < (index || attributes.position).count; i += 3) {
          const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
          for (const [p, q] of [[a, b], [b, c], [c, a]]) {
            const steps = Math.max(1, Math.ceil(p.distanceTo(q) / 0.6));
            for (let k = 0; k < steps; k++) add(p.clone().lerp(q, k / steps));
          }
        }
        out.push({ mesh, spots: [...spots.values()] });
      }
      return out;
    },
    async drawn(n = 2) {
      window.__step = n;
      while (window.__step > 0) await new Promise((r) => setTimeout(r, 20));
    },
    memory: () => [renderer.info.memory.geometries, renderer.info.memory.textures],
    eyeAt: (x, z) => V(x, physics.groundHeight(x, z, 3) + 1.62, z),
  };
  window.H = H;
}

async function noLateShader(page, notes, look) {
  const late = await page.evaluate(async (place) => {
    const { player, camera, scene, renderer } = __G;
    T.place(place[0] - 14, 0, place[2] + 8);
    player.yaw = -Math.PI / 2 + 0.4;
    player.pitch = 0.25;
    await H.drawn(3);
    const seen = new Set(renderer.info.programs.map((p) => p.cacheKey));
    const heron = H.build();
    heron.group.traverse((o) => (o.frustumCulled = false));
    for (const state of [{}, { held: true }, { sink: 1, open: 1 }]) {
      H.pose(heron, state);
      await H.drawn(2);
    }
    heron.loseJoint(0);
    heron.loseJoint(1);
    await H.drawn(2);
    H.drop(heron);
    await H.drawn(1);
    return { late: renderer.info.programs.filter((p) => !seen.has(p.cacheKey)).map((p) => p.name || p.type), ready: seen.size };
  }, PLACE);
  assert.deepEqual(late.late, [], `${look}: shaders compile when the Heron appears`);
  notes.push(`${look}: the Heron compiles no shader (${late.ready} were ready)`);
}

async function size(page, notes) {
  const r = await page.evaluate(() => {
    const triangles = (list) => list.reduce((n, m) => n + ((m.geometry.index || m.geometry.attributes.position).count / 3) * (m.isInstancedMesh ? m.count : 1), 0);
    const level = [];
    __G.level.root.traverse((o) => o.isMesh && level.push(o));
    const heron = H.pose(H.build(), { held: true });
    const own = H.meshes(heron);
    const calls = own.reduce((n, m) => n + (Array.isArray(m.material) ? m.geometry.groups.length : 1), 0);
    const lights = [];
    heron.group.traverse((o) => o.isLight && lights.push(o));
    const body = new __G.THREE.Box3().setFromObject(heron.group.getObjectByName("heron-body"));
    H.pose(heron, { sink: 1 });
    const sunk = new __G.THREE.Box3().setFromObject(heron.group.getObjectByName("heron-body"));
    H.drop(heron);
    return { island: triangles(level), heron: triangles(own), calls, lights: lights.length, top: body.max.y, sunk: sunk.max.y };
  });
  assert.ok(r.island + r.heron <= MAX_TRIS, `the island with the Heron is ${r.island + r.heron} triangles`);
  assert.ok(r.calls <= 40, `${r.calls} draw calls`);
  assert.equal(r.lights, 0);
  assert.ok(r.top > 10 && r.top < 12, `the body is ${r.top} m high`);
  assert.ok(r.top - r.sunk > 2.5, `the body only sinks ${r.top - r.sunk} m`);
  notes.push(`${r.heron} triangles in ${r.calls} draw calls with a container; ${r.island + r.heron} with the island; body ${r.top.toFixed(1)} m high, ${r.sunk.toFixed(1)} m when sunk`);
}

async function moves(page, notes) {
  const r = await page.evaluate((place) => {
    const heron = H.build();
    const end = (state) => {
      H.pose(heron, state);
      const p = heron.hook.getWorldPosition(H.V());
      const away = [p.x - place[0] - Math.max(-5, Math.min(5, state.rail || 0)), p.z - place[2]];
      return { reach: Math.hypot(...away), lift: p.y, yaw: Math.atan2(...away) };
    };
    const out = {
      far: [1, 5, 10].map((lift) => end({ reach: 14, lift, turn: 0.5 })),
      sunk: end({ reach: 14, lift: 2, turn: 0.5, sink: 1 }),
      side: end({ reach: 10, lift: 8, turn: 1.2 }),
      stops: [-9, 9].map((rail) => {
        H.pose(heron, { rail });
        return heron.hook.getWorldPosition(H.V()).x - place[0];
      }),
    };
    H.pose(heron, { held: true, reach: 11, lift: 7, turn: 0.5 });
    const hook = heron.hook.getWorldPosition(H.V());
    const box = new __G.THREE.Box3().setFromObject(heron.container);
    out.held = { shown: heron.container.visible, below: hook.y - box.max.y, aside: Math.hypot(...["x", "z"].map((k) => hook[k] - (box.min[k] + box.max[k]) / 2)) };
    heron.grab(false);
    out.gone = heron.container.visible;
    H.drop(heron);
    return out;
  }, PLACE);
  r.far.forEach((p, i) => assert.ok(Math.abs(p.reach - 14) < 0.05 && Math.abs(p.lift - [1, 5, 10][i]) < 0.05, `the arm reaches ${JSON.stringify(p)}`));
  assert.ok(Math.abs(r.sunk.reach - 14) < 0.05 && Math.abs(r.sunk.lift - 2) < 0.05, `sunk, the arm reaches ${JSON.stringify(r.sunk)}`);
  assert.ok(Math.abs(r.side.yaw - 1.2) < 0.01, `turned to ${r.side.yaw}`);
  r.stops.forEach((x, i) => assert.ok(Math.abs(x - [-5, 5][i]) < 0.01, `the Heron leaves its rails: ${x}`));
  assert.ok(r.held.shown && r.held.below > 0 && r.held.below < 1.6 && r.held.aside < 0.1, `the container does not hang from the hook: ${JSON.stringify(r.held)}`);
  assert.equal(r.gone, false, "the container stays after letting go");
  notes.push("the end of the arm reaches 14 m from 1 to 10 m up, and 14 m when sunk; the rails end at 5 m each way");
}

async function together(page, notes) {
  const r = await page.evaluate((place) => {
    const [one, many] = [H.build(), H.build()];
    const parts = (heron) => {
      const out = [];
      heron.group.updateMatrixWorld(true);
      heron.group.traverse((o) => out.push(...o.matrixWorld.elements.map((v) => +v.toFixed(5)), o.visible));
      return out;
    };
    const wrong = [];
    for (const pose of [
      { rail: 3, turn: 0.7, reach: 12, lift: 4, sink: 0.4, open: 0.6, held: true },
      { rail: -9, turn: 1.5, reach: 14, lift: 0, sink: 0, open: 0, held: false },
      { turn: -1.5, reach: 14 },
      { sink: 3 },
      { rail: 0, held: true },
    ]) {
      if ("rail" in pose) one.rail(pose.rail);
      if ("turn" in pose) one.turn(pose.turn);
      if ("sink" in pose) one.sink(pose.sink);
      if ("open" in pose) one.open(pose.open);
      if ("held" in pose) one.grab(pose.held);
      if ("reach" in pose) one.arm(pose.reach, pose.lift ?? 0);
      many.pose(pose);
      if (JSON.stringify(parts(one)) !== JSON.stringify(parts(many))) wrong.push(pose);
    }
    H.drop(one);
    H.drop(many);

    const heron = H.build();
    const { setAttribute } = __G.THREE.BufferGeometry.prototype;
    let made = 0;
    __G.THREE.BufferGeometry.prototype.setAttribute = function (...a) {
      made++;
      return setAttribute.apply(this, a);
    };
    H.pose(heron, { held: true });
    __G.THREE.BufferGeometry.prototype.setAttribute = setAttribute;
    const size = new __G.THREE.Box3().setFromObject(heron.container);
    const hang = heron.hook.getWorldPosition(H.V()).y - size.max.y;
    const has = [heron.hasJoint(0), heron.hasJoint(1)];
    let bent = 0;
    const [a, b, c, n, m] = Array.from({ length: 5 }, () => H.V());
    for (const mesh of H.meshes(heron).filter((o) => H.within(o, heron.group.getObjectByName("heron-head")))) {
      const { index, attributes } = mesh.geometry;
      const at = (i) => (index ? index.getX(i) : i);
      for (let i = 0; i < (index || attributes.position).count; i += 3) {
        [a, b, c].forEach((v, k) => v.fromBufferAttribute(attributes.position, at(i + k)));
        n.subVectors(b, a).cross(m.subVectors(c, a));
        if (n.length() < 1e-4) continue;
        n.normalize();
        for (let k = 0; k < 3; k++) bent = Math.max(bent, n.angleTo(m.fromBufferAttribute(attributes.normal, at(i + k))));
      }
    }
    heron.loseJoint(1);
    has.push(heron.hasJoint(0), heron.hasJoint(1));
    H.drop(heron);
    return { wrong, made, size: size.getSize(H.V()).toArray(), hang, given: SLHeronModel.CONTAINER, has, bent };
  }, PLACE);
  assert.deepEqual(r.wrong, [], "pose() differs from the single setters");
  assert.equal(r.made, 0, "the first grab builds geometry");
  const { length, width, height, hang } = r.given;
  for (const [name, given, real] of [["length", length, r.size[0]], ["height", height, r.size[1]], ["width", width, r.size[2]], ["hang", hang, r.hang]]) assert.ok(Math.abs(given - real) < 0.1, `container ${name} is ${real}, not ${given}`);
  assert.deepEqual(r.has, [true, true, true, false]);
  assert.ok(r.bent < 0.02, `the light on the head is off by ${r.bent.toFixed(2)} rad`);
  notes.push("pose() sets everything at once like the single setters, and the first grab builds nothing");
}

async function joints(page, notes) {
  const poses = { carrying: { reach: 9, lift: 9 }, "swung back": { reach: 3.5, lift: 13 }, striking: { reach: 13.5, lift: 1 } };
  const r = await page.evaluate((poses) => {
    const heron = H.build();
    const out = {};
    for (const [name, pose] of Object.entries(poses)) {
      H.pose(heron, { ...pose, turn: 0.4 });
      out[name] = heron.joints.map((joint) => {
        const at = H.centre(joint);
        let count = 0;
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12;
          if (H.seen(heron, H.V(at.x + Math.sin(a) * 15, 1.62, at.z + Math.cos(a) * 15), joint, 1.25, 2)) count++;
        }
        return count;
      });
    }
    H.pose(heron, {});
    const red = heron.joints.map((joint) => H.meshes(heron).filter((m) => H.within(m, joint)).length);
    heron.loseJoint(0);
    const lost = heron.joints.map((joint) => H.meshes(heron).filter((m) => H.within(m, joint)).length);
    H.drop(heron);
    return { out, red, lost };
  }, poses);
  for (const [name, counts] of Object.entries(r.out)) counts.forEach((n, i) => assert.ok(n >= 20, `${name}: joint ${i} can be seen from ${n} of 24 directions`));
  assert.ok(r.red.every((n) => n > 0), "a joint has nothing to shoot at");
  assert.deepEqual([r.lost[0], r.lost[1] > 0], [0, true], "losing the first joint does not remove it alone");
  notes.push(`joints seen from ${Object.entries(r.out).map(([name, n]) => `${n.join("/")} ${name}`).join(", ")} of 24 directions`);
}

async function core(page, notes) {
  const r = await page.evaluate((place) => {
    const heron = H.build();
    const out = { covered: [], front: 0, below: 0 };
    const from = (a, d) => H.eyeAt(place[0] + Math.sin(a) * d, place[2] + Math.cos(a) * d);
    H.pose(heron, {});
    for (const d of [1.5, 4, 12, 25]) for (let i = 0; i < 24; i++) if (H.seen(heron, from((i * Math.PI) / 12, d), heron.core, 0.6, 1)) out.covered.push([d, i]);
    for (let i = 0; i < 24; i++) {
      const turn = (i * Math.PI) / 12;
      H.pose(heron, { turn, sink: 1, open: 1, reach: 6, lift: 12 });
      if (H.seen(heron, from(turn, 12), heron.core, 0.6, 3)) out.front++;
      if (H.seen(heron, from(turn, 2.5), heron.core, 0.6, 3)) out.below++;
    }
    H.drop(heron);
    return out;
  }, PLACE);
  assert.deepEqual(r.covered, [], "the core can be seen in phase 1");
  assert.ok(r.front >= 20, `the open core can be seen from 12 m in front in ${r.front} of 24 turns`);
  assert.ok(r.below >= 20, `the open core can be seen from underneath in ${r.below} of 24 turns`);
  notes.push(`the core is covered in phase 1, and open from 12 m in front in ${r.front} and from underneath in ${r.below} of 24 turns`);
}

async function clearance(page, notes) {
  const r = await page.evaluate((place) => {
    const { ROOMS, BLOCKS, onHeadland, TOP } = SLFulmar;
    const heron = H.pose(H.build(), { held: true });
    const all = H.points(heron);
    const near = BLOCKS.filter((b) => b.kind === "container" || b.kind === "wall");
    const halls = ROOMS.filter((room) => room.kind === "hall");
    const inside = (p, { x, z, w, d }) => Math.abs(p.x - x) < w / 2 && Math.abs(p.z - z) < d / 2;
    const hits = new Map();
    const p = H.V();
    let poses = 0;
    const check = (pose) => {
      H.pose(heron, pose);
      poses++;
      for (const { mesh, spots } of all) {
        if (!H.meshes(heron).includes(mesh)) continue;
        for (const spot of spots) {
          p.copy(spot).applyMatrix4(mesh.matrixWorld);
          const what =
            p.y < -0.01 ? "ground"
            : halls.some((room) => inside(p, room) && p.y < room.h + 2.2 * (1 - Math.abs(p.z - room.z) / (room.d / 2 + 0.4))) ? "hall"
            : onHeadland(p.x, p.z) && p.y < TOP ? "cliff"
            : near.some((b) => inside(p, b) && p.y < (b.y || 0) + b.h) ? "container"
            : null;
          if (what && !hits.has(what)) hits.set(what, { pose, at: p.toArray().map((v) => +v.toFixed(1)), part: mesh.parent.name });
        }
      }
    };
    for (const rail of [-5, 0, 5])
      for (let i = 0; i < 16; i++)
        for (const [reach, lift] of [[14, 0], [14, 10], [8, 0], [3.5, 13]])
          for (const [sink, open, held] of [[0, 0, false], [0, 0, true], [1, 1, false]]) check({ rail, turn: (i * Math.PI) / 8, reach, lift, sink, open, held });
    H.drop(heron);
    return { hits: Object.fromEntries(hits), poses, spots: all.reduce((n, a) => n + a.spots.length, 0) };
  }, PLACE);
  assert.deepEqual(r.hits, {}, "the Heron goes through something");
  notes.push(`nothing goes through the hall, the cliff, the containers or the ground in ${r.poses} poses (${r.spots} points each)`);
}

async function leaks(page, notes) {
  const r = await page.evaluate(async () => {
    const seen = [];
    for (let i = 0; i < 6; i++) {
      const heron = H.pose(H.build(), { held: true });
      heron.group.traverse((o) => (o.frustumCulled = false));
      await H.drawn(2);
      const alive = H.memory();
      H.drop(heron);
      await H.drawn(2);
      seen.push([alive, H.memory()]);
    }
    return seen;
  });
  assert.ok(r[1][0][0] > r[1][1][0], "the Heron was not drawn");
  const [, [, first]] = r;
  for (const [, after] of r.slice(2)) after.forEach((n, i) => assert.ok(n <= first[i] + 3, `building and disposing leaves something behind: ${JSON.stringify(r)}`));
  notes.push("building and disposing six times leaves nothing behind");
}

async function registering(page, notes) {
  const r = await page.evaluate(() => {
    const { enemies, THREE, fx } = __G;
    const out = {};
    try {
      SLBosses.spawn("heronn", [0, 0]);
      out.unknown = "spawned";
    } catch (e) {
      out.unknown = e.message;
    }
    out.left = enemies.list.filter((e) => e.isBoss).length;
    let spec;
    const open = { shell: false, joint: true };
    SLBosses.register("dummy", (pos, given) => {
      spec = given;
      const group = new THREE.Group();
      const boss = { isBoss: true, kind: "dummy", type: "dummy", title: "DUMMY", alive: true, active: true, pos: new THREE.Vector3(pos[0], 0, pos[1]), group, hits: [] };
      boss.hitParts = () => [
        { part: "shell", center: new THREE.Vector3(pos[0], 9, pos[1]), radius: 1, open: open.shell },
        { part: "joint", center: new THREE.Vector3(pos[0] + 12, 3, pos[1]), radius: 0.8, open: open.joint },
      ];
      boss.damage = (amount, point, dir, part) => (boss.hits.push([part, amount]), false);
      boss._update = () => {};
      boss._deactivate = () => {
        boss.active = boss.alive = false;
        enemies.list.splice(enemies.list.indexOf(boss), 1);
      };
      return boss;
    });
    const boss = SLBosses.spawn("dummy", [0, 0], { hp: 5 });
    out.spec = spec.hp;
    const sparks = fx.sparks;
    let sparked = 0;
    fx.sparks = () => sparked++;
    const shoot = (x, y, from = [x, y, 20], dir = [0, 0, -1]) => {
      const hit = enemies.raycast(new THREE.Vector3(...from), new THREE.Vector3(...dir), 60);
      const before = [boss.hits.length, sparked];
      hit && hit.enemy.damage(10, hit.point, new THREE.Vector3(0, 0, -1), hit.part);
      return { part: hit && hit.part, dist: hit && +hit.dist.toFixed(1), hurt: boss.hits.length - before[0], sparks: sparked - before[1] };
    };
    out.closed = shoot(0, 9);
    out.joint = shoot(12, 3);
    out.beside = shoot(5, 5);
    out.under = shoot(12, 3, [5, 3, 0], [1, 0, 0]);
    open.shell = true;
    out.opened = shoot(0, 9);
    fx.sparks = sparks;
    SLBosses.clear();
    out.cleared = enemies.list.filter((e) => e.isBoss).length;
    return out;
  });
  assert.match(r.unknown, /heronn/, "an unknown boss does not throw");
  assert.equal(r.left, 0, "an unknown boss stays listed");
  assert.equal(r.spec, 5);
  assert.deepEqual(r.closed, { part: "shield", dist: 19, hurt: 0, sparks: 1 }, "a closed part does not stop the shot with a spark");
  assert.deepEqual(r.joint, { part: "joint", dist: 19.2, hurt: 1, sparks: 0 });
  assert.deepEqual(r.under, { part: "joint", dist: 6.2, hurt: 1, sparks: 0 }, "a shot from under the arm misses the joint");
  assert.deepEqual(r.beside, { part: null, dist: null, hurt: 0, sparks: 0 }, "a shot beside the parts hits");
  assert.deepEqual(r.opened, { part: "shell", dist: 19, hurt: 1, sparks: 0 });
  assert.equal(r.cleared, 0);
  notes.push("a boss can be registered, closed parts stop shots with a spark, an unknown kind throws");
}

module.exports = {
  name: "heron",
  async run(browser) {
    const notes = [];
    const looks = [
      { params: { q: "low" }, parts: [registering, size, moves, together, joints, core, clearance, leaks] },
      { params: { q: "medium", dynres: "0" }, parts: [] },
    ];
    for (const { params, parts } of looks) {
      const { page, errors } = await openGame(browser, { params: { step: "1", walk: "island", ...params }, viewport });
      await page.evaluate(async () => {
        await __G.game.start({ skipIntro: true, mode: "mission" });
        T.sim(2);
        T.god();
        __G.enemies.clear();
      });
      await page.evaluate(helpers, PLACE);
      if (params.q === "low") assert.equal(await page.evaluate(() => typeof SLHeronModel), "object", "62-heron-model.js does not exist");
      await noLateShader(page, notes, params.q);
      for (const part of parts) await part(page, notes);
      assert.deepEqual(errors, []);
      await page.close();
    }
    return notes;
  },
};
