const assert = require("assert/strict");
const { openGame } = require("../harness");

const ID = "last-signal";
const CONSOLE = [28, -32];
const LINES = [
  "Breacher. The gates only stayed closed because someone told me to keep the port safe.",
  "There are other ports. They are louder than you think.",
];
const DARK = { rain: 0, exposure: 0.62, saturation: 0.8, sun: 0.25, tint: [0.72, 0.84, 1.15] };
const ENDING = "Campaign complete. The Harbormaster is off.";
const CREW = ["Mara", "Ilya", "Edda", "Noor"];
const viewport = { width: 480, height: 270 };

const helpers = () => {
  const G = __G;
  const said = [];
  const played = [];
  const silenced = [];
  const blown = [];
  const blasts = [];
  const { radio, warn } = G.hud;
  const shown = [];
  G.hud.radio = (text, ...rest) => (said.push(text), radio.call(G.hud, text, ...rest));
  G.events.on("radio:line", ({ text }) => shown.push([document.querySelector(".comms-who").textContent, text, time]));
  G.hud.warn = (text, ...rest) => (said.push(text), warn.call(G.hud, text, ...rest));
  const { play } = G.audio;
  let time = 0;
  const { stop } = G.audio;
  G.audio.stop = (name) => (silenced.push([name, time]), stop?.call(G.audio, name));
  G.events.on("explosive:blast", ({ pos }) => blown.push(pos.toArray()));
  const starts = {};
  G.audio.play = (name, opts, ...rest) => (played.push(name), (starts[name] = time + (opts?.delay || 0)), play.call(G.audio, name, opts, ...rest));
  G.events.on("explosion", ({ pos }) => blasts.push({ at: pos.clone(), player: G.player.pos.clone() }));
  const quiet = () => {
    for (const e of [...G.enemies.list]) e.isBoss || (e.alive = false);
    G.game.run.queue.length = 0;
  };
  window.L = {
    said,
    silenced,
    blown,
    get time() {
      return time;
    },
    shown,
    played,
    starts,
    blasts,
    quiet,
    async open(id = "last-signal") {
      await T.start(id, { quiet: true });
      T.god();
    },
    async toEscape(climb = true) {
      await L.open();
      while (SLMissions.taskType !== "escape") SLMissions.debugSkip();
      SLBosses.reset && SLBosses.reset();
      G.enemies.clear();
      climb && G.level.climb.set(true);
      said.length = shown.length = played.length = blasts.length = blown.length = silenced.length = 0;
    },
    pass(secs, each) {
      for (let t = 0; t < secs - 1e-6; t += 0.05) {
        quiet();
        T.sim(1);
        G.hud.update(0.05);
        time += 0.05;
        if (each && each() === false) break;
      }
    },
    hold(secs) {
      window.__hold = true;
      L.pass(secs);
      window.__hold = false;
    },
    light() {
      T.place(26.6, 9, -32);
      T.god();
      L.pass(0.1);
      L.hold(4.2);
    },
    power: () => {
      const lights = [];
      G.level.root.traverse((o) => o.isPointLight && lights.push(o.intensity));
      const glow = (material) => material.emissive.r * material.emissiveIntensity + material.color.r * (material.isMeshBasicMaterial ? 1 : 0);
      const found = {};
      G.level.root.traverse((o) => {
        if (!o.isMesh || Array.isArray(o.material)) return;
        const { name } = o.material;
        if (name === "mast-light" || name === "hall-lamps") found[name] = Math.max(found[name] ?? 0, o.material.isMeshBasicMaterial ? Math.max(...o.material.color.toArray()) : glow(o.material));
      });
      return { lights, low: SLLowLook.uniforms.uLowLamps.value.map((v) => v.w), ...found };
    },
    state: () => ({ state: G.game.state, reason: SLCampaign.deadReason, text: SLMissions.text, bar: document.querySelector(".sl-bar.escape")?.textContent ?? null }),
  };
};

async function entry(page, notes) {
  const op = await page.evaluate((id) => {
    const { tasks, ...rest } = SLOperations.byId[id];
    return { ...rest, tasks, at: SLOperations.OPS.findIndex((o) => o.id === id) };
  }, ID);
  assert.equal(op.at, 17);
  assert.deepEqual([op.name, op.clock, op.area, op.chapter, op.par], ["Last Signal", "21:15", "island", "Act V \u00B7 Fulmar Island", [240, 360]]);
  assert.deepEqual(op.atmos, DARK);
  assert.deepEqual([op.tasks[0].type, op.tasks[0].kind, op.tasks[0].pos], ["boss", "heron", [38, 12]]);
  const escape = op.tasks[1];
  assert.deepEqual([op.tasks.length, escape.type, escape.pos, escape.seconds, escape.hold, escape.prop, escape.lean], [2, "escape", CONSOLE, 25, 4, "console", undefined]);
  assert.deepEqual(escape.lines.map((l) => l.text), LINES);
  assert.ok(escape.lines[0].at < 0.5 && escape.lines[1].after > 3, "the first line belongs to the hold, the second follows the order");
  const texts = [op.premise, op.card, op.debrief, op.radio.intro, op.radio.done, escape.failText, escape.radio, ...Object.values(escape.texts)];
  for (const text of texts) assert.ok(text && text.length > 5, `a text is missing: ${text}`);
  assert.doesNotMatch(texts.join(" "), /\b(he|she|him|her|his|hers|himself|herself)\b|quay|ladder|ship/i);

  const card = await page.evaluate((id) => {
    const { cleared } = SLCampaign.state;
    const before = SLOperations.OPS.slice(0, 17).map((o) => o.id);
    const open = () => [...document.querySelectorAll(".sl-opc:not(.locked)")].map((b) => b.dataset.op);
    SLCampaign.state.cleared = before;
    document.querySelector('[data-sl="campaign"]').click();
    const out = { opens: open().includes(id) };
    SLCampaign.state.op = id;
    document.querySelector(`.sl-opc[data-op="${id}"]`).click();
    out.tasks = document.querySelector(".sl-d-tasks").textContent;
    out.threats = [...document.querySelectorAll(".sl-d-threats li")].map((li) => li.textContent);
    const pins = [...document.querySelectorAll(".sl-map-pin")].map((p) => p.getAttribute("transform").match(/-?[\d.]+/g).map(Number));
    out.pins = pins;
    out.detail = document.querySelector(".sl-op-detail").textContent;
    document.querySelector('[data-sl="back"]').click();
    const ending = (done, op) => {
      Object.assign(SLCampaign.state, { cleared: done, op });
      SLCampaign.beginRun();
      SLCampaign.complete(300, "Clean");
      return document.querySelector(".sl-unlocks").textContent;
    };
    const home = (done) => {
      SLCampaign.state.cleared = done;
      SLCampaign.home();
      SLCampaign.render();
      return document.querySelector(".sl-home-hint").textContent;
    };
    out.home17 = home([...before]);
    out.home18 = home([...before, id]);
    out.after17 = ending([...before], "assembly-line");
    out.after18 = ending([...before, id], id);
    SLCampaign.state.cleared = cleared;
    return out;
  }, ID);
  assert.equal(card.opens, true, "a save with 17 cleared does not open operation 18");
  assert.match(card.tasks, /Destroy the Heron walking gantry crane/);
  assert.deepEqual(card.threats.slice(0, 2), ["Gulls, Hounds and Stevedores", "Boss: Heron"], "the threats on the card");
  assert.doesNotMatch(card.detail, /Mastiff|fuses|ship/i, "the card talks about another boss or the ship");
  assert.deepEqual(card.pins, [[38, 12], [-60.4, 5]], "the pins of the operation");
  assert.doesNotMatch(card.after17, /campaign complete/i);
  assert.equal(card.after18, ENDING);
  assert.equal(card.home18, ENDING, "the home screen after all operations");
  assert.doesNotMatch(card.home17, /campaign complete/i);
  notes.push("operation 18 opens after 17, with its own card and pins; the campaign is complete after 18 only");
}

