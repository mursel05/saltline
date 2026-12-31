var TP = `
uniform float uTime, uRain, uWetG, uReflOn, uReflLod, uMarkRes, uMaskRes;
uniform sampler2D uMask, uMarks, uDetail, uDetailN, uRefl;
uniform vec3 uMaskRect; uniform vec4 uMarkRect; uniform mat4 uReflMatrix; uniform vec2 uReflScale;
varying vec3 vGWorld;
float gRough; vec2 gNxz; float gPuddle; float gWet; float gFilm; float gSoak;
vec3 gHash3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float gH1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gVN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gH1(i), gH1(i + vec2(1.0, 0.0)), f.x), mix(gH1(i + vec2(0.0, 1.0)), gH1(i + vec2(1.0, 1.0)), f.x), f.y); }
// 4-tap B-spline bicubic of the base level: no texel edge of a data map can ever show, however close the camera is
vec4 gBicubic(sampler2D t, vec2 uv, float res){
  vec2 p = uv * res - 0.5; vec2 i = floor(p); vec2 f = p - i; vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0, w3 = f3 / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (i + w1 / g0 - 0.5) / res, h1 = (i + w3 / g1 + 1.5) / res;
  return (textureLod(t, vec2(h0.x, h0.y), 0.0) * g0.x + textureLod(t, vec2(h1.x, h0.y), 0.0) * g1.x) * g0.y
       + (textureLod(t, vec2(h0.x, h1.y), 0.0) * g0.x + textureLod(t, vec2(h1.x, h1.y), 0.0) * g1.x) * g1.y;
}
// one sparse layer of rain rings: every cell gets a new drop (position, size, strength) each cycle, thin soft crest
// that fades as it expands. Returns a slope (xz) contribution.
vec2 gRipple(vec2 p, float t, float cell, float seed){
  vec2 q = p / cell + seed * 17.3; vec2 id = floor(q); vec2 f = fract(q);
  vec3 h0 = gHash3(id + seed);
  float tt = t * (0.5 + 0.55 * h0.x) + h0.y * 9.0;
  float cyc = floor(tt), life = fract(tt);
  vec3 h = gHash3(id + seed + cyc * 7.31);
  vec3 hc = gHash3(id.yx + cyc * 3.71 + seed * 5.0);
  float on = step(h.z, 0.16 + 0.5 * uRain);
  float rmax = mix(0.1, 0.36, h.x * h.x);
  vec2 c = mix(vec2(rmax + 0.05), vec2(0.95 - rmax), hc.xy);
  vec2 dv = (f - c) * cell; float d = length(dv);
  float r = life * rmax * cell;
  float w = 0.005 + 0.02 * life;
  float x = (d - r) / w;
  float ring = x * exp(-x * x) * 2.3;
  float amp = 1.0 - life; amp = amp * amp * on * mix(0.3, 1.0, h.y) * smoothstep(0.0, 0.06, life);
  return (dv / max(d, 1e-4)) * ring * amp;
}
`,
  AP = `
{
  vec2 gxz = vGWorld.xz;
  float gDist = length(cameraPosition - vGWorld);
  // ---- unique large-scale masks (puddle height, dampness, oil, wear) ----
  vec2 muv = (gxz - uMaskRect.xy) * uMaskRect.z;
  float mIn = smoothstep(0.0, 0.05, min(min(muv.x, 1.0 - muv.x), min(muv.y, 1.0 - muv.y)));
  vec4 mk = mix(vec4(0.66, 0.5, 0.0, 0.5), gBicubic(uMask, muv, uMaskRes), mIn);
  // ---- tiling detail ----
  vec4 d1 = texture2D(uDetail, gxz * 0.21);
  vec4 d2 = texture2D(uDetail, gxz * 1.37 + 0.37);
  vec4 n1 = texture2D(uDetailN, gxz * 1.37 + 0.37);
  vec4 n0 = texture2D(uDetailN, gxz * 0.21);
  float grain = d2.r;
  // ---- slabs: 6 m expansion joints with tar sealing ----
  vec2 sj = gxz / 6.0;
  vec2 sf = (0.5 - abs(fract(sj) - 0.5)) * 6.0;
  float jd = min(sf.x, sf.y) + (d1.a - 0.5) * 0.035;
  float jaa = fwidth(jd) + 1e-5;
  float tarW = 0.022 + 0.03 * d1.g;
  float tar = (1.0 - smoothstep(tarW - jaa, tarW + jaa, jd)) * clamp(tarW / jaa, 0.0, 1.0);
  float groove = (1.0 - smoothstep(0.004, 0.012 + jaa, jd)) * clamp(0.02 / jaa, 0.0, 1.0);
  vec2 sid = floor(sj);
  float sh = fract(sin(dot(sid, vec2(127.1, 311.7))) * 43758.5453);
  float sh2 = fract(sh * 7.31 + 0.13);
  // ---- cracks, some sealed with tar ----
  float crArea = smoothstep(0.6, 0.76, mk.a * 0.7 + sh * 0.45);
  float cfw = fwidth(d1.b) * 1.5 + 0.004;
  float crack = smoothstep(0.955 - cfw, 0.975, d1.b) * crArea;
  float seal = smoothstep(0.915 - cfw, 0.94, d1.b) * crArea * step(0.72, sh2);
  // ---- base albedo: worn asphalt in the yard, concrete slabs on the quay ----
  float conc = smoothstep(15.6, 16.6, gxz.x + (d1.g - 0.5) * 0.6);
  vec3 alb = mix(vec3(0.125, 0.125, 0.13), vec3(0.22, 0.215, 0.2), conc);
  alb *= (0.8 + 0.4 * sh2) * (0.8 + 0.4 * d1.g) * (0.62 + 0.76 * grain);
  alb += vec3(0.11, 0.105, 0.095) * smoothstep(0.58, 0.78, d2.a) * (1.0 - conc * 0.6);    // pale aggregate
  float polish = smoothstep(0.38, 0.72, mk.a);                                            // traffic-polished lanes
  alb *= mix(1.0, 0.78, polish);
  alb = mix(alb, vec3(0.018, 0.018, 0.02), max(max(tar, seal * 0.4) * 0.94, crack * 0.9));
  alb *= 1.0 - 0.62 * mk.b;                                                               // oil
  // ---- painted markings (worn, chipped) + tyre rubber ----
  vec2 kuv = (gxz - uMarkRect.xy) * uMarkRect.zw;
  float kIn = step(0.0, kuv.x) * step(kuv.x, 1.0) * step(0.0, kuv.y) * step(kuv.y, 1.0);
  vec3 mp = texture2D(uMarks, kuv).rgb;
  float kpx = max(fwidth(kuv.x), fwidth(kuv.y)) * uMarkRes;
  if (kpx < 1.0) mp = mix(gBicubic(uMarks, kuv, uMarkRes).rgb, mp, smoothstep(0.5, 1.0, kpx));   // magnified: no texel blocks
  mp *= kIn;
  float kw = clamp(kpx * 0.5, 0.16, 0.5);
  // chips: world-space procedural noise down to sub-centimetre (never the texels of a map)
  float chipN = 0.5;
  if (max(mp.r, mp.g) > 0.02) {
    float cf2 = 1.0 - smoothstep(6.0, 18.0, gDist), cf3 = 1.0 - smoothstep(2.5, 7.0, gDist);
    chipN = gVN(gxz * 17.0) * 0.45 + mix(0.5, gVN(gxz * 57.0 + 11.0), cf2) * 0.33 + mix(0.5, gVN(gxz * 181.0 + 5.0), cf3) * 0.22;
  }
  float chip = chipN * 0.62 + d1.a * 0.38;
  float wear = clamp(mk.a * 1.25 - 0.22 + mp.b * 0.6, 0.0, 1.0);
  float wt = mix(0.24, 0.55, wear);
  float keep = smoothstep(wt - 0.045, wt + 0.045, chip) * (1.0 - max(tar, crack));
  float eN = (chipN - 0.5) * 0.55 * (1.0 - kw * 2.0);
  float pY = smoothstep(0.5 - kw, 0.5 + kw, mp.r + eN) * keep;
  float pW = smoothstep(0.5 - kw, 0.5 + kw, mp.g + eN) * keep;
  alb *= 1.0 - 0.6 * mp.b * (1.0 - 0.5 * conc);
  float fade = 0.72 + 0.28 * d1.g;
  alb = mix(alb, vec3(0.52, 0.34, 0.035) * fade, pY * 0.94);
  alb = mix(alb, vec3(0.47, 0.47, 0.44) * fade, pW * 0.94);
  float paint = max(pY, pW);
  // ---- water: one continuous gradient  standing water -> soaked band -> damp -> drier patches ----
  // organic shoreline: world-space noise (40 / 15 / 5 cm) on the water-level comparison, independent of the mask res
  float sf2 = 1.0 - smoothstep(25.0, 60.0, gDist), sf3 = 1.0 - smoothstep(8.0, 22.0, gDist);
  float sn1 = gVN(gxz * 2.5 + 3.0), sn2 = mix(0.5, gVN(gxz * 6.7 + 17.0), sf2), sn3 = mix(0.5, gVN(gxz * 20.0 + 9.0), sf3);
  float sn = sn1 * 0.5 + sn2 * 0.3 + sn3 * 0.2;
  float depth = 0.5 - mk.r + (sn - 0.5) * 0.11 + (d1.g - 0.5) * 0.03 + (grain - 0.5) * 0.012 + groove * 0.04 + crack * 0.02 - paint * 0.01;
  float puddle = smoothstep(0.0, 0.035, depth) * uWetG;                 // mirror weight (~5 cm ramp)
  float deep = smoothstep(0.0, 0.22, depth);                           // 0 at the rim (bed shows) .. 1 a hand deep
  float bandW = 0.05 + 0.15 * sn1 * sn1 + 0.05 * d1.g;                  // soaked band, roughly 10-30 cm, varies along the shore
  float soak = smoothstep(-bandW, 0.0, depth) * uWetG;
  float fringe = smoothstep(-0.65, -0.02, depth);                      // damp halo, about a metre
  float dryP = 1.0 - smoothstep(0.2, 0.42, mk.g + fringe * 0.55 + (d1.g - 0.5) * 0.25 + (sn - 0.5) * 0.12);
  float damp = (1.0 - dryP) * uWetG;
  float wet = clamp(damp * 0.7 + soak * 0.3, 0.0, 1.0);
  float film = clamp(soak * (1.0 - smoothstep(0.35, 0.95, grain + (1.0 - soak) * 0.6)) + groove * 0.5, 0.0, 1.0) * (1.0 - paint * 0.4);
  alb *= mix(0.95, mix(0.7, 0.54, 1.0 - paint), damp);
  alb *= mix(1.0, 0.5, soak);
  // standing water: shallow rim shows the wet bed, deeper water goes murky and dark (never a black cut-out)
  alb = mix(alb, alb * mix(0.85, 0.4, deep) + vec3(0.004, 0.006, 0.0065) * deep, puddle);
  diffuseColor.rgb *= alb;
  // ---- roughness: dry ~0.72 -> damp 0.36..0.56 -> soaked 0.1..0.2 -> water 0.055, all smooth ramps ----
  float rough = mix(0.74, 0.42, damp) + (grain - 0.5) * 0.24 + (d1.g - 0.5) * 0.16 + conc * 0.03 - paint * 0.05;
  rough -= polish * 0.07 + mk.b * 0.16 + max(tar, seal) * 0.1;
  rough = mix(rough, 0.2 + (grain - 0.5) * 0.14, soak * 0.9);
  rough = mix(rough, 0.13, film * 0.8);
  rough += smoothstep(10.0, 80.0, gDist) * 0.04;
  rough = mix(clamp(rough, 0.1, 1.0), 0.055, puddle);
  // ---- normal (world xz slope): aggregate grain + lumps break up the mirror outside puddles ----
  vec2 nxz = (n1.rg - 0.5) * mix(2.1, 0.7, max(film, soak * 0.6)) + (n0.ba - 0.5) * 0.3;
  nxz *= 1.0 - puddle;
  float wsum = puddle + film * 0.2;
  vec2 wv = texture2D(uDetailN, gxz * 0.13 + uTime * vec2(0.031, 0.017)).ba - 0.5;
  vec2 wv2 = texture2D(uDetailN, gxz.yx * 0.31 - uTime * vec2(0.043, 0.027)).ba - 0.5;
  if (wsum > 0.004) {
    float rf = 1.0 - smoothstep(10.0, 34.0, gDist);
    vec2 rip = vec2(0.0);
    if (rf > 0.0) {
      vec2 gp2 = vec2(0.8 * gxz.x - 0.6 * gxz.y, 0.6 * gxz.x + 0.8 * gxz.y);
      vec2 r2 = gRipple(gp2, uTime * 0.87, 1.31, 2.0);
      rip = gRipple(gxz, uTime, 0.83, 1.0) + vec2(0.8 * r2.x + 0.6 * r2.y, -0.6 * r2.x + 0.8 * r2.y) * 0.9 + gRipple(gxz.yx, uTime * 1.13, 0.57, 3.0).yx * 0.6;
      rip *= rf * (0.3 + 0.7 * uRain) * 0.3 * smoothstep(0.0, 0.08, depth);
    }
    nxz += (rip + (wv * 0.03 + wv2 * 0.018) * (0.4 + 0.6 * deep)) * wsum;
    rough += (1.0 - rf) * 0.03 * puddle * uRain;
  }
  gSoak = soak;
  gRough = rough; gNxz = nxz; gPuddle = puddle; gWet = wet; gFilm = film;
}
`,
  RP = `
{
  vec3 gV = normalize(cameraPosition - vGWorld);
  vec4 rc = uReflMatrix * vec4(vGWorld.x, 0.0, vGWorld.z, 1.0);
  vec2 ruv = rc.xy / max(rc.w, 1e-4);
  vec2 gf = normalize(-gV.xz + vec2(1e-5)); vec2 gs = vec2(-gf.y, gf.x);
  float sinE = clamp(gV.y, 0.03, 1.0);
  float dk = (gPuddle + gFilm * 0.15 + 0.03) / (1.0 + length(cameraPosition - vGWorld) * 0.07);
  vec2 tilt = vec2(dot(gNxz, gs) * sinE, dot(gNxz, gf)) * dk;
  tilt = clamp(tilt, vec2(-0.12), vec2(0.12));
  ruv += tilt * uReflScale;
  float r = material.roughness;
  // puddles: sharp mirror. Damp asphalt: only a heavily blurred, vertically stretched reflection that tightens a
  // little at grazing angles (so it reads as a sheen, not as a second mirror)
  float graz = pow(1.0 - clamp(gV.y, 0.0, 1.0), 5.0);
  float lodP = clamp(r * 9.5 - 0.45, 0.0, 6.5) + 0.9;      // puddles: a touch soft, never razor sharp
  float lodD = clamp(3.0 + r * 6.5 - 3.4 * graz, 2.0, 7.5);
  float lod = mix(mix(lodD, min(lodD, 2.6 + r * 5.0), gSoak), lodP, gPuddle) + uReflLod;
  vec2 st = vec2(0.0, r * 0.11 + (1.0 - gPuddle) * 0.05);
  vec2 lo = vec2(0.002), hi = vec2(0.998);
  vec3 pr = textureLod(uRefl, clamp(ruv, lo, hi), lod).rgb * 0.5
          + textureLod(uRefl, clamp(ruv + st, lo, hi), lod + 0.6).rgb * 0.25
          + textureLod(uRefl, clamp(ruv - st * 0.6, lo, hi), lod + 0.6).rgb * 0.25;
  pr = min(pr, vec3(48.0));
  float pw = mix(1.0 - smoothstep(0.55, 0.9, r), 1.0, max(gPuddle, gSoak)) * uReflOn;
  radiance = mix(radiance, pr, pw);
}
`;
function Nw(n, e) {
  let t = {
      uTime: { value: 0 },
      uRain: { value: 0.6 },
      uWetG: (n.mats && n.mats.uniforms && n.mats.uniforms.wet) || { value: 1 },
      uReflOn: { value: 0 },
      uReflLod: { value: 0 },
      uMarkRes: { value: e.marks.image.width },
      uMaskRes: { value: e.mask.image.width },
      uMask: { value: e.mask },
      uMarks: { value: e.marks },
      uDetail: { value: e.detail },
      uDetailN: { value: e.detailN },
      uRefl: { value: e.black },
      uMaskRect: { value: new K(Fi.x0, Fi.z0, 1 / Fi.size) },
      uMarkRect: { value: new Jt(Ha.x0, Ha.z0, 1 / Ha.w, 1 / Ha.h) },
      uReflMatrix: { value: new Je() },
      uReflScale: { value: new We(0.5, 0.5) },
    },
    i = new L0({ color: 16777215, roughness: 1, metalness: 0 });
  ((i.name = "apron_wet"),
    (i.onBeforeCompile = (r) => {
      (Object.assign(r.uniforms, t),
        (r.vertexShader =
          `varying vec3 vGWorld;
` +
          r.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
  vGWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
          )),
        (r.fragmentShader = r.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
` + TP,
          )
          .replace("#include <map_fragment>", SLLowLook.pick(SLLowLook.GROUND, AP))
          .replace("#include <roughnessmap_fragment>", SLLowLook.pick("", "float roughnessFactor = gRough;"))
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
  normal = normalize(mat3(viewMatrix) * normalize(vec3(-gNxz.x, 1.0, -gNxz.y)));`,
          )
          .replace(
            "#include <lights_physical_fragment>",
            `#include <lights_physical_fragment>
` +
              SLLowLook.pick("", "material.specularColor = mix(material.specularColor, vec3(0.075), max(gPuddle, gSoak * 0.5));"),
          )
          .replace(
            "#include <lights_fragment_maps>",
            `#include <lights_fragment_maps>
` + SLLowLook.pick("", RP),
          )
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
` +
              SLLowLook.pick(
                SLLowLook.GROUND_SKY,
                "reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(40.0));",
              ),
          )));
    }),
    (i.customProgramCacheKey = () => "saltline-apron-3"));
  let s = new w0(190, 320, 1, 1).rotateX(-Math.PI / 2).translate(-65, 0, 0),
    o = new ht(s, i);
  return (
    (o.receiveShadow = !0),
    (o.castShadow = !1),
    (o.name = "apron"),
    (o.matrixAutoUpdate = !1),
    o.updateMatrix(),
    { mesh: o, material: i, uniforms: t }
  );
}
function Uw(n, e, t) {
  let i = new zn();
  (i.layers.set(0), (i.matrixAutoUpdate = !0));
  let s = new Zn(16, 16, {
    type: ro,
    format: $0,
    colorSpace: Wr,
    minFilter: yn,
    magFilter: x0,
    generateMipmaps: !0,
    depthBuffer: !0,
    stencilBuffer: !1,
    samples: 0,
  });
  s.texture.name = "planarReflection";
  let o = new K(),
    r = new K(),
    a = new Je(),
    l = new We(),
    c = new wo(),
    u = new Jt(),
    f = new Jt(),
    h = new Je().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
    p = [],
    d = { target: s, camera: i, enabled: !0, active: !1 };
  function m(x, v, y, frame) {
    let b = n.quality.planar || 0;
    if (!d.enabled || b <= 0 || !t[0].visible) {
      ((e.uReflOn.value = 0), (d.active = !1));
      return;
    }
    if ((o.setFromMatrixPosition(y.matrixWorld), o.y < 0.03)) {
      ((e.uReflOn.value = 0), (d.active = !1));
      return;
    }
    let g = n.render && n.render.resolution;
    g && g.x > 8 ? l.copy(g) : x.getDrawingBufferSize(l);
    let E = Math.max(64, Math.round((l.x * b) / 16) * 16),
      M = Math.max(32, Math.round((l.y * b) / 8) * 8);
    if (d.active && s.width === E && s.height === M && !n.params.shot && (frame & 1) === 0) return;
    ((s.width !== E || s.height !== M) && s.setSize(E, M),
      a.extractRotation(y.matrixWorld),
      r.set(0, 0, -1).applyMatrix4(a).add(o),
      i.position.set(o.x, -o.y, o.z),
      i.up.set(0, 1, 0).applyMatrix4(a),
      (i.up.y = -i.up.y),
      (r.y = -r.y),
      i.lookAt(r),
      (i.near = y.near),
      (i.far = y.far),
      i.updateMatrixWorld(!0),
      i.matrixWorldInverse.copy(i.matrixWorld).invert(),
      i.projectionMatrix.copy(y.projectionMatrix),
      e.uReflMatrix.value.copy(h).multiply(i.projectionMatrix).multiply(i.matrixWorldInverse),
      c.normal.set(0, 1, 0),
      (c.constant = 0.01),
      c.applyMatrix4(i.matrixWorldInverse),
      u.set(c.normal.x, c.normal.y, c.normal.z, c.constant));
    let _ = i.projectionMatrix.elements;
    ((f.x = (Math.sign(u.x) + _[8]) / _[0]),
      (f.y = (Math.sign(u.y) + _[9]) / _[5]),
      (f.z = -1),
      (f.w = (1 + _[10]) / _[14]),
      u.multiplyScalar(2 / u.dot(f)),
      (_[2] = u.x),
      (_[6] = u.y),
      (_[10] = u.z + 1),
      (_[14] = u.w),
      i.projectionMatrixInverse.copy(i.projectionMatrix).invert());
    let T = y.projectionMatrix.elements;
    (e.uReflScale.value.set(T[0] * 0.5, T[5] * 0.5), (e.uReflLod.value = Math.log2(Math.max(M, 1) / 270)));
    for (let w = 0; w < t.length; w++) ((p[w] = t[w].visible), (t[w].visible = !1));
    try {
      n.render.renderWorld(i, s);
    } finally {
      for (let w = 0; w < t.length; w++) t[w].visible = p[w];
    }
    ((e.uRefl.value = s.texture), (e.uReflOn.value = 1), (d.active = !0));
  }
  return ((d.pass = m), d);
}
var Og = [
    [-0.92, 0.39, 9.5, 0.06],
    [-0.75, -0.66, 5.7, 0.04],
    [-0.99, 0.12, 3.3, 0.026],
    [-0.5, 0.87, 2, 0.016],
  ],
  Bw = [
    [-0.8, 0.6, 1.31, 0.02],
    [-0.95, -0.31, 0.83, 0.014],
    [-0.35, -0.94, 0.57, 0.01],
    [-0.6, 0.8, 0.39, 0.007],
    [-1, 0.05, 0.27, 0.005],
    [0.3, 0.95, 0.47, 0.006],
    [-0.86, -0.51, 0.21, 0.0035],
  ];
for (let n of Og.concat(Bw)) {
  let e = Math.hypot(n[0], n[1]);
  ((n[0] /= e), (n[1] /= e), (n[4] = (2 * Math.PI) / n[2]), (n[5] = Math.sqrt(9.81 * n[4])));
}
var ui = (n) => (Number.isInteger(n) ? n.toFixed(1) : n.toFixed(5));
function Hw(n, e, t) {
  let i = 1 - ks.smoothstep(Math.hypot(n - 30, e), 50, 220),
    s = 0;
  for (let o of Og) s += o[3] * Math.sin(o[4] * (o[0] * n + o[1] * e) - o[5] * t);
  return Kn.seaY + s * i;
}
var CP = Og.map(
    (n) =>
      `  { float ph = ${ui(n[4])} * dot(vec2(${ui(n[0])}, ${ui(n[1])}), swp.xz) - ${ui(n[5])} * uTime; sdisp.y += ${ui(n[3])} * sin(ph); sdisp.xz += vec2(${ui(n[0])}, ${ui(n[1])}) * (${ui(n[3] * 0.6)} * cos(ph)); }`,
  ).join(`
`),
  kP = Og.map(
    (n) =>
      `  slopeA += vec2(${ui(n[0])}, ${ui(n[1])}) * (${ui(n[3] * n[4])} * cos(${ui(n[4])} * dot(vec2(${ui(n[0])}, ${ui(n[1])}), sxz) - ${ui(n[5])} * uTime));`,
  ).join(`
`),
  PP = Bw.map(
    (n) =>
      `  slopeB += vec2(${ui(n[0])}, ${ui(n[1])}) * (${ui(n[3] * n[4])} * cos(${ui(n[4])} * dot(vec2(${ui(n[0])}, ${ui(n[1])}), sxz) - ${ui(n[5])} * uTime));`,
  ).join(`
`),
  ISLE_GLSL = `
uniform vec4 uIsle;
float wReach(vec2 p){ vec2 q = p / uIsle.xy; float a = atan(q.y, q.x); return length(q) / (1.0 + 0.05 * sin(3.0 * a + 1.0) + 0.035 * sin(7.0 * a)); }
`,
  IP = `
uniform float uTime, uQuay; uniform sampler2D uDetail, uDetailN; uniform vec3 uHazeA, uHazeB, uSunDirW;
varying vec3 vGWorld; varying float vSAmp;
float gRough; vec2 gNxz; float gOcc; float gSDist; float gSpark;
${ISLE_GLSL}`,
  zP = `
{
  vec2 sxz = vGWorld.xz;
  float sd = length(cameraPosition - vGWorld); gSDist = sd;
  vec2 slopeA = vec2(0.0), slopeB = vec2(0.0);
${kP}
${PP}
  float nearB = 1.0 - smoothstep(25.0, 110.0, sd);
  vec2 t1 = texture2D(uDetailN, sxz * 0.113 + uTime * vec2(-0.021, 0.009)).ba - 0.5;
  vec2 t2 = texture2D(uDetailN, sxz * 0.031 + uTime * vec2(-0.007, -0.004)).ba - 0.5;
  vec2 t3 = texture2D(uDetailN, sxz.yx * 0.39 + uTime * vec2(0.031, -0.027)).ba - 0.5;
  gNxz = slopeA * vSAmp + slopeB * nearB + t1 * 0.2 + t2 * 0.24 + t3 * 0.1 * nearB;
  // foam / scum along the quay wall (x = 30) and around the moored hull x[33,49] z[-60,-9]
  float dq = sxz.x - 30.0;
  vec2 hq = abs(sxz - vec2(41.0, -34.5)) - vec2(4.0, 21.5);
  float dh = length(max(hq, 0.0)) + min(max(hq.x, hq.y), 0.0) - 4.0;
  float de = mix(1e3, min(dq, dh), uQuay);
  if (uIsle.x > 0.0) de = (wReach(sxz) - uIsle.w) * min(uIsle.x, uIsle.y);
  vec4 fn = texture2D(uDetail, sxz * 0.41 + uTime * vec2(-0.012, 0.007));
  vec4 fn2 = texture2D(uDetail, sxz * 0.093 + uTime * vec2(0.004, 0.003));
  float band = 1.0 - smoothstep(0.0, 0.2 + fn2.g * fn2.g * 2.2, de);
  float foam = clamp(band * smoothstep(0.5, 0.68, fn.a * 0.55 + fn.r * 0.25 + fn2.g * 0.3 + band * 0.2), 0.0, 1.0) * step(-0.3, de);
  if (uIsle.x > 0.0) {
    float lap = 0.45 + fn2.g * 0.7 + 0.12 * sin(uTime * 1.3 + fn2.r * 9.0);
    foam = (1.0 - smoothstep(lap * 0.6, lap, de)) * smoothstep(0.3, 0.55, fn.a * 0.55 + fn.r * 0.25 + fn2.g * 0.3) * step(-0.3, de);
  }
  float scum = (1.0 - smoothstep(0.0, 5.0, de)) * smoothstep(0.4, 0.7, fn2.g);
  vec3 alb = vec3(0.0045, 0.013, 0.017);
  alb = mix(alb, vec3(0.03, 0.04, 0.034), scum * 0.6);
  alb = mix(alb, uIsle.x > 0.0 ? vec3(0.85) : vec3(0.3, 0.32, 0.3), foam * (uIsle.x > 0.0 ? 1.0 : 0.7));
  diffuseColor.rgb *= alb;
  // wind structure: broad cat's-paw patches (ruffled, darker, duller) between calmer slicks, plus long swell shading
  vec4 fn3 = texture2D(uDetail, sxz * 0.0123 + uTime * vec2(0.0016, 0.0011));
  float gust = smoothstep(0.38, 0.62, fn2.g * 0.45 + fn3.g * 0.75 - 0.1);
  float swell = sin(dot(sxz, vec2(-0.118, 0.05)) - uTime * 0.55 + fn3.a * 5.0) * 0.5 + 0.5;
  gNxz = gNxz * mix(0.4, 1.35, gust) + vec2(-0.92, 0.39) * (swell - 0.5) * 0.07;
  gSpark = mix(0.55, 1.0, swell) * mix(1.0, 0.6, gust);
  diffuseColor.rgb *= mix(1.0, 0.6, gust);
  gRough = mix(mix(0.1, 0.32, smoothstep(12.0, 380.0, sd)) * mix(0.62, 1.5, gust), 0.65, max(foam, scum * 0.3));
  gNxz *= 1.0 - foam * 0.6;
  gOcc = (uIsle.x > 0.0 ? 1.0 : mix(0.3, 1.0, smoothstep(0.0, 8.0, de))) * mix(0.8, 1.05, swell);
}
`,
  ISLE_LOW_FOAM = `
if (uIsle.x > 0.0) {
  vec2 foamAt = vGWorld.xz;
  float de = (wReach(foamAt) - uIsle.w) * min(uIsle.x, uIsle.y);
  vec4 fn = texture2D(uDetail, foamAt * 0.41 + uTime * vec2(-0.012, 0.007));
  vec4 fn2 = texture2D(uDetail, foamAt * 0.093 + uTime * vec2(0.004, 0.003));
  float lap = 0.45 + fn2.g * 0.7 + 0.12 * sin(uTime * 1.3 + fn2.r * 9.0);
  float foam = (1.0 - smoothstep(lap * 0.6, lap, de)) * smoothstep(0.3, 0.55, fn.a * 0.55 + fn.r * 0.25 + fn2.g * 0.3) * step(-0.3, de);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85), foam);
  gNxz *= 1.0 - foam * 0.6;
  lowGloss *= 1.0 - foam;
  gSpark = 1.0 - foam;
}
`,
  ISLE_LOW_SKY = `
  if (uIsle.x > 0.0) reflectedLight.indirectSpecular *= gSpark;
`,
  DP = `
{
  vec3 sdir = normalize(vGWorld - cameraPosition);
  float toSun = pow(max(dot(normalize(sdir.xz + vec2(1e-5)), normalize(uSunDirW.xz)), 0.0), 3.0);
  vec3 hz = mix(uHazeA, uHazeB, toSun);
  outgoingLight = mix(outgoingLight, hz, smoothstep(220.0, 860.0, gSDist) * 0.8);
}
`;
function Dv(n, e, t, i, s) {
  let o = [n],
    r = n,
    a = t;
  for (; r < e - 0.001;) ((r = Math.min(e, r + a)), o.push(r), (a = Math.min(s, a * i)));
  return o;
}
function openSea(y) {
  let axis = (half, step) => {
      let out = Dv(half, 880, step, 1.12, 120),
        mid = Dv(-half, half, step, 1, step);
      return out.map((v) => -v).reverse().concat(mid.slice(1, -1), out);
    },
    xs = axis(48, 2),
    zs = axis(20, 2),
    position = new Float32Array(xs.length * zs.length * 3),
    normal = new Float32Array(position.length),
    index = [];
  zs.forEach((z, row) =>
    xs.forEach((x, col) => {
      let k = row * xs.length + col;
      (position.set([x, y, z], k * 3), (normal[k * 3 + 1] = 1));
      row && col && index.push(k - xs.length - 1, k - 1, k - xs.length, k - xs.length, k - 1, k);
    }),
  );
  let geometry = new pt();
  (geometry.setAttribute("position", new nt(position, 3)),
    geometry.setAttribute("normal", new nt(normal, 3)),
    geometry.setIndex(index),
    (geometry.boundingSphere = new an(new K(0, y, 0), 1300)));
  return geometry;
}
function Ow(n, e) {
  let t = Kn.seaY,
    i = Dv(27.5, 880, 0.75, 1.075, 120),
    s = Dv(48, 880, 0.9, 1.085, 120),
    r = s
      .map((_) => -_)
      .reverse()
      .concat(Dv(-48 + 0.9, 48 - 0.9, 0.9, 1, 0.9), s.slice(0)),
    a = i.length,
    l = r.length,
    c = 12,
    u = new Float32Array((a * l + c) * 3),
    f = [],
    h = 0;
  for (let _ = 0; _ < l; _++) for (let T = 0; T < a; T++) ((u[h++] = i[T]), (u[h++] = t), (u[h++] = r[_]));
  for (let _ = 0; _ < l - 1; _++)
    for (let T = 0; T < a - 1; T++) {
      let w = _ * a + T,
        S = w + 1,
        R = w + a,
        z = R + 1;
      f.push(w, R, S, S, R, z);
    }
  let p = (_, T, w, S) => {
    let R = h / 3;
    for (let [z, I] of [
      [_, T],
      [w, T],
      [_, S],
      [w, S],
    ])
      ((u[h++] = z), (u[h++] = t), (u[h++] = I));
    f.push(R, R + 2, R + 1, R + 1, R + 2, R + 3);
  };
  (p(-880, -880, 27.5, -158), p(-880, 158, 27.5, 880), p(-880, -158, -158, 158));
  let d = new pt();
  d.setAttribute("position", new nt(u, 3));
  let m = new Float32Array(u.length);
  for (let _ = 1; _ < m.length; _ += 3) m[_] = 1;
  (d.setAttribute("normal", new nt(m, 3)), d.setIndex(f), (d.boundingSphere = new an(new K(0, t, 0), 1300)));
  let x = T0.horizonAway.clone().multiplyScalar(0.85),
    v = T0.horizon.clone().multiplyScalar(0.8),
    y = {
      uTime: { value: 0 },
      uDetail: { value: e.detail },
      uDetailN: { value: e.detailN },
      uHazeA: { value: x },
      uHazeB: { value: v },
      uSunDirW: { value: Z0.dir.clone() },
      uQuay: { value: 1 },
      uIsle: { value: new Jt() },
    },
    b = new L0({ color: 16777215, roughness: 0.1, metalness: 0 });
  ((b.name = "sea"),
    (b.onBeforeCompile = (_) => {
      (Object.assign(_.uniforms, y),
        (_.vertexShader =
          `uniform float uTime; varying vec3 vGWorld; varying float vSAmp;
` +
          _.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
  vec3 swp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vSAmp = 1.0 - smoothstep(50.0, 220.0, distance(swp.xz, vec2(30.0, 0.0)));
  vec3 sdisp = vec3(0.0);
${CP}
  transformed += sdisp * vSAmp;
  vGWorld = swp;`,
          )),
        (_.fragmentShader = _.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
` + IP,
          )
          .replace("#include <map_fragment>", SLLowLook.pick(SLLowLook.SEA + ISLE_LOW_FOAM, zP))
          .replace("#include <roughnessmap_fragment>", SLLowLook.pick("", "float roughnessFactor = gRough;"))
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
  normal = normalize(mat3(viewMatrix) * normalize(vec3(-gNxz.x, 1.0, -gNxz.y)));`,
          )
          .replace(
            "#include <lights_fragment_maps>",
            `#include <lights_fragment_maps>
` + SLLowLook.pick("", "radiance *= gOcc; iblIrradiance *= gOcc;"),
          )
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
` +
              SLLowLook.pick(
                SLLowLook.SEA_SKY + ISLE_LOW_SKY,
                `
  { // sun glitter: strongest along the sun's azimuth, calmer to the sides; broken by swell and cat's paws
    vec3 sv = normalize(vGWorld - cameraPosition);
    float az = max(dot(normalize(sv.xz + vec2(1e-5)), normalize(uSunDirW.xz)), 0.0);
    reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(40.0)) * gSpark * mix(0.3, 1.0, az * az * az);
  }`,
              ),
          )
          .replace(
            "#include <opaque_fragment>",
            DP +
              `
