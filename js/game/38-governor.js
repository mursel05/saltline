const SLGovernor = (() => {
  const RATES = [60, 90, 120, 144, 165, 240];
  const WINDOW = { frames: 45, ms: 900 };
  const FLOOR = 0.6;
  const FAST_FLOOR = 0.65;
  const DROP_MS = 26;
  const NEXT = { ultra: "high", high: "medium", medium: "low" };

  let refresh = 60;
  let lastStamp = 0;
  let short = [];

  function snap(interval) {
    const hz = 1000 / interval;
    return RATES.reduce((best, r) => (Math.abs(r - hz) < Math.abs(best - hz) ? r : best), RATES[0]);
  }

  function median(list) {
    return list.slice().sort((a, b) => a - b)[list.length >> 1];
  }

  function watch(stamp) {
    const gap = stamp - lastStamp;
    lastStamp = stamp;
    if (gap > 3 && gap < (1000 / refresh) * 0.8) {
      short.push(gap);
      if (short.length >= 24) {
        refresh = Math.max(refresh, snap(median(short)));
        short = [];
      }
    }
    requestAnimationFrame(watch);
  }

  function measure(count = 16) {
    return new Promise((resolve) => {
      const gaps = [];
      let last = 0;
      const step = (stamp) => {
        last && stamp > last && gaps.push(stamp - last);
        last = stamp;
        if (gaps.length < count) return requestAnimationFrame(step);
        refresh = snap(median(gaps));
        requestAnimationFrame(watch);
        resolve(refresh);
      };
      requestAnimationFrame(step);
      setTimeout(() => resolve(refresh), 1200);
    });
  }

  function goals(hz) {
    const smooth = { over: 17.8, under: 17.2, floor: FLOOR };
    if (hz < 85) return [smooth];
    return [{ over: Math.max(11.6, 1120 / hz), under: Math.max(9.4, 1065 / hz), floor: FAST_FLOOR }, smooth];
  }

  function create({ enabled = true, rate = () => refresh } = {}) {
    const s = { scale: 1, goal: 0, acc: 0, n: 0, settle: 3.5, upWait: 4, upDelay: 4, misses: 0 };

    function restart(settle = 3.5) {
      Object.assign(s, { scale: 1, goal: 0, acc: 0, n: 0, settle, upWait: 4, upDelay: 4, misses: 0 });
    }

    function frame(ms, quality) {
      if (!enabled || ms > 1500) return null;
      s.settle -= ms / 1000;
      s.upWait -= ms / 1000;
      if (s.settle > 0) {
        s.acc = s.n = 0;
        return null;
      }
      s.acc += ms;
      s.n++;
      if (s.n < WINDOW.frames && s.acc < WINDOW.ms) return null;
      const avg = s.acc / s.n;
      s.acc = s.n = 0;
      return decide(avg, quality);
    }

    function decide(avg, quality) {
      const list = goals(rate());
      const goal = list[Math.min(s.goal, list.length - 1)];
      const before = s.scale;
      if (avg > goal.over) {
        if (s.scale > goal.floor) {
          const want = s.scale * Math.sqrt((goal.over * 0.92) / avg);
          s.scale = Math.max(goal.floor, Math.min(s.scale - 0.05, Math.max(s.scale - 0.3, want)));
          s.upDelay = Math.min(60, s.upDelay * 2);
          s.upWait = s.upDelay;
          s.misses = 0;
        } else if (++s.misses >= 2) {
          s.misses = 0;
          if (s.goal < list.length - 1) {
            s.goal++;
            s.upDelay = 4;
            s.upWait = 0;
          } else if (avg > DROP_MS && NEXT[quality]) {
            restart(2);
            s.scale = 0.8;
            return { drop: NEXT[quality], avg };
          }
        }
      } else {
        s.misses = 0;
        if (avg < goal.under) {
          if (s.scale >= 1) s.upDelay = 4;
          else if (s.upWait <= 0) {
            s.scale = Math.min(1, s.scale + 0.1);
            s.upWait = 2;
          }
        }
      }
      s.scale = Math.round(s.scale * 20) / 20;
      if (s.scale === before) return null;
      s.settle = 1;
      return { scale: s.scale, avg };
    }

    return {
      frame,
      restart,
      get scale() {
        return s.scale;
      },
      get goal() {
        return s.goal;
      },
    };
  }

  const SLOW_GPU = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mali|PowerVR|Adreno(?!\S* X\d)|\bHD Graphics( \d{3}|(?!.*similar))|UHD Graphics 6\d\d/i;
  const FAST_GPU = /RTX|GTX (9|1\d)\d\d|TITAN|Quadro|Radeon.*(RX \d|RX Vega [56]\d|R9|VII|\bPro\b|\b[6-8][6-9]0M)|\bArc\b|Apple (GPU|M\d)/i;
  const NAMED_GPU = /Intel|AMD|Radeon|NVIDIA|GeForce/i;

  function presetFor({ gpu, cores, memory, phone }) {
    if (phone || SLOW_GPU.test(gpu)) return "low";
    if (FAST_GPU.test(gpu)) return "high";
    return NAMED_GPU.test(gpu) && (cores <= 4 || memory <= 4) ? "low" : "medium";
  }

  function gpuName() {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return String(name);
    } catch {
      return "";
    }
  }

  function detect() {
    const { userAgent, maxTouchPoints, hardwareConcurrency: cores, deviceMemory: memory } = navigator;
    const phone = /Android|iPhone|iPad|Mobile/i.test(userAgent) || (maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
    return presetFor({ gpu: gpuName(), cores, memory, phone });
  }

  const BOOT_KEY = "saltline.boot";

  function saved() {
    const q = iL().quality;
    if (!jr[q]) return "";
    try {
      const failed = +localStorage.getItem(BOOT_KEY) || 0;
      localStorage.setItem(BOOT_KEY, String(failed + 1));
      return failed >= 2 ? "" : q;
    } catch {
      return q;
    }
  }

  function booted(quality) {
    loadedTex = quality.tex;
    try {
      localStorage.removeItem(BOOT_KEY);
    } catch {}
  }

  let loadedTex = 0;

  return {
    create,
    measure,
    presetFor,
    detect,
    saved,
    booted,
    needsRestart: (quality) => !!loadedTex && !!quality && quality.tex !== loadedTex,
    get refresh() {
      return refresh;
    },
  };
})();
