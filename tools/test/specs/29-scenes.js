const assert = require("assert/strict");
const { openGame } = require("../harness");

const SAVE = "saltline.campaign.v1";
const save = (op) => ({ [SAVE]: { version: 3, open: ["black-water"], cleared: [], best: {}, op, gunCredit: 0 } });

async function installSceneHelpers(page) {
  await page.evaluate((key) => {
    const G = __G;
    const S = {
      states: [],
      stings: 0,
      lines: [],
      look() {
        const { boat } = G.backdrop;
        const rope = boat.getObjectByName("mooring");
        return {
          state: G.game.state,
          active: SLScenes.active,
          screen: T.screen(),
          op: SLOperations.current.id,
          cleared: JSON.parse(localStorage.getItem(key)).cleared,
          boat: { x: boat.position.x, z: boat.position.z, turn: boat.rotation.toArray().slice(0, 3) },
          ropes: rope.visible,
          camera: G.camera.position.toArray(),
          eye: G.player.eye.toArray(),
          fov: G.camera.fov,
          hud: document.querySelector(".hud").classList.contains("on"),
          gun: G.weapon.rigs.rifle.root.visible || G.weapon.rigs.pistol.root.visible,
          enemies: G.enemies.aliveCount(),
          hint: document.querySelector(".sl-scene:not([hidden])")?.innerText.trim() || "",
        };
      },
      toExit(op) {
        T.start(op);
        const replay = S.look();
        while (SLMissions.active) SLMissions.debugSkip();
        T.god();
        T.sim(3);
        return replay;
      },
      board() {
        const { x, z } = G.level.extraction.pos;
        T.place(x - 1, 0, z);
        T.god();
        T.sim(1);
      },
    };
    window.S = S;
    G.events.on("game:state", (ev) => S.states.push(ev.state));
    G.events.on("extraction:reached", () => S.stings++);
    const { radio } = G.hud;
    G.hud.radio = (text, secs) => (S.lines.push(text), radio.call(G.hud, text, secs));
  }, SAVE);
}

async function wholeScene(page) {
  const r = await page.evaluate(() => {
    const G = __G;
    S.toExit("black-water");
    G.enemies.spawn("hound", G.player.pos.clone().setX(10), { state: "alert", target: G.player.pos });
    const before = { ...S.look(), exit: G.game.run.allCut };
    S.states.length = S.lines.length = 0;
    S.board();
    const first = S.look();
    G.game.pause();
    window.dispatchEvent(new Event("blur"));
    T.sim(100);
    const during = { ...S.look(), stings: S.stings, lines: S.lines.slice() };
    T.sim(95);
    const late = S.look();
    T.sim(10);
    const after = S.look();
    T.sim(80);
    return { before, first, during, late, after, results: S.look(), states: S.states.slice(), stings: S.stings, lines: S.lines.slice(), done: SLOperations.current.radio.done };
  });
  const { before, first, during, late, after } = r;
  assert.ok(before.exit && before.enemies > 0 && before.gun && before.hud && before.ropes, JSON.stringify(before));
  assert.equal(first.state, "scene");
  assert.equal(during.state, "scene", "pausing or losing focus stops the scene");
  assert.equal(during.active, "departure");
  assert.ok(during.cleared.includes("black-water"), "the result is saved only after the scene");
  assert.equal(during.screen === "complete", false);
  assert.equal(during.hint, "Press any key to skip");
  assert.ok(during.boat.z > before.boat.z + 10, "the boat does not leave");
  assert.ok(late.boat.z > before.boat.z + 38 && late.boat.z < before.boat.z + 46, `the boat ends at ${late.boat.z}`);
  assert.equal(during.ropes, false);
  assert.ok(Math.hypot(during.camera[0] - during.boat.x, during.camera[2] - during.boat.z) < 3.4, "the camera is not in the boat");
  assert.deepEqual([during.hud, during.gun, during.enemies], [false, false, 0], "HUD, gun or enemies are still there");
  assert.deepEqual([during.stings, during.lines], [0, []], "the ending plays before the scene is over");
  assert.equal(after.state, "complete");
  assert.deepEqual([after.active, after.hint, after.ropes, after.gun], [null, "", true, true]);
  assert.deepEqual(after.boat, before.boat);
  assert.deepEqual([after.camera, after.fov], [after.eye, before.fov], "the camera is not back with the player");
  assert.equal(r.results.screen, "complete");
  assert.deepEqual(r.states, ["scene", "complete"]);
  assert.deepEqual([r.stings, r.lines], [1, [r.done]], "the ending plays more than once");
}

