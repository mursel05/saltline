const SLScenes = (() => {
  const SKIP_AFTER = 1.5;
  const FADE_IN = 0.6;
  const FADE_OUT = 0.9;
  const RIGHT = 2;
  const SYSTEM_KEY = /^(Alt|AltGraph|Shift|Control|Meta|Fn|CapsLock|NumLock|ScrollLock|ContextMenu|PrintScreen|F\d+|(Audio|Media|Launch|Browser|Brightness)\w*)$/;

  const scenes = new Map();
  let n = null;
  let cover = null;
  let hint = null;
  let words = null;
  let playing = null;
  let staged = null;

  function init(game) {
    n = game;
    cover = document.createElement("div");
    cover.className = "sl-scene";
    cover.hidden = !0;
    hint = document.createElement("p");
    words = document.createElement("p");
    words.className = "sl-scene-text";
    cover.append(hint, words);
    document.getElementById("ui").append(cover);
    for (const type of ["click", "contextmenu"]) cover.addEventListener(type, consumeAndSkip);
    cover.addEventListener("touchend", consumeAndSkip, { passive: !1 });
    cover.addEventListener("auxclick", (ev) => (ev.button === RIGHT ? consume(ev) : consumeAndSkip(ev)));
    addEventListener("keydown", onKey, !0);
  }

  function onKey(ev) {
    if (!playing || ev.ctrlKey || ev.altKey || ev.metaKey || SYSTEM_KEY.test(ev.key)) return;
    consume(ev);
    ev.repeat || skip();
  }

  function consume(ev) {
    ev.stopPropagation();
    ev.preventDefault();
  }

  function consumeAndSkip(ev) {
    consume(ev);
    skip();
  }

  function play(id, onDone) {
    stop();
    const { camera, render, weapon, input } = n;
    if (setOf(id) && !(isStaged(id) && staged.set)) {
      render.post.fade = 1;
      return onDone();
    }
    playing = {
      id,
      scene: scenes.get(id),
      onDone,
      time: 0,
      view: { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov },
    };
    weapon.setVisible(!1);
    Object.assign(render.post, { damage: 0, lowHealth: 0, ads: 0, fade: 1 });
    hint.textContent = input.touch ? "Tap to skip" : "Press any key to skip";
    hint.hidden = !0;
    cover.hidden = !1;
    attempt(() => {
      playing.scene.start(n);
      playing.scene.frame(n, 0);
    });
  }

  function attempt(step) {
    try {
      step();
    } catch (e) {
      console.error(`[scenes] "${playing.id}" failed`, e);
      finish();
    }
  }

  function update(dt) {
    if (!playing) return;
    if (n.input.padPress && skip()) return;
    const { seconds } = playing.scene;
    playing.time += dt;
    hint.hidden = !canSkip();
    if (playing.time >= seconds) return finish();
    const { time, scene } = playing;
    n.render.post.fade = Math.max(0, 1 - time / FADE_IN, 1 - (seconds - time) / FADE_OUT);
    attempt(() => scene.frame(n, time / seconds));
  }

  function stop() {
    if (!playing) return;
    const { id, scene, view } = playing;
    playing = null;
    cover.hidden = !0;
    caption("");
    try {
      scene.end(n);
    } catch (e) {
      console.error(`[scenes] "${id}" did not end cleanly`, e);
    }
    n.camera.position.copy(view.position);
    n.camera.quaternion.copy(view.quaternion);
    setFov(view.fov);
    n.weapon.setVisible(!0);
  }

  function finish() {
    const { onDone } = playing;
    stop();
    n.render.post.fade = 1;
    onDone();
  }

  const canSkip = () => playing.time >= (playing.scene.skipAfter ?? SKIP_AFTER);

  function caption(text) {
    words.textContent === text || (words.textContent = text);
  }

  const setOf = (id) => (scenes.get(id)?.build ? id : null);
  const isStaged = (id) => (staged && staged.id) === setOf(id);

  function unstage() {
    if (!staged) return;
    stop();
    if (staged.set) {
      scenes.get(staged.id).free?.(staged.set);
      SLAreas.dispose(staged.set);
    }
    staged = null;
  }

  function stage(id) {
    if (isStaged(id)) return;
    unstage();
    if (!setOf(id)) return;
    staged = { id, set: null };
    try {
      staged.set = scenes.get(id).build(n);
    } catch (e) {
      console.error(`[scenes] the set of "${id}" failed`, e);
    }
  }

  function skip() {
    if (!playing || !canSkip()) return !1;
    finish();
    return !0;
  }

  function setFov(fov) {
    n.camera.fov = fov;
    n.camera.updateProjectionMatrix();
  }

  return {
    init,
    register: (id, scene) => scenes.set(id, scene),
    play,
    update,
    skip,
    stop,
    setFov,
    caption,
    stage,
    unstage,
    isStaged,
    get active() {
      return playing && playing.id;
    },
  };
})();

