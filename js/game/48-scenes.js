const SLScenes = (() => {
  const SKIP_AFTER = 0.5;
  const FADE_IN = 0.6;
  const FADE_OUT = 0.9;
  const RIGHT = 2;
  const SYSTEM_KEY = /^(Alt|AltGraph|Shift|Control|Meta|Fn|CapsLock|NumLock|ScrollLock|ContextMenu|PrintScreen|F\d+|(Audio|Media|Launch|Browser|Brightness)\w*)$/;

  const scenes = new Map();
  let n = null;
  let cover = null;
  let hint = null;
  let playing = null;

  function init(game) {
    n = game;
    cover = document.createElement("div");
    cover.className = "sl-scene";
    cover.hidden = !0;
    hint = document.createElement("p");
    cover.append(hint);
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

  function skip() {
    if (!playing || playing.time < SKIP_AFTER) return !1;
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
