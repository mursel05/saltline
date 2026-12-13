const SLStars = (() => {
  const pct = (v) => Math.round(v * 100);
  const KINDS = {
    time: { label: (op) => `Finish under ${SLOperations.fmt(op.par[0])}`, test: (r, op) => r.time < op.par[0] },
    quiet: { label: (op) => (SLStealth.untilLoud(op) ? "No alarm before the fight starts" : "Never raise the alarm"), test: (r) => r.stealth && !r.alarmed },
    unhurt: { label: (op) => `${hostageOf(op)} takes no damage`, test: (r) => r.hostage === 0, live: (r) => r.hostage > 0 },
    tough: { label: (op, v) => `Take less than ${v} damage`, test: (r, op, v) => r.taken < v, live: (r, v) => r.taken >= v },
    accuracy: { label: (op, v) => `${v}% accuracy or better`, test: (r, op, v) => r.accuracy === null || pct(r.accuracy) >= v },
    takedown: { label: (op, v) => (v > 1 ? `Take down ${v} Hounds from behind` : "Take down a Hound from behind"), test: (r, op, v) => r.takedowns >= v },
    escort: { label: (op, v) => `Deliver the Mule with ${v}% health or more`, test: (r, op, v) => r.escort !== null && pct(r.escort) >= v },
  };

  let n = null;
  let run = fresh();
  let lost = new Set();

  function fresh() {
    return { taken: 0, hostage: 0, takedowns: 0, escort: null };
  }

  function hostageOf(op) {
    const t = SLOperations.tasksOf(op).find((x) => x.type === "hostage");
    return (t && t.name) || "The hostage";
  }

  function goals(op) {
    return (op.goals || []).map(([kind, value]) => ({ id: kind, value, text: KINDS[kind].label(op, value) }));
  }

  function init(game) {
    n = game;
    n.events.on("player:hit", (ev) => {
      if (!ev || ev.src === "fail") return;
      run.taken += ev.amount || 0;
      checkLive();
    });
    n.events.on("player:hitEnemy", (ev) => ev && ev.takedown && run.takedowns++);
    n.events.on("mission:hostagehit", (ev) => {
      run.hostage += (ev && ev.amount) || 0;
      checkLive();
    });
    n.events.on("mission:delivered", (ev) => (run.escort = ev.health));
  }

  function begin() {
    run = fresh();
    lost = new Set();
  }

  function checkLive() {
    if (!n.game || n.game.state !== "playing" || n.game.run.mode === "holdout") return;
    const op = SLOperations.current;
    for (const g of goals(op)) {
      const live = KINDS[g.id].live;
      if (!live || lost.has(g.id) || !live(run, g.value)) continue;
      lost.add(g.id);
      if (SLCampaign.starsOf(op).includes(g.id)) continue;
      n.hud.message(`Star missed: ${g.text}`, 2.6);
      n.events.emit("star:missed", { id: g.id });
    }
  }

  function evaluate(time, accuracy) {
    const op = SLOperations.current;
    const r = { ...run, time, accuracy: accuracy == null ? null : accuracy, stealth: SLStealth.supports(op), alarmed: SLStealth.alarmed };
    return goals(op)
      .filter((g) => KINDS[g.id].test(r, op, g.value))
      .map((g) => g.id);
  }

  return {
    init,
    begin,
    goals,
    evaluate,
    get run() {
      return { ...run };
    },
  };
})();