async function skipping(page) {
  const early = await page.evaluate(() => {
    const G = __G;
    const press = (init) => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "w", cancelable: true, ...init }));
    const replay = S.toExit("black-water");
    S.board();
    const tooEarly = [];
    for (let i = 0; i < 10; i++) {
      T.sim(2);
      press();
      press({ code: "Space", key: " " });
      document.querySelector(".sl-scene").click();
      const { state, hint } = S.look();
      tooEarly.push(`${state}${hint}`);
    }
    T.sim(12);
    press({ repeat: true });
    const held = G.game.state;
    const { hint } = S.look();
    window.__leaked = [];
    for (const type of ["keydown", "click", "contextmenu"]) window.addEventListener(type, () => window.__leaked.push(type));
    const ignored = [];
    const shortcuts = [{ key: "Tab", code: "Tab", altKey: true }, { key: "r", code: "KeyR", ctrlKey: true }];
    for (const key of ["Alt", "Shift", "Control", "Meta", "F5", "F11", "AudioVolumeUp", "MediaPlayPause"]) shortcuts.push({ key, code: key });
    for (const init of shortcuts) {
      if (G.game.state !== "scene") break;
      press(init);
      G.game.state === "scene" && ignored.push(init.key);
    }
    window.__leaked.length = 0;
    return { replay, tooEarly, held, hint, ignored, shortcuts: shortcuts.map((k) => k.key) };
  });
  assert.equal(early.replay.state, "playing");
  assert.deepEqual([early.replay.boat.z, early.replay.ropes], [21, true], "a replay starts without the boat");
  assert.deepEqual(early.tooEarly, Array(10).fill("scene"), "a key or click in the first second skips, or the hint shows too early");
  assert.deepEqual([early.held, early.hint], ["scene", "Press any key to skip"], "a held key skips, or the hint is missing");
  assert.deepEqual(early.ignored, early.shortcuts, "a modifier, function or media key skips");
  await page.keyboard.press("Space");
  const skipped = await page.evaluate(() => ({ ...S.look(), leaked: window.__leaked }));
  assert.deepEqual([skipped.state, skipped.boat.z, skipped.ropes, skipped.leaked], ["complete", 21, true, []]);

  for (const button of ["left", "right"]) {
    await page.evaluate(() => {
      S.toExit("black-water");
      S.board();
      T.sim(32);
    });
    await page.mouse.click(240, 135, { button });
    const clicked = await page.evaluate(() => ({ state: __G.game.state, leaked: window.__leaked }));
    assert.deepEqual(clicked, { state: "complete", leaked: [] }, `a ${button} click does not skip cleanly`);
  }
  for (const key of ["Escape", "Enter", "g"]) {
    await page.evaluate(() => {
      S.toExit("black-water");
      S.board();
      T.sim(32);
    });
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => __G.game.state), "complete", `${key} does not skip`);
  }

  const pad = await page.evaluate(() => {
    const G = __G;
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    const real = navigator.getGamepads;
    navigator.getGamepads = () => [{ connected: true, mapping: "standard", id: "test", buttons, axes: [0, 0, 0, 0] }];
    S.toExit("black-water");
    S.board();
    T.sim(32);
    const waiting = G.game.state;
    buttons[2] = { pressed: true, value: 1 };
    T.sim(1);
    buttons[2] = { pressed: false, value: 0 };
    navigator.getGamepads = real;
    T.sim(1);
    return { waiting, state: G.game.state };
  });
  assert.deepEqual(pad, { waiting: "scene", state: "complete" }, "a controller button does not skip");
}