#include <opaque_fragment>`,
          )));
    }),
    (b.customProgramCacheKey = () => "saltline-sea-1"));
  let g = new ht(d, b);
  ((g.name = "sea"), (g.receiveShadow = !0), (g.castShadow = !1), (g.frustumCulled = !1), (g.matrixAutoUpdate = !1));
  let E = new L0({ color: 724238, roughness: 0.55, metalness: 0 }),
    M = new ht(new w0(320, 4.4).rotateY(Math.PI / 2).translate(29.88, -2.18, 0), E);
  return (
    (M.name = "quaySkirt"),
    (M.receiveShadow = !0),
    (M.matrixAutoUpdate = !1),
    { mesh: g, skirt: M, uniforms: y, material: b }
  );
}
var Ww = `
uniform vec3 uBoxMin[4]; uniform vec3 uBoxMax[4];
uniform vec4 uLand; uniform vec3 uShore;
${ISLE_GLSL}bool wLand(vec2 p){
  float taper = clamp((p.x - uLand.w) / (uLand.y - uLand.w), 0.0, 1.0);
  float reach = min(uLand.z * sqrt(1.0 - pow(taper, 2.1)), uShore.x + (p.x - uLand.x) * uShore.y);
  return p.x > uLand.x && p.x < uLand.y && abs(p.y) < reach;
}
float wGround(vec2 p){
  if (uIsle.x > 0.0) return max(uShore.z, -SHORE_DEPTH * clamp((wReach(p) - SHORE_FROM) / (SHORE_TO - SHORE_FROM), 0.0, 1.0));
  return wLand(p) ? 0.0 : uShore.z;
}
bool wInside(vec3 p){
  for (int i = 0; i < 4; i++) { if (all(greaterThan(p, uBoxMin[i])) && all(lessThan(p, uBoxMax[i]))) return true; }
  return false;
}
float wPhase(float c){ float g = 0.72; return (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
`,
  LP = `
uniform float uTime, uRain, uPix, uDrip; uniform vec3 uVel, uBox, uSunDir, uSunCol, uAmb;
attribute vec4 aSeed;
varying vec3 vCol; varying float vA; varying vec2 vUv;
${Ww}
uniform vec4 uSky[8];   // roof openings (x, z, half w, half d): rain falls through these into the shed
bool wSky(vec3 p){
  for (int i = 0; i < 8; i++) { if (abs(p.x - uSky[i].x) < uSky[i].z && abs(p.z - uSky[i].y) < uSky[i].w) return true; }
  return false;
}
void main(){
  vUv = position.xy;
  float sp = 0.82 + 0.36 * aSeed.w;
  vec3 vel = uVel * sp;
  vec3 p; float len; float kill = 0.0;
  if (aSeed.w < 0.0) {                       // eave drip line (shed south eave), free-fall from 7 m
    float T = 1.19; float t = fract(uTime / T * (0.9 + 0.2 * aSeed.y) + aSeed.z) * T;
    p = vec3(mix(-16.0, 12.0, aSeed.x), 7.0 - 4.9 * t * t, -10.72 + 0.05 * sin(aSeed.x * 911.0));
    vel = vec3(0.0, -9.81 * t - 0.3, 0.0); len = 0.022 * length(vel) + 0.03;
    kill = 1.0 - uDrip;
    if (fract(aSeed.x * 37.7) > 0.55 + 0.45 * uRain) kill = 1.0;
  } else {
    p = aSeed.xyz * uBox + vel * uTime;
    p = mod(p - cameraPosition + 0.5 * uBox, uBox) - 0.5 * uBox + cameraPosition;
    len = 0.03 * length(vel);
    if (fract(aSeed.w * 7.13 + aSeed.x) > uRain) kill = 1.0;
    if (wInside(p) && !wSky(p)) kill = 1.0;
  }
  if (p.y < wGround(p.xz)) kill = 1.0;
  vec3 dir = normalize(vel);
  vec3 toP = p - cameraPosition; float dist = length(toP);
  vec3 side = normalize(cross(dir, toP));
  float w0 = 0.005 + 0.004 * fract(aSeed.w * 3.7);
  float w = max(w0, dist * uPix * 0.75);
  vec3 wp = p + dir * (len * (position.y - 0.5)) + side * (w * position.x);
  float a = (w0 / w) * smoothstep(0.7, 2.6, dist) * (1.0 - smoothstep(0.38, 0.5, dist / uBox.x));
  float c = dot(toP / max(dist, 1e-3), uSunDir);
  vCol = uAmb + uSunCol * wPhase(c);
  vA = a * (0.55 + 0.45 * fract(aSeed.w * 13.3));
  gl_Position = kill > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,
  FP = `