async function bossFirst(page, notes) {
  const r = await page.evaluate(async () => {
    await L.open();
    const { hud, player, level, render } = __G;
    T.place(22, 0, 21.5);
    for (let i = 0; i < 200 && !SLBosses.list[0]; i++) (T.god(), L.quiet(), T.sim(1));
    const boss = SLBosses.list[0];
    const out = { kind: boss.kind, subtitle: boss.subtitle, tint: render.post.tint, before: level.climb.object.visible };
    for (let i = 0; i < 1200 && !boss.hitParts().some((p) => p.open); i++) T.sim(1);
    const seen = [];
    for (let i = 0; i < 3000 && SLMissions.taskType === "boss"; i++) {
      T.god();
      const part = boss.hitParts().find((p) => p.open);
      part && boss.damage(300, part.center, new __G.THREE.Vector3(0, 0, -1), part.part);
      T.sim(1);
      seen.push([boss.state, level.climb.object.visible, boss.alive]);
    }
    out.early = seen.slice(0, -1).filter(([state, shown]) => state === "last" && shown).length;
    out.thrown = seen.filter(([state]) => state === "last").length;
    out.next = SLMissions.taskType;
    out.open = level.climb.object.visible;
    out.text = SLMissions.text;
    const mark = T.marker("detonator");
    out.marker = [mark.label, mark.short, ...mark.pos.toArray()];
    return out;
  });
  assert.equal(r.kind, "heron");
  assert.equal(r.subtitle, "Walking gantry crane");
  assert.deepEqual(r.tint, DARK.tint);
  assert.equal(r.before, false);
  assert.ok(r.thrown > 40, "the container does not tear loose");
  assert.ok(r.early <= 1, "the boss task goes on after the impact");
  assert.deepEqual([r.next, r.open], ["escape", true], `after the fight: ${JSON.stringify(r)}`);
  assert.deepEqual(r.marker, ["Control house", "CH", 28, 9, -32], "the goal is not on the headland");
  notes.push("the boss task ends when the container has come to rest, and the way up is open");
}

async function holds(page, notes) {
  const r = await page.evaluate(async () => {
    await L.toEscape();
    const { player } = __G;
    const screens = () => {
      let lit = 0;
      __G.scene.getObjectByName("console").traverseVisible((o) => o.isMesh && !Array.isArray(o.material) && (o.material.isMeshBasicMaterial ? o.material.color.r : o.material.emissive.r * o.material.emissiveIntensity) > 1 && lit++);
      return lit;
    };
    const out = { before: L.power(), prompts: {}, screens: [screens()] };
    const at = (name, x, y, z) => {
      T.place(x, y, z);
      SLMissions.update(0.001);
      out.prompts[name] = SLMissions.prompt?.[0] ?? null;
    };
    at("inside", 26.6, 9, -32);
    at("below", 27, 0, -32);
    at("west", 24.9, 9, -32);
    at("south", 28, 9, -29.4);
    at("north", 28, 9, -34.6);
    at("east", 31.1, 9, -32);
    T.place(26.6, 9, -32);
    T.god();
    L.hold(3.6);
    out.short = L.state();
    out.shortPower = L.power();
    out.screens.push(screens());
    L.pass(3);
    L.hold(3.6);
    out.again = L.state();
    out.said = L.said.slice();
    out.voices = L.played.filter((name) => name.startsWith("voice_"));
    L.pass(3);
    L.hold(4.2);
    out.lit = L.state();
    out.after = L.power();
    out.screens.push(screens());
    out.lines = L.said.slice();
    await L.toEscape();
    const clip = K6("voice_harbormaster_0", 0);
    out.length = clip.ch[0].length / clip.sr;
    T.place(26.6, 9, -32);
    T.god();
    L.hold(3.9);
    let lit = null;
    window.__hold = true;
    L.pass(1, () => {
      if (!document.querySelector(".sl-bar.escape")) return true;
      lit = L.time;
      return false;
    });
    window.__hold = false;
    out.cut = L.silenced.filter(([name, t]) => name === "voice_harbormaster_0" && Math.abs(t - lit) < 0.11).length;
    L.pass(8);
    out.shown = L.shown.map(([who, text, t]) => [who, text, +(t - lit).toFixed(2)]).slice(-3);
    out.starts = [0, 1].map((i) => +(L.starts[`voice_harbormaster_${i}`] - lit).toFixed(2));
    await __G.game.start({ skipIntro: true, mode: "mission" });
    out.next = L.power();
    out.screens.push(screens());
    return out;
  });
  assert.ok(r.prompts.inside, "nothing to hold in the control house");
  assert.deepEqual({ ...r.prompts, inside: null }, { inside: null, below: null, west: null, south: null, north: null, east: null }, "the console can be used from outside");
  assert.equal(r.short.bar, null, "it is shut down before 4 s");
  assert.deepEqual(r.shortPower, r.before);
  assert.deepEqual(r.screens, [3, 3, 0, 3], "lit screens before, after a short hold, after the shutdown and in the next run");
  assert.equal(r.again.bar, null, "two short holds shut it down");
  const spoken = (list) => list.filter((text) => LINES.some((line) => text.includes(line)));
  assert.equal(spoken(r.said).length, 1, `the Harbormaster says ${JSON.stringify(r.said)}`);
  assert.equal(spoken(r.lines).length, 1, "a line comes twice");
  const { litRadio } = await page.evaluate((id) => SLOperations.byId[id].tasks[1], ID);
  assert.deepEqual(r.shown.map(([who, text]) => [who, text]), [["Harbormaster", LINES[0]], ["Control", litRadio], ["Harbormaster", LINES[1]]], "who says what on the radio");
  assert.ok(Math.abs(r.shown[1][2]) < 0.11, `the order comes ${r.shown[1][2]} s after the start of the countdown`);
  assert.ok(Math.abs(r.starts[1] - r.shown[2][2]) < 0.11, `voice at ${r.starts[1]} s, subtitle at ${r.shown[2][2]} s`);
  assert.equal(r.cut, 1, "the order does not cut the line");
  assert.ok(r.length < 3.95, `the first line needs ${r.length.toFixed(2)} s, longer than the hold`);
  assert.deepEqual(r.voices, ["voice_harbormaster_0"]);
  assert.match(r.lit.bar, /25s|24s/);
  assert.match(r.lit.text, /boat/i);
  assert.ok(r.before["mast-light"] > 0 && r.before["hall-lamps"] > 0 && r.before.lights.length === 4 && r.before.lights.every((v) => v > 0) && r.before.low.every((v) => v > 0), JSON.stringify(r.before));
  assert.deepEqual([r.after["mast-light"], r.after["hall-lamps"], ...r.after.lights, ...r.after.low], Array(10).fill(0), "a light stays on after the shutdown");
  assert.deepEqual(r.next, r.before, "the power is still off in the next run");
  notes.push("4 s at the console in the control house, from nowhere else; the first line fits the hold, the order comes at once, the second line follows; mast and lamps go out and are back in the next run");
}

