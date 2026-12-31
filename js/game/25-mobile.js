const SLMobile = (() => {
  const KEY = "saltline.touch";
  const IDS = ["fire", "ads", "jump", "reload", "swap", "interact", "crouch", "melee", "frag", "smoke", "pause", "leanL", "leanR"];
  const LABELS = { stick: "MOVE", fire: "FIRE", ads: "AIM", reload: "RLD", swap: "SWAP", jump: "JUMP", interact: "USE", crouch: "CROUCH", melee: "MELEE", frag: "FRAG", smoke: "SMOKE", pause: "II", leanL: "◂", leanR: "▸" };
  const CLASSES = { leanL: "t-lean t-leanL", leanR: "t-lean t-leanR", stick: "t-stickpad" };
  const EDIT_IDS = [...IDS, "stick"];
  const STICK_MODES = [
    ["float", "Floating stick"],
    ["fixed", "Fixed stick"],
  ];
  const PRESETS = [
    ["default", "Default"],
    ["left", "Left-handed"],
    ["claw", "Claw"],
  ];
  const CLAW = {
    fire: [0.86, 0.56],
    ads: [0.12, 0.32],
    leanL: [0.22, 0.32],
    leanR: [0.32, 0.32],
    jump: [0.9, 0.8],
    reload: [0.75, 0.83],
    swap: [0.64, 0.9],
    interact: [0.72, 0.6],
    crouch: [0.53, 0.9],
    melee: [0.62, 0.7],
    frag: [0.78, 0.32],
    smoke: [0.88, 0.32],
  };
  const NAMES = { stick: "Move stick", leanL: "Lean left", leanR: "Lean right", ads: "Aim", reload: "Reload", interact: "Use", melee: "Melee", frag: "Frag grenade", smoke: "Smoke grenade", pause: "Pause" };
  const MODES = { ads: "tap", lean: "hold", crouch: "tap" };
  const START_ACTS = new Set(["deploy", "retry", "redeploy", "restart", "resume"]);
  const SIZE = [0.6, 1.6];
  const OPACITY = [0.2, 1];
  const SNAP = 4;
  const HINT = "Drag a button to move it, tap it to resize. Drag this panel by its title, or minimize it, to reach buttons under it.";

  let n = null;
  let st = load();
  let editor = null;
  let rotate = null;
  let pausedByRotate = false;
  let allowPortrait = false;
  let applyQueued = false;

  function fresh() {
    return { preset: "default", autoFs: true, stick: "float", modes: { ...MODES }, custom: { landscape: {}, portrait: {} } };
  }

  function load() {
    const s = fresh();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") {
        if (PRESETS.some((p) => p[0] === raw.preset)) s.preset = raw.preset;
        if (typeof raw.autoFs === "boolean") s.autoFs = raw.autoFs;
        if (raw.stick === "fixed" || raw.stick === "float") s.stick = raw.stick;
        if (raw.modes && typeof raw.modes === "object")
          for (const k in MODES) if (raw.modes[k] === "hold" || raw.modes[k] === "tap") s.modes[k] = raw.modes[k];
        for (const o of ["landscape", "portrait"]) {
          const c = raw.custom && raw.custom[o];
          if (c && typeof c === "object") for (const id of EDIT_IDS) if (c[id]) s.custom[o][id] = clean(c[id]);
        }
      }
    } catch {}
    return s;
  }

  function clean(v) {
    const num = (x, lo, hi) => (typeof x === "number" && isFinite(x) ? Math.min(hi, Math.max(lo, x)) : null);
    const out = {};
    const x = num(v.x, 0, 1);
    const y = num(v.y, 0, 1);
    if (x !== null && y !== null) ((out.x = x), (out.y = y));
    const s = num(v.s, SIZE[0], SIZE[1]);
    if (s !== null) out.s = s;
    const o = num(v.o, OPACITY[0], OPACITY[1]);
    if (o !== null) out.o = o;
    return out;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch {}
  }

  const orient = () => (innerWidth >= innerHeight ? "landscape" : "portrait");
  const isTouch = () => (navigator.maxTouchPoints || 0) > 0 || (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches);
  const standalone = () =>
    navigator.standalone === true ||
    (typeof matchMedia === "function" && (matchMedia("(display-mode: fullscreen)").matches || matchMedia("(display-mode: standalone)").matches));
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const fsTarget = () => document.getElementById("app") || document.documentElement;
  const canFs = () => {
    const el = fsTarget();
    return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen) && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false);
  };

  function btnHTML(id) {
    return `<button class="t-btn ${CLASSES[id] || "t-" + id}" data-a="${id}" type="button"><span>${LABELS[id]}</span></button>`;
  }

  function uiRoot() {
    return document.getElementById("ui") || document.body;
  }

  function insets() {
    const p = document.createElement("div");
    p.style.cssText =
      "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    document.body.appendChild(p);
    const cs = getComputedStyle(p);
    const r = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    p.remove();
    return r;
  }

  let defaultsCache = null;

  function defaults() {
    const sizeKey = innerWidth + "x" + innerHeight;
    if (defaultsCache && defaultsCache.key === sizeKey) return defaultsCache.value;
    const probe = document.createElement("div");
    probe.className = "touch on";
    probe.style.visibility = "hidden";
    probe.innerHTML = IDS.map(btnHTML).join("");
    probe.querySelector(".t-interact").classList.add("on");
    uiRoot().appendChild(probe);
    const W = innerWidth || 1;
    const H = innerHeight || 1;
    const out = {};
    for (const b of probe.querySelectorAll(".t-btn")) {
      const r = b.getBoundingClientRect();
      out[b.dataset.a] = [(r.left + r.width / 2) / W, (r.top + r.height / 2) / H];
    }
    probe.remove();
    defaultsCache = { key: sizeKey, value: out };
    return out;
  }

  function basePositions(preset) {
    if (preset === "claw") return CLAW;
    if (preset === "left") {
      const d = defaults();
      const out = {};
      const twin = { leanL: "leanR", leanR: "leanL" };
      for (const id of IDS) {
        if (id === "pause") continue;
        const src = d[twin[id] || id];
        out[id] = [1 - src[0], twin[id] ? Math.max(src[1], 0.52) : src[1]];
      }
      return out;
    }
    return {};
  }

  function layoutFor(o, preset = st.preset) {
    const base = basePositions(preset);
    const custom = st.custom[o] || {};
    const out = {};
    const stickHome = preset === "left" ? [0.86, 0.7] : [0.14, 0.7];
    for (const id of EDIT_IDS) {
      const c = custom[id] || {};
      const pos = c.x != null ? [c.x, c.y] : base[id] || (id === "stick" ? stickHome : null);
      out[id] = { pos, s: c.s != null ? c.s : 1, o: c.o != null ? c.o : null };
    }
    return out;
  }

  function paint(root, layout) {
    for (const b of root.querySelectorAll(".t-btn[data-a]")) {
      const l = layout[b.dataset.a];
      if (!l) continue;
      const st2 = b.style;
      st2.left = st2.top = st2.right = st2.bottom = st2.transform = "";
      if (l.pos) {
        st2.left = (l.pos[0] * 100).toFixed(3) + "%";
        st2.top = (l.pos[1] * 100).toFixed(3) + "%";
        st2.right = "auto";
        st2.bottom = "auto";
        st2.transform = `translate(-50%,-50%) scale(${l.s})`;
      } else if (l.s !== 1) st2.transform = `scale(${l.s})`;
      l.o != null ? st2.setProperty("--o", l.o) : st2.removeProperty("--o");
    }
  }

  const markPreset = () => (document.documentElement.dataset.touchPreset = st.preset);

  function applyAll() {
    applyQueued = false;
    markPreset();
    const root = document.querySelector("#ui > .touch:not(.sl-tedit-touch)") || document.querySelector(".touch:not(.sl-tedit-touch)");
    const layout = layoutFor(orient());
    if (root) paint(root, layout);
    if (n && n.input) ((n.input.stickRight = st.preset === "left"), (n.input.touchModes = { ...st.modes }), pushStick(layout));
    if (editor) (editor.refresh(), editor.onResize());
  }

  function pushStick(layout) {
    const l = layout.stick;
    n.input.setStick && n.input.setStick({ mode: st.stick, x: l.pos[0], y: l.pos[1], s: l.s, o: l.o });
  }

  function queueApply() {
    if (applyQueued) return;
    applyQueued = true;
    requestAnimationFrame(applyAll);
  }

  function setPreset(p) {
    st.preset = p;
    st.custom = { landscape: {}, portrait: {} };
    save();
    applyAll();
  }

  function setCustom(id, patch) {
    const o = orient();
    const cur = st.custom[o][id] || {};
    st.custom[o][id] = clean({ ...cur, ...patch });
    save();
  }

  function openEditor() {
    if (editor) return;
    const wrap = document.createElement("div");
    wrap.className = "sl-tedit";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-label", "Edit touch layout");
    wrap.innerHTML = `
      <div class="sl-tedit-zone"><span>Move stick</span></div>
      <div class="touch on sl-tedit-touch">${EDIT_IDS.map(btnHTML).join("")}</div>
      <div class="sl-tedit-bar">
        <div class="sl-tedit-head" title="Drag to move this panel"><i class="sl-tedit-grip" aria-hidden="true"></i><b>Touch layout</b><span data-f="orient"></span><button type="button" class="sl-tedit-min" data-te="min" aria-label="Minimize panel" aria-expanded="true">–</button></div>
        <div class="seg" role="group" aria-label="Preset">${PRESETS.map((p) => `<button type="button" data-preset="${p[0]}" aria-pressed="false">${p[1]}</button>`).join("")}</div>
        <div class="seg" role="group" aria-label="Move stick">${STICK_MODES.map((p) => `<button type="button" data-stickmode="${p[0]}" aria-pressed="false">${p[1]}</button>`).join("")}</div>
        <p class="sl-tedit-hint" data-f="hint">${HINT}</p>
        <div class="sl-tedit-sel" hidden>
          <div class="slider"><label for="te-size">Size</label><input id="te-size" type="range" min="${SIZE[0] * 100}" max="${SIZE[1] * 100}" step="5"><output data-o="size"></output></div>
          <div class="slider"><label for="te-op">Opacity</label><input id="te-op" type="range" min="${OPACITY[0] * 100}" max="${OPACITY[1] * 100}" step="5"><output data-o="op"></output></div>
        </div>
        <div class="sl-tedit-actions"><button type="button" class="btn small" data-te="reset">Reset</button><button type="button" class="btn small primary" data-te="done">Done</button></div>
      </div>`;
    uiRoot().appendChild(wrap);
    const q = (s) => wrap.querySelector(s);
    const stage = q(".sl-tedit-touch");
    const bar = q(".sl-tedit-bar");
    const head = q(".sl-tedit-head");
    const minBtn = q('[data-te="min"]');
    let barDrag = null;
    const clampBar = (x, y) => {
      const r = bar.getBoundingClientRect();
      return [Math.min(innerWidth - r.width - 4, Math.max(4, x)), Math.min(innerHeight - r.height - 4, Math.max(4, y))];
    };
    const placeBar = (x, y) => {
      const [cx, cy] = clampBar(x, y);
      bar.style.left = cx + "px";
      bar.style.top = cy + "px";
      bar.style.transform = "none";
    };
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      const r = bar.getBoundingClientRect();
      barDrag = { pid: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
      try {
        head.setPointerCapture(e.pointerId);
      } catch {}
    });
    head.addEventListener("pointermove", (e) => {
      if (!barDrag || e.pointerId !== barDrag.pid) return;
      e.preventDefault();
      placeBar(e.clientX - barDrag.dx, e.clientY - barDrag.dy);
    });
    const endBar = (e) => {
      if (barDrag && e.pointerId === barDrag.pid) barDrag = null;
    };
    head.addEventListener("pointerup", endBar);
    head.addEventListener("pointercancel", endBar);
    stage.querySelector(".t-interact").classList.add("on");
    const sel = q(".sl-tedit-sel");
    const size = q("#te-size");
    const op = q("#te-op");
    const hint = q('[data-f="hint"]');
    let selected = null;
    let drag = null;

    function refresh() {
      const o = orient();
      q('[data-f="orient"]').textContent = o === "landscape" ? "Landscape" : "Portrait";
      for (const b of wrap.querySelectorAll("[data-preset]")) b.setAttribute("aria-pressed", String(b.dataset.preset === st.preset));
      wrap.classList.toggle("stick-right", st.preset === "left");
      wrap.classList.toggle("stick-fixed", st.stick === "fixed");
      for (const b of wrap.querySelectorAll("[data-stickmode]")) b.setAttribute("aria-pressed", String(b.dataset.stickmode === st.stick));
      selected === "stick" && st.stick !== "fixed" && (selected = null);
      const layout = layoutFor(o);
      paint(stage, layout);
      for (const b of stage.querySelectorAll(".t-btn")) b.classList.toggle("sel", b.dataset.a === selected);
      sel.hidden = !selected;
      if (selected) {
        const l = layout[selected];
        size.value = Math.round(l.s * 100);
        op.value = Math.round((l.o != null ? l.o : 1) * 100);
        q('[data-o="size"]').textContent = size.value + "%";
        q('[data-o="op"]').textContent = op.value + "%";
        hint.textContent = `${NAMES[selected] || LABELS[selected]} selected`;
      } else hint.textContent = HINT;
    }

    function select(id) {
      selected = id;
      refresh();
    }

    stage.addEventListener("pointerdown", (e) => {
      const b = e.target.closest(".t-btn");
      if (!b) return;
      e.preventDefault();
      const r = b.getBoundingClientRect();
      drag = { id: b.dataset.a, el: b, pid: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), w: r.width, h: r.height, moved: false, sx: e.clientX, sy: e.clientY };
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
      select(drag.id);
      wrap.classList.add("dragging");
    });
    stage.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      e.preventDefault();
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      drag.moved = true;
      const W = innerWidth;
      const H = innerHeight;
      const ins = drag.ins || (drag.ins = insets());
      const m = 6;
      const snap = (v) => Math.round(v / SNAP) * SNAP;
      const cx = Math.min(W - ins.r - m - drag.w / 2, Math.max(ins.l + m + drag.w / 2, snap(e.clientX - drag.dx)));
      const cy = Math.min(H - ins.b - m - drag.h / 2, Math.max(ins.t + m + drag.h / 2, snap(e.clientY - drag.dy)));
      setCustom(drag.id, { x: cx / W, y: cy / H });
      paint(stage, layoutFor(orient()));
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      drag = null;
      wrap.classList.remove("dragging");
      applyAll();
    };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("contextmenu", (e) => e.preventDefault());

    size.addEventListener("input", () => {
      if (!selected) return;
      setCustom(selected, { s: +size.value / 100 });
      applyAll();
    });
    op.addEventListener("input", () => {
      if (!selected) return;
      setCustom(selected, { o: +op.value / 100 });
      applyAll();
    });
    wrap.addEventListener("click", (e) => {
      const p = e.target.closest("[data-preset]");
      if (p) return setPreset(p.dataset.preset);
      const sm = e.target.closest("[data-stickmode]");
      if (sm) {
        st.stick = sm.dataset.stickmode === "fixed" ? "fixed" : "float";
        save();
        return applyAll();
      }
      const a = e.target.closest("[data-te]");
      if (!a) return;
      if (a.dataset.te === "min") {
        const min = bar.classList.toggle("collapsed");
        minBtn.textContent = min ? "+" : "–";
        minBtn.setAttribute("aria-expanded", String(!min));
        minBtn.setAttribute("aria-label", min ? "Expand panel" : "Minimize panel");
        if (bar.style.transform === "none") {
          const r = bar.getBoundingClientRect();
          placeBar(r.left, r.top);
        }
        return;
      }
      if (a.dataset.te === "reset") {
        selected = null;
        st.stick = "float";
        setPreset("default");
      } else closeEditor();
    });
    wrap.addEventListener("keydown", (e) => {
      if (e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeEditor();
      }
    });

    editor = {
      wrap,
      refresh,
      bar,
      onResize() {
        if (bar.style.transform !== "none") return;
        const r = bar.getBoundingClientRect();
        placeBar(r.left, r.top);
      },
    };
    refresh();
    try {
      q('[data-te="done"]').focus({ preventScroll: true });
    } catch {}
  }

  function closeEditor() {
    if (!editor) return false;
    editor.wrap.remove();
    editor = null;
    applyAll();
    const btn = document.querySelector('[data-act="touch-layout"]');
    try {
      btn && btn.focus({ preventScroll: true });
    } catch {}
    return true;
  }

  function lockLandscape() {
    try {
      const o = screen.orientation;
      const p = o && o.lock && o.lock("landscape");
      p && p.catch && p.catch(() => {});
    } catch {}
  }

  function unlockOrientation() {
    try {
      screen.orientation && screen.orientation.unlock && screen.orientation.unlock();
    } catch {}
  }

  function enterFullscreen() {
    if (fsElement() || !canFs()) return false;
    try {
      const el = fsTarget();
      const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: "hide" });
      p && p.catch && p.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  let openedOnTap = false;

  function fullscreenOnTap(e) {
    if (openedOnTap || e.pointerType !== "touch" || !st.autoFs || standalone()) return;
    if (e.target.closest && e.target.closest('[data-act="fullscreen"], [data-act="auto-fs"], [data-act="install"]')) return;
    enterFullscreen();
  }

  function gameState() {
    return (n && n.game && n.game.state) || "";
  }

  function onFullscreenChange() {
    if (fsElement()) {
      openedOnTap = true;
      if (isTouch()) lockLandscape();
    } else {
      unlockOrientation();
      if (isTouch() && gameState() === "playing" && !pausedByRotate && n.game.pause) n.game.pause();
    }
    queueApply();
  }

  function portraitBlocked() {
    return !allowPortrait && isTouch() && innerHeight > innerWidth && innerWidth < 600;
  }

  function ensureRotate() {
    if (rotate) return rotate;
    rotate = document.createElement("div");
    rotate.className = "sl-rotate";
    rotate.hidden = true;
    rotate.innerHTML = `<div class="sl-rotate-icon" aria-hidden="true"></div><b>Rotate your phone</b><span>Saltline plays in landscape. The game is paused.</span><button type="button" class="btn small" data-rot="anyway">Play in portrait</button>`;
    rotate.addEventListener("click", (e) => {
      if (!e.target.closest('[data-rot="anyway"]')) return;
      allowPortrait = true;
      checkRotate();
    });
    uiRoot().appendChild(rotate);
    return rotate;
  }

  function checkRotate() {
    const s = gameState();
    const blocked = portraitBlocked();
    const inPlay = s === "playing" || s === "intro";
    if (blocked && (inPlay || (s === "paused" && pausedByRotate))) {
      ensureRotate().hidden = false;
      if (inPlay && n.game.pause) {
        pausedByRotate = true;
        n.game.pause();
        if (gameState() !== "paused") pausedByRotate = false;
      }
      return;
    }
    if (rotate) rotate.hidden = true;
    if (pausedByRotate) {
      pausedByRotate = false;
      if (gameState() === "paused" && n.game.resume) n.game.resume();
    }
  }

  function setupSettings() {
    const row = document.querySelector('[data-row="tlayout"]');
    const afsRow = document.querySelector('[data-row="autofs"]');
    const afs = document.querySelector('[data-act="auto-fs"]');
    const touch = isTouch();
    if (row) row.hidden = !touch;
    if (afsRow) afsRow.hidden = !(touch && canFs() && !standalone());
    const paintAfs = () => {
      if (!afs) return;
      afs.setAttribute("aria-pressed", String(st.autoFs));
      const sp = afs.querySelector("span");
      sp && (sp.textContent = st.autoFs ? "On" : "Off");
    };
    paintAfs();
    const paintModes = () => {
      for (const b of document.querySelectorAll("[data-tmode]")) b.setAttribute("aria-pressed", String(st.modes[b.dataset.tmode] === b.dataset.val));
    };
    for (const k in MODES) {
      const r = document.querySelector(`[data-row="tmode-${k}"]`);
      if (r) r.hidden = !touch;
    }
    paintModes();
    const fsRow = document.querySelector('[data-row="fs"]');
    if (fsRow && touch) {
      if (standalone()) fsRow.hidden = true;
      else if (!canFs()) {
        fsRow.hidden = false;
        const b = fsRow.querySelector('[data-act="fullscreen"]');
        const t = fsRow.querySelector("#fs-t");
        b && (b.disabled = true);
        t && (t.textContent = "Share › Add to Home Screen for fullscreen");
      }
    }
    document.addEventListener("click", (e) => {
      const m = e.target.closest && e.target.closest("[data-tmode]");
      if (m) {
        st.modes[m.dataset.tmode] = m.dataset.val === "tap" ? "tap" : "hold";
        save();
        paintModes();
        applyAll();
        return;
      }
      const b = e.target.closest && e.target.closest("[data-act]");
      if (!b) return;
      const a = b.dataset.act;
      if (a === "touch-layout") openEditor();
      else if (a === "auto-fs") {
        st.autoFs = !st.autoFs;
        save();
        paintAfs();
      }
    });
  }

  function init(ctx) {
    n = ctx;
    markPreset();
    if (n.input) ((n.input.stickRight = st.preset === "left"), (n.input.touchModes = { ...st.modes }), pushStick(layoutFor(orient())));
    n.events.on("input:touchui", () => applyAll());
    n.events.on("game:state", () => {
      if (gameState() !== "paused") pausedByRotate = false;
      checkRotate();
    });
    document.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest && e.target.closest("[data-act]");
        if (!b || !START_ACTS.has(b.dataset.act)) return;
        if (st.autoFs && isTouch() && !standalone()) enterFullscreen();
        allowPortrait = false;
      },
      true,
    );
    document.addEventListener("pointerup", fullscreenOnTap, true);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    const onResize = () => {
      queueApply();
      checkRotate();
    };
    addEventListener("resize", onResize);
    addEventListener("orientationchange", onResize);
    setupSettings();
    applyAll();
    if (isTouch() && standalone()) lockLandscape();
  }

  return {
    init,
    openEditor,
    closeEditor,
    setPreset,
    layoutFor: (o) => layoutFor(o || orient()),
    setMode(k, v) {
      if (!(k in MODES) || (v !== "hold" && v !== "tap")) return;
      st.modes[k] = v;
      save();
      applyAll();
    },
    setStickMode(m) {
      st.stick = m === "fixed" ? "fixed" : "float";
      save();
      applyAll();
    },
    defaults,
    get state() {
      return st;
    },
    get editing() {
      return !!editor;
    },
    reset() {
      st = fresh();
      save();
      applyAll();
    },
  };
})();
