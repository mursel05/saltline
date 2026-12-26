const assert = require("assert/strict");
const { openGame } = require("../harness");

const ID = "last-signal";
const CONSOLE = [28, -32];
const LINES = [
  "Breacher. The gates only stayed closed because someone told me to keep the port safe.",
  "There are other ports. They are louder than you think.",
];
const DARK = { rain: 0, exposure: 0.62, saturation: 0.8, sun: 0.25, tint: [0.72, 0.84, 1.15] };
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
        if (name === "mast-light" || name === "hall-lamps") found[name] = o.material.isMeshBasicMaterial ? Math.max(...o.material.color.toArray()) : glow(o.material);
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
  assert.deepEqual([op.name, op.clock, op.area, op.chapter, op.par], ["Last Signal", "21:15", "island", "Act V \u00B7 Fulmar Island", [450, 630]]);
  assert.deepEqual(op.atmos, DARK);
  assert.deepEqual([op.tasks[0].type, op.tasks[0].kind, op.tasks[0].pos], ["boss", "heron", [38, 12]]);
  const escape = op.tasks[1];
  assert.deepEqual([op.tasks.length, escape.type, escape.pos, escape.seconds, escape.hold, escape.prop, escape.lean], [2, "escape", CONSOLE, 45, 4, "console", undefined]);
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
    out.after17 = ending([...before], "assembly-line");
    out.after18 = ending([...before, id], id);
    SLCampaign.state.cleared = cleared;
    return out;
  }, ID);
  assert.equal(card.opens, true, "a save with 17 cleared does not open operation 18");
  assert.match(card.tasks, /Heron/);
  assert.doesNotMatch(card.detail, /Mastiff|fuses|ship/i, "the card talks about another boss or the ship");
  assert.deepEqual(card.pins, [[38, 12], [-60.4, 5]], "the pins of the operation");
  assert.doesNotMatch(card.after17, /campaign complete/i);
  assert.match(card.after18, /^Campaign complete\./);
  notes.push("operation 18 opens after 17, with its own card and pins; the campaign is complete after 18 only");
}