varying vec3 vCol; varying float vA; varying vec2 vUv;
void main(){
  float x = 1.0 - abs(vUv.x) * 2.0;
  float e = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
  gl_FragColor = vec4(vCol, vA * x * e);
}`,
  NP = `
uniform float uTime, uRain; uniform vec3 uSunDir, uSunCol, uAmb, uMaskRect; uniform sampler2D uMask;
attribute vec4 aSeed;
varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vLife;
${Ww}
vec2 sHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
void main(){
  vUv = position.xy;
  float period = 0.26 + 0.14 * aSeed.z;
  float tt = uTime / period + aSeed.w * 10.0; float cyc = floor(tt); float life = fract(tt);
  vec2 r = sHash(aSeed.xy * 91.7 + cyc * 0.371);
  vec2 rr = r - 0.5; rr *= 0.35 + 1.3 * abs(rr);                    // denser near the player
  vec2 snap = floor(cameraPosition.xz / 4.0) * 4.0;
  vec3 p = vec3(snap.x + rr.x * 30.0, 0.0, snap.y + rr.y * 30.0);
  float kill = 0.0;
  bool isle = uIsle.x > 0.0;
  if (isle) p.y = wGround(p.xz);
  vec2 muv = (p.xz - uMaskRect.xy) * uMaskRect.z;
  float inM = step(0.0, muv.x) * step(muv.x, 1.0) * step(0.0, muv.y) * step(muv.y, 1.0);
  float pud = step(textureLod(uMask, muv, 0.0).r, 0.49) * inM;
  float k = fract(aSeed.w * 5.3 + cyc * 0.17);
  if (pud < 0.5 && k > 0.3) kill = 1.0;
  if (k > 0.2 + 0.8 * uRain) kill = 1.0;
  if ((!isle && !wLand(p.xz + vec2(0.3, 0.0))) || wInside(p + vec3(0.0, 0.2, 0.0))) kill = 1.0;
  float sz = mix(0.04, 0.08, aSeed.z) * mix(0.65, 1.0, pud);
  float wd = sz * (0.7 + 1.5 * life), ht = sz * (0.4 + 1.3 * sin(life * 3.14159));
  vec3 toP = p - cameraPosition; float dist = length(toP);
  vec3 side = normalize(vec3(toP.z, 0.0, -toP.x));
  vec3 wp = p + side * (wd * position.x * 2.0) + vec3(0.0, ht * position.y + 0.004, 0.0);
  float c = dot(toP / max(dist, 1e-3), uSunDir);
  vCol = uAmb * 1.4 + uSunCol * wPhase(c) * 0.8;
  vA = (1.0 - life) * (1.0 - smoothstep(11.0, 15.0, dist)) * mix(0.5, 1.0, pud);
  vLife = life;
  gl_Position = kill > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,
  UP = `
varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vLife;
void main(){
  float x = vUv.x * 2.0, y = vUv.y;
  // little crown: a rim arc that opens outward, plus a few thrown droplets
  float dome = smoothstep(1.0, 0.25, length(vec2(x * 1.15, y * 1.5)));
  float crown = dome * (0.35 + 0.65 * smoothstep(0.25, 0.75, length(vec2(x, y * 1.4))));
  float core = smoothstep(0.5, 0.0, length(vec2(x * 1.6, (y - 0.25) * 1.6))) * (1.0 - vLife);
  float dots = smoothstep(0.16, 0.05, length(vec2(abs(x) - 0.75, y - 0.82))) + smoothstep(0.14, 0.04, length(vec2(x - 0.2, y - 0.93)));
  float a = clamp(crown * 0.5 + core * 0.8 + dots * 0.0, 0.0, 1.0) * vA * 0.6;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol, a);
}`;
function Vw(n, e, t) {
  let i = new Ra();
  (i.setAttribute("position", new nt(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0]), 3)),
    i.setIndex([0, 1, 2, 2, 1, 3]));
  let s = new Float32Array((n + e) * 4);
  for (let o = 0; o < (n + e) * 4; o++) s[o] = t();
  for (let o = n; o < n + e; o++) s[o * 4 + 3] = -1;
  return (
    i.setAttribute("aSeed", new Xs(s, 4)),
    (i.instanceCount = n + e),
    (i.boundingSphere = new an(new K(), 1e5)),
    i
  );
}
var setIsle = (vector, isle) => vector.set(...(isle ? [isle.rx, isle.rz, isle.walk, isle.shore] : [0, 0, 0, 0]));
var NO_LAND = { minX: 0, maxX: 0, halfZ: 0, taper: -1, stern: [0, 0] };
function Gw(n, e) {
  let t = n.rng && n.rng.fork ? n.rng.fork() : Math.random,
    i = Math.max(0.15, n.quality.rain || 0.5),
    s = Math.round(9e3 * i),
    o = 260,
    r = Math.round(900 * i),
    a = [0, 1, 2, 3].map(() => new K()),
    l = [0, 1, 2, 3].map(() => new K()),
    c = Z0.color.clone().multiplyScalar(1.9),
    u = T0.fog.clone().multiplyScalar(0.15),
    f = {
      uTime: { value: 0 },
      uRain: { value: 0.6 },
      uBoxMin: { value: a },
      uBoxMax: { value: l },
      uLand: { value: new Jt() },
      uShore: { value: new K() },
      uIsle: { value: new Jt() },
      uSunDir: { value: Z0.dir.clone() },
      uSunCol: { value: c },
      uAmb: { value: u },
    },
    h = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new Jt(0, 0, -1, -1)),
    defines = Object.fromEntries(Object.entries(SLFulmar.SHORE_FALL).map(([key, v]) => [`SHORE_${key.toUpperCase()}`, v.toFixed(3)])),
    p = {
      ...f,
      uSky: { value: h },
      uPix: { value: 0.002 },
      uDrip: { value: 0 },
      uVel: { value: new K(-2.6, -9.4, 1.1) },
      uBox: { value: new K(26, 15, 26) },
    },
    d = new vn({
      defines,
      uniforms: p,
      vertexShader: LP,
      fragmentShader: FP,
      transparent: !0,
      depthWrite: !1,
      blending: wr,
      side: ln,
      fog: !1,
    }),
    m = new ht(Vw(s, o, t), d);
  ((m.frustumCulled = !1),
    (m.renderOrder = 900),
    (m.name = "rain"),
    (m.matrixAutoUpdate = !1),
    (m.castShadow = m.receiveShadow = !1));
  let x = { ...f, uMask: { value: e.mask }, uMaskRect: { value: new K(Fi.x0, Fi.z0, 1 / Fi.size) } },
    v = new vn({
      defines,
      uniforms: x,
      vertexShader: NP,
      fragmentShader: UP,
      transparent: !0,
      depthWrite: !1,
      blending: wr,
      side: ln,
      fog: !1,
    }),
    y = new ht(Vw(r, 0, t), v);
  ((y.frustumCulled = !1), (y.renderOrder = 890), (y.name = "rainSplash"), (y.matrixAutoUpdate = !1));
  let b = 0.6,
    g = 0.6,
    E = 22 + t() * 25,
    M = 0,
    _ = new We();
  return {
    rain: m,
    splash: y,
    wind: p.uVel.value,
    setArea({ land = NO_LAND, seaY, isle }) {
      setIsle(f.uIsle.value, isle);
      (f.uLand.value.set(land.minX, land.maxX, land.halfZ, land.taper), f.uShore.value.set(land.stern[0], land.stern[1], seaY));
    },
    setRain(w) {
      g = Math.min(1, Math.max(0, w));
    },
    get rainLevel() {
      return b;
    },
    update(w) {
      ((M += w),
        (b += (g - b) * Math.min(1, w * 0.8)),
        (f.uTime.value = M),
        (f.uRain.value = b),
        (m.visible = y.visible = b > 0.01));
      let S = n.camera;
      if (S) {
        let I = n.render && n.render.resolution;
        (I && I.x > 8 ? _.copy(I) : n.renderer.getDrawingBufferSize(_),
          (p.uPix.value = (2 * Math.tan((S.fov * Math.PI) / 360)) / Math.max(1, _.y)));
      }
      let R = (n.level && n.level.interiorBoxes) || [],
        shelters = (n.level && n.level.shelters) || [];
      for (let I = 0; I < 4; I++) {
        let L = R[I] || shelters[I - R.length];
        L && L.min && L.max
          ? (a[I].set(L.min.x - 0.15, L.min.y - 1, L.min.z - 0.15),
            l[I].set(L.max.x + 0.15, L.max.y + 0.3, L.max.z + 0.15))
          : (a[I].set(0, 0, 0), l[I].set(0, 0, 0));
      }
      p.uDrip.value = R.length && n.physics.area === YARD_SHAPE ? 1 : 0;
      let z = (n.level && n.level.skylights) || [];
      for (let I = 0; I < 8; I++) {
        let L = z[I];
        L && L.w > 0 ? h[I].set(L.x, L.z, L.w * 0.5, (L.d || L.w) * 0.5) : h[I].set(0, 0, -1, -1);
      }
      ((E -= w), E <= 0 && ((E = 30 + t() * 30), n.events.emit("thunder", { intensity: 0.3 + 0.7 * t() })));
    },
  };
}
async function Vg(n) {
  let e = (n.quality.tex || 512) >= 1024,
    t = Math.min(8, n.renderer.capabilities.getMaxAnisotropy ? n.renderer.capabilities.getMaxAnisotropy() : 1),
    i = e ? 1024 : 512,
    s = Dw(i),
    o = Hg(s, i, { repeat: !1, aniso: 2 }),
    r = e ? 512 : 256,
    { det: a, nrm: l } = Lw(r),
    c = Hg(a, r, { aniso: t }),
    u = Hg(l, r, { aniso: t });
  try {
    document.fonts &&
      document.fonts.load &&
      (await Promise.race([
        document.fonts.load('900 40px "Big Shoulders Display"'),
        new Promise((_) => setTimeout(_, 350)),
      ]));
  } catch {}
  let f = Fw(e ? 2048 : 1024, t),
    h = new li(new Uint8Array([0, 0, 0, 255]), 1, 1);
  h.needsUpdate = !0;
  let p = { mask: o, detail: c, detailN: u, marks: f, black: h },
    d = new At();
  d.name = "ground";
  let m = Nw(n, p),
    x = Ow(n, p),
    v = Gw(n, p);
  (v.setArea(YARD_SHAPE), d.add(m.mesh, x.mesh, x.skirt, v.rain, v.splash), n.scene.add(d));
  let y = Uw(n, m.uniforms, [m.mesh, x.mesh, v.rain, v.splash]);
  n.render && n.render.addPrePass && n.render.addPrePass(y.pass);
  let b = (_, T) => {
      let w = n.level && n.level.interiorBoxes;
      if (!w) return !1;
      for (let S = 0; S < w.length; S++) {
        let R = w[S];
        if (R && R.min && _ > R.min.x && _ < R.max.x && T > R.min.z && T < R.max.z) return !0;
      }
      return !1;
    },
    g = (_, T) => _ > Fi.x0 && _ < Fi.x0 + Fi.size && T > Fi.z0 && T < Fi.z0 + Fi.size,
    E = 0,
    quaySea = x.mesh.geometry,
    openSeas = new Map(),
    M = {
      root: d,
      apron: m.mesh,
      sea: x.mesh,
      seaUniforms: x.uniforms,
      splash: v.splash,
      rain: v.rain,
      planar: y,
      reflectionTarget: y.target,
      reflectionCamera: y.camera,
      maskTexture: o,
      uniforms: m.uniforms,
      puddleDepth(_, T) {
        return !m.mesh.visible || _ > Kn.quayX || !g(_, T) || b(_, T) ? -0.2 : 0.5 - Bg(s, i, _, T, 0);
      },
      isPuddle(_, T) {
        return M.puddleDepth(_, T) > 0.015;
      },
      wetnessAt(_, T) {
        if (b(_, T)) return 0.12;
        if (!m.mesh.visible) return 0.6;
        if (_ > Kn.quayX) return 1;
        if (!g(_, T)) return 0.6;
        let w = 0.5 - Bg(s, i, _, T, 0);
        if (w > 0.015) return 1;
        let S = ks.smoothstep,
          R = S(w, -0.11, 0),
          z = S(w, -0.65, -0.02),
          I = 1 - S(Bg(s, i, _, T, 1) + z * 0.55, 0.2, 0.42);
        return Math.min(0.95, 0.25 + (1 - I) * 0.4 + R * 0.3);
      },
      seaHeight(_, T) {
        return Hw(_, T, E) - Kn.seaY + n.physics.area.seaY;
      },
      setRain(_) {
        v.setRain(_);
      },
      get rainLevel() {
        return v.rainLevel;
      },
      setReflections(_) {
        y.enabled = !!_;
      },
      setArea(id, shape) {
        let yard = id === "yard";
        ((m.mesh.visible = x.skirt.visible = yard),
          (!yard && !openSeas.has(shape.seaY) && openSeas.set(shape.seaY, openSea(shape.seaY))),
          (x.mesh.geometry = yard ? quaySea : openSeas.get(shape.seaY)),
          (x.uniforms.uQuay.value = yard ? 1 : 0),
          v.setArea(shape));
        setIsle(x.uniforms.uIsle.value, shape.isle);
      },
      update(_) {
        ((E += _),
          v.update(_),
          (m.uniforms.uTime.value = E),
          (m.uniforms.uRain.value = v.rainLevel),
          (x.uniforms.uTime.value = E));
      },
    };
  return M;
}
async function BP(n) {
  let e = n.scene.children.find(
    (o) =>
      o.isMesh &&
      o.geometry &&
      o.geometry.type === "PlaneGeometry" &&
      o.geometry.parameters &&
      o.geometry.parameters.width === 80,
  );
  (e && n.scene.remove(e), (n.ground = await Vg(n)));
  let t = new At(),
    i = (o, r, a, l, c, u = 0) => {
      let f = new ht(o, r);
      return (f.position.set(a, l, c), (f.rotation.y = u), (f.castShadow = f.receiveShadow = !0), t.add(f), f);
    },
    s = (o) => n.mats.get(o);
  return (
    i(new R0(6.06, 2.59, 2.44), s("paint_red"), 3, 1.295, -0.2),
    i(new R0(6.06, 2.59, 2.44), s("paint_blue"), 9.4, 1.295, -0.2),
    i(new R0(6.06, 2.59, 2.44), s("paint_teal"), 9.4, 3.885, -0.2),
    i(new R0(12.19, 2.59, 2.44), s("paint_yellow"), 3, 1.295, 11.2),
    i(new R0(6.06, 2.59, 2.44), s("paint_white"), 12.4, 1.295, 11.2),
    i(new R0(1.1, 1.1, 1.1), s("paint_orange"), 5.6, 0.55, 4.7, 0.4),
    i(new io(0.29, 0.29, 0.88, 20), s("plastic_blue"), 3.9, 0.44, 6.3),
    i(new io(0.29, 0.29, 0.88, 20), s("steel_rust"), 4.6, 0.44, 6.6),
    i(new io(0.06, 0.06, 5, 10), s("steel_galv"), 12.5, 2.5, 6.2),
    i(new R0(0.08, 1.6, 0.08), n.mats.emissive(16726556, 6), 6.6, 0.82, 2.6),
    i(new R0(0.08, 1.6, 0.08), n.mats.emissive(3524863, 5), 2.2, 0.82, 3.2),
    i(new R0(2.4, 0.08, 0.06), n.mats.emissive(16773328, 6), 9.4, 2.2, 1.06),
    i(new R0(0.3, 0.12, 0.3), n.mats.emissive(16760944, 12), 12.5, 5, 6.2),
    i(new R0(0.06, 1.2, 0.06), n.mats.emissive(5832570, 5), 23, 0.62, 8.2),
    i(new R0(1.2, 1.2, 1.2), s("steel_dark"), 22.4, 0.6, 9.6, 0.3),
    n.scene.add(t),
    { cam: [-9, 1.65, 5.6], target: [14, 0.4, 5] }
  );
}
var Wv = {};
ar(Wv, { create: () => f1, showcase: () => KP });
function Nv(n) {
  let i = new Float32Array(4096),
    s = n >>> 0,
    o = () => {
      ((s |= 0), (s = (s + 1831565813) | 0));
      let l = Math.imul(s ^ (s >>> 15), 1 | s);
      return ((l = (l + Math.imul(l ^ (l >>> 7), 61 | l)) ^ l), ((l ^ (l >>> 14)) >>> 0) / 4294967296);
    };
  for (let l = 0; l < 4096; l++) i[l] = o();
  let r = (l, c) => {
    let u = Math.floor(l),
      f = Math.floor(c),
      h = l - u,
      p = c - f;
    ((h = h * h * (3 - 2 * h)), (p = p * p * (3 - 2 * p)));
    let d = u & 63,
      m = (u + 1) & 63,
      x = (f & 63) * 64,
      v = ((f + 1) & 63) * 64,
      y = i[x + d],
      b = i[x + m],
      g = i[v + d],
      E = i[v + m];
    return y + (b - y) * h + (g - y + (y - b - g + E) * h) * p;
  };
  return {
    noise: r,
    fbm: (l, c, u = 4) => {
      let f = 0,
        h = 0.5,
        p = 0;
      for (let d = 0; d < u; d++)
        ((f += r(l, c) * h), (p += h), (l = l * 2.03 + 17.1), (c = c * 2.03 + 9.7), (h *= 0.5));
      return f / p;
    },
    rnd: o,
  };
}
var Do = (n, e, t) => {
    let i = (t - n) / (e - n);
    return ((i = i < 0 ? 0 : i > 1 ? 1 : i), i * i * (3 - 2 * i));
  },
  uh = 4,
  Wg = 2;