async function countdown(page, notes) {
  const r = await page.evaluate(async () => {
    const out = {};
    await L.toEscape();
    L.light();
    out.warned = L.said.slice();
    const stops = [[26.6, 9, -32], [20, 9, -21], [29.4, 3, -19.2], [35, 0, -14], [25, 0, -13], [12, 0, -13], [31, 0, 8], [15, 0, 13], [8, 0, 20], [10, 0, 30], [-5, 0, 24], [-3, 0, 8]];
    __G.player.health = 100;
    __G.player.invulnerable = false;
    let hits = 0;
    __G.events.on("player:hit", () => hits++);
    for (let i = 0; i < 20; i++) {
      const [px, py, pz] = stops[i % stops.length];
      T.place(px, py, pz);
      __G.player.invulnerable = false;
      L.pass(1);
    }
    out.hits = hits;
    out.half = L.state();
    out.lean = SLShip.lean;
    out.blasts = L.blasts.map(({ at, player }) => ({ x: at.x, z: at.z, away: Math.hypot(at.x - player.x, at.z - player.z) }));
    out.blown = L.blown.slice();
    const op = SLOperations.byId["last-signal"].tasks[1];
    out.close = op.blasts.at.filter(([bx, bz]) => __G.explosives.items.some((b) => Math.hypot(b.pos.x - bx, b.pos.z - bz) < 5));
    T.place(26.6, 9, -32);
    __G.player.invulnerable = false;
    let secs = 20;
    L.pass(20, () => ((secs += 0.05), __G.player.alive));
    out.failed = { ...L.state(), secs };
    await L.toEscape();
    L.light();
    const { x, z } = __G.level.extraction.pos;
    T.place(x + 1, 0.6, z);
    T.god();
    L.pass(0.5);
    out.won = L.state();
    const { at } = op.blasts;
    op.blasts.at = [[31.5, 4.5], [8.5, 28]];
    await L.toEscape();
    L.light();
    L.pass(12);
    out.skipped = [L.blasts.length, L.blown.length];
    op.blasts.at = at;
    return out;
  });
  const wanted = await page.evaluate((id) => SLOperations.byId[id].tasks[1], ID);
  assert.ok(r.half.bar.startsWith(wanted.texts.bar), r.half.bar);
  assert.ok(r.warned.some((text) => text.startsWith(wanted.texts.lit)), JSON.stringify(r.warned));
  assert.equal(r.lean, 0, "the view leans on the island");
  assert.ok(r.blasts.length >= 5, `${r.blasts.length} explosions in 20 s`);
  const near = ({ x, z }) => Math.hypot(x - 1, z - 24) < 12 || (Math.abs(x - 15) < 19 && Math.abs(z + 1) < 14);
  assert.deepEqual(r.blasts.filter((b) => !near(b)), [], "an explosion away from the generator house and the hall");
  assert.deepEqual([r.hits, r.blown, r.close], [0, [], []], "the explosions hurt the player or set off a barrel");
  assert.deepEqual(r.skipped, [0, 0], "a spot next to a barrel is used");
  assert.deepEqual([r.failed.state, r.failed.reason], ["dead", wanted.failText]);
  assert.ok(Math.abs(r.failed.secs - 25) < 0.4, `it fails after ${r.failed.secs} s`);
  assert.equal(r.won.state, "scene", `reaching the jetty: ${JSON.stringify(r.won)}`);
  notes.push(`it fails after 25 s with its own text, the jetty wins, ${r.blasts.length} explosions in 20 s around the generator house and the hall`);
}

async function markers(page, notes) {
  const r = await page.evaluate(async () => {
    await L.toEscape();
    const { player, hud } = __G;
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    L.pass(3);
    await frames();
    const rect = (el) => el.getBoundingClientRect();
    const out = { covered: [], shown: 0, inside: 0 };
    for (const [x, y, z] of [[24, 0, 20], [35, 0, -14], [40, 0, 0]])
      for (let yaw = 0; yaw < 6.28; yaw += 0.2)
        for (const pitch of [-0.6, 0, 0.6]) {
          T.place(x, y, z);
          player.yaw = yaw;
          player.pitch = pitch;
          T.sim(1);
          hud.update(0.05);
          const box = rect(document.querySelector(".h-obj"));
          for (const part of document.querySelectorAll(".h-wm i, .h-wm b, .h-wm span")) {
            const at = rect(part);
            if (!at.width) continue;
            out.shown++;
            if (at.top >= 0 && at.bottom <= innerHeight) out.inside++;
            if (at.left < box.right && at.right > box.left && at.top < box.bottom && at.bottom > box.top) out.covered.push([x, z, +yaw.toFixed(1), pitch]);
          }
        }
    const box = document.querySelector(".h-obj");
    const measure = box.getBoundingClientRect;
    let asked = 0;
    hud.setObjective("Go");
    L.pass(0.5);
    hud.setObjective("Go");
    hud.update(1);
    await frames();
    const width = [measure.call(box).width];
    box.getBoundingClientRect = () => (asked++, measure.call(box));
    T.place(24, 0, 20);
    player.yaw = player.pitch = 0;
    const text = "Shut down the Harbormaster in the control house on the headland";
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
      hud.setObjective(text);
      hud.update(0.02);
      seen.add(box.querySelector(".h-obj-t").textContent);
    }
    const early = asked;
    await frames();
    width.push(measure.call(box).width);
    out.typing = { early, later: asked, letters: seen.size, whole: seen.has(text), grows: width[0] !== width[1] };
    delete box.getBoundingClientRect;
    return out;
  });
  assert.ok(r.typing.early === 0 && r.typing.later > 0 && r.typing.letters > 5 && r.typing.whole && r.typing.grows, `the objective is measured while it is typed: ${JSON.stringify(r.typing)}`);
  assert.ok(r.shown > 200, `${r.shown} parts of markers`);
  assert.deepEqual(r.covered, [], "a marker covers the objective");
  notes.push("no marker covers the objective, whichever way the player looks; typing an objective forces no layout");
}

