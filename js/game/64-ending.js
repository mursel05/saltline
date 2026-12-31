const SLEnding = (() => {
  const CREW = ["Mara", "Ilya", "Edda", "Noor"];
  const EDGE = Kn.quayX;
  const LINE = EDGE - 1.7;
  const PLACES = {
    Mara: { x: LINE, z: 15.4, turn: 0.3, arms: [-0.12, -0.12], elbows: [-1.5, -1.5] },
    Ilya: { x: LINE - 0.35, z: 17.4, turn: 0.42, arms: [0.1, -0.05], elbows: [-0.3, -0.3] },
    Edda: { x: LINE + 0.1, z: 19.3, turn: 0.26, arms: [0.06, -0.5], elbows: [-0.35, -1.7] },
    Noor: { x: LINE - 0.1, z: 21.5, turn: 0.34, arms: [0.12, 0.12], elbows: [-0.4, -0.4] },
  };
  const FAR = { x: EDGE + 128, z: 262, turn: 0.75 };
  const CONCRETE = [0.62, 0.62, 0.6];
  const DARK = [0.05, 0.055, 0.065];

  function quay(n, parts) {
    const concrete = po(n, "concrete");
    const white = po(n, "paint_white");
    const steel = po(n, "steel_dark");
    parts.add(concrete, Pe(EDGE - 14, -0.6, 4, EDGE - 0.7, 0.03, 40), CONCRETE);
    parts.add(concrete, Pe(EDGE - 0.7, -2.4, 4, EDGE, 0.16, 40), [0.5, 0.5, 0.49]);
    parts.add(white, Pe(EDGE - 0.16, 0.155, 4, EDGE + 0.01, 0.175, 40), [0.75, 0.55, 0.1]);
    for (let z = 7; z < 40; z += 6) parts.add(steel, Pt(0.32, 0.32, 1.5, "y", EDGE + 0.22, -0.9, z, 14), [0.12, 0.12, 0.12]);
  }

  function shed(n, parts) {
    const wall = po(n, "paint_white");
    const steel = po(n, "steel_dark");
    const [x, from, until, high] = [EDGE - 9, 13.5, 31, 4.6];
    parts.add(wall, Pe(x - 0.3, 0, from, x, high, until), [0.3, 0.38, 0.4]);
    for (let z = from + 0.2; z < until; z += 0.42) parts.add(wall, Pe(x, 0.35, z, x + 0.05, high, z + 0.2), [0.34, 0.43, 0.45]);
    parts.add(wall, Pe(x, 0, from, x + 0.08, 0.35, until), CONCRETE);
    parts.add(steel, Pe(x - 0.6, high, from - 0.3, x + 0.7, high + 0.16, until + 0.3), [0.2, 0.2, 0.21]);
    parts.add(wall, Pe(x + 0.02, 0, 17, x + 0.12, 3.3, 20.6), [0.52, 0.47, 0.36]);
    for (let y = 0.3; y < 3.3; y += 0.3) parts.add(wall, Pe(x + 0.12, y, 17, x + 0.15, y + 0.05, 20.6), [0.4, 0.36, 0.28]);
    parts.add(wall, Pe(x + 0.02, 0, 24, x + 0.1, 2.2, 25), [0.2, 0.26, 0.28]);
  }

  function lampPost(n, parts) {
    const steel = po(n, "steel_dark");
    const [x, z] = [EDGE - 5.2, 27.4];
    parts.add(steel, Pt(0.07, 0.1, 5.6, "y", x, 2.8, z, 12), [0.3, 0.31, 0.32]);
    parts.add(steel, Pt(0.17, 0.2, 0.4, "y", x, 0.2, z, 12), [0.3, 0.31, 0.32]);
    parts.add(steel, dt([x, 5.55, z], [x + 1.3, 5.75, z], 0.045, 8), [0.3, 0.31, 0.32]);
    parts.add(steel, Pe(x + 0.95, 5.7, z - 0.14, x + 1.6, 5.82, z + 0.14), [0.3, 0.31, 0.32]);
    parts.add(n.mats.emissive(0xffc98a, 2.4), Pe(x + 1, 5.66, z - 0.1, x + 1.55, 5.7, z + 0.1));
  }

  function farBoat(n) {
    const parts = new ho();
    const paint = po(n, "paint_white");
    const hull = ot(26, 3.4, 6, 12, 1, 2);
    const { position } = hull.attributes;
    for (let i = 0; i < position.count; i++) {
      const bow = Math.max(0, (position.getX(i) - 5) / 8);
      position.setZ(i, position.getZ(i) * (1 - 0.92 * bow * bow) * (position.getY(i) < 0 ? 0.7 : 1));
      position.getY(i) > 0 && position.setY(i, position.getY(i) + 1.5 * bow * bow);
    }
    hull.computeVertexNormals();
    parts.add(paint, hull, DARK);
    parts.add(paint, Pe(-9.5, 1.7, -2.1, -3.5, 4.4, 2.1), DARK);
    parts.add(paint, Pe(-8.8, 4.4, -1.7, -4.4, 6.7, 1.7), DARK);
    parts.add(paint, Pt(0.26, 0.34, 6, "y", -7.4, 9.5, 0, 6), DARK);
    parts.add(paint, Pe(-7.6, 10.6, -1.5, -7.2, 10.9, 1.5), DARK);
    parts.add(paint, Pe(1, 1.7, -1.6, 6, 2.6, 1.6), DARK);
    const boat = parts.build({ cast: !1, recv: !1 });
    boat.name = "far-boat";
    boat.position.set(FAR.x, 0, FAR.z);
    boat.rotation.y = FAR.turn;
    return boat;
  }

  function person(n, name) {
    const { x, z, turn, arms, elbows } = PLACES[name];
    const one = SLPeople.build(n.THREE, name, { far: !0 });
    one.name = name;
    one.position.set(x, 0.03, z);
    one.rotation.y = Math.PI / 2 + turn;
    one.userData.arms.forEach((arm, i) => {
      arm.rotation.x = arms[i];
      arm.rotation.z = (i ? 1 : -1) * 0.07;
      arm.children.find((o) => o.isGroup).rotation.x = elbows[i];
    });
    return one;
  }

  function build(n) {
    const set = new n.THREE.Group();
    set.name = "quay";
    set.visible = !1;
    const parts = new ho();
    quay(n, parts);
    shed(n, parts);
    lampPost(n, parts);
    set.add(parts.build(), farBoat(n), ...CREW.map((name) => person(n, name)));
    for (const z of [13.6, 25.2]) {
      const bollard = n.props.build("bollard_mooring", { seed: 30 + z });
      bollard.position.set(EDGE - 0.95, 0.03, z);
      set.add(bollard);
    }
    n.scene.add(set);
    return set;
  }

  function free(set) {
    const own = new Set();
    for (const name of CREW) set.getObjectByName(name).traverse((o) => o.isMesh && own.add(o.material));
    for (const material of own) material.dispose();
  }

  return { build, free, CREW, EDGE, LINE, FAR };
})();

