function pT(n) {
  let e = (n.render && n.render.post) || {},
    t = typeof e.saturation == "number" ? e.saturation : 1,
    i = n.player,
    o = n.hud,
    r = n.input,
    a = (Y, he, ...V) => {
      try {
        if (Y && typeof Y[he] == "function") return Y[he](...V);
      } catch (ne) {
        console.error(`[game] ${he} threw`, ne);
      }
    },
    l = hT(n, {
      difficulty(Y) {
        h(Y);
      },
      deploy() {
        (a(n.audio, "resume"), r.requestLock(), launch());
      },
      resume() {
        xe(!0);
      },
      restart() {
        (a(n.audio, "resume"), r.requestLock(), g.retries++, launch({ quick: !0, keepRetries: !0 }));
      },
      retry() {
        (a(n.audio, "resume"), r.requestLock(), g.retries++, launch({ quick: !0, keepRetries: !0 }));
      },
      redeploy() {
        (a(n.audio, "resume"), r.requestLock(), launch({ quick: !0 }));
      },
      nextop() {
        SLCampaign.next() && (a(n.audio, "resume"), r.requestLock(), launch({ mode: "mission" }));
      },
      totitle() {
        ve();
      },
    });
  SLCampaign.attach(n, l);
  l.applySettings();
  let c = (Y) => JSON.parse(JSON.stringify(Y)),
    u = () => (n.enemies && n.enemies.TUNE) || null,
    f = { flow: c(xi), player: i.tuning ? c(i.tuning) : null, enemies: null };
  function h(Y) {
    let he = lb[Y] || lb.hard,
      V = u();
    V && !f.enemies && (f.enemies = c(V));
    let ne = (ye, Te, Re) => {
      if (!(!ye || !Te)) {
        for (let Ue in Te)
          (typeof Te[Ue] != "object" || Array.isArray(Te[Ue])) &&
            (ye[Ue] = Array.isArray(Te[Ue]) ? Te[Ue].slice() : Te[Ue]);
        for (let Ue in Re || {}) ye[Ue] = Array.isArray(Re[Ue]) ? Re[Ue].slice() : Re[Ue];
      }
    };
    (V && (ne(V, f.enemies, he.ai), ne(V.gull, f.enemies.gull, he.gull), ne(V.hound, f.enemies.hound, he.hound)),
      V && SLStevedores.scale(V, f.enemies, V.hound.hp / f.enemies.hound.hp, V.hound.shotDamage / f.enemies.hound.shotDamage),
      ne(i.tuning, f.player, he.player),
      Object.assign(xi, c(f.flow), c(he.flow || {})),
      SLOperations.applyTuning(xi, V, g.mode, 0),
      (C.difficulty = lb[Y] ? Y : "hard"));
  }
  let p = () => g.mode === "holdout",
    d = (Y) => Math.round(Y).toLocaleString("en-US");
  function m() {
    p() && o.setTally && o.setTally(g.wave > 0 ? `Wave ${g.wave} \xB7 ${d(g.score)}` : "Stand by");
  }
  function x() {
    let Y = ++g.wave,
      he = u();
    if ((h(C.difficulty), he)) {
      let ze = cs.hp(Y),
        Ge = cs.dmg(Y),
        _e = cs.cool(Y);
      ((he.gull.hp = Math.round(he.gull.hp * ze)),
        (he.hound.hp = Math.round(he.hound.hp * ze)),
        (he.gull.boltDamage *= Ge),
        (he.hound.shotDamage *= Ge),
        (he.hound.lungeDamage *= Ge),
        (he.gull.cooldown = he.gull.cooldown.map((Ne) => Ne * _e)),
        (he.hound.cooldown = he.hound.cooldown.map((Ne) => Ne * _e)));
    }
    he && SLStevedores.scale(he, f.enemies, he.hound.hp / f.enemies.hound.hp, he.hound.shotDamage / f.enemies.hound.shotDamage);
    xi.maxAlive += cs.extraAlive(Y);
    let area = SLAreas.current,
      kinds = cs.bossKinds[area],
      boss = Y % cs.bossEvery === 0 ? kinds[(Y / cs.bossEvery - 1) % kinds.length] : null,
      V = boss ? Math.round(cs.count(Y) * cs.bossEscort) : cs.count(Y),
      ne = Math.round(V * cs.houndShare(Y)),
      robots = area === "island" ? Math.round(V * cs.robotShare(Y)) : 0,
      ye = [];
    for (let ze = 0; ze < V; ze++) ye.push("gull");
    for (let ze = 0; ze < ne; ze++) ye[Math.min(V - 1, 1 + Math.floor((ze * V) / Math.max(1, ne)))] = ze < robots ? "stevedore" : "hound";
    let Te = 0,
      Re = 0,
      Ue = cs.stagger(Y);
    (ye.forEach((ze, Ge) => {
      let _e = O(ze);
      ((Te += _e.x - i.pos.x), (Re += _e.z - i.pos.z), g.queue.push({ type: ze, pos: _e, at: g.time + 1.2 + Ge * Ue }));
    }),
      (g.waveOn = !0),
      (g.waveHot = 30));
    let Ve = ((Math.atan2(Te, -Re) * 180) / Math.PI + 360) % 360;
    boss && (area === "island" && SLBosses.clear(), SLBosses.spawn(boss, cs.bossPos[area][boss], { hp: cs.bossHp(Y), lastThrow: !1 }));
    (o.warn && o.warn(boss ? `Wave ${Y} \u2014 ${SLCampaign.bossName(boss)}` : `Wave ${Y} \u2014 ${dT[Math.round(Ve / 45) % 8]}`, 3.6),
      o.setObjective(SLAreas.get(SLAreas.current).hold),
      m(),
      n.events.emit("holdout:wave", { wave: Y, count: V, boss }));
  }
  const standing = () => n.enemies.list.filter((Y) => Y.alive && Y.type === "stevedore").length;
  function send(Y) {
    Y.lastKnown.copy(i.pos);
    Y.mode !== "engage" && ((Y.mode = "investigate"), (Y.modeT = cs.strayAfter));
  }
  function watched(Y) {
    n.camera.updateMatrixWorld();
    let he = new K().copy(Y).project(n.camera);
    return Math.abs(he.x) < 1 && Math.abs(he.y) < 1 && he.z < 1 && n.physics.lineOfSight(Y, i.eye);
  }
  function recall() {
    for (let Y of n.enemies.list) {
      if (!Y.alive || Y.isBoss || Y.noSeeT < cs.strayAfter) continue;
      if (Y.type === "gull" && !watched(Y.pos)) {
        let he = O("gull");
        (Y.pos.copy(he), Y.home.copy(he), Y.vel.set(0, 0, 0));
      }
      (send(Y), (Y.noSeeT = 0));
    }
  }
  function lure(dt) {
    let Y = SLBosses.list.find((he) => he.alive && he.kind === "heron");
    if (!Y || Math.hypot(i.pos.x - Y.pos.x, i.pos.z - Y.pos.z) <= cs.heronReach) return void (g.lureT = cs.lureEvery);
    if ((g.lureT -= dt) > 0) return;
    g.lureT = cs.lureEvery;
    let he = n.enemies.list.filter((V) => V.alive && !V.isBoss);
    if (he.filter((V) => V.type === "gull").length < cs.lureGulls && se() < xi.maxAlive && !g.queue.some((V) => V.lure))
      return void g.queue.push({ type: "gull", pos: O("gull"), at: g.time, lure: !0 });
    he.filter((V) => V.mode !== "engage")
      .sort((V, ne) => g.sent.indexOf(V.id) - g.sent.indexOf(ne.id) || (ne.type === "gull") - (V.type === "gull"))
      .slice(0, cs.lureGulls)
      .forEach((V) => {
        (send(V), (g.sent = [...g.sent.filter((ne) => ne !== V.id), V.id]));
      });
  }
  function markLast(dt) {
    let Y = n.enemies.list.filter((V) => V.alive),
      he = g.queue.length || Y.length > cs.lastFew ? [] : Y.filter((V) => !V.isBoss);
    g.lastT = he.length ? g.lastT + dt : 0;
    let V = g.lastT >= cs.markAfter ? he : [],
      ne = V.map((ye) => ye.id).join();
    ne !== g.markKey && ((g.markKey = ne), (g.strays = V), J());
  }
  function v() {
    ((g.waveOn = !1), (g.wavesCleared = g.wave), (g.breakT = cs.breather), (g.score += cs.waveBonus * g.wave));
    for (let Y of n.enemies.list.slice()) Y.type === "stevedore" && SLStevedores.writeOff(Y);
    try {
      let Y = n.weapon.slots && n.weapon.slots[0];
      let he = (Y && Y.resupplyScale) || 1;
      Y &&
        Number.isFinite(Y.reserve) &&
        (Y.reserve = Math.min(Y.carry ? Y.carry.max : Math.round(cs.reserveCap * he), Y.reserve + Math.round(cs.resupply * he)));
    } catch {}
    (i.heal(cs.heal),
      g.wave % 2 === 0 && a(n.explosives, "reset"),
      o.radio && o.radio(`Wave ${g.wave} down. Resupply dropped \u2014 ${cs.breather} seconds.`, 3.4),
      o.setObjective("Catch your breath"),
      m(),
      n.events.emit("objective:done", { id: "wave", index: g.wave, total: g.wave }));
  }
  function y(Y) {
    g.waveOn && SLAreas.current === "island" && (lure(Y), recall(), markLast(Y));
    g.waveOn
      ? !g.queue.length && se() === 0 && v()
      : ((g.breakT -= Y),
        g.breakT <= 0
          ? x()
          : g.wave > 0 &&
            g.breakT < 3.05 &&
            Math.ceil(g.breakT) !== Math.ceil(g.breakT + Y) &&
            o.message(`Wave ${g.wave + 1} in ${Math.ceil(g.breakT)}`, 1));
  }
  n.events.on("enemy:killed", (Y) => {
    !p() ||
      C.state !== "playing" ||
      (g.kills++,
        Y?.enemy?.lure || (g.score += (cs.killScore[Y?.enemy?.role] || cs.killScore[Y?.type] || 100) * (1 + 0.1 * (g.wave - 1))),
        m());
  });
  function b() {
    let Y = 0;
    let key = cs.bestKey[SLAreas.current];
    try {
      Y = +localStorage.getItem(key) || 0;
    } catch {}
    let he = Math.round(g.score),
      V = he > Y;
    if (V) {
      Y = he;
      try {
        localStorage.setItem(key, String(Y));
      } catch {}
    }
    return { waves: g.wavesCleared, kills: g.kills, score: he, best: Y, record: V };
  }
  let g = {
      time: 0,
      retries: 0,
      relays: [],
      cut: 0,
      allCut: !1,
      queue: [],
      waveHot: 0,
      alertT: 0,
      pursuitT: 0,
      pursuitLeft: 0,
      calm: 0,
      calmEscort: !1,
      contactSaid: !1,
      named: new Set(),
      lowSaid: !1,
      extractHint: 0,
      intensity: 0.15,
      used: new Map(),
      mode: "mission",
      wave: 0,
      waveOn: !1,
      breakT: 0,
      score: 0,
      kills: 0,
      lureT: 0,
      lastT: 0,
      markKey: "",
      strays: [],
      sent: [],
      foremanWave: 0,
      wavesCleared: 0,
    },
    E = 0,
    M = xi.introSeconds,
    _ = !1,
    T = !1,
    w = 0,
    S = 0,
    R = !1,
    z = "",
    I = 0.8,
    L = new K(),
    U = new K(),
    k = () => n.level.objectives || [],
    C = {
      state: "title",
      flow: xi,
      run: g,
      menus: l,
      holdout: cs,
      difficulty: "hard",
      setDifficulty: (Y) => h(Y),
      clearField,
      areaChanged,
      start(Y = {}) {
        return launch({
          skipIntro: !!Y.skipIntro,
          quick: !!Y.quick,
          mode: Y.mode || (n.params.mode === "holdout" ? "holdout" : null),
        });
      },
      pause() {
        le();
      },
      resume() {
        xe(!1);
      },
      update: re,
      reinforce(Y) {
        if (g.calm > 0) return;
        let he = 0;
        for (let V of Object.keys(SLKinds))
          for (let ne = 0; ne < (Y[V] || 0); ne++) g.queue.push({ type: V, pos: O(V), at: g.time + 1.8 + he++ * xi.spawnStagger });
        g.waveHot = 30;
      },
      spawnFar: (Y, he) => q(Y, O(Y), he),
      debugCut() {
        let Y = g.relays.find((he) => !he.cut);
        Y && ce(Y);
      },
    };
  function A(Y) {
    let he = C.state;
    Y !== he && ((C.state = Y), (E = 0), n.events.emit("game:state", { state: Y, prev: he }));
  }
  let F = { pos: [], look: [], len: 1, t: 0 };
  function H() {
    let Y = n.level.cinematicPath || [];
    if (((F.pos = Y.map((V) => new K(...V.pos))), (F.look = Y.map((V) => new K(...V.look))), F.pos.length < 2)) {
      let V = (n.level.playerStart && n.level.playerStart.pos) || new K();
      ((F.pos = [new K(V.x, 2.2, V.z), new K(V.x + 8, 2, V.z)]),
        (F.look = [new K(V.x + 30, 2.5, V.z - 2), new K(V.x + 40, 3, V.z - 2)]));
    }
    let he = 0;
    for (let V = 1; V < F.pos.length; V++) he += F.pos[V].distanceTo(F.pos[V - 1]);
    F.len = Math.max(he, 4);
  }
  function N(Y, he, V) {
    let ne = Y.length - 1,
      ye = Hn(he, 0, 1) * ne,
      Te = Math.min(ne - 1, Math.floor(ye)),
      Re = ye - Te,
      Ue = Y[Math.max(0, Te - 1)],
      Ve = Y[Te],
      ze = Y[Te + 1],
      Ge = Y[Math.min(ne, Te + 2)],
      _e = Re * Re,
      Ne = _e * Re,
      ke = (je, Ze, qe, Oe) =>
        0.5 * (2 * Ze + (-je + qe) * Re + (2 * je - 5 * Ze + 4 * qe - Oe) * _e + (-je + 3 * Ze - 3 * qe + Oe) * Ne);
    return V.set(ke(Ue.x, Ve.x, ze.x, Ge.x), ke(Ue.y, Ve.y, ze.y, Ge.y), ke(Ue.z, Ve.z, ze.z, Ge.z));
  }
  function Z(Y) {
    let he = Math.max(26, F.len / xi.titleSpeed);
    ((F.t += Y), F.t >= he && (F.t = 0));
    let V = F.t / he,
      ne = V * V * (3 - 2 * V) * 0.25 + V * 0.75,
      ye = n.camera,
      Te = n.time.t;
    (N(F.pos, ne, L),
      N(F.look, ne, U),
      (L.x += Math.sin(Te * 0.31) * 0.05),
      (L.y += Math.sin(Te * 0.43 + 1.7) * 0.035),
      (L.z += Math.sin(Te * 0.27 + 0.6) * 0.05),
      (U.y += Math.sin(Te * 0.19) * 0.12),
      (U.x += Math.sin(Te * 0.13 + 2) * 0.2),
      ye.position.copy(L),
      ye.lookAt(U),
      (ye.rotation.z += Math.sin(Te * 0.21) * 0.006),
      !n.params.fov && Math.abs(ye.fov - xi.titleFov) > 0.01 && ((ye.fov = xi.titleFov), ye.updateProjectionMatrix()),
      (e.fade = Math.max(1 - ou(0, 1.8, F.t), ou(he - 1.6, he, F.t))));
  }
  function Q() {
    (SLScenes.stop(), SLCampaign.beginRun(), SLCampaign.setDeadReason(null), SLOperations.beforeReset(n, p() ? "holdout" : "mission"));
    try {
      SLArsenal.equip(n, SLCampaign.primary(), SLCampaign.sidearm());
    } catch (Y) {
      console.error("[game] arsenal equip threw", Y);
    }
    if (
      (a(n.enemies, "clear"),
      a(n.fx, "clear"),
      a(n.combat, "reset"),
      a(n.weapon, "reset"),
      a(n.explosives, "reset"),
      (g.time = 0),
      (g.cut = 0),
      (g.allCut = !1),
      (g.queue.length = 0),
      (g.waveHot = 0),
      (g.alertT = 0),
      (g.pursuitT = 0),
      (g.pursuitLeft = 0),
      (g.calm = 0),
      (g.contactSaid = !1),
      g.named.clear(),
      (g.lowSaid = !1),
      (g.extractHint = 0),
      g.used.clear(),
      (g.wave = 0),
      (g.waveOn = !1),
      (g.breakT = cs.firstDelay),
      (g.score = 0),
      (g.kills = 0),
      (g.lureT = cs.lureEvery),
      (g.lastT = 0),
      (g.markKey = ""),
      (g.strays = []),
      (g.sent = []),
      (g.foremanWave = 0),
      (g.wavesCleared = 0),
      h(C.difficulty),
      (g.relays = k().map((Y, he) => {
        let V = (/([a-z0-9])$/i.exec(String(Y.id || "")) || [0, String.fromCharCode(65 + he)])[1].toUpperCase();
        return (W(Y, "live"), { o: Y, id: Y.id || "relay_" + he, short: V, t: 0, cut: !1, cutting: !1 });
      })),
      i.reset((p() && n.level.holdoutStart) || n.level.playerStart),
      o.reset && o.reset(),
      (e.saturation = t * SLOperations.saturation(n, g.mode)),
      (e.flash = 0),
      p())
    ) {
      for (let Y of g.relays) W(Y.o, "cut");
      g.relays = [];
    }
    (SLPickups.clear(),
      SLThrow.reset(),
      SLSpecialFire.clear(),
      SLVariants.reset(),
      SLStevedores.reset(),
      SLStealth.begin(!p()),
      SLMissions.reset(SLOperations.tasksOf(), p()),
      SLIsland.begin(p() ? null : SLOperations.current.island),
      J(),
      o.setRelays && o.setRelays(0, g.relays.length),
      o.setTally && o.setTally(p() ? "Stand by" : g.relays.length ? null : SLOperations.current.name),
      p() || (ue(), SLMissions.begin()));
  }
  function W(Y, he) {
    try {
      let V = Y && Y.object && Y.object.userData;
      V && typeof V.setState == "function" && V.setState(he);
    } catch (V) {
      console.error("[game] relay setState threw", V);
    }
  }
  function J() {
    if (!o.setMarkers) return;
    let Y = g.relays
      .filter((he) => !he.cut)
      .map((he) => ({
        id: he.id,
        short: he.short,
        label: he.o.label || "Relay " + he.short,
        pos: he.o.pos,
        kind: "relay",
      }));
    (Y.push(...SLMissions.markers(), ...g.strays.map((he) => ({ id: "stray" + he.id, short: "X", label: "Hostile", pos: he.pos, kind: "target" }))),
      g.allCut &&
      n.level.extraction &&
      Y.push({ id: "extract", short: "EX", label: SLAreas.exit().label, pos: n.level.extraction.pos, kind: "extract" }),
      o.setMarkers(Y));
  }
  let loading = null;
  function modeOf({ quick, keepRetries, mode }) {
    if (SLOperations.walk) return "mission";
    return mode || (keepRetries || quick ? g.mode : l.settings.mode) || "mission";
  }
  function launch(options = {}) {
    if (loading) return loading;
    const { area, scene } = modeOf(options) === "holdout" ? { area: SLCampaign.holdoutArea } : SLCampaign.operation();
    if (SLAreas.isReady(area, scene)) return G(options);
    loading = SLAreas.ensure(area, scene)
      .then((ready) => (ready ? G(options) : stayOnTitle(area)), yT)
      .finally(() => (loading = null));
    return loading;
  }
  function stayOnTitle(area) {
    ve();
    SLCampaign.setNotice(`${SLAreas.get(area).place} could not be loaded. Deploy again to retry.`);
  }
  function G({ skipIntro: Y = !1, quick: he = !1, keepRetries: V = !1, mode: ne = null } = {}) {
    if (
      ((g.mode = modeOf({ quick: he, keepRetries: V, mode: ne })),
      V || (g.retries = 0),
      SLStats.begin({ mode: g.mode, attempt: g.retries + 1 }),
      l.show("none"),
      l.locationCard(!1),
      a(n.audio, "setPaused", !1),
      Q(),
      a(n.weapon, "setVisible", !0),
      (R = !!r.locked),
      Y)
    ) {
      ((e.fade = 0), te());
      return;
    }
    ((M = he ? xi.retryIntroSeconds : xi.introSeconds),
      (_ = he),
      (T = he),
      (i.enabled = !0),
      r.setGameplay && r.setGameplay(!0),
      o.show(!0),
      o.setObjective(oe()),
      (e.fade = 1),
      a(n.audio, "setIntensity", 0.15),
      A("intro"));
  }
  function te() {
    ((i.enabled = !0), o.show(!0), r.setGameplay && r.setGameplay(!0), o.setObjective(oe()), A("playing"), ee(!0));
  }
  function oe() {
    if (p()) return g.waveOn ? SLAreas.get(SLAreas.current).hold : g.wave ? "Catch your breath" : "Machines inbound";
    if (g.allCut) return `Get to the ${SLAreas.exit().name}`;
    if (SLMissions.text && SLMissions.taskType !== "relays") return SLMissions.text;
    let Y = g.relays.length - g.cut;
    return g.cut === 0
      ? SLOperations.objectiveText(g.relays.length)
      : Y === 1
        ? "Cut the last relay"
        : `Cut the remaining ${Y} relays`;
  }
  function ee(Y) {
    let he = r.describeMode ? r.describeMode() : "";
    if ((l.setLookMode(he), !(!Y && he === z))) {
      if (((z = he), r.device === "pad")) {
        o.message("", 0);
        return;
      }
      C.state === "playing" &&
      (r.mode === "drag" || (r.mode === "lock" && !r.locked && !n.params.shot && !n.params.autostart))
        ? o.message(he, r.mode === "drag" ? 7 : 4)
        : C.state === "playing" && r.locked && o.message("", 0);
    }
  }
  (r.onModeChange && r.onModeChange(() => ee(!1)),
    n.events.on("input:lock", (Y) => {
      if (Y.locked) {
        ((R = !0), ee(!1));
        return;
      }
      ((C.state === "playing" || C.state === "intro") && R && le(), (R = !1));
    }),
    document.addEventListener("visibilitychange", () => {
      document.hidden && (C.state === "playing" || C.state === "intro") && le();
    }),
    addEventListener("beforeunload", (Y) => {
      navigator.webdriver ||
        (C.state !== "playing" && C.state !== "paused" && C.state !== "intro") ||
        (Y.preventDefault(), (Y.returnValue = ""));
    }),
    addEventListener("keydown", (Y) => {
      C.state !== "title" ||
        l.panelOpen ||
        (Y.code !== "Enter" && Y.code !== "NumpadEnter") ||
        (Y.target && Y.target.tagName === "BUTTON") ||
        (a(n.audio, "resume"), r.requestLock(), launch());
    }));
  function le() {
    (C.state === "intro" && (l.locationCard(!1), (e.fade = 0), A("playing")),
      C.state === "playing" &&
        (r.setGameplay && r.setGameplay(!1),
        r.exitLock(),
        a(n.audio, "setPaused", !0),
        l.setLookMode(r.mode === "drag" ? r.describeMode() : r.touch ? "" : "Resume recaptures the mouse."),
        o.show(!1),
        l.show("paused"),
        (w = 0.35),
        A("paused")));
  }
  function xe(Y) {
    C.state === "paused" &&
      (l.show("none"),
      a(n.audio, "setPaused", !1),
      o.show(!0),
      r.setGameplay && r.setGameplay(!0),
      (R = !1),
      r.requestLock(),
      A("playing"),
      setTimeout(() => ee(!0), 700));
  }
  function j(Y) {
    let he = SLKinds[Y].ground ? "ground" : "air",
      V = n.level.enemySpawns || [],
      ne = V.filter((ye) => ye.type === he);
    return ne.length ? ne : V;
  }
  function O(Y, { minDist: he = xi.spawnFar, from: V = i.pos, preferHidden: ne = !0, side: at = null } = {}) {
    let ye = at ? at(j(Y)) : j(Y),
      Te = null,
      Re = -1e9;
    for (let Ve of ye) {
      let ze = Math.hypot(Ve.pos.x - V.x, Ve.pos.z - V.z),
        Ge = n.rng() * 1.5;
      if (((Ge += ze >= he ? 2 + Math.min(1, (ze - he) / 30) * 0.5 : -(he - ze) / 4), ne)) {
        (L.copy(Ve.pos), (L.y += SLKinds[Y].ground ? 1 : 0));
        let Ne = !0;
        try {
          Ne = n.physics.lineOfSight(L, i.eye);
        } catch {}
        Ne || (Ge += 2.5);
      }
      let _e = g.used.get(Ve);
      (_e !== void 0 && g.time - _e < 6 && (Ge -= 3), Ge > Re && ((Re = Ge), (Te = Ve)));
    }
    let Ue = new K();
    if (Te) {
      (g.used.set(Te, g.time), Ue.copy(Te.pos));
      let Ve = (n.rng() - 0.5) * 2.4,
        ze = (n.rng() - 0.5) * 2.4,
        Ge = !SLKinds[Y].ground;
      try {
        Ge || (Ge = n.physics.nav.isWalkable(Ue.x + Ve, Ue.z + ze));
      } catch {
        Ge = !1;
      }
      Ge && ((Ue.x += Ve), (Ue.z += ze));
    } else {
      let Ve = n.rng() * Math.PI * 2;
      Ue.set(Hn(V.x + Math.cos(Ve) * 26, -34, 26), 0, Hn(V.z + Math.sin(Ve) * 26, -26, 24));
    }
    return (!SLKinds[Y].ground && Ue.y < 2.5 && (Ue.y = 6 + n.rng() * 3), Ue);
  }
  function q(Y, he, V) {
    let ne = null;
    try {
      let ye = SLVariants.assign(Y, V || {});
      ne = n.enemies.spawn(Y, he, Y === "stevedore" ? SLStevedores.assignRole(p() ? { ...ye, roles: cs.roles(g.wave, g.foremanWave === g.wave) } : ye) : ye);
      ne?.role === "foreman" && (g.foremanWave = g.wave);
    } catch (ye) {
      console.error("[game] enemies.spawn threw", ye);
    }
    return ne;
  }
  function ue() {
    let Y = (n.level.playerStart && n.level.playerStart.pos) || i.pos;
    for (let he of Object.keys(SLKinds))
      for (let V = 0, ne = (xi.patrol[he] || 0) + SLStealth.extra(he); V < ne; V++)
        q(he, SLStealth.post(V, he, Y) || O(he, { minDist: Math.max(32, SLStealth.postDist()), from: Y, preferHidden: !0 }), { state: "patrol" });
  }
  function calm(Y) {
    ((g.calm = Y), (g.calmEscort = SLMissions.escortPending), (g.queue.length = 0));
  }
  function sideOf(sides, k) {
    const away = (pos, [x, z]) => Math.hypot(pos.x - x, pos.z - z);
    return (list) => list.filter(({ pos }) => sides.every((other) => away(pos, sides[k % sides.length]) <= away(pos, other)));
  }
  function de(Y, sides) {
    if (g.calm > 0) return;
    if (SLStealth.quiet) return SLStealth.nudge();
    let he = xi.waves[Math.min(Y, xi.waves.length - 1)],
      V = [];
    for (let Re = 0; Re < he.gull; Re++) V.push("gull");
    for (let Re = 0; Re < he.hound; Re++) V.splice(Math.min(V.length, 1 + Re * 2), 0, "hound");
    for (let Re = 0; Re < (he.stevedore || 0); Re++) V.splice(Math.min(V.length, 2 + Re * 2), 0, "stevedore");
    let ne = 0,
      ye = 0;
    (V.forEach((Re, Ue) => {
      let Ve = O(Re, sides ? { side: sideOf(sides, Ue) } : {});
      ((ne += Ve.x - i.pos.x),
        (ye += Ve.z - i.pos.z),
        g.queue.push({ type: Re, pos: Ve, at: g.time + 1.6 + Ue * xi.spawnStagger }));
    }),
      (g.waveHot = 30));
    let Te = ((Math.atan2(ne, -ye) * 180) / Math.PI + 360) % 360;
    o.warn && o.warn("Contact \u2014 " + dT[Math.round(Te / 45) % 8], 3.4);
  }
  function $(Y) {
    if (g.calm > 0) {
      g.calm = g.calmEscort && !SLMissions.escortPending ? 0 : g.calm - Y;
      return;
    }
    let he = se();
    for (let V = 0; V < g.queue.length; V++) {
      let ne = g.queue[V];
      if (g.time < ne.at) continue;
      if (he >= xi.maxAlive || (p() && ne.type === "stevedore" && standing() >= n.enemies.TUNE.poolStevedores)) {
        ne.at = g.time + 1;
        continue;
      }
      if (
        !q(ne.type, ne.pos, { state: "alert", target: i.pos, ...(ne.lure && { lure: !0, variant: null }) }) &&
        !n.enemies.stub &&
        (ne.tries = (ne.tries || 0) + 1) < 6
      ) {
        ne.at = g.time + 1.5;
        continue;
      }
      (g.queue.splice(V, 1), a(n.enemies, "alert", i.pos, 60));
      break;
    }
    if (g.allCut && !SLStealth.quiet) {
      if (((g.pursuitT -= Y), g.pursuitT <= 0 && g.pursuitLeft > 0 && !g.queue.length && he < xi.pursuitMinAlive)) {
        ((g.pursuitT = xi.pursuitEvery), g.pursuitLeft--);
        let V = SLOperations.pursuitKind(n.rng());
        g.queue.push({ type: V, pos: O(V), at: g.time + 0.5 });
      }
      g.pursuitT <= 0 && ((g.pursuitT = 4), a(n.enemies, "alert", i.pos, 90));
    }
  }
  function se() {
    try {
      return n.enemies.aliveCount ? n.enemies.aliveCount() : n.enemies.list.filter((Y) => Y.alive).length;
    } catch {
      return 0;
    }
  }
  function fe(Y) {
    let he = (n.enemies && n.enemies.list) || [];
    for (let V = 0; V < he.length; V++) {
      let ne = he[V];
      if (ne && ne.alive && ne.pos && Math.hypot(ne.pos.x - i.pos.x, ne.pos.z - i.pos.z) < Y) return !0;
    }
    return !1;
  }
  function contact(enemy) {
    let role = enemy?.role;
    if (role ? g.named.has(role) : g.contactSaid) return;
    let line = role ? `${g.contactSaid ? "" : "It has seen you. "}${Vu.robots[role]}` : Vu.contact;
    (role && g.named.add(role), (g.contactSaid = !0), o.radio && o.radio(line, 3.2));
  }
  (n.events.on("enemy:alert", (Y) => {
    let unseen = Y?.enemy?.role && (Y.noise || Y.body);
    ((g.alertT = 10), C.state === "playing" && !SLStealth.quiet && !unseen && contact(Y && Y.enemy));
  }),
    n.events.on("stealth:alarm", () => {
      if (C.state === "playing") for (let enemy of n.enemies.list) enemy.alive && enemy.role && enemy.mode === "engage" && contact(enemy);
    }),
    n.events.on("player:hit", () => {
      g.alertT = Math.max(g.alertT, 8);
    }),
    n.events.on("player:rescued", () => {
      C.state === "playing" && o.message("Hauled out of the water", 2.5);
    }));
  function me() {
    let Y = null,
      he = xi.interactRange;
    for (let V of g.relays) {
      if (V.cut) continue;
      let ne = V.o.pos.x - i.pos.x,
        ye = V.o.pos.z - i.pos.z,
        Te = Math.hypot(ne, ye);
      Te > he ||
        Math.abs((V.o.pos.y || 0) - i.pos.y) > 2.5 ||
        (Te > 0.9 &&
          (ne * i.forward.x + ye * i.forward.z) / (Te * Math.max(0.2, Math.hypot(i.forward.x, i.forward.z))) <
            xi.interactFacing) ||
        ((Y = V), (he = Te));
    }
    return Y;
  }
  function ge(Y) {
    let he = i.alive ? me() : null;
    for (let ne of g.relays)
      ne.cut ||
        (ne === he && r.down("interact")
          ? (ne.cutting || ((ne.cutting = !0), W(ne.o, "cutting")),
            (ne.t += Y / xi.cutSeconds),
            n.events.emit("objective:progress", { id: ne.id, t: Math.min(1, ne.t) }),
            ne.t >= 1 && ce(ne))
          : ne.t > 0 &&
            ((ne.t = Math.max(0, ne.t - Y * 1.6)),
            ne.cutting &&
              ((ne.cutting = !1), W(ne.o, "live"), n.events.emit("objective:progress", { id: ne.id, t: 0 }))));
    let mp = SLMissions.prompt;
    he && !he.cut
      ? o.setPrompt && o.setPrompt("Cut relay " + he.short, Is(he.t))
      : o.setPrompt && (mp ? o.setPrompt(mp[0], Is(mp[1])) : o.setPrompt(null));
    let V = n.level.extraction;
    if (V && V.pos) {
      let ne = Math.hypot(V.pos.x - i.pos.x, V.pos.z - i.pos.z),
        ye = ne < (V.radius || 2.5) && Math.abs(V.pos.y - i.pos.y) < 3.5;
      (ye && g.allCut && i.alive && !p()
        ? P()
        : ye &&
          !g.allCut &&
          !p() &&
          !mp &&
          g.extractHint <= 0 &&
          ((g.extractHint = 8), o.message(`Objectives incomplete \u2014 ${SLAreas.exit().early}`, 3.5)),
        (g.extractHint = Math.max(0, g.extractHint - Y)));
    }
  }
  function ce(Y) {
    ((Y.cut = !0), (Y.cutting = !1), (Y.t = 1), g.cut++, W(Y.o, "cut"));
    let he = g.relays.length;
    (n.events.emit("objective:done", { id: Y.id, index: g.cut, total: he }),
      o.setRelays && o.setRelays(g.cut, he),
      o.setPrompt && o.setPrompt(null),
      i.addShake(0.18),
      de(g.cut - 1),
      g.cut >= he
        ? SLMissions.relaysDone()
        : o.radio &&
          o.radio(
            SLStealth.quiet ? "Relay dark. It sent one machine to look, not a wave. Stay low." : Vu.cut[Math.min(g.cut - 1, Vu.cut.length - 1)],
            3.6,
          ),
      o.setObjective(oe()),
      J());
  }
  function finishObjectives() {
    g.allCut ||
      ((g.allCut = !0),
      (g.pursuitLeft = xi.pursuitExtra),
      (g.pursuitT = 12),
      n.events.emit("objective:all", {}),
      o.radio && o.radio(Vu.all, 4.5),
      o.setObjective(oe()),
      J());
  }
  function missionFail(Y) {
    C.state === "playing" &&
      i.alive &&
      (SLMissions.markFailed(), SLCampaign.setDeadReason(Y), (i.invulnerable = !1), i.damage(1e4, null, "fail"));
  }
  n.events.on("player:dead", ({ src } = {}) => {
    src === "fall" && SLCampaign.setDeadReason("The fall killed you");
    (C.state !== "playing" && C.state !== "paused") ||
      (r.setGameplay && r.setGameplay(!1),
      r.exitLock(),
      o.setPrompt && o.setPrompt(null),
      o.show(!1),
      o.clearRadio && o.clearRadio(),
      l.setDead({ time: g.time, ...(g.relays.length ? { relays: g.cut, total: g.relays.length } : SLMissions.progress()), holdout: p() ? b() : null }),
      SLStats.finish("dead", { time: g.time, holdout: p() ? b() : null }),
      A("dead"));
  });
  function P() {
    ((i.invulnerable = !0),
      (i.enabled = !1),
      r.setGameplay && r.setGameplay(!1),
      r.exitLock(),
      o.setPrompt && o.setPrompt(null),
      o.show(!1),
      o.clearRadio && o.clearRadio());
    let Y = (n.combat && n.combat.stats) || { shots: 0, hits: 0, kills: 0 },
      he = Y.shots > 0 ? Hn(Y.hits / Y.shots, 0, 1) : null,
      V = SLOperations.ratingPoints(g.time) + (he >= 0.5 ? 2 : he >= 0.3 ? 1 : 0) + (g.retries === 0 ? 1 : 0),
      ne = ["Messy", "Loud", "Steady", "Clean", "Sharp", "Surgical"][V];
    (l.setDebrief({ time: g.time, accuracy: he, kills: Y.kills || 0, retries: g.retries, rating: ne }),
      SLCampaign.complete(g.time, ne),
      SLStats.finish("complete", { rating: ne, accuracy: he, time: g.time }));
    let scene = SLOperations.current.scene;
    if (!scene) return debrief();
    (clearField(), A("scene"), SLScenes.play(scene, debrief));
  }
  function debrief() {
    (n.events.emit("extraction:reached", {}), o.radio && o.radio(Vu.done, 2.2), A("complete"));
  }
  function clearField() {
    (SLScenes.stop(),
      a(n.enemies, "clear"), a(n.fx, "clear"), SLMissions.reset([], !0), SLPickups.clear(), SLThrow.clear(), SLSpecialFire.clear(), SLVariants.clear());
  }
  function areaChanged() {
    (SLIsland.begin(), H(), (F.t = 0));
  }
  function ve() {
    (clearField(),
      n.level.climb?.set(!1),
      n.level.power?.(!0),
      n.level.core?.on(),
      SLIsland.begin(),
      r.setGameplay && r.setGameplay(!1),
      r.exitLock(),
      a(n.audio, "setPaused", !1),
      a(n.audio, "setIntensity", 0.15),
      o.setPrompt && o.setPrompt(null),
      o.clearRadio && o.clearRadio(),
      o.show(!1),
      (i.enabled = !1),
      a(n.weapon, "setVisible", !1),
      l.locationCard(!1),
      Object.assign(e, { damage: 0, lowHealth: 0, ads: 0, flash: 0, fade: 0, saturation: t, tint: [1, 1, 1] }),
      (F.t = 0),
      SLCampaign.home(),
      SLStats.finish("quit"),
      A("title"),
      l.show("title"),
      SLCampaign.render());
  }
  let D = 0;
  function B(Y) {
    if (r.device !== "pad") {
      r.assist = 1;
      return;
    }
    if (((D -= Y), D <= 0)) {
      D = 0.05;
      let he = !1;
      try {
        let V = n.enemies.raycast(i.eye, n.camera.getWorldDirection(L), 60);
        V && (he = !n.physics.raycast(i.eye, L, V.dist));
      } catch {}
      B.target = he ? 0.55 : 1;
    }
    r.assist = j0(r.assist || 1, B.target || 1, 14, Y);
  }
  (n.events.on("weapon:fire", (Y) => {
    r.rumble && r.rumble(Y && Y.weapon === "pistol" ? 0.35 : 0.18, Y && Y.weapon === "pistol" ? 0.6 : 0.5, 55);
  }),
    n.events.on("player:hit", (Y) => {
      r.rumble && r.rumble(Math.min(1, 0.45 + (Y.amount || 0) / 30), 0.3, 160);
    }),
    n.events.on("explosion", (Y) => {
      if (!Y || !Y.pos) return;
      let he = i.pos.distanceTo(Y.pos),
        V = Is(1 - he / 22) * Math.min(1.2, Y.size || 1);
      V > 0.05 && r.rumble && r.rumble(Math.min(1, V), Math.min(1, V * 0.8), 240 + 200 * V);
    }),
    n.events.on("input:device", () => {
      ee(!0);
    }));
  function X() {
    !r.uiPressed ||
      l.screen === "none" ||
      (r.uiPressed("up") ? l.nav(-1) : r.uiPressed("down") && l.nav(1),
      r.uiPressed("left") ? l.adjust(-1) : r.uiPressed("right") && l.adjust(1),
      r.uiPressed("accept")
        ? l.accept()
        : r.uiPressed("back")
          ? !l.closePanel() && (C.state === "paused" ? xe(!1) : l.screen === "title" && SLCampaign.back())
          : r.uiPressed("start") && C.state !== "paused" && (l.closePanel(), l.primary()));
  }
  function re(Y) {
    SLOperations.update(n, Y, C.state, g) === "expired" &&
      i.alive &&
      (SLCampaign.setDeadReason(SLOperations.current.failText || "Time ran out"), (i.invulnerable = !1), i.damage(1e4, null, "fail"));
    C.state !== "paused" && SLIsland.update(Y);
    switch (((E += Y), X(), C.state)) {
      case "title":
        return (Z(Y), !1);
      case "intro":
        return (
          (e.fade = 1 - ou(0.05, Math.min(M, 1.3), E)),
          !_ && E > 0.25 && ((_ = !0), l.locationCard(!0)),
          !T && E > 0.9 && ((T = !0), o.radio && o.radio(Vu.intro, 4.2)),
          r.pressed("pause") ? (le(), !1) : (E >= M && (l.locationCard(!1), (e.fade = 0), te()), !0)
        );
      case "playing": {
        if (((g.time += Y), SLStats.tick(Y), (e.fade = j0(e.fade || 0, 0, 6, Y)), w > 0 && (w -= Y), r.pressed("pause")))
          return (le(), !1);
        if ((SLMissions.update(Y), SLBosses.update(Y), SLPickups.update(Y), SLThrow.update(Y), SLSpecialFire.update(Y), SLVariants.update(Y), SLCues.tick(Y), SLStealth.update(Y), ge(Y), C.state !== "playing")) return C.state !== "scene";
        ($(Y), p() && y(Y), (g.alertT = Math.max(0, g.alertT - Y)), (g.waveHot = Math.max(0, g.waveHot - Y)));
        let he = se();
        g.waveHot > 0 && he === 0 && !g.queue.length && g.waveHot < 24 && (g.waveHot = 0);
        let V = SLStealth.quiet
          ? SLStealth.reporting
            ? 0.6
            : 0.15
          : g.allCut || g.queue.length || (g.waveHot > 0 && he > 0) ? 1 : g.alertT > 0 || (he > 0 && fe(26)) ? 0.6 : 0.15;
        return (
          V !== g.intensity && ((g.intensity = V), a(n.audio, "setIntensity", V)),
          r.mode === "lock" && !r.locked && !r.touch && r.device !== "pad" && !n.params.shot && !n.params.autostart
            ? ((I -= Y), I <= 0 && ((I = 6), o.message(r.describeMode(), 2.6)))
            : (I = 1.5),
          B(Y),
          !g.lowSaid && i.alive && i.health < 30 && ((g.lowSaid = !0), o.radio && o.radio(Vu.low, 3)),
          !0
        );
      }
      case "paused":
        return (w > 0 ? (w -= Y) : r.pressed("pause") && (l.closePanel() || xe(!1)), !1);
      case "dead":
        return (
          (e.saturation = j0(e.saturation ?? 1, 0.12, 2.2, Y)),
          (e.fade = j0(e.fade || 0, 0.55, 1.4, Y)),
          (SLShip.lean = j0(SLShip.lean, 0, 1.4, Y)),
          E > 1.5 && l.screen !== "dead" && (l.show("dead"), a(n.audio, "setIntensity", 0.15)),
          !0
        );
      case "scene":
        return (SLScenes.update(Y), !1);
      case "complete":
        return (
          (e.fade = j0(e.fade || 0, SLOperations.current.scene ? 1 : 0.72, 0.9, Y)),
          (e.saturation = j0(e.saturation ?? 1, t * 0.7, 1, Y)),
          E > 3.3 && l.screen !== "complete" && (l.show("complete"), a(n.audio, "setIntensity", 0.15)),
          !0
        );
    }
    return !1;
  }
  SLBosses.init(n);
  SLPickups.init(n);
  SLMobile.init(n);
  SLInstall.mount();
  SLBriefing.init(n);
  SLCues.init(n);
  SLStats.init(n);
  SLThrow.init(n);
  SLSpecialFire.init(n);
  SLVariants.init(n);
  SLStealth.init(n);
  SLScenes.init(n);
  SLIsland.init(n);
  SLMissions.bind(n, {
    relayText: () => {
      let Y = g.relays.length - g.cut;
      return g.cut === 0 ? SLOperations.objectiveText(g.relays.length) : Y === 1 ? "Cut the last relay" : "Cut the remaining " + Y + " relays";
    },
    setRelaysActive() {},
    boatPos: () => (n.level.extraction && n.level.extraction.pos) || new K(29, 0, 20),
    radio: (...line) => o.radio && o.radio(...line),
    clearRadio: () => o.clearRadio && o.clearRadio(),
    message: (Y, he) => o.message(Y, he),
    warn: (Y, he) => (o.warn ? o.warn(Y, he) : o.message(Y, he)),
    setObjective: (Y) => o.setObjective(Y),
    refreshMarkers: () => J(),
    objectiveDone: (Y, he, V) => n.events.emit("objective:done", { id: Y, index: he, total: V }),
    wave: (Y, sides) => de(Math.max(0, Y), sides),
    calm,
    finish: finishObjectives,
    fail: missionFail,
    hostageDamageMul: () => (C.difficulty === "standard" ? 0.7 : C.difficulty === "brutal" ? 1.3 : 1),
  });
  return (
    H(),
    h(l.settings.difficulty),
    (i.enabled = !1),
    o.show(!1),
    a(n.weapon, "setVisible", !1),
    r.setGameplay && r.setGameplay(!1),
    a(n.audio, "setIntensity", 0.15),
    n.params.shot || n.params.autostart || l.show("title"),
    C
  );
}
var mT = {
  mats: cv,
  level: Av,
  backdrop: zv,
  ground: Lv,
  fx: Wv,
  weapon: Zy,
  hands: zy,
  enemies: ib,
  props: hv,
  render: rv,
};
window.__frames = 0;
window.__ready = !1;
window.__fatal = null;
window.__errors = [];
var gT = document.getElementById("boot"),
  xT = document.getElementById("boot-msg"),
  vT = document.getElementById("boot-fill");
function yT(n) {
  ((window.__fatal = String(n)), console.error("[fatal] " + n));
  let e = document.getElementById("fatal");
  (e || ((e = document.createElement("div")), (e.id = "fatal"), document.getElementById("app").appendChild(e)),
    (e.textContent = "Saltline could not start: " + n));
}
window.addEventListener("error", (n) => {
  window.__errors.push(String(n.message));
});
{
  let n = console.error.bind(console);
  console.error = (...e) => {
    try {
      window.__errors.push(
        e
          .map((t) => (t && t.stack) || String(t))
          .join(" ")
          .slice(0, 400),
      );
    } catch {}
    n(...e);
  };
}
var lL = () => new Promise((n) => setTimeout(n, 0)),
  coverTimer = 0;
function bootCover(shown) {
  clearTimeout(coverTimer);
  gT.classList.toggle("done", !shown);
  shown ? (gT.hidden = !1) : (coverTimer = setTimeout(() => (gT.hidden = !0), 700));
}
async function fa(n, e) {
  (xT && (xT.textContent = n), vT && (vT.style.width = Math.round(e * 100) + "%"), await lL());
}