function qw(n = 128) {
  let e = n * uh,
    t = n * Wg,
    i = new Uint8Array(e * t * 4),
    s = Nv(9173),
    o = new Float32Array(n * n),
    r = new Float32Array(n * n),
    a = new Float32Array(n * n);
  for (let c = 0; c < uh * Wg; c++) {
    let u = c % uh,
      f = Math.floor(c / uh),
      h = c * 13.37 + 3.1,
      p = c * 7.77 + 1.3;
    for (let d = 0; d < n; d++)
      for (let m = 0; m < n; m++) {
        let x = ((m + 0.5) / n) * 2 - 1,
          v = ((d + 0.5) / n) * 2 - 1,
          y = 1 - Do(0.78, 0.98, Math.max(Math.abs(x), Math.abs(v))),
          b,
          g,
          E;
        if (c === 6) {
          let _ = v * 0.5 + 0.5,
            T = 0.16 + 0.5 * _ * _,
            w = (s.fbm(x * 2 + h, _ * 2 + p, 3) - 0.5) * 0.25,
            S = 1 - Do(T * 0.3, T, Math.abs(x + w * _)),
            R = s.fbm(x * 9 + h, _ * 2.2 + p, 4),
            z = 1 - Do(0.55, 0.95, _ - (s.noise(x * 6 + h, 3.3) - 0.5) * 0.35),
            I = Do(0, 0.12, _);
          ((b = S * z * I * Do(0.22, 0.7, R + 0.25 * (1 - _))), (g = S * z), (E = b * 0.5));
        } else {
          let _ = c === 7,
            T = _ ? 0.3 : 0.6,
            w = (s.fbm(x * 1.4 + h, v * 1.4 + p, 3) - 0.5) * T,
            S = (s.fbm(x * 1.4 + p + 5.2, v * 1.4 + h + 1.7, 3) - 0.5) * T,
            R = x + w,
            z = v + S,
            I = Math.sqrt(R * R + z * z),
            L = (s.fbm(R * 2.2 + h, z * 2.2 + p, 3) - 0.5) * 0.6,
            U = 1 - Do(0, _ ? 0.84 : 0.8, I + L),
            k = s.fbm(R * 4.2 + h * 2, z * 4.2 + p * 2, 5),
            C = U * (_ ? 0.8 + 0.7 * k : 0.25 + 1.5 * k);
          ((b = Do(_ ? 0.02 : 0.06, _ ? 0.7 : 0.95, C)),
            (g = U),
            (E = U * 0.55 + U * s.fbm(R * 3.1 + h * 3, z * 3.1 + p * 3, 3) * 0.9));
        }
        let M = d * n + m;
        ((r[M] = b * y), (a[M] = g), (o[M] = E * y));
      }
    for (let d = 0; d < n; d++)
      for (let m = 0; m < n; m++) {
        let x = Math.max(0, m - 2),
          v = Math.min(n - 1, m + 2),
          y = Math.max(0, d - 2),
          b = Math.min(n - 1, d + 2),
          g = ((o[d * n + v] - o[d * n + x]) * n) / 8,
          E = ((o[b * n + m] - o[y * n + m]) * n) / 8,
          M = 0.55,
          _ = -g * M,
          T = -E * M,
          w = 1 / Math.sqrt(_ * _ + T * T + 1);
        ((_ *= w), (T *= w));
        let S = ((f * n + d) * e + u * n + m) * 4,
          R = d * n + m;
        ((i[S] = Math.round((_ * 0.5 + 0.5) * 255)),
          (i[S + 1] = Math.round((T * 0.5 + 0.5) * 255)),
          (i[S + 2] = Math.min(255, a[R] * 255)),
          (i[S + 3] = Math.min(255, r[R] * 255)));
      }
  }
  let l = new li(i, e, t, $0, wi);
  return (
    (l.magFilter = x0),
    (l.minFilter = yn),
    (l.generateMipmaps = !0),
    (l.wrapS = l.wrapT = Vi),
    (l.colorSpace = ci),
    (l.needsUpdate = !0),
    l
  );
}
var c1 = 4,
  Uv = 2,
  mo = 0,
  Bv = 1,
  Gl = 2,
  HP = 3,
  Hv = 4,
  Gg = 5,
  fh = 6,
  qg = 7;