SLScenes.register(
  "departure",
  (() => {
    const DISTANCE = 45;
    const SWING = { from: 4, over: 34, width: 8 };
    const FOV = 62;
    const EYE = new K(0.12, 1.72, 0.55);
    const LOOK = new K(-1.1, 1.75, -14);
    const STERN = 4;
    const WASH_EVERY = 0.35;
    const FOAM = { count: 2, life: 3.2, rise: 0, alpha: 0.32, color: [0.62, 0.68, 0.72] };
    const UP = new K(0, 1, 0);

    const eye = new K();
    const look = new K();
    const stern = new K();
    let berth = null;
    let engine = null;
    let washed = 0;

    const mooring = ({ backdrop }) => backdrop.boat.getObjectByName("mooring");

    function sternAt(travelled) {
      const k = Math.min(1, Math.max(0, (travelled - SWING.from) / SWING.over));
      stern.set(berth.position.x + SWING.width * k * k * (3 - 2 * k), berth.position.y, berth.position.z - STERN + travelled);
      return Math.atan((SWING.width * 6 * k * (1 - k)) / SWING.over);
    }

    function churn({ fx, physics }, travelled, speed) {
      for (; washed < travelled; washed += WASH_EVERY) {
        sternAt(washed);
        stern.x += (Math.random() < 0.5 ? -1 : 1) * (0.36 + Math.random() * 0.25);
        stern.y = physics.area.seaY;
        fx.splash(stern, 0.5 + 0.7 * speed);
        fx.smoke(stern, { ...FOAM, size: 0.6 + 0.8 * speed });
      }
    }

    return {
      seconds: 10,
      start(game) {
        const { position, rotation } = game.backdrop.boat;
        berth = { position: position.clone(), rotation: rotation.clone() };
        washed = 0;
        mooring(game).visible = !1;
        SLScenes.setFov(FOV);
        engine = game.audio.loop("relay_hum", { pos: berth.position, gain: 0, pitch: 0.7, ref: 6 });
      },
      frame(game, t) {
        const { boat } = game.backdrop;
        const travelled = DISTANCE * t * t;
        churn(game, travelled, t);
        const heading = sternAt(travelled);
        engine.setPos(stern);
        engine.setPitch(0.7 + 0.7 * t);
        engine.setGain(0.5 + 0.4 * t);
        boat.position.x = stern.x + STERN * Math.sin(heading);
        boat.position.z = stern.z + STERN * Math.cos(heading);
        boat.rotation.y = berth.rotation.y + heading;
        game.camera.position.copy(eye.copy(EYE).applyAxisAngle(UP, heading).add(boat.position));
        game.camera.lookAt(look.copy(LOOK).applyAxisAngle(UP, heading).add(boat.position));
      },
      end(game) {
        const { boat } = game.backdrop;
        boat.position.copy(berth.position);
        boat.rotation.copy(berth.rotation);
        mooring(game).visible = !0;
        engine.stop(0.6);
      },
    };
  })(),
);

