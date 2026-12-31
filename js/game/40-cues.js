const SLCues = (() => {
  const TAU = Math.PI * 2;
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

  const BOSS = {
    bars: 8,
    roots: [38, 38, 34, 34, 38, 38, 39, 33],
    bass: [0, 3, 6, 8, 10, 11, 14],
    toms: [0, 6, 12],
    clangs: [4, 12],
    level: 0.1,
  };

  function bossLoop(sr) {
    const out = new Float32Array(Math.round(BOSS.bars * Ci.bar * sr));
    const add = (at, length, sample) => {
      const start = Math.round(at * sr);
      const count = Math.round(length * sr);
      for (let i = 0; i < count; i++) out[(start + i) % out.length] += sample(i / sr, i / count);
    };
    BOSS.roots.forEach((root, bar) => {
      const at = (step) => bar * Ci.bar + step * Ci.s16;
      for (const step of BOSS.bass) {
        const f = hz(root + (step === 11 ? 12 : 0));
        const accent = step % 8 === 0 ? 1 : 0.7;
        add(at(step), 0.26, (t) => {
          const saw = 2 * ((t * f) % 1) - 1;
          const sub = Math.sin(TAU * f * t);
          return Math.tanh(2.4 * (0.55 * saw * Math.exp(-t / 0.07) + sub)) * Math.exp(-t / 0.11) * Math.min(1, t / 0.004) * 0.5 * accent;
        });
      }
      for (const step of BOSS.toms)
        add(at(step), 0.5, (t) => Math.sin(TAU * (46 * t - 5.2 * Math.exp(-t / 0.06))) * Math.exp(-t / 0.15) * Math.min(1, t / 0.002) * (step ? 0.55 : 0.9));
      for (const step of BOSS.clangs)
        add(at(step), 0.6, (t) => (Math.sin(TAU * 523 * t) + 0.7 * Math.sin(TAU * 811 * t) + 0.5 * Math.sin(TAU * 1373 * t)) * Math.exp(-t / 0.09) * Math.min(1, t / 0.002) * 0.07);
    });
    add(4 * Ci.bar, 4 * Ci.bar, (t, k) => {
      const tremolo = 0.6 + 0.4 * Math.sin(TAU * 6.4 * t);
      const swell = k ** 1.6 * Math.min(1, (1 - k) / 0.04);
      return (Math.sin(TAU * hz(69) * t) + Math.sin(TAU * hz(70) * t) + 0.5 * Math.sin(TAU * hz(57) * t)) * tremolo * swell * 0.07;
    });
    return Mu([out], BOSS.level)[0];
  }

  function phrase(notes, length) {
    return (sr) => {
      const out = new Float32Array(Math.round(length * sr));
      for (const [at, midi, level, decay] of notes) {
        const f = hz(midi);
        const start = Math.round(at * sr);
        for (let i = start; i < out.length; i++) {
          const t = (i - start) / sr;
          const body = Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * 2 * f * t) * Math.exp(-t / 0.12) + 0.18 * Math.sin(TAU * 3.01 * f * t) * Math.exp(-t / 0.06);
          out[i] += body * level * Math.min(1, t / 0.006) * Math.exp(-t / decay);
        }
      }
      return out;
    };
  }

  const VOWELS = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [290, 2250, 3000], o: [570, 840, 2410], u: [320, 870, 2240], x: [500, 1450, 2500] };
  const SPEAKERS = { mara: { pitch: 208, tract: 1.16 }, ilya: { pitch: 118, tract: 1 }, edda: { pitch: 176, tract: 1.1 }, noor: { pitch: 152, tract: 1.05 } };
  const WORDS = {
    hurt: [{ breath: 0.03 }, { from: "a", to: "x", time: 0.3, pitch: [1.6, 1.02], loud: 1 }],
    hey: [{ breath: 0.06 }, { from: "e", to: "i", time: 0.27, pitch: [1.28, 0.96], loud: 1 }],
    wait: [{ from: "u", to: "e", time: 0.12, pitch: [1.2, 1.42], loud: 0.9 }, { from: "e", to: "i", time: 0.2, pitch: [1.42, 1.1], loud: 1 }, { stop: 0.05 }],
    help: [{ breath: 0.06 }, { from: "e", to: "u", time: 0.26, pitch: [1.5, 1.12], loud: 1 }, { stop: 0.04 }],
    relief: [{ breath: 0.2 }, { from: "o", to: "o", time: 0.14, pitch: [1.02, 1], loud: 0.75 }, { gap: 0.05 }, { from: "e", to: "i", time: 0.26, pitch: [1.1, 0.86], loud: 0.8 }],
  };

  const HARBORMASTER = { pitch: 66, tract: 0.84, pace: 0.108, rest: 0.18 };

  function sentence(text, { pace, rest }) {
    const words = text.toLowerCase().match(/[a-z]+|\./g);
    const out = [];
    let fall = 1.12;
    for (const word of words) {
      if (word === ".") {
        out.push({ gap: rest });
        fall = 1.12;
        continue;
      }
      const clean = /[aeiouy].*[^aeiouy]e$/.test(word) ? word.slice(0, -1) : word;
      for (const [group] of clean.matchAll(/[aeiouy]+|[^aeiouy]+/g)) {
        if (!/[aeiouy]/.test(group)) {
          out.push(/[ptkbdg]/.test(group) ? { stop: 0.03 } : /[sfhc]/.test(group) ? { breath: 0.035 } : { gap: 0.015 });
          continue;
        }
        const [from, to] = [group[0], group.at(-1)].map((c) => (c === "y" ? "i" : c));
        out.push({ from, to: from === to ? "x" : to, time: pace, pitch: [fall, fall * 0.95], loud: 0.95 });
        fall = Math.max(0.86, fall * 0.975);
      }
      out.push({ gap: 0.02 });
    }
    return out;
  }

  const lengthOf = (part) => part.time || part.breath || part.stop || part.gap;

  function speak(speaker, words) {
    return (sr, rnd) => {
      const parts = words.map((p) => ({ ...p, length: lengthOf(p) }));
      const out = new Float32Array(Math.round((parts.reduce((a, p) => a + p.length, 0) + 0.08) * sr));
      const poles = [0, 1, 2].map(() => ({ y1: 0, y2: 0, a: 0, b: 0, c: 0 }));
      const widths = [90, 120, 170];
      const gains = [1, 0.62, 0.3];
      let phase = 0;
      let source = 0;
      let at = 0;
      for (const part of parts) {
        const count = Math.round(part.length * sr);
        const from = VOWELS[part.from || "x"];
        const to = VOWELS[part.to || "x"];
        for (let i = 0; i < count; i++, at++) {
          const k = i / count;
          if ((i & 31) === 0)
            poles.forEach((p, n) => {
              const f = (from[n] + (to[n] - from[n]) * k) * speaker.tract;
              const r = Math.exp((-Math.PI * widths[n]) / sr);
              p.c = -r * r;
              p.b = 2 * r * Math.cos((TAU * f) / sr);
              p.a = 1 - p.b - p.c;
            });
          const noise = rnd() * 2 - 1;
          let drive = 0;
          if (part.time) {
            const f0 = speaker.pitch * (part.pitch[0] + (part.pitch[1] - part.pitch[0]) * k) * (1 + 0.012 * Math.sin(TAU * 5.5 * (at / sr)));
            phase = (phase + f0 / sr) % 1;
            source += ((phase < 0.6 ? Math.sin(Math.PI * (phase / 0.6)) ** 2 : 0) - 0.3 - source) * 0.55;
            drive = (source + noise * 0.05) * part.loud * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.22);
          } else if (part.breath) drive = noise * 0.16 * Math.sin(Math.PI * k);
          else if (part.stop) drive = k > 0.55 ? noise * 0.3 * (1 - k) : 0;
          let y = 0;
          poles.forEach((p, n) => {
            const v = p.a * drive + p.b * p.y1 + p.c * p.y2;
            p.y2 = p.y1;
            p.y1 = v;
            y += v * gains[n];
          });
          out[at] = y;
        }
      }
      return out;
    };
  }

  let speaking = null;
  const harborLines = () => SLOperations.OPS.flatMap((op) => op.tasks).flatMap((task) => task.lines || []);

  function harbormaster(index, text, pos) {
    const secs = sentence(text, HARBORMASTER).reduce((sum, part) => sum + lengthOf(part), 0);
    hush();
    speaking = `voice_harbormaster_${index}`;
    n.audio.play(speaking, { pos, gain: 1.2, jitter: 0 });
    return secs;
  }

  function hush() {
    speaking && n.audio.stop?.(speaking);
    speaking = null;
  }

  function register() {
    Ci.loops.music_boss = BOSS.bars;
    $l.push("music_boss");
    ji.music.layers.music_boss = 1;
    Ir.music_boss = vu(bossLoop, i5);
    Ir.cue_task = Ga(phrase([[0, 62, 0.5, 0.35], [0.16, 69, 0.6, 0.4], [0.32, 74, 0.7, 0.7]], 1.8), 1, Ko, 0.42, 1);
    Ir.cue_signal = Ga(phrase([[0, 81, 0.6, 0.16]], 0.8), 1, Ko, 0.3, 3);
    for (const [who, speaker] of Object.entries(SPEAKERS))
      for (const word of Object.keys(WORDS)) Ir[`voice_${who}_${word}`] = { gen: speak(speaker, WORDS[word]), n: 1, sr: Ko, peak: 0.7, bus: "world", max: 2, pri: 7, ref: 5, roll: 0.5 };
    harborLines().forEach(({ text }, i) => {
      Ir[`voice_harbormaster_${i}`] = { gen: speak(HARBORMASTER, sentence(text, HARBORMASTER)), n: 1, sr: Ko, peak: 0.8, bus: "world", max: 1, pri: 9, ref: 8, roll: 0.4 };
    });
  }

  const BARKS = {
    freed: { word: "relief", every: 0 },
    hit: { word: "hurt", every: 1.6, lineEvery: 14, lines: ["I'm hit!", "They're shooting at me!", "Get them off me!"] },
    low: { word: "help", every: 10, lines: ["I can't take much more of this!", "Please, I need cover!"] },
    spotted: { word: "hey", every: 16, lines: ["They've seen us!", "Contact! Over there!"] },
    lost: { word: "wait", every: 6, lines: ["Wait! Don't leave me!", "Slow down, I lost you!"] },
    boat: { word: "relief", every: 60, lines: ["There's the boat!", "Almost there. Keep going!"] },
    sheltered: { word: "relief", every: 0, lines: ["I'm in. I'll keep my head down.", "Inside. Do what you have to."] },
    released: { word: "hey", every: 0, lines: ["I'm right behind you!", "Let's go, before more of them come!"] },
    ladder: { word: "relief", every: 60, lines: ["There's the ladder!", "That's the bow. Keep going!"] },
  };

  const TASK_CUE_DELAY = 2.8;

  let n = null;
  let clock = 0;
  let taskCue = 0;
  let spoke = {};
  const heard = [];

  const voiceOf = (name) => (SPEAKERS[String(name).toLowerCase()] ? String(name).toLowerCase() : "ilya");

  function ready(key, every) {
    if (spoke[key] != null && clock - spoke[key] < every) return !1;
    spoke[key] = clock;
    return !0;
  }

  function bark(name, kind, pos) {
    const b = BARKS[kind];
    if (!b || !ready(kind, b.every)) return null;
    n.audio.play(`voice_${voiceOf(name)}_${b.word}`, { pos, gain: 1, pitch: 0.96 + Math.random() * 0.08 });
    const line = b.lines && ready(`${kind}:line`, b.lineEvery || 0) ? b.lines[Math.floor(Math.random() * b.lines.length)] : null;
    heard.push({ name, kind, line });
    heard.length > 40 && heard.shift();
    return line && `${name}: “${line}”`;
  }

  function tick(dt) {
    clock += dt;
    if (taskCue <= 0) return;
    taskCue -= dt;
    taskCue <= 0 && n.audio.play("cue_task", { gain: 0.8 });
  }

  function reset() {
    clock = 0;
    hush();
    taskCue = 0;
    spoke = {};
    heard.length = 0;
  }

  function init(game) {
    n = game;
    const music = () => n.audio && n.audio.music;
    const bossMusic = (on) => music() && music().boss && music().boss(on);
    n.events.on("boss:spawn", () => bossMusic(!0));
    n.events.on("boss:dead", () => bossMusic(n.enemies.list.some((e) => e.isBoss && e.alive)));
    n.events.on("player:dead", hush);
    n.events.on("mission:next", () => (taskCue = TASK_CUE_DELAY));
    n.events.on("game:state", (ev) => ev && (ev.state === "intro" || (ev.state === "playing" && ev.prev !== "paused")) && reset());
  }

  register();

  return { init, bark, harbormaster, hush, reset, tick, heard, BARKS };
})();
