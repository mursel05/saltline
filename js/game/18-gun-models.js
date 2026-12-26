var SLGeo = (() => {
  const W = [1, 1, 1];
  const SURF = { wear: 0.7 };
  const opt = (o) => ({ ...SURF, ...(o.surf || {}) });
  const box = (x0, x1, y0, y1, z0, z1, o = {}) =>
    Mt(
      Math.abs(x1 - x0),
      Math.abs(y1 - y0),
      Math.abs(z1 - z0),
      o.bev ?? 0.0012,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      -(z0 + z1) / 2,
      o.col || W,
      opt(o),
      o.rot || null,
    );
  const lathe = (pts, x, y, o = {}) =>
    h0(
      pts.map(([r, z]) => [r, -z]),
      o.seg || 16,
      o.col || W,
      { ...opt(o), ox: x, oy: y },
    );
  const cylZ = (r, z0, z1, x = 0, y = 0, o = {}) => {
    const rear = Math.max(z0, z1);
    const front = Math.min(z0, z1);
    const c = Math.min(o.ch ?? r * 0.18, (rear - front) * 0.3);
    const ri = o.ri || 0;
    const pts = ri
      ? [
          [ri, front + 0.012],
          [ri, front],
          [r - c, front],
          [r, front + c],
          [r, rear - c],
          [r - c, rear],
          [0, rear],
        ]
      : [
          [0, front],
          [r - c, front],
          [r, front + c],
          [r, rear - c],
          [r - c, rear],
          [0, rear],
        ];
    return lathe(pts.reverse(), x, y, { surf: { wear: r < 0.01 ? 0.08 : 0.3 }, ...o });
  };
  const cylX = (r, x0, x1, y, z, o = {}) => {
    const g = cylZ(r, x0, x1, 0, 0, o);
    g.rotateY(Math.PI / 2);
    g.translate(0, y, z);
    return g;
  };
  const cylY = (r, y0, y1, x, z, o = {}) => {
    const g = cylZ(r, y0, y1, 0, 0, o);
    g.rotateX(-Math.PI / 2);
    g.translate(x, 0, z);
    return g;
  };
  const side = (pts, x0, x1, o = {}) => {
    const flip = (p) => p.map(([z, y]) => [-z, y]);
    const shape = o.round ? b0(pts, o.round, 2) : pts;
    return Q0(flip(shape), Math.min(x0, x1), Math.max(x0, x1), o.bev ?? 0.0008, o.col || W, {
      ...opt(o),
      holes: o.holes ? o.holes.map(flip) : undefined,
    });
  };
  const rail = (out, y, z0, z1, w = 0.0105, o = {}) => {
    out.push(box(-w, w, y, y + 0.004, z0, z1, o));
    for (let z = Math.min(z0, z1) + 0.006; z < Math.max(z0, z1) - 0.004; z += 0.01)
      out.push(box(-w - 0.0008, w + 0.0008, y + 0.004, y + 0.0075, z, z + 0.0055, { bev: 0.0006 }));
  };
  const ribs = (out, axis, from, to, step, mk) => {
    for (let v = from; axis > 0 ? v <= to : v >= to; v += step * axis) out.push(mk(v));
  };
  const merge = (geos) => (geos.length ? Tr(geos, !1) : null);
  return { box, lathe, cylZ, cylX, cylY, side, rail, ribs, merge };
})();