SLScenes.register(
  "last-signal",
  (() => {
    const SECONDS = 20.5;
    const CUT = { black: 11, day: 11.7, open: 0.6 };
    const SEA = { from: -73, until: -104, z: 12.5, fov: 46, near: 31, look: [0, 7.5, 1], down: [2, 4, -5] };
    const BOAT_EYE = new K(0.12, 1.7, -2.5);
    const STERN = 4;
    const WEST = -Math.PI / 2;
    const FLICKER = [0.12, 0.3, 0.38, 0.72, 0.95, 1.02, 1.2, 1.5];
    const BLASTS = [
      { at: 1.7, x: -2, y: 1.5, z: 23, size: 2.4 },
      { at: 2.05, x: 1, y: 3, z: 24, size: 4 },
      { at: 2.3, x: 4, y: 4, z: 26, size: 3.4 },
      { at: 2.75, x: 0, y: 5, z: 22, size: 4 },
      { at: 3.2, x: 3, y: 2, z: 25, size: 2.6 },
      { at: 3.6, x: 8, y: 4, z: 6, size: 6 },
      { at: 3.9, x: -20, y: 1.5, z: -4, size: 5 },
      { at: 4.2, x: 22, y: 6, z: -4, size: 7.5 },
      { at: 4.45, x: -12, y: 4, z: -32, size: 6 },
      { at: 4.7, x: -28, y: 1.5, z: 10, size: 5 },
      { at: 4.95, x: 33, y: 3, z: 20, size: 6.5 },
      { at: 5.2, x: -9, y: 3, z: 25, size: 6 },
      { at: 5.45, x: -13, y: 3, z: -14, size: 6 },
      { at: 5.7, x: 28, y: 11, z: -32, size: 7 },
      { at: 5.95, x: 21.5, y: 12, z: -31, size: 8 },
      { at: 6.3, x: -26, y: 4, z: -30, size: 6 },
      { at: 6.6, x: 43, y: 4, z: 2, size: 7 },
      { at: 6.9, x: -29, y: 2, z: -2, size: 6 },
      { at: 7.2, x: 14, y: 7, z: -1, size: 8.5 },
      { at: 7.6, x: 4, y: 5, z: -32, size: 7 },
      { at: 7.95, x: 2, y: 4, z: 22, size: 7 },
      { at: 8.3, x: 24, y: 10, z: -26, size: 8 },
      { at: 8.7, x: 16, y: 8, z: 2, size: 7.5 },
      { at: 9.2, x: 21.5, y: 14, z: -31, size: 7 },
    ];
    const SINK = { from: 5, until: 10.9, depth: 38, drop: 2.4, dip: 0.07, list: 0.05 };
    const GROANS = [4.8, 6.3, 7.6, 9];
    const COAST = { every: 0.05, until: 10.9, count: 3, life: 2.8, rise: 0.4, alpha: 0.55, color: [0.72, 0.77, 0.82] };
    const MAST_OUT = 2.05;
    const DARK = { from: 2.6, until: 4.1, share: 0.62 };
    const WASH = { every: 0.07, count: 1, life: 2.6, rise: 0, alpha: 0.3, color: [0.4, 0.45, 0.5] };
    const DAWN = { exposure: 1, sun: 1, saturation: 1, tint: [1.04, 0.98, 0.96] };
    const WALK = { from: 10.6, until: 23.6, out: 1.25, ahead: 3.1, height: 1.62 };
    const TURN = { from: 17.2, until: 18.8 };
    const FOV = { crew: 44, far: 24 };
    const CLOCK = "05:42";

    const eye = new K();
    const look = new K();
    const to = new K();
    const stern = new K();
    let before = null;
    let engine = null;
    let clock = 0;
    let washed = 0;
    let day = !1;
    let sunk = [];
    let closed = !1;

    const part = (from, until, time) => Math.min(1, Math.max(0, (time - from) / (until - from)));
    const ease = (k) => k * k * (3 - 2 * k);
    const mix = (a, b, k) => a + (b - a) * k;
    const passed = (at, time) => clock < at && time >= at;

    function lampsOf(root) {
      const found = [];
      root.traverse((lamp) => lamp.isPointLight && found.push({ lamp, home: lamp.parent, power: lamp.intensity }));
      return found;
    }

    function park(scene, away) {
      for (const { lamp, home, power } of before.lamps) {
        (away ? scene : home).add(lamp);
        lamp.intensity = away ? 0 : power;
      }
    }

    function show(game, atPort) {
      const { backdrop, level, explosives } = game;
      const { boat, skyline, lamps, gulls } = backdrop;
      const shown = atPort ? [skyline, lamps, gulls] : [boat];
      for (const o of backdrop.root.children) o.visible = shown.includes(o);
      backdrop.root.visible = !0;
      level.root.visible = explosives.root.visible = !atPort;
      park(game.scene, atPort);
      game.scene.getObjectByName("quay").visible = atPort;
      game.events.emit("shadows:stale", {});
    }

    function flicker(level, time) {
      const beat = FLICKER.filter((at) => at <= time).length;
      level.mast.set(time < MAST_OUT && beat % 2 === 1 ? 1 : 0);
    }

    function sail({ backdrop, camera, fx, physics }, time) {
      const { boat } = backdrop;
      const k = time / CUT.black;
      const x = mix(SEA.from, SEA.until, 0.65 * k + 0.35 * k * k);
      boat.position.x = x;
      boat.position.z = SEA.z;
      boat.rotation.y = -Math.PI / 2 + WEST;
      for (; washed < time; washed += WASH.every) {
        stern.set(x + STERN, physics.area.seaY, SEA.z + (Math.random() - 0.5));
        fx.splash(stern, 0.9);
        fx.smoke(stern, { ...WASH, size: 1.1 });
      }
      engine.setPos(stern);
      camera.position.copy(BOAT_EYE).applyAxisAngle(to.set(0, 1, 0), WEST).add(boat.position);
      const closer = ease(part(3, CUT.black, time));
      camera.lookAt(look.set(...SEA.look.map((v, i) => mix(v, SEA.down[i], closer))));
      SLScenes.setFov(mix(SEA.fov, SEA.near, closer));
    }

    function closeSea({ ground, physics }) {
      closed = !0;
      ground.setArea("island", { seaY: physics.area.seaY });
    }

    function sink(time) {
      const k = part(SINK.from, SINK.until, time);
      const tip = ease(k);
      for (const { object } of sunk) {
        object.position.y = -SINK.depth * k ** SINK.drop;
        object.rotation.set(SINK.list * tip, 0, SINK.dip * tip);
        object.updateMatrixWorld(!0);
      }
    }

    function churn({ fx, physics }, time) {
      const { rx, rz, walk } = SLFulmar.ISLE;
      for (let at = Math.ceil(clock / COAST.every) * COAST.every; at < Math.min(time, COAST.until); at += COAST.every) {
        const angle = Math.random() * Math.PI * 2;
        const inward = walk * (1 - 0.5 * part(SINK.from, SINK.until, at) * Math.random());
        stern.set(Math.cos(angle) * rx * inward, physics.area.seaY, Math.sin(angle) * rz * inward);
        fx.splash(stern, 4 + Math.random() * 3);
        fx.smoke(stern, { ...COAST, size: 4 + Math.random() * 4 });
      }
    }

    function night(game, time) {
      const { level, render, fx, audio, physics } = game;
      sail(game, time);
      flicker(level, time);
      for (const { at, x, y, z, size } of BLASTS) {
        if (!passed(at, time)) continue;
        to.set(x, y, z).applyMatrix4(level.root.matrixWorld);
        to.y = Math.max(to.y, physics.area.seaY);
        fx.explosion(to, size, { silent: !0 });
        audio.play("explosion_big", { pos: to.toArray(), gain: 1, ref: 45 });
      }
      for (const at of GROANS) passed(at, time) && audio.play("container_bang", { pos: [0, 0, 0], gain: 1, pitch: 0.4, ref: 45 });
      if (time > SINK.from) {
        closed || closeSea(game);
        sink(time);
        churn(game, time);
      }
      render.exposure = before.exposure * mix(1, DARK.share, ease(part(DARK.from, DARK.until, time)));
    }

    function morning(game) {
      const { render, ground, fx } = game;
      const { atmos } = SLOperations.byId["last-signal"];
      day = !0;
      fx.clear();
      engine.setGain(0);
      ground.setArea("yard", YARD_SHAPE);
      show(game, !0);
      render.exposure = (before.exposure / atmos.exposure) * DAWN.exposure;
      render.sun.intensity = (before.sun / atmos.sun) * DAWN.sun;
      render.post.tint = DAWN.tint;
      render.post.saturation = DAWN.saturation;
      render.adaptAtOnce();
    }

    function pass({ camera }, time) {
      const { EDGE, LINE, FAR } = SLEnding;
      const walked = part(CUT.day, TURN.until, time);
      const z = mix(WALK.from, WALK.until, walked);
      const turn = ease(part(TURN.from, TURN.until, time));
      eye.set(EDGE + WALK.out + turn * 0.6, WALK.height, z);
      look.set(LINE - 0.4, 1.5, z + WALK.ahead).sub(eye).normalize();
      to.set(FAR.x, 3.5, FAR.z).sub(eye).normalize();
      const yaw = mix(Math.atan2(look.x, look.z), Math.atan2(to.x, to.z), turn);
      const rise = mix(look.y, to.y, turn);
      camera.position.copy(eye);
      camera.lookAt(look.set(Math.sin(yaw), rise, Math.cos(yaw)).add(eye));
      SLScenes.setFov(mix(FOV.crew, FOV.far, ease(part(TURN.from + 0.5, SECONDS, time))));
    }

    return {
      seconds: SECONDS,
      build: SLEnding.build,
      free: SLEnding.free,
      start(game) {
        const { render, backdrop, level, explosives } = game;
        const { boat } = backdrop;
        const { post } = render;
        clock = washed = 0;
        day = closed = !1;
        sunk = [level.root, explosives.root, game.scene.getObjectByName("bosses")]
          .filter(Boolean)
          .map((object) => ({ object, position: object.position.clone(), rotation: object.rotation.clone() }));
        before = {
          exposure: render.exposure,
          sun: render.sun.intensity,
          tint: post.tint,
          saturation: post.saturation,
          mast: level.mast.share,
          lamps: lampsOf(level.root),
          position: boat.position.clone(),
          rotation: boat.rotation.clone(),
          shown: [backdrop.root, ...backdrop.root.children, level.root, explosives.root, boat.getObjectByName("mooring"), level.root.getObjectByName("moored-boat")].map((o) => [o, o.visible]),
        };
        engine = game.audio.loop("relay_hum", { pos: boat.position, gain: 0.8, pitch: 1.2, ref: 6 });
        boat.getObjectByName("mooring").visible = !1;
        level.root.getObjectByName("moored-boat").visible = !1;
        show(game, !1);
        SLScenes.setFov(SEA.fov);
      },
      frame(game, t) {
        const time = t * SECONDS;
        const { post } = game.render;
        if (time < CUT.black) night(game, time);
        else day || morning(game);
        SLScenes.caption(time >= CUT.black && time < CUT.day ? CLOCK : "");
        if (time >= CUT.black) {
          post.fade = Math.max(post.fade, 1 - ease(part(CUT.day, CUT.day + CUT.open, time)));
          pass(game, time);
        }
        clock = time;
      },
      end(game) {
        const { render, backdrop, level, ground, fx, scene, events } = game;
        const { boat } = backdrop;
        engine && engine.stop(0.3);
        engine = null;
        fx.clear();
        render.exposure = before.exposure;
        render.sun.intensity = before.sun;
        Object.assign(render.post, { tint: before.tint, saturation: before.saturation });
        level.mast.set(before.mast);
        for (const { object, position, rotation } of sunk) {
          object.position.copy(position);
          object.rotation.copy(rotation);
          object.updateMatrixWorld(!0);
        }
        park(scene, !1);
        boat.position.copy(before.position);
        boat.rotation.copy(before.rotation);
        for (const [o, visible] of before.shown) o.visible = visible;
        scene.getObjectByName("quay").visible = !1;
        ground.setArea("island", SLFulmar.shape);
        day && render.adaptAtOnce();
        events.emit("shadows:stale", {});
      },
    };
  })(),
);