function Xw(n = 128) {
  let e = n * c1,
    t = n * Uv,
    i = new Uint8Array(e * t * 4),
    s = Nv(4441),
    o = [0, 1].map(() => {
      let a = 7 + Math.floor(s.rnd() * 4),
        l = [];
      for (let c = 0; c < a; c++)
        l.push({
          a: (c / a + (s.rnd() - 0.5) * 0.12) * Math.PI * 2,
          l: 0.35 + s.rnd() * 0.6,
          w: 0.018 + s.rnd() * 0.05,
          g: 0.5 + s.rnd() * 0.5,
        });
      return l;
    });
  for (let a = 0; a < 8; a++) {
    let l = a % c1,
      c = Math.floor(a / c1);
    for (let u = 0; u < n; u++)
      for (let f = 0; f < n; f++) {
        let h = ((f + 0.5) / n) * 2 - 1,
          p = ((u + 0.5) / n) * 2 - 1,
          d = Math.sqrt(h * h + p * p),
          m = 1 - Do(0.86, 0.99, Math.max(Math.abs(h), Math.abs(p))),
          x = 0;
        if (a === mo) {
          let b = Math.max(0, 1 - d);
          x = b * b * b * 0.75 + Math.exp(-d * d * 22) * 0.5;
        } else if (a === Bv) {
          let b = Math.pow(Math.max(0, 1 - h * h), 1.5);
          x = Math.exp(-(p * p) / (0.42 * 0.42)) * b;
        } else if (a === Gl || a === HP) {
          let b = o[a - Gl],
            g = Math.atan2(p, h);
          for (let E of b) {
            let M = Math.abs(g - E.a) % (Math.PI * 2);
            M > Math.PI && (M = Math.PI * 2 - M);
            let _ = Math.sin(Math.min(M, 1.5)) * d;
            M < 1.5 &&
              (x += E.g * Math.exp(-(_ * _) / (E.w * E.w * (0.4 + d))) * Math.pow(Math.max(0, 1 - d / E.l), 1.4));
          }
          x =
            x * (0.7 + 0.6 * s.fbm(h * 5 + a * 9, p * 5, 3)) +
            Math.exp(-d * d * 70) * 1.2 +
            Math.max(0, 1 - d * 2.2) * 0.06;
        } else if (a === Hv) {
          let b = Math.atan2(p, h),
            g = 0.78 + (s.noise(Math.cos(b) * 2 + 5, Math.sin(b) * 2 + 5) - 0.5) * 0.04;
          x =
            Math.exp(-((d - g) * (d - g)) / (0.03 * 0.03)) *
              (0.6 + 0.4 * s.noise(Math.cos(b) * 5 + 9, Math.sin(b) * 5 + 9)) +
            0.05 * Do(0.2, 0.78, d) * (1 - Do(0.78, 0.8, d));
        } else if (a === Gg) {
          let b = (s.fbm(h * 1.6 + 3.3, p * 1.6 + 8.1, 3) - 0.5) * 0.5,
            g = (s.fbm(h * 1.6 + 7.7, p * 1.6 + 2.2, 3) - 0.5) * 0.5,
            E = h + b,
            M = p + g,
            _ = Math.sqrt(E * E + M * M),
            T = 1 - Do(0, 0.84, _),
            w = s.fbm(E * 4 + 1.1, M * 4 + 6.6, 5);
          x = Do(0.04, 0.9, T * (0.3 + 1.4 * w)) * (0.45 + 0.75 * T);
        } else if (a === fh) x = 1 - Do(0.3, 0.62, d);
        else if (a === qg) {
          let b = h * 0.5 + 0.5,
            g = 0.22 + 0.3 * b,
            E = Math.exp(-(p * p) / (g * g)) * Math.pow(b, 1.8),
            M = (h - 0.8) / 0.16;
          (h > 0.8 && (E *= Math.max(0, 1 - M * M)), (x = E * 1.15));
        }
        x *= m;
        let v = Math.max(0, Math.min(255, x * 255)),
          y = ((c * n + u) * e + l * n + f) * 4;
        ((i[y] = i[y + 1] = i[y + 2] = v), (i[y + 3] = 255));
      }
  }
  let r = new li(i, e, t, $0, wi);
  return (
    (r.magFilter = x0),
    (r.minFilter = yn),
    (r.generateMipmaps = !0),
    (r.wrapS = r.wrapT = Vi),
    (r.colorSpace = ci),
    (r.needsUpdate = !0),
    r
  );
}
var pu = 4,
  Fv = 2,
  Oa = { bullet_metal: [0, 1], bullet_concrete: [2, 3], bullet_wood: [4], scorch: [5], soot: [6], bullet_glass: [7] };
