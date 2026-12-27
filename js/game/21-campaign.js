var SLCampaign = (() => {
  const KEY = "saltline.campaign.v1";
  const OPS = SLOperations.OPS;
  const unlockAll = /[?&]unlockall=1\b/.test(location.search);
  const VERSION = 3;
  const ENDING = "Campaign complete. The Harbormaster is off.";
  const V2_ORDER = ["first-light", "dry-tanks", "dockworker", "last-light", "kennel-master", "storm-surge", "blackout", "iron-gulls", "black-water", "quiet-boarding", "passenger", "sink-the-signal", "saltline-zero"];
  const CUT_OPS = ["last-light", "blackout"];
  const CHANGED_OPS = ["kennel-master", "saltline-zero", "black-water", "sink-the-signal"];
  const HOLDOUT = {
    yard: {
      name: "Yard",
      premise: "The yard never stops sending machines. Pick your guns and stay alive as long as you can.",
      card: "Saltline Terminal \u00B7 Berth 4 \u00B7 05:42",
      threats: ["Gulls", "Hounds", "Mastiff", "Albatross"],
    },
    ship: {
      name: "Ship",
      premise: "The Kittiwake keeps calling machines from up the coast. Pick your guns and hold the deck as long as you can.",
      card: "MV Kittiwake \u00B7 Open sea \u00B7 05:42",
      threats: ["Gulls", "Hounds", "Mastiff", "Albatross"],
    },
    island: {
      name: "Island",
      premise: "The hall keeps printing machines. Pick your guns and hold the island as long as you can.",
      card: "Fulmar Island \u00B7 Open sea \u00B7 05:42",
      threats: ["Gulls", "Hounds", "Stevedores", "Heron", "Albatross"],
    },
  };
  const BOSSES = { mastiff: ["Mastiff", "heavy walker"], albatross: ["Albatross", "gunship"], heron: ["Heron", "walking gantry crane"] };
  const fresh = () => ({ version: VERSION, open: [], cleared: [], best: {}, op: OPS[0].id, primary: "pac9", sidearm: "pac4", holdoutArea: "yard", gunCredit: 0 });
  const STORY =
    "Saltline Terminal’s security AI has locked down the port and turned its machines on the night crew. Eighteen operations to take the harbor back, hunt it down at sea and follow its signal to land.";
  let st = load();
  let menu = null;
  let els = null;
  let view = "home";
  let lastUnlocks = [];
  let deadReason = null;
  let notice = "";

  function list(ids) {
    return Array.isArray(ids) ? ids : [];
  }

  function knownOps(ids) {
    return list(ids).filter((id) => SLOperations.byId[id]);
  }

  function unlockedInV2(saved, cleared) {
    const reachedFinale = cleared.includes("saltline-zero") || cleared.includes("black-water");
    const open = saved.version === 2 ? list(saved.open) : reachedFinale ? ["saltline-zero"] : [];
    return V2_ORDER.filter((id, i) => i === 0 || cleared.includes(V2_ORDER[i - 1]) || open.includes(id));
  }

  function wholeCount(value) {
    return Number.isFinite(+value) && +value > 0 ? Math.floor(+value) : 0;
  }

  function migrate(saved) {
    const cleared = list(saved.cleared);
    const best = { ...(saved.best && typeof saved.best === "object" ? saved.best : {}) };
    const state = { ...fresh(), ...saved, version: VERSION, cleared: knownOps(cleared), best, holdoutArea: HOLDOUT[saved.holdoutArea] ? saved.holdoutArea : "yard" };
    if (saved.version >= VERSION) return { ...state, open: knownOps(saved.open), gunCredit: wholeCount(saved.gunCredit) };
    if (saved.gunCredit === undefined) for (const id of CHANGED_OPS) delete best[id];
    const cutOpsCleared = CUT_OPS.filter((id) => cleared.includes(id)).length;
    return { ...state, open: knownOps(unlockedInV2(saved, cleared)), gunCredit: Math.max(wholeCount(saved.gunCredit), cutOpsCleared) };
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s && typeof s === "object") return migrate(s);
    } catch {}
    return fresh();
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch {}
  }

  const opIndex = (id) => OPS.findIndex((o) => o.id === id);
  const num = (o) => String(opIndex(o.id) + 1).padStart(2, "0");
  const clearedCount = () => (unlockAll ? OPS.length : st.cleared.length);
  const opUnlocked = (op) => {
    const i = opIndex(op.id);
    return unlockAll || i === 0 || (i > 0 && st.cleared.includes(OPS[i - 1].id)) || st.open.includes(op.id);
  };
  const gatingOp = (g) => OPS.find((o) => o.id === g.unlockAfter);
  const gunListed = (g) => unlockAll || !g.unlockAfter || !!gatingOp(g);
  const gunUnlocked = (g) =>
    unlockAll || (g.unlockAfter ? st.cleared.includes(g.unlockAfter) : clearedCount() + st.gunCredit >= (g.unlock || 0));
  const guns = (slot) => SLArsenal.GUNS.filter((g) => g.slot === slot && gunListed(g));
  const unlockedGuns = (slot) => guns(slot).filter(gunUnlocked);
  const unlockedOps = () => OPS.filter(opUnlocked);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  function valid(list, id, fallback) {
    return list.some((x) => x.id === id) ? id : fallback;
  }

  function normalize() {
    st.op = valid(unlockedOps(), st.op, unlockedOps().slice(-1)[0].id);
    st.primary = valid(unlockedGuns("primary"), st.primary, "pac9");
    st.sidearm = valid(unlockedGuns("sidearm"), st.sidearm, "pac4");
    SLOperations.select(st.op);
  }

  function snapshot() {
    return {
      ops: new Set(unlockedOps().map((o) => o.id)),
      guns: new Set(SLArsenal.GUNS.filter(gunUnlocked).map((g) => g.id)),
    };
  }

  function complete(time, rating) {
    const op = SLOperations.current;
    const before = snapshot();
    st.cleared.includes(op.id) || st.cleared.push(op.id);
    const prev = st.best[op.id];
    if (!prev || time < prev.time) st.best[op.id] = { time: Math.round(time), rating };
    const after = snapshot();
    lastUnlocks = [
      ...OPS.filter((o) => after.ops.has(o.id) && !before.ops.has(o.id)).map((o) => `Op ${num(o)} ${o.name}`),
      ...SLArsenal.GUNS.filter((g) => after.guns.has(g.id) && !before.guns.has(g.id)).map((g) => g.name),
    ];
    save();
    render();
  }

  function nextOp() {
    const i = opIndex(SLOperations.current.id);
    const nx = OPS[i + 1];
    return nx && opUnlocked(nx) ? nx : null;
  }

  function next() {
    const nx = nextOp();
    if (!nx) return !1;
    st.op = nx.id;
    save();
    normalize();
    render();
    return !0;
  }

  function operation() {
    normalize();
    return SLOperations.current;
  }

  function taskLines(op) {
    const exit = SLAreas.exit(op.area).name;
    const out = [];
    for (const t of SLOperations.tasksOf(op) || []) {
      if (t.type === "relays") out.push(`Cut ${(t.relays || op.relays || []).length} uplink relays`);
      else if (t.type === "fuel") out.push(`Carry ${t.cans.length} fuel cans to the ${exit}`);
      else if (t.type === "hostage") out.push(`Free ${t.name || "the hostage"} and escort them to the ${exit} alive`);
      else if (t.type === "uplink")
        out.push(`${t.holdText || "Hold the uplink zone"} for ${t.seconds || 45}s`);
      else if (t.type === "charges") out.push(t.arm ? `Plant ${t.targets.length} charges in the ${t.unit || "hull"}` : `Plant charges on ${t.targets.length} generators`);
      else if (t.type === "escape") out.push(t.texts ? `${t.texts.goal}, then get out` : "Light the fuses and get off the ship");
      else if (t.type === "boss") out.push(`Destroy the ${BOSSES[t.kind].join(" ")}`);
      else if (t.type === "elim") out.push(`Clear the ${t.label || "area"} of hostiles`);
      else if (t.type === "hunt") {
        const name = (t.name || "alpha").toLowerCase();
        out.push(t.targets.length === 1 ? `Hunt down the armored ${name}` : `Hunt down ${t.targets.length} armored ${name}s`);
      }
      else if (t.type === "nests") out.push(`Destroy ${t.sites.length} ${t.kind === "stevedore" ? "assembly" : "kennel"} docks`);
      else if (t.type === "defuse") out.push(`Defuse ${t.bombs.length} timed ${t.label || "charge"}s`);
      else if (t.type === "recon") out.push(`Paint ${t.targets.length} ${(t.unit || "roost").toLowerCase()} masts through your sights`);
      else if (t.type === "payload") out.push(`Escort the ${t.label || "Mule"} to the core`);
    }
    out.push(`Reach the ${exit}`);
    return out;
  }

  function taskIcons(op) {
    const map = { relays: "Relays", fuel: "Fuel", hostage: "Rescue", uplink: "Defend", charges: "Demolition", boss: "Boss", elim: "Clear", hunt: "Hunt", nests: "Sabotage", defuse: "Defuse", recon: "Recon", payload: "Escort", escape: "Escape" };
    return [...new Set((SLOperations.tasksOf(op) || []).map((t) => map[t.type]).filter(Boolean))];
  }

  function threats(op) {
    const m = op.mods || {};
    const out = [];
    const boss = (SLOperations.tasksOf(op) || []).find((t) => t.type === "boss");
    const called = boss?.kind === "heron" && SLHeron.SPEC.call.type;
    out.push(m.only === "hound" ? "Hounds only" : m.only === "gull" ? "Gull swarms" : m.only === "stevedore" ? "Stevedores only" : m.patrol?.stevedore || m.waveAdd?.stevedore || called === "stevedore" ? "Gulls, Hounds and Stevedores" : "Gulls and Hounds");
    boss && out.push(`Boss: ${BOSSES[boss.kind][0]}`);
    for (const k of Object.keys(m.variants || {})) SLVariants.SPEC[k] && out.push(SLVariants.SPEC[k].label + "s");
    (m.maxAliveAdd || 0) > 0 && out.push("Heavier waves");
    return out;
  }

  function conditions(op) {
    const a = op.atmos || {};
    const out = [];
    a.thunder ? out.push("Thunderstorm") : (a.rain || 0) >= 0.5 ? out.push("Heavy rain") : (a.rain || 0) >= 0.25 && out.push("Rain");
    (a.exposure || 1) < 0.65 ? out.push("Night") : (a.exposure || 1) < 0.85 && out.push("Low light");
    op.timeLimit && out.push(`Time limit ${SLOperations.fmt(op.timeLimit)}`);
    out.length || out.push("Clear");
    return out;
  }

  function gunLock(g) {
    if (g.unlockAfter) return `Unlocks after ${gatingOp(g).name}`;
    const need = g.unlock - st.gunCredit;
    return `Unlocks after ${need} op${need > 1 ? "s" : ""} cleared`;
  }

  function attach(n, m) {
    menu = m;
    const root = m.root;
    const title = root.querySelector(".m-title");
    const main = title && title.querySelector(".m-title-main");
    const actions = main && main.querySelector(".m-actions");
    if (!main || !actions) return;
    title.classList.add("sl-title");
    actions.classList.add("sl-home-actions");
    actions.innerHTML = `
      <button class="btn primary" data-sl="campaign">Campaign</button>
      <button class="btn" data-sl="holdout">Holdout</button>
      <button class="btn" data-act="controls">How to play</button>
      <button class="btn" data-act="settings">Settings</button>
      <button class="btn" data-sl="stats">Stats</button>
      <button class="sl-hidden-deploy" data-act="deploy" tabindex="-1" aria-hidden="true"></button>`;
    const hint = document.createElement("p");
    hint.className = "sl-home-hint";
    actions.after(hint);
    const noticeLine = document.createElement("p");
    noticeLine.className = "sl-notice";
    noticeLine.setAttribute("role", "alert");
    noticeLine.hidden = !0;
    hint.after(noticeLine);

    const pick = main.querySelector(".m-pick");
    pick && pick.classList.add("sl-home-pick");

    const panel = document.createElement("div");
    panel.className = "sl-ops";
    panel.innerHTML = `
      <div class="sl-ops-head">
        <div><span class="sl-k sl-head-k"></span><h2 class="sl-head-t"></h2></div>
        <div class="sl-progress"></div>
        <div class="sl-areas seg" role="group" aria-label="Where to hold out">${Object.entries(HOLDOUT)
          .map(([id, area]) => `<button type="button" data-area="${id}" aria-pressed="false">${area.name}</button>`)
          .join("")}</div>
      </div>
      <div class="sl-ops-body">
        <div class="sl-op-list" role="listbox" aria-label="Operations"></div>
        <div class="sl-op-detail">
          <div class="sl-brief">
          <div class="sl-map"></div>
          <div class="sl-brief-text">
          <div class="sl-k sl-d-chapter"></div>
          <h3 class="sl-d-name"></h3>
          <p class="sl-d-premise"></p>
          <div class="sl-d-grid">
            <div><span class="sl-k sl-d-tasks-k">Objectives</span><ol class="sl-d-tasks"></ol></div>
            <div><span class="sl-k">Threats</span><ul class="sl-d-threats"></ul><span class="sl-k">Conditions</span><ul class="sl-d-cond"></ul></div>
          </div>
          <div class="sl-d-best"></div>
          </div>
          </div>
          <div class="sl-loadout">
            <div class="sl-slot"><span class="sl-k">Primary</span><div class="sl-guns" data-slot="primary"></div></div>
            <div class="sl-slot"><span class="sl-k">Sidearm</span><div class="sl-guns" data-slot="sidearm"></div></div>
            <p class="sl-gun-note"></p>
          </div>
          <div class="sl-diff"><span class="sl-k">Difficulty</span><div class="seg">${["standard", "hard", "brutal"]
            .map((d) => `<button data-d="${d}" aria-pressed="false">${d[0].toUpperCase() + d.slice(1)}</button>`)
            .join("")}</div></div>
        </div>
      </div>
      <div class="sl-ops-foot">
        <button class="btn" data-sl="back">Back</button>
        <button class="btn sl-deploy" data-sl="deploy">Deploy</button>
      </div>`;
    main.appendChild(panel);

    const debrief = root.querySelector('.m-screen[data-s="complete"]');
    const debriefActions = debrief.querySelector(".m-actions");
    const unlockLine = document.createElement("p");
    unlockLine.className = "m-line sl-unlocks";
    debriefActions.before(unlockLine);
    const nextBtn = document.createElement("button");
    nextBtn.className = "btn primary";
    nextBtn.dataset.act = "nextop";
    nextBtn.textContent = "Next operation";
    debriefActions.prepend(nextBtn);
    for (const s of ["paused", "dead", "complete"]) {
      const box = root.querySelector(`.m-screen[data-s="${s}"] .m-actions`);
      const b = document.createElement("button");
      b.className = "btn";
      b.dataset.act = "totitle";
      b.textContent = "Quit to title";
      box && box.appendChild(b);
    }

    els = {
      root,
      title,
      panel,
      hint,
      notice: noticeLine,
      headK: panel.querySelector(".sl-head-k"),
      headT: panel.querySelector(".sl-head-t"),
      holdoutBtn: actions.querySelector('[data-sl="holdout"]'),
      campaignBtn: actions.querySelector('[data-sl="campaign"]'),
      hiddenDeploy: actions.querySelector('[data-act="deploy"]'),
      deployBtn: panel.querySelector('[data-sl="deploy"]'),
      premise: main.querySelector(".m-premise"),
      list: panel.querySelector(".sl-op-list"),
      progress: panel.querySelector(".sl-progress"),
      areas: [...panel.querySelectorAll("[data-area]")],
      d: {
        chapter: panel.querySelector(".sl-d-chapter"),
        name: panel.querySelector(".sl-d-name"),
        premise: panel.querySelector(".sl-d-premise"),
        map: panel.querySelector(".sl-map"),
        tasksK: panel.querySelector(".sl-d-tasks-k"),
        tasks: panel.querySelector(".sl-d-tasks"),
        threats: panel.querySelector(".sl-d-threats"),
        cond: panel.querySelector(".sl-d-cond"),
        best: panel.querySelector(".sl-d-best"),
      },
      gunsP: panel.querySelector('[data-slot="primary"]'),
      gunsS: panel.querySelector('[data-slot="sidearm"]'),
      gunNote: panel.querySelector(".sl-gun-note"),
      card: root.querySelector(".loc-card b"),
      cardSub: root.querySelector(".loc-card span"),
      debriefK: debrief.querySelector(".m-k"),
      debriefH: debrief.querySelector(".m-h"),
      redeploy: debrief.querySelector('[data-act="redeploy"]'),
      nextBtn,
      unlockLine,
      deadK: root.querySelector('.m-screen[data-s="dead"] .m-k'),
    };
    els.cardSubDefault = els.cardSub.textContent;
    els.deadDefault = els.deadK.textContent;

    root.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-sl], [data-op], [data-gun], [data-area]");
      if (!b || !root.contains(b)) return;
      if (b.dataset.op) return selectOp(b.dataset.op);
      if (b.dataset.gun) return selectGun(b.dataset.gun);
      if (b.dataset.area) return selectArea(b.dataset.area);
      const a = b.dataset.sl;
      a === "campaign"
        ? openOps()
        : a === "holdout"
          ? openHoldout()
          : a === "stats"
            ? SLStats.open()
            : a === "back"
              ? back()
            : a === "deploy" && !els.deployBtn.disabled && (setMode(view === "holdout" ? "holdout" : "mission"), els.hiddenDeploy.click());
    });
    addEventListener(
      "keydown",
      (ev) => {
        ev.code === "Escape" && back() && (ev.preventDefault(), ev.stopPropagation());
      },
      !0,
    );
    normalize();
    setView("home");
  }

  function setMode(mode) {
    const b = els.root.querySelector(`.seg button[data-m="${mode}"]`);
    b && b.getAttribute("aria-pressed") !== "true" && b.click();
  }

  function setView(v) {
    view = v;
    if (!els) return;
    v === "home" && normalize();
    els.title.classList.toggle("sl-view-ops", v !== "home");
    els.title.classList.toggle("sl-view-holdout", v === "holdout");
    els.campaignBtn.classList.toggle("primary", v === "home");
    els.deployBtn.classList.toggle("primary", v !== "home");
    render();
  }

  function setNotice(text) {
    notice = text || "";
    els && ((els.notice.textContent = notice), (els.notice.hidden = !notice));
  }

  function openOps() {
    setMode("mission");
    setView("ops");
    setTimeout(() => {
      const cur = els.list.querySelector(".sl-opc.on");
      cur && cur.focus({ preventScroll: !0 });
      cur && cur.scrollIntoView && cur.scrollIntoView({ block: "nearest" });
    }, 40);
  }

  function openHoldout() {
    setMode("holdout");
    setView("holdout");
    setTimeout(() => els.deployBtn.focus({ preventScroll: !0 }), 40);
  }

  function back() {
    if (!els || view === "home" || !menu || menu.screen !== "title" || menu.panelOpen) return !1;
    const from = view === "holdout" ? els.holdoutBtn : els.campaignBtn;
    setView("home");
    setTimeout(() => from.focus({ preventScroll: !0 }), 30);
    return !0;
  }

  function selectOp(id) {
    const op = SLOperations.byId[id];
    if (!op) return;
    st.op = id;
    if (opUnlocked(op)) {
      save();
      normalize();
    } else SLOperations.select(id);
    render();
  }

  function selectGun(id) {
    const g = SLArsenal.byId[id];
    if (!g || !gunUnlocked(g)) return;
    st[g.slot] = id;
    save();
    render();
  }

  function selectArea(id) {
    st.holdoutArea = id;
    save();
    render();
  }

  function renderList() {
    const cur = st.op;
    let html = "";
    let lastChapter = "";
    for (const op of OPS) {
      const open = opUnlocked(op);
      const done = st.cleared.includes(op.id);
      const best = st.best[op.id];
      if (op.chapter !== lastChapter) {
        lastChapter = op.chapter;
        html += `<div class="sl-chapter">${esc(op.chapter || "")}</div>`;
      }
      html += `<button type="button" class="sl-opc${op.id === cur ? " on" : ""}${open ? "" : " locked"}${done ? " done" : ""}" data-op="${op.id}" role="option" aria-selected="${op.id === cur}">
        <b>${num(op)}</b><span class="sl-opc-n">${esc(op.name)}</span>
        <span class="sl-opc-t">${open ? esc(taskIcons(op).join(" · ")) : "Locked"}</span>
        <i>${done ? esc(best ? best.rating : "✓") : open ? "" : "\u{1F512}"}</i>
      </button>`;
    }
    els.list.innerHTML = html;
  }

  function renderGuns(box, slot) {
    box.innerHTML = guns(slot)
      .map((g) => {
        const ok = gunUnlocked(g);
        const on = st[slot] === g.id;
        return `<button type="button" class="sl-gun${on ? " on" : ""}${ok ? "" : " locked"}" data-gun="${g.id}" aria-pressed="${on}" ${ok ? "" : `title="${esc(gunLock(g))}"`}>
          <span>${esc(g.name)}</span><small>${ok ? esc(g.kind || g.blurb.split(".")[0]) : esc(gunLock(g))}</small>
        </button>`;
      })
      .join("");
  }

  function renderLoadout() {
    renderGuns(els.gunsP, "primary");
    renderGuns(els.gunsS, "sidearm");
    els.gunNote.textContent = [SLArsenal.byId[st.primary], SLArsenal.byId[st.sidearm]].map((x) => `${x.name}: ${x.blurb}`).join("  ");
  }

  function holdoutBest() {
    try {
      return +localStorage.getItem(cs.bestKey[st.holdoutArea]) || 0;
    } catch {
      return 0;
    }
  }

  function renderHoldout() {
    const best = holdoutBest();
    els.headK.textContent = "Holdout";
    els.headT.textContent = "Choose your loadout";
    els.d.chapter.textContent = "Endless waves · Score attack";
    els.d.name.textContent = "Holdout";
    els.d.premise.textContent = HOLDOUT[st.holdoutArea].premise;
    for (const b of els.areas) b.setAttribute("aria-pressed", String(b.dataset.area === st.holdoutArea));
    els.d.tasksK.textContent = "Rules";
    els.d.tasks.innerHTML = ["Every wave is bigger and tougher", `A boss leads every ${cs.bossEvery}th wave`, "Clearing a wave restores health and ammo"].map((t) => `<li>${esc(t)}</li>`).join("");
    els.d.threats.innerHTML = HOLDOUT[st.holdoutArea].threats.map((t) => `<li>${t}</li>`).join("");
    els.d.cond.innerHTML = "<li>No extraction</li>";
    els.d.best.textContent = best ? `Best score ${best.toLocaleString("en-US")}` : "No score yet";
    els.deployBtn.disabled = !1;
    els.deployBtn.textContent = "Start Holdout";
    els.d.chapter.closest(".sl-op-detail").classList.remove("locked");
  }

  function render() {
    if (!els) return;
    const op = SLOperations.byId[st.op] || SLOperations.current;
    const open = opUnlocked(op);
    const holdout = (menu.settings && menu.settings.mode) === "holdout";
    const nx = OPS.find((o) => opUnlocked(o) && !st.cleared.includes(o.id));
    els.premise.textContent = STORY;
    const done = OPS.every((o) => st.cleared.includes(o.id));
    if (done) els.hint.textContent = ENDING;
    else els.hint.innerHTML =
      `<b>Campaign</b> ${clearedCount()}/${OPS.length} cleared` +
      (nx ? ` · next: Op ${num(nx)} ${esc(nx.name)}` : " · complete") +
      ` <span>—</span> <b>Holdout</b> endless waves, score attack`;
    els.progress.textContent = `${clearedCount()} / ${OPS.length} cleared`;
    if (view !== "home") renderLoadout();
    if (view === "holdout") renderHoldout();
    if (view === "ops") {
      renderList();
      els.headK.textContent = "Campaign";
      els.headT.textContent = "Select operation";
      els.d.tasksK.textContent = "Objectives";
      els.d.chapter.textContent = `Op ${num(op)} · ${op.chapter || ""} · ${op.clock}`;
      els.d.name.textContent = op.name;
      els.d.premise.textContent = open ? op.premise : `Locked. Clear Op ${num(OPS[opIndex(op.id) - 1])} ${OPS[opIndex(op.id) - 1].name} first.`;
      els.d.tasks.innerHTML = taskLines(op).map((t) => `<li>${esc(t)}</li>`).join("");
      els.d.threats.innerHTML = threats(op).map((t) => `<li>${esc(t)}</li>`).join("");
      els.d.cond.innerHTML = conditions(op).map((t) => `<li>${esc(t)}</li>`).join("");
      els.d.map.innerHTML = SLBriefing.markup(op);
      const best = st.best[op.id];
      els.d.best.textContent = best
        ? `Best ${SLOperations.fmt(best.time)} · Rating ${best.rating} · Par ${SLOperations.fmt(op.par[0])}`
        : `Par ${SLOperations.fmt(op.par[0])}`;
      els.deployBtn.disabled = !open;
      els.deployBtn.textContent = open ? `Deploy · Op ${num(op)}` : "Locked";
      els.d.chapter.closest(".sl-op-detail").classList.toggle("locked", !open);
    }
    const cardOp = SLOperations.current;
    els.card.textContent = holdout ? HOLDOUT[st.holdoutArea].card : `${cardOp.name} · ${SLAreas.get(cardOp.area).place} · ${cardOp.clock}`;
    els.cardSub.textContent = holdout ? els.cardSubDefault : cardOp.card;
    renderDebrief();
  }

  function renderDebrief() {
    if (!els) return;
    const op = SLOperations.current;
    const nx = nextOp();
    const ended = opIndex(op.id) === OPS.length - 1 && OPS.every((o) => st.cleared.includes(o.id));
    els.debriefK.textContent = `Op ${num(op)} · ${op.name} · Debrief`;
    els.debriefH.textContent = op.debrief;
    els.nextBtn.hidden = !nx;
    els.nextBtn.textContent = nx ? `Next: ${nx.name}` : "Next operation";
    els.redeploy.classList.toggle("primary", !nx);
    els.redeploy.textContent = nx ? "Replay operation" : "Redeploy";
    els.unlockLine.textContent = lastUnlocks.length
      ? `Unlocked: ${lastUnlocks.join(" · ")}`
      : ended
        ? ENDING
        : "";
    els.unlockLine.hidden = !els.unlockLine.textContent;
  }

  function setDeadReason(text) {
    deadReason = text || null;
    els && (els.deadK.textContent = text || els.deadDefault);
  }

  function beginRun() {
    lastUnlocks = [];
    setNotice("");
    normalize();
    renderDebrief();
  }

  return {
    attach,
    complete,
    next,
    beginRun,
    operation,
    setNotice,
    bossName: (kind) => BOSSES[kind][0],
    get holdoutArea() {
      return st.holdoutArea;
    },
    setDeadReason,
    get deadReason() {
      return deadReason;
    },
    render,
    back,
    remember(key, value) {
      st[key] = value;
      save();
    },
    home: () => setView("home"),
    primary: () => st.primary,
    sidearm: () => st.sidearm,
    get view() {
      return view;
    },
    get state() {
      return st;
    },
    reset() {
      st = fresh();
      save();
      normalize();
      render();
    },
  };
})();