async function bossFirst(page, notes) {
  const r = await page.evaluate(async () => {
    await L.open();
    const { hud, player, level, render } = __G;
    T.place(22, 0, 21.5);
    for (let i = 0; i < 200 && !SLBosses.list[0]; i++) (T.god(), L.quiet(), T.sim(1));
    const boss = SLBosses.list[0];
    const out = { kind: boss.kind, tint: render.post.tint, before: level.climb.object.visible };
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
  assert.deepEqual(r.tint, DARK.tint);
  assert.equal(r.before, false);
  assert.ok(r.thrown > 40, "there is no last throw");
  assert.ok(r.early <= 1, "the boss task goes on after the impact");
  assert.deepEqual([r.next, r.open], ["escape", true], `after the fight: ${JSON.stringify(r)}`);
  assert.deepEqual(r.marker, ["Control house", "CH", 28, 9, -32], "the goal is not on the headland");
  notes.push("the boss task ends with the impact of the last throw, and the way up is open");
}

async function holds(page, notes) {
  const r = await page.evaluate(async () => {
    await L.toEscape();
    const { player } = __G;
    const out = { before: L.power(), prompts: {} };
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
    L.pass(3);
    L.hold(3.6);
    out.again = L.state();
    out.said = L.said.slice();
    out.voices = L.played.filter((name) => name.startsWith("voice_"));
    L.pass(3);
    L.hold(4.2);
    out.lit = L.state();
    out.after = L.power();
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
    return out;
  });
  assert.ok(r.prompts.inside, "nothing to hold in the control house");
  assert.deepEqual({ ...r.prompts, inside: null }, { inside: null, below: null, west: null, south: null, north: null, east: null }, "the console can be used from outside");
  assert.equal(r.short.bar, null, "it is shut down before 4 s");
  assert.deepEqual(r.shortPower, r.before);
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
  assert.match(r.lit.bar, /45s|44s/);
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
    for (let i = 0; i < 30; i++) {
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
    let secs = 30;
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
  assert.ok(r.blasts.length >= 7, `${r.blasts.length} explosions in 30 s`);
  const near = ({ x, z }) => Math.hypot(x - 1, z - 24) < 12 || (Math.abs(x - 15) < 19 && Math.abs(z + 1) < 14);
  assert.deepEqual(r.blasts.filter((b) => !near(b)), [], "an explosion away from the generator house and the hall");
  assert.deepEqual([r.hits, r.blown, r.close], [0, [], []], "the explosions hurt the player or set off a barrel");
  assert.deepEqual(r.skipped, [0, 0], "a spot next to a barrel is used");
  assert.deepEqual([r.failed.state, r.failed.reason], ["dead", wanted.failText]);
  assert.ok(Math.abs(r.failed.secs - 45) < 0.4, `it fails after ${r.failed.secs} s`);
  assert.ok(["complete", "scene"].includes(r.won.state), `reaching the jetty: ${JSON.stringify(r.won)}`);
  notes.push(`it fails after 45 s with its own text, the jetty wins, ${r.blasts.length} explosions in 30 s around the generator house and the hall`);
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
      const { update } = player;
      player.update = function (dt) {
        steps++;
        return update.call(this, dt);
      };
      const walked = T.stride(points, { sprint: true, secs: 8, reach: 0.5 });
      const lost = hurt;
      const from = player.pos.clone();
      const { x, z } = __G.level.extraction.pos;
      const path = physics.nav.findPath(from, new __G.THREE.Vector3(x, 0, z)).map((p) => [p.x, p.z]);
      const rest = T.stride([...path, [x + 1, z]], { sprint: true, secs: 12, reach: 0.6 });
      player.update = update;
      return { missed: [...walked, ...rest].findIndex((p) => !p.there), secs: steps / 60, lost, at: player.pos.toArray(), steps: walked.length };
    };
    const door = [[24.6, -32], [23.6, -29]];
    const climb = await run([...door, [20.4, -22.5], [20.6, -17.5], [27.6, -17.5], [29.4, -19.2], [33, -17.2], [35, -15.4]]);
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
    return { climb, jump, dead: { alive: player.alive, ...L.state() } };
  });
  assert.equal(r.climb.missed, -1, `the way over the container is blocked: ${JSON.stringify(r.climb)}`);
  assert.ok(r.climb.secs <= 38, `the way over the container takes ${r.climb.secs.toFixed(1)} s`);
  assert.equal(r.climb.lost, 0, "the way over the container hurts");
  assert.ok(r.jump.lost >= 40 && r.jump.lost <= 50, `the jump costs ${r.jump.lost}`);
  assert.equal(r.jump.missed, -1, `after the jump: ${JSON.stringify(r.jump)}`);
  assert.equal(r.dead.alive, false);
  assert.match(r.dead.reason || "", /fall/i, "a deadly fall is not named");
  notes.push(`over the container to the jetty in ${r.climb.secs.toFixed(1)} s, with a jump off the cliff ${r.jump.secs.toFixed(1)} s for ${Math.round(r.jump.lost)} health`);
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
    L.pass(15);
    out.lean = SLShip.lean;
    out.half = L.state();
    out.blasts = L.blasts.map(({ at, player }) => Math.hypot(at.x - player.x, at.z - player.z));
    out.voices = L.played.filter((name) => name.startsWith("voice_"));
    return out;
  });
  assert.deepEqual([r.text, r.prompt, r.early], ["Light the fuses in the control room", "Light the fuses", null]);
  assert.match(r.lit.text, /^Get to the bow ladder — \d+s$/);
  assert.ok(r.said.includes("Fuses lit — 30 seconds") && r.said.includes("Down the ladder. Now."), JSON.stringify(r.said));
  assert.match(r.half.bar, /^Ship going down — \d+s/);
  assert.ok(r.lean > 3 && r.lean < 4.2, `the ship leans ${r.lean} degrees after half the time`);
  assert.ok(r.blasts.length >= 3 && r.blasts.every((d) => d > 9 && d < 18), `explosions at ${r.blasts}`);
  assert.deepEqual(r.voices, []);
  notes.push("the ship's escape has the same texts, hold, lean and explosions as before");
}

const parts = [entry, bossFirst, holds, countdown, leaving, wayBack, shipAsBefore];

module.exports = {
  name: "last-signal",
  async run(browser) {
    const notes = [];
    const { page, errors } = await openGame(browser, { params: { unlockall: "1", step: "1", q: "low" }, viewport });
    await page.evaluate(helpers);
    for (const part of parts) await part(page, notes);
    assert.deepEqual(errors, []);
    await page.close();
    return notes;
  },
};