async function otherWaysOut(page, errors) {
  const plain = await page.evaluate(() => {
    S.toExit("first-light");
    S.states.length = 0;
    S.board();
    return { state: __G.game.state, states: S.states.slice() };
  });
  assert.deepEqual(plain, { state: "complete", states: ["complete"] });

  const broken = await page.evaluate(() => {
    const op = SLOperations.byId["first-light"];
    let ended = 0;
    SLScenes.register("broken", {
      seconds: 5,
      start() {},
      frame(game, t) {
        if (t > 0.2) throw new Error("scene test failure");
      },
      end: () => ended++,
    });
    op.scene = "broken";
    S.toExit("first-light");
    S.board();
    const during = __G.game.state;
    T.sim(40);
    delete op.scene;
    return { during, state: __G.game.state, ended };
  });
  assert.deepEqual(broken, { during: "scene", state: "complete", ended: 1 }, "a scene that fails leaves the player stuck");
  assert.ok(errors.length && errors.every((e) => e.includes("scene test failure")), `unexpected errors: ${errors}`);
  errors.length = 0;

  const holdout = await page.evaluate(() => {
    SLCampaign.state.op = "black-water";
    __G.game.start({ skipIntro: true, mode: "holdout" });
    S.states.length = 0;
    S.board();
    T.sim(10);
    return { state: __G.game.state, states: S.states.slice() };
  });
  assert.deepEqual(holdout, { state: "playing", states: [] });

  const restarted = await page.evaluate(() => {
    S.toExit("black-water");
    S.board();
    T.sim(100);
    T.start("black-water");
    return S.look();
  });
  assert.deepEqual([restarted.state, restarted.active, restarted.boat.z, restarted.ropes], ["playing", null, 21, true]);

  const swapped = await page.evaluate(async () => {
    S.toExit("black-water");
    S.board();
    T.sim(100);
    const moving = S.look();
    await SLAreas.ensure("ship");
    return { moving, after: S.look() };
  });
  assert.equal(swapped.moving.state, "scene");
  assert.deepEqual([swapped.after.active, swapped.after.boat.z, swapped.after.ropes], [null, 21, true], "an area swap leaves the boat at sea");
}

async function sinking(page) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const box = new G.THREE.Box3();
    const parts = () => [G.level.root, G.explosives.root];
    const props = G.scene.getObjectByName("mission-props");
    const lamp = G.scene.getObjectByName("island").getObjectByName("signal");
    const ship = () => ({
      places: parts().map((o) => [...o.position.toArray(), ...o.rotation.toArray().slice(0, 3)]),
      sea: G.ground.rain.material.uniforms.uLand.value.toArray(),
      signal: lamp.visible,
      lean: SLShip.lean,
      lit: G.explosives.items.filter((b) => b.fuse >= 0).length,
    });
    const look = () => {
      const { active, hud, gun, enemies, state } = S.look();
      const tops = parts().map((o) => (o.updateMatrixWorld(true), box.setFromObject(o, true).max.y));
      const [stern, bow] = [-41, 43].map((x) => G.level.root.localToWorld(new G.THREE.Vector3(x, 0, 0)).y);
      return { ...ship(), active, hud, gun, enemies, state, tops, stern, bow, props: props.children.length, facing: G.camera.getWorldDirection(new G.THREE.Vector3()).x };
    };
    const begin = () => {
      S.toExit("sink-the-signal");
      SLPickups.drop("ammo", G.player.pos.clone(), 5);
      S.board();
    };
    SLCampaign.state.open.push("quiet-boarding", "sink-the-signal");
    await SLAreas.ensure("ship");
    T.start("quiet-boarding");
    const out = { before: ship(), below: SLShip.shape.seaY };
    begin();
    out.start = look();
    T.sim(120);
    out.half = look();
    T.sim(60);
    out.gone = look();
    out.blinks = 0;
    let on = false;
    for (let i = 0; i < 58; i++) {
      T.sim(1);
      lamp.visible && !on && out.blinks++;
      on = lamp.visible;
    }
    out.last = look();
    T.sim(4);
    out.after = { ...ship(), state: G.game.state };
    out.skipped = [32, 70, 150, 206].map((steps) => {
      begin();
      T.sim(steps);
      const playing = SLScenes.active;
      SLScenes.skip();
      return { playing, ...ship() };
    });
    begin();
    T.sim(150);
    T.start("quiet-boarding");
    const { pos } = G.level.playerStart;
    T.place(pos.x, 0, pos.z);
    const [walked] = T.stride([[-31.8, 0]]);
    out.replay = { ...ship(), there: walked.there, low: walked.low };
    return out;
  });
  const { before, start, half, gone, last, after, replay } = r;
  assert.equal(start.active, "sinking");
  for (const seen of [start, half, gone]) assert.deepEqual([seen.hud, seen.gun, seen.enemies, seen.props], [false, false, 0, 0], "HUD, gun, enemies or charges are still there");
  assert.deepEqual(start.sea, before.sea, "the sea closes before the ship sinks");
  assert.ok(half.tops[0] < start.tops[0], "the ship does not go down");
  assert.ok(half.stern < half.bow - 5, "the ship does not sink stern first");
  assert.ok(gone.tops.every((y) => y < r.below - 1), `something is still above the water: ${gone.tops}`);
  assert.ok(half.sea[1] <= half.sea[0], "the sea keeps a hole in the shape of the hull");
  assert.ok(start.facing < 0 && last.facing > 0.9, "the camera does not turn to the island");
  assert.equal(r.blinks, 3);
  const { state, ...restored } = after;
  assert.equal(state, "complete");
  assert.deepEqual(restored, before, "the ship or the sea is not back");
  for (const { playing, ...rest } of r.skipped) {
    assert.equal(playing, "sinking");
    assert.deepEqual(rest, before, "skipping leaves the ship or the sea changed");
  }
  const { there, low, ...again } = replay;
  assert.deepEqual(again, before);
  assert.ok(there && low > -0.1, "a replay does not start on a walkable deck");
}