SLScenes.register(
  "sinking",
  (() => {
    const SECONDS = 12;
    const EYE = { x: 58, z: 52, above: 2.2 };
    const SHIP = { x: 2, y: 3, z: 0 };
    const FOV = { ship: 44, island: 30 };
    const SINK = { from: 3, until: 9, depth: 36, drop: 1.7, pitch: 0.36, list: 0.12, listMore: 0.2 };
    const TURN = { from: 8.8, until: 10.2 };
    const BLINK = { from: 10, every: 0.45, lit: 0.27, times: 3 };
    const BLASTS = [
      { at: 0.7, x: -30, size: 2.6 },
      { at: 1.6, x: -4, size: 3 },
      { at: 2.5, x: 26, size: 3.4 },
    ];
    const GROANS = [3.1, 4.7, 6.2, 7.4];
    const GROAN_AT = new K(10, -4, 14);
    const FOAM = { every: 0.06, until: 9.6, count: 2, life: 2.6, rise: 0.1, alpha: 0.4, color: [0.66, 0.71, 0.74] };

    const eye = new K();
    const look = new K();
    const spot = new K();
    let sunk = null;
    let lamp = null;
    let clock = 0;
    let lit = !1;

    const part = (from, until, time) => Math.min(1, Math.max(0, (time - from) / (until - from)));
    const ease = (k) => k * k * (3 - 2 * k);
    const mix = (a, b, k) => a + (b - a) * k;
    const passed = (at, time) => clock < at && time >= at;

    function closeSea({ ground }) {
      const { shape } = SLShip;
      ground.setArea("ship", { ...shape, land: { ...shape.land, maxX: shape.land.minX } });
    }

    function pose(time) {
      const k = part(SINK.from, SINK.until, time);
      const tip = ease(Math.min(1, k * 1.3));
      for (const { object } of sunk) {
        object.position.y = -SINK.depth * k ** SINK.drop;
        object.rotation.set(SINK.list + SINK.listMore * tip, 0, SINK.pitch * tip);
        object.updateMatrixWorld(!0);
      }
    }

    function blast({ fx }, { x, size }) {
      const { halfZ } = SLShip.shape.land;
      fx.explosion(spot.set(x, -1.5, halfZ + 1), size);
    }

    function churn({ fx, physics }, time) {
      const { minX, maxX, halfZ, stern } = SLShip.shape.land;
      const { object } = sunk[0];
      const { seaY } = physics.area;
      for (let at = Math.ceil(clock / FOAM.every) * FOAM.every; at < time; at += FOAM.every) {
        const waterline = (seaY - object.position.y) / Math.max(0.05, Math.sin(object.rotation.z));
        const reach = Math.min(maxX, Math.max(minX, waterline)) + (Math.random() - 0.7) * 16;
        const side = Math.random() < 0.75 ? 1 : -1;
        spot.set(Math.max(minX, reach), seaY, side * (Math.min(halfZ, stern[0]) + Math.random() * 3));
        fx.splash(spot, 1.6 + Math.random() * 1.6);
        fx.smoke(spot, { ...FOAM, size: 2.4 + Math.random() * 2 });
      }
    }

    function aim({ camera, ground, physics }, time) {
      const { seaY } = physics.area;
      const swell = ground.seaHeight(EYE.x, EYE.z) - seaY;
      eye.set(EYE.x, seaY + EYE.above + swell, EYE.z);
      const turn = ease(part(TURN.from, TURN.until, time));
      const heading = (to) => Math.atan2(to.z - EYE.z, to.x - EYE.x);
      const rise = (to) => Math.atan2(to.y - eye.y, Math.hypot(to.x - EYE.x, to.z - EYE.z));
      const yaw = mix(heading(SHIP), heading(lamp), turn);
      look.set(Math.cos(yaw), Math.tan(mix(rise(SHIP), rise(lamp), turn)), Math.sin(yaw));
      camera.position.copy(eye);
      camera.lookAt(look.add(eye));
      SLScenes.setFov(mix(FOV.ship, FOV.island, turn));
    }

    function blink({ audio }, time) {
      const beat = (time - BLINK.from) / BLINK.every;
      const on = beat >= 0 && beat < BLINK.times && (beat % 1) * BLINK.every < BLINK.lit;
      if (on === lit) return;
      lit = on;
      SLIsland.signal(on);
      on && audio.play("cue_signal", { gain: 0.5 });
    }

    return {
      seconds: SECONDS,
      start({ level, explosives }) {
        clock = 0;
        lit = !1;
        lamp = SLIsland.lampAt();
        sunk = [level.root, explosives.root].filter(Boolean).map((object) => ({ object, position: object.position.clone(), rotation: object.rotation.clone() }));
      },
      frame(game, t) {
        const time = t * SECONDS;
        for (const b of BLASTS) passed(b.at, time) && blast(game, b);
        for (const at of GROANS) passed(at, time) && game.audio.play("container_bang", { pos: GROAN_AT, gain: 1, pitch: 0.45 });
        passed(SINK.from, time) && closeSea(game);
        pose(time);
        time > SINK.from && time < FOAM.until && churn(game, time);
        aim(game, time);
        blink(game, time);
        clock = time;
      },
      end({ ground, explosives }) {
        for (const { object, position, rotation } of sunk) {
          object.position.copy(position);
          object.rotation.copy(rotation);
          object.updateMatrixWorld(!0);
        }
        ground.setArea("ship", SLShip.shape);
        explosives.reset();
        SLIsland.signal(!1);
      },
    };
  })(),
);
