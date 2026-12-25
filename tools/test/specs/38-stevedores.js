const assert = require("assert/strict");
const { openGame } = require("../harness");

const HEIGHTS = { rifleman: 1.85, mechanic: 1.85, foreman: 2.05 };
const viewport = { width: 480, height: 270 };

const helpers = () => {
  const { THREE, physics, mats, scene } = __G;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const nav = physics.nav;
  const clear = (x, z) => {
    for (let dx = -2.5; dx <= 2.5; dx += 0.5) for (let dz = -4.5; dz <= 5; dz += 0.5) if (!nav.isWalkable(x + dx, z + dz) || S.ground(x + dx, z + dz) !== S.ground(x, z)) return false;
    return true;
  };
  const S = {
    V,
    x0: 0,
    z0: 0,
    dt: 1 / 60,
    state: (more = {}) => ({ speed: 0, turn: 0, aim: null, crouch: 0, lean: 0, down: 0, armOff: false, legOff: false, act: null, ...more }),
    ground: (x, z) => physics.groundHeight(x, z, 3),
    robot(role = "rifleman", x = S.x0, z = S.z0, yaw = 0) {
      const robot = SLStevedoreModel.build(mats);
      robot.setOutfit(role);
      robot.group.position.set(x, S.ground(x, z), z);
      robot.group.rotation.y = yaw;
      scene.add(robot.group);
      return robot;
    },
    hold(robot, state, frames = 90) {
      for (let i = 0; i < frames; i++) robot.setPose(S.state(state), S.dt);
      return robot;
    },
    meshes(robot) {
      const list = [];
      robot.group.traverse((o) => o.isMesh && o.visible && list.push(o));
      return list;
    },
    points(robot, material = null) {
      const out = [];
      for (const mesh of S.meshes(robot)) {
        const { index, groups } = mesh.geometry;
        const parts = Array.isArray(mesh.material) ? groups : [{ start: 0, count: index.count, materialIndex: 0 }];
        for (const part of parts) {
          const used = [mesh.material].flat()[part.materialIndex];
          if (material && used.name !== material) continue;
          for (const i of new Set(index.array.subarray(part.start, part.start + part.count))) out.push(mesh.getVertexPosition(i, V(0, 0, 0)).applyMatrix4(mesh.matrixWorld));
        }
      }
      return out;
    },
    height(robot) {
      const ys = S.points(robot).map((p) => p.y);
      return { top: Math.max(...ys) - robot.group.position.y, bottom: Math.min(...ys) - robot.group.position.y };
    },
    soles: (robot) => ["footL", "footR"].map((name) => robot.bones[name].localToWorld(V(0, -SLStevedoreModel.ANKLE, 0))),
    muzzle(robot) {
      const at = robot.muzzle.getWorldPosition(V(0, 0, 0));
      const to = robot.muzzle.getWorldDirection(V(0, 0, 0));
      return { at, to };
    },
    walk(robot, state, seconds, { yawRate = 0, side = 0 } = {}) {
      const { group } = robot;
      const planted = [null, null];
      const report = { slide: 0, off: 0, under: 0, steps: 0, lift: 0 };
      for (let i = 0; i < seconds / S.dt; i++) {
        const yaw = (group.rotation.y += yawRate * S.dt);
        const way = yaw + side;
        group.position.x += Math.sin(way) * state.speed * S.dt;
        group.position.z += Math.cos(way) * state.speed * S.dt;
        group.position.y = S.ground(group.position.x, group.position.z);
        robot.setPose(S.state({ turn: yawRate, ...state }), S.dt);
        const soles = S.soles(robot);
        const above = soles.map((p) => p.y - S.ground(p.x, p.z));
        report.off = Math.max(report.off, Math.min(...above));
        report.under = Math.min(report.under, ...above);
        report.lift = Math.max(report.lift, ...above);
        soles.forEach((p, k) => {
          if (above[k] > 0.01) return void (planted[k] = null);
          if (!planted[k]) {
            planted[k] = p;
            report.steps++;
          }
          report.slide = Math.max(report.slide, Math.hypot(p.x - planted[k].x, p.z - planted[k].z));
        });
      }
      return report;
    },
    drop(robot) {
      robot.dispose();
      robot.group.removeFromParent();
    },
    async frames(n) {
      window.__step = n;
      while (window.__step > 0) await new Promise((r) => setTimeout(r, 20));
    },
  };
  const open = [];
  for (let x = -44; x <= 44; x++) for (let z = -34; z <= 34; z++) clear(x, z) && open.push([x, z]);
    [S.x0, S.z0] = open[Math.floor(open.length / 2)] || [0, 0];
  window.S = S;
};

