var SLScope = (() => {
  const RAISE_FROM = 0.5;
  const RAISE_TO = 0.92;
  const SWAP_AT = 0.5;
  const LOOK_SPEED = 0.9;
  const HALF_DEGREE = Math.PI / 360;

  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => x * x * (3 - 2 * x);
  const zoomOf = (n) => (n.weapon && n.weapon.zoom) || 1;

  const raised = (ads, zoom) => (zoom > 1 ? smooth(clamp01((ads - RAISE_FROM) / (RAISE_TO - RAISE_FROM))) : 0);
  const hidesGun = (ads, zoom) => raised(ads, zoom) > SWAP_AT;
  const fovAt = (hipFov, zoom) => Math.atan(Math.tan(hipFov * HALF_DEGREE) / zoom) / HALF_DEGREE;
  const lookAt = (zoom) => LOOK_SPEED / zoom;

  const ticks = () => {
    let d = "";
    for (let i = 1; i <= 5; i++) {
      const at = i * 6;
      const half = i === 5 ? 2.2 : 1.3;
      d += `M${at} ${-half}V${half}M${-at} ${-half}V${half}M${-half} ${at}H${half}`;
      if (i < 4) d += `M${-half} ${-at}H${half}`;
    }
    return d;
  };

  function createOverlay() {
    const el = document.createElement("div");
    el.className = "h-scope";
    el.style.opacity = "0";
    el.innerHTML =
      '<div class="h-scope-glass"></div>' +
      '<svg viewBox="-100 -100 200 200"><path class="fine" d="M-34 0H-2.5M2.5 0H34M0 -34V-2.5M0 2.5V34"/>' +
      `<path class="fine" d="${ticks()}"/>` +
      '<path class="post" d="M-97 0H-34M34 0H97M0 34V97"/><circle r="0.9"/></svg><b></b>';
    const glass = el.firstChild;
    const label = el.lastChild;
    let shown = 0;
    let labelled = 0;
    return {
      el,
      draw(ads, zoom) {
        const r = raised(ads, zoom);
        if (r === shown) return;
        shown = r;
        el.style.opacity = String(clamp01(r / SWAP_AT));
        glass.style.opacity = String(r < SWAP_AT ? 1 : clamp01((1 - r) / (1 - SWAP_AT)));
        if (r > 0 && zoom !== labelled) {
          labelled = zoom;
          label.textContent = `${zoom}\xD7`;
        }
      },
    };
  }

  return { zoomOf, raised, hidesGun, fovAt, lookAt, createOverlay };
})();
