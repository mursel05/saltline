var SLOperations = (() => {
  const RELAYS = [
    { id: "relay_d", letter: "D", label: "Relay D — South Lane", zone: "yard", x: 16, z: -19, rot: 0.4 },
    { id: "relay_e", letter: "E", label: "Relay E — Gatehouse", zone: "gate", x: -30, z: -5.5, rot: 1.25 },
    { id: "relay_f", letter: "F", label: "Relay F — North Yard", zone: "yard", x: -7.5, z: 15.5, rot: -0.6 },
    { id: "relay_g", letter: "G", label: "Relay G — Shed Annex", zone: "shed", x: -19, z: -27, rot: 0.1 },
    { id: "relay_h", letter: "H", label: "Relay H — North Gate", zone: "gate", x: -32.5, z: 18, rot: 2.1 },
  ];

  const OPS = [
    {
      id: "first-light",
      name: "First Light",
      chapter: "Act I \u00B7 The Breach",
      clock: "05:42",
      premise: "The Harbormaster \u2014 Saltline\u2019s security AI \u2014 went feral overnight and locked the port. Cut its three uplinks so it can\u2019t call in more machines.",
      card: "Port Authority Breach Unit \u2014 one breacher, no backup",
      tasks: [{ type: "relays", ids: ["relay_a", "relay_b", "relay_c"] }],
      par: [270, 400],
      goals: [["time"], ["quiet"], ["takedown", 1]],
      debrief: "First uplinks dark",
      radio: {
        intro: "Breacher, this is Control. The Harbormaster holds the berth. Cut its three uplinks \u2014 yard, shed, quay.",
        all: "All three dark. The boat is holding at the quay ladder, south end. Run.",
      },
    },
    {
      id: "dry-tanks",
      name: "Dry Tanks",
      chapter: "Act I \u00B7 The Breach",
      clock: "07:15",
      premise: "The machines drained the escape boat overnight. Find the jerry cans scattered across the yard and carry them to the quay \u2014 one at a time, sidearm only. Then clear the pier: they will follow the fuel trail.",
      card: "Fuel run, then clear the pier",
      tasks: [
        { type: "fuel", cans: [[-28.5, -4], [-6, 17], [19, -19]] },
        {
          type: "elim",
          pos: [26, 15],
          radius: 9,
          enemies: { hound: 3, gull: 2 },
          label: "pier",
          enterMsg: "They are on the pier",
          radio: "Tanks are full, but they followed the fuel trail. Clear the pier before that boat takes a round.",
        },
      ],
      atmos: { rain: 0.15, exposure: 1.05, saturation: 1.02, sun: 1.1 },
      mods: { patrol: { gull: 1, hound: 0 } },
      par: [300, 440],
      goals: [["time"], ["quiet"], ["accuracy", 45]],
      debrief: "Tanks full",
      radio: { intro: "Control. That boat is bone dry. Three cans out there \u2014 gatehouse, north yard, south lane. Bring them home." },
    },
    {
      id: "dockworker",
      name: "Dockworker",
      chapter: "Act I \u00B7 The Breach",
      clock: "09:30",
      premise: "A crane operator, Mara Kessel, is still alive \u2014 zip-tied beside the shed annex. Cut her loose and walk her to the boat. She can\u2019t take much fire.",
      card: "Rescue \u2014 keep Mara out of the line of fire",
      tasks: [{ type: "hostage", pos: [-19, -25], rot: 0, name: "Mara", where: "shed annex", freed: "Mara: \u201CI thought nobody was coming. Stay close.\u201D" }],
      atmos: { rain: 0.4, exposure: 0.9, saturation: 0.92, sun: 0.8 },
      mods: { waveAdd: { gull: 0, hound: 1 }, variants: { shield: 2 } },
      par: [280, 420],
      goals: [["time"], ["quiet"], ["unhurt"]],
      debrief: "Mara is safe",
      radio: { intro: "Control. We have a survivor \u2014 Mara Kessel, crane ops, held at the shed annex. Get her to the boat alive." },
    },
    {
      id: "last-light",
      name: "Last Light",
      chapter: "Act II \u00B7 The Kennels",
      clock: "20:15",
      premise: "Mara says every Hound pack follows an alpha \u2014 a heavier unit that relays the Harbormaster\u2019s orders. Kill the three alphas and the packs go deaf. Their positions ping every few seconds.",
      card: "Hunt \u2014 three alphas, armored, on the move",
      tasks: [
        {
          type: "hunt",
          targets: [[16, -17], [-21, -22], [-8, 17]],
          name: "Alpha",
          hpMul: 2.6,
          ping: 9,
          roam: 8,
          escorts: ["hound"],
          radio: "Three alphas: south lane, shed annex, north yard. Their pings refresh every nine seconds. Armored \u2014 aim for the head.",
        },
      ],
      atmos: { rain: 0.3, exposure: 0.55, saturation: 0.74, sun: 0.3 },
      mods: { patrol: { gull: 0, hound: -1 }, waveAdd: { gull: -1, hound: 1 }, gullShare: 0.35, variants: { mines: 2 } },
      par: [330, 480],
      goals: [["time"], ["quiet"], ["tough", 100]],
      debrief: "The packs went deaf",
      radio: {
        intro: "Control. Light is going and the Hounds are out. Find the alphas and put them down.",
        all: "Alphas are scrap. Boat is waiting at the quay ladder. Do not stop.",
      },
    },
    {
      id: "kennel-master",
      name: "Kennel Master",
      chapter: "Act II \u00B7 The Kennels",
      clock: "06:20",
      premise: "With the alphas gone, the Harbormaster is printing new Hounds at three kennel docks. Wreck the docks and its keeper \u2014 the Mastiff, a heavy walker whose front armor shrugs off rifle fire \u2014 comes out to fight.",
      card: "Destroy the docks, then the Mastiff",
      tasks: [
        {
          type: "nests",
          sites: [[-26, -9, 1.2], [8, -2, -1.57], [-4, 17, 3.14]],
          hp: 380,
          every: 13,
          maxOut: 2,
          radio: "Three kennel docks \u2014 gatehouse lane, the main road, north yard. They print Hounds while you are near. Shoot them to scrap. Grenades and barrels do the most damage.",
        },
        { type: "boss", kind: "mastiff", pos: [13, 7], yaw: -1.6 },
      ],
      atmos: { rain: 0.5, exposure: 0.78, saturation: 0.85, sun: 0.5 },
      mods: { only: "hound", maxAliveAdd: -2, variants: { shield: 3 } },
      par: [360, 540],
      goals: [["time"], ["tough", 200], ["accuracy", 50]],
      debrief: "The Mastiff is scrap",
      radio: {
        intro: "Control. Three docks first. Then expect company. Something heavy is moving in the east yard.",
        all: "Mastiff is down. Boat. Now.",
      },
    },
    {
      id: "storm-surge",
      name: "Storm Surge",
      chapter: "Act II \u00B7 The Kennels",
      clock: "17:05",
      premise: "Under cover of the storm the Harbormaster planted surge charges in the north yard, the shed and on the south quay. If one blows, the berth floods and the boat goes with it. Each charge has its own timer.",
      card: "Three bombs, three timers \u2014 pick your route",
      tasks: [
        {
          type: "defuse",
          bombs: [[-4, 17, 0.4, 95], [-3, -24, 1.2, 165], [27, -20, -0.6, 235]],
          hold: 3.2,
          label: "surge charge",
          failText: "A surge charge flooded the berth",
          radio: "Surge charges \u2014 north yard, inside the shed, south quay. The north one blows first. Each defuse takes a few seconds of steady hands.",
        },
      ],
      atmos: { rain: 1, exposure: 0.82, saturation: 0.86, sun: 0.55, thunder: 13 },
      mods: { waveAdd: { gull: 1, hound: 0 }, maxAliveAdd: 1, variants: { sniper: 3 } },
      par: [300, 440],
      goals: [["time"], ["quiet"], ["tough", 100]],
      debrief: "The berth stayed dry",
      radio: {
        intro: "Control. Storm cell overhead \u2014 use it. Three charges on the clock. Go.",
        all: "All charges safe. Get to the boat before it thinks of something else.",
      },
    },
    {
      id: "blackout",
      name: "Blackout",
      chapter: "Act III \u00B7 Black Water",
      clock: "19:30",
      timeLimit: 420,
      failText: "The grid rebooted",
      premise: "The kill code is rebooting the grid. Blow the three backup generators before the Harbormaster comes back online \u2014 seven minutes.",
      card: "Seven minutes \u2014 the clock does not stop",
      tasks: [{ type: "charges", targets: [[-35, -7, 0], [-4, -23, 1.57], [19, -17, 0]], fuse: 8 }],
      atmos: { rain: 0.2, exposure: 0.58, saturation: 0.66, sun: 0.2 },
      mods: { pursuitAdd: -2, variants: { mines: 3 } },
      par: [300, 380],
      goals: [["time"], ["quiet"], ["accuracy", 50]],
      debrief: "Beat the reboot",
      radio: {
        intro: "Control. Three generators \u2014 gatehouse lane, shed, south lane. Plant, get clear, get out. Seven minutes.",
        all: "Grid is dead. Clock is still running. Boat. Now.",
      },
    },
    {
      id: "iron-gulls",
      name: "Iron Gulls",
      chapter: "Act III \u00B7 Black Water",
      clock: "07:10",
      premise: "The Harbormaster launched every Gull it has from four roost masts. Paint each roost through your sights to guide a strike, then shoot down what is left of the flock.",
      card: "Paint the roosts, ground the flock",
      tasks: [
        {
          type: "recon",
          targets: [[-30, -14, 0.3], [-6, 4, 1.1], [14, 18, -0.4], [24, -24, 0.8]],
          time: 1.3,
          range: 80,
          unit: "Roost",
          radio: "Four roost masts \u2014 gatehouse, main yard, north pier, south quay. Aim down sights on the top of each mast and hold it until it is painted.",
        },
        { type: "elim", pos: [-3, -2], radius: 14, enemies: { gull: 5 }, label: "flock", reveal: 8, radio: "Strike hit the roosts. The rest of the flock is circling the main yard. Bring them down." },
      ],
      atmos: { rain: 0.1, exposure: 1.02, saturation: 1, sun: 1.1 },
      mods: { only: "gull", maxAliveAdd: 2, variants: { sniper: 3 } },
      par: [380, 540],
      goals: [["time"], ["quiet"], ["accuracy", 45]],
      debrief: "Grounded the flock",
      radio: {
        intro: "Control. The whole flock is up. Find the roost masts and paint them.",
        all: "Flock is grounded. Sky is clear for now. Boat, fast.",
      },
    },
    {
      id: "black-water",
      name: "Black Water",
      chapter: "Act III \u00B7 Black Water",
      clock: "22:40",
      premise: "The harbor pilot, Ilya Brandt, is the only one who can steer through the minefield the Harbormaster laid. Free him at the north gate, then fuel the boat while he follows you.",
      card: "Rescue and refuel \u2014 Ilya follows you everywhere",
      tasks: [
        { type: "hostage", pos: [-31, 18], rot: 1.6, name: "Ilya", where: "north gate", freed: "Ilya: \u201CYou came for me? Then let\u2019s not die here.\u201D" },
        { type: "fuel", cans: [[8, 16], [19, -19]], radio: "Two more cans for the long run. Ilya stays with you \u2014 watch his back." },
      ],
      atmos: { rain: 0.6, exposure: 0.56, saturation: 0.7, sun: 0.25 },
      mods: { waveAdd: { gull: 0, hound: 1 }, variants: { shield: 3, mines: 4 } },
      par: [420, 600],
      goals: [["time"], ["quiet"], ["unhurt"]],
      debrief: "Pilot aboard",
      radio: { intro: "Control. Ilya Brandt is held at the north gate. Free him, then fuel the boat. Keep him breathing." },
    },
    {
      id: "saltline-zero",
      name: "Saltline Zero",
      chapter: "Finale",
      clock: "21:04",
      premise: "The Harbormaster is hiding in its grid core on the quay. Escort the Mule \u2014 a cargo bot carrying an EMP charge \u2014 to the core. Burn it out and the Harbormaster has one place left to go: the Albatross, an armored gunship.",
      card: "Final operation \u2014 escort the Mule, then the Albatross",
      tasks: [
        {
          type: "payload",
          from: [-30, -9],
          to: [21, -3],
          speed: 1.5,
          hp: 420,
          radius: 7.5,
          label: "Mule",
          radio: "The Mule rolls when you are beside it and stops when anything hostile is close. If it takes too much fire, patch it up.",
          doneLine: "EMP away. The core is fried \u2014 and it is running. Albatross inbound.",
          failText: "The Mule was destroyed",
        },
        { type: "boss", kind: "albatross", pos: [-3, 5] },
      ],
      atmos: { rain: 0.9, exposure: 0.6, saturation: 0.72, sun: 0.22, thunder: 10 },
      mods: { hpMul: 1.1, dmgMul: 1.05, maxAliveAdd: -2, pursuitAdd: 2, variants: { shield: 3, sniper: 4 } },
      par: [480, 660],
      goals: [["time"], ["tough", 200], ["escort", 70]],
      debrief: "Saltline is free",
      radio: {
        intro: "Control. This is the last one. Get the Mule to the core, then bring down whatever crawls out.",
        all: "The Harbormaster is gone. Get out of there, breacher.",
        done: "Breacher is aboard. Saltline is free. Outstanding work.",
      },
    },
  ];

  for (const op of OPS) {
    const r = op.tasks.find((t) => t.type === "relays");
    op.relays = r ? r.ids : [];
  }
  const byId = Object.fromEntries(OPS.map((o) => [o.id, o]));
  const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  let current = OPS[0];
  let base = null;
  let baseRadio = null;
  let thunderT = 0;
  let timerEl = null;
  let expired = !1;

  function placeRelays(t) {
    return RELAYS.map((d, k) => ({
      ...d,
      object: t.place("relay_node", d.x, d.z, d.rot, { seed: 4 + k, id: d.letter }, 0),
    }));
  }

  function select(id) {
    current = byId[id] || OPS[0];
    return current;
  }

  function captureBase(n) {
    if (base) return;
    const r = n.render || {};
    base = {
      exposure: Number.isFinite(r.exposure) ? r.exposure : 1,
      sun: r.sun && Number.isFinite(r.sun.intensity) ? r.sun.intensity : null,
      rain: 0.6,
    };
    baseRadio = JSON.parse(JSON.stringify(Vu));
  }

  function settleOff(rel) {
    const u = rel.object && rel.object.userData;
    if (!u || typeof u.setState !== "function" || u.state === "cut") return;
    u.setState("cut");
    for (let i = 0; i < 80; i++) u.update(0.05);
  }

  function radioLines(op, total) {
    const r = { ...baseRadio, ...(op.radio || {}) };
    const cut = [];
    for (let k = 1; k < total; k++) {
      const left = total - k;
      cut.push(
        k === 1
          ? `One relay dark. It felt that — machines inbound. ${cap(NUM[left])} to go.`
          : left === 1
            ? `${cap(NUM[k])} dark. One left — it is throwing everything at you.`
            : `${cap(NUM[k])} dark. ${cap(NUM[left])} still live.`,
      );
    }
    r.cut = total === 3 && !op.radio ? baseRadio.cut.slice() : cut;
    return r;
  }

  function applyAtmos(n, atmos) {
    const a = { rain: base.rain, exposure: 1, saturation: 1, sun: 1, ...(atmos || {}) };
    try {
      n.ground && n.ground.setRain && n.ground.setRain(a.rain);
    } catch {}
    if (n.render) {
      n.render.exposure = base.exposure * a.exposure;
      if (n.render.sun && base.sun != null) n.render.sun.intensity = base.sun * a.sun;
    }
    return a.saturation;
  }

  function beforeReset(n, mode) {
    captureBase(n);
    const lvl = n.level;
    if (!lvl) return;
    const all = lvl.relaysAll || lvl.objectives || [];
    expired = !1;
    thunderT = 6;
    if (mode === "holdout") {
      lvl.objectives = all.slice();
      applyAtmos(n, null);
      Object.assign(Vu, JSON.parse(JSON.stringify(baseRadio)));
      return;
    }
    const pick = current.relays.map((id) => all.find((r) => r.id === id)).filter(Boolean);
    lvl.objectives = pick;
    for (const r of all) if (!lvl.objectives.includes(r)) settleOff(r);
    Object.assign(Vu, radioLines(current, lvl.objectives.length));
  }

  function saturation(n, mode) {
    captureBase(n);
    return applyAtmos(n, mode === "holdout" ? null : current.atmos);
  }

  function addTo(obj, add) {
    if (!add) return obj;
    return { gull: Math.max(0, (obj.gull || 0) + (add.gull || 0)), hound: Math.max(0, (obj.hound || 0) + (add.hound || 0)) };
  }

  function only(obj, kind) {
    if (kind === "hound") return { gull: 0, hound: (obj.hound || 0) + Math.ceil((obj.gull || 0) * 0.5) };
    if (kind === "gull") return { gull: (obj.gull || 0) + (obj.hound || 0), hound: 0 };
    return obj;
  }

  function applyTuning(flow, tune, mode, relayCount) {
    if (mode === "holdout") return;
    const m = current.mods || {};
    const total = Math.max(3, relayCount || current.relays.length);
    const waves = flow.waves.slice(0, total).map((w) => ({ ...w }));
    while (waves.length < total) {
      const last = waves[waves.length - 1];
      waves.push({ gull: last.gull + 1, hound: last.hound + (waves.length % 2) });
    }
    flow.waves = waves.map((w) => only(addTo(w, m.waveAdd), m.only));
    flow.patrol = only(addTo(flow.patrol, m.patrol), m.only);
    flow.maxAlive += m.maxAliveAdd || 0;
    flow.pursuitExtra = Math.max(0, flow.pursuitExtra + (m.pursuitAdd || 0));
    if (!tune) return;
    const hp = m.hpMul || 1;
    const dmg = m.dmgMul || 1;
    if (tune.gull) {
      tune.gull.hp = Math.round(tune.gull.hp * hp);
      tune.gull.boltDamage *= dmg;
    }
    if (tune.hound) {
      tune.hound.hp = Math.round(tune.hound.hp * hp);
      tune.hound.shotDamage *= dmg;
      tune.hound.lungeDamage *= dmg;
    }
  }

  function gullShare() {
    const m = current.mods || {};
    return m.only === "hound" ? 0 : m.only === "gull" ? 1 : m.gullShare ?? 0.6;
  }

  function objectiveText(total) {
    return `Cut the ${NUM[total] || total} uplink relays`;
  }

  function ratingPoints(time) {
    const [fast, ok] = current.par || [270, 400];
    return time < fast ? 2 : time < ok ? 1 : 0;
  }

  function fmt(t) {
    t = Math.max(0, Math.ceil(t));
    return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  }

  let topEl = null;
  function hudTop() {
    if (topEl) return topEl;
    const ui = document.getElementById("ui");
    if (!ui) return null;
    topEl = document.createElement("div");
    topEl.className = "sl-top";
    ui.appendChild(topEl);
    return topEl;
  }

  function timer() {
    if (timerEl) return timerEl;
    const ui = hudTop();
    if (!ui) return null;
    timerEl = document.createElement("div");
    timerEl.className = "sl-timer";
    timerEl.hidden = !0;
    timerEl.innerHTML = "<span>Reboot in</span><b>00:00</b>";
    ui.appendChild(timerEl);
    return timerEl;
  }

  function update(n, dt, state, run) {
    const mission = run && run.mode !== "holdout";
    const limit = mission ? current.timeLimit || 0 : 0;
    const el = limit ? timer() : timerEl;
    const live = state === "playing" || state === "intro";
    topEl && (topEl.hidden = !live);
    if (el) {
      el.hidden = !(limit && live);
      if (limit && live) {
        const left = limit - run.time;
        el.querySelector("b").textContent = fmt(left);
        el.classList.toggle("low", left < 60);
      }
    }
    if (state !== "playing" || !mission) return null;
    const th = current.atmos && current.atmos.thunder;
    if (th) {
      thunderT -= dt;
      if (thunderT <= 0) {
        thunderT = th * (0.6 + Math.random() * 0.8);
        n.events.emit("thunder", { intensity: 0.55 + Math.random() * 0.45 });
      }
    }
    if (limit && !expired && run.time >= limit) {
      expired = !0;
      return "expired";
    }
    return null;
  }

  return {
    OPS,
    RELAYS,
    byId,
    get current() {
      return current;
    },
    get expired() {
      return expired;
    },
    select,
    placeRelays,
    beforeReset,
    saturation,
    applyTuning,
    gullShare,
    objectiveText,
    ratingPoints,
    update,
    fmt,
    hudTop,
    tasksOf: (op) => (op || current).tasks,
  };
})();
