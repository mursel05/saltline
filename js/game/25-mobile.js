const SLMobile = (() => {
  const KEY = "saltline.touch";
  const IDS = ["fire", "ads", "jump", "reload", "swap", "interact", "pause", "leanL", "leanR"];
  const LABELS = { fire: "FIRE", ads: "AIM", reload: "RLD", swap: "SWAP", jump: "JUMP", interact: "USE", pause: "II", leanL: "◂", leanR: "▸" };
  const CLASSES = { leanL: "t-lean t-leanL", leanR: "t-lean t-leanR" };
  const PRESETS = [
    ["default", "Default"],
    ["left", "Left-handed"],
    ["claw", "Claw"],
  ];
  const CLAW = {
    fire: [0.86, 0.56],
    ads: [0.12, 0.32],
    leanL: [0.22, 0.32],
    leanR: [0.31, 0.32],
    jump: [0.9, 0.8],
    reload: [0.75, 0.83],
    swap: [0.64, 0.9],
    interact: [0.72, 0.6],
  };
  const START_ACTS = new Set(["deploy", "retry", "redeploy", "restart", "resume"]);
  const SIZE = [0.6, 1.6];
  const OPACITY = [0.2, 1];
  const SNAP = 4;

  let n = null;
  let st = load();
  let editor = null;
  let rotate = null;
  let pausedByRotate = false;
  let allowPortrait = false;
  let applyQueued = false;

  function fresh() {
    return { preset: "default", autoFs: true, custom: { landscape: {}, portrait: {} } };
  }

  function load() {
    const s = fresh();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") {
        if (PRESETS.some((p) => p[0] === raw.preset)) s.preset = raw.preset;
        if (typeof raw.autoFs === "boolean") s.autoFs = raw.autoFs;
        for (const o of ["landscape", "portrait"]) {
          const c = raw.custom && raw.custom[o];
          if (c && typeof c === "object") for (const id of IDS) if (c[id]) s.custom[o][id] = clean(c[id]);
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
    for (const id of IDS) {
      const c = custom[id] || {};
      const pos = c.x != null ? [c.x, c.y] : base[id] || null;
      out[id] = { pos, s: c.s != null ? c.s : 1, o: c.o != null ? c.o : null };
    }
    return out;
  }

  function paint(root, layout) {
    for (const b of root.querySelectorAll(".t-btn[data-a]")) {
      const l = layout[b.dataset.a];
      if (!l) continue;
      const st2 = b.style;
      st2.left = st2.top = st2.right = st2.bottom = st2.transform = st2.opacity = "";
      if (l.pos) {
        st2.left = (l.pos[0] * 100).toFixed(3) + "%";
        st2.top = (l.pos[1] * 100).toFixed(3) + "%";
        st2.right = "auto";
        st2.bottom = "auto";
        st2.transform = `translate(-50%,-50%) scale(${l.s})`;
      } else if (l.s !== 1) st2.transform = `scale(${l.s})`;
      if (l.o != null) st2.opacity = String(l.o);
    }
  }

  function applyAll() {
    applyQueued = false;
    const root = document.querySelector("#ui > .touch:not(.sl-tedit-touch)") || document.querySelector(".touch:not(.sl-tedit-touch)");
    if (root) paint(root, layoutFor(orient()));
    if (n && n.input) n.input.stickRight = st.preset === "left";
    if (editor) editor.refresh();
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
      <div class="touch on sl-tedit-touch">${IDS.map(btnHTML).join("")}</div>
      <div class="sl-tedit-bar">
        <div class="sl-tedit-head"><b>Touch layout</b><span data-f="orient"></span></div>
        <div class="seg" role="group" aria-label="Preset">${PRESETS.map((p) => `<button type="button" data-preset="${p[0]}" aria-pressed="false">${p[1]}</button>`).join("")}</div>
        <p class="sl-tedit-hint" data-f="hint">Drag a button to move it. Tap one to change its size and opacity.</p>
        <div class="sl-tedit-sel" hidden>
          <div class="slider"><label for="te-size">Size</label><input id="te-size" type="range" min="${SIZE[0] * 100}" max="${SIZE[1] * 100}" step="5"><output data-o="size"></output></div>
          <div class="slider"><label for="te-op">Opacity</label><input id="te-op" type="range" min="${OPACITY[0] * 100}" max="${OPACITY[1] * 100}" step="5"><output data-o="op"></output></div>
        </div>
        <div class="sl-tedit-actions"><button type="button" class="btn small" data-te="reset">Reset</button><button type="button" class="btn small primary" data-te="done">Done</button></div>
      </div>`;
    uiRoot().appendChild(wrap);
    const q = (s) => wrap.querySelector(s);
    const stage = q(".sl-tedit-touch");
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
        hint.textContent = `${LABELS[selected] === "◂" ? "Lean left" : LABELS[selected] === "▸" ? "Lean right" : LABELS[selected]} selected`;
      } else hint.textContent = "Drag a button to move it. Tap one to change its size and opacity.";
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
      const a = e.target.closest("[data-te]");
      if (!a) return;
      if (a.dataset.te === "reset") {
        selected = null;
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

    editor = { wrap, refresh };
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

  function gameState() {
    return (n && n.game && n.game.state) || "";
  }

  function onFullscreenChange() {
    if (fsElement()) {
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
    if (n.input) n.input.stickRight = st.preset === "left";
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
  }

  return {
    init,
    openEditor,
    closeEditor,
    setPreset,
    layoutFor: (o) => layoutFor(o || orient()),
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
