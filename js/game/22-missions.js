var SLMissions = (() => {
  const ESCORT = {
    shot: { hound: 4, gull: 6 },
    nearMiss: 1.1,
    range: 40,
    maxPerSecond: 10,
    regenDelay: 4,
    regenRate: 25,
  };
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
        hurtT: 0,
        safeT: 0,
        allowance: 0,
        bar: null,
        waitSaid: !1,
      };
      const boat = api.boatPos();
      return {
        spec,
        text: () =>
          st.state === "bound"
            ? `Free ${name}`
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
          if (st.state !== "follow") return;
          follow(dt);
          st.allowance = Math.min(ESCORT.maxPerSecond * toughness(), st.allowance + ESCORT.maxPerSecond * toughness() * dt);
          recover(dt);
          call(dt);
          st.bar && st.bar.set(`${name.toUpperCase()}`, st.hp / 100);
          if (dist2(st.pos, boat) < 4.6) board();
        },
        markers() {
          if (st.state === "bound") return [{ id: "hostage", short: "H", label: name, pos: st.pos, kind: "hostage" }];
          if (st.state === "follow")
            return [
              { id: "hostage", short: "H", label: name, pos: st.pos, kind: "hostage" },
              { id: "h-boat", short: "EX", label: exit().label, pos: boat, kind: "extract" },
            ];
          return [];
        },
        isDone: () => st.state !== "bound",
        escorting: () => st.state === "follow",
        onExplosion(e) {
          if (st.state !== "follow") return;
          const d = st.pos.distanceTo(e.pos);
          const r = (e.size || 1) * 3.2;
          d < r && hurt(55 * (1 - d / r));
        },
        onEnemyFire: shotAt,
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
        api.message(`${name} freed — they will follow you. Keep them out of the line of fire.`, 3.4);
        api.radio(spec.freed || `${name}: "Thank god. Get me out of here."`, 3.2);
        api.objectiveDone("hostage-free", 1, 2);
        api.wave(0);
      }
      function board() {
        st.state = "aboard";
        model.visible = !1;
        st.bar && (st.bar.remove(), (st.bar = null));
        api.objectiveDone("hostage", 2, 2);
        api.radio(`${name} is aboard. Good work.`, 3);
      }
      function hurt(v) {
        if (st.state !== "follow" || failed) return;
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
        if (st.safeT > ESCORT.regenDelay && st.hp < 100) st.hp = Math.min(100, st.hp + ESCORT.regenRate * dt);
      }
      function shotAt({ enemy, pos, dir, type }) {
        if (st.state !== "follow" || !ESCORT.shot[type] || (enemy && enemy.isBoss)) return;
        const chest = V3(st.pos.x, st.pos.y + 1, st.pos.z);
        const reach = chest.clone().sub(pos);
        const along = reach.dot(dir);
        if (along < 0 || along > ESCORT.range) return;
        if (reach.addScaledVector(dir, -along).length() > ESCORT.nearMiss) return;
        if (!n.physics.lineOfSight(pos, chest)) return;
        const dmg = Math.min(ESCORT.shot[type] * toughness(), st.allowance);
        st.allowance -= dmg;
        dmg > 0 && hurt(dmg);
      }
      function toughness() {
        return api.hostageDamageMul ? api.hostageDamageMul() : 1;
      }
      function follow(dt) {
        const p = player();
        if (!p) return;
        if (dist2(p.pos, st.lastCrumb) > 0.7) {
          if (p.pos.y - ground(p.pos.x, p.pos.z, 0.8) > 1.1) {
            st.climbSaid || ((st.climbSaid = !0), api.message(`${name} can't climb — stay on the ground`, 3));
          } else {
            st.climbSaid = !1;
            st.trail.push(p.pos.clone());
            st.lastCrumb.copy(p.pos);
            st.trail.length > 400 && st.trail.shift();
          }
        }
        const dp = dist2(st.pos, p.pos);
        if (dp > 22) {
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
        let target = st.trail[0];
        const want = dp > 2.4 ? Math.min(5.2, 2 + dp * 0.45) : 0;
        st.speed += (want - st.speed) * Math.min(1, dt * 6);
        if (!target || st.speed < 0.05) return;
        const dx = target.x - st.pos.x;
        const dz = target.z - st.pos.z;
        const L = Math.hypot(dx, dz) || 1;
        const step = Math.min(L, st.speed * dt);
        st.pos.x += (dx / L) * step;
        st.pos.z += (dz / L) * step;
        st.pos.y += (ground(st.pos.x, st.pos.z, st.pos.y + 1.2) - st.pos.y) * Math.min(1, dt * 10);
        const yaw = Math.atan2(dx, dz);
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
        if (st.state !== "follow") return;
        st.walk += dt * st.speed * 2.2;
        const s = Math.min(1, st.speed / 3);
        u.legs.forEach((l, i) => {
          const ph = Math.sin(st.walk + i * Math.PI);
          l.rotation.x = ph * 0.6 * s;
          l.userData.knee.rotation.x = Math.max(0, -ph) * 0.9 * s;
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
      const awaitingEscort = () => !!spec.afterEscort && !!pendingEscort();
      return {
        spec,
        text: () =>
          awaitingEscort()
            ? spec.afterEscort
            : started
              ? `${spec.holdText || "Hold the uplink"} — ${Math.ceil(secs - t)}s`
              : spec.reachText || "Reach the uplink terminal",
        start() {
          api.radio(spec.radio || "Get to the uplink and hold the zone while the kill code uploads.", 4);
        },
        update(dt) {
          spec.afterEscort && !started && api.setObjective(this.text());
          if (awaitingEscort()) return;
          const p = player();
          const inside = p && p.alive && dist2(p.pos, center) < radius && Math.abs(p.pos.y - y) < 3;
          if (inside && !started) {
            started = !0;
            bar = makeBar("uplink");
            api.message(spec.startMsg || "Upload started — stay inside the ring", 2.5);
          }
          if (!started) return;
          inside ? (t += dt) : (t = Math.max(0, t - dt * 0.35));
          zone.material.opacity = inside ? 0.85 : 0.35 + 0.25 * Math.sin(n.time.t * 6);
          bar && bar.set(inside ? spec.barText || "UPLOADING" : spec.pausedText || "UPLINK PAUSED — RETURN TO ZONE", t / secs);
          waveT -= dt;
          if (waveT <= 0) {
            waveT = spec.waveEvery || 14;
            api.wave(waveI++);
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

    boss(spec) {
      let boss = null;
      return {
        spec,
        text: () => (boss && boss.alive ? `Destroy the ${boss.title}` : "Machine signature incoming"),
        start() {
          boss = SLBosses.spawn(spec.kind, spec.pos, spec);
          api.radio(spec.radio || (boss ? boss.intro : "Something big is coming."), 4.5);
          boss && api.warn(`${boss.title} — ${boss.subtitle}`, 3.4);
        },
        update() {},
        markers: () => (boss && boss.alive ? [{ id: "boss", short: "!!", label: boss.title, pos: boss.pos, kind: "boss" }] : []),
        isDone: () => !!boss && !boss.alive,
        dispose() {},
      };
    },
  };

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
    n.events.on("enemy:fire", (e) => {
      for (const t of new Set([task, ...background()])) t && t.onEnemyFire && t.onEnemyFire(e);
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
    return tasks.find((t, i) => i < index && t.escorting && t.escorting()) || null;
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
