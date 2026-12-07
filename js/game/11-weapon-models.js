function Fz() {
  let n = document.createElement("canvas");
  ((n.width = y1), (n.height = b1));
  let e = n.getContext("2d");
  (e.clearRect(0, 0, y1, b1), (e.textBaseline = "middle"));
  let t = (h, p, d, m, x = "left") => {
      let [v, y, b, g] = Qo[h];
      ((e.font = d),
        (e.fillStyle = m),
        (e.textAlign = x),
        e.fillText(p, x === "left" ? v + 4 : v + b / 2, y + g / 2 + 2, b - 8));
    },
    i = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif',
    s = '"IBM Plex Mono", "Courier New", monospace',
    o = '"Big Shoulders Display", "Barlow Condensed", Impact, sans-serif',
    r = "rgba(158,160,158,0.92)",
    a = "rgba(206,198,160,0.92)",
    l = "rgba(196,52,36,0.95)";
  (t("model", "PAC-9", `700 104px ${o}`, r),
    t("maker", "LONGSHORE ARMS WORKS  \xB7  SALTLINE", `600 44px ${i}`, r),
    t("cal", "CAL 5.8\xD740   SN PA-004217", `500 38px ${s}`, r),
    t("prop", "PROPERTY OF PORT AUTHORITY \u2014 BERTH 4 ARMOURY", `600 40px ${i}`, r),
    t("sn", "PA-004217", `500 40px ${s}`, r, "center"),
    t("nm", "BARREL NUT 54 N\xB7m  \xB7  DO NOT OIL THREADS", `600 34px ${i}`, r),
    t("safe", "S", `700 46px ${i}`, r, "center"),
    t("semi", "1", `700 46px ${i}`, r, "center"),
    t("auto", "A", `700 46px ${i}`, l, "center"),
    t("rack", "B4-07", `800 142px ${o}`, a, "center"));
  for (let h = 0; h < 20; h++)
    t("r" + (2 + h * 2), "T" + (2 + h * 2), `600 40px ${s}`, "rgba(150,152,150,0.88)", "center");
  (t("optic", "HX-2 REFLEX", `700 62px ${i}`, r, "center"),
    t("light", "900 LM  IPX8", `600 56px ${i}`, r, "center"),
    t("p_model", "PAC-4", `700 104px ${o}`, r),
    t("p_name", "BOSUN", `600 70px ${i}`, r),
    t("p_cal", "9\xD719  PA-SVC", `500 38px ${s}`, r),
    t("p_sn", "SN PB-011902", `500 38px ${s}`, r),
    t("p_rack", "B4-11", `800 112px ${o}`, a, "center"),
    t("p_maker", "LONGSHORE ARMS WORKS  \xB7  SALTLINE", `600 44px ${i}`, r),
    t("p_prop", "PROPERTY OF PORT AUTHORITY \u2014 BERTH 4", `600 40px ${i}`, r));
  {
    let [h, p] = Qo.warn;
    ((e.fillStyle = r),
      (e.textAlign = "left"),
      (e.font = `600 38px ${i}`),
      ["WARNING \u2014 CLEAR CHAMBER BEFORE", "STOWAGE. AUTHORISED BREACH", "PERSONNEL ONLY. PA-REG 44/7"].forEach(
        (d, m) => e.fillText(d, h + 4, p + 32 + m * 52, 630),
      ));
  }
  {
    let [h, p, d, m] = Qo.dots;
    ((e.fillStyle = r),
      e.beginPath(),
      e.arc(h + 24, p + m / 2, 11, 0, 7),
      e.fill(),
      (e.fillStyle = l),
      e.beginPath(),
      e.arc(h + 68, p + m / 2, 11, 0, 7),
      e.fill());
  }
  let c = 7,
    u = () => ((c = (c * 16807) % 2147483647), c / 2147483647);
  {
    let [h, p, d] = Qo.qr,
      m = 16,
      x = (d - 12) / m;
    e.fillStyle = r;
    for (let v = 0; v < m; v++)
      for (let y = 0; y < m; y++)
        (y === 0 ||
          v === m - 1 ||
          (v === 0 && y % 2 === 0) ||
          (y === m - 1 && v % 2 === 1) ||
          (y > 0 && v > 0 && y < m - 1 && v < m - 1 && u() > 0.52)) &&
          e.fillRect(h + 6 + y * x, p + 6 + v * x, x + 0.5, x + 0.5);
  }
  {
    let [h, p, d, m] = Qo.cart,
      x = h + d / 2,
      v = p + m / 2;
    ((e.strokeStyle = r),
      (e.fillStyle = r),
      (e.lineWidth = 6),
      e.beginPath(),
      e.ellipse(x, v, d / 2 - 8, m / 2 - 8, 0, 0, 7),
      e.stroke(),
      (e.lineWidth = 3),
      e.beginPath(),
      e.ellipse(x, v, d / 2 - 20, m / 2 - 20, 0, 0, 7),
      e.stroke(),
      (e.lineWidth = 7),
      e.beginPath(),
      e.moveTo(x, v - 36),
      e.lineTo(x, v + 30),
      e.moveTo(x - 16, v - 20),
      e.lineTo(x + 16, v - 20),
      e.stroke(),
      e.beginPath(),
      e.arc(x, v + 2, 30, 0.25, Math.PI - 0.25),
      e.stroke(),
      e.beginPath(),
      e.arc(x, v - 42, 7, 0, 7),
      e.stroke(),
      (e.font = `700 30px ${i}`),
      (e.textAlign = "center"),
      e.fillText("L", x - 62, v + 2),
      e.fillText("W", x + 62, v + 2));
  }
  {
    let [h, p, , d] = Qo.proof,
      m = p + d / 2;
    ((e.strokeStyle = r),
      (e.fillStyle = r),
      (e.lineWidth = 4),
      (e.font = `700 30px ${i}`),
      (e.textAlign = "center"),
      e.beginPath(),
      e.arc(h + 34, m, 24, 0, 7),
      e.stroke(),
      e.fillText("P", h + 34, m + 2),
      e.beginPath(),
      e.moveTo(h + 100, m - 26),
      e.lineTo(h + 126, m),
      e.lineTo(h + 100, m + 26),
      e.lineTo(h + 74, m),
      e.closePath(),
      e.stroke(),
      e.fillText("4", h + 100, m + 2),
      e.strokeRect(h + 144, m - 22, 44, 44),
      e.fillText("N", h + 166, m + 2));
  }
  {
    let [h, p, d, m] = Qo.tag;
    ((e.fillStyle = "rgba(186,184,174,0.97)"),
      e.fillRect(h + 4, p + 4, d - 8, m - 8),
      (e.fillStyle = "rgba(24,24,26,0.96)"),
      (e.textAlign = "left"),
      (e.font = `700 40px ${i}`),
      e.fillText("PORT AUTHORITY  \xB7  BERTH 4", h + 22, p + 38, d - 44),
      (e.font = `500 30px ${s}`),
      e.fillText("ASSET 0407-A   INSP 11/26", h + 22, p + 172, d - 44));
    let x = h + 22;
    for (; x < h + d - 30;) {
      let v = 2 + Math.floor(u() * 4) * 2;
      (e.fillRect(x, p + 66, v, 78), (x += v + 2 + Math.floor(u() * 3) * 2));
    }
  }
  {
    let [h, p, d, m] = Qo.arrow;
    ((e.fillStyle = r),
      e.beginPath(),
      e.moveTo(h + 8, p + m / 2 - 7),
      e.lineTo(h + d - 40, p + m / 2 - 7),
      e.lineTo(h + d - 40, p + 8),
      e.lineTo(h + d - 8, p + m / 2),
      e.lineTo(h + d - 40, p + m - 8),
      e.lineTo(h + d - 40, p + m / 2 + 7),
      e.lineTo(h + 8, p + m / 2 + 7),
      e.fill());
  }
  {
    let [h, p, d, m] = Qo.index;
    ((e.fillStyle = "rgba(214,214,208,0.95)"), e.fillRect(h + d / 2 - 5, p + 6, 10, m - 12));
  }
  e.globalCompositeOperation = "destination-out";
  for (let h = 0; h < 5200; h++) {
    e.fillStyle = `rgba(0,0,0,${0.2 + u() * 0.55})`;
    let p = u() < 0.92 ? 1 + u() * 2 : 3 + u() * 7;
    e.fillRect(u() * y1, u() * b1, p, p * (0.4 + u()));
  }
  {
    let [h, p, d, m] = Qo.rack;
    for (let x = 0; x < 260; x++) {
      e.fillStyle = `rgba(0,0,0,${0.3 + u() * 0.6})`;
      let v = 2 + u() * 9;
      e.fillRect(h + u() * d, p + u() * m, v * (0.5 + u() * 2), v * 0.6);
    }
  }
  let f = new Rs(n);
  return ((f.colorSpace = In), (f.anisotropy = 8), (f.generateMipmaps = !0), (f.minFilter = yn), f);
}
var Nz = [
    [2, 1],
    [4, 3],
    [6, 15],
    [8, 17],
    [10, 19],
    [12, 21],
    [14, 23],
    [26, 35],
    [28, 37],
    [30, 39],
    [32, 41],
  ].map(([n, e]) => ["r" + n, 0, 0.04362, -0.09211 + e * 0.01001, 0.003, "T"]),
  ty = {
    rifle: [
      ["model", -0.01522, -0.035, 0.066, 0.0092, "L"],
      ["maker", -0.01522, -0.0452, 0.0672, 0.003, "L"],
      ["cal", -0.01522, -0.05, 0.0672, 0.0027, "L"],
      ["prop", -0.01522, -0.0712, 0.0675, 0.0024, "L"],
      ["cart", -0.01522, -0.061, 0.054, 0.008, "L"],
      ["proof", -0.01522, -0.0612, 0.08, 0.0034, "L"],
      ["auto", -0.01642, -0.0262, -0.0335, 0.0038, "L"],
      ["semi", -0.01642, -0.0252, -0.049, 0.0038, "L"],
      ["safe", -0.01642, -0.0362, -0.0605, 0.0038, "L"],
      ["warn", -0.01652, -0.0082, 0.033, 0.0058, "L"],
      ["qr", -0.01652, -0.007, -0.044, 0.0078, "L"],
      ["sn", -0.01652, -0.0098, -0.079, 0.0026, "L"],
      ["cal", -0.01812, 0.0244, 0, 0.0022, "L"],
      ["rack", -0.01702, -0.003, -0.203, 0.019, "L"],
      ["optic", -0.01935, 0.0735, 0.021, 0.0024, "L"],
      ["model", 0.01522, -0.035, 0.069, 0.0092, "R"],
      ["maker", 0.01522, -0.0452, 0.0672, 0.003, "R"],
      ["prop", 0.01522, -0.0712, 0.0675, 0.0024, "R"],
      ["tag", 0.01522, -0.06, 0.067, 0.0094, "R"],
      ["auto", 0.01642, -0.0262, -0.0335, 0.0038, "R"],
      ["semi", 0.01642, -0.0252, -0.049, 0.0038, "R"],
      ["safe", 0.01642, -0.0362, -0.0605, 0.0038, "R"],
      ["sn", 0.01652, -0.0098, -0.067, 0.003, "R"],
      ["proof", 0.01652, 0.001, 0.0808, 0.0036, "R"],
      ["nm", 0.01812, 0.0244, 0.05, 0.002, "R"],
      ["rack", 0.01702, -0.003, -0.203, 0.019, "R"],
      ["optic", 0.01935, 0.0725, 0.025, 0.0022, "R"],
      ...Nz,
    ],
    pistolSlide: [
      ["p_model", -0.01292, -6e-4, 0.047, 0.0066, "L"],
      ["p_name", -0.01292, -6e-4, 0.0225, 0.004, "L"],
      ["p_maker", -0.01292, -0.0038, -0.024, 0.0017, "L"],
      ["cart", -0.01292, 6e-4, -0.03, 0.0048, "L"],
      ["p_cal", 0.01292, -6e-4, 0.047, 0.0036, "R"],
      ["proof", 0.01292, -0.001, -0.035, 0.0026, "R"],
    ],
    pistolFrame: [
      ["p_prop", -0.01282, -0.0196, 0.061, 0.002, "L"],
      ["qr", -0.01282, -0.025, 0.086, 0.0048, "L"],
      ["p_sn", 0.01282, -0.0196, 0.064, 0.0024, "R"],
      ["p_rack", 0.01282, -0.025, 0.08, 0.0036, "R"],
    ],
  },
  bE = `vec3 dBump(vec3 N, float h){ vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpdy, N), r2 = cross(N, dpdx); float det = dot(dpdx, r1); vec3 g = sign(det) * (dhx * r1 + dhy * r2);
  return normalize(abs(det) * N - g); }
`,
  ny = null;