async function noLateShader(page, notes) {
  const r = await page.evaluate(async () => {
    const { renderer, player } = __G;
    await S.frames(4);
    const before = new Set(renderer.info.programs.map((p) => p.cacheKey));
    const at = (side, far) => [player.pos.x - Math.sin(player.yaw) * far + Math.cos(player.yaw) * side, player.pos.z - Math.cos(player.yaw) * far - Math.sin(player.yaw) * side];
    const robots = Object.keys(SLStevedoreModel.ROLES).map((role, i) => S.hold(S.robot(role, ...at(i * 1.2 - 1.2, 5), player.yaw), {}, 2));
    await S.frames(4);
    const drawn = robots.every((robot) => S.meshes(robot).every((mesh) => mesh.skeleton.boneTexture));
    const late = renderer.info.programs.filter((p) => !before.has(p.cacheKey)).map((p) => p.name || p.type);
    robots.forEach(S.drop);
    return { late, drawn, loaded: before.size };
  });
  assert.ok(r.drawn, "the robots were not drawn, so this proves nothing");
  assert.deepEqual(r.late, [], "shaders compiled when the first robot appears");
  notes.push(`the first robots in play compile no shader (${r.loaded} were ready)`);
}

async function solidParts(page, notes) {
  const r = await page.evaluate(() =>
    Object.keys(SLStevedoreModel.ROLES).map((role) => {
      const robot = S.robot(role);
      const { index, attributes } = S.meshes(robot)[0].geometry;
      const at = (i) => new __G.THREE.Vector3().fromBufferAttribute(attributes.position, i);
      const places = new Map();
      const parent = [];
      const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
      const place = (i) => {
        const key = at(i).toArray().map((v) => Math.round(v * 1e5)).join();
        if (!places.has(key)) places.set(key, parent.push(parent.length) - 1);
        return places.get(key);
      };
      const faces = [];
      for (let i = 0; i < index.count; i += 3) {
        const corners = [0, 1, 2].map((k) => index.getX(i + k));
        const [a, b, c] = corners.map(place);
        parent[root(b)] = root(a);
        parent[root(c)] = root(a);
        faces.push({ corners, a });
      }
      const parts = new Map();
      for (const { corners, a } of faces) {
        const id = root(a);
        parts.has(id) || parts.set(id, []);
        parts.get(id).push(corners.map(at));
      }
      let inside = 0;
      for (const triangles of parts.values()) {
        const all = triangles.flat();
        const middle = all.reduce((sum, p) => sum.add(p), new __G.THREE.Vector3()).divideScalar(all.length);
        const volume = triangles.reduce((sum, [a, b, c]) => sum + a.clone().sub(middle).dot(b.clone().sub(middle).cross(c.clone().sub(middle))), 0);
        if (volume < 0) inside++;
      }
      S.drop(robot);
      return { role, parts: parts.size, inside };
    }),
  );
  for (const { role, inside, parts } of r) assert.equal(inside, 0, `${role}: ${inside} of ${parts} parts are inside out`);
  notes.push("no part is inside out");
}

async function sizes(page, notes) {
  const r = await page.evaluate(() =>
    Object.keys(SLStevedoreModel.ROLES).map((role) => {
      const robot = S.hold(S.robot(role), {});
      const meshes = S.meshes(robot);
      const calls = meshes.reduce((n, m) => n + (Array.isArray(m.material) ? m.geometry.groups.length : 1), 0);
      const triangles = meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0);
      const lights = [];
      robot.group.traverse((o) => o.isLight && lights.push(o));
      const out = { role, calls, triangles, lights: lights.length, skinned: meshes.filter((m) => m.isSkinnedMesh).length, ...S.height(robot) };
      S.drop(robot);
      return out;
    }),
  );
  for (const { role, calls, triangles, lights, skinned, top, bottom } of r) {
    assert.ok(Math.abs(top - HEIGHTS[role]) < 0.02, `${role} is ${top.toFixed(3)} m tall`);
    assert.ok(Math.abs(bottom) < 0.03, `${role}'s lowest point is at ${bottom.toFixed(3)} m`);
    assert.ok(calls <= 3 && skinned >= 1, `${role}: ${calls} draw calls`);
    assert.ok(triangles <= 6000, `${role}: ${triangles} triangles`);
    assert.equal(lights, 0);
  }
  notes.push(r.map((o) => `${o.role} ${o.top.toFixed(2)} m, ${o.triangles} triangles, ${o.calls} draw calls`).join("; "));
}

