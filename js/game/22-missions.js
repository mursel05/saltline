var SLMissions = (() => {
  let n = null;
  let api = null;
  let root = null;
  let tasks = [];
  let index = -1;
  let task = null;
  let finished = !1;
  let hold = { key: null, t: 0 };
  let prompt = null;
  let carry = null;
  let failed = !1;
  let waiting = null;
  let colliders = [];

  const ARM_SECONDS = 1.8;
  const LIGHT_SECONDS = 1.5;
  const OTHER_FLOOR = 4;
  const SHELTER = { speed: 3.4, there: 0.25, blocked: 1.3 };
  const AHEAD = { times: 2, cos: 0.75, near: 12, far: 45, top: 2 };
  const BLAST = { every: 3, near: 10, far: 17, spread: 0.6, size: 1.2, barrel: 4.6, tries: 12, apart: 8 };
  const LINGER = 0.65;
  const ESCAPE_TEXTS = { goal: "Light the fuses in the control room", hold: "Light the fuses", lit: "Fuses lit", bar: "Ship going down" };

  const V3 = (x = 0, y = 0, z = 0) => new n.THREE.Vector3(x, y, z);
  const ground = (x, z, y = 2.4) => {
    try {
      return n.physics.groundHeight(x, z, y);
    } catch {
      return 0;
    }
  };
  const player = () => n.player;
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const exit = () => SLAreas.exit();

  function emissive(hex, k) {
    try {
      const m = n.mats.emissive(hex, k);
      if (m) return m.clone();
    } catch {}
    return new n.THREE.MeshBasicMaterial({ color: new n.THREE.Color(hex).multiplyScalar(k) });
  }

  function prop(name, x, z, rot = 0, opts = {}) {
    let o = null;
    try {
      o = n.props.build(name, opts);
    } catch {}
    if (!o) {
      o = new n.THREE.Mesh(new n.THREE.BoxGeometry(0.4, 0.5, 0.2), new n.THREE.MeshStandardMaterial({ color: 0xb02a1a }));
      o.position.y = 0.25;
      const g = new n.THREE.Group();
      g.add(o);
      o = g;
    }
    o.position.set(x, ground(x, z), z);
    o.rotation.y = rot;
    o.traverse((m) => m.isMesh && ((m.castShadow = !0), (m.receiveShadow = !0)));
    root.add(o);
    opts.solid && solidify(o);
    return o;
  }

  function solidify(o) {
    o.updateMatrixWorld(!0);
    const box = new n.THREE.Box3();
    for (const c of o.userData.colliders || []) {
      box.min.fromArray(c.min);
      box.max.fromArray(c.max);
      box.applyMatrix4(o.matrixWorld);
      try {
        colliders.push(n.physics.addBox(box.min.clone(), box.max.clone(), { surface: c.surface || "metal", noNav: !0 }));
      } catch {}
    }
  }

  function beacon(color = 0xffa040) {
    const g = new n.THREE.Group();
    const mat = emissive(color, 3);
    mat.transparent = !0;
    mat.opacity = 0.55;
    mat.depthWrite = !1;
    const beam = new n.THREE.Mesh(new n.THREE.CylinderGeometry(0.05, 0.05, 6, 6, 1, !0), mat);
    beam.position.y = 3.6;
    const dot = new n.THREE.Mesh(new n.THREE.SphereGeometry(0.09, 10, 8), emissive(color, 8));
    dot.position.y = 0.9;
    g.add(beam, dot);
    g.userData.dot = dot;
    return g;
  }

  function ring(radius, color) {
    const mat = emissive(color, 2.5);
    mat.transparent = !0;
    mat.opacity = 0.7;
    mat.depthWrite = !1;
    mat.side = n.THREE.DoubleSide;
    const m = new n.THREE.Mesh(new n.THREE.RingGeometry(radius - 0.12, radius, 48), mat);
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  const topBox = () => SLOperations.hudTop();

  function makeBar(cls) {
    const box = topBox();
    if (!box) return null;
    const el = document.createElement("div");
    el.className = "sl-bar " + (cls || "");
    el.innerHTML = "<span></span><div><i></i></div>";
    box.appendChild(el);
    return {
      el,
      set(label, v) {
        el.querySelector("span").textContent = label;
        el.querySelector("i").style.width = Math.max(0, Math.min(1, v)) * 100 + "%";
      },
      remove() {
        el.remove();
      },
    };
  }

  function defaultHostageName(t) {
    return t.name || "Hostage";
  }

  const makers = {
    walk(spec) {
      const fighting = SLStevedores.roster(spec.fight).length > 0;
      let wait = 0;
      return {
        spec,
        text: () => "Look around",
        update(dt) {
          if (!fighting) return;
          if (n.enemies.list.some((e) => e.alive && e.type === "stevedore")) return void (wait = 3);
          (wait -= dt) <= 0 && ((wait = 3), SLStevedores.muster(spec.fight));
        },
        markers: () => [],
        dispose() {},
      };
    },

    relays(spec) {
      return {
        spec,
        text: () => api.relayText(),
        start() {
          api.setRelaysActive(!0);
        },
        update() {},
        markers: () => [],
        dispose() {},
      };
    },

    fuel(spec) {
      const cans = spec.cans.map(([x, z], i) => {
        const obj = prop("jerry_can", x, z, i * 1.3);
        const b = beacon(0xffa040);
        b.position.copy(obj.position);
        root.add(b);
        return { i, pos: V3(x, obj.position.y + 0.3, z), obj, beacon: b, state: "ground" };
      });
      const boat = api.boatPos();
      const need = spec.need || cans.length;
      let done = 0;
      return {
        spec,
        text: () =>
          carry ? `Carry the fuel to the boat (${done}/${need})` : `Fuel the boat — find jerry cans (${done}/${need})`,
        start() {
          api.radio(spec.radio || "Boat's tanks are dry. Jerry cans are scattered around the yard. Bring them to the quay.", 4.2);
        },
        targets() {
          const out = [];
          if (!carry)
            for (const c of cans)
              c.state === "ground" &&
                out.push({ key: "can" + c.i, pos: c.pos, range: 1.7, hold: 0.45, label: "Pick up fuel", done: () => pick(c) });
          if (carry)
            out.push({ key: "pour", pos: boat, range: 3.4, hold: 2.2, label: "Refuel the boat", done: () => pour() });
          return out;
        },
        update(dt) {
          for (const c of cans) c.beacon.visible = c.state === "ground";
          carry && enforceSidearm();
        },
        markers() {
          if (carry) return [{ id: "fuel-boat", short: "FL", label: "Boat — refuel", pos: boat, kind: "task" }];
          return cans
            .filter((c) => c.state === "ground")
            .map((c) => ({ id: "can" + c.i, short: "F", label: "Fuel", pos: c.pos, kind: "task" }));
        },
        isDone: () => done >= need,
        dispose() {
          setCarry(null);
        },
      };
      function pick(c) {
        c.state = "carried";
        c.obj.visible = !1;
        setCarry(c);
        api.message("Fuel picked up — sidearm only, you move slower", 2.6);
      }
      function pour() {
        if (!carry) return;
        carry.state = "used";
        setCarry(null);
        done++;
        api.objectiveDone("fuel", done, need);
        done < need ? (api.wave(done - 1), api.radio(`${done} of ${need} in the tank. Keep them coming.`, 3)) : api.radio("Tanks full. That boat can run.", 3);
      }
    },

    hostage(spec) {
      const model = SLPeople.build(n.THREE, defaultHostageName(spec));
      const y0 = ground(spec.pos[0], spec.pos[1]);
      model.position.set(spec.pos[0], y0, spec.pos[1]);
      model.rotation.y = spec.rot || 0;
      root.add(model);
      const b = beacon(0x58e07a);
      b.position.copy(model.position);
      root.add(b);
      const name = defaultHostageName(spec);
      const st = {
        state: "bound",
        hp: 100,
        pos: model.position,
        trail: [],
        lastCrumb: null,
        walk: 0,
        speed: 0,
        climb: 0,
        hurtT: 0,
        safeT: 0,
        bar: null,
        waitSaid: !1,
      };
      const walker = SLWalker.create(n, st.pos);
      const boat = api.boatPos();
      const { shelter } = spec;
      const refuge = shelter && V3(shelter.pos[0], ground(...shelter.pos), shelter.pos[1]);
      const inside = shelter && V3(shelter.inside[0], 0, shelter.inside[1]);
      const seeking = () => !!shelter && !st.released && (st.state === "follow" || st.state === "entering");
      const exposed = () => st.state === "follow" || st.state === "entering";
      return {
        spec,
        text: () =>
          st.state === "bound"
            ? `Free ${name}`
            : seeking()
              ? shelter.text
              : st.state === "sheltered"
                ? `${name} is safe inside`
                : st.state === "follow"
                  ? `Escort ${name} to the ${exit().name}`
                  : `${name} is aboard`,
        start() {
          api.radio(spec.radio || `${name} is held at the ${spec.where || "shed"}. Cut them loose and get them to the ${exit().name} alive.`, 4.4);
        },
        targets() {
          return st.state === "bound"
            ? [{ key: "free", pos: st.pos, range: 1.8, hold: 2.6, label: `Free ${name}`, done: free }]
            : [];
        },
        update(dt) {
          animate(dt);
          if (!exposed()) return;
          if (seeking() && dist2(st.pos, refuge) < shelter.radius) st.state = "entering";
          st.state === "entering" ? enter(dt) : follow(dt);
          if (!exposed()) return;
          threats(dt);
          recover(dt);
          call(dt);
          st.bar && st.bar.set(`${name.toUpperCase()}`, st.hp / 100);
          if (st.state === "follow" && dist2(st.pos, boat) < 4.6) board();
        },
        markers() {
          if (st.state === "bound") return [{ id: "hostage", short: "H", label: name, pos: st.pos, kind: "hostage" }];
          if (seeking())
            return [
              { id: "hostage", short: "H", label: name, pos: st.pos, kind: "hostage" },
              { id: "shelter", short: "SH", label: "Shelter", pos: refuge, kind: "task" },
            ];
          if (st.state === "sheltered") return [{ id: "hostage", short: "H", label: name, pos: st.pos, kind: "hostage" }];
          if (st.state === "follow")
            return [
              { id: "hostage", short: "H", label: name, pos: st.pos, kind: "hostage" },
              { id: "h-boat", short: "EX", label: exit().label, pos: boat, kind: "extract" },
            ];
          return [];
        },
        isDone: () => st.state !== "bound",
        escorting: () => exposed() || st.state === "sheltered",
        seeking,
        health: () => st.hp,
        release,
        onExplosion(e) {
          if (!exposed()) return;
          const d = st.pos.distanceTo(e.pos);
          const r = (e.size || 1) * 3.2;
          d < r && hurt(55 * (1 - d / r));
        },
        dispose() {
          st.bar && st.bar.remove();
        },
      };
      function free() {
        st.state = "follow";
        b.visible = !1;
        st.lastCrumb = player().pos.clone();
        st.trail = [player().pos.clone()];
        st.bar = makeBar("hostage");
        SLCues.bark(name, "freed", st.pos);
        api.message(shelter ? `${name} freed — ${shelter.text}` : `${name} freed — they will follow you. Keep them out of the line of fire.`, 3.4);
        api.radio(spec.freed || `${name}: "Thank god. Get me out of here."`, 3.2);
        api.objectiveDone("hostage-free", 1, 2);
        api.wave(0);
      }
      function enter(dt) {
        if (dist2(st.pos, inside) < SHELTER.there) {
          st.state = "sheltered";
          st.speed = 0;
          st.bar && st.bar.set(`${name.toUpperCase()} — SAFE`, st.hp / 100);
          say("sheltered");
          return;
        }
        const point = walker.aim(inside, dt);
        st.speed = !point || blockedToward(point) ? 0 : st.speed + (SHELTER.speed - st.speed) * Math.min(1, dt * 6);
        stepTo(point, dt);
      }
      function blockedToward(point) {
        const length = dist2(point, st.pos) || 1;
        const x = st.pos.x + ((point.x - st.pos.x) / length) * SHELTER.blocked;
        const z = st.pos.z + ((point.z - st.pos.z) / length) * SHELTER.blocked;
        const { list } = n.enemies;
        for (let i = 0; i < list.length; i++) {
          const e = list[i];
          if (e.alive && !e.passive && e.type !== "gull" && Math.abs(e.pos.y - st.pos.y) < 1.5 && Math.hypot(e.pos.x - x, e.pos.z - z) < SHELTER.blocked) return !0;
        }
        return !1;
      }
      function release() {
        if (st.state === "bound" || st.state === "aboard" || st.released) return;
        const p = player().pos;
        if (st.state !== "follow") st.trail = [p.clone()];
        st.lastCrumb = p.clone();
        st.state = "follow";
        st.released = !0;
        st.waitSaid = !1;
        say("released");
      }
      function board() {
        st.state = "aboard";
        model.visible = !1;
        st.bar && (st.bar.remove(), (st.bar = null));
        api.objectiveDone("hostage", 2, 2);
        api.radio(`${name} is aboard. Good work.`, 3);
      }
      function hurt(v) {
        if (!exposed() || failed) return;
        st.hp -= v;
        st.safeT = 0;
        st.hp > 0 && say(st.hp < 40 ? "low" : "hit");
        st.hurtT = 0.25;
        if (st.hp <= 0) {
          st.hp = 0;
          model.rotation.z = Math.PI / 2;
          api.fail(`${name} was killed`);
        }
      }
      function say(kind) {
        const line = SLCues.bark(name, kind, st.pos);
        line && api.radio(line, 2.6);
      }
      function call(dt) {
        st.callT = (st.callT || 0) - dt;
        if (st.callT > 0) return;
        st.callT = 0.5;
        if (!st.boatSaid && dist2(st.pos, boat) < 16) {
          st.boatSaid = !0;
          say(exit().cue);
        }
        const hunter = n.enemies.list.find((e) => e.alive && !e.passive && !e.isBoss && e.mode === "engage" && e.pos.distanceTo(st.pos) < 20);
        hunter && !st.hunted && say("spotted");
        st.hunted = !!hunter;
      }
      function recover(dt) {
        st.safeT += dt;
        if (st.safeT > Nt.regenDelay && st.hp < 100) st.hp = Math.min(100, st.hp + Nt.regenRate * dt);
      }
      function threats(dt) {
        st.tick = (st.tick || 0) - dt;
        if (st.tick > 0) return;
        st.tick = 0.5;
        const eye = V3(st.pos.x, st.pos.y + 1.4, st.pos.z);
        let dmg = 0;
        for (const e of n.enemies.list) {
          if (!e.alive || e.passive || e.isBoss || e.stunned || e.unarmed) continue;
          if (e.mode !== "engage" && (SLStealth.quiet || e.mode !== "investigate")) continue;
          const d = e.pos.distanceTo(st.pos);
          if (d > 24) continue;
          let los = !1;
          try {
            los = n.physics.lineOfSight(V3(e.pos.x, e.pos.y + 1, e.pos.z), eye);
          } catch {}
          los && (dmg += (SLKinds[e.type]?.ground ? 2.4 : 1.6) * (d < 8 ? 1.5 : 1) * (e.numbers?.escortMul || 1));
        }
        dmg && hurt(dmg * (api.hostageDamageMul ? api.hostageDamageMul() : 1));
      }
      function isOnTop(at) {
        const { nav } = n.physics;
        return !nav.stairAt(at).stair && at.y - ground(at.x, at.z, nav.base(at) + 0.8) > 1.1;
      }
      function apart(at, flat) {
        const { nav } = n.physics;
        if (walker.riding || nav.stairAt(at).stair) return Math.hypot(flat, at.y - st.pos.y);
        return nav.floor(at) === nav.floor(st.pos) ? flat : Math.max(flat, OTHER_FLOOR);
      }
      function follow(dt) {
        const p = player();
        if (!p) return;
        if (dist2(p.pos, st.lastCrumb) > 0.7) {
          if (isOnTop(p.pos)) {
            st.climbSaid || ((st.climbSaid = !0), api.message(`${name} can't climb — stay on the ground`, 3));
          } else {
            st.climbSaid = !1;
            st.trail.push(p.pos.clone());
            st.lastCrumb.copy(p.pos);
            st.trail.length > 400 && st.trail.shift();
          }
        }
        const dp = dist2(st.pos, p.pos);
        if (dp > 22 && dist2(walker.start, p.pos) > 22) {
          st.speed = 0;
          if (!st.waitSaid) {
            st.waitSaid = !0;
            say("lost");
            api.message(`${name} lost you — go back for them`, 3);
          }
          return;
        }
        st.waitSaid = !1;
        while (st.trail.length > 1 && dist2(st.trail[0], st.pos) < 0.5) st.trail.shift();
        if (walker.lost || (st.trail[0] !== st.crumb && !walker.clear(st.trail[0]))) st.trail.splice(0, st.trail.length - 1);
        const point = walker.aim((st.crumb = st.trail[0]), dt);
        const gap = apart(p.pos, dp);
        const want = point && gap > 2.4 ? Math.min(5.2, 2 + gap * 0.45) : 0;
        st.speed += (want - st.speed) * Math.min(1, dt * 6);
        stepTo(point, dt);
      }
      function stepTo(point, dt) {
        if (!point || st.speed < 0.05) return walker.rest(dt);
        const yaw = walker.yawTo(point);
        walker.step(point, st.speed, dt);
        let dy = yaw - model.rotation.y;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        model.rotation.y += dy * Math.min(1, dt * 8);
      }
      function animate(dt) {
        const u = model.userData;
        if (st.state === "bound") {
          u.torso.rotation.x = 0.25;
          u.arms.forEach((a, i) => (a.rotation.set(0.6, 0, (i ? -1 : 1) * 0.35)));
          u.legs.forEach((l) => (l.rotation.x = -1.35, l.userData.knee.rotation.x = 2.1));
          model.position.y = y0 - 0.45;
          return;
        }
        if (st.state === "aboard") return;
        st.walk += dt * st.speed * 2.2;
        const s = Math.min(1, st.speed / 3);
        st.climb += ((walker.steep ? 1 : 0) - st.climb) * Math.min(1, dt * 6);
        u.legs.forEach((l, i) => {
          const ph = Math.sin(st.walk + i * Math.PI);
          const lift = Math.max(0, -ph) * s;
          l.rotation.x = ph * 0.6 * s - lift * 0.45 * st.climb;
          l.userData.knee.rotation.x = lift * (0.9 + 0.5 * st.climb);
        });
        u.arms.forEach((a, i) => a.rotation.set(-Math.sin(st.walk + i * Math.PI) * 0.5 * s, 0, 0));
        u.torso.rotation.x = 0.12 + s * 0.15 + (st.hurtT > 0 ? 0.3 : 0);
        st.hurtT -= dt;
      }
    },

    uplink(spec) {
      const [x, z] = spec.pos;
      const y = ground(x, z);
      const center = V3(x, y, z);
      const radius = spec.radius || 4;
      const zone = ring(radius, 0x47c8ff);
      zone.position.set(x, y + 0.05, z);
      root.add(zone);
      const mast = spec.mast === !1 ? null : prop("relay_node", x, z, spec.rot || 0, { seed: 11, id: "U", solid: !0 });
      const b = beacon(0x47c8ff);
      b.position.copy(center);
      root.add(b);
      const secs = spec.seconds || 45;
      let t = 0;
      let waveT = 4;
      let waveI = 0;
      let bar = null;
      let started = !1;
      const awaitText = () => {
        if (spec.afterEscort && pendingEscort()) return spec.afterEscort;
        return !started && spec.awaitShelter && someoneSeeking() ? spec.awaitShelter : null;
      };
      const awaitingEscort = () => !!awaitText();
      return {
        spec,
        text: () =>
          awaitingEscort()
            ? awaitText()
            : started
              ? `${spec.holdText || "Hold the uplink"} — ${Math.ceil(secs - t)}s`
              : spec.reachText || "Reach the uplink terminal",
        start() {
          api.radio(spec.radio || "Get to the uplink and hold the zone while the kill code uploads.", 4);
        },
        update(dt) {
          (spec.afterEscort || spec.awaitShelter) && !started && api.setObjective(this.text());
          if (awaitingEscort()) return;
          const p = player();
          const inside = p && p.alive && dist2(p.pos, center) < radius && Math.abs(p.pos.y - y) < 3;
          if (inside && !started) {
            started = !0;
            spec.loud && n.events.emit("mission:loud", {});
            bar = makeBar("uplink");
            api.message(spec.startMsg || "Upload started — stay inside the ring", 2.5);
          }
          if (!started) return;
          inside ? (t += dt) : (t = Math.max(0, t - dt * 0.35));
          zone.material.opacity = inside ? 0.85 : 0.35 + 0.25 * Math.sin(n.time.t * 6);
          if (t >= secs && (spec.releases || spec.calm)) {
            if (spec.releases) for (const other of background()) other.release && other.release();
            spec.calm && api.calm(spec.calm);
            return;
          }
          bar && bar.set(inside ? spec.barText || "UPLOADING" : spec.pausedText || "UPLINK PAUSED — RETURN TO ZONE", t / secs);
          waveT -= dt;
          if (waveT <= 0) {
            waveT = spec.waveEvery || 14;
            api.wave(waveI++, spec.waveSides);
          }
          api.setObjective(this.text());
        },
        markers: () => (awaitingEscort() ? [] : [{ id: "uplink", short: spec.short || "UP", label: spec.label || "Uplink", pos: center, kind: "task" }]),
        isDone: () => t >= secs,
        dispose() {
          bar && bar.remove();
          mast && (mast.visible = !1);
        },
      };
    },

    charges(spec) {
      if (spec.arm) return armedCharges(spec);
      const gens = spec.targets.map(([x, z, r], i) => {
        const obj = prop("generator", x, z, r || 0, { solid: !0 });
        const light = new n.THREE.Mesh(new n.THREE.SphereGeometry(0.07, 8, 6), emissive(0xff2a1a, 9));
        light.position.set(x, obj.position.y + 1.25, z);
        light.visible = !1;
        root.add(light);
        return { i, pos: V3(x, obj.position.y + 0.6, z), floor: obj.position.y, obj, light, planted: !1, gone: !1 };
      });
      let fuse = -1;
      const FUSE = spec.fuse || 8;
      return {
        spec,
        text: () => {
          const left = gens.filter((g) => !g.planted).length;
          return fuse >= 0 ? `Get clear! Detonation in ${Math.ceil(fuse)}` : `Plant charges on the generators (${gens.length - left}/${gens.length})`;
        },
        start() {
          api.radio(spec.radio || "Generators feed its backup grid. Plant a charge on each, then get clear.", 4);
        },
        targets() {
          if (fuse >= 0) return [];
          return gens
            .filter((g) => !g.planted)
            .map((g) => ({ key: "gen" + g.i, pos: g.pos, floor: g.floor, range: 2, hold: 1.8, label: "Plant charge", done: () => plant(g) }));
        },
        update(dt) {
          for (const g of gens) g.light.visible = g.planted && !g.gone && Math.sin(n.time.t * (fuse >= 0 ? 18 : 6)) > 0;
          if (fuse < 0) return;
          fuse -= dt;
          api.setObjective(this.text());
          if (fuse <= 0) {
            for (const g of gens) boom(g);
            fuse = -2;
          }
        },
        markers() {
          if (fuse >= 0) return [];
          return gens.filter((g) => !g.planted).map((g) => ({ id: "gen" + g.i, short: "C4", label: "Generator", pos: g.pos, kind: "task" }));
        },
        isDone: () => gens.every((g) => g.gone),
        dispose() {},
      };
      function plant(g) {
        g.planted = !0;
        const left = gens.filter((x) => !x.planted).length;
        api.objectiveDone("charge", gens.length - left, gens.length);
        if (left === 0) {
          fuse = FUSE;
          n.events.emit("mission:loud", {});
          api.warn(`Charges armed — ${FUSE} seconds`, 3);
        } else api.wave(gens.length - left - 1);
      }
      function boom(g) {
        g.gone = !0;
        g.obj.visible = !1;
        g.light.visible = !1;
        try {
          n.fx.explosion(g.pos, 1.6);
          n.fx.debris(g.pos, { count: 16, color: 0x3a3a30, size: 0.1, speed: 10, spread: 1.6 });
        } catch {}
        try {
          n.combat.explode(g.pos, 6.5, 160, "explosive");
        } catch {}
      }
    },

    escape: escapeTask,

    boss(spec) {
      let boss = null;
      let beaten = !1;
      return {
        spec,
        text: () => (boss && boss.beaten && boss.alive ? `The ${boss.title} is out of control` : boss && boss.alive ? `Destroy the ${boss.title}` : "Machine signature incoming"),
        start() {
          boss = SLBosses.spawn(spec.kind, spec.pos, spec);
          api.radio(spec.radio || (boss ? boss.intro : "Something big is coming."), 4.5);
          boss && api.warn(`${boss.title} — ${boss.subtitle}`, 3.4);
        },
        update() {
          if (beaten || !boss || !boss.beaten) return;
          beaten = !0;
          api.setObjective(this.text());
        },
        markers: () => (boss && boss.alive && !boss.beaten ? [{ id: "boss", short: "!!", label: boss.title, pos: boss.pos, kind: "boss" }] : []),
        isDone: () => !!boss && !boss.alive,
        dispose() {},
      };
    },
  };

  function armedCharges(spec) {
    const place = `in the ${spec.unit || "hull"}`;
    const sites = spec.targets.map(([x, z, rot = 0], i) => {
      const y = ground(x, z);
      const mark = beacon(0xffa040);
      const model = SLMissionTypes.chargeModel().group;
      mark.position.set(x, y, z);
      model.position.copy(mark.position);
      model.rotation.y = rot;
      model.visible = !1;
      root.add(mark, model);
      return { i, mark, model, floor: y, pos: V3(x, y + 0.5, z), planted: !1 };
    });
    const open = () => sites.filter((s) => !s.planted);
    function plant(site) {
      site.planted = site.model.visible = !0;
      site.mark.visible = !1;
      const done = sites.length - open().length;
      api.objectiveDone("charge", done, sites.length);
      done < sites.length && api.wave(done - 1);
    }
    return {
      spec,
      text: () => `Plant the charges ${place} (${sites.length - open().length}/${sites.length})`,
      start() {
        api.radio(spec.radio || `Plant every charge ${place}. They stay cold until you light them.`, 4);
      },
      targets: () => open().map((s) => ({ key: "charge" + s.i, pos: s.pos, floor: s.floor, range: 2, hold: ARM_SECONDS, label: "Plant charge", done: () => plant(s) })),
      update() {},
      markers: () => open().map((s) => ({ id: "charge" + s.i, short: "C4", label: "Charge", pos: s.pos, kind: "task" })),
      isDone: () => !open().length,
      dispose() {},
    };
  }

  const clearOfBarrels = (at) => !n.explosives.items.some((b) => b.alive && b.pos.distanceTo(at) < BLAST.barrel);

  function blastSpot() {
    const { pos } = player();
    const goal = api.boatPos();
    const away = Math.atan2(pos.z - goal.z, pos.x - goal.x);
    for (let i = 0; i < BLAST.tries; i++) {
      const angle = away + (Math.random() * 2 - 1) * BLAST.spread;
      const reach = BLAST.near + Math.random() * (BLAST.far - BLAST.near);
      const at = V3(pos.x + Math.cos(angle) * reach, 0, pos.z + Math.sin(angle) * reach);
      if (!n.physics.area.groundAt(at.x, at.z)) continue;
      at.y = ground(at.x, at.z, 30) + 0.3;
      if (clearOfBarrels(at)) return at;
    }
    return null;
  }

  function inView(at) {
    const { pos, eye, yaw } = player();
    const [dx, dz] = [at.x - pos.x, at.z - pos.z];
    const away = Math.hypot(dx, dz);
    const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz;
    return away > AHEAD.near && away < AHEAD.far && ahead > AHEAD.cos * away && n.physics.lineOfSight(eye.clone(), V3(at.x, at.y + AHEAD.top, at.z));
  }

  function fixedBlast(list, seen) {
    const { pos } = player();
    const open = list.map(([x, z]) => V3(x, ground(x, z, 30) + 0.3, z)).filter((at) => dist2(at, pos) > BLAST.apart && clearOfBarrels(at));
    const ahead = seen < AHEAD.times ? open.filter(inView) : [];
    const from = ahead.length ? ahead : open;
    return from.length ? from[Math.floor(Math.random() * from.length)] : null;
  }

  function escapeTask(spec) {
    const [x, z] = spec.pos;
    const at = V3(x, spec.y ?? ground(x, z), z);
    const isConsole = spec.prop === "console";
    const detonator = isConsole ? SLMissionTypes.consoleModel() : SLMissionTypes.detonatorModel();
    const mark = beacon(0xff3a22);
    for (const o of [detonator, mark]) {
      o.position.copy(at);
      o.visible = !1;
      root.add(o);
    }
    if (isConsole) {
      detonator.visible = !0;
      solidify(detonator);
    }
    const { seconds, blasts, lines = [] } = spec;
    const texts = { ...ESCAPE_TEXTS, ...spec.texts };
    const spoken = new Set();
    let left = null;
    let bar = null;
    let blastT = 1;
    let seen = 0;
    const count = () => `${Math.max(0, Math.ceil(left))}s`;
    function light() {
      left = seconds;
      mark.visible = !1;
      bar = makeBar("escape");
      n.level.power?.(!1);
      if (isConsole) detonator.getObjectByName("screens").visible = !1;
      n.input.touch || api.warn(`${texts.lit} — ${seconds} seconds`, 3);
      SLCues.hush();
      if (!spec.litRadio) return;
      api.clearRadio();
      api.radio(spec.litRadio, lines.length ? 2.4 : 4);
    }
    function speak(time, when) {
      lines.forEach((line, i) => {
        if (spoken.has(i) || !(time >= line[when])) return;
        spoken.add(i);
        const secs = SLCues.harbormaster(i, line.text, when === "at" ? at : null);
        api.clearRadio();
        api.radio(line.text, secs * LINGER, "Harbormaster");
      });
    }
    function explode() {
      if (blasts === !1) return;
      const spot = blasts ? fixedBlast(blasts.at, seen) : blastSpot();
      if (spot && blasts && inView(spot)) seen++;
      spot && n.fx.explosion(spot, BLAST.size);
    }
    return {
      spec,
      text: () => (left === null ? texts.goal : `Get to the ${exit().name} — ${count()}`),
      start() {
        detonator.visible = mark.visible = !0;
        api.radio(spec.radio || "Light the fuses, then run.", 4);
      },
      targets: () => (left === null ? [{ key: "detonator", pos: at, range: 1.9, hold: spec.hold || LIGHT_SECONDS, label: texts.hold, holding: (held) => speak(held, "at"), done: light }] : []),
      update(dt) {
        if (left === null) return;
        left -= dt;
        speak(seconds - left, "after");
        if (spec.lean) SLShip.lean = spec.lean * Math.min(1, 1 - left / seconds);
        blastT -= dt;
        if (blastT <= 0) {
          blastT = BLAST.every * (0.85 + Math.random() * 0.3);
          explode();
        }
        bar && bar.set(`${texts.bar} — ${count()}`, left / seconds);
        api.setObjective(this.text());
        left <= 0 && api.fail(spec.failText || "You ran out of time");
      },
      markers: () =>
        left === null
          ? [{ id: "detonator", short: isConsole ? "CH" : "DT", label: isConsole ? "Control house" : "Detonator", pos: at, kind: "task" }]
          : [{ id: "escape", short: "EX", label: exit().label, pos: api.boatPos(), kind: "extract" }],
      isDone() {
        const { pos, alive } = player();
        const goal = api.boatPos();
        return left > 0 && alive && dist2(pos, goal) < n.level.extraction.radius && Math.abs(pos.y - goal.y) < 3.5;
      },
      dispose() {
        if (spec.lean) SLShip.lean = 0;
        SLCues.hush();
        bar && bar.remove();
        bar = null;
      },
    };
  }

  function setCarry(c) {
    carry = c;
    const p = player();
    p && (p.carry = !!c);
  }

  function enforceSidearm() {
    const w = n.weapon;
    try {
      w && w.current === "rifle" && w.switchTo && w.switchTo("pistol");
    } catch {}
  }

  function bind(game, director) {
    n = game;
    api = director;
    root = new n.THREE.Group();
    root.name = "mission-props";
    n.scene.add(root);
    Object.assign(
      makers,
      SLMissionTypes.create({
        n,
        api,
        root,
        ground,
        player,
        dist2,
        beacon,
        makeBar,
        failed: () => failed,
        addCollider,
        removeCollider,
      }),
    );
    n.events.on("explosion", (e) => {
      if (!e || !e.pos) return;
      const hit = new Set([task, ...background()]);
      for (const t of hit) t && t.onExplosion && t.onExplosion(e);
    });
  }

  function addCollider(min, max, opts) {
    try {
      const c = n.physics.addBox(min, max, opts);
      c && colliders.push(c);
      return c;
    } catch {
      return null;
    }
  }

  function removeCollider(c) {
    const i = colliders.indexOf(c);
    if (i < 0) return;
    colliders.splice(i, 1);
    try {
      n.physics.removeBox(c);
    } catch {}
  }

  function clearProps() {
    for (const c of colliders)
      try {
        n.physics.removeBox(c);
      } catch {}
    colliders = [];
    if (!root) return;
    for (let i = root.children.length - 1; i >= 0; i--) {
      const c = root.children[i];
      root.remove(c);
      c.traverse((m) => {
        m.isMesh && m.geometry && !m.geometry.userData?.shared && m.geometry.dispose && m.geometry.dispose();
      });
    }
  }

  function reset(specs, holdout) {
    for (const t of tasks) t && t.dispose && t.dispose();
    clearProps();
    try {
      SLBosses.clear();
    } catch {}
    setCarry(null);
    tasks = [];
    index = -1;
    task = null;
    finished = !1;
    failed = !1;
    waiting = null;
    hold = { key: null, t: 0 };
    prompt = null;
    if (holdout) return;
    const list = specs && specs.length ? specs : [{ type: "relays" }];
    tasks = list.map((s) => (makers[s.type] ? makers[s.type](s) : null)).filter(Boolean);
  }

  function begin() {
    if (!tasks.length || index >= 0) return;
    const radio = api.radio;
    api.radio = () => {};
    try {
      next();
    } finally {
      api.radio = radio;
    }
  }

  function next() {
    task && n.events.emit("mission:task", { type: task.spec.type, index });
    task && task.dispose && task.spec.type !== "relays" && task.spec.type !== "hostage" && task.dispose();
    index++;
    task = tasks[index] || null;
    hold = { key: null, t: 0 };
    if (!task) {
      const esc = pendingEscort();
      if (esc) {
        waiting = esc;
        for (const other of background()) other.release && other.spec.shelter && other.release();
        api.setRelaysActive(!1);
        api.setObjective(esc.text());
        api.refreshMarkers();
        return;
      }
      finished = !0;
      api.finish();
      return;
    }
    task.spec.type !== "relays" && api.setRelaysActive(!1);
    index > 0 && n.events.emit("mission:next", { type: task.spec.type, index });
    task.start && task.start();
    api.setObjective(task.text());
    api.refreshMarkers();
  }

  function relaysDone() {
    if (task && task.spec.type === "relays") next();
    else if (!tasks.length) api.finish();
  }

  function update(dt) {
    prompt = null;
    if (waiting && !finished && !failed) {
      if (!pendingEscort()) {
        waiting = null;
        finished = !0;
        api.finish();
      } else api.setObjective(waiting.text());
      return;
    }
    if (!task || finished || failed) return;
    task.update && task.update(dt);
    const p = player();
    const targets = (task.targets && task.targets()) || [];
    let best = null;
    let bd = 1e9;
    if (p && p.alive)
      for (const t of targets) {
        const d = dist2(p.pos, t.pos);
        if (d <= t.range && Math.abs(p.pos.y - (t.floor ?? t.pos.y)) < 2.6 && d < bd) ((best = t), (bd = d));
      }
    if (best) {
      if (hold.key !== best.key) hold = { key: best.key, t: 0 };
      if (n.input.down("interact")) {
        hold.t += dt / best.hold;
        best.holding && best.holding(hold.t * best.hold);
        if (hold.t >= 1) {
          hold = { key: null, t: 0 };
          best.done();
          api.setObjective(task.text());
          api.refreshMarkers();
        }
      } else hold.t = Math.max(0, hold.t - dt * 2);
      prompt = [best.label, hold.t];
    } else hold = { key: null, t: 0 };
    if (task.isDone && task.isDone()) next();
    markT -= dt;
    if (markT <= 0) {
      markT = 0.25;
      api.refreshMarkers();
    }
  }
  let markT = 0;

  function background() {
    return tasks.filter((t, i) => i < index && t.escorting && t.escorting());
  }

  function markers() {
    const out = [];
    task && !finished && task.markers && out.push(...task.markers());
    for (const t of background()) out.push(...t.markers());
    return out;
  }

  function lateUpdate(dt) {
    for (const t of background()) t.update(dt);
  }

  function pendingEscort() {
    for (let i = 0; i < index && i < tasks.length; i++) if (tasks[i].escorting && tasks[i].escorting()) return tasks[i];
    return null;
  }

  function someoneSeeking() {
    for (let i = 0; i < index && i < tasks.length; i++) if (tasks[i].seeking && tasks[i].seeking()) return !0;
    return !1;
  }

  return {
    bind,
    reset,
    begin,
    relaysDone,
    update(dt) {
      update(dt);
      lateUpdate(dt);
    },
    markers,
    get prompt() {
      return prompt;
    },
    get active() {
      return !!task && !finished;
    },
    get text() {
      return task && !finished ? task.text() : null;
    },
    get carrying() {
      return !!carry;
    },
    get escortPending() {
      return !!pendingEscort();
    },
    get escortHealth() {
      const escort = pendingEscort();
      return escort ? escort.health() : null;
    },
    get finished() {
      return finished;
    },
    markFailed() {
      failed = !0;
    },
    progress() {
      const done = finished ? tasks.length : Math.max(0, index);
      return { relays: done, total: tasks.length };
    },
    get current() {
      return task;
    },
    debugSkip() {
      task && !finished && !failed && next();
    },
    get taskType() {
      return task ? task.spec.type : null;
    },
  };
})();