function Uz() {
  if (ny) return ny;
  let n = new L0({
    map: Fz(),
    transparent: !0,
    roughness: 0.78,
    metalness: 0,
    depthWrite: !1,
    polygonOffset: !0,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: ln,
  });
  return (
    (n.name = "weapon_markings"),
    (n.onBeforeCompile = (e) => {
      e.fragmentShader = e.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
` + bE,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
normal = dBump(normal, -diffuseColor.a * 0.00005);`,
        );
    }),
    (n.customProgramCacheKey = () => "pac-markings-2"),
    (ny = n)
  );
}
function M1(n) {
  let e = n && n[0] && n[0][0];
  e === "model" ? (n = ty.rifle) : e === "p_model" ? (n = ty.pistolSlide) : e === "p_prop" && (n = ty.pistolFrame);
  let t = [],
    i = [],
    s = [],
    o = [];
  for (let [l, c, u, f, h, p, d = 0] of n) {
    let [m, x, v, y] = Qo[l],
      b = (h * v) / y,
      g = m / y1,
      E = (m + v) / y1,
      M = 1 - x / b1,
      _ = 1 - (x + y) / b1,
      T = t.length / 3,
      w;
    if (
      (p === "L"
        ? (w = [
            [c, u - h / 2, -(f + b / 2)],
            [c, u - h / 2, -(f - b / 2)],
            [c, u + h / 2, -(f - b / 2)],
            [c, u + h / 2, -(f + b / 2)],
          ])
        : p === "R"
          ? (w = [
              [c, u - h / 2, -(f - b / 2)],
              [c, u - h / 2, -(f + b / 2)],
              [c, u + h / 2, -(f + b / 2)],
              [c, u + h / 2, -(f - b / 2)],
            ])
          : (w = [
              [c - b / 2, u, -(f - h / 2)],
              [c + b / 2, u, -(f - h / 2)],
              [c + b / 2, u, -(f + h / 2)],
              [c - b / 2, u, -(f + h / 2)],
            ]),
      d)
    ) {
      let R = Math.cos(d),
        z = Math.sin(d),
        I = u,
        L = -f;
      for (let U of w) {
        let k = U[1] - I,
          C = U[2] - L;
        ((U[1] = I + k * R - C * z), (U[2] = L + k * z + C * R));
      }
    }
    for (let R of w) t.push(R[0], R[1], R[2]);
    i.push(g, _, E, _, E, M, g, M);
    let S = p === "L" ? [-1, 0, 0] : p === "R" ? [1, 0, 0] : [0, 1, 0];
    for (let R = 0; R < 4; R++) s.push(S[0], S[1], S[2]);
    o.push(T, T + 1, T + 2, T, T + 2, T + 3);
  }
  let r = new pt();
  (r.setAttribute("position", new et(t, 3)),
    r.setAttribute("uv", new et(i, 2)),
    r.setAttribute("normal", new et(s, 3)),
    r.setIndex(o));
  let a = new ht(r, Uz());
  return ((a.renderOrder = 2), a);
}
function ME(n, e) {
  let t = new Qi();
  (n.forEach((a, l) => (l ? t.lineTo(a[0], a[1]) : t.moveTo(a[0], a[1]))), t.closePath());
  let i = new Wc(t);
  i.translate(0, 0, -e);
  {
    let a = 1e9,
      l = -1e9,
      c = 1e9,
      u = -1e9;
    for (let p of n)
      ((a = Math.min(a, p[0])), (l = Math.max(l, p[0])), (c = Math.min(c, p[1])), (u = Math.max(u, p[1])));
    let f = i.attributes.position,
      h = i.attributes.uv;
    for (let p = 0; p < f.count; p++) h.setXY(p, (f.getX(p) - a) / (l - a), (f.getY(p) - c) / (u - c));
  }
  let s = new vn({
      transparent: !0,
      premultipliedAlpha: !0,
      depthWrite: !1,
      side: ln,
      uniforms: {
        uBright: { value: 7 },
        uSun: { value: Z0.dir.clone() },
        uSunCol: { value: Z0.color.clone() },
        uZen: { value: T0.zenith.clone() },
        uHor: { value: T0.horizonAway.clone() },
        uTilt: { value: 0.1 },
        uEnv: { value: 1 },
      },
      vertexShader: `
      varying vec3 vView, vFwd, vRight, vUp, vWPos, vWN; varying vec2 vUv;
      uniform float uTilt;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = mv.xyz;
        vFwd = (modelViewMatrix * vec4(0.0, 0.0, -1.0, 0.0)).xyz; vRight = (modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz; vUp = (modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
        vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vWN = normalize(mat3(modelMatrix) * normalize(vec3(0.0, -uTilt, 1.0)));   // real sights tilt the glass a few degrees
        gl_Position = projectionMatrix * mv;
      }`,
      fragmentShader: `
      varying vec3 vView, vFwd, vRight, vUp, vWPos, vWN; varying vec2 vUv;
      uniform float uBright, uEnv; uniform vec3 uSun, uSunCol, uZen, uHor;
      void main(){
        vec3 d = normalize(vView), fw = normalize(vFwd);
        float k = max(dot(d, fw), 1e-3);
        vec2 a = vec2(dot(d, normalize(vRight)), dot(d, normalize(vUp))) / k;      // tangent of the angle off the bore axis
        float r = length(a), px = max(fwidth(r), 1e-5);
        float dotR = max(0.0011, px * 0.9), ringW = max(0.00045, px * 0.6);
        float dotI = 1.0 - smoothstep(dotR - px, dotR + px, r);
        float ring = 1.0 - smoothstep(ringW - px * 0.5, ringW + px, abs(r - 0.0128));
        float ang = atan(a.y, a.x);
        float tick = (1.0 - smoothstep(0.0, px * 1.2 + 0.0004, min(abs(a.x), abs(a.y)))) * step(0.0128, r) * (1.0 - smoothstep(0.0165, 0.0175, r));
        float ret = clamp(dotI + ring * 0.8 + tick * 0.8, 0.0, 1.0);
        // faint halo so the bloom has something to hold on to
        ret += 0.05 * exp(-r * r / 0.00002);
        vec3 retCol = vec3(1.0, 0.11, 0.045) * ret * uBright;
        // coated glass: sky/sun reflection through a ruby-teal dichroic coating, stronger at grazing angles
        vec3 wv = normalize(vWPos - cameraPosition); vec3 n = normalize(vWN); if (dot(n, wv) > 0.0) n = -n;
        vec3 rf = reflect(wv, n);
        float fres = pow(1.0 - abs(dot(wv, n)), 3.0);
        vec3 sky = mix(uHor, uZen, clamp(rf.y * 1.4 + 0.2, 0.0, 1.0));
        float sd = max(dot(rf, uSun), 0.0);
        sky += uSunCol * (pow(sd, 6.0) * 0.6 + pow(sd, 90.0) * 6.0);
        sky = mix(vec3(0.050, 0.047, 0.043), sky, uEnv); sd *= uEnv;               // under a roof the glass mirrors the room, not the sky
        // multi-layer dichroic coating: the reflected tint walks teal -> violet -> amber as the glass turns away from the
        // eye (thin-film path length grows with the angle), a soft diagonal sheen band, and a thin dark edge
        float band = smoothstep(0.25, 0.5, vUv.x * 0.6 + vUv.y) * (1.0 - smoothstep(0.62, 0.95, vUv.x * 0.6 + vUv.y));
        float ndv = abs(dot(wv, n)), ph = (1.0 - ndv) * 2.6 + vUv.y * 0.35 + vUv.x * 0.12;
        vec3 film = 0.5 + 0.5 * cos(6.2832 * (ph + vec3(0.62, 0.30, 0.12)));
        vec3 coat = mix(mix(vec3(0.30, 0.52, 0.95), vec3(1.0, 0.62, 0.28), clamp(fres * 2.2 + vUv.y * 0.75 - 0.15, 0.0, 1.0)), film * vec3(0.85, 1.0, 0.95), 0.28);
        vec2 e = abs(vUv - 0.5) * 2.0; float edge = smoothstep(0.90, 1.0, max(e.x, e.y));
        float refl = 0.12 + 0.60 * fres + 0.07 * band;
        // dust and a thumb smear on the outer surface: only where light rakes it
        vec2 dc = vUv * vec2(150.0, 100.0), di = floor(dc); float dh = fract(sin(dot(di, vec2(127.1, 311.7))) * 43758.5453);
        float speck = step(0.988, dh) * (1.0 - smoothstep(0.10, 0.36, length(fract(dc) - 0.5 - (fract(dh * 57.3) - 0.5) * 0.5)));
        vec2 sq = (vUv - vec2(0.70, 0.30)) * vec2(1.0, 1.7); float smudge = exp(-dot(sq, sq) * 9.0) * (0.6 + 0.4 * sin(vUv.x * 90.0 + vUv.y * 60.0));
        float lit = 0.06 + 1.6 * pow(sd, 3.0) + fres;
        // faint emitter glow that stays visible off-axis (what you see of a powered sight from the hip)
        vec2 eg = (vUv - vec2(0.5, 0.16)) * vec2(1.0, 1.6); retCol += vec3(1.0, 0.10, 0.04) * 0.20 * exp(-dot(eg, eg) * 60.0) * (1.0 - smoothstep(0.985, 0.9995, k));
        vec3 col = (sky * 1.5 + vec3(0.03, 0.035, 0.045)) * coat * refl * (1.0 - edge) + retCol;
        col += (uHor * 0.5 + uSunCol * 0.25) * lit * (speck * 0.45 + smudge * 0.03);
        float alpha = clamp(0.20 + 0.32 * fres + 0.05 * band + 0.6 * edge + speck * 0.2 * lit + smudge * 0.02, 0.0, 0.94);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    o = new ht(i, s);
  o.renderOrder = 5;
  let r = 0;
  return (
    (o.onBeforeRender = (a, l) => {
      let c = l.environmentIntensity || 1;
      c > r && (r = c);
      let u = Math.min(1, Math.max(0, (c / r - 0.55) / 0.4));
      s.uniforms.uEnv.value += (u - s.uniforms.uEnv.value) * 0.12;
    }),
    o
  );
}
function l5() {
  let n = [],
    e = [],
    t = [],
    i = [],
    s = (d, m, x, v, y) => {
      let b = n.length / 3;
      for (let g of [d, m, x, v]) n.push(g[0], g[1], g[2]);
      e.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let g = 0; g < 4; g++) t.push(y);
      i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
  (s([-0.13, -0.13, -0.03], [0.13, -0.13, -0.03], [0.13, 0.13, -0.03], [-0.13, 0.13, -0.03], 0),
    s(
      [-0.13 * 0.7, -0.13 * 0.7, -0.09],
      [0.13 * 0.7, -0.13 * 0.7, -0.09],
      [0.13 * 0.7, 0.13 * 0.7, -0.09],
      [-0.13 * 0.7, 0.13 * 0.7, -0.09],
      0,
    ));
  let r = 0.065,
    a = 0.34;
  (s([-r, 0, 0.01], [r, 0, 0.01], [r, 0, -a], [-r, 0, -a], 1),
    s([0, -r, 0.01], [0, r, 0.01], [0, r, -a], [0, -r, -a], 1));
  let l = 0.17,
    c = 0.05,
    u = 0.035;
  (s([-l, -c, u], [l, -c, u], [l, c, u], [-l, c, u], 2),
    s([-l, 0, u + c], [l, 0, u + c], [l, 0, u - c], [-l, 0, u - c], 2),
    s([-0.05, -0.05, -0.01], [0.05, -0.05, -0.01], [0.05, 0.05, -0.01], [-0.05, 0.05, -0.01], 3),
    s([-0.03, -0.03, 0.02], [0.03, -0.03, 0.02], [0.03, 0.03, 0.02], [-0.03, 0.03, 0.02], 4));
  let f = new pt();
  (f.setAttribute("position", new et(n, 3)),
    f.setAttribute("uv", new et(e, 2)),
    f.setAttribute("aType", new et(t, 1)),
    f.setIndex(i));
  let h = new vn({
      transparent: !0,
      depthWrite: !1,
      blending: wr,
      side: ln,
      uniforms: { uSeed: { value: 0 }, uInt: { value: 0 }, uHeat: { value: 0 }, uJet: { value: 1 } },
      vertexShader: `attribute float aType; varying vec2 vUv; varying float vType;
      void main(){ vUv = uv; vType = aType; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; varying float vType; uniform float uSeed, uInt, uHeat, uJet;
      float h1(float n){ return fract(sin(n * 127.1 + uSeed * 311.7) * 43758.5453); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x); float I = 0.0; vec3 tintc = vec3(1.0, 0.50, 0.16);
        if (vType < 0.5) {
          float n1 = 3.0 + floor(h1(1.0) * 3.0), n2 = 5.0 + floor(h1(2.0) * 4.0);
          float pet = pow(abs(cos(a * n1 * 0.5 + h1(3.0) * 6.283)), 5.0) * (0.55 + 0.45 * h1(4.0));
          pet += pow(abs(cos(a * n2 * 0.5 + h1(5.0) * 6.283)), 14.0) * 0.55;
          float reach = 0.35 + 0.65 * pet;
          I = (0.25 + pet) * smoothstep(reach, reach * 0.15, r) * (0.75 + 0.25 * sin(r * 26.0 + h1(6.0) * 20.0));
        } else if (vType < 1.5) {
          float y = vUv.y, x = p.x * (1.0 + 0.5 * sin(y * 17.0 + h1(7.0) * 30.0) * y);
          float wdt = mix(0.20, 0.75, smoothstep(0.0, 0.35, y)) * (1.0 - y * 0.75);
          I = exp(-x * x / (wdt * wdt * 0.35)) * pow(1.0 - y, 1.4) * (0.7 + 0.3 * sin(y * 31.0 + h1(8.0) * 9.0)) * 0.9;
        } else if (vType < 2.5) {
          float u = abs(p.x), len = 0.55 + 0.45 * h1(9.0 + step(0.0, p.x));
          float wv = p.y * (1.0 + u * 3.0) + 0.12 * sin(u * 14.0 + h1(10.0) * 20.0) * u;
          I = exp(-wv * wv * 22.0) * smoothstep(len, 0.06, u) * smoothstep(0.02, 0.10, u) * 0.85 * uJet;
        } else if (vType < 3.5) {
          I = exp(-r * r * 5.0) * 2.4 * smoothstep(1.0, 0.6, r); tintc = vec3(1.0, 0.82, 0.58);
        } else {
          gl_FragColor = vec4(vec3(1.0, 0.28, 0.06) * exp(-r * r * 4.0) * smoothstep(1.0, 0.5, r) * uHeat, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }
        vec3 col = mix(tintc, vec3(1.0, 0.90, 0.70), clamp(I * I * 0.7, 0.0, 1.0)) * I * uInt;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    p = new ht(f, h);
  return ((p.renderOrder = 10), (p.frustumCulled = !1), p);
}
var iy = { value: 1 },
  Bz = {
    pac9_anodised: { kind: 0, color: [0.038, 0.039, 0.043], roughness: 0.54, metalness: 0.1 },
    pac9_phosphate: { kind: 1, color: [0.042, 0.042, 0.043], roughness: 0.66, metalness: 0.2 },
    pac9_polymer: { kind: 2, color: [0.034, 0.035, 0.038], roughness: 0.6, metalness: 0 },
    pac9_polymer_tan: { kind: 2, color: [0.15, 0.112, 0.068], roughness: 0.6, metalness: 0 },
    pac4_nitride: { kind: 3, color: [0.034, 0.035, 0.039], roughness: 0.47, metalness: 0.35 },
    pac9_matte: { kind: 4, color: [1, 1, 1], roughness: 0.86, metalness: 0 },
  },
  Hz =
    `
varying vec3 vObjP; varying vec3 vWNrm; varying vec3 vONrm; varying vec4 vSurf; uniform float uRain;
float dh3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float dn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dh3(i), dh3(i + vec3(1,0,0)), f.x), mix(dh3(i + vec3(0,1,0)), dh3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dh3(i + vec3(0,0,1)), dh3(i + vec3(1,0,1)), f.x), mix(dh3(i + vec3(0,1,1)), dh3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 dh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec2 dDrops(vec2 uv, float cell, float seed, float thr){ vec2 g = uv / cell, i = floor(g), f = fract(g); float best = 0.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 o = vec2(float(a), float(b)); vec2 r = dh2(i + o + seed);
    float keep = step(thr, fract(r.x * 7.31 + r.y * 3.17)); vec2 c = o + 0.2 + 0.6 * r; float rad = (0.14 + 0.20 * fract(r.x * 13.7)) * keep;
    float d = length(f - c); best = max(best, sqrt(max(rad * rad - d * d, 0.0))); }
  return vec2(best * cell, step(1e-6, best)); }
` + bE,
  Oz = `
vec3 dP = vObjP; vec3 dAn = abs(vONrm);
vec2 dUV = (dAn.y > dAn.x && dAn.y > dAn.z) ? dP.xz : (dAn.x > dAn.z ? dP.zy : dP.xy);
float dEdge = vSurf.x, dCav = vSurf.y, dBare = vSurf.z, dZone = vSurf.w;
float dPx = length(fwidth(dP));                                         // metres of surface per pixel
float dNear = 1.0 - smoothstep(0.00020, 0.00075, dPx);                  // micro detail fades out before it can alias
vec3 dQ = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60) * dP;       // turned domain: the noise lattice never lines up with the gun
float dLo = dn3(dQ * 34.0), dMid = dn3(dQ * 180.0 + 7.0);
float dGr = (dh3(floor(dP * 2900.0)) - 0.5) * dNear;                    // finest grain: one hash
float dScr = dn3(dP * vec3(640.0, 640.0, 21.0) + 3.0);                  // long fine scratches along the bore
float dHt = 0.0, dR = 0.0; vec3 dAlb = diffuseColor.rgb;
float dBreak = dMid * 0.65 + dLo * 0.35;
float dPolish = smoothstep(0.15, 0.85, dEdge) * (0.35 + 0.65 * dLo);     // exposed edges are a little burnished, unevenly
float dWorn = smoothstep(0.60, 0.72, dBreak) * smoothstep(0.55, 0.95, dEdge);   // and worn through in a few patches (high-wear parts only)
float dScratch = smoothstep(0.80, 0.94, dScr) * (0.10 + 0.90 * dZone) * smoothstep(0.30, 0.62, dMid * 0.5 + dLo * 0.5) * (1.0 - smoothstep(0.0007, 0.0020, dPx));
#if D_KIND == 0
  float smear = smoothstep(0.52, 0.82, dn3(dQ * vec3(52.0, 30.0, 15.0) + 11.0));      // palm and finger oil on the flats
  dR = (dLo - 0.5) * 0.14 + (dMid - 0.5) * 0.08 + dGr * 0.10 - smear * 0.12;
  dHt = dGr * 0.000012;
  dAlb *= (0.90 + 0.20 * dLo) * (1.0 - 0.10 * smear);
  dAlb = mix(dAlb, dAlb * 1.7 + 0.005, dPolish * 0.55); dR -= dPolish * 0.06;
  dAlb = mix(dAlb, vec3(0.30, 0.31, 0.33), dScratch * 0.55); dR -= dScratch * 0.10; dHt -= dScratch * 0.000012;
  metalnessFactor = mix(metalnessFactor, 1.0, max(dWorn, dScratch * 0.5));
  dAlb = mix(dAlb, vec3(0.50, 0.51, 0.53), dWorn); dR = mix(dR, -0.10 + 0.12 * dMid, dWorn);
#elif D_KIND == 3
  float lay = dn3(vec3(dP.xy * 2600.0, dP.z * 36.0));                                  // surface-ground lay along the bore
  float smear = smoothstep(0.50, 0.80, dn3(dQ * vec3(60.0, 34.0, 20.0) + 11.0));
  dR = (dLo - 0.5) * 0.10 + (lay - 0.5) * 0.14 * dNear + dGr * 0.04 - smear * 0.11;
  dHt = lay * 0.000007 * dNear;
  dAlb *= (0.92 + 0.16 * dLo) * (1.0 - 0.12 * smear);
  dAlb = mix(dAlb, dAlb * 1.9 + 0.006, dPolish * 0.6); dR -= dPolish * 0.06;
  dAlb = mix(dAlb, vec3(0.16, 0.16, 0.17), dScratch * 0.35); dR -= dScratch * 0.06;
  float through = dWorn * 0.8;                                                         // holster wear: grey steel, not silver
  metalnessFactor = mix(metalnessFactor, 1.0, through); dAlb = mix(dAlb, vec3(0.36, 0.36, 0.37), through); dR = mix(dR, -0.06, through);
#elif D_KIND == 1
  float oil = smoothstep(0.30, 0.72, dn3(dQ * vec3(46.0, 46.0, 30.0) + 5.0));
  float lay = dn3(vec3(dP.xy * 1400.0, dP.z * 60.0));
  // phosphate: crystalline, porous, drinks oil
  float cR = (dLo - 0.5) * 0.14 + dGr * 0.14 - oil * 0.20, cH = dGr * 0.000022 + dMid * 0.000004;
  vec3 cA = dAlb * mix(1.22, 0.72, oil) * (0.94 + 0.12 * dMid);
  cA = mix(cA, cA * 1.8 + 0.006, dPolish * 0.6); cR -= dPolish * 0.10;
  float cM = metalnessFactor; float through = max(dWorn, dScratch * 0.6);
  cM = mix(cM, 1.0, through); cA = mix(cA, vec3(0.40, 0.40, 0.41), through); cR = mix(cR, -0.26 + 0.10 * dMid, through);
  // bare: turned or ground steel, faint lay, a little staining
  float bR = -0.30 + (lay - 0.5) * 0.20 + (dLo - 0.5) * 0.14, bH = lay * 0.000008 * dNear;
  vec3 bA = min(dAlb, vec3(0.78)) * (0.86 + 0.20 * dMid); bA = mix(bA, bA * vec3(0.72, 0.62, 0.50), smoothstep(0.62, 0.9, dLo) * 0.35);
  dAlb = mix(cA, bA, dBare); dR = mix(cR, bR, dBare); dHt = mix(cH, bH, dBare); metalnessFactor = mix(cM, 1.0, dBare);
#elif D_KIND == 4
  // rubber and matte liners (the 'plain' group, absolute vertex albedo): fine moulded grain, chalky bloom, shiny where rubbed
  float bloom = smoothstep(0.45, 0.80, dMid * 0.6 + dLo * 0.4);
  dR = (dLo - 0.5) * 0.10 + dGr * 0.08 - dPolish * 0.22; dHt = dGr * 0.000018;
  dAlb = mix(dAlb, dAlb * 1.5 + 0.012, bloom * 0.35) * (1.0 + 0.35 * dPolish);
#else
  float st = dn3(dP * 1500.0) * 0.6 + dh3(floor(dP * 3300.0)) * 0.4;                    // mould texture (VDI-ish spark finish)
  dR = (dLo - 0.5) * 0.14 + (st - 0.5) * 0.12 * dNear - smoothstep(0.55, 0.90, dMid) * 0.035;
  dHt = st * 0.000045 * dNear;
  dAlb *= 0.92 + 0.16 * dLo;
  // studded grip zones: 1.15 mm pyramids on a diagonal grid; past the range where they resolve they fold into roughness
  float zk = smoothstep(0.35, 0.60, dZone); vec2 q = vec2(dUV.x + dUV.y, dUV.x - dUV.y) / 0.00115, qc = abs(fract(q) - 0.5);
  float stud = 1.0 - smoothstep(0.10, 0.46, max(qc.x, qc.y)), studK = 1.0 - smoothstep(0.00024, 0.00056, dPx);   // gone before a stud is under two pixels: no moire
  dHt += zk * stud * 0.00028 * studK; dR += zk * (0.10 - stud * 0.16 * studK);
  dAlb *= 1.0 - zk * 0.14 * (1.0 - stud * studK);
  // moulding parting line on the centre plane, flash trimmed
  float pl = (1.0 - smoothstep(0.00012, 0.00034, abs(dP.x))) * step(dAn.x, 0.55) * dNear; dHt += pl * 0.00005; dR -= pl * 0.10;
  // handling shine on edges, a few pale scuffs (polymer whitens where it is scraped)
  float scuff = smoothstep(0.86, 0.96, dScr) * smoothstep(0.45, 0.70, dLo) * (1.0 - smoothstep(0.0007, 0.0020, dPx));
  dAlb = mix(dAlb, dAlb * 1.5 + 0.006, dPolish * 0.5); dR -= dPolish * 0.12;
  dAlb = mix(dAlb, dAlb * 2.0 + 0.015, scuff * 0.35 + dWorn * 0.25); dR += scuff * 0.06;
#endif
// recesses: darker, rougher, a little pale dust settled in them
float dGrime = dCav * (0.55 + 0.45 * dMid);
dAlb *= 1.0 - 0.50 * dGrime;
dAlb = mix(dAlb, vec3(0.115, 0.100, 0.082), dCav * smoothstep(0.50, 0.85, dLo * 0.5 + dMid * 0.5) * 0.30);
dR += dGrime * 0.22; metalnessFactor *= 1.0 - 0.5 * dGrime;
// rain
float dUpN = vWNrm.y, dUp = smoothstep(0.30, 0.75, dUpN) * uRain, dSide = (1.0 - smoothstep(0.10, 0.60, abs(dUpN))) * uRain;
float dDrop = 0.0, dDropH = 0.0, dRun = 0.0;
if (dUp > 0.002) { vec2 dD1 = dDrops(dUV, 0.0050, 3.0, 0.80), dD2 = dDrops(dUV + 0.31, 0.0024, 9.0, 0.90); dDrop = max(dD1.y, dD2.y) * dUp; dDropH = max(dD1.x, dD2.x) * dUp; }
if (dSide > 0.002) dRun = smoothstep(0.80, 0.90, dn3(vec3(dP.x * 420.0 + dP.z * 610.0, dP.y * 9.0, dP.z * 37.0))) * smoothstep(0.42, 0.62, dLo) * dSide * (1.0 - smoothstep(0.0008, 0.0024, dPx));   // run-off: thin, sparse, broken trickles
float dWet = max(dUp * (0.5 + 0.5 * smoothstep(0.3, 0.7, dLo)), dRun * 0.55);
diffuseColor.rgb = dAlb * (1.0 - 0.20 * dWet);
roughnessFactor = clamp(roughnessFactor + dR, 0.12, 1.0);
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.52, dWet);
roughnessFactor = mix(roughnessFactor, 0.20, dDrop * 0.8);
float dOcc = 1.0 - 0.80 * dCav;
`,
  Vz = `
normal = dBump(normal, dHt + dDropH * 0.17);
`,
  Wz = `
reflectedLight.indirectDiffuse *= dOcc; reflectedLight.indirectSpecular *= dOcc * dOcc;
reflectedLight.directDiffuse *= mix(1.0, dOcc, 0.35); reflectedLight.directSpecular *= mix(1.0, dOcc, 0.6);
`;
function _E(n, e) {
  let t = Bz[n.name];
  return (
    t &&
      ((e = t.kind),
      n.color.setRGB(t.color[0], t.color[1], t.color[2]),
      (n.roughness = t.roughness),
      (n.metalness = t.metalness)),
    (n.onBeforeCompile = (i) => {
      ((i.uniforms.uRain = iy),
        (i.vertexShader = i.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
attribute vec4 aSurf; varying vec3 vObjP; varying vec3 vWNrm; varying vec3 vONrm; varying vec4 vSurf;`,
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
vObjP = position; vONrm = normal; vWNrm = normalize(mat3(modelMatrix) * normal); vSurf = aSurf;`,
          )),
        (i.fragmentShader = i.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
#define D_KIND ` +
              (e | 0) +
              `
` +
              Hz,
          )
          .replace(
            "#include <metalnessmap_fragment>",
            `#include <metalnessmap_fragment>
` + Oz,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
` + Vz,
          )
          .replace(
            "#include <aomap_fragment>",
            `#include <aomap_fragment>
` + Wz,
          )));
    }),
    (n.customProgramCacheKey = () => "pac-detail-3-" + e),
    n
  );
}
var u5 = (n, e, t) => {
  let i = Math.min(1, Math.max(0, (t - n) / (e - n)));
  return i * i * (3 - 2 * i);
};
function Gz(n, e) {
  let t = n.attributes.position.array,
    i = t.length / 3,
    s = i / 3,
    o = new Float32Array(s * 3),
    r = new Float32Array(s);
  for (let f = 0; f < s; f++) {
    let h = f * 9,
      p = t[h + 3] - t[h],
      d = t[h + 4] - t[h + 1],
      m = t[h + 5] - t[h + 2],
      x = t[h + 6] - t[h],
      v = t[h + 7] - t[h + 1],
      y = t[h + 8] - t[h + 2],
      b = d * y - m * v,
      g = m * x - p * y,
      E = p * v - d * x,
      M = Math.hypot(b, g, E) || 1;
    ((o[f * 3] = b / M), (o[f * 3 + 1] = g / M), (o[f * 3 + 2] = E / M), (r[f] = M));
  }
  let a = Math.cos((e * Math.PI) / 180),
    l = new Map(),
    c = 5e4;
  for (let f = 0; f < i; f++) {
    let h =
        (Math.round(t[f * 3] * c) + 65536) * 17179869184 +
        (Math.round(t[f * 3 + 1] * c) + 65536) * 131072 +
        (Math.round(t[f * 3 + 2] * c) + 65536),
      p = l.get(h);
    p ? p.push(f) : l.set(h, [f]);
  }
  let u = new Float32Array(i * 3);
  for (let f of l.values())
    for (let h of f) {
      let p = (h / 3) | 0,
        d = o[p * 3],
        m = o[p * 3 + 1],
        x = o[p * 3 + 2],
        v = 0,
        y = 0,
        b = 0;
      for (let E of f) {
        let M = (E / 3) | 0;
        if (d * o[M * 3] + m * o[M * 3 + 1] + x * o[M * 3 + 2] >= a) {
          let _ = r[M];
          ((v += o[M * 3] * _), (y += o[M * 3 + 1] * _), (b += o[M * 3 + 2] * _));
        }
      }
      let g = Math.hypot(v, y, b);
      g > 1e-20
        ? ((u[h * 3] = v / g), (u[h * 3 + 1] = y / g), (u[h * 3 + 2] = b / g))
        : ((u[h * 3] = d), (u[h * 3 + 1] = m), (u[h * 3 + 2] = x));
    }
  n.setAttribute("normal", new nt(u, 3));
}
function vh(n, e, t = {}) {
  let i = n.index ? n.toNonIndexed() : n,
    s = i.attributes.position.array,
    o = i.attributes.normal ? i.attributes.normal.array : null,
    r = [],
    a = [];
  for (let b = 0; b < s.length; b += 9) {
    let g = s[b + 3] - s[b],
      E = s[b + 4] - s[b + 1],
      M = s[b + 5] - s[b + 2],
      _ = s[b + 6] - s[b],
      T = s[b + 7] - s[b + 1],
      w = s[b + 8] - s[b + 2];
    if (!(Math.hypot(E * w - M * T, M * _ - g * w, g * T - E * _) < 1e-11))
      for (let S = 0; S < 9; S++) (r.push(s[b + S]), o && a.push(o[b + S]));
  }
  let l = new pt();
  (l.setAttribute("position", new nt(new Float32Array(r), 3)),
    t.keepN && o ? l.setAttribute("normal", new nt(new Float32Array(a), 3)) : Gz(l, t.crease || 50));
  let c = r.length / 3,
    u = l.attributes.normal.array,
    f = new Float32Array(c * 3),
    h = new Float32Array(c * 4),
    p = new Float32Array(c),
    d = new Float32Array(c),
    m = t.wear == null ? 1 : t.wear,
    x = t.bare || 0,
    v = t.zone || 0,
    y = t.ao || 0;
  for (let b = 0; b < c; b += 3) {
    let g = 0,
      E = 0;
    for (let M = 0; M < 3; M++) {
      let _ = b + M,
        T = b + ((M + 1) % 3),
        w = r[T * 3] - r[_ * 3],
        S = r[T * 3 + 1] - r[_ * 3 + 1],
        R = r[T * 3 + 2] - r[_ * 3 + 2],
        z = w * w + S * S + R * R,
        I = ((u[T * 3] - u[_ * 3]) * w + (u[T * 3 + 1] - u[_ * 3 + 1]) * S + (u[T * 3 + 2] - u[_ * 3 + 2]) * R) / z;
      (I > g && (g = I), I < E && (E = I));
    }
    ((p[b] = p[b + 1] = p[b + 2] = g), (d[b] = d[b + 1] = d[b + 2] = E));
  }
  for (let b = 0; b < c; b++)
    ((f[b * 3] = e[0]),
      (f[b * 3 + 1] = e[1]),
      (f[b * 3 + 2] = e[2]),
      (h[b * 4] = Math.min(1, u5(110, 520, p[b]) * m)),
      (h[b * 4 + 1] = Math.min(
        1,
        (t.aoFn ? Math.max(y, t.aoFn(r[b * 3], r[b * 3 + 1], r[b * 3 + 2])) : y) + 0.7 * u5(110, 520, -d[b]),
      )),
      (h[b * 4 + 2] = x),
      (h[b * 4 + 3] = v));
  return (l.setAttribute("color", new nt(f, 3)), l.setAttribute("aSurf", new nt(h, 4)), l);
}
var wE = new _0(),
  qz = new Je(),
  Xz = (n, e, t, i, s) => (
    s && (wE.set(s[0], s[1], s[2]), n.applyMatrix4(qz.makeRotationFromEuler(wE))),
    n.translate(e, t, -i),
    n
  );
function Mt(n, e, t, i, s, o, r, a, l = {}, c = null) {
  return Xz(vh(Ei(n, e, t, i), a, { keepN: !0, ...l }), s, o, r, c);
}
function b0(n, e, t = 2) {
  let i = n.length,
    s = [];
  for (let o = 0; o < i; o++) {
    let r = n[o],
      a = n[(o + i - 1) % i],
      l = n[(o + 1) % i],
      c = typeof e == "number" ? e : e[o] || 0,
      u = a[0] - r[0],
      f = a[1] - r[1],
      h = l[0] - r[0],
      p = l[1] - r[1],
      d = Math.hypot(u, f),
      m = Math.hypot(h, p),
      x = d > 1e-9 && m > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, (u * h + f * p) / (d * m)))) : Math.PI;
    if (c <= 0 || x > 3.05) {
      for (let z = 0; z <= t; z++) s.push([r[0], r[1]]);
      continue;
    }
    let v = c / Math.tan(x / 2),
      y = 0.45 * Math.min(d, m);
    v > y && ((v = y), (c = v * Math.tan(x / 2)));
    let b = u / d + h / m,
      g = f / d + p / m,
      E = Math.hypot(b, g),
      M = c / Math.sin(x / 2),
      _ = r[0] + (b / E) * M,
      T = r[1] + (g / E) * M,
      w = Math.atan2(r[1] + (f / d) * v - T, r[0] + (u / d) * v - _),
      R = Math.atan2(r[1] + (p / m) * v - T, r[0] + (h / m) * v - _) - w;
    for (; R > Math.PI;) R -= 2 * Math.PI;
    for (; R < -Math.PI;) R += 2 * Math.PI;
    for (let z = 0; z <= t; z++) {
      let I = w + (R * z) / t;
      s.push([_ + Math.cos(I) * c, T + Math.sin(I) * c]);
    }
  }
  return s;
}
var EE = (n) =>
  n.filter((e, t) => {
    let i = n[(t + n.length - 1) % n.length];
    return Math.hypot(e[0] - i[0], e[1] - i[1]) > 1e-7;
  });
function Yz(n, e) {
  let t = new Qi();
  if ((EE(n).forEach((i, s) => (s ? t.lineTo(i[0], i[1]) : t.moveTo(i[0], i[1]))), t.closePath(), e))
    for (let i of e) t.holes.push(new xr(EE(i).map((s) => new We(s[0], s[1]))));
  return t;
}
function SE(n, e, t, i, s) {
  return new vr(Yz(n, i), {
    depth: Math.max(1e-4, e - 2 * t),
    bevelEnabled: t > 0,
    bevelThickness: t,
    bevelSize: t,
    bevelOffset: -t,
    bevelSegments: s || 1,
    steps: 1,
    curveSegments: 6,
  });
}
function Q0(n, e, t, i, s, o = {}) {
  let r = vh(SE(n, t - e, i, o.holes, o.bs), s, o);
  return (r.translate(0, 0, e + i), r.rotateY(Math.PI / 2), r);
}
function Nn(n, e, t, i, s, o = {}) {
  let r = vh(SE(n, t - e, i, o.holes, o.bs), s, o);
  return (r.translate(0, 0, -t + i), r);
}
function h0(n, e, t, i = {}) {
  let s = [],
    o = [],
    r = [],
    a = [],
    l = 0;
  for (let d = 0; d < n.length - 1; d++) {
    let m = n[d + 1][0] - n[d][0],
      x = n[d + 1][1] - n[d][1],
      v = Math.hypot(m, x);
    s.push(v < 1e-8 ? null : { nr: x / v, nf: -m / v, len: v });
  }
  let c = Math.cos(((i.crease || 50) * Math.PI) / 180),
    u = i.ox || 0,
    f = i.oy || 0,
    h = (d, m) => {
      let x = s[d],
        v = m >= 0 && m < s.length ? s[m] : null,
        y = x.nr * x.len,
        b = x.nf * x.len;
      v && x.nr * v.nr + x.nf * v.nf >= c && ((y += v.nr * v.len), (b += v.nf * v.len));
      let g = Math.hypot(y, b);
      return [y / g, b / g];
    };
  for (let d = 0; d < s.length; d++) {
    if (!s[d]) continue;
    let m = d - 1,
      x = d + 1;
    for (; m >= 0 && !s[m];) m--;
    for (; x < s.length && !s[x];) x++;
    let v = h(d, m),
      y = h(d, x),
      [b, g] = n[d],
      [E, M] = n[d + 1];
    for (let _ = 0; _ <= e; _++) {
      let T = (_ / e) * Math.PI * 2,
        w = Math.cos(T),
        S = Math.sin(T);
      (o.push(u + b * w, f + b * S, -g, u + E * w, f + E * S, -M),
        r.push(v[0] * w, v[0] * S, -v[1], y[0] * w, y[0] * S, -y[1]));
    }
    for (let _ = 0; _ < e; _++) {
      let T = l + _ * 2,
        w = T + 2,
        S = T + 1,
        R = T + 3;
      a.push(T, S, w, w, S, R);
    }
    l += (e + 1) * 2;
  }
  let p = new pt();
  return (
    p.setAttribute("position", new et(o, 3)),
    p.setAttribute("normal", new et(r, 3)),
    p.setIndex(a),
    vh(p, t, { keepN: !0, ...i })
  );
}
function m0(n, e, t, i, s, o, r = 12, a = {}) {
  let l = Math.min(n * 0.25, e * 0.25),
    c = e / 2,
    u = h0(
      [
        [0, -c],
        [n - l, -c],
        [n, -c + l],
        [n, c - l],
        [n - l, c],
        [0, c],
      ],
      r,
      o,
      a,
    );
  return (u.rotateY(Math.PI / 2), u.translate(t, i, -s), u);
}
function Eu(n, e, t = {}) {
  let i = n[0].length,
    s = [],
    o = n.length,
    r = t.caps || [!0, !0],
    a = (f) => {
      let h = 0,
        p = 0,
        d = 0;
      for (let m of f) ((h += m[0]), (p += m[1]), (d += m[2]));
      return [h / i, p / i, d / i];
    },
    l = 0,
    c = n.map(a);
  for (let f = 0; f < o - 1; f++)
    for (let h = 0; h < i; h++) {
      let p = n[f][h],
        d = n[f][(h + 1) % i],
        m = n[f + 1][h],
        x = d[0] - p[0],
        v = d[1] - p[1],
        y = d[2] - p[2],
        b = m[0] - p[0],
        g = m[1] - p[1],
        E = m[2] - p[2];
      l += (v * E - y * g) * (p[0] - c[f][0]) + (y * b - x * E) * (p[1] - c[f][1]) + (x * g - v * b) * (p[2] - c[f][2]);
    }
  for (let f = 0; f < o - 1; f++)
    for (let h = 0; h < i; h++) {
      let p = n[f][h],
        d = n[f][(h + 1) % i],
        m = n[f + 1][(h + 1) % i],
        x = n[f + 1][h];
      l >= 0 ? s.push(...p, ...d, ...m, ...p, ...m, ...x) : s.push(...p, ...m, ...d, ...p, ...x, ...m);
    }
  for (let f of [0, 1]) {
    if (!r[f]) continue;
    let h = n[f ? o - 1 : 0],
      p = c[f ? o - 1 : 0],
      d = c[f ? o - 2 : 1],
      m = [p[0] - d[0], p[1] - d[1], p[2] - d[2]],
      x = Math.abs(m[0]),
      v = Math.abs(m[1]),
      y = Math.abs(m[2]),
      b = x > v && x > y ? 1 : 0,
      g = (v > x && v > y) || b === 1 ? 2 : 1,
      E = [],
      M = [];
    h.forEach((_, T) => {
      let w = h[(T + i - 1) % i];
      Math.hypot(_[0] - w[0], _[1] - w[1], _[2] - w[2]) > 1e-7 && (E.push(T), M.push(new We(_[b], _[g])));
    });
    for (let _ of As.triangulateShape(M, [])) {
      let T = h[E[_[0]]],
        w = h[E[_[1]]],
        S = h[E[_[2]]],
        R = w[0] - T[0],
        z = w[1] - T[1],
        I = w[2] - T[2],
        L = S[0] - T[0],
        U = S[1] - T[1],
        k = S[2] - T[2];
      (z * k - I * U) * m[0] + (I * L - R * k) * m[1] + (R * U - z * L) * m[2] >= 0
        ? s.push(...T, ...w, ...S)
        : s.push(...T, ...S, ...w);
    }
  }
  let u = new pt();
  return (u.setAttribute("position", new et(s, 3)), vh(u, e, t));
}
function $a(n, e, t, i, s, o = 3) {
  let r = [],
    a = (l, c, u, f) => {
      for (let h = 0; h <= o; h++) {
        let p = f + ((h / o) * Math.PI) / 2;
        r.push([l + Math.cos(p) * u, c + Math.sin(p) * u]);
      }
    };
  return (
    a(-n + s, e + s, s, Math.PI),
    a(n - s, e + s, s, Math.PI * 1.5),
    a(n - i, t - i, i, 0),
    a(-n + i, t - i, i, Math.PI / 2),
    r
  );
}
var kn = (n, e, t = {}) =>
  n.map((i) => [
    i[0] * (t.sx || 1) + (t.dx || 0),
    (i[1] - (t.cy || 0)) * (t.sy || 1) + (t.cy || 0) + (t.dy || 0),
    -e + (t.rake || 0) * i[1],
  ]);
function c5(n, e, t, i, s = 4) {
  let o = [],
    r = i / 2,
    a = t / 2 - r;
  for (let l = 0; l <= s; l++) {
    let c = -Math.PI / 2 + (l / s) * Math.PI;
    o.push([n + a + Math.cos(c) * r, e + Math.sin(c) * r]);
  }
  for (let l = 0; l <= s; l++) {
    let c = Math.PI / 2 + (l / s) * Math.PI;
    o.push([n - a + Math.cos(c) * r, e + Math.sin(c) * r]);
  }
  return o;
}
var Su = (n, e, t, i, s, o = 2) =>
    b0(
      [
        [n, e],
        [t, e],
        [t, i],
        [n, i],
      ],
      s,
      o,
    ),
  $z = (n, e, t, i = 10) => {
    let s = [];
    for (let o = 0; o < i; o++) {
      let r = (o / i) * Math.PI * 2;
      s.push([n + Math.cos(r) * t, e + Math.sin(r) * t]);
    }
    return s;
  };
function Fs(n) {
  let e = n.filter(Boolean);
  if (!e.length) return new pt();
  for (let t of e)
    for (let i of Object.keys(t.attributes))
      ["position", "normal", "color", "aSurf"].includes(i) || t.deleteAttribute(i);
  return Tr(e, !1);
}
function sy(n, e = null, t = 0.002) {
  let i = [1e9, 1e9, 1e9],
    s = [-1e9, -1e9, -1e9],
    o = [];
  for (let E of n) {
    let M = E.g.attributes.position.array,
      _ = E.g.attributes.normal.array,
      T = new Float32Array(M.length),
      w = new Float32Array(M.length),
      S = Math.cos(E.rx || 0),
      R = Math.sin(E.rx || 0),
      z = E.off || [0, 0, 0];
    for (let I = 0; I < M.length; I += 3) {
      ((T[I] = M[I] + z[0]),
        (T[I + 1] = M[I + 1] * S - M[I + 2] * R + z[1]),
        (T[I + 2] = M[I + 1] * R + M[I + 2] * S + z[2]),
        (w[I] = _[I]),
        (w[I + 1] = _[I + 1] * S - _[I + 2] * R),
        (w[I + 2] = _[I + 1] * R + _[I + 2] * S));
      for (let L = 0; L < 3; L++) (T[I + L] < i[L] && (i[L] = T[I + L]), T[I + L] > s[L] && (s[L] = T[I + L]));
    }
    o.push({ w: T, wn: w });
  }
  let r = 8,
    a = Math.ceil((s[0] - i[0]) / t) + 2 * r,
    l = Math.ceil((s[1] - i[1]) / t) + 2 * r,
    c = Math.ceil((s[2] - i[2]) / t) + 2 * r,
    u = new Uint8Array(a * l * c),
    f = i[0] - r * t,
    h = i[1] - r * t,
    p = i[2] - r * t,
    d = 1 / t,
    m = t * 0.9;
  for (let { w: E } of o)
    for (let M = 0; M < E.length; M += 9) {
      let _ = E[M],
        T = E[M + 1],
        w = E[M + 2],
        S = E[M + 3] - _,
        R = E[M + 4] - T,
        z = E[M + 5] - w,
        I = E[M + 6] - _,
        L = E[M + 7] - T,
        U = E[M + 8] - w,
        k = Math.max(1, Math.ceil(Math.hypot(S, R, z) / m)),
        C = Math.max(1, Math.ceil(Math.hypot(I, L, U) / m));
      for (let A = 0; A <= k; A++) {
        let F = A / k,
          H = Math.max(1, Math.ceil(C * (1 - F)));
        for (let N = 0; N <= H; N++) {
          let Z = (N / H) * (1 - F);
          u[
            ((((w + z * F + U * Z - p) * d) | 0) * l + (((T + R * F + L * Z - h) * d) | 0)) * a +
              (((_ + S * F + I * Z - f) * d) | 0)
          ] = 1;
        }
      }
    }
  let x = (E, M, _) => u[((((_ - p) * d) | 0) * l + (((M - h) * d) | 0)) * a + (((E - f) * d) | 0)],
    v = [0.0032, 0.007],
    y = [1, 0.6],
    b = [1, -0.5, -0.5],
    g = [0, 0.866, -0.866];
  n.forEach((E, M) => {
    let { w: _, wn: T } = o[M],
      w = E.g.attributes.aSurf.array;
    for (let S = 0; S < _.length; S += 9) {
      let R = Math.max(
          Math.hypot(_[S + 3] - _[S], _[S + 4] - _[S + 1], _[S + 5] - _[S + 2]),
          Math.hypot(_[S + 6] - _[S + 3], _[S + 7] - _[S + 4], _[S + 8] - _[S + 5]),
          Math.hypot(_[S] - _[S + 6], _[S + 1] - _[S + 7], _[S + 2] - _[S + 8]),
        ),
        z = 1 - u5(0.012, 0.045, R);
      for (let I = 0; I < 3; I++) {
        let L = S + I * 3,
          U = L / 3,
          k = _[L],
          C = _[L + 1],
          A = _[L + 2],
          F = T[L],
          H = T[L + 1],
          N = T[L + 2];
        if (e) {
          let ue = e(k, C, A, E.key);
          ue > w[U * 4 + 3] && (w[U * 4 + 3] = ue);
        }
        if (z <= 0) continue;
        let Z, Q, W;
        Math.abs(F) < 0.8 ? ((Z = 0), (Q = -N), (W = H)) : ((Z = N), (Q = 0), (W = -F));
        let J = Math.hypot(Z, Q, W) || 1;
        ((Z /= J), (Q /= J), (W /= J));
        let G = H * W - N * Q,
          te = N * Z - F * W,
          oe = F * Q - H * Z,
          ee = 0,
          le = 0,
          xe = k + F * t * 1.3,
          j = C + H * t * 1.3,
          O = A + N * t * 1.3;
        for (let ue = 0; ue < 4; ue++) {
          let de = F,
            $ = H,
            se = N;
          if (ue) {
            let fe = b[ue - 1] * 0.78,
              me = g[ue - 1] * 0.78;
            ((de = F * 0.62 + Z * fe + G * me), ($ = H * 0.62 + Q * fe + te * me), (se = N * 0.62 + W * fe + oe * me));
          }
          ((le += 1.6),
            x(xe + de * v[0], j + $ * v[0], O + se * v[0])
              ? (ee += 1.6)
              : x(xe + de * v[1], j + $ * v[1], O + se * v[1]) && (ee += 0.6));
        }
        let q = Math.min(1, (ee / le) * 1.4) * z;
        q > w[U * 4 + 1] && (w[U * 4 + 1] = Math.min(1, q + w[U * 4 + 1] * 0.4));
      }
    }
  });
}
var Zl = (n, e, t, i, s, o, r, a, l, c = 0.012) => {
    let u = Math.max(i - n, 0, n - s),
      f = Math.max(o - e, 0, e - r),
      h = Math.max(a + t, 0, -t - l);
    return 1 - u5(0, c, Math.hypot(u, f, h));
  },
  wn = {
    name: "PAC-9 Longshore",
    muzzle: [0, 0, -0.531],
    eject: [0.023, 0.004, -0.028],
    sightY: 0.069,
    lensF: 0.0285,
    window: [
      [-0.016, 0.057],
      [0.016, 0.057],
      [0.016, 0.0772],
      [0.0122, 0.081],
      [-0.0122, 0.081],
      [-0.016, 0.0772],
    ],
    magPos: [0, -0.02, -0.0665],
    boltTravel: 0.062,
    railTop: 0.0435,
    grip: [0, -0.1, 0.073],
    handguard: [0, 0, -0.255],
    handguardR: 0.021,
    handlePos: [-0.026, 0.007, -0.078],
    squeeze: 0.86,
  };
function TE() {
  let n = [1, 1, 1],
    e = [1.16, 1.05, 0.98],
    t = [0.86, 0.93, 1.04],
    i = [0.8, 0.8, 0.84],
    s = [0.94, 0.92, 0.88],
    o = [1.25, 1.2, 1.15],
    r = [1, 1, 1],
    a = [2.6, 2.6, 2.7],
    l = [11, 11, 11.4],
    c = [0.3, 0.3, 0.31],
    u = [1, 1, 1],
    f = [0.03, 0.03, 0.031],
    h = [0.016, 0.016, 0.017],
    p = { wear: 0.8 },
    d = { wear: 1, zone: 0.5 },
    m = { wear: 0.5, ao: 0.28 },
    x = { wear: 0.55 },
    v = { wear: 0.9 },
    y = { bare: 0.45, wear: 1.2 },
    b = { wear: 0.8 },
    g = { wear: 0, ao: 0.75 },
    E = { wear: 0 },
    M = [],
    _ = [],
    T = [],
    w = [],
    S = [],
    R = [],
    z = [],
    I = 0.0176,
    L = 0.0163,
    U = 0.0012,
    k = (V, ne, ye, Te, Re = 0.0022) => Su(V, ne, ye, Te, Re, 2),
    C = (V, ne, ye, Te, Re, Ue, Ve, ze) => {
      let Ge = Math.min(V * 0.25, (ye - ne) * 0.25);
      return h0(
        [
          [0, ne],
          [V - Ge, ne],
          [V, ne + Ge],
          [V, ye - Ge],
          [V - Ge, ye],
          [0, ye],
        ],
        Ve,
        Ue,
        { ...ze, ox: Te, oy: Re },
      );
    },
    A = (V, ne, ye, Te, Re, Ue, Ve, ze) => {
      let Ge = C(V, -ne / 2, ne / 2, 0, 0, Ue, Ve, ze);
      return (Ge.rotateX(Math.PI / 2), Ge.translate(ye, Te, -Re), Ge);
    },
    F = b0(
      [
        [-0.1, -0.02],
        [0.1, -0.02],
        [0.1, 0.0245],
        [-0.1, 0.0245],
      ],
      8e-4,
      1,
    ),
    H = c5(0.032, 0.007, 0.112, 0.0075, 4),
    N = Su(-0.012, -0.01, 0.06, 0.012, 0.003, 2);
  (M.push(Q0(F, 0, I - U + 1e-4, 5e-4, n, { ...m, holes: [N] })),
    M.push(Q0(F, -(I - U + 1e-4), 0, 5e-4, n, { ...m, holes: [H] })),
    M.push(
      Q0(F, -I, -(I - U), 45e-5, n, {
        ...x,
        holes: [H, k(-0.094, -0.015, -0.033, 0.017), k(-0.0225, -0.0155, 0.093, -8e-4)],
      }),
    ),
    M.push(
      Q0(F, I - U, I, 45e-5, n, {
        ...x,
        holes: [N, k(0.0675, -0.015, 0.094, 0.017), k(-0.094, -0.0155, -0.04, -0.004)],
      }),
    ));
  {
    let V = I + 4e-4,
      ne = (ye, Te, Re) =>
        b0(
          [
            [-V, 0.0226],
            [V, 0.0226],
            [V, Re],
            [Te, ye],
            [-Te, ye],
            [-V, Re],
          ],
          7e-4,
          1,
        );
    M.push(
      Eu(
        [
          kn(ne(0.0252, 0.015, 0.024), -0.1004),
          kn(ne(0.0335, 0.011, 0.0262), -0.0885),
          kn(ne(0.0335, 0.011, 0.0262), 0.0935),
          kn(ne(0.0276, 0.0142, 0.025), 0.1004),
        ],
        n,
        p,
      ),
    );
  }
  (_.push(Mt(0.0034, 0.036, 0.19, 4e-4, -0.0116, 0.006, 0, c, g)),
    _.push(Mt(0.0034, 0.012, 0.19, 4e-4, 0.0125, 0.022, 0, c, g)),
    _.push(Mt(0.0034, 0.008, 0.19, 4e-4, 0.0125, -0.014, 0, c, g)),
    _.push(Mt(0.02, 0.001, 0.196, 2e-4, 0, -0.0203, 0, c, g)),
    _.push(
      h0(
        [
          [0, 0.058],
          [0.0118, 0.058],
          [0.0118, 0.099],
          [0, 0.099],
        ],
        16,
        [0.8, 0.8, 0.82],
        E,
      ),
    ),
    M.push(
      Q0(
        b0(
          [
            [-0.04, -0.008],
            [-0.0165, -0.011],
            [-0.0145, 0.013],
            [-0.034, 0.016],
          ],
          0.002,
          2,
        ),
        I - 0.001,
        I + 0.0052,
        0.0022,
        n,
        { ...d, bs: 2 },
      ),
    ),
    M.push(
      h0(
        [
          [0, -0.086],
          [0.0058, -0.086],
          [0.0066, -0.0845],
          [0.0066, -0.06],
          [0.004, -0.0565],
          [0, -0.0565],
        ],
        14,
        n,
        { ...p, ox: 0.0182, oy: 0.012 },
      ),
    ),
    _.push(
      h0(
        [
          [0, -0.0945],
          [0.004, -0.0945],
          [0.0048, -0.0935],
          [0.0048, -0.0905],
          [0.0042, -0.09],
          [0.0042, -0.0885],
          [0.0048, -0.088],
          [0.0048, -0.086],
          [0, -0.086],
        ],
        12,
        r,
        { ...v, ox: 0.0182, oy: 0.012 },
      ),
    ),
    _.push(Mt(0.0016, 0.02, 0.07, 5e-4, I + 0.0042, -0.0212, 0.024, r, v, [0, 0, 0.3])),
    _.push(Mt(0.0012, 0.013, 0.056, 4e-4, I + 0.0056, -0.0208, 0.024, r, v, [0, 0, 0.3])),
    _.push(C(0.0015, -0.014, 0.062, I + 0.0012, -0.0116, a, 8, y)));
  for (let V of [-0.0115, 0.0245, 0.0595]) _.push(C(0.0023, V - 0.0035, V + 0.0035, I + 0.0012, -0.0116, r, 8, v));
  _.push(m0(0.0016, 0.0016, I + 0.0068, -0.0285, 0.024, a, 8, y));
  for (let V of [-0.06, -0.072]) _.push(m0(0.0019, 8e-4, -I + U - 2e-4, 0.011, V, c, 8, g));
  {
    let V = h0(
      [
        [0.0042, -0.0016],
        [0.0064, -0.0016],
        [0.0068, -0.0012],
        [0.0068, 6e-4],
        [0.0062, 0.0012],
        [0.0046, 0.0012],
        [0.0042, 4e-4],
      ],
      14,
      r,
      v,
    );
    (V.rotateY(-Math.PI / 2),
      V.translate(-(I - U) - 4e-4, 0.0035, 0.064),
      _.push(V),
      _.push(m0(0.0044, 6e-4, -(I - U) + 2e-4, 0.0035, -0.064, c, 10, g)));
  }
  let Z = [
    [-0.0078, 0.0333],
    [0.0078, 0.0333],
    [0.0106, 0.0402],
    [-0.0106, 0.0402],
  ];
  (M.push(Nn(Z, -0.096, 0.1003, 4e-4, n, { wear: 1, ao: 0.42 })),
    M.push(Nn(Z, 0.1008, 0.397, 4e-4, t, { wear: 1, ao: 0.42 })));
  let Q = b0(
    [
      [-0.0102, 0.0398],
      [0.0102, 0.0398],
      [0.0106, 0.0408],
      [0.008, 0.0435],
      [-0.008, 0.0435],
      [-0.0106, 0.0408],
    ],
    [0, 0, 3e-4, 5e-4, 5e-4, 3e-4],
    1,
  );
  {
    let V = Nn(Q, 0, 0.00478, 6e-4, n, { wear: 1, zone: 0.45 }),
      ne = Nn(Q, 0, 0.00478, 6e-4, t, { wear: 1, zone: 0.45 });
    for (let ye = 0; ye < 49; ye++) {
      let Te = -0.0945 + ye * 0.01001;
      M.push((Te < 0.1 ? V : ne).clone().translate(0, 0, -Te));
    }
  }
  let W = b0(
    [
      [-0.1, -0.0203],
      [0.099, -0.0203],
      [0.101, -0.03],
      [0.098, -0.088],
      [0.036, -0.082],
      [0.031, -0.058],
      [-0.03, -0.058],
      [-0.04, -0.066],
      [-0.078, -0.055],
      [-0.1, -0.044],
    ],
    [8e-4, 8e-4, 0.004, 0.003, 0.003, 0.004, 0.004, 0.004, 0.006, 0.003],
    2,
  );
  M.push(Q0(W, -(L - U + 1e-4), L - U + 1e-4, 5e-4, e, m));
  for (let V of [-1, 1]) {
    let ne = [k(0.0405, -0.077, 0.0945, -0.0265, 0.003), $z(-0.048, -0.036, 0.0074, 14)],
      ye = Q0(W, L - U, L, 45e-5, e, { ...x, holes: ne });
    (V < 0 && (ye.scale(-1, 1, 1), Zz(ye)), M.push(ye));
  }
  (M.push(Mt(0.0372, 0.0095, 0.0665, 0.0022, 0, -0.0838, 0.0668, e, { wear: 0.82, zone: 1 }, [-0.095, 0, 0])),
    M.push(Mt(0.0348, 0.05, 0.0044, 0.001, 0, -0.053, 0.099, e, p)));
  for (let V = 0; V < 7; V++)
    M.push(Mt(0.024, 0.003, 0.0016, 6e-4, 0, -0.0345 - V * 0.006, 0.1012 - V * 3e-4, e, { wear: 1.4 }));
  M.push(Mt(0.0348, 0.038, 0.0044, 0.001, 0, -0.048, 0.0345, e, p));
  for (let [V, ne] of [
    [0.087, -0.029],
    [-0.086, -0.031],
  ])
    (_.push(m0(0.0036, 0.0336, 0, ne, V, a, 12, y)),
      _.push(m0(0.005, 0.0016, L + 0.0012, ne, V, r, 14, v)),
      _.push(m0(0.0011, 0.001, -L - 8e-4, ne, V, c, 8, g)));
  (_.push(m0(0.0021, 0.0334, 0, -0.04, 0.012, a, 10, y)), _.push(m0(0.0021, 0.0334, 0, -0.032, 0.032, a, 10, y)));
  for (let V of [-1, 1])
    (_.push(m0(0.0062, 0.003, V * (L + 2e-4), -0.036, -0.048, r, 16, v)),
      _.push(Mt(0.0036, 0.0058, 0.022, 0.0014, V * (L + 0.0026), -0.036, -0.037, r, { wear: 1.2 }, [0.5, 0, 0])),
      _.push(m0(0.0016, 0.001, V * (L + 0.002), -0.036, -0.048, a, 8, y)));
  _.push(
    Q0(
      b0(
        [
          [0.0155, -0.019],
          [0.0285, -0.019],
          [0.029, -0.033],
          [0.025, -0.0415],
          [0.019, -0.0415],
          [0.015, -0.033],
        ],
        0.0015,
        1,
      ),
      -L - 0.0032,
      -L + 2e-4,
      9e-4,
      r,
      v,
    ),
  );
  for (let V = 0; V < 4; V++)
    _.push(Mt(0.0012, 0.0016, 0.0105, 5e-4, -L - 0.0036, -0.0215 - V * 0.0036, 0.022, r, { wear: 1.3 }));
  (_.push(m0(0.0015, 0.034, 0, -0.0375, 0.022, a, 8, y)),
    _.push(m0(0.0054, 0.0044, L + 0.0014, -0.042, 0.016, r, 14, { wear: 1.2 })));
  for (let V = 0; V < 3; V++)
    _.push(Mt(6e-4, 0.0076 - Math.abs(V - 1) * 0.0018, 0.001, 2e-4, L + 0.0037, -0.042, 0.0138 + V * 0.0022, r, E));
  (M.push(
    Q0(
      b0(
        [
          [0.004, -0.0325],
          [0.029, -0.0335],
          [0.029, -0.053],
          [0.004, -0.053],
          [0.004, -0.05],
          [0.0245, -0.05],
          [0.0245, -0.0365],
          [0.004, -0.036],
        ],
        8e-4,
        1,
      ),
      L - 4e-4,
      L + 0.003,
      0.001,
      e,
      p,
    ),
  ),
    M.push(
      Q0(
        b0(
          [
            [0.033, -0.056],
            [0.033, -0.093],
            [0.024, -0.1005],
            [-0.031, -0.1005],
            [-0.041, -0.09],
            [-0.041, -0.06],
          ],
          0.003,
          2,
        ),
        -0.007,
        0.007,
        0.0014,
        e,
        {
          ...p,
          bs: 2,
          holes: [
            b0(
              [
                [0.029, -0.059],
                [0.029, -0.0915],
                [0.0225, -0.0968],
                [-0.0295, -0.0968],
                [-0.0372, -0.0885],
                [-0.0372, -0.061],
              ],
              0.004,
              3,
            ),
          ],
        },
      ),
    ),
    _.push(
      Q0(
        b0(
          [
            [-0.006, -0.057],
            [0.004, -0.057],
            [0.003, -0.069],
            [0.0065, -0.079],
            [0.01, -0.086],
            [0.0065, -0.088],
            [0.001, -0.081],
            [-0.004, -0.07],
          ],
          [0, 0, 0.004, 0.006, 8e-4, 8e-4, 0.006, 0.004],
          2,
        ),
        -0.0031,
        0.0031,
        0.0011,
        r,
        { wear: 0.6, bs: 2 },
      ),
    ));
  let J = b0(
    [
      [-0.038, -0.05],
      [-0.045, -0.074],
      [-0.049, -0.086],
      [-0.049, -0.1],
      [-0.054, -0.112],
      [-0.057, -0.13],
      [-0.064, -0.158],
      [-0.11, -0.152],
      [-0.102, -0.112],
      [-0.096, -0.082],
      [-0.095, -0.064],
      [-0.103, -0.046],
      [-0.08, -0.044],
    ],
    [0.002, 0.006, 0.004, 0.004, 0.006, 0.008, 0.003, 0.004, 0.02, 0.02, 0.006, 0.003, 0.004],
    2,
  );
  T.push(Q0(J, -0.0142, 0.0142, 0.005, u, { ...b, bs: 3 }));
  {
    let V = b0(
      [
        [-0.0565, -0.085],
        [-0.061, -0.109],
        [-0.068, -0.149],
        [-0.101, -0.145],
        [-0.095, -0.112],
        [-0.09, -0.085],
      ],
      0.004,
      2,
    );
    for (let ne of [-1, 1])
      T.push(Q0(V, ne > 0 ? 0.0138 : -0.0146, ne > 0 ? 0.0146 : -0.0138, 4e-4, u, { wear: 0.8, zone: 1 }));
  }
  for (let V = 0; V < 7; V++) {
    let ne = -0.084 - V * 0.0098,
      ye = -0.0527 + (ne + 0.084) * 0.21;
    T.push(Mt(0.015, 0.0034, 0.003, 0.0012, 0, ne, ye, u, b, [-0.21, 0, 0]));
  }
  for (let V = 0; V < 7; V++) {
    let ne = -0.078 - V * 0.01,
      ye = -0.0962 + (ne + 0.078) * 0.16;
    T.push(Mt(0.016, 0.004, 0.0034, 0.0014, 0, ne, ye, u, b, [-0.16, 0, 0]));
  }
  (T.push(Mt(0.03, 0.0056, 0.049, 0.002, 0, -0.1568, -0.087, u, b, [0.13, 0, 0])),
    _.push(m0(0.0028, 0.0296, 0, -0.15, -0.085, a, 8, y)));
  let G = wn.handguardR,
    te = 0.00885,
    oe = 0.0028,
    ee = 0.101,
    le = 0.398,
    xe = b0(
      [
        [ee, -te],
        [le, -te],
        [le, te],
        [ee, te],
      ],
      0.001,
      1,
    );
  for (let V = 0; V < 8; V++) {
    let ne = [];
    if (V === 0 || V === 4 || V === 6) for (let Re = 0; Re < 7; Re++) ne.push(c5(0.13 + Re * 0.04, 0, 0.032, 0.007, 4));
    else if (V !== 2)
      for (let Re = 0; Re < 10; Re++) {
        let Ue = 0.124 + Re * 0.027;
        (V === 3 && Ue > 0.3) || ne.push(c5(Ue, 0, 0.013, 0.0052, 3));
      }
    let ye = Q0(xe, G - oe, G, 8e-4, t, { ...p, holes: ne });
    (ye.rotateZ((V * Math.PI) / 4), M.push(ye));
    let Te = ((V + 0.5) * Math.PI) / 4;
    M.push(C(0.003, ee, le, Math.cos(Te) * 0.0197, Math.sin(Te) * 0.0197, t, 8, { wear: 1.2 }));
  }
  (M.push(
    Nn(
      b0(
        [
          [-0.0088, 0.02],
          [0.0088, 0.02],
          [0.0106, 0.029],
          [0.0082, 0.0336],
          [-0.0082, 0.0336],
          [-0.0106, 0.029],
        ],
        8e-4,
        1,
      ),
      0.1012,
      0.3978,
      0.001,
      t,
      p,
    ),
  ),
    M.push(
      h0(
        [
          [0.016, 0.096],
          [0.0236, 0.096],
          [0.0243, 0.0967],
          [0.0243, 0.101],
          [0.0236, 0.1016],
          [0.0236, 0.1062],
          [0.0228, 0.1075],
          [0.016, 0.1075],
        ],
        16,
        t,
        { wear: 1.3 },
      ),
    ));
  for (let V of [-1, 1]) {
    M.push(Mt(0.005, 0.015, 0.03, 0.0014, V * 0.0222, -0.003, 0.119, t, p));
    for (let ne of [0.112, 0.126])
      (_.push(m0(0.0027, 0.0016, V * 0.0252, -0.003, ne, a, 6, y)),
        _.push(m0(0.0012, 6e-4, V * 0.026, -0.003, ne, c, 6, g)));
    M.push(Mt(0.003, 0.006, 0.008, 0.001, V * 0.015, -0.019, 0.1, t, p));
  }
  M.push(
    h0(
      [
        [0.018, 0.3985],
        [0.0222, 0.3985],
        [0.0226, 0.399],
        [0.0226, 0.4004],
        [0.022, 0.4012],
        [0.018, 0.4012],
        [0.018, 0.3985],
      ],
      8,
      t,
      { wear: 1.4 },
    ),
  );
  for (let V of [0.115, 0.215, 0.3, 0.385])
    for (let ne of [-1, 1])
      (_.push(A(0.0019, 0.0012, ne * 0.0098, 0.0314, V, a, 6, y)),
        _.push(A(9e-4, 4e-4, ne * 0.0098, 0.0321, V, c, 6, g)));
  {
    let V = Q.map((Re) => [Re[0], Re[1] - 0.016]),
      ne = Z.map((Re) => [Re[0], Re[1] - 0.0128]),
      ye = [Nn(ne, 0.318, 0.396, 4e-4, t, p)];
    for (let Re = 0; Re < 8; Re++) {
      let Ue = 0.319 + Re * 0.01001;
      ye.push(Nn(V, Ue, Ue + 0.00478, 6e-4, t, { wear: 1.3 }));
    }
    for (let Re of ye) (Re.rotateZ(Math.PI / 4), M.push(Re));
    let Te = [Nn(ne, 0.35, 0.392, 4e-4, t, p)];
    for (let Re = 0; Re < 4; Re++) {
      let Ue = 0.352 + Re * 0.01001;
      Te.push(Nn(V, Ue, Ue + 0.00478, 6e-4, t, { wear: 1.3 }));
    }
    for (let Re of Te) (Re.rotateZ(Math.PI), M.push(Re));
  }
  (T.push(
    Q0(
      b0(
        [
          [0.35, -0.026],
          [0.392, -0.026],
          [0.388, -0.036],
          [0.372, -0.05],
          [0.362, -0.05],
          [0.354, -0.036],
        ],
        0.003,
        2,
      ),
      -0.011,
      0.011,
      0.0032,
      u,
      { ...b, bs: 2, zone: 0.6 },
    ),
  ),
    T.push(
      Q0(
        b0(
          [
            [0.2395, -0.0215],
            [0.2725, -0.0215],
            [0.2725, -0.03],
            [0.27, -0.092],
            [0.2665, -0.0965],
            [0.2455, -0.0975],
            [0.242, -0.093],
            [0.2395, -0.03],
          ],
          0.0025,
          2,
        ),
        -0.014,
        0.014,
        0.0045,
        u,
        { ...b, bs: 3, zone: 0.7 },
      ),
    ));
  for (let V = 0; V < 6; V++) T.push(Mt(0.0288, 0.0024, 0.0312, 0.001, 0, -0.04 - V * 0.0085, 0.256 - V * 3e-4, u, b));
  (T.push(Mt(0.03, 0.005, 0.04, 0.0016, 0, -0.024, 0.256, u, b)),
    _.push(m0(0.003, 0.031, 0, -0.025, 0.256, a, 8, y)),
    _.push(
      h0(
        [
          [0.0115, 0.095],
          [0.0115, 0.15],
          [0.0095, 0.153],
          [0.0095, 0.285],
          [0.009, 0.288],
          [0.009, 0.322],
          [0.0086, 0.326],
          [0.0086, 0.435],
          [0.0092, 0.437],
          [0.0092, 0.453],
          [0.0075, 0.455],
          [0.0075, 0.461],
        ],
        20,
        r,
        v,
      ),
    ),
    _.push(
      h0(
        [
          [0.0092, 0.286],
          [0.0135, 0.286],
          [0.0142, 0.2875],
          [0.0142, 0.3165],
          [0.0135, 0.318],
          [0.0092, 0.318],
        ],
        16,
        r,
        v,
      ),
    ),
    _.push(Mt(0.014, 0.009, 0.03, 0.002, 0, 0.0145, 0.302, r, v)),
    _.push(C(0.0026, 0.1, 0.3, 0, 0.0172, l, 8, { bare: 0.8, wear: 0.4 })),
    _.push(m0(0.002, 0.0145, 0, 0.012, 0.308, a, 6, y)));
  for (let V of [0.2925, 0.3115]) _.push(A(0.0017, 0.001, 0, -0.0143, V, c, 6, g));
  (_.push(
    h0(
      [
        [0.0075, 0.459],
        [0.0104, 0.459],
        [0.0112, 0.4598],
        [0.0112, 0.4628],
        [0.0104, 0.4636],
        [0.0104, 0.4644],
        [0.011, 0.465],
        [0.0116, 0.4656],
        [0.0116, 0.477],
        [0.011, 0.478],
        [0.0052, 0.478],
      ],
      20,
      r,
      { wear: 1.1, zone: 0.6 },
    ),
  ),
    _.push(
      h0(
        [
          [0.0052, 0.477],
          [0.0052, 0.517],
        ],
        12,
        c,
        g,
      ),
    ));
  for (let V of [0.4865, 0.4965, 0.5065])
    _.push(
      h0(
        [
          [0.0052, V - 0.0019],
          [0.011, V - 0.0019],
          [0.0116, V - 0.0012],
          [0.0116, V + 0.0012],
          [0.011, V + 0.0019],
          [0.0052, V + 0.0019],
        ],
        20,
        r,
        { wear: 1.1, zone: 0.9 },
      ),
    );
  (_.push(
    h0(
      [
        [0.0052, 0.5145],
        [0.011, 0.5145],
        [0.0116, 0.5155],
        [0.0116, 0.527],
        [0.0102, 0.5305],
        [0.0062, 0.5305],
        [0.0048, 0.5285],
      ],
      20,
      r,
      { wear: 1.1, zone: 0.9 },
    ),
  ),
    _.push(
      h0(
        [
          [0.0048, 0.5285],
          [0.0036, 0.526],
          [0.0036, 0.495],
        ],
        14,
        c,
        g,
      ),
    ));
  for (let V of [-1, 1]) _.push(Mt(0.0125, 0.0042, 0.042, 0.0012, 0, V * 0.0096, 0.496, r, { wear: 1.1, zone: 0.9 }));
  for (let V = 0; V < 3; V++) _.push(m0(0.0016, 0.0236, 0, 0, 0.4675 + V * 0.0035, c, 6, g));
  M.push(
    h0(
      [
        [0, -0.292],
        [0.0138, -0.292],
        [0.0146, -0.291],
        [0.0146, -0.1],
      ],
      20,
      o,
      p,
    ),
  );
  {
    let V = [[0.0146, -0.122]];
    for (let ne = 0; ne < 1; ne++)
      V.push([0.0183, -0.122], [0.019, -0.1212], [0.019, -0.112], [0.0183, -0.111], [0.0146, -0.111]);
    _.push(h0(V, 12, r, { wear: 1.4, crease: 20 }));
    for (let ne = 0; ne < 6; ne++) {
      let ye = (ne * Math.PI) / 3 + 0.3;
      _.push(
        Mt(0.004, 0.0022, 0.005, 4e-4, Math.cos(ye) * 0.0186, Math.sin(ye) * 0.0186, -0.1192, c, g, [
          0,
          0,
          ye + Math.PI / 2,
        ]),
      );
    }
  }
  {
    let V = [
        [-0.0163, -0.024],
        [0.0163, -0.024],
        [0.018, -0.018],
        [0.018, 0.018],
        [0.0138, 0.024],
        [-0.0138, 0.024],
        [-0.018, 0.018],
        [-0.018, 0.006],
        [-0.031, 0.004],
        [-0.0344, -0.002],
        [-0.0344, -0.014],
        [-0.0292, -0.02],
        [-0.018, -0.02],
      ],
      ne = [
        [-0.0215, -0.014],
        [-0.0215, -0.002],
        [-0.0284, -5e-4],
        [-0.031, -0.004],
        [-0.031, -0.012],
        [-0.0275, -0.016],
      ];
    _.push(Nn(b0(V, 0.0015, 1), -0.1095, -0.1045, 8e-4, r, { ...v, holes: [b0(ne, 0.0012, 1)] }));
  }
  (z.push(Mt(0.003, 8e-4, 0.015, 3e-4, 0.0062, 0.0182, -0.115, [0.5, 0.36, 0.03], E, [0, 0, -0.33])),
    z.push(Mt(0.0022, 6e-4, 0.0022, 2e-4, 0, -0.0146, 0.2925, [0.42, 0.05, 0.03], E)));
  let j = 0.0163;
  T.push(
    Q0(
      b0(
        [
          [-0.146, 0.024],
          [-0.3, 0.024],
          [-0.331, 0.014],
          [-0.334, -0.086],
          [-0.318, -0.101],
          [-0.29, -0.096],
          [-0.232, -0.04],
          [-0.146, -0.024],
        ],
        [0.004, 0.02, 0.006, 0.006, 0.006, 0.02, 0.03, 0.006],
        3,
      ),
      -j,
      j,
      0.0042,
      u,
      {
        ...b,
        bs: 3,
        holes: [
          b0(
            [
              [-0.262, -0.036],
              [-0.306, -0.036],
              [-0.306, -0.074],
              [-0.292, -0.074],
            ],
            0.005,
            2,
          ),
          c5(0.004, -0.3185, 0.022, 0.0055, 3).map((V) => [V[1], V[0]]),
        ],
      },
    ),
  );
  for (let V of [-1, 1])
    (T.push(
      Q0(
        b0(
          [
            [-0.156, 0.017],
            [-0.25, 0.017],
            [-0.25, -0.022],
            [-0.228, -0.026],
            [-0.156, -0.016],
          ],
          0.004,
          2,
        ),
        V > 0 ? j - 3e-4 : -j - 6e-4,
        V > 0 ? j + 6e-4 : -j + 3e-4,
        5e-4,
        u,
        { wear: 0.8, zone: 0.55 },
      ),
    ),
      _.push(m0(0.0064, 0.002, V * (j + 2e-4), -0.06, -0.318, r, 14, { wear: 1.3 })),
      _.push(m0(0.0044, 0.001, V * (j + 0.001), -0.06, -0.318, c, 12, g)));
  T.push(
    Eu(
      [
        kn($a(0.012, 0.0215, 0.033, 0.005, 0.001, 3), -0.158, { sy: 0.25, cy: 0.0215 }),
        kn($a(0.0132, 0.0215, 0.0352, 0.0058, 0.001, 3), -0.166, { sy: 0.7, cy: 0.0215 }),
        kn($a(0.0138, 0.0215, 0.0372, 0.0062, 0.001, 3), -0.184),
        kn($a(0.0142, 0.0215, 0.038, 0.0064, 0.001, 3), -0.288),
        kn($a(0.0138, 0.0215, 0.0372, 0.0062, 0.001, 3), -0.298, { sy: 0.7, cy: 0.0215 }),
        kn($a(0.0128, 0.0215, 0.034, 0.005, 0.001, 3), -0.304, { sy: 0.25, cy: 0.0215 }),
      ],
      u,
      b,
    ),
  );
  for (let V of [-0.196, -0.268]) _.push(m0(0.0028, 0.029, 0, 0.0295, V, a, 8, y));
  (T.push(Mt(0.0105, 0.011, 0.04, 0.003, 0, -0.033, -0.19, u, b, [0.2, 0, 0])),
    _.push(m0(0.0022, 0.02, 0, -0.029, -0.174, a, 8, y)),
    z.push(Mt(0.0322, 0.12, 0.011, 0.0042, 0, -0.04, -0.3395, f, E)));
  for (let V = 0; V < 9; V++) z.push(Mt(0.027, 0.004, 0.003, 0.001, 0, 0.004 - V * 0.011, -0.3455, f, E));
  let O = wn.sightY,
    q = wn.window;
  (M.push(
    Nn(
      b0(
        [
          [-0.015, 0.0436],
          [0.015, 0.0436],
          [0.015, 0.05],
          [0.0176, 0.053],
          [-0.0176, 0.053],
          [-0.015, 0.05],
        ],
        8e-4,
        1,
      ),
      0.001,
      0.041,
      0.001,
      i,
      p,
    ),
  ),
    M.push(Mt(0.0044, 0.0086, 0.034, 0.001, -0.0164, 0.045, 0.021, i, p)));
  for (let V of [0.009, 0.033])
    (_.push(m0(0.004, 0.004, -0.0204, 0.045, V, r, 6, { wear: 1.3 })),
      _.push(m0(0.0019, 0.0012, -0.0228, 0.045, V, a, 8, y)),
      _.push(m0(0.003, 0.002, 0.016, 0.045, V, a, 10, y)));
  let ue = b0(
    [
      [-0.0192, 0.0525],
      [0.0192, 0.0525],
      [0.0192, 0.0788],
      [0.0138, 0.0842],
      [-0.0138, 0.0842],
      [-0.0192, 0.0788],
    ],
    [0.001, 0.001, 0.0022, 0.0022, 0.0022, 0.0022],
    2,
  );
  (M.push(Nn(ue, 0.008, 0.034, 0.0012, i, { ...p, bs: 2, holes: [q] })),
    M.push(Mt(0.042, 0.0052, 0.03, 0.0012, 0, 0.0546, 0.021, i, p)),
    z.push(
      Nn(
        q.map((V) => [V[0] * 1.004, (V[1] - O) * 1.004 + O]),
        0.0078,
        0.0342,
        0,
        h,
        { wear: 0, holes: [q.map((V) => [V[0] * 0.982, (V[1] - O) * 0.982 + O])] },
      ),
    ));
  let de = [
    [-0.0204, 0.06],
    [-0.0204, 0.0792],
    [-0.0143, 0.0854],
    [0.0143, 0.0854],
    [0.0204, 0.0792],
    [0.0204, 0.06],
    [0.0193, 0.06],
    [0.0193, 0.0788],
    [0.0138, 0.0843],
    [-0.0138, 0.0843],
    [-0.0193, 0.0788],
    [-0.0193, 0.06],
  ];
  M.push(Nn(de, 0.0285, 0.0385, 3e-4, i, { wear: 1.3 }));
  {
    let V = h0(
      [
        [0, -0.0058],
        [0.005, -0.0058],
        [0.0057, -0.0052],
        [0.0057, -0.003],
        [0.0052, -0.0026],
        [0.0052, -0.0018],
        [0.0057, -0.0014],
        [0.0057, 0.0034],
        [0.005, 0.0042],
        [0, 0.0042],
      ],
      16,
      r,
      { wear: 1.3 },
    );
    (V.rotateY(Math.PI / 2),
      V.translate(0.0222, 0.0625, -0.021),
      _.push(V),
      _.push(Mt(6e-4, 0.0012, 0.0074, 2e-4, 0.0281, 0.0625, 0.021, c, g)));
  }
  for (let V of [0.0165, 0.0245]) z.push(Mt(0.0022, 0.0055, 0.0055, 0.001, -0.0197, 0.064, V, f, E));
  for (let V of [0.012, 0.03]) for (let ne of [-1, 1]) _.push(m0(0.0016, 0.0012, ne * 0.0212, 0.0546, V, a, 6, y));
  z.push(Mt(0.009, 0.0026, 0.006, 6e-4, 0, 0.058, 0.0115, h, E));
  for (let V of [0.0128, -0.0128]) {
    let ne = h0(
      [
        [0, -6e-4],
        [0.0019, -6e-4],
        [0.0022, -2e-4],
        [0.0022, 7e-4],
        [0, 7e-4],
      ],
      10,
      a,
      { ...y, ox: V, oy: 0.0546 },
    );
    (ne.translate(0, 0, -0.006), _.push(ne));
  }
  (_.push(A(0.003, 0.0022, 0.009, 0.0846, 0.014, a, 12, y)),
    z.push(Mt(0.0044, 3e-4, 9e-4, 1e-4, 0.009, 0.0858, 0.014, h, E)),
    z.push(Mt(0.016, 5e-4, 0.01, 1e-4, -0.003, 0.08435, 0.025, [0.012, 0.016, 0.03], E)));
  {
    let V = h0(
      [
        [0, -0.0012],
        [0.0034, -0.0012],
        [0.004, -6e-4],
        [0.004, 0.0026],
        [0.0034, 0.0032],
        [0, 0.0032],
      ],
      12,
      r,
      { wear: 1.3 },
    );
    (V.rotateY(-Math.PI / 2),
      V.translate(0.0196, 0.0755, -0.0125),
      _.push(V),
      _.push(Mt(5e-4, 0.001, 0.0052, 2e-4, 0.0228, 0.0755, 0.0125, c, g)));
  }
  z.push(Nn(q, 0.0304, 0.0318, 0, h, { wear: 0, holes: [q.map((V) => [V[0] * 0.955, (V[1] - O) * 0.955 + O])] }));
  for (let [V, ne] of [
    [-0.03, 1],
    [0.372, -1],
  ]) {
    (_.push(
      Nn(
        b0(
          [
            [-0.0106, 0.0437],
            [0.0106, 0.0437],
            [0.0112, 0.0462],
            [0.009, 0.0508],
            [-0.009, 0.0508],
            [-0.0112, 0.0462],
          ],
          8e-4,
          1,
        ),
        V - 0.015,
        V + 0.015,
        8e-4,
        r,
        v,
      ),
    ),
      _.push(
        Q0(
          b0(
            [
              [V - ne * 0.0165, 0.0506],
              [V + ne * 0.0215, 0.0506],
              [V + ne * 0.0215, 0.053],
              [V + ne * 0.018, 0.0549],
              [V - ne * 0.01, 0.0549],
              [V - ne * 0.0165, 0.0532],
            ],
            8e-4,
            1,
          ),
          -0.006,
          0.006,
          9e-4,
          r,
          { wear: 1.1 },
        ),
      ));
    for (let ye of [-1, 1]) _.push(Mt(0.0022, 0.0034, 0.02, 8e-4, ye * 0.0071, 0.0524, V + ne * 0.009, r, v));
    (_.push(m0(0.0029, 0.0236, 0, 0.052, V - ne * 0.0125, r, 10, { wear: 1.2 })),
      _.push(Mt(0.004, 0.006, 0.006, 0.001, ne * 0.0128, 0.0472, V, r, v)),
      _.push(m0(0.004, 0.0044, -0.0128, 0.0472, V + 0.006, a, 6, y)),
      _.push(m0(0.0016, 0.0014, 0.0122, 0.0478, V - 0.007, a, 8, y)));
  }
  {
    let V = h0(
      [
        [0.0016, -0.0012],
        [0.0034, -0.0012],
        [0.0038, -8e-4],
        [0.0038, 8e-4],
        [0.0034, 0.0012],
        [0.0016, 0.0012],
        [0.0016, -0.0012],
      ],
      12,
      r,
      v,
    );
    (V.rotateX(Math.PI / 2), V.translate(0, 0.0553, 0.016), _.push(V));
  }
  _.push(m0(0.0048, 0.005, 0.015, 0.049, -0.036, r, 12, { wear: 1.4 }));
  for (let V = 0; V < 6; V++)
    _.push(
      Mt(
        0.0044,
        0.001,
        0.001,
        3e-4,
        0.015,
        0.049 + Math.sin(V * 1.047) * 0.0046,
        -0.036 + Math.cos(V * 1.047) * 0.0046,
        r,
        v,
      ),
    );
  (M.push(Mt(0.016, 0.005, 0.02, 0.0014, 0, 0.0352, -0.0975, n, p)),
    _.push(A(0.003, 0.0012, 0, 0.038, -0.0985, a, 6, y)));
  let $ = -0.0267,
    se = 0.0267;
  (M.push(
    h0(
      [
        [0, 0.308],
        [0.0095, 0.308],
        [0.0108, 0.3095],
        [0.0108, 0.322],
        [0.0118, 0.323],
        [0.0118, 0.378],
        [0.0128, 0.38],
        [0.0142, 0.382],
        [0.0142, 0.404],
        [0.0136, 0.406],
        [0.0142, 0.408],
        [0.0142, 0.412],
        [0.0128, 0.4135],
        [0.0118, 0.4135],
        [0.0112, 0.409],
      ],
      18,
      s,
      { wear: 1.2, ox: $, oy: se },
    ),
  ),
    z.push(
      h0(
        [
          [0.0112, 0.409],
          [0, 0.409],
        ],
        18,
        [0.1, 0.12, 0.14],
        { wear: 0, ox: $, oy: se },
      ),
    ));
  for (let V = 0; V < 5; V++)
    M.push(
      h0(
        [
          [0.0118, 0.33 + V * 0.008],
          [0.0124, 0.3305 + V * 0.008],
          [0.0124, 0.3335 + V * 0.008],
          [0.0118, 0.334 + V * 0.008],
        ],
        18,
        s,
        { wear: 1.4, ox: $, oy: se },
      ),
    );
  {
    let V = Mt(0.02, 0.008, 0.04, 0.0012, 0, 0.028, 0.352, s, p);
    (V.rotateZ(Math.PI / 4), M.push(V));
  }
  {
    let V = m0(0.004, 0.006, 0.0135, 0.028, 0.352, a, 6, y);
    (V.rotateZ(Math.PI / 4), _.push(V));
  }
  z.push(Mt(0.0185, 0.0065, 0.07, 0.0025, 0, 0.0468, 0.214, f, E));
  for (let V = 0; V < 6; V++) z.push(Mt(0.014, 0.0012, 0.004, 5e-4, 0, 0.0503, 0.192 + V * 0.009, f, E));
  z.push(
    vh(
      bn(
        [
          [$, se, -0.308],
          [$ - 0.001, se + 0.002, -0.296],
          [-0.0265, 0.0235, -0.284],
          [-0.0255, 0.0215, -0.272],
          [-0.0235, 0.027, -0.262],
          [-0.016, 0.04, -0.256],
          [-0.007, 0.0465, -0.252],
          [-0.002, 0.047, -0.247],
        ],
        0.0018,
        6,
      ),
      f,
      { keepN: !0, wear: 0 },
    ),
  );
  for (let V of [
    [-0.0262, 0.0228, 0.28],
    [-0.0242, 0.0255, 0.265],
  ]) {
    let ne = Mt(0.0065, 0.0026, 0.0035, 8e-4, 0, 0, 0, [0.04, 0.04, 0.04], E);
    (ne.rotateZ(Math.PI / 4), ne.translate(V[0], V[1], -V[2]), z.push(ne));
  }
  let fe = [9.5, 9.5, 9.9];
  w.push(
    h0(
      [
        [0, -0.058],
        [0.0108, -0.058],
        [0.0114, -0.057],
        [0.0114, -0.01],
        [0.0106, -0.008],
        [0.0106, -0.002],
        [0.0114, 0],
        [0.0114, 0.046],
        [0.0098, 0.048],
        [0.0098, 0.056],
        [0.0058, 0.056],
        [0.0058, 0.06],
        [0, 0.06],
      ],
      16,
      fe,
      { bare: 1, wear: 0.5, oy: 0.001 },
    ),
  );
  for (let V = 0; V < 6; V++)
    w.push(Mt(0.0014, 0.008, 0.0026, 5e-4, 0.0112, 0.001, 0.008 + V * 0.0062, [2.2, 2.2, 2.3], { bare: 0.6, wear: 0 }));
  w.push(Mt(0.01, 0.0054, 0.014, 0.0015, -0.0142, 0.007, 0.078, r, v));
  {
    let V = h0(
      [
        [0, -0.0078],
        [0.0042, -0.0078],
        [0.0056, -0.0066],
        [0.0056, -0.0046],
        [0.005, -0.004],
        [0.005, -0.0026],
        [0.0056, -0.002],
        [0.0056, 0],
        [0.005, 6e-4],
        [0.005, 0.002],
        [0.0056, 0.0026],
        [0.0056, 0.0062],
        [0.0046, 0.0078],
        [0, 0.0078],
      ],
      14,
      r,
      { wear: 1.5, zone: 1 },
    );
    (V.rotateY(Math.PI / 2), V.translate(-0.0267, 0.007, -0.078), w.push(V));
  }
  let me = (V) => 1.5 * Math.pow(Math.max(0, V - 0.07), 2),
    ge = (V) => 3 * Math.max(0, V - 0.07),
    ce = [1, 1, 1],
    P = [],
    D = 0.212,
    B = 12,
    X = { wear: 0.8, zone: 0.25 };
  for (let V = 0; V <= B; V++) {
    let ne = -0.004 + ((D + 0.004) * V) / B;
    P.push([me(ne) + 0.0298, -ne]);
  }
  for (let V = B; V >= 0; V--) {
    let ne = -0.004 + ((D + 0.004) * V) / B;
    P.push([me(ne) - 0.0298, -ne]);
  }
  S.push(Q0(P, -0.0113, 0.0113, 0.0022, ce, { ...X, bs: 2, crease: 40 }));
  for (let V = 0; V < 8; V++) {
    let ne = 0.082 + V * 0.0155;
    S.push(Mt(0.0244, 0.0056, 0.05, 0.0018, 0, -ne, me(ne), ce, X, [Math.atan(ge(ne)), 0, 0]));
  }
  for (let V = 0; V < 10; V++) {
    let ne = 0.078 + V * 0.013;
    S.push(Mt(0.012, 0.011, 0.004, 0.0012, 0, -ne, me(ne) + 0.0302, ce, X, [Math.atan(ge(ne)), 0, 0]));
  }
  (S.push(
    Mt(0.027, 0.009, 0.068, 0.003, 0, -D - 0.003, me(D) + 0.001, ce, { wear: 1, zone: 0.6 }, [Math.atan(ge(D)), 0, 0]),
  ),
    S.push(Mt(0.01, 0.004, 0.012, 0.001, 0, -D - 0.008, me(D) - 0.01, [0.6, 0.6, 0.6], b, [Math.atan(ge(D)), 0, 0])),
    S.push(Mt(0.003, 0.006, 0.04, 0.001, -0.0085, 0.0045, 0.004, ce, X)),
    S.push(Mt(0.003, 0.006, 0.04, 0.001, 0.0085, 0.0045, 0.004, ce, X)));
  let re = [1.25, 0.72, 0.5];
  (R.push(
    h0(
      [
        [0, -0.02],
        [0.004, -0.02],
        [0.0047, -0.019],
        [0.0047, 0.01],
        [0.0034, 0.014],
        [0.0034, 0.018],
      ],
      12,
      [1, 1, 1],
      { wear: 0, ox: 0.002, oy: 0.0062 },
    ),
  ),
    R.push(
      h0(
        [
          [0.003, 0.018],
          [0.0029, 0.024],
          [0.0022, 0.03],
          [0.001, 0.0345],
          [0, 0.0352],
        ],
        12,
        re,
        { wear: 0, ox: 0.002, oy: 0.0062 },
      ),
    ),
    R.push(
      h0(
        [
          [0, -0.02],
          [0.004, -0.02],
          [0.0047, -0.019],
          [0.0047, 0.01],
        ],
        10,
        [0.8, 0.8, 0.8],
        { wear: 0, ox: -0.003, oy: 5e-4 },
      ),
    ));
  let Y = { ano: Fs(M), gun: Fs(_), poly: Fs(T), plain: Fs(z), bolt: Fs(w), mag: Fs(S), round: Fs(R) },
    he = (V, ne, ye, Te) =>
      Te === "poly" || Te === "plain" || Te === "round" || Te === "mag"
        ? 0
        : Math.max(
            Zl(V, ne, ye, -0.03, 0.03, -0.095, -0.074, 0.03, 0.104, 0.014),
            0.85 * Zl(V, ne, ye, 0.012, 0.03, -0.014, 0.016, -0.016, 0.066, 0.012),
            0.85 * Zl(V, ne, ye, -0.03, -0.012, 5e-4, 0.0135, -0.028, 0.092, 0.01),
            0.5 * Zl(V, ne, ye, -0.03, 0.03, -0.026, -0.016, -0.1, 0.1, 0.004),
          );
  sy(
    Object.keys(Y).map((V) => ({ key: V, g: Y[V], off: V === "mag" || V === "round" ? wn.magPos : null })),
    he,
  );
  for (let V in Y) Y[V].computeBoundingSphere();
  return Y;
}
function Zz(n) {
  let e = n.attributes.position.array,
    t = n.attributes.normal.array,
    i = n.attributes.color.array,
    s = n.attributes.aSurf.array,
    o = (r, a, l, c) => {
      for (let u = 0; u < c; u++) {
        let f = r[a * c + u];
        ((r[a * c + u] = r[l * c + u]), (r[l * c + u] = f));
      }
    };
  for (let r = 0; r < e.length / 3; r += 3)
    (o(e, r + 1, r + 2, 3), o(t, r + 1, r + 2, 3), o(i, r + 1, r + 2, 3), o(s, r + 1, r + 2, 4));
}
var Tu = (n) => (n.index ? n.index.count : n.attributes.position.count) / 3;
var RE = St,
  _1 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n),
  Ot = (n) => ((n = _1(n)), n * n * n * (n * (6 * n - 15) + 10)),
  CE = (n) => ((n = _1(n)), n * n),
  yh = (n) => ((n = _1(n)), 1 - (1 - n) * (1 - n));
var dn = (n, e, t) => _1((n - e) / (t - e)),
  oy = (n, e) => {
    n = _1(n);
    let t = n - 1;
    return 1 + (e + 1) * t * t * t + e * t * t;
  },
  pn = (n, e = 1) => ({ x: 0, v: 0, w: n, z: e });
function en(n, e, t, i = n.w, s = n.z) {
  let o = n.x - e,
    r = n.v;
  if (s >= 0.999) {
    let a = Math.exp(-i * t),
      l = r + i * o;
    ((n.x = e + (o + l * t) * a), (n.v = (r - i * l * t) * a));
  } else {
    let a = i * Math.sqrt(1 - s * s),
      l = Math.exp(-s * i * t),
      c = Math.cos(a * t),
      u = Math.sin(a * t),
      f = (r + s * i * o) / a;
    ((n.x = e + l * (o * c + f * u)), (n.v = l * (a * (f * c - o * u) - s * i * (o * c + f * u))));
  }
  return n.x;
}
var Xn = (n, e = 0) => {
    ((n.x = e), (n.v = 0));
  },
  AE = (n) => {
    let e = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return (e - Math.floor(e)) * 2 - 1;
  };
function sa(n, e = 0) {
  let t = Math.floor(n),
    i = n - t,
    s = i * i * i * (i * (6 * i - 15) + 10);
  return 2 * ((1 - s) * AE(t + e * 57.31) * i + s * AE(t + 1 + e * 57.31) * (i - 1));
}
var ry = (n, e) => e * Math.tanh(n / e),
  Au = (n, e, t, i = "XYZ") => new RE().setFromEuler(new _0(n, e, t, i));
function Ru(n, e, t, i) {
  let s = 0;
  for (; s < n.length - 2 && e > n[s + 1][0];) s++;
  let o = n[s],
    r = n[s + 1],
    a = Ot((e - o[0]) / Math.max(1e-4, r[0] - o[0]));
  (t.copy(o[1].p).lerp(r[1].p, a), i.copy(o[1].q).slerp(r[1].q, a));
}
var oa = { holster: 0.28, draw: 0.32 },
  bh = {
    rifle: {
      pivot: [0, -0.035, 0.3],
      ads: {
        pos: 0.22,
        rot: 0.05,
        w: 23,
        z: 0.75,
        arc: { p: [0.004, 0.011, 0.01], r: [0.02, -0.03, -0.03] },
        out: 0.03,
      },
      idle: { hz: 0.25, breathY: 5e-4, breathP: 9e-4, drift: 6e-4, driftR: 0.001, noise: 18e-5, noiseR: 4e-4 },
      walk: { y: 0.0034, x: 0.0034, z: 0.0016, pitch: 0.007, yaw: 0.01, roll: 0.015, lag: 0.04 },
      run: { y: 0.015, x: 0.011, z: 0.006, pitch: 0.028, yaw: 0.028, roll: 0.046, lag: 0.05 },
      crouch: 0.72,
      inertia: { z: 0.0042, x: 0.0034, pitch: 0.0085, roll: 0.01, lean: 0.006, tau: 0.13, spr: [15, 0.48] },
      sway: { lag: 0.058, max: 0.07, roll: 0.55, shift: 0.02, spr: [13.5, 0.64], adsRot: 0.1, adsPos: 0.5 },
      air: {
        jumpY: 0.26,
        jumpP: 0.95,
        fallY: 0.0019,
        fallP: 0.004,
        landY: 0.092,
        landP: 0.26,
        landR: 0.17,
        spr: [20.5, 0.56],
      },
      recoil: {
        back: 0.82,
        rise: 1.5,
        yaw: 0.95,
        roll: 1.7,
        up: 0.11,
        side: 0.09,
        first: 1.4,
        adsBack: 0.75,
        adsRot: 0.1,
        adsPos: 0.9,
        spr: { kZ: [44, 0.55], kP: [36, 0.5], kY: [30, 0.45], kR: [31, 0.42], kX: [40, 0.5], kU: [40, 0.5] },
      },
      sprint: { spr: [17, 1] },
      wall: { near: 0.42, far: 1.05, p: [-0.03, -0.035, 0.085], r: [0.34, 0.5, 0.16] },
      crouchDip: { y: 0.0075, pitch: 0.02, roll: 0.028, w: [16, 8] },
    },
    pistol: {
      pivot: [0, -0.085, 0.075],
      ads: {
        pos: 0.14,
        rot: 0.06,
        w: 29.5,
        z: 0.75,
        arc: { p: [0.003, 0.008, 0.012], r: [0.03, -0.02, -0.03] },
        out: 0.024,
      },
      idle: { hz: 0.25, breathY: 6e-4, breathP: 0.0011, drift: 7e-4, driftR: 0.0014, noise: 25e-5, noiseR: 7e-4 },
      walk: { y: 0.003, x: 0.0036, z: 0.0014, pitch: 0.009, yaw: 0.014, roll: 0.015, lag: 0.028 },
      run: { y: 0.012, x: 0.009, z: 0.005, pitch: 0.034, yaw: 0.03, roll: 0.04, lag: 0.034 },
      crouch: 0.72,
      inertia: { z: 0.0034, x: 0.0028, pitch: 0.011, roll: 0.012, lean: 0.0085, tau: 0.1, spr: [20, 0.5] },
      sway: { lag: 0.04, max: 0.085, roll: 0.45, shift: 0.012, spr: [19, 0.6], adsRot: 0.1, adsPos: 0.4 },
      air: {
        jumpY: 0.22,
        jumpP: 1.2,
        fallY: 0.0017,
        fallP: 0.005,
        landY: 0.078,
        landP: 0.34,
        landR: 0.2,
        spr: [23, 0.54],
      },
      recoil: {
        back: 0.55,
        rise: 6.4,
        yaw: 1.3,
        roll: 2.3,
        up: 0.2,
        side: 0.1,
        first: 1,
        adsBack: 0.8,
        adsRot: 0.42,
        adsPos: 0.8,
        spr: { kZ: [56, 0.55], kP: [50, 0.5], kY: [38, 0.48], kR: [38, 0.45], kX: [46, 0.5], kU: [46, 0.5] },
      },
      sprint: { spr: [20, 1] },
      wall: { near: 0.32, far: 0.8, p: [-0.02, -0.02, 0.13], r: [0.42, 0.3, 0.1] },
      crouchDip: { y: 0.0065, pitch: 0.03, roll: 0.026, w: [18, 9] },
    },
  },
  ft = {
    tac: 2.24,
    empty: 2.72,
    atMag: 0.36,
    magout: 0.4,
    clear: 0.52,
    away: 0.74,
    swap: 0.8,
    rise: 0.86,
    align: 1.1,
    insert: 1.15,
    short: 1.31,
    windup: 1.385,
    magin: 1.44,
    rebound: 1.5,
    regrip: 1.54,
    tugDown: 1.6,
    tugUp: 1.66,
    swapBack: 1.75,
    atHandle: 1.84,
    tacBack: 1.89,
    tacRelease: 1.905,
    tacBolt: 1.93,
    back: 1.96,
    release: 2.12,
    bolt: 2.155,
    shortBy: 0.009,
    backOff: 0.032,
    reboundBy: 0.008,
    tugBy: 0.005,
    partial: 0.32,
  },
  It = {
    tac: 1.5,
    empty: 1.9,
    release: 0.12,
    magout: 0.18,
    swap: 0.48,
    rise: 0.52,
    align: 0.84,
    insert: 0.9,
    fingers: 1.02,
    windup: 1.075,
    magin: 1.13,
    rebound: 1.19,
    swapBack: 1.3,
    regrip: 1.44,
    thumb: 1.53,
    slideRelease: 1.575,
    slide: 1.61,
    backOff: 0.026,
    reboundBy: 0.01,
  };
var xU = new _0(),
  vU = new RE();
var Us = K,
  ja = St,
  Cu = { upper: 0.3, fore: 0.27 },
  er = { right: [0.19, -0.24, 0.1], left: [-0.19, -0.24, 0.1] };
var Un = 20,
  Eh = ["thumb", "index", "middle", "ring", "little"],
  t0 = [
    {
      name: "thumb",
      base: [-0.0235, -0.01, -0.02],
      dir: [-0.3, -0.05, -0.95],
      up: [-0.72, 0.69, 0],
      len: [0.044, 0.033, 0.029],
      rad: [0.015, 0.0122, 0.0112, 0.0098],
      wide: 1.15,
    },
    {
      name: "index",
      base: [-0.0335, 0.0015, -0.096],
      yaw: 0.07,
      roll: -0.05,
      sgn: 1,
      len: [0.0405, 0.0235, 0.022],
      rad: [0.0102, 0.0093, 0.0085, 0.0076],
      wide: 1.12,
    },
    {
      name: "middle",
      base: [-0.011, 0.0035, -0.101],
      yaw: 0.01,
      roll: 0,
      sgn: 1,
      len: [0.044, 0.0262, 0.0238],
      rad: [0.0104, 0.0095, 0.0087, 0.0078],
      wide: 1.12,
    },
    {
      name: "ring",
      base: [0.0105, 0.002, -0.0965],
      yaw: -0.06,
      roll: 0.05,
      sgn: -1,
      len: [0.0412, 0.0245, 0.0223],
      rad: [0.0099, 0.009, 0.0082, 0.0073],
      wide: 1.12,
    },
    {
      name: "little",
      base: [0.0305, -0.0015, -0.0875],
      yaw: -0.14,
      roll: 0.12,
      sgn: -1,
      len: [0.0325, 0.0188, 0.02],
      rad: [0.0089, 0.0081, 0.0073, 0.0065],
      wide: 1.12,
    },
  ],
  jz = new Us(0.2, 0, 0.98).normalize(),
  kE = new Us(1, 0, 0),
  PE = new Us(0, 1, 0),
  Kz = new Us(0, 0, 1);
function Jz(n, e, t = new ja()) {
  let i = new Us(-n[0], -n[1], -n[2]).normalize(),
    s = new Us(e[0], e[1], e[2]).cross(i).normalize(),
    o = new Us().crossVectors(i, s);
  return t.setFromRotationMatrix(new Je().makeBasis(s, o, i));
}
t0[0].q0 = Jz(t0[0].dir, t0[0].up);
for (let n = 1; n < 5; n++) t0[n].qRoll = new ja().setFromAxisAngle(Kz, t0[n].roll);
for (let n of t0) n.total = n.len[0] + n.len[1] + n.len[2];
var l0 = {
    upperArm: 0,
    forearm: 1,
    twist1: 2,
    twist2: 3,
    hand: 4,
    digit: (n, e) => 5 + n * 3 + e,
    helper: (n, e) => 20 + n * 3 + e,
    count: 35,
  },
  T1 = ["upperArm", "forearm", "forearmTwist1", "forearmTwist2", "hand"];
for (let n of ["", "Helper"]) for (let e = 0; e < 5; e++) for (let t = 0; t < 3; t++) T1.push(Eh[e] + n + (t + 1));
var Qz = [
    [-0.25, 1.35],
    [-0.2, 1],
    [-0.35, 1.4],
    [-0.15, 1],
  ],
  eD = [
    [-0.45, 1.6],
    [0, 1.95],
    [-0.1, 1.45],
    [-0.3, 0.4],
  ],
  xs = { min: new Float32Array(Un), max: new Float32Array(Un) };
for (let n = 0; n < 5; n++)
  for (let e = 0; e < 4; e++) {
    let t = (n ? eD : Qz)[e];
    ((xs.min[n * 4 + e] = t[0]), (xs.max[n * 4 + e] = t[1]));
  }
function d0(n = {}, e = null) {
  let t = new Float32Array(Un);
  e && t.set(e);
  for (let i = 0; i < 5; i++) {
    let s = n[Eh[i]] || (i && n.fingers);
    if (s) for (let o = 0; o < 4; o++) t[i * 4 + o] = s[o] || 0;
  }
  return t;
}
function tn(n, e, t, i) {
  for (let s = 0; s < Un; s++) n[s] = e[s] + (t[s] - e[s]) * i;
  return n;
}
function ly(n) {
  let e = 0;
  for (let t = 0; t < Un; t++) {
    let i = xs.min[t],
      s = xs.max[t];
    n[t] < i ? ((e = Math.max(e, i - n[t])), (n[t] = i)) : n[t] > s && ((e = Math.max(e, n[t] - s)), (n[t] = s));
  }
  return e;
}
function LE(n) {
  let e = 0;
  for (let t = 0; t < Un; t++) e = Math.max(e, xs.min[t] - n[t], n[t] - xs.max[t]);
  return Math.max(0, e);
}
var jl = d0({
    thumb: [0.34, 0.08, 0.14, 0.5],
    index: [0.14, 0.22, 0.12, 0.075],
    middle: [0.18, 0.26, 0.14, 0],
    ring: [0.22, 0.28, 0.15, 0.065],
    little: [0.26, 0.3, 0.16, 0.13],
  }),
  di = {
    rest: jl,
    relaxed: d0({
      thumb: [0.42, 0.14, 0.22, 0.34],
      index: [0.3, 0.44, 0.24, 0.03],
      middle: [0.4, 0.52, 0.28, 0],
      ring: [0.48, 0.56, 0.3, 0.02],
      little: [0.54, 0.58, 0.32, 0.06],
    }),
    open: d0({
      thumb: [0.2, -0.05, -0.05, 0.75],
      index: [-0.05, 0.04, 0.02, 0.12],
      middle: [-0.05, 0.04, 0.02, 0],
      ring: [-0.05, 0.04, 0.02, 0.1],
      little: [-0.05, 0.04, 0.02, 0.18],
    }),
    flat: d0({
      thumb: [0.05, 0, 0.02, 0.2],
      index: [0, 0.02, 0.01, -0.04],
      middle: [0, 0.02, 0.01, 0],
      ring: [0, 0.02, 0.01, -0.03],
      little: [0, 0.02, 0.01, -0.06],
    }),
    fist: d0({
      thumb: [0.98, 0.42, 0.62, 0.16],
      index: [1.4, 1.72, 1.02, -0.04],
      middle: [1.44, 1.74, 1.02, 0],
      ring: [1.46, 1.74, 1.02, -0.03],
      little: [1.48, 1.72, 1.02, -0.08],
    }),
  };
function Za(n) {
  if (typeof n == "string") {
    let e = di[n];
    if (!e) throw new Error('weapon_hands: unknown pose "' + n + '"');
    return e;
  }
  return n;
}
var IE = new ja(),
  zE = new ja(),
  w1 = new Us();
function _h(n, e, t, i) {
  let s = t0[n],
    o = n * 4;
  return e > 0
    ? i.setFromAxisAngle(kE, -t[o + e])
    : n === 0
      ? i.setFromAxisAngle(jz, t[0]).multiply(IE.setFromAxisAngle(PE, t[3])).multiply(s.q0)
      : i
          .setFromAxisAngle(PE, s.yaw + s.sgn * t[o + 3])
          .multiply(s.qRoll)
          .multiply(IE.setFromAxisAngle(kE, -t[o]));
}
function tr() {
  return { q: Array.from({ length: 15 }, () => new ja()), j: Array.from({ length: 20 }, () => new Us()) };
}
function Sh(n, e, t) {
  let i = t0[e],
    s = t.q,
    o = t.j,
    r = e * 3,
    a = e * 4;
  (_h(e, 0, n, s[r]),
    s[r + 1].copy(s[r]).multiply(_h(e, 1, n, zE)),
    s[r + 2].copy(s[r + 1]).multiply(_h(e, 2, n, zE)),
    o[a].set(i.base[0], i.base[1], i.base[2]));
  for (let l = 0; l < 3; l++) o[a + l + 1].copy(o[a + l]).add(w1.set(0, 0, -i.len[l]).applyQuaternion(s[r + l]));
}
function ra(n, e) {
  for (let t = 0; t < 5; t++) Sh(n, t, e);
  return e;
}
function vs(n, e, t) {
  return { type: "capsule", a: [n[0], n[1], n[2]], b: [e[0], e[1], e[2]], r: t };
}
function mn(n, e, t = null, i = 0) {
  let s = t ? (t.isQuaternion ? t.clone() : new ja(t[0], t[1], t[2], t[3])) : new ja(),
    o = new Je().makeRotationFromQuaternion(s).elements;
  return {
    type: "box",
    c: [n[0], n[1], n[2]],
    h: [e[0], e[1], e[2]],
    q: [s.x, s.y, s.z, s.w],
    m: [o[0], o[1], o[2], o[4], o[5], o[6], o[8], o[9], o[10]],
    r: i,
  };
}
function Th(n, e) {
  let t = new Us(),
    i = new Us(),
    s = new ja();
  return (
    e.decompose(t, s, i),
    n.map((o) =>
      o.type === "capsule"
        ? vs(new Us(...o.a).applyMatrix4(e).toArray(), new Us(...o.b).applyMatrix4(e).toArray(), o.r)
        : mn(
            new Us(...o.c).applyMatrix4(e).toArray(),
            o.h,
            s.clone().multiply(new ja(o.q[0], o.q[1], o.q[2], o.q[3])),
            o.r,
          ),
    )
  );
}
function tD(n, e, t, i) {
  if (n.type === "capsule") {
    let p = n.a,
      d = n.b,
      m = d[0] - p[0],
      x = d[1] - p[1],
      v = d[2] - p[2],
      y = e - p[0],
      b = t - p[1],
      g = i - p[2],
      E = (y * m + b * x + g * v) / (m * m + x * x + v * v || 1e-12);
    return ((E = E < 0 ? 0 : E > 1 ? 1 : E), Math.hypot(y - m * E, b - x * E, g - v * E) - n.r);
  }
  let s = n.m,
    o = n.h,
    r = n.r,
    a = e - n.c[0],
    l = t - n.c[1],
    c = i - n.c[2],
    u = Math.abs(a * s[0] + l * s[1] + c * s[2]) - o[0] + r,
    f = Math.abs(a * s[3] + l * s[4] + c * s[5]) - o[1] + r,
    h = Math.abs(a * s[6] + l * s[7] + c * s[8]) - o[2] + r;
  return Math.hypot(Math.max(u, 0), Math.max(f, 0), Math.max(h, 0)) + Math.min(Math.max(u, f, h), 0) - r;
}
function h5(n, e, t, i) {
  let s = 1e9;
  for (let o = 0; o < n.length; o++) {
    let r = tD(n[o], e, t, i);
    r < s && (s = r);
  }
  return s;
}
var Mh = tr(),
  E1 = tr(),
  S1 = 6,
  DE = [0, 0, 0];
function wh(n, e, t, i = null, s = null) {
  Sh(n, e, Mh);
  let o = t0[e],
    r = Mh.j,
    a = e * 4;
  for (let l = 0; l < 3; l++) {
    let c = -1e9;
    if (!(e === 0 && l === 0)) {
      let u = r[a + l],
        f = r[a + l + 1],
        h = o.rad[l],
        p = o.rad[l + 1],
        d = l === 2 ? p / o.len[l] : 0,
        m = i && l >= (e === 0 ? 2 : 1);
      for (let x = 0; x < S1; x++) {
        let v = e === 0 && l === 1 ? 0.35 + (0.65 * x) / (S1 - 1) : x / (S1 - 1),
          y = v * (1 - d),
          b = u.x + (f.x - u.x) * y,
          g = u.y + (f.y - u.y) * y,
          E = u.z + (f.z - u.z) * y,
          M = h5(t, b, g, E);
        (s && (M = Math.min(M, h5(s, b, g, E))), m && (M = Math.min(M, i(b, g, E))));
        let _ = h + (p - h) * v - M;
        _ > c && (c = _);
      }
    }
    DE[l] = c;
  }
  return DE;
}
function Kl(n, e, t = {}) {
  ((n = Za(n)), (t.depth = -1e9), (t.digit = 0), (t.phalanx = 0));
  for (let i = 0; i < 5; i++) {
    let s = wh(n, i, e);
    for (let o = 0; o < 3; o++) s[o] > t.depth && ((t.depth = s[o]), (t.digit = i), (t.phalanx = o));
  }
  return t;
}
function Jl(n, e = {}) {
  let t = Za(e.from || "open"),
    i = Za(e.to || "fist"),
    s = e.skin ?? 8e-4,
    o = e.steps || 40,
    r = e.palm || null,
    a = e.out || new Float32Array(Un);
  a.set(Za(e.rest || t));
  let l = [0, 0, 0];
  for (let c of e.digits || [1, 2, 3, 4, 0]) {
    let u = null;
    if (c === 0 && e.self !== !1) {
      (ra(a, E1), (u = []));
      for (let v = 1; v < 5; v++)
        for (let y = 0; y < 3; y++) {
          let b = t0[v],
            g = E1.j[v * 4 + y],
            E = E1.j[v * 4 + y + 1];
          u.push(
            vs(
              [g.x, g.y, g.z],
              y === 2
                ? [
                    E.x + ((g.x - E.x) * b.rad[3]) / b.len[2],
                    E.y + ((g.y - E.y) * b.rad[3]) / b.len[2],
                    E.z + ((g.z - E.z) * b.rad[3]) / b.len[2],
                  ]
                : [E.x, E.y, E.z],
              (b.rad[y] + b.rad[y + 1]) / 2,
            ),
          );
        }
    }
    let f = c * 4,
      h = (v, y) => {
        for (let b = 0; b < 3; b++) {
          let g = b > y ? Math.min(1, l[b] + v / o) : l[b];
          ((a[f + b] = t[f + b] + (i[f + b] - t[f + b]) * g),
            b === 0 && (a[f + 3] = t[f + 3] + (i[f + 3] - t[f + 3]) * g));
        }
      },
      p = [0, 0, 0],
      d = (v) => {
        let y = wh(a, c, n, r, u),
          b = -1;
        for (let g = v + 1; g < 3; g++) y[g] + s > 0 && y[g] > p[g] + 1e-7 && (b = g);
        return b;
      },
      m = () => {
        let v = wh(a, c, n, r, u);
        ((p[0] = v[0]), (p[1] = v[1]), (p[2] = v[2]));
      };
    ((l[0] = l[1] = l[2] = 0), h(0, 2), m());
    let x = -1;
    for (let v = 0; v < o && x < 2; v++) {
      h(1, x);
      let y = d(x);
      if (y < 0) {
        for (let E = x + 1; E < 3; E++) l[E] = Math.min(1, l[E] + 1 / o);
        m();
        continue;
      }
      let b = 0,
        g = 1;
      for (let E = 0; E < 10; E++) {
        let M = (b + g) / 2;
        h(M, x);
        let _ = d(x);
        _ < 0 ? (b = M) : ((g = M), (y = _));
      }
      for (let E = x + 1; E < 3; E++) l[E] = Math.min(1, l[E] + b / o);
      (h(0, 2), m(), (x = y), v--);
    }
    h(0, 2);
  }
  if (e.hold)
    for (let c = 0; c < 5; c++) {
      let u = e.hold[Eh[c]];
      if (u) for (let f = 0; f < 4; f++) a[c * 4 + f] = u[f];
    }
  return a;
}
var Ns = new Us(),
  ay = new Us();
function f5(n, e, t, i) {
  Sh(n, e, Mh);
  let s = t0[e],
    o = e * 4;
  return (
    i.copy(Mh.j[o + 2]).lerp(Mh.j[o + 3], t),
    ay.set(0, -1, 0).applyQuaternion(Mh.q[e * 3 + 2]),
    i.addScaledVector(ay, s.rad[2] + (s.rad[3] - s.rad[2]) * t)
  );
}
function FE(n, e, t, i = {}) {
  let s = i.couple ?? 0.6,
    o = i.at ?? 0.5,
    r = e * 4,
    a = [r, r + 3, r + 1],
    l = 0.001,
    c = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    u = [0, 0, 0],
    f = () => {
      for (let v of [r, r + 1, r + 3]) n[v] = Math.min(xs.max[v], Math.max(xs.min[v], n[v]));
      n[r + 2] = Math.min(xs.max[r + 2], Math.max(xs.min[r + 2], s * n[r + 1]));
    },
    h = t[0],
    p = t[1],
    d = t[2],
    m = 1e9,
    x = 1e-4;
  f();
  for (
    let v = 0;
    v < (i.iters || 40) &&
    (f5(n, e, o, Ns),
    (u[0] = h - Ns.x),
    (u[1] = p - Ns.y),
    (u[2] = d - Ns.z),
    (m = Math.hypot(u[0], u[1], u[2])),
    !(m < 2e-5));
    v++
  ) {
    for (let _ = 0; _ < 3; _++) {
      let T = a[_],
        w = n[T],
        S = n[r + 2];
      ((n[T] = w + l),
        T === r + 1 && (n[r + 2] = s * n[T]),
        f5(n, e, o, ay.set(0, 0, 0) && Ns),
        (c[0][_] = (Ns.x - (h - u[0])) / l),
        (c[1][_] = (Ns.y - (p - u[1])) / l),
        (c[2][_] = (Ns.z - (d - u[2])) / l),
        (n[T] = w),
        (n[r + 2] = S));
    }
    let y = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      b = [0, 0, 0];
    for (let _ = 0; _ < 3; _++) {
      for (let T = 0; T < 3; T++) {
        let w = 0;
        for (let S = 0; S < 3; S++) w += c[S][_] * c[S][T];
        y[_][T] = w + (_ === T ? x : 0);
      }
      b[_] = c[0][_] * u[0] + c[1][_] * u[1] + c[2][_] * u[2];
    }
    let g = (_) =>
        _[0][0] * (_[1][1] * _[2][2] - _[1][2] * _[2][1]) -
        _[0][1] * (_[1][0] * _[2][2] - _[1][2] * _[2][0]) +
        _[0][2] * (_[1][0] * _[2][1] - _[1][1] * _[2][0]),
      E = g(y);
    if (Math.abs(E) < 1e-18) break;
    let M = [n[r], n[r + 3], n[r + 1], n[r + 2]];
    for (let _ = 0; _ < 3; _++) {
      let T = y.map((w, S) => w.map((R, z) => (z === _ ? b[S] : R)));
      n[a[_]] += Math.max(-0.35, Math.min(0.35, g(T) / E));
    }
    if ((f(), f5(n, e, o, Ns), Math.hypot(h - Ns.x, p - Ns.y, d - Ns.z) > m)) {
      if (((n[r] = M[0]), (n[r + 3] = M[1]), (n[r + 1] = M[2]), (n[r + 2] = M[3]), (x *= 8), x > 1e3)) break;
    } else x = Math.max(1e-6, x * 0.4);
  }
  return (f5(n, e, o, Ns), Math.hypot(h - Ns.x, p - Ns.y, d - Ns.z));
}
function cy(n, e = null, t = {}) {
  ((n = Za(n)), ra(n, E1), (t.depth = -1e9), (t.a = 0), (t.b = 0));
  let i = E1.j,
    s = (o, r, a) => {
      let l = t0[o],
        c = i[o * 4 + r],
        u = i[o * 4 + r + 1],
        f = a / (S1 - 1),
        h = f * (1 - (r === 2 ? l.rad[3] / l.len[2] : 0));
      return (w1.copy(c).lerp(u, h), l.rad[r] + (l.rad[r + 1] - l.rad[r]) * f);
    };
  for (let o = 0; o < 5; o++)
    for (let r = 0; r < 3; r++)
      for (let a = 0; a < S1; a++) {
        let l = s(o, r, a),
          c = w1.x,
          u = w1.y,
          f = w1.z;
        if (e && r > 0 && !(o === 0 && r === 1)) {
          let h = l - e(c, u, f);
          h > t.depth && ((t.depth = h), (t.a = o), (t.b = -1));
        }
        for (let h = o + 1; h < 5; h++)
          for (let p = 0; p < 3; p++) {
            if (
              (r === 0 && p === 0) ||
              (o === 0 && r === 0 && p === 0) ||
              (h - o === 1 && o > 0 && (r === 0 || p === 0) && r + p < 2)
            )
              continue;
            let d = t0[h],
              m = i[h * 4 + p],
              x = i[h * 4 + p + 1],
              v = x.x - m.x,
              y = x.y - m.y,
              b = x.z - m.z,
              g = ((c - m.x) * v + (u - m.y) * y + (f - m.z) * b) / (v * v + y * y + b * b),
              E = 1 - (p === 2 ? d.rad[3] / d.len[2] : 0);
            g = g < 0 ? 0 : g > E ? E : g;
            let M =
              l +
              d.rad[p] +
              (d.rad[p + 1] - d.rad[p]) * g -
              Math.hypot(c - m.x - v * g, u - m.y - y * g, f - m.z - b * g);
            M > t.depth && ((t.depth = M), (t.a = o), (t.b = h));
          }
      }
  return t;
}
var ec = 0,
  Ja = 5,
  py = 6,
  x5 = 7,
  HE = 8,
  vy = 0,
  yy = 1;
var nD = 0.03,
  iD = 0.0065,
  sD = 0.01,
  oD = 0.012,
  rD = 0.0015,
  Ah = { hem: 0.046, end: 0.535, band: [0.128, 0.172], refl: [0.1445, 0.1555] },
  zu = [],
  aD = new Je(),
  lD = new St(),
  cD = new K();
function my(n) {
  let e = aD.makeRotationFromQuaternion(n).elements;
  return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]];
}
function ku(n, e, t, i, s, o, r, a = {}) {
  let l = (o - r) / s;
  zu.push({
    type: vy,
    bone: n,
    group: e,
    o: [t.x, t.y, t.z],
    m: my(i),
    h: s,
    ra: o,
    rb: r,
    sx: a.wide || 1,
    b: l,
    a_: Math.sqrt(1 - l * l),
    k: a.k ?? 0.004,
    ta: a.ta || 0,
    tb: a.tb || 0,
    R: a.R || 0.01,
    bc: [t.x, t.y, t.z].map((c, u) => c - my(i)[6 + u] * s * 0.5),
    br: s * 0.5 + Math.max(o, r) * (a.wide || 1),
  });
}
function vo(n, e, t, i, s = null, o = {}) {
  zu.push({
    type: yy,
    bone: n,
    group: e,
    o: [t[0], t[1], t[2]],
    m: my(s || lD.identity()),
    r: i,
    k: o.k ?? 0.004,
    R: o.R || 0.01,
    bc: t.slice(),
    br: Math.max(i[0], i[1], i[2]),
  });
}
var uy = (n) => new St().setFromAxisAngle(new K(0, 1, 0), n);
var NE = new St(),
  OE = ra(jl, tr());
var Dr = (n, e) => OE.j[n * 4 + e],
  Ka = (n, e) => OE.q[n * 3 + e],
  Lr = (n, e, t) => new K(t === 0 ? 1 : 0, t === 1 ? 1 : 0, t === 2 ? 1 : 0).applyQuaternion(Ka(n, e)),
  P1 = { guard: [], web: null };
function uD() {
  let n = l0.hand;
  for (let e = 1; e < 5; e++) {
    let t = t0[e],
      i = new K(...t.base),
      s = new K(t.base[0] * 0.74 + 0.001, 5e-4, -0.02),
      o = i.clone().sub(s),
      r = o.length() - 0.002;
    o.normalize();
    let a = new St().setFromUnitVectors(new K(0, 0, -1), o);
    (ku(n, ec, s, a, r, 0.0142, e === 4 ? 0.0112 : 0.0122, { k: 0.012, tb: 0.005, R: 0.012 }),
      vo(
        l0.helper(e, 0),
        ec,
        [t.base[0], t.base[1] + 0.0022, t.base[2] + 0.001],
        [0.0112, 0.0108, 0.0112].map((l) => l * (e === 4 ? 0.9 : 1)),
        null,
        { k: 0.006 },
      ));
  }
  (vo(n, ec, [0, 0.005, -0.056], [0.037, 0.009, 0.046], null, { k: 0.012, R: 0.012 }),
    vo(n, ec, [0.0265, -0.0098, -0.047], [0.0135, 0.0108, 0.035], uy(-0.1), { k: 0.01, R: 0.012 }),
    vo(n, ec, [5e-4, -0.0068, -0.084], [0.037, 0.0078, 0.014], uy(-0.1), { k: 0.012, R: 0.012 }),
    vo(n, ec, [0.001, 0, -0.014], [0.0305, 0.019, 0.024], null, { k: 0.012, R: 0.012 }));
  for (let e = 1; e < 4; e++) {
    let t = t0[e].base,
      i = t0[e + 1].base;
    for (let s of [-1, 1])
      vo(
        l0.digit(s < 0 ? e : e + 1, 0),
        ec,
        [(t[0] + i[0]) / 2 + s * 0.0025, (t[1] + i[1]) / 2 - 0.002, (t[2] + i[2]) / 2 - 0.008],
        [0.0062, 0.0064, 0.0082],
        null,
        { k: 0.006, R: 0.012 },
      );
  }
  for (let e = 1; e < 5; e++) {
    let t = t0[e],
      i = e === 4 ? 0.88 : 1,
      s = [t.base[0], t.base[1] + 0.01, t.base[2] + 0.003],
      o = [0.0112 * i, 0.0042, 0.013 * i];
    if (
      (vo(l0.helper(e, 0), x5, s, o, uy(t.yaw), { k: 0.004, R: 0.012 }),
      P1.guard.push({ c: s, r: o, yaw: t.yaw }),
      e < 4)
    ) {
      let r = t0[e + 1],
        a = new K(s[0], s[1] - 0.0012, s[2] + 0.003),
        l = new K(r.base[0], r.base[1] + 0.0094, r.base[2] + 0.006),
        c = l.clone().sub(a),
        u = c.length();
      (c.normalize(),
        ku(n, x5, a, new St().setFromUnitVectors(new K(0, 0, -1), c), u, 0.0042, 0.0042, { k: 0.004, R: 0.012 }));
    }
  }
  for (let e = 1; e < 5; e++) {
    let t = t0[e],
      i = t.rad,
      s = t.wide;
    for (let r = 0; r < 3; r++) {
      let a = r === 2,
        l = t.len[r] - (a ? i[3] : 0);
      if (
        (ku(l0.digit(e, r), e, Dr(e, r), Ka(e, r), l, i[r], i[r + 1], {
          wide: s,
          k: 0.0018,
          ta: 0.005,
          tb: a ? 0 : 0.005,
        }),
        r > 0)
      ) {
        let c = Dr(e, r)
          .clone()
          .addScaledVector(Lr(e, r, 1), 0.0012);
        vo(l0.helper(e, r), e, c.toArray(), [i[r] * s * 0.95, i[r] * 0.95, i[r] * 1.05], Ka(e, r), { k: 0.002 });
      }
    }
    let o = Dr(e, 2)
      .clone()
      .addScaledVector(Lr(e, 2, 2), -t.len[2] * 0.56)
      .addScaledVector(Lr(e, 2, 1), -0.0012);
    vo(l0.digit(e, 2), e, o.toArray(), [i[3] * s * 1.04, i[3] * 0.98, t.len[2] * 0.4], Ka(e, 2), { k: 0.003 });
  }
  {
    let e = t0[0],
      t = e.rad,
      i = e.wide,
      s = l0.digit(0, 0);
    ku(s, Ja, Dr(0, 0), Ka(0, 0), e.len[0], t[0], t[1] * 1.04, {
      wide: 1.06,
      k: 0.006,
      ta: 0.006,
      tb: 0.005,
      R: 0.012,
    });
    let o = Dr(0, 0)
      .clone()
      .addScaledVector(Lr(0, 0, 2), -0.02)
      .addScaledVector(Lr(0, 0, 1), -0.0048)
      .add(cD.set(0.0055, -0.003, 0));
    vo(s, Ja, o.toArray(), [0.0158, 0.0122, 0.027], Ka(0, 0), { k: 0.01, R: 0.012 });
    {
      let a = Dr(0, 1)
          .clone()
          .addScaledVector(Lr(0, 1, 2), -0.004),
        l = new K(t0[1].base[0], t0[1].base[1] - 0.004, t0[1].base[2] + 0.02),
        c = l.clone().sub(a),
        u = c.length() / 2;
      c.normalize();
      let f = new K(0.25, 1, 0).normalize(),
        h = new K().crossVectors(c, f).normalize();
      h.z < 0 && h.negate();
      let p = new K().crossVectors(h, c),
        d = new St().setFromRotationMatrix(new Je().makeBasis(c, p, h)),
        m = a.clone().add(l).multiplyScalar(0.5).addScaledVector(h, 0.0075);
      (vo(l0.helper(0, 0), Ja, m.toArray(), [u + 0.003, 0.0058, 0.015], d, { k: 0.012, R: 0.014 }),
        (P1.web = { c: m.toArray(), ab: c.toArray() }));
    }
    vo(l0.helper(0, 0), Ja, [e.base[0] + 0.002, e.base[1], e.base[2] + 0.002], [0.015, 0.014, 0.015], null, {
      k: 0.01,
      R: 0.012,
    });
    for (let a = 1; a < 3; a++) {
      let l = a === 2,
        c = e.len[a] - (l ? t[3] : 0);
      ku(l0.digit(0, a), Ja, Dr(0, a), Ka(0, a), c, t[a], t[a + 1], {
        wide: l ? i * 1.03 : i,
        k: 0.002,
        ta: 0.005,
        tb: l ? 0 : 0.005,
      });
      let u = Dr(0, a)
        .clone()
        .addScaledVector(Lr(0, a, 1), 0.0012);
      vo(l0.helper(0, a), Ja, u.toArray(), [t[a] * i * 0.95, t[a] * 0.96, t[a] * 1.06], Ka(0, a), { k: 0.002 });
    }
    let r = Dr(0, 2)
      .clone()
      .addScaledVector(Lr(0, 2, 2), -e.len[2] * 0.56)
      .addScaledVector(Lr(0, 2, 1), -0.0014);
    vo(l0.digit(0, 2), Ja, r.toArray(), [t[3] * i * 1.1, t[3] * 0.98, e.len[2] * 0.4], Ka(0, 2), { k: 0.003 });
  }
  (ku(l0.twist2, py, new K(0, 5e-4, 0.084), NE, 0.088, 0.0232, 0.0222, {
    wide: 1.43,
    k: 0.006,
    ta: 0,
    tb: 0.012,
    R: 0.022,
  }),
    ku(l0.twist2, py, new K(0, 5e-4, 0.084), NE, 0.064, 0.0246, 0.024, {
      wide: 1.4,
      k: 0.0035,
      ta: 0,
      tb: 0,
      R: 0.01,
    }));
}
uD();
var ir = zu.length,
  VE = new Uint8Array(ir),
  by = new Uint8Array(ir),
  p5 = new Uint8Array(ir),
  m5 = new Float64Array(ir * 3),
  aa = new Float64Array(ir * 9),
  pi = new Float64Array(ir * 8),
  v5 = new Float64Array(ir),
  C1 = new Float64Array(ir * 4);
zu.forEach((n, e) => {
  ((VE[e] = n.type),
    (by[e] = n.group),
    (p5[e] = n.bone),
    (v5[e] = n.k),
    m5.set(n.o, e * 3),
    aa.set(n.m, e * 9),
    C1.set([n.bc[0], n.bc[1], n.bc[2], n.br], e * 4),
    n.type === vy
      ? pi.set([n.h, n.ra, n.rb, 1 / n.sx, n.b, n.a_, n.ta, n.tb], e * 8)
      : n.type === yy
        ? pi.set([1 / n.r[0], 1 / n.r[1], 1 / n.r[2], Math.min(n.r[0], n.r[1], n.r[2])], e * 8)
        : pi.set([n.hh[0], n.hh[1], n.hh[2], n.rr], e * 8));
});
var k1 = 0;
function WE(n, e, t, i) {
  let s = n * 3,
    o = n * 9,
    r = n * 8,
    a = e - m5[s],
    l = t - m5[s + 1],
    c = i - m5[s + 2],
    u = a * aa[o] + l * aa[o + 1] + c * aa[o + 2],
    f = a * aa[o + 3] + l * aa[o + 4] + c * aa[o + 5],
    h = a * aa[o + 6] + l * aa[o + 7] + c * aa[o + 8],
    p = VE[n];
  if (p === vy) {
    let E = pi[r],
      M = pi[r + 1],
      _ = u * pi[r + 3],
      T = Math.sqrt(_ * _ + f * f),
      w = -h,
      S = pi[r + 4],
      R = pi[r + 5],
      z = w * R - T * S,
      I =
        z < 0
          ? Math.sqrt(T * T + w * w) - M
          : z > R * E
            ? Math.sqrt(T * T + (w - E) * (w - E)) - pi[r + 2]
            : T * R + w * S - M;
    return ((k1 = Math.max(I, pi[r + 6] - w, w - E + pi[r + 7])), I);
  }
  if (p === yy) {
    let E = u * pi[r],
      M = f * pi[r + 1],
      _ = h * pi[r + 2],
      T = Math.sqrt(E * E + M * M + _ * _);
    if (T < 1e-9) return (k1 = -pi[r + 3]);
    let w = E * pi[r],
      S = M * pi[r + 1],
      R = _ * pi[r + 2];
    return (k1 = (T * (T - 1)) / Math.sqrt(w * w + S * S + R * R));
  }
  let d = pi[r + 3],
    m = Math.abs(u) - pi[r] + d,
    x = Math.abs(f) - pi[r + 1] + d,
    v = Math.abs(h) - pi[r + 2] + d,
    y = m > 0 ? m : 0,
    b = x > 0 ? x : 0,
    g = v > 0 ? v : 0;
  return (k1 = Math.sqrt(y * y + b * b + g * g) + Math.min(Math.max(m, x, v), 0) - d);
}
var Iu = (n, e, t) => {
    let i = t - Math.abs(n - e);
    return i <= 0 ? (n < e ? n : e) : (n < e ? n : e) - (i * i) / (4 * t);
  },
  zr = new Float64Array(HE),
  UE = new Float64Array(ir),
  gy = new Float64Array(ir),
  xy = 0;
function Rh(n, e, t, i = !1) {
  xy++;
  for (let r = 0; r < HE; r++) zr[r] = 1e9;
  for (let r = 0; r < ir; r++) {
    let a = r * 4,
      l = n - C1[a],
      c = e - C1[a + 1],
      u = t - C1[a + 2],
      f = Math.sqrt(l * l + c * c + u * u) - C1[a + 3],
      h;
    f > nD ? ((h = f), i && ((UE[r] = f), (gy[r] = f))) : ((h = WE(r, n, e, t)), i && ((UE[r] = h), (gy[r] = k1)));
    let p = by[r];
    zr[p] = Iu(zr[p], h, v5[r]);
  }
  let s = Iu(zr[ec], zr[Ja], sD);
  s = Iu(s, zr[py], oD);
  let o = Math.min(zr[1], zr[2], zr[3], zr[4]);
  return Iu(Iu(s, o, iD), zr[x5], rD);
}
var GE = [];
zu.forEach((n, e) => {
  n.bone === l0.hand && n.group !== Ja && GE.push(e);
});
function Fr(n, e, t) {
  let i = 1e9,
    s = 1e9;
  for (let o of GE) {
    let r = WE(o, n, e, t);
    by[o] === x5 ? (s = Iu(s, r, v5[o])) : (i = Iu(i, r, v5[o]));
  }
  return Math.min(i, s);
}
function fy(n, e, t) {
  let i = [n];
  for (; i[i.length - 1] < e;) i.push(i[i.length - 1] + t(i[i.length - 1]));
  return Float64Array.from(i);
}
var hy = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ],
  BE = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
function fD(n, e, t, i) {
  let s = n.length,
    o = e.length,
    r = t.length,
    a = 1,
    l = s,
    c = s * o,
    u = s * o * r,
    f = new Float32Array(u).fill(NaN),
    h = new Int32Array(u).fill(-1),
    p = new Float64Array(8),
    d = (w) => {
      let S = f[w];
      if (S !== S) {
        let R = (w / c) | 0,
          z = w - R * c,
          I = (z / s) | 0;
        ((S = Rh(n[z - I * s], e[I], t[R])), S === 0 && (S = 1e-9), (f[w] = S));
      }
      return S;
    },
    m = hy.map((w) => w[0] * a + w[1] * l + w[2] * c),
    x = 0,
    v = 0,
    y = 0;
  for (; n[x + 1] < i[0];) x++;
  for (; e[v + 1] < i[1];) v++;
  for (; t[y + 1] < i[2];) y++;
  for (; v < o - 2 && !(d(x + v * l + y * c) < 0 && d(x + (v + 1) * l + y * c) > 0);) v++;
  let b = [],
    g = [],
    E = [x + v * l + y * c];
  for (; E.length;) {
    let w = E.pop();
    if (h[w] !== -1) continue;
    let S = (w / c) | 0,
      R = w - S * c,
      z = (R / s) | 0,
      I = R - z * s;
    if (I < 0 || z < 0 || S < 0 || I >= s - 1 || z >= o - 1 || S >= r - 1) {
      h[w] = -2;
      continue;
    }
    let L = 0;
    for (let H = 0; H < 8; H++) ((p[H] = d(w + m[H])), p[H] < 0 && (L |= 1 << H));
    if (L === 0 || L === 255) {
      h[w] = -2;
      continue;
    }
    let U = 0,
      k = 0,
      C = 0,
      A = 0;
    for (let H = 0; H < 12; H++) {
      let N = BE[H][0],
        Z = BE[H][1];
      if (((L >> N) & 1) === ((L >> Z) & 1)) continue;
      let Q = p[N] / (p[N] - p[Z]),
        W = hy[N],
        J = hy[Z];
      ((U += n[I + W[0]] + (n[I + J[0]] - n[I + W[0]]) * Q),
        (k += e[z + W[1]] + (e[z + J[1]] - e[z + W[1]]) * Q),
        (C += t[S + W[2]] + (t[S + J[2]] - t[S + W[2]]) * Q),
        A++);
    }
    ((h[w] = g.length), g.push(w), b.push(U / A, k / A, C / A));
    let F = (H, N, Z, Q) => {
      let W = (L >> H) & 1;
      return W !== ((L >> N) & 1) || W !== ((L >> Z) & 1) || W !== ((L >> Q) & 1);
    };
    (F(0, 2, 4, 6) && E.push(w - a),
      F(1, 3, 5, 7) && E.push(w + a),
      F(0, 1, 4, 5) && E.push(w - l),
      F(2, 3, 6, 7) && E.push(w + l),
      F(0, 1, 2, 3) && E.push(w - c),
      F(4, 5, 6, 7) && E.push(w + c));
  }
  let M = [],
    _ = b,
    T = (w, S, R, z, I) => {
      if (w < 0 || S < 0 || R < 0 || z < 0) return;
      if (I) {
        let k = S;
        ((S = z), (z = k));
      }
      let L = (_[w * 3] - _[R * 3]) ** 2 + (_[w * 3 + 1] - _[R * 3 + 1]) ** 2 + (_[w * 3 + 2] - _[R * 3 + 2]) ** 2,
        U = (_[S * 3] - _[z * 3]) ** 2 + (_[S * 3 + 1] - _[z * 3 + 1]) ** 2 + (_[S * 3 + 2] - _[z * 3 + 2]) ** 2;
      L <= U ? M.push(w, S, R, w, R, z) : M.push(w, S, z, S, R, z);
    };
  for (let w = 0; w < g.length; w++) {
    let S = g[w],
      R = f[S];
    (R < 0 != f[S + a] < 0 && T(h[S], h[S - l], h[S - l - c], h[S - c], R > 0),
      R < 0 != f[S + l] < 0 && T(h[S], h[S - a], h[S - a - c], h[S - c], R < 0),
      R < 0 != f[S + c] < 0 && T(h[S], h[S - a], h[S - a - l], h[S - l], R > 0));
  }
  return { pos: b, idx: M };
}
var hD = (n) => {
    if (n >= 1) return 0;
    if (n <= 0) return 1;
    let e = 1 - n;
    return e * e * (3 - 2 * e);
  },
  nr = l0.count,
  Ql = new Float64Array(nr),
  g5 = new Uint8Array(nr * nr);
{
  let n = (e, t) => {
    g5[e * nr + t] = g5[t * nr + e] = 1;
  };
  for (let e = 0; e < nr; e++) g5[e * nr + e] = 1;
  n(l0.hand, l0.twist2);
  for (let e = 0; e < 5; e++) {
    let t = [
      l0.hand,
      l0.helper(e, 0),
      l0.digit(e, 0),
      l0.helper(e, 1),
      l0.digit(e, 1),
      l0.helper(e, 2),
      l0.digit(e, 2),
    ];
    for (let i = 0; i < t.length; i++) for (let s = i + 1; s <= i + 2 && s < t.length; s++) n(t[i], t[s]);
    if (e > 0 && e < 4)
      for (let i of [l0.helper(e, 0), l0.digit(e, 0)]) for (let s of [l0.helper(e + 1, 0), l0.digit(e + 1, 0)]) n(i, s);
  }
}
var Pu = [1, 2, 3, 4].map((n) => t0[n].base[0]),
  A1 = [1, 2, 3, 4].map((n) => t0[n].base[2]);
function dD(n) {
  if (n <= Pu[0]) return [Math.max(0.3, 1 + (n - Pu[0]) / 0.016), A1[0]];
  for (let e = 0; e < 3; e++)
    if (n <= Pu[e + 1]) {
      let t = (n - Pu[e]) / (Pu[e + 1] - Pu[e]);
      return [1 + e + t, A1[e] + (A1[e + 1] - A1[e]) * t];
    }
  return [Math.min(4.7, 4 + (n - Pu[3]) / 0.016), A1[3]];
}
var R1 = [0, 0, 0, 0];
function pD(n, e, t, i) {
  let s = 1e9;
  for (let o = 0; o < 3; o++) {
    let r = Dr(n, o),
      a = Dr(n, o + 1),
      l = a.x - r.x,
      c = a.y - r.y,
      u = a.z - r.z,
      f = l * l + c * c + u * u,
      h = ((e - r.x) * l + (t - r.y) * c + (i - r.z) * u) / f;
    h = Math.max(o === 0 ? -0.5 : 0, Math.min(1, h));
    let p = e - r.x - l * h,
      d = t - r.y - c * h,
      m = i - r.z - u * h,
      x = Math.hypot(p, d, m);
    if (x < s) {
      s = x;
      let v = Lr(n, o, 0),
        y = Lr(n, o, 1),
        b = x || 1;
      ((R1[0] = (o > 0 ? t0[n].len[0] : 0) + (o > 1 ? t0[n].len[1] : 0) + h * t0[n].len[o]),
        (R1[1] = (p * y.x + d * y.y + m * y.z) / b),
        (R1[2] = (p * v.x + d * v.y + m * v.z) / b));
    }
  }
  return ((R1[3] = s), R1);
}
var Qa = (n, e, t) => ((t = Math.min(1, Math.max(0, (t - n) / (e - n)))), t * t * (3 - 2 * t));
function dy(n, e, t) {
  let i = (n - 0.066) / (Ah.end - 0.066),
    s = 0.0042 * Math.exp(-Math.pow((n - 0.105) / 0.04, 2)),
    o = 0.005 * Qa(0.19, 0.25, n) * (1 - Qa(0.33, 0.4, n)),
    r =
      Math.pow(Math.abs(Math.sin((Math.PI * n) / 0.029 + 1.7 * Math.sin(e + 0.5) + 0.8 * Math.sin(2 * e + 1.3))), 0.6) *
        2 -
      1.25,
    a =
      Math.pow(Math.abs(Math.sin((Math.PI * n) / 0.036 + 1.9 * Math.sin(e - 0.8) + 0.7 * Math.sin(2 * e))), 0.6) * 2 -
      1.25,
    l = Math.sin(n * 38 + 2 * Math.sin(e * 2 + 1)) + 0.6 * Math.sin(3 * e + n * 23),
    c =
      0.041 +
      0.015 * Math.pow(Math.max(0, Math.min(1, i * 1.9)), 0.8) +
      0.0035 * Qa(0.3, 0.42, n) +
      0.0022 * Math.exp(-Math.pow((n - 0.08) / 0.012, 2)),
    u = 0.0016 * Math.exp(-Math.pow(Math.atan2(Math.sin(e + 1.9), Math.cos(e + 1.9)) / 0.1, 2));
  return (t && (t[0] = ((s * r + o * a) / (s + o + 8e-4)) * 0.8 + 0.1 * l), c + s * r + o * a + 0.0015 * l + u);
}
function mD(n) {
  let t = [],
    i = [0],
    s = [
      [0.053, 0.0238, 0],
      [0.049, 0.0262, 0],
      [0.0462, 0.0318, 0],
      [0.0462, 0.0356, 0],
      [0.049, 0.0382, 0],
      [0.053, 0.0388, 0],
      [0.06, 0.0384, 0],
      [0.065, 0.0368, 0],
    ];
  for (let p of s) t.push(p);
  for (let p = 0.072; p < 0.3; p += 0.0072) t.push([p, -1, 0]);
  for (let p = 0.309; p < Ah.end - 0.02; p += 0.015) t.push([p, -1, 0]);
  let o = t.length,
    r = [Ah.end - 0.018, Ah.end - 0.006, Ah.end],
    a = n.pos.length / 3,
    l = [],
    c = (p, d) => {
      let [m, x] = t[p];
      if (x >= 0) {
        let y = Qa(0.0262, 0.0356, x);
        return [Math.cos(d) * x * (1.4 - 0.4 * y), Math.sin(d) * x * (1 - 0.1 * y) + 5e-4, m];
      }
      let v = dy(m, d, i) * (0.9 + 0.1 * Qa(0.066, 0.085, m));
      return [Math.cos(d) * v, Math.sin(d) * v * 0.9 + 5e-4, m];
    },
    u = (p, d, m, x, v) => {
      (n.pos.push(p[0], p[1], p[2]),
        n.nrm.push(d[0], d[1], d[2]),
        n.rest.push(p[0], p[1], p[2], 1),
        n.hand.push(m, v, Math.sin(x), Math.cos(x)));
      let y = Qa(0.095, 0.165, m),
        b = Qa(0.165, 0.235, m),
        g = Qa(Cu.fore - 0.045, Cu.fore + 0.045, m);
      (n.si.push(l0.twist2, l0.twist1, l0.forearm, l0.upperArm),
        n.sw.push((1 - y) * (1 - g), y * (1 - b) * (1 - g), b * (1 - g), g));
    };
  for (let p = 0; p < o; p++)
    for (let d = 0; d < 24; d++) {
      let m = (d / 24) * Math.PI * 2,
        x = c(p, m),
        y = c(p, m + 0.001),
        b = p < o - 1 ? c(p + 1, m) : null,
        g = p > 0 ? c(p - 1, m) : null,
        E = [y[0] - x[0], y[1] - x[1], y[2] - x[2]],
        M = b || x,
        _ = g || x,
        T = [M[0] - _[0], M[1] - _[1], M[2] - _[2]],
        w = [E[1] * T[2] - E[2] * T[1], E[2] * T[0] - E[0] * T[2], E[0] * T[1] - E[1] * T[0]],
        S = Math.hypot(w[0], w[1], w[2]) || 1;
      ((w = w.map((R) => R / S)), t[p][1] < 0 ? dy(t[p][0], m, i) : (i[0] = 0), u(x, w, t[p][0], m, i[0]), l.push(x));
    }
  for (let p = 0; p < 2; p++)
    for (let d = 0; d < 24; d++) {
      let m = (d / 24) * Math.PI * 2,
        x = [0.8, 0.42][p],
        v = dy(Ah.end - 0.02, m, null),
        y = [Math.cos(m) * v * x, Math.sin(m) * v * 0.9 * x + 5e-4, r[p]],
        b = [0.55, 0.9][p],
        g = Math.sqrt(1 - b * b);
      u(y, [Math.cos(m) * g, Math.sin(m) * g, b], r[p], m, 0);
    }
  u([0, 5e-4, r[2]], [0, 0, 1], r[2], 0, 0);
  let f = o + 2,
    h = a + f * 24;
  for (let p = 0; p < f - 1; p++)
    for (let d = 0; d < 24; d++) {
      let m = a + p * 24 + d,
        x = a + p * 24 + ((d + 1) % 24),
        v = m + 24,
        y = x + 24;
      n.idx.push(m, x, v, x, y, v);
    }
  for (let p = 0; p < 24; p++) n.idx.push(a + (f - 1) * 24 + p, a + (f - 1) * 24 + ((p + 1) % 24), h);
}
var d5 = null;
function My(n = {}) {
  if (d5 && !n.force) return d5;
  let e = performance.now();
  xy = 0;
  let t = n.hxy || 0.0034,
    i = n.hzF || 0.0047,
    s = n.hzP || 0.006,
    o = n.hzC || 0.008,
    r = [1e9, 1e9, 1e9],
    a = [-1e9, -1e9, -1e9];
  for (let M of zu)
    for (let _ = 0; _ < 3; _++) ((r[_] = Math.min(r[_], M.bc[_] - M.br)), (a[_] = Math.max(a[_], M.bc[_] + M.br)));
  let l = 0.006,
    c = fy(r[0] - l, a[0] + l, () => t),
    u = fy(r[1] - l, a[1] + l, () => t),
    f = fy(r[2] - l, a[2] + l, (M) => (M < -0.022 ? i : M < 0.004 ? s : o)),
    { pos: h, idx: p } = fD(c, u, f, [0, 0, -0.05]),
    d = h.length / 3,
    m = {
      pos: h,
      nrm: new Array(d * 3),
      idx: p,
      si: new Array(d * 4),
      sw: new Array(d * 4),
      rest: new Array(d * 4),
      hand: new Array(d * 4),
    },
    x = 6e-4,
    v = [0, 0, 0, 0],
    y = [0, 0, 0, 0],
    b = [0, 0, 0, 0, 0];
  for (let M = 0; M < d; M++) {
    let _ = h[M * 3],
      T = h[M * 3 + 1],
      w = h[M * 3 + 2],
      S = Rh(_ + x, T - x, w - x),
      R = Rh(_ - x, T - x, w + x),
      z = Rh(_ - x, T + x, w - x),
      I = Rh(_ + x, T + x, w + x),
      L = (S - R - z + I) / (4 * x),
      U = (-S - R + z + I) / (4 * x),
      k = (-S + R - z + I) / (4 * x),
      C = L * L + U * U + k * k || 1e-12,
      F = -((S + R + z + I) / 4) / C,
      H = Math.abs(F) * Math.sqrt(C);
    (H > 0.0012 && (F *= 0.0012 / H),
      (_ += L * F),
      (T += U * F),
      (w += k * F),
      (h[M * 3] = _),
      (h[M * 3 + 1] = T),
      (h[M * 3 + 2] = w));
    let N = Math.sqrt(C);
    ((L /= N),
      (U /= N),
      (k /= N),
      (m.nrm[M * 3] = L),
      (m.nrm[M * 3 + 1] = U),
      (m.nrm[M * 3 + 2] = k),
      Rh(_, T, w, !0),
      Ql.fill(0));
    let Z = 0,
      Q = 1e9;
    for (let G = 0; G < ir; G++) {
      let te = gy[G] / zu[G].R,
        oe = hD(te);
      (oe > Ql[p5[G]] && (Ql[p5[G]] = oe), te < Q && ((Q = te), (Z = p5[G])));
    }
    Ql[Z] < 1e-4 && (Ql[Z] = 1e-4);
    let W = 0;
    for (let G = 1; G < nr; G++) Ql[G] > Ql[W] && (W = G);
    (v.fill(-1), y.fill(0));
    for (let G = 0; G < nr; G++) {
      let te = g5[W * nr + G] ? Ql[G] : 0;
      if (te <= y[3]) continue;
      let oe = 3;
      for (; oe > 0 && te > y[oe - 1];) ((y[oe] = y[oe - 1]), (v[oe] = v[oe - 1]), oe--);
      ((y[oe] = te), (v[oe] = G));
    }
    let J = y[0] + y[1] + y[2] + y[3] || 1;
    for (let G = 0; G < 4; G++) ((m.si[M * 4 + G] = v[G] < 0 ? 0 : v[G]), (m.sw[M * 4 + G] = y[G] / J));
  }
  {
    let M = Array.from({ length: d }, () => []),
      _ = new Set();
    for (let w = 0; w < p.length; w += 3)
      for (let S = 0; S < 3; S++) {
        let R = p[w + S],
          z = p[w + ((S + 1) % 3)],
          I = R < z ? R * d + z : z * d + R;
        _.has(I) || (_.add(I), M[R].push(z), M[z].push(R));
      }
    let T = new Float64Array(nr);
    for (let w = 0; w < (n.relax ?? 3); w++) {
      let S = m.si.slice(),
        R = m.sw.slice();
      for (let z = 0; z < d; z++) {
        T.fill(0);
        let I = M[z],
          L = 1 / I.length;
        for (let k = 0; k < 4; k++) T[S[z * 4 + k]] += R[z * 4 + k];
        for (let k of I) for (let C = 0; C < 4; C++) T[S[k * 4 + C]] += R[k * 4 + C] * L;
        (v.fill(-1), y.fill(0));
        for (let k = 0; k < nr; k++) {
          let C = T[k];
          if (C <= y[3]) continue;
          let A = 3;
          for (; A > 0 && C > y[A - 1];) ((y[A] = y[A - 1]), (v[A] = v[A - 1]), A--);
          ((y[A] = C), (v[A] = k));
        }
        let U = y[0] + y[1] + y[2] + y[3];
        for (let k = 0; k < 4; k++) ((m.si[z * 4 + k] = v[k] < 0 ? 0 : v[k]), (m.sw[z * 4 + k] = y[k] / U));
      }
    }
  }
  for (let M = 0; M < d; M++) {
    let _ = h[M * 3],
      T = h[M * 3 + 1],
      w = h[M * 3 + 2],
      S = m.nrm[M * 3 + 1],
      R = 0;
    b.fill(0);
    for (let A = 0; A < 4; A++) {
      let F = m.si[M * 4 + A],
        H = m.sw[M * 4 + A];
      F >= 5 ? (b[F >= 20 ? ((F - 20) / 3) | 0 : ((F - 5) / 3) | 0] += H) : (R += H);
    }
    let z = dD(_),
      I = (z[1] - w) * R,
      L = z[0] * R,
      U = S * R,
      k = Math.max(-1, Math.min(1, _ / 0.045)) * R,
      C = Math.max(-1, Math.min(1, _ / 0.045));
    for (let A = 0; A < 5; A++)
      if (b[A] > 0) {
        let F = pD(A, _, T, w),
          H = F[1],
          N = F[2];
        if (A === 0) {
          let Z = Qa(0.55, 1.05, F[0] / t0[0].len[0]);
          ((H = S + (H - S) * Z), (N = C + (N - C) * Z));
        }
        ((I += F[0] * b[A]), (L += A * b[A]), (U += H * b[A]), (k += N * b[A]));
      }
    ((m.rest[M * 4] = _),
      (m.rest[M * 4 + 1] = T),
      (m.rest[M * 4 + 2] = w),
      (m.rest[M * 4 + 3] = 0),
      (m.hand[M * 4] = I),
      (m.hand[M * 4 + 1] = L),
      (m.hand[M * 4 + 2] = U),
      (m.hand[M * 4 + 3] = k));
  }
  {
    let M = new Int32Array(d),
      _ = [];
    for (let S = 0; S < d; S++) M[S] = S;
    let T = (S) => {
      for (; M[S] !== S;) S = M[S] = M[M[S]];
      return S;
    };
    for (let S = 0; S < p.length; S += 3)
      for (let R = 0; R < 3; R++) {
        let z = T(p[S + R]),
          I = T(p[S + ((R + 1) % 3)]);
        z !== I &&
          Math.hypot(h[z * 3] - h[I * 3], h[z * 3 + 1] - h[I * 3 + 1], h[z * 3 + 2] - h[I * 3 + 2]) < 25e-5 &&
          (M[Math.max(z, I)] = Math.min(z, I));
      }
    let w = new Int32Array(d).fill(-1);
    for (let S = 0; S < d; S++) T(S) === S && ((w[S] = _.length), _.push(S));
    if (_.length < d) {
      let S = [];
      for (let R = 0; R < p.length; R += 3) {
        let z = w[T(p[R])],
          I = w[T(p[R + 1])],
          L = w[T(p[R + 2])];
        z !== I && I !== L && z !== L && S.push(z, I, L);
      }
      p.length = 0;
      for (let R of S) p.push(R);
      for (let [R, z] of [
        [h, 3],
        [m.nrm, 3],
        [m.si, 4],
        [m.sw, 4],
        [m.rest, 4],
        [m.hand, 4],
      ]) {
        for (let I = 0; I < _.length; I++) for (let L = 0; L < z; L++) R[I * z + L] = R[_[I] * z + L];
        R.length = _.length * z;
      }
    }
  }
  let g = h.length / 3,
    E = p.length / 3;
  return (
    mD(m),
    (d5 = {
      position: Float32Array.from(m.pos),
      normal: Float32Array.from(m.nrm),
      skinIndex: Uint16Array.from(m.si),
      skinWeight: Float32Array.from(m.sw),
      rest: Float32Array.from(m.rest),
      hand: Float32Array.from(m.hand),
      index: Uint32Array.from(m.idx),
      vertexCount: m.pos.length / 3,
      triCount: m.idx.length / 3,
      gloveVerts: g,
      gloveTris: E,
      evals: xy,
      ms: performance.now() - e,
    }),
    d5
  );
}
function qE(n) {
  let e = Float32Array.from(n.position),
    t = Float32Array.from(n.normal),
    i = Uint32Array.from(n.index);
  for (let s = 0; s < e.length; s += 3) ((e[s] = -e[s]), (t[s] = -t[s]));
  for (let s = 0; s < i.length; s += 3) {
    let o = i[s + 1];
    ((i[s + 1] = i[s + 2]), (i[s + 2] = o));
  }
  return { ...n, position: e, normal: t, index: i };
}
var D1 = K,
  _y = St,
  ZE = Je,
  mi = (n, e, t) => new D1(n, e, t);
function Ch(n, e, t) {
  let i = e.clone().normalize(),
    s = t.clone().negate();
  s.addScaledVector(i, -s.dot(i)).normalize();
  let o = new D1().crossVectors(i, s);
  return { p: n.clone(), q: new _y().setFromRotationMatrix(new ZE().makeBasis(o, i, s)) };
}
function z1(n, e, t, i, s, o, r, a) {
  return mn(n.toArray(), [s, o, r], new _y().setFromRotationMatrix(new ZE().makeBasis(e, t, i)), a);
}
var XE = mi(0, 1, 0),
  nn = {};
function tc(n) {
  let e = mi(Math.cos(n.tilt), 0, Math.sin(n.tilt)),
    t = mi(Math.sin(n.tilt), 0, -Math.cos(n.tilt)),
    i = mi(...n.web),
    s = Math.cos(n.roll),
    o = Math.sin(n.roll),
    r = t.clone().multiplyScalar(s).addScaledVector(XE, -o),
    a = t.clone().multiplyScalar(-o).addScaledVector(XE, -s),
    l = n.roll >= 0 ? i.clone() : i.clone().addScaledVector(t, n.depth).addScaledVector(r, -n.depth),
    c = n.pad || [0, 0, 0];
  l.addScaledVector(e, -(n.drop || 0)).addScaledVector(a, c[0]);
  let u = l
      .clone()
      .addScaledVector(e, n.len / 2 - 0.004)
      .addScaledVector(r, n.depth / 2)
      .addScaledVector(a, n.width / 2),
    f = a.clone().negate(),
    h = [z1(u, e, f, r.clone().negate(), n.len / 2, n.width / 2, n.depth / 2, n.round)];
  if (n.pad) {
    let y = n.pad[2],
      b = n.len - 0.004 - y;
    h.push(
      z1(
        l
          .clone()
          .addScaledVector(e, y + b / 2)
          .addScaledVector(r, (n.depth + c[1]) / 2)
          .addScaledVector(a, (n.width - c[0]) / 2),
        e,
        f,
        r.clone().negate(),
        b / 2,
        (n.width + c[0]) / 2,
        (n.depth + c[1]) / 2,
        n.round + 0.003,
      ),
    );
  }
  let p = e.clone().multiplyScalar(-Math.cos(n.rake)).addScaledVector(r, -Math.sin(n.rake)),
    d = r.clone().multiplyScalar(Math.cos(n.rake)).addScaledVector(e, -Math.sin(n.rake)),
    m = l
      .clone()
      .addScaledVector(a, n.width / 2)
      .addScaledVector(e, -0.004),
    x = (y, b) => m.clone().addScaledVector(d, y).addScaledVector(p, b);
  (h.push(
    z1(
      x((n.top[0] + n.top[1]) / 2, n.top[2] + n.top[3] / 2),
      p.clone().negate(),
      f,
      d.clone().negate(),
      n.top[3] / 2,
      n.topW / 2,
      (n.top[1] - n.top[0]) / 2,
      0.004,
    ),
  ),
    h.push(vs(x(n.guard[0], n.guard[2]).toArray(), x(n.guard[1], n.guard[2]).toArray(), 0.0035)));
  let v = x(n.trigger[0], n.trigger[1]);
  return {
    colliders: h,
    frame: Ch(m, p, d),
    trigger: [v.clone().addScaledVector(a, -0.004).toArray(), v.clone().addScaledVector(a, 0.004).toArray()],
    a: e,
    f: r,
    n: a,
  };
}
var YE = [0.1, 1.62, 1.02, 0],
  el = [1.55, 1.78, 1.08, 0],
  gD = [0.1, 1.62, 1.02, -0.1],
  y5 = [1.55, 1.78, 1.08, -0.1],
  b5 = d0({ thumb: [1.3, 0, 0, 1], index: [-0.45, 0.1, 0.06, 0.36], middle: gD, ring: YE, little: YE }),
  I1 = tc({
    web: [-0.0335, -0.012, -0.045],
    tilt: 0.22,
    roll: -0.3,
    drop: 0.012,
    rake: 0.3,
    len: 0.094,
    width: 0.028,
    depth: 0.045,
    round: 0.009,
    top: [0.012, 0.2, 0.005, 0.04],
    topW: 0.034,
    guard: [0.036, 0.1, -0.024],
    trigger: [0.084, -0.01],
  }),
  jE = [1.3, 0.55, 0.6, -0.1],
  wy = [0.8, 0.1, 0.06, 0.36];
nn.rifle_grip = {
  ...I1,
  about:
    "firing hand on an AR-style pistol grip, index straight along the receiver. Frame: origin at the top rear of the grip (where the web of the thumb sits), +Y up, -Z muzzle.",
  fit: { from: b5, to: d0({ thumb: jE, index: wy, middle: y5, ring: el, little: el }) },
};
nn.trigger = {
  ...I1,
  about:
    "same grip with the index pad on the trigger (colliders include the trigger as a thin bar). setTrigger(0..1) pulls.",
  colliders: I1.colliders.concat([vs(I1.trigger[0], I1.trigger[1], 0.0032)]),
  fit: {
    from: d0({ index: [-0.25, 0.2, 0.1, 0.16] }, b5),
    to: d0({ thumb: jE, index: [0.34, 1.6, 0.95, 0.2], middle: y5, ring: el, little: el }),
  },
};
var KE = tc({
  web: [-0.0335, -0.012, -0.045],
  tilt: 0.16,
  roll: -0.2,
  drop: 0.008,
  rake: 0.31,
  len: 0.1,
  width: 0.03,
  depth: 0.05,
  round: 0.011,
  top: [0.012, 0.15, 0.004, 0.032],
  topW: 0.027,
  guard: [0.04, 0.096, -0.03],
  trigger: [0.082, -0.013],
});
nn.pistol_grip = {
  ...KE,
  about:
    "high firing grip on a service pistol, index straight along the frame. Frame: origin at the top of the backstrap under the beavertail, +Y up, -Z muzzle.",
  fit: { from: b5, to: d0({ thumb: [0.95, 0.18, 0.22, 0.3], index: wy, middle: y5, ring: el, little: el }) },
};
nn.slide_stop = {
  ...KE,
  about:
    "pistol_grip with the thumb pressing the slide stop down (the lever sits on the left of the frame above the trigger).",
  fit: { from: b5, to: d0({ thumb: [1.15, 0.52, 0.66, 0.34], index: wy, middle: y5, ring: el, little: el }) },
};
{
  let n = tc({
    web: [-0.0335, -0.012, -0.029],
    tilt: -0.45,
    roll: 0,
    drop: 0.016,
    pad: [0.014, 0.017, 0.03],
    rake: 0.31,
    len: 0.1,
    width: 0.03,
    depth: 0.05,
    round: 0.014,
    top: [0.012, 0.15, 0.004, 0.032],
    topW: 0.027,
    guard: [0.04, 0.096, -0.03],
    trigger: [0.082, -0.013],
  });
  nn.pistol_support = {
    ...n,
    about:
      "support hand wrapped over the firing hand's fingers (the grip shape is padded by those fingers), thumb forward along the frame. Frame: the SAME part frame as pistol_grip (the pistol's tang), so both hands take one frame.",
    fit: {
      from: d0({ thumb: [0, -0.1, -0.1, 0.7], fingers: [-0.2, 1.1, 0.6, 0] }),
      to: d0({ thumb: [0.6, 0.2, 0.2, 0.7], fingers: el }),
    },
  };
}
{
  let n = mi(-0.05, -0.0315, -0.078),
    e = mi(0.042, -0.0315, -0.066),
    t = n.clone().sub(e).normalize(),
    i = mi(0.1, -0.5, -0.86);
  i.addScaledVector(t, -i.dot(t)).normalize();
  let s = new D1().crossVectors(i, t);
  nn.foregrip = {
    colliders: [
      vs(n.toArray(), e.toArray(), 0.0165),
      z1(n.clone().addScaledVector(t, 0.03), t, s, i, 0.021, 0.022, 0.1, 0.006),
    ],
    frame: Ch(n.clone().addScaledVector(t, 0.009), t, i),
    about:
      "fist round a vertical foregrip. Frame: origin at the top of the grip where it meets the handguard, +Y up along the grip, -Z muzzle (the hand may be turned about +Y freely).",
    fit: {
      from: d0({ thumb: [1.25, 0, 0, 0.85], fingers: [-0.05, 0.04, 0.02, 0] }),
      to: d0({ thumb: [1.25, 0.55, 0.7, -0.12], fingers: [1.5, 1.8, 1.1, -0.02] }),
    },
  };
}
{
  let n = mi(0, -0.0375, -0.082);
  nn.handguard = {
    colliders: [mn(n.toArray(), [0.09, 0.0225, 0.0225], null, 0.012)],
    frame: Ch(n, mi(0, -1, 0), mi(-1, 0, 0)),
    about:
      "support hand cupped under a ~45 mm handguard, fingers up the far side, thumb along the near side pointing at the muzzle. Frame: origin on the handguard's centre line under the middle of the palm, +Y up, -Z muzzle.",
    fit: {
      from: d0({ thumb: [0.25, -0.1, -0.2, 1], fingers: [-0.05, 0.04, 0.02, 0.04] }),
      to: d0({ thumb: [1.2, 0.3, 0.35, 1], fingers: [1.5, 1.6, 1, 0] }),
    },
  };
}
{
  let n = mi(0.004, -0.1035, -0.059);
  nn.mag_cup = {
    colliders: [mn(n.toArray(), [0.012, 0.09, 0.031], null, 0.003)],
    frame: Ch(mi(0.004, -0.0135, -0.059), mi(0, -1, 0), mi(0, 0, -1)),
    about:
      "palm up under a magazine base plate, fingers up its front face, thumb up its side. Frame: origin at the centre of the base plate, +Y along the magazine toward the gun, -Z the magazine's front (bullet noses).",
    fit: {
      from: d0({ thumb: [0.9, 0, 0, 0.9], fingers: [0.2, 0.05, 0.02, 0] }),
      to: d0({
        thumb: [1.3, 0.3, 0.3, -0.1],
        index: [1.42, 0.3, 0.2, 0],
        middle: [1.6, 0.3, 0.2, 0],
        ring: [1.6, 0.3, 0.2, 0],
        little: [1.36, 0.34, 0.22, 0],
      }),
    },
  };
}
{
  let e = mi(0, Math.cos(0.95), Math.sin(0.95)),
    t = mi(0, -Math.sin(0.95), Math.cos(0.95)),
    i = mi(-0.006, -0.05, -0.088);
  nn.mag_pinch = {
    colliders: [z1(i, mi(1, 0, 0), e, t, 0.09, 0.012, 0.031, 0.003)],
    frame: Ch(i, mi(-1, 0, 0), t.clone().negate()),
    about:
      "a magazine held by its flat sides between the thumb and the fingers. Frame: origin at the middle of the magazine body, +Y toward its feed lips, -Z its front.",
    fit: {
      from: d0({ thumb: [0.55, -0.1, -0.2, 1], fingers: [0.35, 0.1, 0.05, 0] }),
      to: d0({ thumb: [1.25, 0.5, 0.5, 0.1], fingers: [1.3, 1.1, 0.6, 0] }),
    },
  };
}
{
  let n = d0({ fingers: [0.3, 1.25, 0.85, 0] }),
    e = ra(n, tr()),
    t = e.j[5].clone().lerp(e.j[6], 0.62),
    i = e.j[9].clone().lerp(e.j[10], 0.62),
    s = mi(0, -1, 0).applyQuaternion(e.q[4]),
    o = t.clone().addScaledVector(s, t0[1].rad[1] + 0.006),
    r = i.clone().addScaledVector(mi(0, -1, 0).applyQuaternion(e.q[7]), t0[2].rad[1] + 0.006),
    a = r.clone().sub(o).normalize();
  (o.addScaledVector(a, -0.016), r.addScaledVector(a, 0.014));
  let l = o.clone().add(r).multiplyScalar(0.5),
    c = mi(0, 0, 1).applyQuaternion(e.q[4]).negate();
  nn.charging_handle = {
    colliders: [vs(o.toArray(), r.toArray(), 0.005)],
    frame: Ch(l, new D1().crossVectors(a, c), c.clone()),
    about:
      "index and middle fingers hooked over an AR charging handle, the others folded. Frame: origin at the middle of the handle, +Y up, -Z muzzle (rack by moving the hand along +Z of the part).",
    fit: {
      digits: [1, 2],
      rest: d0({ thumb: [0.25, 0.2, 0.3, 0.45], ring: [1.3, 1.55, 0.9, 0], little: [1.3, 1.5, 0.85, -0.04] }),
      from: d0({ fingers: [0.3, 0.35, 0.2, 0] }),
      to: d0({ fingers: [0.3, 1.8, 1.25, 0] }),
    },
  };
}
var $E = new _y(),
  xD = new D1();
function M5(n, e, t, i, s) {
  let o = nn[n];
  if (!o) throw new Error('weapon_hands: unknown grip "' + n + '"');
  return (
    $E.copy(o.frame.q).invert(),
    s.copy(t).multiply($E),
    i.copy(xD.copy(o.frame.p).negate().applyQuaternion(s)).add(e),
    i
  );
}
var vD = {
  from: d0({ thumb: [1.3, 0, 0, 0.95] }, di.open),
  to: d0({
    thumb: [1.15, 0.75, 0.95, 0.1],
    index: [1.5, 1.9, 1.3, -0.04],
    middle: [1.52, 1.9, 1.3, 0],
    ring: [1.54, 1.9, 1.3, -0.03],
    little: [1.56, 1.9, 1.3, -0.08],
  }),
};
function Ey() {
  let n = { fist: Jl([], { ...vD, palm: Fr }) };
  for (let e in nn) n[e] = Jl(nn[e].colliders, { ...nn[e].fit, palm: Fr });
  return n;
}
function JE(n = Ey()) {
  for (let e in n) di[e] = n[e];
  return di;
}
var zy = {};
ar(zy, {
  ARM: () => Cu,
  BONE: () => l0,
  BONE_NAMES: () => T1,
  COLORS: () => Ay,
  DEFAULT_POLE: () => S5,
  DIGITS: () => t0,
  DIGIT_NAMES: () => Eh,
  GRIPS: () => nn,
  LIMITS: () => xs,
  POSES: () => di,
  REST: () => jl,
  SHOULDER: () => er,
  TRIGGER_PULL: () => oS,
  TWIST_SHARE: () => Iy,
  WETNESS: () => kh,
  WRIST_LIMITS: () => sS,
  armGeometry: () => aS,
  armMaterial: () => lS,
  box: () => mn,
  capsule: () => vs,
  clampPose: () => ly,
  createArm: () => Fh,
  fitGrip: () => rS,
  fitReferencePoses: () => Ey,
  handSocket: () => M5,
  lerpPose: () => tn,
  limitViolation: () => LE,
  makePose: () => d0,
  mirrorColliders: () => Lh,
  penetration: () => Kl,
  selfPenetration: () => wD,
  showcase: () => TD,
  transformColliders: () => Th,
});
var Ay = {
    olive: [0.15, 0.156, 0.094],
    gusset: [0.066, 0.071, 0.05],
    tan: [0.33, 0.245, 0.14],
    tanDark: [0.235, 0.172, 0.1],
    rubber: [0.06, 0.062, 0.068],
    stitch: [0.5, 0.44, 0.3],
    cuff: [0.062, 0.066, 0.056],
    strap: [0.036, 0.038, 0.04],
    tab: [0.56, 0.15, 0.03],
    navy: [0.046, 0.068, 0.106],
    hem: [0.028, 0.04, 0.062],
    orange: [0.5, 0.145, 0.028],
    refl: [0.42, 0.42, 0.4],
  },
  kh = { value: 0.7 },
  ys = Ay,
  L1 = t0.map((n) => [n.len[0], n.len[0] + n.len[1], n.total]),
  Ty = P1.web,
  yD = Ty.c.map((n, e) => n - Ty.ab[e] * 0.009),
  Du = Ty.ab.map((n) => n * 0.018),
  bD = Du[0] * Du[0] + Du[1] * Du[1] + Du[2] * Du[2],
  nc = P1.guard.map((n) => [
    n.c[0],
    n.c[1],
    n.c[2],
    Math.cos(n.yaw),
    Math.sin(n.yaw),
    1 / (n.r[0] + 0.001),
    1 / (n.r[1] + 0.0035),
    1 / (n.r[2] + 0.001),
  ]),
  _5 = [0.0165, -0.037, 0.02, 0.028],
  w5 = [-0.047, 0.0085, 0.22];
var En = (n) => {
    let e = (+n).toPrecision(6).replace(/\.?0+$/, "");
    return /[.e]/.test(e) ? e : e + ".0";
  },
  Ui = (n) => `vec3(${n.map(En).join(", ")})`,
  Sy = (n) =>
    `(F < 0.5 ? ${En(L1[0][n])} : F < 1.5 ? ${En(L1[1][n])} : F < 2.5 ? ${En(L1[2][n])} : F < 3.5 ? ${En(L1[3][n])} : ${En(L1[4][n])})`,
  MD = `
float aBand(float x, float a, float b, float w) { return smoothstep(a - w, a, x) * (1.0 - smoothstep(b, b + w, x)); }
float aHash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float aNoise(vec3 x) { vec3 i = floor(x), q = fract(x); q = q * q * (3.0 - 2.0 * q);
  return mix(mix(mix(aHash(i), aHash(i + vec3(1, 0, 0)), q.x), mix(aHash(i + vec3(0, 1, 0)), aHash(i + vec3(1, 1, 0)), q.x), q.y),
             mix(mix(aHash(i + vec3(0, 0, 1)), aHash(i + vec3(1, 0, 1)), q.x), mix(aHash(i + vec3(0, 1, 1)), aHash(i + vec3(1, 1, 1)), q.x), q.y), q.z); }
// hc = (A, F, D, S), rs = rest position + zone. Returns albedo; rough, h (metres), kind as in surfaceJS.
vec3 armSurface(vec4 hc, vec4 rs, float gD, out float rough, out float h, out float kind) {
  float A = hc.x, F = hc.y, D = hc.z, S = hc.w, x = rs.x, y = rs.y, z = rs.z; vec3 col; h = 0.0;
  if (rs.w > 0.5) {
    float ang = atan(D, S);
    col = ${Ui(ys.navy)}; rough = 0.50; kind = 4.0;
    col *= 0.80 + 0.26 * smoothstep(-0.9, 0.6, F);
    float bandM = aBand(A, 0.128, 0.172, 0.0012), refl = aBand(A, 0.1445, 0.1555, 0.0008);
    col = mix(col, ${Ui(ys.orange)}, bandM); col = mix(col, ${Ui(ys.refl)}, refl); rough = mix(rough, 0.62, bandM); rough = mix(rough, 0.30, refl); kind = mix(kind, 5.0, refl);
    h += 0.00035 * bandM + 0.00015 * refl;
    float edge = aBand(A, 0.1268, 0.1292, 0.0006) + aBand(A, 0.1708, 0.1732, 0.0006);
    col = mix(col, ${Ui(ys.stitch)}, 0.55 * edge * step(fract(ang * 9.5), 0.62));
    float hem = 1.0 - smoothstep(0.0655, 0.0675, A), rib = 0.5 + 0.5 * cos(ang * 44.0);
    col = mix(col, ${Ui(ys.hem)}, hem); col *= mix(1.0, 0.62 + 0.5 * rib, hem); h += 0.0007 * rib * hem; rough = mix(rough, 0.82, hem); kind = mix(kind, 3.0, hem);
    float sa = atan(sin(ang + 1.9), cos(ang + 1.9)) / 0.045, seam = exp(-sa * sa) * (1.0 - hem);
    rough = mix(rough, 0.34, seam * 0.8); col *= 1.0 - 0.25 * seam;
  } else {
    float j1 = ${Sy(0)}, j2 = ${Sy(1)}, j3 = ${Sy(2)};
    float u = A < j1 ? A / j1 : A < j2 ? 1.0 + (A - j1) / (j2 - j1) : 2.0 + (A - j2) / (j3 - j2);
    float thumb = 1.0 - smoothstep(0.35, 0.65, F), digit = smoothstep(0.003, 0.010, A), cuff = smoothstep(0.0045, 0.0060, z);
    float sw = 0.025 + 0.31 * digit * mix(1.0, smoothstep(0.9, 1.15, u), thumb);
    float back = smoothstep(sw - 0.035, sw + 0.035, D), palmar = 1.0 - smoothstep(-sw - 0.035, -sw + 0.035, D), side = 1.0 - back - palmar;
    float r = length(rs.xyz);
    col = ${Ui(ys.olive)}; rough = 0.92; kind = 0.0;
    col = mix(col, ${Ui(ys.gusset)}, side); rough = mix(rough, 0.95, side);
    col = mix(col, ${Ui(ys.tan)}, palmar); rough = mix(rough, 0.66, palmar); kind = mix(kind, 1.0, palmar);
    float cap = smoothstep(2.40, 2.46, u) * (1.0 - palmar);
    col = mix(col, ${Ui(ys.tan)}, cap); rough = mix(rough, 0.66, cap); kind = mix(kind, 1.0, cap);
    float ex = (x - ${En(_5[0])}) / ${En(_5[2])}, ez = (z - ${En(_5[1])}) / ${En(_5[3])}, he = sqrt(ex * ex + ez * ez), heelOn = palmar * (1.0 - digit);
    float heel = (1.0 - smoothstep(0.94, 1.0, he)) * heelOn;
    vec3 wv = rs.xyz - ${Ui(yD)}, sdv = ${Ui(Du)}; float wt = clamp(dot(wv, sdv) / ${En(bD)}, 0.0, 1.0);
    float sdist = length(wv - sdv * wt), saddle = (1.0 - smoothstep(0.0158, 0.0168, sdist)) * (1.0 - smoothstep(0.30, 0.50, D));
    float reinf = max(heel, saddle) * (1.0 - cuff);
    col = mix(col, ${Ui(ys.tanDark)}, reinf); rough = mix(rough, 0.76, reinf); h += 0.0005 * reinf; kind = mix(kind, 1.0, reinf);
    float prow = max(aBand(he, 0.86, 0.89, 0.012) * heelOn, aBand(sdist, 0.0138, 0.0144, 0.0003) * (1.0 - smoothstep(-0.25, -0.05, D))) * (1.0 - cuff);
    float ge = 9.0, gE; vec3 gv; vec2 gl = vec2(0.0), gL;
${nc.map(
  (n) =>
    `    gv = rs.xyz - ${Ui(n.slice(0, 3))}; gL = vec2(gv.x * ${En(n[3])} - gv.z * ${En(n[4])}, gv.x * ${En(n[4])} + gv.z * ${En(n[3])}); gE = length(vec3(gL.x * ${En(n[5])}, gv.y * ${En(n[6])}, gL.y * ${En(n[7])})); if (gE < ge) { ge = gE; gl = gL; }`,
).join(`
`)}
    float gs = 9.0; vec2 gp, gb;
${[0, 1, 2].map(
  (n) =>
    `    gp = rs.xz - vec2(${En(nc[n][0])}, ${En(nc[n][2] + 0.0045)}); gb = vec2(${En(nc[n + 1][0] - nc[n][0])}, ${En(nc[n + 1][2] - nc[n][2])}); gs = min(gs, length(gp - gb * clamp(dot(gp, gb) / dot(gb, gb), 0.0, 1.0)));`,
).join(`
`)}
    float lobe = clamp(1.15 - ge, 0.0, 1.0), guard = max(1.0 - smoothstep(0.94, 1.0, ge), (1.0 - smoothstep(0.0066, 0.0074, gs)) * smoothstep(0.004, 0.006, y - ${En(nc[1][1] - 0.011)})) * smoothstep(0.15, 0.35, D);
    float top = smoothstep(0.835, 0.875, D), fs = fract(u);
    float ribs = aBand(fs, 0.24, 0.80, 0.02) * (1.0 - 0.85 * (aBand(fs, 0.405, 0.435, 0.008) + aBand(fs, 0.605, 0.635, 0.008)));
    float bars = top * ribs * (u < 2.0 ? 1.0 : 0.0) * (u < 1.0 ? 1.0 - thumb : 1.0) * digit;
    float rz = (${En(w5[0])} + ${En(w5[2])} * x - z) / ${En(w5[1])}, ri = clamp(floor(rz + 0.5), 0.0, 2.0);
    float plate = aBand((rz - ri) * ${En(w5[1])}, -0.0016, 0.0016, 0.0006) * aBand(x, -0.0175 + 0.004 * ri, 0.0200 - 0.002 * ri, 0.0012) * smoothstep(0.62, 0.70, D) * (1.0 - digit);
    float rub = max(guard, max(bars, plate));
    col = mix(col, ${Ui(ys.rubber)}, rub); rough = mix(rough, 0.46, rub); kind = mix(kind, 2.0, rub);
    float rim = aBand(ge, 0.80, 0.87, 0.02) * guard;
    float slot = (aBand(gl.y, -0.0052, -0.0036, 0.0004) + aBand(gl.y, 0.0012, 0.0028, 0.0004)) * aBand(gl.x, -0.0052, 0.0052, 0.0006) * (1.0 - smoothstep(0.70, 0.80, ge)) * guard;
    h += 0.0011 * bars + 0.0010 * plate + 0.0006 * guard * (0.4 + 0.6 * lobe) - 0.00035 * rim - 0.0006 * slot;
    col *= (1.0 + 0.5 * guard * lobe * lobe) * (1.0 - 0.3 * rim) * (1.0 - 0.55 * slot);
    float dash = step(fract(r / 0.0024), 0.60), free = (1.0 - rub) * (1.0 - cuff) * (1.0 - saddle);
    float gd = clamp(gD, 25.0, 700.0), sA = abs(D - sw) / gd, sB = abs(D + sw) / gd, sd = min(sA, sB), groove = (1.0 - smoothstep(0.0, 0.0006, sd)) * free;
    float row = aBand(sd, 0.0010, 0.0016, 0.00025) * free * (sA < sB ? step(sw, D) : step(D, -sw));
    float cs = abs(u - 2.43) * (j3 - j2), capSeam = (1.0 - smoothstep(0.0, 0.0006, cs)) * (1.0 - palmar);
    float capRow = aBand(cs, 0.0010, 0.0016, 0.00025) * (1.0 - palmar) * step(fract(S * 5.5 + D * 2.0), 0.6);
    float gr = max(groove, capSeam); h -= 0.00045 * gr; col *= 1.0 - 0.45 * gr;
    float st = max(row * dash, max(capRow, prow * 0.55)); col = mix(col, ${Ui(ys.stitch)}, 0.85 * st); h += 0.00022 * st;
    float c1 = (A - j1) / 0.0013, c2 = (A - j2) / 0.0013, c0 = (A - 0.0135) / 0.0014;
    float cre = (exp(-c1 * c1) + exp(-c2 * c2)) * digit, root = exp(-c0 * c0) * (1.0 - thumb) * palmar;
    h -= 0.0006 * (cre * palmar + root) + 0.00025 * cre * back * (1.0 - rub); col *= 1.0 - 0.35 * (cre * palmar + root);
    float ang = atan(y, x), rib = 0.5 + 0.5 * cos(ang * 46.0);
    col = mix(col, ${Ui(ys.cuff)}, cuff); col *= mix(1.0, 0.70 + 0.45 * rib, cuff); h = mix(h, 0.0005 * rib, cuff); rough = mix(rough, 0.88, cuff); kind = mix(kind, 3.0, cuff);
    float strap = aBand(z, 0.0165, 0.0345, 0.0005) * smoothstep(-0.55, -0.45, D) * cuff;
    col = mix(col, ${Ui(ys.strap)}, strap); h = mix(h, 0.0012, strap); rough = mix(rough, 0.80, strap); kind = mix(kind, 0.0, strap);
    float tabE = strap * aBand(x, 0.0080, 0.0280, 0.0008) * smoothstep(0.2, 0.3, D); col = mix(col, ${Ui(ys.rubber)}, tabE); h += 0.0009 * tabE; rough = mix(rough, 0.45, tabE); kind = mix(kind, 2.0, tabE);
    float srow = strap * (1.0 - tabE) * (aBand(z, 0.0176, 0.0186, 0.0003) + aBand(z, 0.0324, 0.0334, 0.0003)) * step(fract(ang * 14.0), 0.6); col = mix(col, ${Ui(ys.stitch)}, 0.8 * srow);
    float tab = aBand(z, 0.0078, 0.0140, 0.0003) * aBand(x, -0.0225, -0.0090, 0.0005) * smoothstep(0.3, 0.4, D); col = mix(col, ${Ui(ys.tab)}, tab); h += 0.0006 * tab; rough = mix(rough, 0.7, tab); kind = mix(kind, 0.0, tab);
    col *= 1.0 - 0.4 * aBand(z, 0.0040, 0.0064, 0.0006);
  }
  return col;
}
// sub-millimetre detail by kind: weave (0), pebbled grain (1), moulded rubber (2), knit rib (3), waxed ripstop + beads (4), glass bead tape (5)
vec3 armMicro(vec3 col, vec4 hc, vec4 rs, vec3 rn, float kind, float wet, inout float rough, inout float h) {
  vec3 p = rs.xyz, an = abs(rn); an = an * an; an /= an.x + an.y + an.z + 1e-5;
  float px = max(length(dFdx(p)), length(dFdy(p))), fine = 1.0 - smoothstep(0.00018, 0.00050, px);      // fade detail the pixels cannot hold
  float wf = 5712.0, weave = (sin(p.y * wf) * sin(p.z * wf)) * an.x + (sin(p.x * wf) * sin(p.z * wf)) * an.y + (sin(p.x * wf) * sin(p.y * wf)) * an.z;
  float n1 = aNoise(p * 950.0), n2 = aNoise(p * 2300.0 + 7.3), big = aNoise(p * 90.0 + 3.1);
  float kFab = 1.0 - min(1.0, abs(kind - 0.0)), kLea = 1.0 - min(1.0, abs(kind - 1.0)), kRub = 1.0 - min(1.0, abs(kind - 2.0)), kRib = 1.0 - min(1.0, abs(kind - 3.0)), kShell = 1.0 - min(1.0, abs(kind - 4.0)), kRefl = 1.0 - min(1.0, abs(kind - 5.0));
  h += fine * (kFab * 0.00005 * weave + kLea * 0.00011 * (n1 * 0.7 + n2 * 0.3 - 0.5) + kRub * 0.00003 * (n2 - 0.5) + kRib * 0.00006 * weave + kShell * 0.000035 * weave + kRefl * 0.00004 * (n2 - 0.5));
  col *= 1.0 + fine * (kFab * 0.06 * weave + kLea * 0.16 * (n1 - 0.5) + kRib * 0.08 * weave + kShell * 0.04 * weave) + (big - 0.5) * (0.16 * kLea + 0.10 * kFab + 0.10 * kShell + 0.06 * kRub);
  rough += (big - 0.5) * (0.10 * kLea + 0.10 * kShell + 0.12 * kRub) + fine * (n1 - 0.5) * 0.10 * kLea;
  // rain beads on the shell (laid out in the sleeve's own angle / length coordinates) and, sparser, on the rubber
  if (wet > 0.01 && (kShell + kRefl + kRub) > 0.3) {
    vec2 q = rs.w > 0.5 ? vec2(atan(hc.z, hc.w) * 0.046, hc.x) : vec2(dot(p, vec3(0.8, 0.0, 0.6)), dot(p, vec3(-0.42, 0.7, 0.57)));
    float bead = 0.0, wetR = 0.0;
    for (int o = 0; o < 2; o++) {
      float cell = o == 0 ? 0.0085 : 0.0041; vec2 g = q / cell + float(o) * 13.7, id = floor(g), fr = fract(g);
      float r1 = aHash(vec3(id, 1.0 + float(o))), r2 = aHash(vec3(id, 5.0)), r3 = aHash(vec3(id, 9.0));
      float rad = (o == 0 ? 0.0019 : 0.0010) * (0.55 + 0.6 * r3), on = step(r1, (o == 0 ? 0.42 : 0.5) * wet * (rs.w > 0.5 ? 1.0 : 0.5));
      float d = length((fr - (0.25 + 0.5 * vec2(r2, r3))) * cell) / rad;
      bead = max(bead, on * sqrt(max(0.0, 1.0 - d * d)) * rad * 0.55); wetR = max(wetR, on * (1.0 - smoothstep(0.85, 1.0, d)));
    }
    h += bead; rough = mix(rough, 0.07, wetR); col *= 1.0 - 0.18 * wetR;
  }
  rough = clamp(rough, 0.05, 1.0);
  return col;
}
vec3 armBump(vec3 N, vec3 vp, float h) {
  vec3 dpx = dFdx(vp), dpy = dFdy(vp), r1 = cross(dpy, N), r2 = cross(N, dpx);
  float det = dot(dpx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * N - g);
}
`;
function QE(n) {
  let e = new n.MeshStandardMaterial({ color: 16777215, roughness: 0.8, metalness: 0 });
  return (
    (e.name = "saltline_arm"),
    (e.onBeforeCompile = (t) => {
      ((t.uniforms.uArmWet = kh),
        (t.vertexShader = t.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
attribute vec4 aRest; attribute vec4 aHand; varying vec4 vArmRest; varying vec4 vArmHand; varying vec3 vArmN;`,
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
vArmRest = aRest; vArmHand = aHand; vArmN = normal;`,
          )),
        (t.fragmentShader = t.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
uniform float uArmWet; varying vec4 vArmRest; varying vec4 vArmHand; varying vec3 vArmN;
` + MD,
          )
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
  vec3 armPx = dFdx(-vViewPosition), armPy = dFdy(-vViewPosition), armNg = normalize(cross(armPx, armPy)), armR1 = cross(armPy, armNg), armR2 = cross(armNg, armPx);
  float armGD = length(dFdx(vArmHand.z) * armR1 + dFdy(vArmHand.z) * armR2) / max(abs(dot(armPx, armR1)), 1e-12);
  float armRough, armH, armKind; vec3 armCol = armSurface(vArmHand, vArmRest, armGD, armRough, armH, armKind);
  armCol = armMicro(armCol, vArmHand, vArmRest, normalize(vArmN), armKind, uArmWet, armRough, armH);
  diffuseColor.rgb = armCol;`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
  roughnessFactor = armRough;`,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
  normal = armBump(normal, -vViewPosition, armH);`,
          )));
    }),
    (e.customProgramCacheKey = () => "saltline-arm-1"),
    e
  );
}
JE();
var U0 = K,
  la = St,
  iS = Je,
  nl = Cu.upper,
  Lu = Cu.fore,
  ic = Math.PI,
  Iy = [0.42, 0.84],
  sS = { flex: [-1.22, 1.4], deviation: [-0.61, 0.35], twist: [-1.66, 1.66] },
  S5 = { right: [0.8, -0.6, 0], left: [-0.8, -0.6, 0] },
  oS = [0.04, 0.22, 0.16, 0],
  _D = [0.16, 0.2, 0.2],
  wD = (n, e) => cy(n, Fr, e),
  rS = (n, e = {}) => Jl(n, e.palm === void 0 ? { ...e, palm: Fr } : e);
function Lh(n) {
  return n.map((e) =>
    e.type === "capsule"
      ? vs([-e.a[0], e.a[1], e.a[2]], [-e.b[0], e.b[1], e.b[2]], e.r)
      : mn([-e.c[0], e.c[1], e.c[2]], e.h, [e.q[0], -e.q[1], -e.q[2], e.q[3]], e.r),
  );
}
var Ry = {};
function aS(n = "right") {
  if (Ry[n]) return Ry[n];
  let e = n === "left" ? qE(My()) : My(),
    t = new pt();
  return (
    t.setAttribute("position", new nt(e.position, 3)),
    t.setAttribute("normal", new nt(e.normal, 3)),
    t.setAttribute("skinIndex", new nt(e.skinIndex, 4)),
    t.setAttribute("skinWeight", new nt(e.skinWeight, 4)),
    t.setAttribute("aRest", new nt(e.rest, 4)),
    t.setAttribute("aHand", new nt(e.hand, 4)),
    t.setIndex(new nt(e.index, 1)),
    (t.boundingSphere = new an(new U0(0, 0, 0.2), 0.7)),
    (t.boundingBox = new B0(new U0(-0.5, -0.5, -0.5), new U0(0.5, 0.5, 0.9))),
    (t.userData = { triCount: e.triCount, buildMs: e.ms }),
    (Ry[n] = t)
  );
}
var eS = null;
function lS() {
  return eS || (eS = QE(ut));
}
var F1 = new U0(),
  tS = new U0(),
  nS = new U0(),
  Nr = new U0(),
  tl = new U0(),
  Ph = new U0(),
  yo = new U0(),
  sr = new U0(),
  zh = new U0(),
  N1 = new U0(),
  Fu = new U0(),
  bs = new la(),
  ni = new la(),
  E5 = new la(),
  Cy = new la(),
  ky = new la(),
  Dh = new iS(),
  ED = new U0(),
  Py = new U0(0, 0, 1),
  SD = new _0(),
  Ih = (n, e) => (n.isVector3 ? e.copy(n) : e.set(n[0], n[1], n[2]));
function Fh(n, e = {}) {
  let t = e.side === "left" ? "left" : "right",
    i = t === "left" ? -1 : 1,
    s = new At();
  s.name = "arm-" + t;
  let o = T1.map((A) => {
      let F = new qr();
      return ((F.name = A), F);
    }),
    r = o,
    a = r[0],
    l = r[1],
    c = r[2],
    u = r[3],
    f = r[4];
  (s.add(a),
    a.add(l),
    l.add(c, u, f),
    l.position.set(0, 0, -nl),
    c.position.set(0, 0, -0.09),
    u.position.set(0, 0, -0.2),
    f.position.set(0, 0, -Lu));
  let h = [],
    p = [],
    d = [],
    m = [];
  for (let A = 0; A < 5; A++)
    for (let F = 0; F < 3; F++) {
      let H = r[l0.digit(A, F)],
        N = r[l0.helper(A, F)],
        Z = F ? r[l0.digit(A, F - 1)] : f,
        Q = t0[A];
      (Z.add(H, N),
        F ? H.position.set(0, 0, -Q.len[F - 1]) : H.position.set(Q.base[0] * i, Q.base[1], Q.base[2]),
        N.position.copy(H.position),
        m.push(H.position.clone()),
        h.push(_h(A, F, jl, new la())),
        p.push(H),
        d.push(N));
    }
  let x = (A) => (i < 0 && ((A.y = -A.y), (A.z = -A.z)), A),
    v = new Float32Array(Un),
    y = new Float32Array(Un),
    b = new Float32Array(5),
    g = new Float32Array(5),
    E = 0;
  function M() {
    for (let A = 0; A < Un; A++) y[A] = v[A];
    for (let A = 0; A < 4; A++) y[4 + A] += oS[A] * E;
    for (let A = 0; A < 5; A++) {
      let F = b[A];
      F !== 0 && ((y[A * 4 + 1] += F), (y[A * 4 + 2] += F * 0.6), A && (y[A * 4] += F * 0.4));
    }
    ly(y);
    for (let A = 0; A < 5; A++)
      for (let F = 0; F < 3; F++) {
        let H = A * 3 + F,
          N = p[H],
          Z = d[H];
        (x(_h(A, F, y, N.quaternion)), Z.quaternion.copy(x(bs.copy(h[H]))).slerp(N.quaternion, 0.5));
        let Q = A === 0 && F === 0 ? 0 : y[A * 4 + F] - jl[A * 4 + F],
          W = Math.sin(Math.min(Math.max(Q, 0), 2) * 0.5);
        (F1.set(0, _D[F] * t0[A].rad[F] * W * W, 0).applyQuaternion(Z.quaternion), Z.position.copy(m[H]).add(F1));
      }
  }
  function _(A) {
    for (let F = 0; F < Un; F++) v[F] = A[F];
  }
  let T = {
      reach: 0,
      wristFlex: 0,
      wristDeviation: 0,
      twist: 0,
      violation: 0,
      lean: 0,
      elbow: new U0(),
      shoulder: new U0(),
    },
    w = new U0(),
    S = new U0(),
    R = new la(),
    z = !1,
    I = { x: 0, y: 0, vx: 0, vy: 0 };
  function L(A, F, H, N, Z, Q) {
    (Ih(A, Nr),
      (Nr.x *= i),
      Ih(F, tl),
      (tl.x *= i),
      E5.copy(H),
      x(E5),
      N ? (Ih(N, sr), (sr.x *= i)) : sr.set(0.8, -0.6, 0),
      yo.subVectors(tl, Nr));
    let W = yo.length() || 1e-6;
    yo.multiplyScalar(1 / W);
    let J = (nl + Lu) * 0.999,
      G = Math.abs(nl - Lu) + 0.02,
      te = 0;
    W > J && Z > 0 && ((te = Math.min(Z, W - J)), Nr.addScaledVector(yo, te), (W -= te));
    let oe = Math.max(0, W - J);
    oe > 0 ? ((W = J), tl.copy(Nr).addScaledVector(yo, W)) : W < G && ((W = G), tl.copy(Nr).addScaledVector(yo, W));
    let ee = (W * W + nl * nl - Lu * Lu) / (2 * W),
      le = Math.sqrt(Math.max(0, nl * nl - ee * ee));
    (sr.addScaledVector(yo, -sr.dot(yo)),
      sr.lengthSq() < 1e-8 &&
        (sr.set(0, -1, 0).addScaledVector(yo, yo.y),
        sr.lengthSq() < 1e-8 && sr.set(1, 0, 0).addScaledVector(yo, -yo.x)),
      sr.normalize(),
      Ph.copy(Nr).addScaledVector(yo, ee).addScaledVector(sr, le),
      zh.crossVectors(sr, yo).normalize(),
      Fu.subVectors(Nr, Ph).normalize(),
      N1.crossVectors(Fu, zh),
      Cy.setFromRotationMatrix(Dh.makeBasis(zh, N1, Fu)),
      Fu.subVectors(Ph, tl).normalize(),
      N1.crossVectors(Fu, zh),
      ky.setFromRotationMatrix(Dh.makeBasis(zh, N1, Fu)),
      bs.copy(ky).invert().multiply(E5),
      bs.w < 0 && ((bs.x = -bs.x), (bs.y = -bs.y), (bs.z = -bs.z), (bs.w = -bs.w)));
    let xe = 2 * Math.atan2(bs.z, bs.w);
    for (; xe > ic / 2;) xe -= 2 * ic;
    for (; xe <= -1.5 * ic;) xe += 2 * ic;
    (ni.setFromAxisAngle(Py, -xe).multiply(bs),
      ni.w < 0 && ((ni.x = -ni.x), (ni.y = -ni.y), (ni.z = -ni.z), (ni.w = -ni.w)));
    let j = Math.sqrt(ni.x * ni.x + ni.y * ni.y + ni.z * ni.z),
      O = 2 * Math.atan2(j, ni.w),
      q = j > 1e-9 ? O / j : 2,
      ue = -ni.x * q,
      de = ni.y * q,
      $ = xe + ic / 2,
      se = sS;
    return (
      (T.reach = oe),
      (T.lean = te),
      (T.wristFlex = ue),
      (T.wristDeviation = de),
      (T.twist = $),
      (T.violation = Math.max(
        0,
        se.flex[0] - ue,
        ue - se.flex[1],
        se.deviation[0] - de,
        de - se.deviation[1],
        se.twist[0] - $,
        $ - se.twist[1],
      )),
      Q &&
        (T.elbow.set(Ph.x * i, Ph.y, Ph.z),
        T.shoulder.set(Nr.x * i, Nr.y, Nr.z),
        a.position.copy(T.shoulder),
        x(a.quaternion.copy(Cy)),
        x(l.quaternion.copy(Cy).invert().multiply(ky)),
        x(f.quaternion.copy(bs)),
        x(R.setFromAxisAngle(Py, xe * Iy[0])),
        c.quaternion.copy(R),
        x(u.quaternion.setFromAxisAngle(Py, xe * Iy[1])),
        F1.set(tl.x * i, tl.y, tl.z),
        z && S.subVectors(F1, w),
        w.copy(F1),
        (z = !0)),
      T
    );
  }
  (_(jl), M(), a.position.set(0, 0, nl + Lu), s.updateMatrixWorld(!0));
  let U = new _a(o),
    k = new Gr(aS(t), e.material || lS());
  ((k.name = "arm-mesh-" + t),
    (k.frustumCulled = !1),
    (k.castShadow = !1),
    (k.receiveShadow = !0),
    s.add(k),
    k.bind(U, new iS()));
  let C = {
    side: t,
    group: s,
    mesh: k,
    bones: o,
    skeleton: U,
    ik: T,
    pose: v,
    hand: f,
    bone: Object.fromEntries(T1.map((A, F) => [A, o[F]])),
    triCount: k.geometry.userData.triCount,
    setLayer(A) {
      return (s.traverse((F) => F.layers.set(A)), C);
    },
    setVisible(A) {
      return ((s.visible = !!A), C);
    },
    setFingers(A, F = 1) {
      return ((A = Za(A)), F >= 1 ? _(A) : tn(v, v, A, F), M(), C);
    },
    blendFingers(A, F, H) {
      return (tn(v, Za(A), Za(F), H), M(), C);
    },
    setFinger(A, F, H = 1) {
      typeof A == "string" && (A = Eh.indexOf(A));
      for (let N = 0; N < 4; N++) v[A * 4 + N] += (F[N] - v[A * 4 + N]) * H;
      return (M(), C);
    },
    setTrigger(A) {
      return ((A = A < 0 ? 0 : A > 1 ? 1 : A), A !== E && ((E = A), M()), C);
    },
    get trigger() {
      return E;
    },
    get shown() {
      return y;
    },
    solve(A, F, H, N = null, Z = null) {
      return L(A, F, H, N, Z && Z.lean ? Z.lean : 0, !0);
    },
    solveMatrix(A, F, H = null, N = null) {
      return (F.decompose(tS, ni, ED), L(A, tS, E5.copy(ni), H, N && N.lean ? N.lean : 0, !0));
    },
    findPole(A, F, H, N = null) {
      let Z = Ih(A, new U0()),
        Q = Ih(F, new U0()),
        W = H.clone(),
        J = Q.clone().sub(Z).normalize(),
        G = Ih(N || S5[t], new U0());
      G.addScaledVector(J, -G.dot(J)).normalize();
      let te = new U0().crossVectors(J, G),
        oe = new U0(),
        ee = new U0(),
        le = 1e9;
      for (let xe = 0; xe < 24; xe++) {
        let j = (xe / 24) * 2 * ic;
        ee.copy(G).multiplyScalar(Math.cos(j)).addScaledVector(te, Math.sin(j));
        let O = L(Z, Q, W, ee, 0, !1),
          q = O.violation + 0.12 * (1 - Math.cos(j));
        q < le && ((le = q), oe.copy(ee));
      }
      return oe;
    },
    fitGrip(A, F = {}) {
      let H = A;
      if (F.space === "parent" || F.space === "world") {
        let Z = s.parent;
        (s.updateWorldMatrix(!0, !0),
          Dh.copy(f.matrixWorld).invert(),
          Z && F.space === "parent" && Dh.multiply(Z.matrixWorld),
          (H = Th(A, Dh)));
      }
      i < 0 && (H = Lh(H));
      let N = rS(H, F);
      return (F.apply !== !1 && (_(N), M()), N);
    },
    socket(A, F, H, N, Z) {
      return i > 0
        ? M5(A, F, H, N, Z)
        : (nS.set(-F.x, F.y, F.z),
          ni.set(H.x, -H.y, -H.z, H.w),
          M5(A, nS, ni, N, Z),
          (N.x = -N.x),
          (Z.y = -Z.y),
          (Z.z = -Z.z),
          N);
    },
    gripFrame(A, F, H) {
      let N = nn[A].frame;
      return (F.copy(N.p), H.copy(N.q), i < 0 && ((F.x = -F.x), (H.y = -H.y), (H.z = -H.z)), F);
    },
    penetration(A, F) {
      return Kl(y, i < 0 ? Lh(A) : A, F);
    },
    selfPenetration(A) {
      return cy(y, Fr, A);
    },
    impulse(A = 1) {
      for (let F = 0; F < 5; F++) g[F] += A * (1.6 + 0.3 * F);
      ((I.vx += A * 0.5), (I.vy -= A * 0.35));
    },
    update(A) {
      if (!(A > 0)) return;
      A > 0.05 && (A = 0.05);
      let F = !1;
      for (let Z = 0; Z < 5; Z++)
        ((g[Z] += (-b[Z] * 900 - g[Z] * 34) * A),
          (b[Z] += g[Z] * A),
          Math.abs(b[Z]) > 2e-4 || Math.abs(g[Z]) > 0.02 ? (F = !0) : ((b[Z] = 0), (g[Z] = 0)));
      (F && M(),
        (I.vx += (-I.x * 260 - I.vx * 18) * A - S.y * 9),
        (I.vy += (-I.y * 260 - I.vy * 18) * A + S.x * 9 * i),
        S.set(0, 0, 0),
        (I.x += I.vx * A),
        (I.y += I.vy * A));
      let H = Math.max(-0.06, Math.min(0.06, I.x)),
        N = Math.max(-0.06, Math.min(0.06, I.y));
      Math.abs(H) > 1e-5 || Math.abs(N) > 1e-5
        ? (bs.set(H * 0.5, N * 0.5, 0, 1).normalize(), c.quaternion.copy(R).multiply(bs))
        : c.quaternion.copy(R);
    },
    dispose() {
      (s.parent && s.parent.remove(s), U.dispose());
    },
  };
  return (e.layer != null && C.setLayer(e.layer), C);
}
async function TD(n) {
  let e = Fh(n, { side: "right" }),
    t = Fh(n, { side: "left" }),
    i = new At();
  ((i.name = "hands-studio"), n.scene.add(i));
  let s = {
      view: "back",
      pose: ["relaxed", "relaxed"],
      poseSet: !1,
      blend: null,
      trig: 0,
      grip: null,
      held: "rifle",
      gun: null,
      t: 0,
    },
    o = { rifle: [0.118, -0.122, -0.275, 0.034, 0.085, -0.03], pistol: [0.135, -0.078, -0.5, 0.06, 0.12, -0.07] },
    r = { p: new U0(), q: new la() },
    a = new U0(0, -0.055, 0.085),
    l = new U0(0, -0.04, -0.256),
    c = new U0(0, -0.012, 0.045),
    u = new U0(),
    f = new la(),
    h = new U0(),
    p = new la(),
    d = [0, 1.68, 4],
    m = {
      back: [[0.2, 1.34, 0.78], [0, 1.25, 0], 26, 0],
      palm: [[0.2, 1.34, 0.78], [0, 1.25, 0], 26, ic],
      side: [[0.74, 1.3, 0.34], [0, 1.24, 0], 26, 0],
      arm: [[0.62, 1.02, 0.62], [0.06, 0.98, 0], 30, 0],
    },
    x = typeof window < "u" ? window.__setShot : null;
  function v() {
    let M = s.view === "fp";
    for (let _ of [e, t])
      ((M ? n.camera : i).add(_.group),
        _.setLayer(M ? Ro : Ia),
        _.group.position.set(0, 0, 0),
        _.group.quaternion.identity());
    if (!M) {
      let _ = m[s.view] || m.back;
      (i.position.set(0, 1.16, 0), i.rotation.set(ic / 2, 0, 0), i.rotateZ(_[3]));
      for (let T of [e, t]) {
        let w = T === e ? 1 : -1;
        T.bone.upperArm.position.set(0.125 * w, 0, nl + Lu);
        for (let S of ["upperArm", "forearm", "forearmTwist1", "forearmTwist2", "hand"])
          T.bone[S].quaternion.identity();
      }
    }
  }
  function y() {
    let M = s.view === "fp";
    if (s.blend) {
      let _ = s.blend[2] != null ? +s.blend[2] : 0.5 - 0.5 * Math.cos(s.t * 1.6);
      (e.blendFingers(s.blend[0], s.blend[1], _), t.blendFingers(s.blend[0], s.blend[1], _));
    } else
      s.poseSet
        ? (e.setFingers(s.pose[0]), t.setFingers(s.pose[1]))
        : s.grip
          ? (e.setFingers("foregrip"), t.setFingers("foregrip"))
          : M && s.held === "pistol"
            ? (e.setFingers(s.trig ? "trigger" : "pistol_grip"), t.setFingers("pistol_support"))
            : M
              ? (e.setFingers(s.trig ? "trigger" : "rifle_grip"), t.setFingers("foregrip"))
              : (e.setFingers(s.pose[0]), t.setFingers(s.pose[1]));
    if ((e.setTrigger(s.trig === "anim" ? 0.5 - 0.5 * Math.cos(s.t * 4) : +s.trig || 0), !!M))
      if (s.grip)
        for (let _ of [e, t]) {
          let T = _ === e ? 1 : -1;
          (h.set(s.grip[0] + 0.11 * T, s.grip[1], s.grip[2]),
            p.setFromRotationMatrix(
              Dh.makeBasis(
                zh.set(0, 0.86 * T, -0.5 * T).normalize(),
                N1.set(-T, 0, 0),
                Fu.set(0, 0.5, 0.86).normalize(),
              ),
            ),
            _.socket("foregrip", h, p, u, f),
            _.solve(er[_.side], u, f, null, { lean: 0.15 }));
        }
      else {
        let _ = s.gun || o[s.held] || o.rifle,
          T = s.held === "pistol";
        (r.p.set(_[0], _[1], _[2]),
          r.q.setFromEuler(SD.set(_[3] || 0, _[4] || 0, _[5] || 0, "YXZ")),
          h
            .copy(T ? c : a)
            .applyQuaternion(r.q)
            .add(r.p),
          e.socket(T ? "pistol_grip" : "rifle_grip", h, r.q, u, f),
          e.solve(er.right, u, f, null, { lean: 0.2 }),
          T || h.copy(l).applyQuaternion(r.q).add(r.p),
          t.socket(T ? "pistol_support" : "foregrip", h, r.q, u, f),
          t.solve(er.left, u, f, null, { lean: 0.2 }));
      }
  }
  function b(M, _) {
    if ((M.hview && (s.view = M.hview), M.hpose != null)) {
      let w = String(M.hpose).split(",");
      ((s.pose = [di[w[0]] ? w[0] : "relaxed", di[w[1] || w[0]] ? w[1] || w[0] : "relaxed"]),
        (s.poseSet = M.hpose !== ""),
        (s.blend = null));
    }
    if (M.hblend != null) {
      let w = String(M.hblend).split(",");
      s.blend = di[w[0]] && di[w[1]] ? w : null;
    }
    (M.htrig != null && (s.trig = M.htrig === "anim" ? "anim" : +M.htrig),
      M.hgrip != null && (s.grip = M.hgrip === "" ? null : String(M.hgrip).split(",").map(Number)),
      M.hheld != null && (s.held = M.hheld === "pistol" ? "pistol" : "rifle"),
      M.hgun != null && (s.gun = M.hgun === "" ? null : String(M.hgun).split(",").map(Number)),
      M.hwet != null && (kh.value = +M.hwet),
      v(),
      y());
    for (let w of [e, t])
      console.log(
        `[hands] ${w.side}: view ${s.view}, ${w.triCount} tris` +
          (s.view === "fp"
            ? `, reach ${w.ik.reach.toFixed(3)} flex ${w.ik.wristFlex.toFixed(2)} dev ${w.ik.wristDeviation.toFixed(2)} twist ${w.ik.twist.toFixed(2)} violation ${w.ik.violation.toFixed(2)}`
            : ""),
      );
    let T = {};
    if (!M.cam)
      if (s.view === "fp") ((T.cam = [...d, d[0] + 0.28, d[1] - 0.01, d[2] + 1].join(",")), M.fov || (T.fov = 74));
      else {
        let w = m[s.view] || m.back;
        ((T.cam = [...w[0], ...w[1]].join(",")), M.fov || (T.fov = w[2]));
      }
    return (!_ && x && x(T), T);
  }
  typeof window < "u" &&
    ((window.__setShot = (M) => {
      (M &&
        (M.hview ||
          M.hpose != null ||
          M.hblend != null ||
          M.htrig != null ||
          M.hgrip != null ||
          M.hheld != null ||
          M.hgun != null ||
          M.hwet != null) &&
        b(M, !1),
        x && x(M));
    }),
    (window.__hands = { R: e, L: t, st: s, apply: (M) => b(M, !1) }));
  let g = b(n.params || {}, !0),
    E = g.cam ? g.cam.split(",").map(Number) : [0.2, 1.34, 0.78, 0, 1.25, 0];
  return (
    g.fov && !(n.params && n.params.fov) && ((n.camera.fov = g.fov), n.camera.updateProjectionMatrix()),
    {
      cam: E.slice(0, 3),
      target: E.slice(3, 6),
      R: e,
      L: t,
      state: s,
      update(M) {
        ((s.t += M), (s.trig === "anim" || (s.blend && s.blend[2] == null)) && y(), e.update(M), t.update(M));
      },
    }
  );
}
var W0 = K,
  Ur = St,
  Nu = Je,
  Nh = new W0(1, 1, 1),
  cS = (n) => ((n = n < 0 ? 0 : n > 1 ? 1 : n), n * n * n * (n * (6 * n - 15) + 10));
function fS(n, e) {
  let t = new W0(n[0], n[1], n[2]).normalize().negate(),
    i = new W0(e[0], e[1], e[2]);
  return (
    i.addScaledVector(t, -i.dot(t)).normalize(),
    new Ur().setFromRotationMatrix(new Nu().makeBasis(new W0().crossVectors(i, t), i, t))
  );
}
function hS(n, e, t, i) {
  return new W0(n === "left" ? -i[0] : i[0], i[1], i[2])
    .applyQuaternion(e)
    .negate()
    .add(new W0(t[0], t[1], t[2]));
}
function il(n, e, t, i = new Ur()) {
  let s = typeof e == "string" ? nn[e].frame : e,
    o = new W0(),
    r = new Ur(),
    a = n === "left",
    l = a ? new W0(-t.x, t.y, t.z) : t,
    c = a ? new Ur(i.x, -i.y, -i.z, i.w) : i;
  return (
    r.copy(c).multiply(new Ur().copy(s.q).invert()),
    o.copy(s.p).negate().applyQuaternion(r).add(l),
    a && ((o.x = -o.x), (r.y = -r.y), (r.z = -r.z)),
    { p: o, q: r }
  );
}
function AD(n) {
  let e = -1e9,
    t = new W0(),
    i = new Ur(),
    s = (o, r, a) => {
      let l = -Fr(o, r, a);
      l > e && (e = l);
    };
  for (let o of n)
    if (o.type === "capsule") {
      let r = new W0(...o.a),
        a = new W0(...o.b),
        l = a.clone().sub(r),
        c = l.length() || 1e-9;
      l.multiplyScalar(1 / c);
      let u = new W0(1, 0, 0);
      (Math.abs(l.x) > 0.9 && u.set(0, 1, 0), u.addScaledVector(l, -u.dot(l)).normalize());
      let f = new W0().crossVectors(l, u);
      for (let h = 0; h <= 8; h++)
        for (let p = 0; p < 12; p++) {
          let d = (p / 12) * Math.PI * 2;
          (t
            .copy(r)
            .addScaledVector(l, (c * h) / 8)
            .addScaledVector(u, Math.cos(d) * o.r)
            .addScaledVector(f, Math.sin(d) * o.r),
            s(t.x, t.y, t.z));
        }
    } else {
      i.set(o.q[0], o.q[1], o.q[2], o.q[3]);
      let r = o.h,
        a = 6;
      for (let l = 0; l < 6; l++) {
        let c = l >> 1,
          u = l & 1 ? 1 : -1,
          f = (c + 1) % 3,
          h = (c + 2) % 3;
        for (let p = 0; p <= a; p++)
          for (let d = 0; d <= a; d++) {
            let m = [0, 0, 0];
            ((m[c] = u * r[c]),
              (m[f] = ((p / a) * 2 - 1) * Math.max(0, r[f] - o.r)),
              (m[h] = ((d / a) * 2 - 1) * Math.max(0, r[h] - o.r)),
              t.set(m[0], m[1], m[2]).applyQuaternion(i),
              s(t.x + o.c[0], t.y + o.c[1], t.z + o.c[2]));
          }
      }
    }
  return e;
}
function ca(n, e, t, i, s, o = {}) {
  let r = new Nu().compose(t, i, Nh).invert(),
    a = Th(s, r);
  e === "left" && (a = Lh(a));
  let l = Jl(a, { palm: Fr, ...o });
  return { name: n, side: e, p: t.clone(), q: i.clone(), pose: l, shapes: a, depth: Kl(l, a).depth, palm: () => AD(a) };
}
function dS(n, e, t, i = null) {
  let s = n.shapes;
  if (i) {
    let r = new Nu().compose(n.p, n.q, Nh).invert(),
      a = Th(i, r);
    (n.side === "left" && (a = Lh(a)), (s = s.concat(a)));
  }
  let o = Jl(s, { palm: Fr, ...t });
  return { ...n, name: e, pose: o, shapes: s, depth: Kl(o, s).depth };
}
function Uu(n, e, t, i, s = null, o = {}) {
  s = s || n.pose;
  let r = new W0(i[0], i[1], i[2]).applyMatrix4(new Nu().compose(n.p, n.q, Nh).invert());
  n.side === "left" && (r.x = -r.x);
  let a = Float32Array.from(s);
  if (o.start) for (let c = 0; c < 4; c++) a[t * 4 + c] = o.start[c];
  let l = FE(a, t, [r.x, r.y, r.z], o);
  return { ...n, name: e, pose: a, depth: Kl(a, n.shapes).depth, miss: l };
}
var T5 = tr();
function pS(n, e, t = n.pose, i = 0.5) {
  Sh(t, e, T5);
  let s = t0[e],
    o = e * 4,
    r = new W0().copy(T5.j[o + 2]).lerp(T5.j[o + 3], i);
  return (
    r.addScaledVector(new W0(0, -1, 0).applyQuaternion(T5.q[e * 3 + 2]), s.rad[2] + (s.rad[3] - s.rad[2]) * i),
    n.side === "left" && (r.x = -r.x),
    r.applyMatrix4(new Nu().compose(n.p, n.q, Nh))
  );
}
var Dy = tr(),
  U1 = new W0(),
  uS = new W0();
function RD(n, e, t, i, s, o, r, a) {
  Sh(n, e, Dy);
  let l = t0[e],
    c = Dy.j,
    u = e * 4,
    f = -1e9;
  for (let p = e === 0 ? 1 : 0; p < 3; p++) {
    let d = c[u + p],
      m = c[u + p + 1],
      x = p === 2 ? l.rad[3] / l.len[2] : 0;
    for (let v = 0; v < 6; v++) {
      let y = e === 0 && p === 1 ? a + ((1 - a) * v) / 5 : v / 5,
        b = y * (1 - x),
        g =
          l.rad[p] +
          (l.rad[p + 1] - l.rad[p]) * y -
          h5(t, d.x + (m.x - d.x) * b, d.y + (m.y - d.y) * b, d.z + (m.z - d.z) * b);
      g > f && (f = g);
    }
  }
  (U1.copy(c[u + 2]).lerp(c[u + 3], 0.55),
    uS.set(0, -1, 0).applyQuaternion(Dy.q[e * 3 + 2]),
    U1.addScaledVector(uS, l.rad[2] + (l.rad[3] - l.rad[2]) * 0.55));
  let h = Math.hypot(U1.x - i, U1.y - s, U1.z - o);
  return { cost: h + 6 * Math.max(0, f + r), miss: h, deep: f };
}
function R5(n, e, t, i, s = {}) {
  let o = new W0(i[0], i[1], i[2]).applyMatrix4(new Nu().compose(n.p, n.q, Nh).invert());
  n.side === "left" && (o.x = -o.x);
  let r = Float32Array.from(s.base || n.pose),
    a = t * 4,
    l = s.skin ?? 8e-4,
    c = [0, 0, 0, 0],
    u = [0, 0, 0, 0],
    f = [0, 0, 0, 0],
    h = [7, 6, 4, 5];
  for (let x = 0; x < 4; x++) ((c[x] = xs.min[a + x]), (u[x] = xs.max[a + x]));
  let p = 1e9,
    d = 0,
    m = 0;
  for (let x = 0; x < 3; x++) {
    let v = [0, 0, 0, 0];
    for (v[0] = 0; v[0] < h[0]; v[0]++)
      for (v[1] = 0; v[1] < h[1]; v[1]++)
        for (v[2] = 0; v[2] < h[2]; v[2]++)
          for (v[3] = 0; v[3] < h[3]; v[3]++) {
            for (let b = 0; b < 4; b++) r[a + b] = c[b] + (u[b] - c[b]) * (h[b] > 1 ? v[b] / (h[b] - 1) : 0.5);
            let y = RD(r, t, n.shapes, o.x, o.y, o.z, l, s.root ?? 0.35);
            if (y.cost < p) {
              ((p = y.cost), (d = y.miss), (m = y.deep));
              for (let b = 0; b < 4; b++) f[b] = r[a + b];
            }
          }
    for (let y = 0; y < 4; y++) {
      let b = (u[y] - c[y]) / (h[y] - 1);
      ((c[y] = Math.max(xs.min[a + y], f[y] - b)), (u[y] = Math.min(xs.max[a + y], f[y] + b)));
    }
  }
  for (let x = 0; x < 4; x++) r[a + x] = f[x];
  return { ...n, name: e, pose: r, depth: Kl(r, n.shapes).depth, miss: d, deep: m };
}
function mS(n, e = n.pose, t = [1, 2, 3, 4]) {
  let i = ra(e, tr()),
    s = new Nu().compose(n.p, n.q, Nh),
    o = n.side === "left" ? -1 : 1,
    r = [],
    a = (l) => new W0(l.x * o, l.y, l.z).applyMatrix4(s).toArray();
  for (let l of t)
    for (let c = 0; c < 3; c++) {
      let u = t0[l],
        f = i.j[l * 4 + c],
        h = i.j[l * 4 + c + 1],
        p = c === 2 ? h.clone().lerp(f, u.rad[3] / u.len[2]) : h;
      r.push(vs(a(f), a(p), (u.rad[c] + u.rad[c + 1]) / 2));
    }
  return r;
}
function gi(n, e, t) {
  let i = n.attributes.position.array,
    s = [1e9, 1e9, 1e9],
    o = [-1e9, -1e9, -1e9],
    r = 0;
  for (let a = 0; a < i.length; a += 3) {
    let l = i[a],
      c = i[a + 1],
      u = i[a + 2];
    l < e[0] ||
      l > t[0] ||
      c < e[1] ||
      c > t[1] ||
      u < e[2] ||
      u > t[2] ||
      (r++,
      l < s[0] && (s[0] = l),
      l > o[0] && (o[0] = l),
      c < s[1] && (s[1] = c),
      c > o[1] && (o[1] = c),
      u < s[2] && (s[2] = u),
      u > o[2] && (o[2] = u));
  }
  return { min: s, max: o, n: r };
}
function Bu(n, e, t, i = 0.01) {
  let s = [];
  for (let o = t[1]; o > e[1] + 1e-9; o -= i) {
    let r = gi(n, [e[0], Math.max(e[1], o - i), e[2]], [t[0], o, t[2]]);
    r.n && s.push({ y: o - i / 2, x0: r.min[0], x1: r.max[0], z0: r.min[2], z1: r.max[2], n: r.n });
  }
  return s;
}
function gS(n) {
  let e = Math.max(...n.map((l) => l.z1 - l.z0)),
    t = n.filter((l) => l.z1 - l.z0 > 0.75 * e),
    i = (l) => {
      let c = 0,
        u = 0,
        f = 0,
        h = 0;
      for (let m of t) ((c += m.y), (u += m[l]), (f += m.y * m.y), (h += m.y * m[l]));
      let p = t.length,
        d = p > 1 ? (p * h - c * u) / (p * f - c * c) : 0;
      return [(u - d * c) / p, d];
    },
    s = i("z0"),
    o = i("z1"),
    r = (l) => s[0] + s[1] * l,
    a = (l) => o[0] + o[1] * l;
  return {
    rake: Math.atan(-(s[1] + o[1]) / 2),
    hw: Math.max(...t.map((l) => Math.max(-l.x0, l.x1))),
    top: Math.max(...n.map((l) => l.y)),
    bottom: Math.min(...n.map((l) => l.y)),
    front: r,
    back: a,
    centre: (l) => (r(l) + a(l)) / 2,
    depth: (l) => a(l) - r(l),
  };
}
var xS = {
    shoulder: { right: [er.right[0], er.right[1], er.right[2]], left: [er.left[0], er.left[1], er.left[2]] },
    lean: 0.2,
  },
  A5 = (n) => ({
    p: new W0(),
    q: new Ur(),
    pose: new Float32Array(Un),
    trig: 0,
    pole: new W0().fromArray(S5[n]),
    sh: new W0().fromArray(xS.shoulder[n]),
  });
function vS(n, e = 1) {
  let t = Fh(n, { side: "right" }),
    i = Fh(n, { side: "left" }),
    s = [t, i];
  for (let S of s) (S.setLayer(e), n.camera && n.camera.add(S.group));
  let o = { r: A5("right"), l: A5("left") },
    r = [o.r, o.l];
  (o.r.pose.set(di.relaxed), o.l.pose.set(di.relaxed));
  let a = s.map((S, R) => ({
      last: A5(S.side),
      from: A5(S.side),
      fromL: { p: new W0(), q: new Ur() },
      v: new W0(),
      w: new W0(),
      side: R ? -1 : 1,
    })),
    l = new W0(),
    c = new Ur(),
    u = new W0(),
    f = new Float32Array(Un),
    h = { lean: xS.lean },
    p = new Ur(),
    d = new Ur(),
    m = new W0(),
    x = new W0(),
    v = new W0(),
    y = 1,
    b = 0,
    g = !0,
    E = -1,
    M = null,
    _ = !1,
    T = !1;
  return {
    right: t,
    left: i,
    list: s,
    targets: o,
    state: a,
    get dropping() {
      return E >= 0;
    },
    setVisible(S) {
      if (((g = !!S), E < 0)) for (let R of s) R.group.visible = g;
    },
    blend(S = 0.2) {
      if (_) {
        for (let R of a)
          (R.from.p.copy(R.last.p),
            R.from.q.copy(R.last.q),
            R.from.pose.set(R.last.pose),
            R.from.pole.copy(R.last.pole),
            R.from.sh.copy(R.last.sh));
        ((y = 0), (b = S), (T = !0));
      }
    },
    snap() {
      ((y = 1), (b = 0), (T = !1));
    },
    attach(S, R = null, z = 0) {
      M = S ? { root: S } : null;
      for (let I of s) ((S || n.camera).add(I.group), I.setLayer(S ? z : e));
      (S &&
        (p.setFromEuler(new _0(R.r[0], R.r[1], R.r[2], "YXZ")),
        d.copy(p).invert(),
        m.fromArray(R.p),
        (M.qi = d.clone()),
        (M.p = m.clone())),
        (y = 1));
    },
    update(S, R, z) {
      if (E >= 0 || !R || !R.armTargets) return;
      R.armTargets(o, S);
      let I = y < 1 && b > 0 ? cS((y += S / b)) : 1;
      if ((I >= 1 && (y = 1), T)) {
        ((T = !1), d.copy(z.quaternion).invert());
        for (let L of a)
          (L.fromL.p.copy(L.from.p).sub(z.position).applyQuaternion(d), L.fromL.q.copy(d).multiply(L.from.q));
      }
      if (I < 1)
        for (let L of a)
          (L.from.p.copy(L.fromL.p).applyQuaternion(z.quaternion).add(z.position),
            L.from.q.copy(z.quaternion).multiply(L.fromL.q));
      for (let L = 0; L < 2; L++) {
        let U = r[L],
          k = a[L],
          C = s[L],
          A = U.pose;
        (M
          ? (l.copy(U.p),
            c.copy(U.q),
            u.copy(U.pole).applyQuaternion(M.qi),
            x.copy(U.sh).sub(M.p).applyQuaternion(M.qi))
          : (l.copy(U.p).applyQuaternion(z.quaternion).add(z.position),
            c.copy(z.quaternion).multiply(U.q),
            u.copy(U.pole),
            x.copy(U.sh)),
          I < 1 &&
            (l.lerpVectors(k.from.p, l, I),
            c.slerpQuaternions(k.from.q, c, I),
            u.lerpVectors(k.from.pole, u, I),
            x.lerpVectors(k.from.sh, x, I),
            (A = tn(f, k.from.pose, U.pose, I))),
          k.last.p.copy(l),
          k.last.q.copy(c),
          k.last.pose.set(A),
          k.last.pole.copy(u),
          k.last.sh.copy(x),
          C.setFingers(A),
          C.setTrigger(U.trig),
          C.solve(x, l, c, u, h),
          C.update(S));
      }
      _ = !0;
    },
    startDrop(S = Math.random) {
      if (_) {
        ((E = 0), (y = 1));
        for (let R of a)
          (R.from.p.copy(R.last.p),
            R.from.q.copy(R.last.q),
            R.from.pose.set(R.last.pose),
            R.v.set(R.side * (0.1 + S() * 0.08), -0.05, 0.1),
            R.w.set(-1.5 - S() * 0.5, R.side * 0.5, R.side * (0.7 + S() * 0.4)));
      }
    },
    dropUpdate(S) {
      if (E < 0) return;
      E += S;
      let R = cS(E / 0.15);
      for (let z = 0; z < 2; z++) {
        let I = a[z],
          L = s[z];
        if (!L.group.visible) continue;
        ((I.v.y -= 2.2 * S), I.from.p.addScaledVector(I.v, S));
        let U = I.w.length() * S;
        (U > 0 && (c.setFromAxisAngle(v.copy(I.w).normalize(), U), I.from.q.multiply(c)),
          L.setFingers(tn(f, I.from.pose, di.relaxed, R)),
          L.setTrigger(0),
          L.solve(I.last.sh, I.from.p, I.from.q, I.last.pole, h),
          L.update(S),
          I.last.p.copy(I.from.p),
          I.last.q.copy(I.from.q),
          (E > 0.9 || I.from.p.y < -0.6) && (L.group.visible = !1));
      }
    },
    restore() {
      if (!(E < 0)) {
        ((E = -1), (y = 1), (_ = !1));
        for (let S of s) S.group.visible = g;
      }
    },
    report() {
      return s.map((S) => ({
        side: S.side,
        reach: S.ik.reach,
        violation: S.ik.violation,
        lean: S.ik.lean,
        flex: S.ik.wristFlex,
        deviation: S.ik.wristDeviation,
        twist: S.ik.twist,
      }));
    },
    dispose() {
      for (let S of s) S.dispose();
    },
  };
}
var Pn = K,
  Fo = St,
  C5 = 0.076,
  yS = 0,
  bS = (n, e) => ({ p: n.p.map((t, i) => t - e.p[i]), r: n.r.map((t, i) => t - e.r[i]) }),
  Ly = (n, e, t, i, s, o, r) => ({
    name: n,
    HIP: e,
    ADS: { p: [0, -wn.sightY, t], r: [0, 0, 0] },
    SPRINT: bS(i, e),
    SPRINT_ARC: s,
    RELOAD: bS(o, e),
    RACK: r,
  }),
  Fy = { p: [0, 0, 0], r: [-0.16, 0, 0.62] },
  Ny = [0.494, 0.305, -0.83],
  Uy = [
    Ly(
      "close",
      { p: [0.1, -0.109, -0.219], r: [-0.045, 0.035, 0.09] },
      -0.1065,
      { p: [0.07, -0.205, -0.27], r: [0.25, 0.8, 0.32] },
      { p: [-0.01, -0.022, 0.02], r: [-0.06, 0.02, 0.07] },
      { p: [0.088, -0.022, -0.295], r: Ny },
      Fy,
    ),
    Ly(
      "threequarter",
      { p: [0.143, -0.173, -0.397], r: [0.065, 0.14, 0.04] },
      -0.1115,
      { p: [0.07, -0.16, -0.3], r: [-0.2, 0.85, 0.35] },
      { p: [-0.008, -0.02, 0.03], r: [0.05, 0.02, 0.06] },
      { p: [0.09, -0.035, -0.34], r: Ny },
      Fy,
    ),
    Ly(
      "compact",
      { p: [0.165, -0.172, -0.345], r: [0.045, 0.075, 0.03] },
      -0.1115,
      { p: [0.13, -0.185, -0.3], r: [-0.28, 0.55, 0.15] },
      { p: [-0.006, -0.016, 0.02], r: [0.04, 0.02, 0.05] },
      { p: [0.1, -0.04, -0.31], r: Ny },
      Fy,
    ),
  ],
  B1 = (n, e, t) => (n < e || n >= t ? 0 : Ot((n - e) / (t - e))),
  Uh = (n) => new Fo().setFromAxisAngle(new Pn(1, 0, 0), n),
  By = (n) => new Fo().setFromAxisAngle(new Pn(0, 1, 0), n),
  CD = [1, 0, 0, 1],
  kD = [1.6, 1.1, 0.8, 1],
  PD = d0({ thumb: [1.35, 0.7, 0.6, 0.3], fingers: [1.6, 1.1, 0.7, 0] }),
  MS = 0.0275,
  sc = {
    grip: { web: [-0.0335, -0.012, -0.045], tilt: 0.22, roll: -0.3, drop: 0.012, lift: 0.0025 },
    foreYaw: -0.8,
    foreTip: 0.08,
    foreDrop: 0.008,
    pinchAt: 0.15,
    pinchYaw: 0,
    cupYaw: 0,
    handle: { fingers: [0.85, 0.4, -0.34], back: [-0.36, 0.1, -1] },
    shR: [0.2, -0.18, 0.4],
    shL: [-0.17, -0.24, 0.05],
    poleR: [0.3, -0.95, 0],
    poleL: [-0.5, -0.85, 0],
    sprintShR: [0.19, -0.24, 0.1],
    sprintPoleR: [0.9, -0.4, 0],
  };
function ID(n) {
  let e = wn.grip,
    t = wn.handguard,
    i = wn.handguardR,
    s = wn.magPos,
    o = wn.handlePos,
    r = {},
    a = gi(n.poly, [-0.02, e[1] - 0.065, e[2] - 0.045], [0.02, e[1] + 0.058, e[2] + 0.05]),
    l = gS(Bu(n.poly, [-0.02, e[1] - 0.06, e[2] - 0.045], [0.02, e[1] + 0.03, e[2] + 0.05])),
    c = l.rake,
    u = a.max[1],
    f = l.bottom - 0.005,
    h = (u + f) / 2,
    p = (u - f) / 2 / Math.cos(c),
    d = (l.depth(h) / 2) * Math.cos(c);
  r.gripDim = { rake: c, hw: l.hw, hl: p, hd: d + 8e-4, c: [0, h, l.centre(h) - 8e-4] };
  let m = mn(r.gripDim.c, [l.hw, p, r.gripDim.hd], Uh(-c), l.hw * 0.9),
    x = gi(n.ano, [-0.03, e[1] + 0.045, e[2] - 0.17], [0.03, e[1] + 0.125, e[2] + 0.028]),
    v = -gi(n.ano, [-0.03, -0.018, e[2] - 0.12], [0, -0.008, e[2] - 0.02]).min[0],
    y = mn(
      [0, (x.min[1] + x.max[1]) / 2, (x.min[2] + x.max[2]) / 2],
      [v, (x.max[1] - x.min[1]) / 2, (x.max[2] - x.min[2]) / 2],
      null,
      0.003,
    ),
    b = mn([0, s[1] - 0.0345, s[2]], [v + 0.001, 0.0345, 0.0355], null, 0.003),
    g = mn([0, 0.002, x.max[2] + 0.09], [0.014, 0.016, 0.09], null, 0.01),
    E = gi(n.ano, [-0.009, e[1] - 0.004, e[2] - 0.115], [0.009, e[1] + 0.006, e[2] - 0.03]);
  r.tang = new Pn(0, E.min[1] + MS, l.back(E.min[1] + MS));
  let M = mn(
      [0, (E.min[1] + E.max[1]) / 2, (E.min[2] + E.max[2]) / 2],
      [(E.max[0] - E.min[0]) / 2, (E.max[1] - E.min[1]) / 2, (E.max[2] - E.min[2]) / 2],
      null,
      0.0018,
    ),
    _ = Bu(n.gun, [-0.0034, e[1] + 0.012, e[2] - 0.092], [0.0034, e[1] + 0.043, e[2] - 0.058], 0.006),
    T = _[Math.floor(_.length / 2)];
  r.triggerAt = [0, T.y, T.z0];
  let w = vs([-0.0031, T.y + 0.006, T.z0 + 0.0028], [0.0031, T.y - 0.01, T.z0 + 0.0028 - 0.003], 0.003);
  ((r.grip = [m, y, b, g, M]), (r.trigger = [w]));
  let S = Bu(n.poly, [-0.03, -i - 0.085, t[2] - 0.03], [0.03, -i + 0.002, t[2] + 0.03]),
    R = S.slice(1),
    z = Math.min(...R.map((te) => te.z0)),
    I = Math.max(...R.map((te) => te.z1)),
    L = Math.max(...R.map((te) => te.x1)),
    U = gi(n.poly, [-0.03, -i - 0.085, t[2] - 0.03], [0.03, -i + 0.002, t[2] + 0.03]);
  ((r.foreTop = new Pn(0, U.max[1], (z + I) / 2)),
    (r.foreDim = { hw: L, hd: (I - z) / 2, len: U.max[1] - U.min[1] }),
    (r.fore = [
      mn([0, (U.max[1] + U.min[1]) / 2, (z + I) / 2], [L, (U.max[1] - U.min[1]) / 2, (I - z) / 2], null, 0.01),
      mn([t[0], t[1], t[2]], [i, i, 0.146], null, 0.008),
    ]));
  let k = Bu(n.mag, [-1, -1, -1], [1, 0, 1], 0.02),
    C = (te) => (te.z0 + te.z1) / 2,
    A = [];
  for (let te = 0; te < k.length - 1; te++) {
    let oe = k[te],
      ee = k[Math.min(k.length - 2, te + 1)],
      le = k[Math.max(0, te - 1)],
      xe = Math.atan2(C(le) - C(ee), le.y - ee.y || 1);
    A.push(
      mn([0, oe.y, C(oe)], [Math.max(-oe.x0, oe.x1), 0.0125, ((oe.z1 - oe.z0) / 2) * Math.cos(xe)], Uh(xe), 0.003),
    );
  }
  let F = gi(n.mag, [-1, -1, -1], [1, 1, 1]),
    H = gi(n.mag, [-1, F.min[1], -1], [1, F.min[1] + 0.012, 1]),
    N = k[k.length - 2],
    Z = k[k.length - 3],
    Q = Math.atan2(C(Z) - C(N), Z.y - N.y) * 1.25;
  ((r.magAxis = (te) => {
    let oe = 0;
    for (; oe < k.length - 2 && -k[oe + 1].y < te;) oe++;
    let ee = k[oe],
      le = k[oe + 1],
      xe = Math.min(1, Math.max(0, (-te - ee.y) / (le.y - ee.y)));
    return {
      z: C(ee) + (C(le) - C(ee)) * xe,
      tilt: Math.atan2(C(ee) - C(le), ee.y - le.y),
      hw: Math.max(-ee.x0, ee.x1),
      hd: (ee.z1 - ee.z0) / 2,
    };
  }),
    (r.magTilt = Q),
    (r.magLen = -F.min[1]));
  let W = k[k.length - 1],
    J = C(N) + (C(N) - C(Z)) * 0.9;
  ((r.plate = new Pn(0, (H.min[1] + W.y + 0.01) / 2 - 0.004, J)),
    A.push(
      mn(
        [0, r.plate.y + 0.0045 * Math.cos(Q), r.plate.z + 0.0045 * Math.sin(Q)],
        [F.max[0], 0.0045, 0.034],
        Uh(Q),
        0.003,
      ),
    ),
    (r.mag = A));
  let G = gi(n.bolt, [-1, -1, -1], [-v - 0.0015, 1, 1]);
  return (
    (r.knob = vs([G.min[0] + 0.003, o[1], o[2]], [G.max[0], o[1], o[2]], (G.max[1] - G.min[1]) / 2)),
    (r.knobTip = G.min[0]),
    (r.handle = [r.knob, y, mn([0, wn.railTop - 0.004, o[2]], [0.011, 0.006, 0.1], null, 0.002)]),
    r
  );
}
var Hy = null,
  _S = "";
function zD(n) {
  let e = JSON.stringify(sc);
  if (Hy && e === _S) return Hy;
  let t = ID(n),
    i = sc,
    s = { shapes: t },
    o = new Fo();
  ((Hy = s), (_S = e));
  let r = tc({
      ...i.grip,
      rake: t.gripDim.rake,
      len: (t.tang.y - (t.gripDim.c[1] - t.gripDim.hl * Math.cos(t.gripDim.rake))) / Math.cos(t.gripDim.rake),
      width: 2 * t.gripDim.hw,
      depth: 2 * t.gripDim.hd,
      round: 0.009,
      top: [0.012, 0.2, 0.005, 0.04],
      topW: 0.034,
      guard: [0.036, 0.1, -0.024],
      trigger: [0.084, -0.01],
    }),
    a = il("right", r.frame, t.tang, o);
  (a.p.add(new Pn(0, i.grip.lift, 0).applyQuaternion(a.q)),
    (s.grip = ca("grip", "right", a.p, a.q, t.grip, {
      from: d0({ thumb: CD }, nn.rifle_grip.fit.from),
      to: d0({ thumb: kD }, nn.rifle_grip.fit.to),
    })),
    (s.trigger = Uu(
      s.grip,
      "trigger",
      1,
      [t.triggerAt[0] + 0.002, t.triggerAt[1], t.triggerAt[2] - 0.0015],
      s.grip.pose,
      { start: [0.2, 1, 0.6, 0.1], at: 0.7 },
    )));
  let l = il(
    "left",
    "foregrip",
    t.foreTop.clone().add(new Pn(0, -i.foreDrop, 0)),
    By(i.foreYaw).multiply(Uh(i.foreTip)),
  );
  s.fore = ca("fore", "left", l.p, l.q, t.fore, nn.foregrip.fit);
  let c = t.magAxis(i.pinchAt),
    u = il("left", "mag_pinch", new Pn(0, -i.pinchAt, c.z), Uh(c.tilt).multiply(By(i.pinchYaw)));
  s.pinch = ca("pinch", "left", u.p, u.q, t.mag, nn.mag_pinch.fit);
  let f = il("left", "mag_cup", t.plate, Uh(t.magTilt).multiply(By(i.cupYaw)));
  (f.p.add(new Pn(0, 0.003, 0).applyQuaternion(f.q)),
    (s.carry = ca("carry", "left", f.p, f.q, t.mag, { from: nn.mag_cup.fit.from, to: PD })),
    (s.cup = { ...s.carry, name: "cup", pose: tn(new Float32Array(Un), nn.mag_cup.fit.from, s.carry.pose, 0.72) }));
  let h = fS(i.handle.fingers, i.handle.back),
    p = d0({
      thumb: [0.9, 0.2, 0.3, 0.6],
      index: [0.45, 0.55, 0.33, 0],
      middle: [0.45, 0.55, 0.33, 0],
      ring: [1.2, 1.45, 0.9, 0],
      little: [1.25, 1.45, 0.85, -0.04],
    }),
    d = ra(p, tr()),
    m = d.j[6].clone().lerp(d.j[7], 0.5).lerp(d.j[10].clone().lerp(d.j[11], 0.5), 0.5);
  m.y -= 0.009;
  let x = t.knobTip + 0.0035,
    v = t.knob.a[2] - t.knob.r - 5e-4,
    y = hS("left", h, [x, t.knob.a[1], v], m.toArray()),
    b = {
      name: "handle",
      side: "left",
      p: y,
      q: h,
      pose: p,
      shapes: ca("handle", "left", y, h, t.handle, { from: p, to: p }).shapes,
    };
  return (
    (s.handle = Uu(
      Uu(b, "handle", 1, [x, t.knob.a[1] + 0.0075, v], null, { at: 0.8 }),
      "handle",
      2,
      [x, t.knob.a[1] - 0.0075, v],
      null,
      { at: 0.8 },
    )),
    s
  );
}