async function lateShaders(page) {
  return page.evaluate(async () => {
    const G = __G;
    const programs = () => G.renderer.info.programs.map((p) => p.cacheKey);
    const frames = async (count) => {
      const giveUp = performance.now() + 90000;
      for (const until = window.__frames + count; window.__frames < until; ) {
        if (performance.now() > giveUp) throw new Error("the scene stopped drawing");
        await new Promise((r) => setTimeout(r, 30));
      }
    };
    await T.start("black-water");
    await frames(4);
    const seen = new Set(programs());
    S.toExit("black-water");
    S.board();
    for (const steps of [1, 60, 80]) {
      T.sim(steps);
      await frames(3);
    }
    const state = G.game.state;
    return { state, late: programs().filter((k) => !seen.has(k)).length, depthFirst: SLDepthFirst.enabled };
  });
}

async function heldThumb(page, act) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const thumb = { x: 120, y: 250, id: 1 };
  await page.evaluate(() => {
    S.toExit("black-water");
    window.__held = "";
    window.addEventListener("touchstart", (ev) => (window.__held ||= ev.target.id), { capture: true, once: true });
  });
  await touch("touchStart", [thumb]);
  await page.evaluate(() => {
    S.board();
    T.sim(32);
  });
  assert.equal(await page.evaluate(() => window.__held), "view", "the thumb is not on the game");
  const state = await act(touch, thumb);
  await cdp.detach();
  return state;
}

async function phone(browser) {
  const { page, errors } = await openGame(browser, { storage: save("black-water"), viewport: { width: 780, height: 360 }, touch: true });
  await installSceneHelpers(page);
  assert.deepEqual(await lateShaders(page), { state: "scene", late: 0, depthFirst: false }, "shaders compile during the scene");

  await page.touchscreen.tap(400, 100);
  const next = await page.evaluate(() => {
    SLScenes.skip();
    T.sim(80);
    const { x, y, width, height } = document.querySelector('[data-act="nextop"]').getBoundingClientRect();
    return { screen: T.screen(), x: x + width / 2, y: y + height / 2, width };
  });
  assert.ok(next.screen === "complete" && next.width > 0, JSON.stringify(next));

  const scene = await page.evaluate(() => {
    S.toExit("black-water");
    S.board();
    T.sim(32);
    return S.look();
  });
  assert.deepEqual([scene.state, scene.hint], ["scene", "Tap to skip"]);
  await page.evaluate(() => {
    window.__leaked = [];
    for (const type of ["mousedown", "click", "contextmenu"]) window.addEventListener(type, () => window.__leaked.push(type));
  });
  await page.touchscreen.tap(next.x, next.y);
  assert.equal(await page.evaluate(() => __G.game.state), "complete", "a tap does not skip");
  await page.waitForTimeout(1000);
  const settled = await page.evaluate(() => {
    const soon = S.look();
    T.sim(80);
    return { soon, results: S.look() };
  });
  assert.deepEqual([settled.soon.op, settled.soon.state], ["black-water", "complete"], "the tap also pressed Next");
  assert.deepEqual([settled.results.op, settled.results.screen], ["black-water", "complete"]);

  const lifted = await heldThumb(page, async (touch, thumb) => {
    await touch("touchEnd", [thumb]);
    return page.evaluate(() => __G.game.state);
  });
  assert.equal(lifted, "scene", "lifting the thumb that steered the player skips");
  const second = { x: next.x, y: next.y, id: 2 };
  const tapped = await heldThumb(page, async (touch, thumb) => {
    await touch("touchStart", [thumb, second]);
    await touch("touchEnd", [second]);
    const state = await page.evaluate(() => __G.game.state);
    await touch("touchEnd", [thumb]);
    return state;
  });
  assert.equal(tapped, "complete", "a second finger does not skip");
  await page.waitForTimeout(500);
  assert.deepEqual(await page.evaluate(() => window.__leaked), [], "a tap that skips reaches what is under the scene");
  await nextOperation(page);
  await phoneEscape(page);
  assert.deepEqual(errors, []);
  await page.close();
}

