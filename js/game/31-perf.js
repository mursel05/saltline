const SLPerf = (() => {
  const KEY = "saltline.perf";
  let on = false;
  try {
    on = localStorage.getItem(KEY) === "1";
  } catch {}

  const raf = window.requestAnimationFrame.bind(window);
  let busy = 0;
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const s = performance.now();
      try {
        cb(t);
      } finally {
        busy += performance.now() - s;
      }
    });

  let box = null;
  let frames = 0;
  let worst = 0;
  let last = 0;
  let windowStart = 0;
  let busyStart = 0;

  function el() {
    if (box) return box;
    box = document.createElement("div");
    box.className = "sl-perf";
    box.setAttribute("aria-hidden", "true");
    (document.getElementById("app") || document.body).appendChild(box);
    return box;
  }

  function mb(v) {
    return `${Math.round(v / 1048576)} MB`;
  }

  function sample(now) {
    const span = now - windowStart;
    const fps = (frames * 1000) / span;
    const cpu = Math.min(100, ((busy - busyStart) / span) * 100);
    const lines = [`FPS ${fps.toFixed(0)} of ${SLGovernor.refresh} Hz`, `Frame ${(span / frames).toFixed(1)} ms · max ${worst.toFixed(0)}`, `CPU ${cpu.toFixed(0)}% main thread`];
    const mem = performance.memory;
    lines.push(mem ? `RAM ${mb(mem.usedJSHeapSize)} / ${mb(mem.jsHeapSizeLimit)} JS` : "RAM n/a in this browser");
    navigator.deviceMemory && lines.push(`Device ${navigator.deviceMemory} GB`);
    const G = window.__G;
    try {
      const s = G && G.render && G.render.stats && G.render.stats();
      if (s) {
        lines.push(`GPU ${s.calls} calls · ${(s.tris / 1000).toFixed(0)}k tris`);
        lines.push(`Res ${s.res[0]}×${s.res[1]} · ${(G.quality && G.quality.name) || "?"} ${Math.round((s.scale || 1) * 100)}%`);
      }
    } catch {}
    el().textContent = lines.join("\n");
    frames = 0;
    worst = 0;
    windowStart = now;
    busyStart = busy;
  }

  function tick(now) {
    if (!on) return;
    if (last) {
      frames++;
      worst = Math.max(worst, now - last);
    }
    last = now;
    now - windowStart >= 500 && frames > 0 && sample(now);
    raf(tick);
  }

  function set(v) {
    on = !!v;
    try {
      localStorage.setItem(KEY, on ? "1" : "0");
    } catch {}
    el().hidden = !on;
    syncRow();
    if (on) {
      last = 0;
      frames = 0;
      worst = 0;
      windowStart = performance.now();
      busyStart = busy;
      el().textContent = "FPS …";
      raf(tick);
    }
  }

  function syncRow() {
    const b = document.querySelector('[data-act="perf"]');
    if (!b) return;
    b.setAttribute("aria-pressed", String(on));
    const sp = b.querySelector("span");
    sp && (sp.textContent = on ? "On" : "Off");
  }

  function mountRow() {
    if (document.querySelector('[data-row="perf"]')) return true;
    const fs = document.querySelector('[data-row="fs"]');
    if (!fs) return false;
    const row = document.createElement("div");
    row.className = "row";
    row.dataset.row = "perf";
    row.innerHTML = '<label id="l-perf">Performance overlay</label><button class="toggle" data-act="perf" aria-labelledby="l-perf" aria-pressed="false"><i></i><span>Off</span></button>';
    fs.after(row);
    row.querySelector("button").addEventListener("click", () => set(!on));
    syncRow();
    return true;
  }

  function init() {
    if (!mountRow()) {
      const mo = new MutationObserver(() => mountRow() && mo.disconnect());
      mo.observe(document.body, { childList: true, subtree: true });
    }
    set(on);
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();

  return {
    get on() {
      return on;
    },
    set,
  };
})();