async function feet(page, notes) {
  const r = await page.evaluate(() => {
    const run = (state, seconds, move, start = [0, -4]) => {
      const robot = S.hold(S.robot("rifleman", S.x0 + start[0], S.z0 + start[1]), { ...state, speed: 0 }, 30);
      const report = S.walk(robot, state, seconds, move);
      S.drop(robot);
      return report;
    };
    return {
      standing: run({ speed: 0 }, 1),
      crouching: run({ speed: 0, crouch: 1 }, 1),
      "leaning out": run({ speed: 0, lean: 1, aim: { yaw: 0, pitch: 0 } }, 1),
      walking: run({ speed: 1.4 }, 5),
      running: run({ speed: 3.2 }, 2.4),
      "walking in a circle": run({ speed: 1.4 }, 8, { yawRate: 0.9 }, [0, 0]),
      "stepping sideways": run({ speed: 1.2, aim: { yaw: 0, pitch: 0 } }, 3, { side: Math.PI / 2 }, [-2, 0]),
      "walking crouched": run({ speed: 0.9, crouch: 1 }, 5),
      limping: run({ speed: 0.8, legOff: true }, 5),
      "turning on the spot": run({ speed: 0 }, 3, { yawRate: 1.5 }, [0, 0]),
    };
  });
  for (const [name, { off, under, slide, steps, lift }] of Object.entries(r)) {
    assert.ok(off < 0.05 && under > -0.05, `${name}: feet ${off.toFixed(3)} m above and ${(-under).toFixed(3)} m under the ground`);
    assert.ok(slide < 0.03, `${name}: a planted foot slides ${slide.toFixed(3)} m`);
    if (/ing/.test(name) && !/^(standing|crouching|leaning)/.test(name)) assert.ok(steps >= 6 && lift > 0.03, `${name}: ${steps} steps, lifted ${lift.toFixed(3)} m`);
  }
  const worst = Math.max(...Object.values(r).map((o) => o.slide));
  notes.push(`feet stay on the ground in ${Object.keys(r).length} ways of moving, a planted foot slides at most ${(worst * 100).toFixed(1)} cm`);
}