var SLGunModels = (() => {
  const { box, cylZ, cylX, cylY, side, rail, ribs } = SLGeo;
  const DARK = [0.35, 0.35, 0.37];
  const buckets = () => ({ ano: [], steel: [], poly: [], plain: [], accent: [], mag: [], magPlain: [], magRound: [] });

  function tubeRing(out, rOut, rIn, z0, z1, cx, cy, n) {
    const half = Math.tan(Math.PI / n) * rOut + 0.0004;
    for (let i = 0; i < n; i++) {
      const g = box(-half, half, rIn, rOut, z0, z1, { bev: 0.0004 });
      g.rotateZ((i / n) * Math.PI * 2);
      g.translate(cx, cy, 0);
      out.push(g);
    }
  }

  const LONG_SCOPE = { front: -0.265, bell: 0.0235, mounts: [-0.155, -0.05], turret: -0.102 };
  const SHORT_SCOPE = { front: -0.215, bell: 0.0205, mounts: [-0.125, -0.045], turret: -0.085 };

  function optic(B, style, scope = LONG_SCOPE) {
    const lensZ0 = -0.045;
    const lensZ1 = -0.015;
    B.ano.push(box(-0.0125, 0.0125, 0.0345, 0.046, -0.07, 0.045, { bev: 0.002 }));
    B.ano.push(box(-0.009, 0.009, 0.046, 0.054, -0.01, 0.045, { bev: 0.002 }));
    if (style === "tube") {
      tubeRing(B.ano, 0.0235, 0.0188, lensZ0 - 0.03, lensZ1 + 0.03, 0, 0.069, 18);
      tubeRing(B.ano, 0.0255, 0.0188, lensZ0 - 0.034, lensZ0 - 0.022, 0, 0.069, 18);
      tubeRing(B.ano, 0.0255, 0.0188, lensZ1 + 0.02, lensZ1 + 0.032, 0, 0.069, 18);
      B.ano.push(box(-0.01, 0.01, 0.046, 0.051, -0.06, 0.03, { bev: 0.002 }));
      B.plain.push(cylY(0.0055, 0.091, 0.1, 0, 0.0, { seg: 10 }));
    } else if (style === "scope") {
      const y = 0.069;
      const { front, bell, mounts, turret } = scope;
      B.ano.push(cylZ(0.0135, 0.0, front + 0.065, 0, y, { seg: 20 }));
      B.ano.push(
        SLGeo.lathe(
          [[0, front], [bell - 0.002, front], [bell, front + 0.003], [bell, front + 0.043], [0.0135, front + 0.077], [0, front + 0.077]].reverse(),
          0,
          y,
          { seg: 24 },
        ),
      );
      B.ano.push(SLGeo.lathe([[0, -0.03], [0.0135, -0.03], [0.0185, -0.012], [0.0185, 0.03], [0.0165, 0.034], [0, 0.034]].reverse(), 0, y, { seg: 24 }));
      B.accent.push(cylZ(bell - 0.003, front + 0.0005, front - 0.0012, 0, y, { seg: 24 }));
      B.accent.push(cylZ(0.0145, 0.0332, 0.0352, 0, y, { seg: 24 }));
      for (const z of mounts) {
        B.steel.push(cylZ(0.0158, z - 0.011, z + 0.011, 0, y, { seg: 20 }));
        B.steel.push(box(-0.0115, 0.0115, 0.034, 0.058, z - 0.011, z + 0.011, { bev: 0.0015 }));
        B.plain.push(cylX(0.0038, 0.0115, 0.0165, 0.043, z, { seg: 8 }));
      }
      B.plain.push(cylY(0.0085, y + 0.011, y + 0.026, 0, turret, { seg: 16 }));
      B.plain.push(cylX(0.0085, 0.011, 0.026, y, turret, { seg: 16 }));
      B.plain.push(box(-0.0118, 0.0118, y - 0.0118, y + 0.0118, turret - 0.014, turret + 0.014, { bev: 0.003 }));
    } else {
      B.ano.push(box(-0.0215, -0.0165, 0.046, 0.089, -0.055, -0.012, { bev: 0.002 }));
      B.ano.push(box(0.0165, 0.0215, 0.046, 0.089, -0.055, -0.012, { bev: 0.002 }));
      B.ano.push(box(-0.0215, 0.0215, 0.0845, 0.0905, -0.055, -0.012, { bev: 0.002 }));
      B.plain.push(cylX(0.0065, 0.0215, 0.028, 0.07, -0.032, { seg: 10 }));
    }
  }

  function grip(B, o = {}) {
    const m = o.mat || "poly";
    B[m].push(
      side(
        [
          [0.072, -0.03],
          [0.112, -0.028],
          [0.142, -0.124],
          [0.128, -0.134],
          [0.098, -0.132],
          [0.086, -0.075],
          [0.078, -0.06],
        ],
        -0.0145,
        0.0145,
        { round: 0.006, bev: 0.0015, surf: { wear: 0.9 } },
      ),
    );
    if (o.texture !== !1)
      ribs(B.plain, 1, -0.11, -0.05, 0.012, (y) => {
        const z = 0.093 + (-0.05 - y) * 0.32;
        return box(-0.0152, 0.0152, y, y + 0.0035, z, z + 0.026, { bev: 0.0008 });
      });
    B.ano.push(box(-0.0105, 0.0105, -0.06, -0.054, 0.02, 0.083, { bev: 0.0015 }));
    B.ano.push(box(-0.0105, 0.0105, -0.06, -0.03, 0.014, 0.024, { bev: 0.0015 }));
    B.steel.push(
      side(
        [
          [0.052, -0.026],
          [0.058, -0.026],
          [0.064, -0.05],
          [0.06, -0.051],
        ],
        -0.003,
        0.003,
        { bev: 0.0006 },
      ),
    );
  }

  function lower(B, z0, z1, depth = 0.034, mat = "ano") {
    B[mat].push(box(-0.0168, 0.0168, -0.0205 - depth, -0.019, z0, z1, { bev: 0.0025 }));
    B[mat].push(box(-0.0178, 0.0178, -0.078, -0.03, -0.142, -0.03, { bev: 0.003 }));
    B.plain.push(box(-0.0184, 0.0184, -0.077, -0.072, -0.14, -0.032, { bev: 0.001 }));
  }

  function vgrip(B, z, o = {}) {
    const m = o.mat || "poly";
    const top = o.top ?? -0.03;
    B[m].push(
      side(
        [
          [z + 0.016, top],
          [z - 0.016, top],
          [z - 0.02, -0.108],
          [z + 0.006, -0.112],
        ],
        -0.011,
        0.011,
        { round: 0.005, bev: 0.002, surf: { wear: 0.9 } },
      ),
    );
    ribs(B.plain, -1, -0.045, -0.1, 0.011, (y) => box(-0.0115, 0.0115, y - 0.002, y, z - 0.014, z + 0.011, { bev: 0.0006 }));
  }

  function smg() {
    const B = buckets();
    B.ano.push(box(-0.0195, 0.0195, -0.034, 0.031, -0.165, 0.088, { bev: 0.004 }));
    B.plain.push(box(-0.0201, 0.0201, -0.006, 0.0, -0.15, 0.07, { bev: 0.001 }));
    B.plain.push(box(-0.0201, 0.0201, 0.014, 0.018, -0.15, 0.07, { bev: 0.001 }));
    B.steel.push(box(0.016, 0.0203, 0.004, 0.02, -0.06, -0.01, { bev: 0.001 }));
    SLGeo.rail(B.ano, 0.031, -0.16, 0.084, 0.0095);
    B.poly.push(box(-0.0215, 0.0215, -0.036, 0.024, -0.27, -0.16, { bev: 0.005 }));
    ribs(B.steel, -1, -0.18, -0.255, 0.019, (z) => box(-0.022, 0.022, -0.012, 0.012, z - 0.009, z, { bev: 0.0015 }));
    B.steel.push(cylZ(0.0075, -0.25, -0.285, 0, 0, { seg: 12 }));
    B.ano.push(cylZ(0.0185, -0.275, -0.432, 0, 0, { ri: 0.0055, seg: 20 }));
    ribs(B.plain, -1, -0.29, -0.42, 0.026, (z) => cylZ(0.0192, z, z - 0.006, 0, 0, { seg: 20 }));
    lower(B, -0.03, 0.086, 0.03);
    grip(B);
    vgrip(B, -0.212, { top: -0.034 });
    B.steel.push(cylZ(0.0042, 0.086, 0.296, 0, 0.012, { seg: 8 }));
    B.steel.push(
      side(
        [
          [0.086, -0.026],
          [0.296, -0.062],
          [0.296, -0.054],
          [0.086, -0.018],
        ],
        -0.0045,
        0.0045,
        { bev: 0.0015 },
      ),
    );
    B.poly.push(
      side(
        [
          [0.288, 0.024],
          [0.306, 0.024],
          [0.308, -0.078],
          [0.29, -0.078],
        ],
        -0.019,
        0.019,
        { round: 0.006, bev: 0.002 },
      ),
    );
    B.steel.push(cylX(0.006, -0.02, 0.02, -0.004, 0.09, { seg: 10 }));
    optic(B, "reflex");
    B.mag.push(box(-0.0115, 0.0115, -0.272, 0.004, -0.058, -0.012, { bev: 0.0025 }));
    B.magPlain.push(box(-0.014, 0.014, -0.283, -0.268, -0.064, -0.006, { bev: 0.003 }));
    ribs(B.magPlain, -1, -0.03, -0.25, 0.034, (y) => box(-0.0119, 0.0119, y - 0.004, y, -0.056, -0.014, { bev: 0.0008 }));
    return { B, muzzle: [0, 0, -0.432], magRound: !0 };
  }

  function dmr() {
    const B = buckets();
    B.ano.push(box(-0.0176, 0.0176, -0.021, 0.026, -0.112, 0.102, { bev: 0.0025 }));
    B.steel.push(box(0.0168, 0.0182, 0.0, 0.016, -0.055, 0.005, { bev: 0.0008 }));
    B.ano.push(box(-0.0186, -0.016, 0.004, 0.012, -0.03, 0.07, { bev: 0.001 }));
    SLGeo.rail(B.ano, 0.026, -0.455, 0.098, 0.0105);
    B.ano.push(cylZ(0.0255, -0.108, -0.455, 0, 0.002, { seg: 8, ch: 0.004 }));
    ribs(B.steel, -1, -0.135, -0.43, 0.034, (z) => box(-0.0262, 0.0262, -0.004, 0.008, z - 0.018, z, { bev: 0.002 }));
    ribs(B.steel, -1, -0.135, -0.43, 0.034, (z) => box(-0.0068, 0.0068, -0.0262, -0.018, z - 0.018, z, { bev: 0.002 }));
    B.steel.push(cylZ(0.0095, -0.45, -0.598, 0, 0, { seg: 16 }));
    B.ano.push(box(-0.0142, 0.0142, -0.0125, 0.0125, -0.596, -0.652, { bev: 0.003 }));
    ribs(B.steel, -1, -0.606, -0.642, 0.012, (z) => box(-0.0148, 0.0148, -0.007, 0.007, z - 0.006, z, { bev: 0.001 }));
    B.steel.push(box(-0.0145, -0.0085, -0.032, -0.024, -0.3, -0.44, { bev: 0.002 }));
    B.steel.push(box(0.0085, 0.0145, -0.032, -0.024, -0.3, -0.44, { bev: 0.002 }));
    B.ano.push(box(-0.016, 0.016, -0.034, -0.02, -0.425, -0.445, { bev: 0.002 }));
    lower(B, -0.03, 0.1, 0.036);
    grip(B);
    B.poly.push(
      side(
        [
          [-0.188, -0.022],
          [-0.238, -0.022],
          [-0.226, -0.066],
          [-0.206, -0.068],
        ],
        -0.0105,
        0.0105,
        { round: 0.005, bev: 0.002 },
      ),
    );
    B.poly.push(
      side(
        [
          [0.1, 0.022],
          [0.365, 0.022],
          [0.372, 0.012],
          [0.372, -0.1],
          [0.35, -0.102],
          [0.28, -0.07],
          [0.18, -0.045],
          [0.1, -0.042],
        ],
        -0.017,
        0.017,
        {
          round: 0.006,
          bev: 0.002,
          holes: [
            [
              [0.15, 0.002],
              [0.255, 0.004],
              [0.25, -0.042],
              [0.17, -0.03],
            ],
          ],
        },
      ),
    );
    B.poly.push(box(-0.0125, 0.0125, 0.022, 0.044, 0.18, 0.31, { bev: 0.005 }));
    B.steel.push(cylY(0.0035, 0.008, 0.026, 0, 0.2, { seg: 8 }));
    B.steel.push(cylY(0.0035, 0.008, 0.026, 0, 0.29, { seg: 8 }));
    B.plain.push(box(-0.018, 0.018, -0.104, 0.014, 0.37, 0.386, { bev: 0.004 }));
    optic(B, "scope", SHORT_SCOPE);
    B.mag.push(box(-0.0142, 0.0142, -0.142, 0.006, -0.062, 0.026, { bev: 0.003 }));
    B.magPlain.push(box(-0.0165, 0.0165, -0.152, -0.138, -0.068, 0.032, { bev: 0.003 }));
    return { B, muzzle: [0, 0, -0.652], magRound: !0, ownSight: !0 };
  }

  function scoped() {
    const B = buckets();
    B.ano.push(box(-0.018, 0.018, -0.024, 0.027, -0.135, 0.11, { bev: 0.004 }));
    B.steel.push(box(0.0172, 0.0188, 0.002, 0.018, -0.07, 0.012, { bev: 0.0008 }));
    B.steel.push(cylX(0.0042, 0.016, 0.047, 0.01, 0.03, { seg: 10 }));
    B.plain.push(cylX(0.0085, 0.045, 0.06, 0.01, 0.03, { seg: 14 }));
    SLGeo.rail(B.ano, 0.027, -0.2, 0.07, 0.0105);
    B.poly.push(
      side(
        [
          [-0.13, 0.016],
          [-0.43, 0.01],
          [-0.44, -0.004],
          [-0.43, -0.03],
          [-0.2, -0.044],
          [-0.13, -0.042],
        ],
        -0.021,
        0.021,
        { round: 0.008, bev: 0.004 },
      ),
    );
    ribs(B.plain, -1, -0.24, -0.39, 0.03, (z) => box(-0.0216, 0.0216, -0.016, -0.008, z - 0.018, z, { bev: 0.001 }));
    B.steel.push(cylZ(0.0122, -0.13, -0.5, 0, 0.004, { seg: 18 }));
    B.steel.push(cylZ(0.0102, -0.49, -0.71, 0, 0.004, { seg: 18 }));
    B.ano.push(box(-0.0155, 0.0155, -0.0095, 0.0175, -0.705, -0.775, { bev: 0.003 }));
    ribs(B.steel, -1, -0.718, -0.762, 0.015, (z) => box(-0.0162, 0.0162, -0.004, 0.012, z - 0.007, z, { bev: 0.001 }));
    B.steel.push(cylZ(0.0042, -0.35, -0.53, -0.015, -0.032, { seg: 8 }));
    B.steel.push(cylZ(0.0042, -0.35, -0.53, 0.015, -0.032, { seg: 8 }));
    B.plain.push(box(-0.017, 0.017, -0.04, -0.026, -0.335, -0.36, { bev: 0.002 }));
    lower(B, -0.03, 0.1, 0.036);
    grip(B);
    B.poly.push(
      side(
        [
          [0.1, 0.018],
          [0.2, 0.03],
          [0.33, 0.03],
          [0.372, 0.016],
          [0.372, -0.108],
          [0.35, -0.11],
          [0.25, -0.066],
          [0.1, -0.044],
        ],
        -0.0185,
        0.0185,
        {
          round: 0.007,
          bev: 0.003,
          holes: [
            [
              [0.15, -0.004],
              [0.225, -0.002],
              [0.22, -0.042],
              [0.165, -0.03],
            ],
          ],
        },
      ),
    );
    B.plain.push(box(-0.0195, 0.0195, -0.112, 0.02, 0.37, 0.39, { bev: 0.004 }));
    optic(B, "scope");
    B.mag.push(box(-0.0142, 0.0142, -0.098, 0.006, -0.066, 0.028, { bev: 0.003 }));
    B.magPlain.push(box(-0.0165, 0.0165, -0.108, -0.094, -0.072, 0.034, { bev: 0.003 }));
    return { B, muzzle: [0, 0.004, -0.775], magRound: !0, ownSight: !0 };
  }

  function lmg() {
    const B = buckets();
    B.ano.push(box(-0.0225, 0.0225, -0.042, 0.03, -0.155, 0.104, { bev: 0.004 }));
    B.ano.push(box(-0.021, 0.021, 0.03, 0.0365, -0.13, 0.085, { bev: 0.003 }));
    B.steel.push(cylX(0.006, -0.024, 0.024, 0.031, 0.088, { seg: 10 }));
    B.steel.push(box(0.022, 0.0255, -0.02, 0.0, -0.1, -0.035, { bev: 0.0015 }));
    B.plain.push(box(-0.0232, 0.0232, -0.012, -0.006, -0.15, 0.1, { bev: 0.001 }));
    SLGeo.rail(B.ano, 0.0365, -0.11, 0.08, 0.01);
    B.ano.push(cylZ(0.0255, -0.152, -0.405, 0, 0.004, { seg: 16, ri: 0.022 }));
    ribs(B.steel, -1, -0.17, -0.39, 0.024, (z) => box(-0.007, 0.007, 0.025, 0.031, z - 0.011, z, { bev: 0.002 }));
    B.poly.push(box(-0.0235, 0.0235, -0.044, -0.004, -0.15, -0.365, { bev: 0.005 }));
    B.steel.push(cylZ(0.0125, -0.15, -0.53, 0, 0, { seg: 16 }));
    B.ano.push(cylZ(0.0158, -0.52, -0.58, 0, 0, { ri: 0.009, seg: 16 }));
    ribs(B.steel, -1, -0.53, -0.57, 0.013, (z) => box(-0.0162, 0.0162, -0.002, 0.002, z - 0.008, z, { bev: 0.0006 }));
    B.steel.push(cylY(0.0035, 0.0, 0.036, -0.03, -0.31, { seg: 8 }));
    B.steel.push(cylY(0.0035, 0.0, 0.036, -0.03, -0.41, { seg: 8 }));
    B.poly.push(cylZ(0.0062, -0.3, -0.42, -0.034, 0.038, { seg: 10 }));
    B.steel.push(box(-0.016, 0.016, -0.03, -0.014, -0.44, -0.462, { bev: 0.002 }));
    B.steel.push(cylZ(0.0045, -0.455, -0.565, -0.011, -0.024, { seg: 8 }));
    B.steel.push(cylZ(0.0045, -0.455, -0.565, 0.011, -0.024, { seg: 8 }));
    lower(B, -0.03, 0.102, 0.04);
    grip(B);
    vgrip(B, -0.215, { top: -0.044 });
    B.steel.push(cylZ(0.0125, 0.1, 0.28, 0, -0.008, { seg: 14 }));
    B.poly.push(
      side(
        [
          [0.1, 0.02],
          [0.3, 0.018],
          [0.33, 0.01],
          [0.33, -0.1],
          [0.31, -0.104],
          [0.24, -0.06],
          [0.1, -0.044],
        ],
        -0.009,
        0.009,
        {
          round: 0.005,
          bev: 0.002,
          holes: [
            [
              [0.13, 0.006],
              [0.29, 0.004],
              [0.29, -0.062],
              [0.25, -0.044],
              [0.13, -0.03],
            ],
          ],
        },
      ),
    );
    B.plain.push(box(-0.0185, 0.0185, -0.108, 0.022, 0.33, 0.346, { bev: 0.004 }));
    optic(B, "reflex");
    B.mag.push(box(-0.0135, 0.0135, -0.07, 0.005, -0.052, 0.022, { bev: 0.003 }));
    B.mag.push(cylX(0.071, -0.034, 0.034, -0.128, -0.016, { seg: 28, ch: 0.006 }));
    B.magPlain.push(cylX(0.056, -0.038, -0.033, -0.128, -0.016, { seg: 24 }));
    B.magPlain.push(cylX(0.056, 0.033, 0.038, -0.128, -0.016, { seg: 24 }));
    B.magPlain.push(cylX(0.012, 0.037, 0.046, -0.128, -0.016, { seg: 10 }));
    B.magPlain.push(box(0.044, 0.048, -0.132, -0.124, -0.035, 0.003, { bev: 0.001 }));
    return { B, muzzle: [0, 0, -0.58], magRound: !1 };
  }

  function harpoon() {
    const B = buckets();
    B.tip = [];
    B.ano.push(box(-0.019, 0.019, -0.026, 0.027, -0.13, 0.1, { bev: 0.004 }));
    SLGeo.rail(B.ano, 0.027, -0.12, 0.08, 0.0095);
    B.ano.push(cylZ(0.024, -0.12, -0.5, 0, -0.001, { ri: 0.011, seg: 24 }));
    for (const z of [-0.132, -0.392, -0.474]) B.steel.push(cylZ(0.0262, z, z - 0.014, 0, -0.001, { ri: 0.0235, seg: 24 }));
    B.poly.push(cylZ(0.0265, -0.2, -0.315, 0, -0.001, { seg: 20 }));
    ribs(B.plain, -1, -0.212, -0.3, 0.018, (z) => cylZ(0.0272, z, z - 0.006, 0, -0.001, { seg: 20 }));
    B.accent.push(cylZ(0.0246, -0.352, -0.366, 0, -0.001, { seg: 24 }));
    B.ano.push(box(-0.014, 0.014, -0.055, -0.024, -0.03, 0.1, { bev: 0.003 }));
    grip(B);
    B.steel.push(cylZ(0.0075, 0.098, 0.31, 0, 0.008, { seg: 10 }));
    B.steel.push(cylZ(0.0055, 0.098, 0.31, 0, -0.03, { seg: 10 }));
    B.poly.push(
      side(
        [
          [0.3, 0.024],
          [0.322, 0.024],
          [0.326, -0.082],
          [0.304, -0.082],
        ],
        -0.0175,
        0.0175,
        { round: 0.006, bev: 0.002 },
      ),
    );
    B.ano.push(box(-0.0125, 0.0125, 0.0345, 0.047, -0.062, -0.006, { bev: 0.002 }));
    B.steel.push(cylX(0.005, -0.023, 0.023, 0.048, -0.034, { seg: 10 }));
    for (const x of [-1, 1]) B.ano.push(box(x * 0.0168, x * 0.021, 0.046, 0.087, -0.04, -0.028, { bev: 0.0015 }));
    B.ano.push(box(-0.021, 0.021, 0.0835, 0.0885, -0.04, -0.028, { bev: 0.0015 }));
    B.mag.push(cylZ(0.0215, -0.075, 0.062, 0, -0.052, { seg: 24, ch: 0.012 }));
    B.magPlain.push(cylZ(0.0222, -0.04, -0.028, 0, -0.052, { seg: 24 }));
    B.magPlain.push(cylZ(0.0222, 0.016, 0.028, 0, -0.052, { seg: 24 }));
    B.magPlain.push(cylZ(0.009, -0.092, -0.072, 0, -0.052, { seg: 12 }));
    B.magPlain.push(box(-0.007, 0.007, -0.04, -0.008, -0.034, 0.002, { bev: 0.002 }));
    B.tip.push(cylZ(0.0072, -0.488, -0.61, 0, -0.001, { seg: 10 }));
    B.tip.push(SLGeo.lathe([[0, -0.685], [0.02, -0.61], [0.0072, -0.604], [0, -0.604]].reverse(), 0, -0.001, { seg: 4 }));
    for (const x of [-1, 1])
      B.tip.push(
        side(
          [
            [-0.645, -0.004],
            [-0.575, -0.004],
            [-0.566, -0.001],
            [-0.645, 0.002],
          ],
          x * 0.006,
          x * 0.012,
          { bev: 0.0004 },
        ),
        cylX(0.0034, x * 0.006, x * 0.027, -0.001, -0.608, { seg: 6 }),
      );
    return { B, muzzle: [0, -0.001, -0.5], magRound: !1 };
  }

  function launcher() {
    const B = buckets();
    const drum = { y: -0.03, r: 0.043, ring: 0.024 };
    const bore = drum.y + drum.ring;
    B.ano.push(box(-0.017, 0.017, 0.016, 0.0345, -0.14, 0.1, { bev: 0.004 }));
    B.ano.push(box(-0.021, 0.021, -0.05, 0.03, 0.002, 0.1, { bev: 0.004 }));
    SLGeo.rail(B.ano, 0.0345, -0.135, -0.075, 0.0095);
    B.steel.push(cylZ(0.007, 0.004, -0.142, 0, drum.y, { seg: 12 }));
    B.ano.push(box(-0.017, 0.017, drum.y - 0.012, 0.03, -0.146, -0.13, { bev: 0.003 }));
    B.ano.push(cylZ(0.0275, -0.132, -0.335, 0, bore, { ri: 0.0195, seg: 28 }));
    for (const z of [-0.148, -0.322]) B.steel.push(cylZ(0.0305, z, z - 0.016, 0, bore, { ri: 0.0262, seg: 28 }));
    B.accent.push(cylZ(0.0282, -0.302, -0.31, 0, bore, { seg: 28 }));
    B.poly.push(cylZ(0.0315, -0.178, -0.288, 0, bore, { seg: 24 }));
    ribs(B.plain, -1, -0.188, -0.276, 0.016, (z) => cylZ(0.0324, z, z - 0.006, 0, bore, { seg: 24 }));
    grip(B);
    vgrip(B, -0.225, { top: bore - 0.028 });
    B.steel.push(cylZ(0.0115, 0.098, 0.25, 0, -0.004, { seg: 14 }));
    B.poly.push(
      side(
        [
          [0.205, 0.02],
          [0.268, 0.018],
          [0.274, -0.086],
          [0.25, -0.09],
          [0.205, -0.03],
        ],
        -0.0165,
        0.0165,
        { round: 0.007, bev: 0.003 },
      ),
    );
    B.plain.push(box(-0.018, 0.018, -0.094, 0.02, 0.27, 0.284, { bev: 0.004 }));
    optic(B, "reflex");
    B.mag.push(cylZ(drum.r, -0.004, -0.122, 0, drum.y, { seg: 32, ch: 0.004 }));
    for (const z of [-0.018, -0.1]) B.magPlain.push(cylZ(drum.r + 0.0012, z, z - 0.008, 0, drum.y, { seg: 32 }));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const x = Math.sin(a) * drum.ring;
      const y = drum.y + Math.cos(a) * drum.ring;
      B.magPlain.push(cylZ(0.0158, -0.12, -0.1235, x, y, { seg: 20 }));
      B.magRound.push(cylZ(0.0128, -0.12, -0.1275, x, y, { seg: 20, ch: 0.004 }));
    }
    return { B, muzzle: [0, bore, -0.34], magRound: !1, shell: !0 };
  }

  function burst() {
    const B = buckets();
    B.poly.push(
      side(
        [
          [0.104, 0.03],
          [-0.31, 0.03],
          [-0.392, 0.016],
          [-0.418, -0.004],
          [-0.405, -0.03],
          [-0.15, -0.034],
          [-0.145, -0.022],
          [0.104, -0.022],
        ],
        -0.0215,
        0.0215,
        { round: 0.007, bev: 0.003, surf: { wear: 0.4 } },
      ),
    );
    B.accent.push(box(-0.0222, 0.0222, -0.004, 0.0015, -0.385, -0.16, { bev: 0.0008 }));
    B.accent.push(box(-0.0222, 0.0222, -0.012, -0.008, -0.36, -0.2, { bev: 0.0008 }));
    B.ano.push(box(-0.0225, 0.0225, 0.004, 0.018, -0.07, -0.01, { bev: 0.002 }));
    SLGeo.rail(B.ano, 0.03, -0.3, 0.098, 0.0098);
    ribs(B.ano, -1, -0.19, -0.36, 0.034, (z) => box(-0.0223, 0.0223, 0.006, 0.02, z - 0.018, z, { bev: 0.002 }));
    B.steel.push(cylZ(0.008, -0.39, -0.47, 0, -0.004, { seg: 14 }));
    B.ano.push(box(-0.0125, 0.0125, -0.016, 0.009, -0.462, -0.512, { bev: 0.004 }));
    ribs(B.steel, -1, -0.47, -0.5, 0.013, (z) => box(-0.0045, 0.0045, 0.008, 0.0105, z - 0.007, z, { bev: 0.0006 }));
    B.ano.push(box(-0.0168, 0.0168, -0.058, -0.02, -0.03, 0.1, { bev: 0.003 }));
    B.ano.push(box(-0.0178, 0.0178, -0.078, -0.03, -0.142, -0.03, { bev: 0.003 }));
    B.accent.push(box(-0.0184, 0.0184, -0.077, -0.073, -0.14, -0.032, { bev: 0.001 }));
    grip(B, { mat: "ano" });
    vgrip(B, -0.222, { mat: "ano", top: -0.032 });
    B.poly.push(
      side(
        [
          [0.1, 0.026],
          [0.3, 0.02],
          [0.338, 0.012],
          [0.338, -0.094],
          [0.31, -0.1],
          [0.16, -0.048],
          [0.1, -0.046],
        ],
        -0.0165,
        0.0165,
        {
          round: 0.008,
          bev: 0.003,
          holes: [
            [
              [0.155, 0.004],
              [0.27, 0.0],
              [0.27, -0.055],
              [0.2, -0.035],
            ],
          ],
        },
      ),
    );
    B.accent.push(box(-0.0172, 0.0172, -0.1, 0.012, 0.336, 0.346, { bev: 0.003 }));
    optic(B, "tube");
    B.mag.push(box(-0.0135, 0.0135, -0.12, 0.006, -0.062, 0.026, { bev: 0.003, rot: [0.0, 0, 0] }));
    B.mag.push(box(-0.0135, 0.0135, -0.22, -0.11, -0.074, 0.014, { bev: 0.003, rot: [-0.12, 0, 0] }));
    B.magPlain.push(box(-0.0158, 0.0158, -0.232, -0.218, -0.088, 0.006, { bev: 0.003, rot: [-0.12, 0, 0] }));
    return { B, muzzle: [0, 0, -0.512], magRound: !0 };
  }

  function shotgun() {
    const B = buckets();
    B.ano.push(box(-0.022, 0.022, -0.036, 0.031, -0.125, 0.102, { bev: 0.0045 }));
    B.steel.push(box(0.019, 0.0228, 0.0, 0.02, -0.075, -0.015, { bev: 0.0012 }));
    SLGeo.rail(B.ano, 0.031, -0.12, 0.096, 0.0098);
    B.steel.push(cylZ(0.0128, -0.12, -0.535, 0, 0, { ri: 0.0092, seg: 18 }));
    B.steel.push(box(-0.0042, 0.0042, 0.0135, 0.017, -0.535, -0.13, { bev: 0.0008 }));
    ribs(B.steel, -1, -0.15, -0.52, 0.045, (z) => box(-0.0025, 0.0025, 0.011, 0.0145, z - 0.004, z, { bev: 0.0005 }));
    B.accent.push(box(-0.002, 0.002, 0.017, 0.0215, -0.53, -0.526, { bev: 0.0009 }));
    B.ano.push(cylZ(0.0168, -0.305, -0.335, 0, -0.004, { seg: 16 }));
    B.poly.push(
      side(
        [
          [-0.125, 0.008],
          [-0.3, 0.008],
          [-0.306, 0.0],
          [-0.306, -0.046],
          [-0.13, -0.048],
          [-0.125, -0.04],
        ],
        -0.0225,
        0.0225,
        { round: 0.006, bev: 0.003 },
      ),
    );
    ribs(B.plain, -1, -0.15, -0.29, 0.016, (z) => box(-0.0231, 0.0231, -0.044, -0.008, z - 0.005, z, { bev: 0.0008 }));
    lower(B, -0.03, 0.1, 0.034);
    grip(B, { texture: !1 });
    vgrip(B, -0.215, { top: -0.046 });
    B.poly.push(
      side(
        [
          [0.1, 0.022],
          [0.2, 0.02],
          [0.37, 0.008],
          [0.382, -0.004],
          [0.382, -0.104],
          [0.36, -0.11],
          [0.24, -0.08],
          [0.13, -0.052],
          [0.1, -0.05],
        ],
        -0.0175,
        0.0175,
        { round: 0.01, bev: 0.004, surf: { wear: 0.5 } },
      ),
    );
    B.plain.push(box(-0.019, 0.019, -0.11, 0.008, 0.38, 0.398, { bev: 0.005 }));
    optic(B, "reflex");
    B.mag.push(box(-0.0172, 0.0172, -0.165, 0.006, -0.078, 0.04, { bev: 0.004, rot: [-0.06, 0, 0] }));
    ribs(B.magPlain, -1, -0.03, -0.15, 0.03, (y) => box(-0.0178, 0.0178, y - 0.004, y, -0.075 + (y + 0.03) * -0.06, 0.037 + (y + 0.03) * -0.06, { bev: 0.0008 }));
    B.magRound.push(cylZ(0.0095, -0.06, 0.018, 0, 0.0, { seg: 14 }));
    return { B, muzzle: [0, 0, -0.535], magRound: !1, shell: !0 };
  }

  function magnum() {
    const B = buckets();
    B.slide = [];
    B.slideDark = [];
    B.slideSight = [];
    B.slide.push(
      side(
        [
          [0.09, 0.0155],
          [-0.158, 0.0155],
          [-0.168, 0.006],
          [-0.168, -0.015],
          [0.09, -0.015],
        ],
        -0.0158,
        0.0158,
        { round: 0.002, bev: 0.002, surf: { wear: 0.5 } },
      ),
    );
    ribs(B.slideDark, 1, 0.048, 0.084, 0.006, (z) => box(-0.0163, 0.0163, -0.008, 0.012, z, z + 0.0028, { bev: 0.0004 }));
    B.slideDark.push(box(0.012, 0.0164, 0.002, 0.012, -0.02, 0.025, { bev: 0.0008 }));
    B.slideDark.push(box(-0.0164, 0.0164, -0.006, 0.006, -0.09, -0.13, { bev: 0.0008 }));
    B.slideSight.push(box(-0.0016, 0.0016, 0.0155, 0.0188, -0.162, -0.15, { bev: 0.0006 }));
    B.slideSight.push(box(-0.0085, -0.0035, 0.0155, 0.019, 0.074, 0.086, { bev: 0.0006 }));
    B.slideSight.push(box(0.0035, 0.0085, 0.0155, 0.019, 0.074, 0.086, { bev: 0.0006 }));
    B.barrel = [cylZ(0.0088, -0.09, -0.172, 0, 0.01, { ri: 0.0058, seg: 16 })];
    B.poly.push(
      side(
        [
          [0.058, -0.015],
          [0.108, -0.015],
          [0.13, -0.138],
          [0.11, -0.146],
          [0.08, -0.146],
          [0.064, -0.07],
          [0.058, -0.055],
        ],
        -0.0178,
        0.0178,
        { round: 0.005, bev: 0.002, surf: { wear: 0.9 } },
      ),
    );
    ribs(B.plain, 1, -0.13, -0.04, 0.01, (y) => {
      const z = 0.075 + (-0.04 - y) * 0.18;
      return box(-0.0184, 0.0184, y, y + 0.0032, z, z + 0.03, { bev: 0.0006 });
    });
    B.ano.push(box(-0.0158, 0.0158, -0.032, -0.015, -0.162, 0.06, { bev: 0.002 }));
    ribs(B.steel, -1, -0.07, -0.15, 0.016, (z) => box(-0.0164, 0.0164, -0.03, -0.026, z - 0.008, z, { bev: 0.0006 }));
    B.ano.push(box(-0.0095, 0.0095, -0.058, -0.052, -0.006, 0.058, { bev: 0.0012 }));
    B.ano.push(box(-0.0095, 0.0095, -0.058, -0.03, -0.012, -0.002, { bev: 0.0012 }));
    B.ano.push(box(-0.012, 0.012, -0.024, -0.012, 0.104, 0.126, { bev: 0.003 }));
    B.steel.push(
      side(
        [
          [0.028, -0.032],
          [0.034, -0.032],
          [0.04, -0.05],
          [0.036, -0.051],
        ],
        -0.003,
        0.003,
        { bev: 0.0006 },
      ),
    );
    B.steel.push(cylX(0.0045, -0.017, -0.0135, -0.02, 0.06, { seg: 10 }));
    B.mag.push(box(-0.0118, 0.0118, -0.128, 0.002, -0.02, 0.016, { bev: 0.002 }));
    B.magPlain.push(box(-0.0152, 0.0152, -0.138, -0.126, -0.028, 0.024, { bev: 0.003 }));
    return { B, muzzle: [0, 0.0, -0.174], pistol: !0 };
  }

  function machinePistol() {
    const B = buckets();
    B.slide = [];
    B.slideDark = [];
    B.slideSight = [];
    B.slide.push(box(-0.0138, 0.0138, -0.0125, 0.0158, -0.104, -0.146, { bev: 0.0025 }));
    ribs(B.slideDark, -1, -0.112, -0.138, 0.009, (z) => box(-0.0045, 0.0045, 0.0145, 0.0162, z - 0.005, z, { bev: 0.0005 }));
    ribs(B.slideDark, -1, -0.112, -0.138, 0.009, (z) => box(-0.0143, 0.0143, 0.002, 0.009, z - 0.005, z, { bev: 0.0005 }));
    B.slideSight.push(box(-0.0016, 0.0016, 0.0158, 0.019, -0.142, -0.134, { bev: 0.0006 }));
    B.steel.push(cylZ(0.0056, -0.144, -0.153, 0, 0.002, { ri: 0.0036, seg: 16 }));
    B.accent.push(box(-0.0198, -0.0172, -0.03, -0.022, 0.05, 0.062, { bev: 0.0008 }));
    B.mag.push(box(-0.0112, 0.0112, -0.242, 0.002, -0.02, 0.016, { bev: 0.002 }));
    B.magPlain.push(box(-0.0142, 0.0142, -0.252, -0.238, -0.026, 0.022, { bev: 0.003 }));
    ribs(B.magPlain, -1, -0.15, -0.23, 0.02, (y) => box(-0.0116, 0.0116, y - 0.003, y, -0.018, 0.014, { bev: 0.0006 }));
    return { B, muzzle: [0, 0, -0.148], pistol: !0, keepFrame: !0, keepSlide: !0, keepMag: !1 };
  }

  function arc() {
    const B = buckets();
    B.ano.push(box(-0.0195, 0.0195, -0.034, 0.031, -0.165, 0.088, { bev: 0.004 }));
    B.plain.push(box(-0.0202, 0.0202, -0.008, 0.012, -0.14, 0.06, { bev: 0.001 }));
    SLGeo.rail(B.ano, 0.031, -0.16, 0.084, 0.0095);
    B.poly.push(box(-0.0225, 0.0225, -0.036, 0.024, -0.262, -0.16, { bev: 0.005 }));
    B.steel.push(box(-0.0265, 0.0265, -0.018, 0.018, -0.282, -0.256, { bev: 0.003 }));
    B.steel.push(cylZ(0.0085, -0.27, -0.408, 0, 0, { seg: 14 }));
    ribs(B.accent, -1, -0.29, -0.386, 0.0105, (z) => cylZ(0.0172, z, z - 0.0078, 0, 0, { seg: 20 }));
    B.plain.push(cylZ(0.0145, -0.394, -0.412, 0, 0, { seg: 16 }));
    for (const s of [-1, 1]) {
      B.steel.push(box(s * 0.0205, s * 0.0265, -0.0075, 0.0075, -0.43, -0.275, { bev: 0.0015 }));
      B.steel.push(
        cylZ(0.0042, -0.425, -0.474, s * 0.0205, 0, { seg: 10 }),
        box(s * 0.0165, s * 0.0265, -0.006, 0.006, -0.434, -0.42, { bev: 0.0012 }),
      );
      B.plain.push(box(s * 0.0195, s * 0.0275, -0.0085, 0.0085, -0.345, -0.333, { bev: 0.001 }));
    }
    lower(B, -0.03, 0.086, 0.03);
    grip(B);
    vgrip(B, -0.212, { top: -0.034 });
    B.poly.push(
      side(
        [
          [0.084, 0.02],
          [0.27, 0.012],
          [0.282, 0.002],
          [0.282, -0.088],
          [0.262, -0.094],
          [0.15, -0.05],
          [0.084, -0.044],
        ],
        -0.0155,
        0.0155,
        { round: 0.008, bev: 0.003, surf: { wear: 0.5 } },
      ),
    );
    B.plain.push(box(-0.017, 0.017, -0.096, 0.004, 0.28, 0.294, { bev: 0.004 }));
    optic(B, "reflex");
    B.mag.push(box(-0.0145, 0.0145, -0.112, 0.004, -0.07, -0.004, { bev: 0.004 }));
    ribs(B.magPlain, -1, -0.055, -0.1, 0.014, (y) => box(-0.0151, 0.0151, y - 0.006, y, -0.066, -0.008, { bev: 0.001 }));
    return { B, muzzle: [0, 0, -0.478], magRound: !1, glow: "accent" };
  }

  return { smg, dmr, scoped, lmg, burst, harpoon, launcher, shotgun, magnum, machinePistol, arc, DARK };
})();