function Yw(n = 256) {
  let e = n * pu,
    t = n * Fv,
    i = document.createElement("canvas");
  ((i.width = e), (i.height = t));
  let s = document.createElement("canvas");
  ((s.width = e), (s.height = t));
  let o = document.createElement("canvas");
  ((o.width = e), (o.height = t));
  let r = i.getContext("2d"),
    a = s.getContext("2d"),
    l = o.getContext("2d", { willReadFrequently: !0 });
  ((l.fillStyle = "rgb(128,128,128)"), l.fillRect(0, 0, e, t));
  let c = (M, _) => {
      let T = l.createRadialGradient(0, 0, 0, 0, 0, _);
      for (let [w, S] of M) T.addColorStop(w, `rgb(${S},${S},${S})`);
      ((l.fillStyle = T), l.beginPath(), l.arc(0, 0, _, 0, Math.PI * 2), l.fill());
    },
    f = Nv(77123).rnd;
  ((a.fillStyle = "rgb(0,235,0)"), a.fillRect(0, 0, e, t));
  let h = Math.PI * 2,
    p = (M, _, T, w = 22, S = 1) => {
      M.beginPath();
      for (let R = 0; R < w; R++) {
        let z = (R / w) * h,
          I = _ * (1 + (f() - 0.5) * T),
          L = Math.cos(z) * I,
          U = Math.sin(z) * I * S;
        R ? M.lineTo(L, U) : M.moveTo(L, U);
      }
      M.closePath();
    },
    d = (M, _, T, w, S, R, z) => {
      M.beginPath();
      let I = T,
        L = _;
      M.moveTo(Math.cos(L) * I, Math.sin(L) * I);
      let U = 5 + Math.floor(f() * 4);
      for (let k = 1; k <= U; k++)
        ((I = T + ((w - T) * k) / U), (L += (f() - 0.5) * S), M.lineTo(Math.cos(L) * I, Math.sin(L) * I));
      ((M.strokeStyle = z), (M.lineWidth = R), (M.lineCap = "round"), (M.lineJoin = "round"), M.stroke());
    },
    m = (M, _) => {
      let T = ((M % pu) + 0.5) * n,
        w = (Math.floor(M / pu) + 0.5) * n,
        S = n / 2;
      for (let R of [r, a, l]) (R.save(), R.beginPath(), R.rect(T - S, w - S, n, n), R.clip(), R.translate(T, w));
      (_(S), r.restore(), a.restore(), l.restore());
    },
    x = (M, _, T, w) => {
      let S = M.createRadialGradient(0, 0, _, 0, 0, T);
      for (let [R, z] of w) S.addColorStop(R, z);
      return S;
    };
  for (let M of Oa.bullet_metal)
    m(M, (_) => {
      ((r.fillStyle = x(r, _ * 0.1, _ * 0.6, [
        [0, "rgba(14,13,12,0.4)"],
        [0.5, "rgba(18,17,16,0.14)"],
        [1, "rgba(20,20,20,0)"],
      ])),
        r.fillRect(-_, -_, 2 * _, 2 * _));
      let T = 6 + Math.floor(f() * 5);
      for (let k = 0; k < T; k++) {
        let C = f() * h;
        d(r, C, _ * 0.2, _ * (0.38 + f() * 0.45), 0.3, 0.8 + f() * 1, "rgba(8,8,8,0.55)");
      }
      let w = _ * (0.24 + f() * 0.08),
        S = 0.7 + f() * 0.5,
        R = f() * h,
        z = (k, C, A, F, H, N) => {
          for (let J of [r, a]) (J.save(), J.translate(k, C), J.rotate(F));
          let Z = [];
          for (let J = 0; J < N; J++) Z.push(1 + (f() - 0.5) * H);
          let Q = (J, G) => {
            J.beginPath();
            for (let te = 0; te < N; te++) {
              let oe = (te / N) * h,
                ee = A * Z[te] * G,
                le = Math.cos(oe) * ee,
                xe = Math.sin(oe) * ee * S;
              te ? J.lineTo(le, xe) : J.moveTo(le, xe);
            }
            J.closePath();
          };
          (Q(r, 1),
            (r.lineJoin = "miter"),
            (r.strokeStyle = "rgba(92,54,36,0.95)"),
            (r.lineWidth = Math.max(1.5, A * 0.14)),
            r.stroke());
          let W = 150 + Math.floor(f() * 50);
          (Q(r, 1),
            (r.fillStyle = x(r, 0, A * 1.2, [
              [0, `rgb(${W - 30},${W - 26},${W - 20})`],
              [0.7, `rgb(${W + 30},${W + 33},${W + 36})`],
              [1, `rgb(${W},${W + 3},${W + 6})`],
            ])),
            r.fill(),
            Q(a, 1),
            (a.fillStyle = "rgb(0,85,255)"),
            a.fill(),
            r.restore(),
            a.restore());
        };
      z(0, 0, w, R, 0.75, 11);
      let I = 2 + Math.floor(f() * 4);
      for (let k = 0; k < I; k++) {
        let C = f() * h,
          A = w * (1 + f() * 0.7);
        z(Math.cos(C) * A, Math.sin(C) * A, w * (0.15 + f() * 0.3), f() * h, 0.8, 7);
      }
      for (let k = 0; k < 9; k++) {
        let C = f() * h,
          A = w * 0.3,
          F = w * (0.6 + f() * 0.3);
        (r.beginPath(),
          r.moveTo(Math.cos(C) * A, Math.sin(C) * A),
          r.lineTo(Math.cos(C + 0.1) * F, Math.sin(C + 0.1) * F),
          (r.strokeStyle = f() < 0.5 ? "rgba(245,246,248,0.7)" : "rgba(70,72,76,0.5)"),
          (r.lineWidth = 0.8),
          r.stroke());
      }
      let L = _ * (0.1 + f() * 0.025),
        U = 8 + Math.floor(f() * 5);
      for (let k = 0; k < U; k++) {
        if (f() < 0.15) continue;
        let C = ((k + (f() - 0.5) * 0.6) / U) * h,
          A = L * (1.25 + f() * 0.9),
          F = 0.16 + f() * 0.16,
          H = 205 + Math.floor(f() * 50);
        (r.beginPath(),
          r.moveTo(Math.cos(C - F) * L * 0.9, Math.sin(C - F) * L * 0.9),
          r.lineTo(Math.cos(C) * A, Math.sin(C) * A),
          r.lineTo(Math.cos(C + F) * L * 0.9, Math.sin(C + F) * L * 0.9),
          r.closePath(),
          (r.fillStyle = `rgb(${H},${H},${Math.min(255, H + 4)})`),
          r.fill(),
          (r.strokeStyle = "rgba(40,40,42,0.6)"),
          (r.lineWidth = 0.7),
          r.stroke());
      }
      (a.beginPath(),
        a.arc(0, 0, L * 1.8, 0, h),
        (a.fillStyle = "rgb(0,60,255)"),
        a.fill(),
        p(r, L, 0.3, 11),
        (r.fillStyle = x(r, 0, L, [
          [0, "#000000"],
          [0.8, "#040404"],
          [1, "#141414"],
        ])),
        r.fill(),
        c(
          [
            [0, 0],
            [0.26, 10],
            [0.36, 240],
            [0.5, 200],
            [0.62, 100],
            [1, 128],
          ],
          L * 3.4,
        ),
        p(a, L, 0.1, 11),
        (a.fillStyle = "rgb(0,250,0)"),
        a.fill());
    });
  for (let M of Oa.bullet_concrete)
    m(M, (_) => {
      ((r.fillStyle = x(r, _ * 0.2, _ * 0.9, [
        [0, "rgba(186,180,168,0.22)"],
        [0.6, "rgba(180,175,165,0.07)"],
        [1, "rgba(170,165,155,0)"],
      ])),
        r.fillRect(-_, -_, 2 * _, 2 * _));
      let T = 4 + Math.floor(f() * 4);
      for (let I = 0; I < T; I++) {
        let L = f() * h,
          U = _ * (0.5 + f() * 0.42);
        (d(r, L, _ * 0.25, U, 0.35, 1.3 + f() * 1.3, "rgba(20,19,18,0.75)"),
          f() < 0.5 && d(r, L + (f() - 0.5) * 0.6, U * 0.7, U * 1.05, 0.6, 0.9, "rgba(20,19,18,0.5)"));
      }
      let w = _ * (0.33 + f() * 0.09),
        S = 12,
        R = [];
      for (let I = 0; I < S; I++) R.push(1 + (f() - 0.5) * 0.6);
      let z = (I, L, U, k) => {
        I.beginPath();
        for (let C = 0; C < S; C++) {
          let A = (C / S) * h,
            F = w * R[C] * L;
          C ? I.lineTo(Math.cos(A) * F + U, Math.sin(A) * F + k) : I.moveTo(Math.cos(A) * F + U, Math.sin(A) * F + k);
        }
        I.closePath();
      };
      (z(r, 1.05, 1.5, 1.5),
        (r.fillStyle = "rgba(22,21,20,0.8)"),
        r.fill(),
        z(r, 1, 0, 0),
        (r.fillStyle = x(r, w * 0.1, w * 1.1, [
          [0, "#35332f"],
          [0.4, "#6f6b63"],
          [0.8, "#8f8b82"],
          [1, "#9a968c"],
        ])),
        r.fill(),
        z(r, 0.97, -1, -1),
        (r.strokeStyle = "rgba(206,201,190,0.55)"),
        (r.lineWidth = 1.2),
        r.stroke());
      for (let I = 0; I < 6; I++) {
        let L = f() * h;
        d(r, L, w * 0.2, w * 0.9, 0.5, 1, "rgba(28,27,25,0.5)");
      }
      for (let I = 0; I < 60; I++) {
        let L = f() * h,
          U = Math.sqrt(f()) * w * 0.85;
        ((r.fillStyle = f() < 0.55 ? "rgba(36,34,32,0.6)" : "rgba(196,191,180,0.6)"),
          r.beginPath(),
          r.arc(Math.cos(L) * U, Math.sin(L) * U, 0.7 + f() * 2, 0, h),
          r.fill());
      }
      (p(r, w * 0.3, 0.45, 9),
        (r.fillStyle = x(r, 0, w * 0.33, [
          [0, "#060606"],
          [0.7, "#161514"],
          [1, "#2c2a27"],
        ])),
        r.fill(),
        c(
          [
            [0, 0],
            [0.24, 20],
            [0.3, 70],
            [0.8, 112],
            [0.88, 150],
            [1, 128],
          ],
          w * 1.15,
        ));
      for (let I = 0; I < 22; I++) {
        let L = f() * h,
          U = w * (1.15 + f() * 1.3);
        ((r.fillStyle = f() < 0.5 ? "rgba(190,185,175,0.45)" : "rgba(30,29,27,0.45)"),
          r.beginPath(),
          r.arc(Math.cos(L) * U, Math.sin(L) * U, 0.6 + f() * 1.6, 0, h),
          r.fill());
      }
    });
  for (let M of Oa.bullet_wood)
    m(M, (_) => {
      (p(r, _ * 0.27, 0.7, 11, 1.45), (r.fillStyle = "rgba(206,182,140,0.85)"), r.fill());
      for (let T = 0; T < 46; T++) {
        let w = (f() - 0.5) * _ * 0.62,
          S = _ * (0.25 + f() * 0.6) * (1 - Math.abs(w) / (_ * 0.4)),
          R = (f() - 0.5) * _ * 0.2;
        (r.beginPath(),
          r.moveTo(w, R - S),
          r.lineTo(w + (f() - 0.5) * 5, R + S),
          (r.strokeStyle = f() < 0.5 ? "rgba(236,216,172,0.85)" : "rgba(88,62,38,0.7)"),
          (r.lineWidth = 0.8 + f() * 2.2),
          r.stroke());
      }
      (p(r, _ * 0.1, 0.5, 9, 1.1),
        (r.fillStyle = x(r, 0, _ * 0.12, [
          [0, "#050403"],
          [0.8, "#140f0a"],
          [1, "#3a2a1a"],
        ])),
        r.fill(),
        c(
          [
            [0, 0],
            [0.5, 30],
            [0.8, 140],
            [1, 128],
          ],
          _ * 0.17,
        ));
    });
  for (let M of Oa.scorch)
    m(M, (_) => {
      ((r.fillStyle = x(r, 0, _ * 0.98, [
        [0, "rgba(6,5,5,0.92)"],
        [0.3, "rgba(10,9,8,0.85)"],
        [0.55, "rgba(22,18,15,0.5)"],
        [0.8, "rgba(30,24,20,0.16)"],
        [1, "rgba(30,24,20,0)"],
      ])),
        r.fillRect(-_, -_, 2 * _, 2 * _));
      for (let T = 0; T < 90; T++) {
        let w = f() * h,
          S = _ * (0.1 + f() * 0.3),
          R = _ * (0.5 + f() * 0.46);
        (r.beginPath(),
          r.moveTo(Math.cos(w - 0.03) * S, Math.sin(w - 0.03) * S),
          r.lineTo(Math.cos(w) * R, Math.sin(w) * R),
          r.lineTo(Math.cos(w + 0.03) * S, Math.sin(w + 0.03) * S),
          r.closePath(),
          (r.fillStyle = `rgba(8,7,6,${0.12 + f() * 0.3})`),
          r.fill());
      }
      for (let T = 0; T < 60; T++) {
        let w = f() * h,
          S = _ * (0.15 + f() * 0.6);
        ((r.fillStyle = f() < 0.3 ? "rgba(150,140,128,0.25)" : "rgba(0,0,0,0.4)"),
          r.beginPath(),
          r.arc(Math.cos(w) * S, Math.sin(w) * S, 1 + f() * 4, 0, h),
          r.fill());
      }
    });
  for (let M of Oa.soot)
    m(M, (_) => {
      for (let T = 0; T < 14; T++) {
        let w = f() * h,
          S = f() * _ * 0.3,
          R = _ * (0.15 + f() * 0.3),
          z = Math.cos(w) * S,
          I = Math.sin(w) * S,
          L = r.createRadialGradient(z, I, 0, z, I, R);
        (L.addColorStop(0, "rgba(8,8,8,0.4)"),
          L.addColorStop(1, "rgba(8,8,8,0)"),
          (r.fillStyle = L),
          r.fillRect(-_, -_, 2 * _, 2 * _));
      }
      (p(r, _ * 0.1, 0.4, 12), (r.fillStyle = "rgba(0,0,0,0.9)"), r.fill());
    });
  for (let M of Oa.bullet_glass)
    m(M, (_) => {
      ((r.fillStyle = x(r, 0, _ * 0.5, [
        [0, "rgba(235,240,242,0.55)"],
        [1, "rgba(235,240,242,0)"],
      ])),
        r.fillRect(-_, -_, 2 * _, 2 * _));
      for (let T = 0; T < 13; T++) {
        let w = ((T + f() * 0.6) / 13) * h;
        d(r, w, _ * 0.07, _ * (0.5 + f() * 0.45), 0.12, 0.9 + f(), "rgba(240,246,248,0.85)");
      }
      for (let T = 0; T < 3; T++) {
        let w = _ * (0.2 + T * 0.17 + f() * 0.05);
        for (let S = 0; S < 9; S++) {
          if (f() < 0.45) continue;
          let R = (S / 9) * h;
          (r.beginPath(),
            r.arc(0, 0, w, R, R + 0.5),
            (r.strokeStyle = "rgba(240,246,248,0.6)"),
            (r.lineWidth = 1),
            r.stroke());
        }
      }
      (p(r, _ * 0.07, 0.3, 10), (r.fillStyle = "#060606"), r.fill());
    });
  let v = new Rs(i);
  ((v.colorSpace = In), (v.anisotropy = 4));
  let y = new Rs(s);
  y.colorSpace = ci;
  let b = 2 / n,
    g = (M) => {
      let _ = M % pu,
        T = Math.floor(M / pu);
      return [(_ + b) / pu, 1 - (T + 1 - b) / Fv, (_ + 1 - b) / pu, 1 - (T + b) / Fv];
    },
    E = null;
  try {
    let M = l.getImageData(0, 0, e, t),
      _ = M.data;
    if (_ && _.length === e * t * 4) {
      let T = l.createImageData(e, t),
        w = T.data,
        S = 5 / 255;
      for (let R = 0; R < t; R++) {
        let z = Math.max(0, R - 1) * e,
          I = Math.min(t - 1, R + 1) * e;
        for (let L = 0; L < e; L++) {
          let U = Math.max(0, L - 1),
            k = Math.min(e - 1, L + 1),
            C = (_[(R * e + k) * 4] - _[(R * e + U) * 4]) * S,
            A = (_[(I + L) * 4] - _[(z + L) * 4]) * S,
            F = 1 / Math.sqrt(C * C + A * A + 1),
            H = (R * e + L) * 4;
          ((w[H] = (-C * F * 0.5 + 0.5) * 255),
            (w[H + 1] = (A * F * 0.5 + 0.5) * 255),
            (w[H + 2] = (F * 0.5 + 0.5) * 255),
            (w[H + 3] = 255));
        }
      }
      (l.putImageData(T, 0, 0), (E = new Rs(o)), (E.colorSpace = ci));
    }
  } catch {
    E = null;
  }
  return { map: v, orm: y, nrm: E, uv: g };
}
var OP = `
attribute vec4 aPos;    // xyz centre, w size (m)
attribute vec4 aAxis;   // mode 1: stretch axis (length = streak length); mode 2: plane normal; w = roll (rad)
attribute vec4 aCol;    // rgb (HDR), a
attribute vec4 aMisc;   // x atlas frame, y mode (0 billboard, 1 velocity-stretched, 2 surface-aligned), z age 0..1, w sun visibility
uniform vec2 uAtlas;
uniform float uPx;      // world size of one pixel at distance 1
varying vec2 vUv;
varying vec4 vCol;
varying vec3 vOff;
varying vec3 vToCam;
varying vec3 vInfo;     // view z, age, shade
varying float vSoftD;
varying vec3 vT;
varying vec3 vB;
void main() {
  vec2 c = position.xy;
  vec3 center = aPos.xyz; float size = aPos.w; float mode = aMisc.y;
  vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 toCam = cameraPosition - center; float dist = length(toCam); toCam /= max(dist, 1e-4);
  float sn = sin(aAxis.w), cs = cos(aAxis.w);
  vec2 rc = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  vec3 off; float comp = 1.0;
  if (mode < 0.5) {
    off = (camR * rc.x + camU * rc.y) * size;
    vT = camR * cs + camU * sn; vB = camU * cs - camR * sn;
  } else if (mode < 1.5) {
    float len = length(aAxis.xyz); vec3 d = aAxis.xyz / max(len, 1e-5);
    vec3 side = cross(d, toCam); float sl = length(side); side = sl > 1e-3 ? side / sl : camR;
    float w = max(size, dist * uPx * 1.4); comp = size / w;
    if (aMisc.w > 1.5) w = min(w, dist * uPx * aMisc.w);       // additive only: cap on-screen width (tracers near the lens)
    off = d * (c.x * max(len, w)) + side * (c.y * w);
    vT = d; vB = side;
  } else {
    vec3 n = normalize(aAxis.xyz);
    vec3 t = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(vec3(0.0, 1.0, 0.0), n));
    vec3 b = cross(n, t);
    off = (t * rc.x + b * rc.y) * size;
    vT = t * cs + b * sn; vB = b * cs - t * sn;
  }
  vec4 mv = viewMatrix * vec4(center + off, 1.0);
  gl_Position = projectionMatrix * mv;
  float f = floor(aMisc.x + 0.5);
  float col = mod(f, uAtlas.x), row = floor(f / uAtlas.x);
  vUv = (vec2(col, row) + c + 0.5) / uAtlas;
  vCol = vec4(aCol.rgb * comp, aCol.a);
  vOff = off / max(size, 1e-4);
  vToCam = toCam;
  vInfo = vec3(mv.z, aMisc.z, aMisc.w);
  vSoftD = clamp(size * 0.4, 0.04, 0.7);
}`,
  Jw = `
uniform sampler2D uTex;
uniform sampler2D uDepth;
uniform vec2 uRes;
uniform vec2 uNearFar;
uniform float uSoft;
varying vec2 vUv;
varying vec4 vCol;
varying vec3 vOff;
varying vec3 vToCam;
varying vec3 vInfo;
varying float vSoftD;
varying vec3 vT;
varying vec3 vB;
float softFade() {
  float s = 1.0;
  if (uSoft > 0.5) {
    float d = texture2D(uDepth, gl_FragCoord.xy / uRes).x;
    float zs = (uNearFar.x * uNearFar.y) / ((uNearFar.y - uNearFar.x) * d - uNearFar.y);
    s = clamp((vInfo.x - zs) / vSoftD, 0.0, 1.0);
  }
  return s;
}`,
  VP =
    Jw +
    `
uniform vec3 uSun, uSunDir, uAmbLo, uAmbHi;
void main() {
  vec4 t = texture2D(uTex, vUv);
  float er = vInfo.y * 0.45;                                  // wisps erode as the puff ages
  float a = smoothstep(er, er + (vInfo.z > 1.5 ? 0.38 : 0.6), t.a) * vCol.a;   // fire lobes: denser body, crisper edge
  a *= softFade() * smoothstep(0.2, 0.9, -vInfo.x);           // soft intersection + fade right at the lens
  if (a < 0.004) discard;
  vec3 V = normalize(vToCam);
  vec3 q = vOff * 2.0; float r2 = min(dot(q, q), 1.0);
  vec3 Ns = q + V * (sqrt(1.0 - r2) * 0.9 + 0.05);            // overall sphere normal
  vec2 tn = t.rg * 2.0 - 1.0;                                 // billow normal from the flipbook
  vec3 Nb = vT * tn.x + vB * tn.y + V * sqrt(max(1.0 - dot(tn, tn), 0.0));
  vec3 N = normalize(Ns * 0.55 + Nb);
  float wrap = clamp((dot(N, uSunDir) + 0.45) / 1.45, 0.0, 1.0);
  float back = pow(clamp(dot(-V, uSunDir), 0.0, 1.0), 5.0);   // looking into the sun: forward scatter through thin edges
  float thin = 1.0 - t.b * smoothstep(0.0, 0.5, a);
  float hot = step(1.5, vInfo.z), shade = vInfo.z - 2.0 * hot;      // aMisc.w >= 2: emissive fire lobe (colour = emission)
  vec3 sun = uSun * (wrap * wrap * 0.85 + back * (0.15 + 1.3 * thin)) * shade;
  vec3 amb = mix(uAmbLo, uAmbHi, N.y * 0.5 + 0.5) * (1.0 - 0.35 * t.b);
  vec3 col = vCol.rgb * (amb + sun);
  if (hot > 0.5) {
    // alpha-blended fire: hot dense cores, dim orange skin, soot underneath. Because it is NOT additive, overlapping lobes
    // keep their shape and smoke in front can occlude them.
    float lump = clamp(dot(tn, vec2(0.6, 0.8)) * 0.6 + 0.5, 0.0, 1.0);
    float core = t.b * t.b * smoothstep(0.15, 0.9, t.a);
    vec3 fire = vCol.rgb * (0.10 + 1.7 * core) * (0.45 + 1.1 * lump);
    col = vec3(0.045, 0.042, 0.04) * (amb + sun) + fire;
  }
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;                         // premultiply after the (possibly no-op) output transform
}`,
  WP =
    Jw +
    `
void main() {
  float t = texture2D(uTex, vUv).r;
  float k = t * vCol.a * softFade();
  if (k < 0.002) discard;
  gl_FragColor = vec4(vCol.rgb * k, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  $w = new We();