async function leaving(page, notes) {
  const press = (screen, act) => page.evaluate(([screen, act]) => document.querySelector(`.m-screen[data-s="${screen}"] [data-act="${act}"]`).click(), [screen, act]);
  const r = await page.evaluate(async () => {
    const { player, physics } = __G;
    const out = {};
    await L.toEscape();
    out.full = L.power();
    const walls = [[27, -32], [28.2, -34], [28.2, -30], [28.9, -32]].map(([x, z]) => {
      T.place(x < 28 ? 26.3 : x, 9, z);
      const [end] = T.stride([[28, -32]], { secs: 2 });
      return Math.hypot(end.x - 28, end.z + 32);
    });
    out.walls = walls.map((d) => +d.toFixed(2));
    T.place(26.3, 9, -32);
    T.stride([[28, -32]], { secs: 2 });
    T.god();
    out.stands = player.pos.toArray();
    L.hold(4.2);
    out.lit = L.state();
    L.pass(4.8);
    out.speaks = L.played.at(-1);
    L.silenced.length = 0;
    __G.game.pause?.();
    return out;
  });
  await press("paused", "totitle");
  Object.assign(r, await page.evaluate(async () => {
    const quiet = () => L.silenced.some(([name]) => name === "voice_harbormaster_1");
    const out = { quit: [T.screen(), L.power(), quiet()] };
    await L.toEscape();
    L.light();
    L.pass(4.8);
    L.silenced.length = 0;
    __G.player.invulnerable = false;
    __G.player.damage(1e4, null, "fail");
    T.sim(1);
    out.dead = quiet();
    await L.toEscape();
    L.light();
    L.pass(4.8);
    L.silenced.length = 0;
    await __G.game.start({ skipIntro: true, mode: "mission" });
    out.restart = quiet();
    await L.toEscape();
    L.light();
    const { x, z } = __G.level.extraction.pos;
    T.place(x + 1, 0.6, z);
    T.god();
    L.pass(0.5);
    SLScenes.stop();
    return out;
  }));
  await press("complete", "totitle").catch(() => page.evaluate(() => document.querySelector('.m-screen[data-s="complete"] [data-act]').click()));
  const finished = await page.evaluate(() => [T.screen(), L.power()]);
  assert.ok(r.walls.every((d) => d > 0.5), `the player walks into the console: ${r.walls}`);
  assert.match(r.lit.bar || "", /s$/, `the hold does not work from ${r.stands}`);
  assert.equal(r.speaks, "voice_harbormaster_1");
  assert.deepEqual(r.quit, ["title", r.full, true], "after quitting: title, power, voice");
  assert.deepEqual([r.dead, r.restart], [true, true], "the voice goes on after death or restart");
  assert.deepEqual(finished, ["title", r.full], "after finishing: title, power");
  notes.push("the console is solid; quitting, dying, restarting and finishing stop the voice and bring the power back");
}