async function aiming(page, notes) {
  const r = await page.evaluate(() => {
    const out = [];
    for (const role of ["rifleman", "foreman"])
      for (const more of [{}, { crouch: 1 }, { lean: 1 }, { lean: -1, crouch: 0.5 }, { legOff: true, speed: 0.8 }])
        for (const [yaw, pitch] of [[0, 0], [0.8, 0.3], [-0.8, -0.4], [0.2, 0.7]]) {
          const robot = S.hold(S.robot(role, S.x0, S.z0, 0.6), { ...more, aim: { yaw, pitch } }, 60);
          const { at, to } = S.muzzle(robot);
          const wanted = S.V(Math.sin(0.6 + yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(0.6 + yaw) * Math.cos(pitch));
          const along = (p) => p.clone().sub(at).dot(wanted);
          const gun = S.points(robot, "gunmetal");
          const tip = Math.max(...gun.map(along));
          const hands = ["foreL", "foreR"].map((name) => robot.bones[name].localToWorld(S.V(0, -SLStevedoreModel.HAND, 0)));
          const grip = Math.max(...hands.map((h) => Math.min(...gun.map((p) => p.distanceTo(h)))));
          out.push({ pose: `${role} ${JSON.stringify(more)} ${yaw},${pitch}`, angle: (to.angleTo(wanted) * 180) / Math.PI, tip, grip });
          S.drop(robot);
        }
    return out;
  });
  for (const { pose, angle, tip, grip } of r) {
    assert.ok(angle < 1, `${pose}: the barrel is ${angle.toFixed(2)} degrees off`);
    assert.ok(Math.abs(tip) < 0.01, `${pose}: the muzzle is ${tip.toFixed(3)} m from the end of the gun`);
    assert.ok(grip < 0.12, `${pose}: a hand is ${grip.toFixed(2)} m from the gun`);
  }
  notes.push(`the barrel points where aim says in ${r.length} poses, at most ${Math.max(...r.map((o) => o.angle)).toFixed(2)} degrees off, with both hands on the gun`);
}

async function zones(page, notes) {
  const r = await page.evaluate(() => {
    const look = (role, state) => {
      const robot = S.hold(S.robot(role), state);
      const y0 = robot.group.position.y;
      const list = robot.hitZones().map(({ part, center, a, b, radius }) => {
        const ends = center ? [center] : [a, b];
        return { part, radius, top: Math.max(...ends.map((p) => p.y)) + radius - y0, x: ends[0].x - S.x0, z: ends[0].z - S.z0 };
      });
      const inside = (p) =>
        robot.hitZones().some(({ center, a, b, radius }) => {
          const near = center ? center : new __G.THREE.Line3(a, b).closestPointToPoint(p, true, S.V(0, 0, 0));
          return near.distanceTo(p) < radius + 0.05;
        });
      const body = S.points(robot, "armor_white");
      const out = { list, covered: body.filter(inside).length / body.length, top: S.height(robot).top };
      S.drop(robot);
      return out;
    };
    return {
      stand: look("rifleman", {}),
      crouch: look("rifleman", { crouch: 1 }),
      right: look("rifleman", { lean: 1, aim: { yaw: 0, pitch: 0 } }),
      left: look("rifleman", { lean: -1, aim: { yaw: 0, pitch: 0 } }),
      down: look("rifleman", { down: 1 }),
      foreman: look("foreman", {}),
      foremanDown: look("foreman", { down: 1 }),
    };
  });
  const zone = (o, part) => o.list.filter((q) => q.part === part);
  const parts = (o) => [...new Set(o.list.map((q) => q.part))].sort();
  assert.deepEqual(parts(r.stand), ["arm", "body", "leg", "weak"]);
  assert.deepEqual(parts(r.foreman), ["arm", "battery", "body", "leg", "weak"]);
  const head = (o) => zone(o, "weak")[0];
  assert.ok(head(r.stand).top > 1.7 && head(r.stand).top < 1.95, `standing head at ${head(r.stand).top}`);
  assert.ok(r.crouch.top < 1.02, `crouched, the robot is ${r.crouch.top.toFixed(2)} m tall`);
  assert.ok(head(r.crouch).top < 1.08, `crouched head at ${head(r.crouch).top}`);
  assert.ok(head(r.right).x < -0.45 && head(r.left).x > 0.45, `leaning moves the head to ${head(r.right).x} and ${head(r.left).x}`);
  assert.ok(zone(r.foreman, "battery")[0].z < -0.15, "the battery is not on the back");
  for (const o of [r.down, r.foremanDown]) for (const q of o.list) assert.ok(q.top < 0.62, `fallen, ${q.part} still reaches ${q.top.toFixed(2)} m`);
  for (const [name, o] of Object.entries(r)) assert.ok(o.covered > 0.85, `${name}: zones cover ${(o.covered * 100).toFixed(0)}% of the body`);
  notes.push(`hit zones follow the pose: head at ${head(r.stand).top.toFixed(2)} m standing, ${head(r.crouch).top.toFixed(2)} m crouched, ${head(r.down).top.toFixed(2)} m fallen`);
}

async function damageAndActs(page, notes) {
  const r = await page.evaluate(() => {
    const gunSize = (robot) => new __G.THREE.Box3().setFromPoints(S.points(robot, "gunmetal")).getSize(S.V(0, 0, 0)).length();
    const hand = (robot, name) => robot.group.worldToLocal(robot.bones[name].localToWorld(S.V(0, -SLStevedoreModel.HAND, 0)));
    const one = (state, role) => S.hold(S.robot(role), state);
    const armed = one({ aim: { yaw: 0, pitch: 0 } });
    const armOff = one({ aim: { yaw: 0, pitch: 0 }, armOff: true });
    const punch = S.robot();
    S.hold(punch, {});
    const still = hand(punch, "foreL").z;
    let reach = 0;
    for (let i = 0; i < 60; i++) {
      punch.setPose(S.state({ act: "punch" }), S.dt);
      reach = Math.max(reach, hand(punch, "foreL").z);
    }
    const repair = one({ act: "repair" }, "mechanic");
    const ys = [];
    for (let i = 0; i < 60; i++) {
      repair.setPose(S.state({ act: "repair" }), S.dt);
      ys.push(hand(repair, "foreR").y);
    }
    const colors = ["patrol", "search", "fight", "repaired"].map((mood) => (armed.face.set(mood), armed.face.material.color.toArray()));
    const other = armOff.face.material.color.toArray();
    const out = { armed: gunSize(armed), armOff: gunSize(armOff), hang: hand(armOff, "foreR").y, still, reach, tool: Math.max(...ys) - Math.min(...ys), low: Math.min(...ys), colors, other };
    [armed, armOff, punch, repair].forEach(S.drop);
    return out;
  });
  assert.ok(r.armed > 0.5 && r.armOff < 0.02, `the gun is ${r.armOff} m without the arm`);
  assert.ok(r.hang < 0.95, `the lost arm hangs at ${r.hang}`);
  assert.ok(r.reach > 0.6 && r.reach > r.still + 0.2, `the punch reaches ${r.reach}`);
  assert.ok(r.low < 0.7 && r.tool > 0.02, `repairing: hand at ${r.low}, moving ${r.tool}`);
  assert.equal(new Set(r.colors.map(String)).size, 4, "each mood has its own light");
  assert.deepEqual(r.other, r.colors[0], "one robot's light changes another's");
  notes.push(`a lost arm drops the gun, a punch reaches ${r.reach.toFixed(2)} m, the light has four colours`);
}

async function eight(page, notes) {
  const r = await page.evaluate(() => {
    const roles = Object.keys(SLStevedoreModel.ROLES);
    const states = [{}, { crouch: 1 }, { lean: 1 }, { lean: -1 }, { down: 1 }, { armOff: true }, { act: "repair" }, { aim: { yaw: 0.5, pitch: 0.2 } }];
    const shape = (robot) => Object.values(robot.bones).flatMap((b) => [...b.position.toArray(), ...b.quaternion.toArray()]);
    const alone = states.map((state, i) => {
      const robot = S.hold(S.robot(roles[i % 3]), state, 40);
      const out = shape(robot);
      S.drop(robot);
      return out;
    });
    const robots = states.map((_, i) => S.robot(roles[i % 3]));
    for (let k = 0; k < 40; k++) robots.forEach((robot, i) => robot.setPose(S.state(states[i]), S.dt));
    const together = robots.map(shape);
    robots.forEach(S.drop);
    return { worst: Math.max(...alone.flatMap((list, i) => list.map((v, k) => Math.abs(v - together[i][k])))), different: new Set(together.map(String)).size };
  });
  assert.ok(r.worst < 1e-6, `posing eight at once changes a bone by ${r.worst}`);
  assert.equal(r.different, 8);
  notes.push("eight robots in eight poses do not affect each other");
}

async function leaks(page, notes) {
  const r = await page.evaluate(async () => {
    const { player, renderer } = __G;
    const { memory } = renderer.info;
    const round = async () => {
      const robots = Object.keys(SLStevedoreModel.ROLES).map((role, i) => S.hold(S.robot(role, player.pos.x - Math.sin(player.yaw) * 5 + i - 1, player.pos.z - Math.cos(player.yaw) * 5), {}, 2));
      await S.frames(3);
      const during = memory.geometries;
      robots.forEach(S.drop);
      await S.frames(3);
      return { during, geometries: memory.geometries, textures: memory.textures };
    };
    await S.frames(3);
    const start = { geometries: memory.geometries, textures: memory.textures };
    const rounds = [];
    for (let i = 0; i < 3; i++) rounds.push(await round());
    return { start, rounds };
  });
  for (const { during, geometries, textures } of r.rounds) {
    assert.ok(during > r.start.geometries, "nothing was drawn, so this proves nothing");
    assert.deepEqual({ geometries, textures }, r.start, "building and disposing leaves something behind");
  }
  notes.push("building and disposing three times leaves no geometry or texture behind");
}

module.exports = {
  name: "stevedores",
  async run(browser) {
    const notes = [];
    const areas = [
      { area: "yard", params: {}, parts: [noLateShader] },
      { area: "island", params: { walk: "island" }, parts: [noLateShader, solidParts, sizes, feet, aiming, zones, damageAndActs, eight, leaks] },
    ];
    for (const { area, params, parts } of areas) {
      const { page, errors } = await openGame(browser, { params: { step: "1", ...params }, viewport });
      assert.equal(await page.evaluate(() => typeof SLStevedoreModel), "object", "58-stevedore-model.js does not exist");
      await page.evaluate(async (area) => {
        area === "island" ? await __G.game.start({ skipIntro: true, mode: "mission" }) : await T.start("first-light");
        T.sim(2);
        T.god();
        __G.enemies.clear();
      }, area);
      await page.evaluate(helpers);
      const from = notes.length;
      for (const part of parts) await part(page, notes);
      if (parts.length === 1) notes[from] = `${area}: ${notes[from]}`;
      assert.deepEqual(errors, []);
      await page.close();
    }
    return notes;
  },
};