async function nextOperation(page) {
  await page.evaluate(() => T.sim(80));
  await page.click('[data-act="nextop"]');
  await page.waitForFunction(() => !SLAreas.busy && ["intro", "playing"].includes(__G.game.state), null, { timeout: 120000 });
  const next = await page.evaluate(() => {
    T.finishIntro();
    T.sim(2);
    return { ...S.look(), area: SLAreas.current, fade: __G.render.post.fade };
  });
  assert.deepEqual([next.op, next.area, next.state], ["quiet-boarding", "ship", "playing"], "Next does not start the next operation");
  assert.deepEqual([next.active, next.hint, next.hud, next.gun], [null, "", true, true], "the scene is still there in the next operation");
  assert.ok(next.fade < 0.05, `the next operation starts ${next.fade} dark`);
  assert.ok(Math.hypot(...next.camera.map((v, i) => v - next.eye[i])) < 0.5, "the camera is not with the player");
}

async function phoneEscape(page) {
  const seen = await page.evaluate(async () => {
    const G = __G;
    const warning = document.querySelector(".h-warn");
    SLCampaign.state.open.push("sink-the-signal");
    await SLAreas.ensure("ship");
    T.start("sink-the-signal");
    T.god();
    while (SLMissions.taskType !== "escape") SLMissions.debugSkip();
    G.hud.reset();
    G.enemies.clear();
    T.holdAt(T.marker("detonator").pos, 1.6);
    const lit = warning.classList.contains("on");
    G.hud.warn("Contact \u2014 NORTH-WEST", 3.4);
    for (const animation of warning.getAnimations()) {
      animation.pause();
      animation.currentTime = 1000;
    }
    for (let i = 0; i < 40; i++) G.hud.update(0.05);
    const box = (el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const buttons = [...document.querySelectorAll(".t-btn")].filter((el) => el.offsetParent);
    return {
      lit,
      shown: getComputedStyle(warning).display !== "none" && +getComputedStyle(warning).opacity === 1,
      warning: box(warning),
      bar: box(document.querySelector(".sl-bar.escape")),
      radio: { text: document.querySelector(".comms-t").textContent, ...box(document.querySelector(".comms-t")) },
      buttons: buttons.map((el) => ({ name: el.textContent, ...box(el) })),
    };
  });
  const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
  assert.equal(seen.lit, false, "the banner repeats what the countdown bar says");
  assert.equal(seen.shown, true, "a contact warning is hidden during the escape");
  assert.ok(seen.radio.text.startsWith("Down"), `the radio says "${seen.radio.text}"`);
  assert.ok(seen.buttons.length > 5);
  for (const other of [seen.bar, seen.radio, ...seen.buttons]) assert.ok(apart(seen.warning, other), `the warning covers ${JSON.stringify(other)}: ${JSON.stringify(seen.warning)}`);
}

module.exports = {
  name: "scenes",
  async run(browser) {
    const { page, errors } = await openGame(browser, { storage: save("black-water"), viewport: { width: 480, height: 270 } });
    await installSceneHelpers(page);
    assert.deepEqual(await lateShaders(page), { state: "scene", late: 0, depthFirst: true }, "shaders compile during the scene");
    await wholeScene(page);
    await skipping(page);
    assert.deepEqual(errors, []);
    await otherWaysOut(page, errors);
    await sinking(page);
    assert.deepEqual(errors, []);
    await page.close();
    await phone(browser);
    return ["the boat leaves, the result is saved first and everything returns to its place", "the ship goes down stern first, the island signals three times and a replay starts on deck", "keys, taps and controller buttons skip without reaching the results"];
  },
};