async function wayBack(page, notes) {
  const r = await page.evaluate(async () => {
    let hurt = 0;
    __G.events.on("player:hit", ({ amount }) => (hurt += amount));
    const run = async (points) => {
      await L.toEscape();
      L.light();
      const { player, physics } = __G;
      T.place(26.6, 9, -32);
      player.health = 100;
      player.invulnerable = false;
      let steps = 0;
      hurt = 0;
      L.blasts.length = 0;
      const seen = [];
      const watch = __G.events.on("explosion", ({ pos }) => {
        const [dx, dz] = [pos.x - player.pos.x, pos.z - player.pos.z];
        const away = Math.hypot(dx, dz);
        const ahead = (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / away;
        const top = pos.clone().setY(pos.y + 1.7);
        seen.push({ away: +away.toFixed(1), ahead: +ahead.toFixed(2), clear: physics.lineOfSight(player.eye.clone(), top) });
      });
      const { update } = player;
      player.update = function (dt) {
        steps++;
        if (player.pos.x > -40) SLMissions.update(dt);
        return update.call(this, dt);
      };
      const walked = T.stride(points, { sprint: true, secs: 8, reach: 0.5 });
      const lost = hurt;
      const from = player.pos.clone();
      const { x, z } = __G.level.extraction.pos;
      const path = physics.nav.findPath(from, new __G.THREE.Vector3(x, 0, z)).map((p) => [p.x, p.z]);
      const rest = T.stride([...path, [x + 1, z]], { sprint: true, secs: 12, reach: 0.6 });
      player.update = update;
      watch();
      return { seen, missed: [...walked, ...rest].findIndex((p) => !p.there), secs: steps / 60, lost, at: player.pos.toArray(), steps: walked.length };
    };
    const door = [[24.6, -32], [23.6, -29]];
    const over = [...door, [20.4, -22.5], [20.6, -17.5], [27.6, -17.5], [29.4, -19.2], [33, -17.2], [35, -15.4]];
    const climb = await run(over);
    const views = [climb.seen];
    for (let i = 0; i < 3; i++) views.push((await run(over)).seen);
    const jump = await run([...door, [28.6, -22.4], [29.2, -14]]);
    await L.toEscape();
    const { player } = __G;
    T.place(29.2, 9, -22);
    player.invulnerable = false;
    const weak = () => {
      if (player.pos.y > 8.9) player.health = 5;
      return false;
    };
    T.stride([[29.2, -14]], { secs: 3, jump: weak });
    T.sim(2);
    return { views, climb, jump, dead: { alive: player.alive, ...L.state() } };
  });
  assert.equal(r.climb.missed, -1, `the way over the container is blocked: ${JSON.stringify(r.climb)}`);
  assert.ok(r.climb.secs <= 28, `the way over the container takes ${r.climb.secs.toFixed(1)} s`);
  assert.equal(r.climb.lost, 0, "the way over the container hurts");
  const inView = r.views.map((seen) => seen.filter((b) => b.clear && b.ahead > 0.7 && b.away < 50).length);
  assert.ok(inView.every((count) => count >= 1), `explosions in view on the way to the boat: ${JSON.stringify(r.views)}`);
  assert.ok(r.views.flat().every((b) => b.away > 8), "an explosion too close to the player");
  assert.ok(r.jump.lost >= 40 && r.jump.lost <= 50, `the jump costs ${r.jump.lost}`);
  assert.equal(r.jump.missed, -1, `after the jump: ${JSON.stringify(r.jump)}`);
  assert.equal(r.dead.alive, false);
  assert.match(r.dead.reason || "", /fall/i, "a deadly fall is not named");
  notes.push(`over the container to the jetty in ${r.climb.secs.toFixed(1)} s, with a jump off the cliff ${r.jump.secs.toFixed(1)} s for ${Math.round(r.jump.lost)} health`);
}

async function pastTheWreck(page, notes) {
  const r = await page.evaluate(async () => {
    const out = [];
    const down = new __G.THREE.Vector3(0, 0, -1);
    for (const [rail, turn] of [[-5, 0.3], [-5, 2.4], [5, 0.3], [5, 2.4]]) {
      await L.open();
      const { player, level, physics } = __G;
      T.place(22, 0, 21.5);
      for (let i = 0; i < 200 && !SLBosses.list[0]; i++) (T.god(), L.quiet(), T.sim(1));
      const boss = SLBosses.list[0];
      boss.moveTo(rail);
      for (let i = 0; i < 3000 && !boss.beaten; i++) {
        T.god();
        const part = boss.hitParts().find((p) => p.open);
        if (part?.part === "core") {
          boss.moveTo(rail);
          boss.arm.turn = turn;
        }
        part && boss.damage(300, part.center, down, part.part);
        T.sim(1);
      }
      for (let i = 0; i < 600 && (boss.alive || !boss.smoulder); i++) (T.god(), L.quiet(), T.sim(1));
      const one = { rail, turn, at: +(boss.pos.x - 38).toFixed(1), dead: !boss.alive && !!boss.smoulder, wreck: boss.boxes.filter((b) => physics.boxes.includes(b) && !b.noNav).length, task: SLMissions.taskType, open: level.climb.object.visible };
      __G.enemies.list.length = 0;
      L.light();
      one.lit = L.state().bar;
      T.place(26.6, 9, -32);
      player.invulnerable = false;
      let steps = 0;
      const { update } = player;
      player.update = function (dt) {
        steps++;
        if (__G.game.state === "playing" && player.pos.x > -40) SLMissions.update(dt);
        return update.call(this, dt);
      };
      const { x, z } = level.extraction.pos;
      const over = [[24.6, -32], [23.6, -29], [20.4, -22.5], [20.6, -17.5], [27.6, -17.5], [29.4, -19.2], [33, -17.2], [35, -15.4]];
      const first = T.stride(over, { sprint: true, secs: 8, reach: 0.5 });
      const path = physics.nav.findPath(player.pos.clone(), new __G.THREE.Vector3(x, 0, z)).map((p) => [p.x, p.z]);
      const rest = T.stride([...path, [x + 1, z]], { sprint: true, secs: 12, reach: 0.6 });
      player.update = update;
      Object.assign(one, { missed: [...first, ...rest].findIndex((p) => !p.there), secs: steps / 60, health: player.health, state: L.state() });
      T.sim(4);
      one.won = __G.game.state;
      SLScenes.stop();
      out.push(one);
    }
    return out;
  });
  for (const one of r) {
    const told = JSON.stringify(one);
    assert.ok(one.dead && one.wreck > 20 && one.task === "escape" && one.open && Math.abs(one.at - one.rail) < 1.5, `no real wreck at this end of the rail: ${told}`);
    assert.ok(one.lit && one.missed === -1 && one.secs <= 23, `the run past the wreck: ${told}`);
    assert.equal(one.won, "scene", `the boat does not leave: ${told}`);
  }
  notes.push(`after a real fight the run past the wreck takes ${r.map((one) => one.secs.toFixed(1)).join(", ")} s of 25, at both ends of the rail`);
}

async function shipAsBefore(page, notes) {
  const r = await page.evaluate(async () => {
    await L.open("sink-the-signal");
    while (SLMissions.taskType !== "escape") SLMissions.debugSkip();
    __G.enemies.clear();
    L.said.length = L.blasts.length = L.played.length = 0;
    const out = { text: SLMissions.text };
    const at = T.marker("detonator").pos;
    T.place(at.x, 0, at.z + 0.8);
    L.pass(0.1);
    out.prompt = SLMissions.prompt[0];
    L.hold(1.3);
    out.early = L.state().bar;
    L.hold(1.6);
    out.lit = L.state();
    out.said = L.said.slice();
    T.place(9, 0, 3.1);
    L.blasts.length = 0;
    L.pass(10);
    out.lean = SLShip.lean;
    out.half = L.state();
    out.blasts = L.blasts.map(({ at, player }) => Math.hypot(at.x - player.x, at.z - player.z));
    out.voices = L.played.filter((name) => name.startsWith("voice_"));
    return out;
  });
  assert.deepEqual([r.text, r.prompt, r.early], ["Light the fuses in the control room", "Light the fuses", null]);
  assert.match(r.lit.text, /^Get to the bow ladder — \d+s$/);
  assert.ok(r.said.includes("Fuses lit — 20 seconds") && r.said.includes("Down the ladder. Now."), JSON.stringify(r.said));
  assert.match(r.half.bar, /^Ship going down — \d+s/);
  assert.ok(r.lean > 3 && r.lean < 4.2, `the ship leans ${r.lean} degrees after half the time`);
  assert.ok(r.blasts.length >= 2 && r.blasts.every((d) => d > 9 && d < 18), `explosions at ${r.blasts}`);
  assert.deepEqual(r.voices, []);
  notes.push("the ship's escape has 20 s and the same texts, hold, lean and explosions as before");
}

async function installEnding(page) {
  await page.evaluate(() => {
    const G = __G;
    const round = (v) => +v.toFixed(4);
    const names = (o) => o.children.map((c) => [c.name || c.type, c.visible]);
    window.E = {
      look() {
        const { camera, render, level, backdrop, ground, explosives } = G;
        const boat = backdrop.boat;
        const set = G.scene.getObjectByName("quay");
        return {
          fov: camera.fov,
          exposure: render.exposure,
          tint: render.post.tint.slice(),
          saturation: +render.post.saturation.toFixed(1),
          sun: round(render.sun.intensity),
          land: ground.rain.material.uniforms.uLand.value.toArray(),
          isle: ground.rain.material.uniforms.uIsle.value.toArray(),
          shown: [level.root.visible, explosives.root.visible, backdrop.root.visible, ...names(backdrop.root).map(([, on]) => on)],
          ground: [level.root, explosives.root, G.scene.getObjectByName("bosses")].map((o) => [...o.position.toArray(), ...o.rotation.toArray().slice(0, 3)].map(round)),
          moored: level.root.getObjectByName("moored-boat")?.visible,
          boat: [boat.position.x, boat.position.z, ...boat.rotation.toArray().slice(0, 3)].map(round),
          ropes: boat.getObjectByName("mooring").visible,
          set: set?.visible ?? null,
          people: set ? CREW_OF(set).map((o) => [...o.position.toArray(), o.rotation.y].map(round)) : null,
          island: SLIsland.amount,
          caption: document.querySelector(".sl-scene-text")?.textContent || "",
          fogged: G.scene.children.filter((o) => o.isLight).map((o) => [o.name || o.type, o.visible]),
        };
      },
      async toJetty() {
        await L.toEscape();
        L.light();
        const before = E.look();
        const { x, z } = G.level.extraction.pos;
        T.place(x + 1, 0.6, z);
        T.god();
        blown.length = 0;
        E.bangs = L.blasts.length;
        for (let i = 0; i < 20 && G.game.state === "playing"; i++) T.sim(1, 0.02);
        return before;
      },
      at(time) {
        const steps = Math.round((time - E.time) / 0.05);
        T.sim(steps);
        E.time += steps * 0.05;
      },
      time: 0,
      bangs: 0,
    };
    const blown = L.blown;
    window.CREW_OF = (set) => ["Mara", "Ilya", "Edda", "Noor"].map((name) => set.getObjectByName(name));
  });
}

async function ending(page, notes) {
  await installEnding(page);
  const r = await page.evaluate(async () => {
    const G = __G;
    const out = {};
    const V = G.THREE.Vector3;
    const states = [];
    G.events.on("game:state", ({ state }) => states.push(state));
    const before = await E.toJetty();
    out.start = G.game.state;
    out.scene = SLScenes.active;
    const set = G.scene.getObjectByName("quay");
    out.hidden = before.set;
    let triangles = 0;
    let lights = 0;
    set.traverse((o) => {
      if (o.isLight) lights++;
      if (o.isMesh) triangles += ((o.geometry.index || o.geometry.attributes.position).count / 3) * (o.count ?? 1);
    });
    out.triangles = triangles;
    out.lights = lights;
    E.time = 0;
    const mast = [];
    const spot = new V(21.5, 29, -31);
    const house = new V(1, 3, 24);
    const inView = (at) => {
      G.camera.updateMatrixWorld();
      const p = at.clone().project(G.camera);
      return Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95 && p.z < 1;
    };
    out.sees = [];
    const explosions = [];
    const { explosion } = G.fx;
    G.fx.explosion = (at, size, ...rest) => (explosions.push([E.time, at.distanceTo(house)]), explosion.call(G.fx, at, size, ...rest));
    for (let i = 0; i < 86; i++) {
      E.at(E.time + 0.05);
      mast.push([E.time, L.power()["mast-light"]]);
      i % 20 === 10 && out.sees.push(inView(spot) && inView(house));
    }
    out.explosions = explosions.slice();
    out.mast = mast;
    out.hall = L.power()["hall-lamps"];
    out.dark = [before.exposure, G.render.exposure];
    out.moored = E.look().moored;
    const places = Object.fromEntries(Object.entries({ village: [-24, 3], range: [-13, -20], cliff: [-15, -31], hall: [15, -1], works: [38, 8], headland: [24, -30], generator: [1, 24] }).map(([name, [x, z]]) => [name, new V(x, 0, z)]));
    const hit = new Set();
    const highest = () => new G.THREE.Box3().setFromObject(G.level.root).max.y;
    out.stood = highest();
    G.fx.explosion = (at, size, ...rest) => {
      for (const [name, place] of Object.entries(places)) Math.hypot(at.x - place.x, at.z - place.z) < 13 && hit.add(name);
      at.y < G.physics.area.seaY && hit.add("under the sea");
      return explosion.call(G.fx, at, size, ...rest);
    };
    E.at(7.5);
    out.half = highest();
    E.at(10.95);
    G.fx.explosion = explosion;
    out.hit = [...hit].sort();
    out.sunk = highest() - G.physics.area.seaY;
    out.last = G.render.post.fade;
    E.at(11.35);
    out.black = { fade: G.render.post.fade, text: document.querySelector(".sl-scene-text").textContent, shown: document.querySelector(".sl-scene-text").getClientRects().length };
    E.at(12.4);
    out.day = { ...E.look(), fade: G.render.post.fade };
    out.met = {};
    const at = new V();
    while (E.time < 17.55) {
      E.at(E.time + 0.1);
      for (const [i, one] of CREW_OF(set).entries()) {
        const face = one.getObjectByName("face").getWorldPosition(at).clone();
        const towards = one.getObjectByName("face").getWorldDirection(new V());
        const facing = towards.dot(G.camera.position.clone().sub(face).normalize());
        inView(face) && facing > 0.3 && face.distanceTo(G.camera.position) < 6 && (out.met[i] ??= +E.time.toFixed(1));
      }
    }
    const far = set.getObjectByName("far-boat");
    out.far = [];
    for (const time of [18.3, 18.9, 19.5]) {
      E.at(time);
      far.getWorldPosition(at);
      out.far.push([inView(at), +at.distanceTo(G.camera.position).toFixed(0), CREW_OF(set).some((one) => inView(one.getObjectByName("face").getWorldPosition(new V())))]);
    }
    out.glow = 0;
    far.traverse((o) => {
      if (o.isLight) out.glow++;
      if (o.isMesh) out.glow += Math.max(...(o.material.emissive ? o.material.emissive.toArray() : [0]), o.material.isMeshBasicMaterial ? Math.max(...o.material.color.toArray()) - 0.1 : 0) > 0 ? 1 : 0;
    });
    E.at(20.4);
    out.lateFade = G.render.post.fade;
    out.still = G.game.state;
    E.at(20.6);
    out.after = G.game.state;
    out.states = states.slice();
    out.restored = E.look();
    out.before = before;
    out.blown = L.blown.length;
    out.events = L.blasts.length - E.bangs;
    T.sim(80);
    out.screen = T.screen();
    out.said = L.said.slice();
    return out;
  });
  assert.deepEqual([r.start, r.scene, r.hidden], ["scene", ID, false], "the scene after the escape");
  assert.ok(r.triangles > 2000 && r.triangles <= 60000, `the quay set has ${r.triangles} triangles`);
  assert.equal(r.lights, 0, "a light in the set");
  assert.deepEqual(r.sees, Array(r.sees.length).fill(true), "the mast light or the generator house is out of the picture");
  const first = Math.min(...r.explosions.map(([time]) => time));
  assert.ok(first > 0.8 && first < 3 && r.explosions.slice(0, 5).every(([, off]) => off < 7), JSON.stringify(r.explosions));
  const lit = r.mast.filter(([time, on]) => time < first && on > 0);
  const out = r.mast.filter(([time, on]) => time < first && on === 0);
  assert.ok(lit.length > 5 && out.length > 3, `the mast light does not flicker: ${lit.length} on, ${out.length} off`);
  assert.deepEqual(r.mast.filter(([time, on]) => time > first + 1 && on > 0), [], "the mast light comes back");
  assert.equal(r.hall, 0, "the hall lamps are on");
  assert.deepEqual(r.hit, ["cliff", "generator", "hall", "headland", "range", "village", "works"], "the explosions leave a part of the island out");
  assert.ok(r.stood > 20 && r.half < r.stood - 3, `the island stands ${r.stood} m high, then ${r.half} m`);
  assert.ok(r.sunk < -0.5 && r.last === 0, `${r.sunk} m of the island are above the sea before the picture goes black`);
  assert.ok(r.dark[1] < r.dark[0] * 0.75, "the island does not go dark");
  assert.equal(r.moored, false, "the boat is still at the jetty");
  assert.deepEqual(r.black, { fade: 1, text: "05:42", shown: 1 });
  assert.equal(r.day.caption, "");
  assert.ok(r.day.fade < 0.2 && r.day.exposure > r.before.exposure && r.day.set === true, JSON.stringify(r.day));
  assert.deepEqual([r.day.shown[0], r.day.isle[0]], [false, 0], "the island is still there at the port");
  const met = Object.values(r.met);
  assert.deepEqual(Object.keys(r.met), ["0", "1", "2", "3"], `faces seen: ${JSON.stringify(r.met)}`);
  assert.deepEqual(met, [...met].sort((a, b) => a - b), "the order on the quay");
  assert.ok(r.far.every(([seen, away, people]) => seen && away > 100 && !people), `the other boat: ${JSON.stringify(r.far)}`);
  assert.equal(r.glow, 0, "the other boat shows a light");
  assert.ok(r.lateFade > 0.85);
  assert.deepEqual([r.still, r.after, r.states.slice(-2)], ["scene", "complete", ["scene", "complete"]]);
  assert.deepEqual(r.restored, r.before, "after the whole scene");
  assert.deepEqual([r.blown, r.events], [0, 0], "the scene sets off barrels or sends an explosion event");
  assert.equal(r.screen, "complete");
  notes.push(`the ending: ${r.triangles} triangles, faces at ${met.join(", ")} s, the other boat ${r.far[0][1]} m away without a light`);
}

async function endingSkipped(page, notes) {
  const small = page.viewportSize();
  const skipped = [];
  await page.evaluate(async () => {
    await E.toJetty();
    E.time = 0;
    E.at(0.2);
  });
  await page.mouse.move(240, 135);
  await page.mouse.click(240, 135);
  await page.mouse.down({ button: "right" });
  await page.mouse.up({ button: "right" });
  await page.keyboard.press("Space");
  const early = await page.evaluate(() => {
    const { padPress } = __G.input;
    document.querySelector(".sl-scene").dispatchEvent(new Event("touchend", { bubbles: true, cancelable: true }));
    const { state } = __G.game;
    SLScenes.stop();
    return { state, padPress: !!padPress };
  });
  assert.equal(early.state, "scene", "a click, the release of the aim button, a key or a tap at 0.2 s throws the ending away");

  for (const time of [1.6, 5.5, 9, 14, 20.4, "resized"]) {
    const before = await page.evaluate(async (time) => {
      const look = await E.toJetty();
      E.time = 0;
      E.at(time === "resized" ? 7 : time);
      return look;
    }, time);
    if (time === "resized") {
      await page.setViewportSize({ width: 620, height: 270 });
      await page.waitForFunction(() => Math.abs(__G.camera.aspect - 620 / 270) < 0.02);
      await page.evaluate(() => T.sim(10));
    }
    await page.keyboard.press("Space");
    const after = await page.evaluate(() => {
      const state = __G.game.state;
      const look = E.look();
      const shown = document.querySelector(".sl-scene").hidden;
      T.sim(80);
      return { state, look, shown, screen: T.screen(), power: L.power() };
    });
    assert.deepEqual([after.state, after.shown, after.screen], ["complete", true, "complete"], `skipping at ${time}`);
    assert.deepEqual(after.look, before, `skipped at ${time}`);
    assert.equal(after.power["mast-light"], 0, "the mast light is on in the results");
    skipped.push(time);
  }
  await page.setViewportSize(small);
  await page.waitForFunction(() => Math.abs(__G.camera.aspect - 480 / 270) < 0.02);

  const died = await page.evaluate(async () => {
    await L.toEscape();
    L.light();
    __G.player.invulnerable = false;
    __G.player.damage(1e4, null, "fail");
    const seen = new Set();
    for (let i = 0; i < 120; i++) {
      T.sim(1);
      seen.add(SLScenes.active);
    }
    return [T.screen(), ...seen];
  });
  assert.deepEqual(died, ["dead", null], "dying plays the scene");
  notes.push(`skipped at ${skipped.join(", ")}: everything is back; dying plays no scene`);
}

async function endingLeavesNothing(page, notes) {
  const r = await page.evaluate(async () => {
    const G = __G;
    const run = async (id) => {
      await T.start(id, { quiet: true });
      T.finishIntro();
      const { fogged, ...look } = E.look();
      const root = G.level.root;
      let meshes = 0;
      for (const part of G.scene.children) ["enemies", "variants"].includes(part.name) || part.traverse((o) => o.isMesh && meshes++);
      return { ...look, fogged, people: null, area: SLAreas.current, root: root.visible, meshes, power: L.power() };
    };
    const holdout = async () => {
      SLCampaign.state.holdoutArea = "island";
      await G.game.start({ skipIntro: true, mode: "holdout" });
      const { fogged, ...look } = E.look();
      const land = [];
      for (const [x, z] of [[-40, 5], [0, 0], [30, -18], [1, 24]]) land.push(+G.physics.groundHeight(x, z, 20).toFixed(3));
      const seen = { ...look, fogged, area: SLAreas.current, mode: G.game.run.mode, root: G.level.root.visible, lamps: G.level.shedLights.map((o) => o.intensity), land, power: L.power() };
      SLCampaign.state.holdoutArea = "yard";
      G.game.start({ skipIntro: true, mode: "mission" });
      return seen;
    };
    const out = { island: [], yard: [], ship: [] };
    out.yard.push(await run("first-light"));
    out.ship.push(await run("quiet-boarding"));
    out.island.push(await run("assembly-line"));
    out.holdout = await holdout();
    await E.toJetty();
    out.built = E.look().set;
    E.time = 0;
    E.at(15);
    SLScenes.skip();
    out.island.push(await run("assembly-line"));
    await E.toJetty();
    E.time = 0;
    E.at(7);
    out.yard.push(await run("first-light"));
    out.ship.push(await run("quiet-boarding"));
    await E.toJetty();
    E.time = 0;
    E.at(8);
    out.again = await run("last-signal");
    await E.toJetty();
    E.time = 0;
    E.at(9);
    SLScenes.skip();
    out.island.push(await holdout());
    return out;
  });
  assert.equal(r.built, false, "the quay set is not hidden before the scene");
  for (const area of ["yard", "ship", "island"]) {
    assert.equal(r[area][0].set, null, `the quay set exists in another operation (${area})`);
    assert.deepEqual(r[area][1], r[area][0], `the ${area} after the ending`);
  }
  const held = r.island.pop();
  assert.deepEqual([held.area, held.mode, held.set, held.lamps.length], ["island", "holdout", null, 4]);
  assert.ok(held.power["mast-light"] > 0 && held.power["hall-lamps"] > 0 && held.lamps.every((power) => power > 0), "Holdout starts without power");
  assert.deepEqual(held, r.holdout, "Holdout on the island after the ending");
  assert.equal(r.again.set, false);
  assert.ok(r.again.power["mast-light"] > 0 && r.again.power["hall-lamps"] > 0, "the power is off in the next run");
  notes.push("the yard, the ship and the island look the same before and after the ending, and the set exists in operation 18 only");
}

async function crew(page, notes) {
  const r = await page.evaluate(async (names) => {
    const { THREE } = __G;
    await L.open();
    const set = __G.scene.getObjectByName("quay");
    const look = (one) => {
      const materials = new Set();
      const colors = [];
      one.traverse((o) => o.isMesh && materials.add(o.material));
      for (const m of materials) colors.push(m.color.getHex());
      const face = one.getObjectByName("face");
      const { data } = face.material.map.image.getContext("2d").getImageData(320 - 160, 130, 320, 200);
      let sum = 0;
      for (let i = 0; i < data.length; i += 97) sum = (sum * 31 + data[i]) >>> 0;
      return { face: sum, shape: Array.from(face.geometry.attributes.position.array.slice(9000, 9060)).map((v) => v.toFixed(4)).join(), hat: !!one.getObjectByName("hat"), vest: colors.includes(0xff7a12), blue: colors.includes(0x1d2a44) };
    };
    return { quay: names.map((name) => look(set.getObjectByName(name))), hostages: names.map((name) => look(SLPeople.build(THREE, name))) };
  }, CREW);
  for (const [where, list] of Object.entries(r)) {
    assert.equal(new Set(list.map((p) => p.face)).size, 4, `${where}: two faces look the same`);
    assert.deepEqual([list[3].hat, list[3].vest, list[3].blue], [false, false, true], `${where}: what Noor wears`);
  }
  for (const one of r.hostages.slice(0, 3)) assert.deepEqual([one.hat, one.vest, one.blue], [true, true, false], "the older hostages changed");
  notes.push("four people with different faces; Noor wears a plain dark blue jacket and no helmet, also as a hostage");
}

async function brokenQuay(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1", q: "low" }, viewport: { width: 480, height: 270 } });
  await page.evaluate(helpers);
  const r = await page.evaluate(async () => {
    const G = __G;
    const sets = () => G.scene.children.filter((o) => o.name === "quay").length;
    const look = () => {
      const { root } = G.level;
      return [root.visible, G.backdrop.root.visible, root.getObjectByName("moored-boat").visible, G.camera.fov, G.render.exposure];
    };
    const finish = async () => {
      await L.toEscape();
      while (SLMissions.active) SLMissions.debugSkip();
      G.enemies.clear();
      const before = look();
      const { x, z } = G.level.extraction.pos;
      T.place(x + 1, 0.6, z);
      T.god();
      const states = [];
      for (let i = 0; i < 500 && G.game.state !== "complete"; i++) {
        T.sim(1);
        states.at(-1) === G.game.state || states.push(G.game.state);
      }
      return { sets: sets(), states, before, after: look() };
    };
    const { build } = SLPeople;
    SLPeople.build = () => {
      throw new Error("broken on purpose");
    };
    const broken = await finish();
    SLPeople.build = build;
    await T.start("first-light", { quiet: true });
    const left = sets();
    return { broken, left, healthy: await finish() };
  });
  await page.close();
  assert.equal(r.broken.sets, 0, "a half-built quay set stays in the scene");
  assert.deepEqual(r.broken.states, ["complete"], "without its set the scene has to go straight to the results");
  assert.deepEqual(r.broken.after, r.broken.before, "a missing set leaves something changed");
  assert.equal(r.left, 0);
  assert.equal(r.healthy.sets, 1);
  assert.deepEqual(r.healthy.states.slice(-2), ["scene", "complete"]);
  assert.equal(errors.length, 1, `one line about the broken set, not ${JSON.stringify(errors)}`);
  assert.match(errors[0], /broken on purpose/);
  notes.push("a quay set that cannot be built is reported, leaves nothing behind and the results follow at once; the next run has the scene again");
}

async function endingShaders(browser, notes) {
  const { page, errors } = await openGame(browser, { params: { unlockall: "1", q: "low" }, viewport });
  const r = await page.evaluate(async () => {
    const G = __G;
    const programs = () => G.renderer.info.programs.map((p) => p.cacheKey);
    const frames = async (count) => {
      const giveUp = performance.now() + 60000;
      for (const until = window.__frames + count; window.__frames < until; ) {
        if (performance.now() > giveUp) throw new Error("the scene stopped drawing");
        await new Promise((done) => setTimeout(done, 30));
      }
    };
    await T.start("last-signal", { quiet: true });
    await frames(3);
    const seen = new Set(programs());
    const requests = performance.getEntriesByType("resource").length;
    while (SLMissions.active) SLMissions.debugSkip();
    G.enemies.clear();
    const { x, z } = G.level.extraction.pos;
    T.place(x + 1, 0.6, z);
    T.god();
    for (let i = 0; i < 40 && G.game.state === "playing"; i++) T.sim(1);
    const played = SLScenes.active;
    for (const steps of [20, 30, 40, 40, 40, 40, 40, 50, 40, 20]) {
      T.sim(steps);
      await frames(2);
    }
    const out = { played, state: G.game.state, late: programs().filter((key) => !seen.has(key)).length, loaded: performance.getEntriesByType("resource").length - requests };
    const own = new Set();
    for (const name of ["Mara", "Ilya", "Edda", "Noor"]) G.scene.getObjectByName("quay").getObjectByName(name).traverse((o) => o.isMesh && own.add(o.material));
    out.own = own.size;
    out.freed = out.shared = 0;
    for (const material of own) {
      material.addEventListener("dispose", () => out.freed++);
      material.map?.addEventListener("dispose", () => out.shared++);
    }
    await new Promise((bakersFreed) => setTimeout(bakersFreed, 4200));
    await frames(2);
    SLScenes.stop();
    const kept = new Set(programs());
    await T.start("assembly-line", { quiet: true });
    await frames(3);
    for (const key of programs()) kept.delete(key);
    out.lost = kept.size;
    return out;
  });
  assert.ok(r.own > 20, `${r.own} materials`);
  assert.deepEqual([r.freed, r.shared, r.lost], [r.own, 0, 0], "materials of the four people stay in memory, or a shader or a face that hostages use goes with them");
  assert.deepEqual([r.played, r.state, r.late, r.loaded], [ID, "scene", 0, 0], "a shader or a file comes during the ending");
  assert.deepEqual(errors, []);
  await page.close();
  notes.push("no shader and no file loads during the ending on Low");
}

const parts = [entry, bossFirst, credits, holds, countdown, markers, leaving, wayBack, pastTheWreck, shipAsBefore, ending, endingSkipped, endingLeavesNothing, crew];

async function credits(page, notes) {
  const r = await page.evaluate(async () => {
    const { THREE, combat, enemies, events, hud, player } = __G;
    const down = new THREE.Vector3(0, 0, -1);
    const marks = [];
    const kills = [];
    const { hitmarker } = hud;
    hud.hitmarker = (kind) => (marks.push(kind), hitmarker.call(hud, kind));
    events.on("enemy:killed", ({ enemy }) => enemy.isBoss && kills.push(enemy.kind));
    const last = async (hit) => {
      await L.open();
      T.place(22, 0, 21.5);
      for (let i = 0; i < 200 && !SLBosses.list[0]; i++) (T.god(), L.quiet(), T.sim(1));
      const boss = SLBosses.list[0];
      for (let i = 0; i < 3000 && boss.hp > 20; i++) {
        T.god();
        const part = boss.hitParts().find((p) => p.open);
        part && boss.damage(Math.min(300, boss.hp - 10), part.center, down, part.part);
        T.sim(1);
      }
      marks.length = kills.length = 0;
      const before = combat.stats.kills;
      hit(boss, boss.hitParts().find((p) => p.open));
      const now = [boss.beaten, boss.alive, marks.join(), kills.length];
      for (let i = 0; i < 1200 && boss.alive; i++) (T.god(), T.sim(1));
      await new Promise((done) => setTimeout(done, 20));
      const run = SLStats.current;
      return { now, after: [boss.alive, marks.join(), kills.join()], kills: combat.stats.kills - before, log: run.kills.heron, by: run.killsBy, guns: Object.fromEntries(Object.entries(run.guns).map(([id, g]) => [id, g.kills])) };
    };
    const gun = (id) => (boss, part) => combat.hitEnemy({ enemy: boss, part: part.part, point: part.center.clone(), dist: 14 }, down, { damage: 100, shot: { id: 91, gun: id, ads: true } });
    const out = {
      gun: await last(gun("lr3")),
      launcher: await last((boss, part) => SLThrow.blast(part.center.clone(), { radius: 5, damage: 400, size: 1, source: "launcher", shot: { id: 92, gun: "gl4", ads: false, origin: player.eye.clone() } })),
      frag: await last((boss, part) => SLThrow.blast(part.center.clone(), { radius: 5, damage: 400, size: 1, source: "frag" })),
    };
    hud.hitmarker = hitmarker;
    enemies.clear();
    __G.level.climb.set(false);
    return out;
  });
  for (const [name, by] of [["gun", "lr3"], ["launcher", "gl4"], ["frag", "frag"]]) {
    const one = r[name];
    const told = `${name}: ${JSON.stringify(one)}`;
    assert.deepEqual(one.now, [true, true, "kill", 0], `the hit that ends it: ${told}`);
    assert.deepEqual(one.after, [false, "kill", "heron"], `after the container lies: ${told}`);
    assert.deepEqual([one.kills, one.log, one.by], [1, 1, { [by]: 1 }], `who gets the kill: ${told}`);
  }
  assert.deepEqual([r.gun.guns.lr3, r.launcher.guns.gl4], [1, 1], "kills of the guns");
  notes.push("the Heron's kill counts once, for the gun, launcher or grenade of the last hit, which shows the kill marker at once");
}

module.exports = {
  name: "last-signal",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1", q: "low" }, viewport });
    await page.evaluate(helpers);
    for (const part of parts) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    await endingShaders(browser, notes);
    await brokenQuay(browser, notes);
    return notes;
  },
};
