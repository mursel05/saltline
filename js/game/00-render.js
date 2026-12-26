var iv = "// SALTLINE_POST",
  sg = "0.05",
  e_ = "0.05",
  W9 = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  ao = `
varying vec2 vUv;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`,
  sv = `
uniform sampler2D tAdapt; uniform float uExposure, uKey, uMinE, uMaxE, uAuto;
float slExposure(){ float a = texture2D(tAdapt, vec2(0.5)).r; return uExposure * mix(1.0, clamp(pow(uKey / max(a, 1e-4), 0.85), uMinE, uMaxE), uAuto); }
`,
  G9 = `${ao}
uniform sampler2D tDepth;
void main(){ gl_FragDepth = texture2D(tDepth, vUv).r; gl_FragColor = vec4(0.0); }`,
  q9 = `${ao}
uniform sampler2D tDepth; uniform float uNear, uFar;
void main(){
  // exact texel fetch: sampling at a texel corner would pick rows unpredictably and band the AO on grazing floors
  ivec2 p = min(ivec2(gl_FragCoord.xy) * 2, textureSize(tDepth, 0) - 1);
  float d = texelFetch(tDepth, p, 0).r;
  float z = d < ${sg} ? 0.01 : (uNear * uFar) / (uFar - d * (uFar - uNear));
  gl_FragColor = vec4(z, 0.0, 0.0, 1.0);
}`,
  X9 = `${ao}
uniform sampler2D tDepthHalf; uniform vec2 uTanHalf, uTexel; uniform float uRadius, uIntensity, uAspect;
vec3 vpos(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uTanHalf * z, -z); }
void main(){
  float z0 = texture2D(tDepthHalf, vUv).r;
  if (z0 < ${e_} || z0 > 140.0) { gl_FragColor = vec4(1.0); return; }
  vec3 P = vpos(vUv, z0);
  vec2 ox = vec2(uTexel.x, 0.0), oy = vec2(0.0, uTexel.y);
  float zl = texture2D(tDepthHalf, vUv - ox).r, zr = texture2D(tDepthHalf, vUv + ox).r;
  float zd = texture2D(tDepthHalf, vUv - oy).r, zu = texture2D(tDepthHalf, vUv + oy).r;
  vec3 dx = abs(zl - z0) < abs(zr - z0) ? P - vpos(vUv - ox, zl) : vpos(vUv + ox, zr) - P;
  vec3 dy = abs(zd - z0) < abs(zu - z0) ? P - vpos(vUv - oy, zd) : vpos(vUv + oy, zu) - P;
  vec3 n = normalize(cross(dx, dy));
  float R = uRadius * (0.6 + 0.4 * clamp(z0 / 12.0, 0.0, 1.0));
  float rUv = clamp(R / (2.0 * z0 * uTanHalf.y), 3.0 * uTexel.y, 0.14);
  float R2 = R * R;
  float rot = ign(gl_FragCoord.xy) * 6.2831853;
  float sum = 0.0;
  for (int i = 0; i < AO_TAPS; i++) {
    float a = (float(i) + 0.5) / float(AO_TAPS);
    float th = a * 6.2831853 * 3.0 + rot;
    vec2 o = vec2(cos(th), sin(th)) * a * rUv; o.x /= uAspect;
    vec2 uv2 = vUv + o;
    float z2 = texture2D(tDepthHalf, uv2).r;
    vec3 v = vpos(uv2, z2) - P;
    float vv = dot(v, v), vn = dot(v, n);
    float f = max(R2 - vv, 0.0);
    sum += f * f * f * max((vn - (0.015 + 0.004 * z0)) / (vv + 0.004), 0.0);
  }
  float ao = max(0.0, 1.0 - uIntensity * sum * 5.0 / (R2 * R2 * R2 * float(AO_TAPS)));
  ao = mix(ao, 1.0, smoothstep(70.0, 140.0, z0));
  gl_FragColor = vec4(ao, ao, ao, 1.0);
}`,
  Y9 = `${ao}
uniform sampler2D tDepthHalf, tShadow;
uniform mat4 uShadowMatrix, uCamWorld;
uniform vec3 uCamPos, uSunRad, uAmb;
uniform vec2 uTanHalf;
uniform float uHasShadow, uMaxDist, uSigma, uFarZ, uFarHaze, uFlicker, uBoxDust;
uniform vec3 uBoxMin, uBoxMax;
${nv}
float shape(float h){ return 0.30 + 0.70 * exp(-max(h, 0.0) / 5.5); }
float hg(float mu, float g){ float g2 = g * g; return (1.0 - g2) / (12.566371 * pow(max(1.0 + g2 - 2.0 * g * mu, 1e-4), 1.5)); }
float sunVis(vec3 p){
  vec4 sc = uShadowMatrix * vec4(p, 1.0);
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0 || sc.z < 0.0) return 1.0;
  float d = dot(texture2D(tShadow, sc.xy), vec4(0.99609375, 0.99609375 / 256.0, 0.99609375 / 65536.0, 1.0 / 16777216.0));
  return step(sc.z - 0.0006, d);
}
void main(){
  float z = texture2D(tDepthHalf, vUv).r;
  if (z < ${e_}) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec3 vd = vec3((vUv * 2.0 - 1.0) * uTanHalf, -1.0);
  float rl = length(vd);
  vec3 rd = normalize(mat3(uCamWorld) * vd);
  float dist = z * rl;
  bool isSky = z > uFarZ * 0.97;
  float maxD = min(dist, isSky ? uMaxDist * 0.55 : uMaxDist);
  float mu = dot(rd, uSunDir);
  // two-lobe phase: tight forward lobe for the gold glow toward the sun + a broad lobe so side-lit shafts stay visible
  float ph = min(hg(mu, 0.78) * 0.55 + hg(mu, 0.25) * 0.45, 1.15);
  float j = ign(gl_FragCoord.xy);
  vec3 acc = vec3(0.0); float T = 1.0; float tPrev = 0.0;
  for (int i = 0; i < VOL_STEPS; i++) {
    float f = (float(i) + 1.0) / float(VOL_STEPS);
    float t1 = maxD * f * (0.35 + 0.65 * f);              // denser sampling near the eye
    float ds = t1 - tPrev;
    vec3 p = uCamPos + rd * (tPrev + ds * j);
    float sh = uHasShadow > 0.5 ? sunVis(p) : 1.0;
    // dusty interior (the shed): thicker air so sun shafts through doors, louvres and roof holes read; less sky ambient
    vec3 bq = step(uBoxMin, p) * step(p, uBoxMax); float inb = bq.x * bq.y * bq.z;
    float ext = uSigma * shape(p.y) * (1.0 + uBoxDust * inb);
    float Ti = exp(-ext * ds);
    // art direction: beams near the eye read strongly (shafts between stacks), the far field stays a restrained veil
    float nearW = mix(2.3, 0.55, smoothstep(4.0, 85.0, tPrev + ds * j));
    vec3 src = uSunRad * (ph * sh * mix(nearW, 1.6, inb)) + uAmb * (0.40 + 0.60 * sh) * mix(1.0, 0.22, inb);
    acc += T * src * (1.0 - Ti);
    T *= Ti; tPrev = t1;
  }
  // analytic continuation for far geometry (ship, cranes, skyline): fades into the horizon colour of that direction
  if (!isSky && dist > uMaxDist) {
    float h1 = uCamPos.y + rd.y * uMaxDist, h2 = uCamPos.y + rd.y * dist;
    float tau = uSigma * uFarHaze * (dist - uMaxDist) * 0.5 * (shape(h1) + shape(h2));
    float Tf = exp(-tau);
    vec3 hc = horizonColor(rd) * 0.50 + uAmb * 0.6;
    acc += T * hc * (1.0 - Tf);
    T *= Tf;
  }
  gl_FragColor = vec4(acc, T);
}`,
  QM = `${ao}
uniform sampler2D tSrc, tDepthHalf; uniform vec2 uDir;
void main(){
  float z0 = texture2D(tDepthHalf, vUv).r;
  float zc = min(z0, 300.0);
  vec4 acc = vec4(0.0); float ws = 0.0;
  for (int i = -3; i <= 3; i++) {
    vec2 uv = vUv + uDir * float(i);
    float z = min(texture2D(tDepthHalf, uv).r, 300.0);
    float w = (1.0 - abs(float(i)) * 0.22) * max(0.0, 1.0 - abs(z - zc) / (BLUR_TOL * zc + 0.02));
    acc += texture2D(tSrc, uv) * w; ws += w;
  }
  gl_FragColor = ws > 1e-4 ? acc / ws : texture2D(tSrc, vUv);
}`,
  $9 = `${ao}
uniform sampler2D tColor, tDepth, tDepthHalf, tAO, tVol;
uniform vec2 uHalfRes; uniform float uNear, uFar, uAoOn, uVolOn, uAoStrength;
${sv}
void main(){
  vec3 col = max(texture2D(tColor, vUv).rgb, vec3(0.0));
  float d = texture2D(tDepth, vUv).r;
  if (d >= ${sg}) {
    float z = (uNear * uFar) / (uFar - d * (uFar - uNear));
    // joint bilateral upsample of the half-res buffers
    vec2 hp = vUv * uHalfRes - 0.5; vec2 f = fract(hp); vec2 base = (floor(hp) + 0.5) / uHalfRes; vec2 tx = 1.0 / uHalfRes;
    float ao = 0.0; vec4 vol = vec4(0.0); float ws = 0.0;
    float zc = min(z, 300.0);
    for (int k = 0; k < 4; k++) {
      vec2 o = vec2(float(k & 1), float(k >> 1));
      vec2 uv = base + o * tx;
      float zh = min(texture2D(tDepthHalf, uv).r, 300.0);
      float w = (o.x > 0.5 ? f.x : 1.0 - f.x) * (o.y > 0.5 ? f.y : 1.0 - f.y);
      w *= 1.0 / (0.015 + abs(zh - zc) / zc) ;
      w = max(w, 1e-5);
      ao += texture2D(tAO, uv).r * w; vol += texture2D(tVol, uv) * w; ws += w;
    }
    ao /= ws; vol /= ws;
    if (uAoOn > 0.5 && d < 0.99999) {
      // occlusion belongs to ambient light: fade it out on brightly lit pixels so sunlit surfaces never get dirty halos
      float lit = smoothstep(0.16, 0.85, luma(col) * slExposure());
      float a = mix(1.0, ao, uAoStrength * (1.0 - 0.8 * lit));
      col *= mix(vec3(a), vec3(1.0), vec3(0.0, 0.03, 0.07));      // faintly cool occlusion
    }
    if (uVolOn > 0.5) col = col * vol.a + vol.rgb;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  Z9 = `${ao}
uniform sampler2D tColor, tDepth; uniform mat4 uInvViewProj, uPrevViewProj; uniform float uShutter; uniform vec2 uRes;
void main(){
  vec4 c0 = texture2D(tColor, vUv);
  float d = texture2D(tDepth, vUv).r;
  if (d < ${sg}) { gl_FragColor = c0; return; }
  vec4 wp = uInvViewProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); wp /= wp.w;
  vec4 pc = uPrevViewProj * wp;
  vec2 puv = pc.xy / max(pc.w, 1e-4) * 0.5 + 0.5;
  vec2 vel = (vUv - puv) * uShutter;
  float len = length(vel);
  if (pc.w <= 0.0 || len * uRes.y < 0.75) { gl_FragColor = c0; return; }
  vel *= min(1.0, 0.018 / len);
  float j = ign(gl_FragCoord.xy) - 0.5;
  vec3 acc = c0.rgb; float ws = 1.0;
  for (int i = 0; i < 9; i++) {
    vec2 uv = vUv + vel * ((float(i) + 0.5 + j) / 9.0 - 0.5);
    float w = texture2D(tDepth, uv).r < ${sg} ? 0.0 : 1.0;
    acc += texture2D(tColor, uv).rgb * w; ws += w;
  }
  gl_FragColor = vec4(acc / ws, 1.0);
}`,
  j9 = `${ao}
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst;
vec3 s(vec2 o){ return min(max(texture2D(tSrc, vUv + o * uTexel).rgb, vec3(0.0)), vec3(400.0)); }
float kw(vec3 c){ return 1.0 / (1.0 + luma(c) * 0.08); }
void main(){
  vec3 a = s(vec2(-2.0, 2.0)), b = s(vec2(0.0, 2.0)), c = s(vec2(2.0, 2.0));
  vec3 d = s(vec2(-2.0, 0.0)), e = s(vec2(0.0, 0.0)), f = s(vec2(2.0, 0.0));
  vec3 g = s(vec2(-2.0, -2.0)), h = s(vec2(0.0, -2.0)), i = s(vec2(2.0, -2.0));
  vec3 j = s(vec2(-1.0, 1.0)), k = s(vec2(1.0, 1.0)), l = s(vec2(-1.0, -1.0)), m = s(vec2(1.0, -1.0));
  vec3 col;
  if (uFirst > 0.5) {
    // partial Karis average on the first downsample: tames fireflies without killing the sun
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = kw(g0) * 0.125, w1 = kw(g1) * 0.125, w2 = kw(g2) * 0.125, w3 = kw(g3) * 0.125, w4 = kw(g4) * 0.5;
    col = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4);
  } else {
    col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  K9 = `${ao}
uniform sampler2D tLow, tHigh; uniform vec2 uTexel; uniform float uMix;
void main(){
  vec2 o = uTexel;
  vec3 t = texture2D(tLow, vUv).rgb * 4.0;
  t += (texture2D(tLow, vUv + vec2(o.x, 0.0)).rgb + texture2D(tLow, vUv - vec2(o.x, 0.0)).rgb + texture2D(tLow, vUv + vec2(0.0, o.y)).rgb + texture2D(tLow, vUv - vec2(0.0, o.y)).rgb) * 2.0;
  t += texture2D(tLow, vUv + o).rgb + texture2D(tLow, vUv - o).rgb + texture2D(tLow, vUv + vec2(o.x, -o.y)).rgb + texture2D(tLow, vUv + vec2(-o.x, o.y)).rgb;
  t *= 1.0 / 16.0;
  gl_FragColor = vec4(mix(texture2D(tHigh, vUv).rgb, t, uMix), 1.0);
}`,
  J9 = `${ao}
uniform sampler2D tSrc; uniform vec2 uDir; uniform float uThreshold;
${sv}
void main(){
  float thr = uThreshold / max(slExposure(), 0.2);
  vec3 acc = vec3(0.0); float ws = 0.0;
  for (int i = -7; i <= 7; i++) {
    float x = float(i); float w = exp(-x * x / 18.0);
    vec3 c = texture2D(tSrc, vUv + uDir * x).rgb;
    c = max(c - vec3(thr), vec3(0.0));
    acc += c * w; ws += w;
  }
  gl_FragColor = vec4(acc / ws, 1.0);
}`,
  Q9 = `${ao}
uniform sampler2D tPrev, tLum, tDepth; uniform vec2 uSunUv; uniform float uSunOn, uRate, uVisRate, uAspect;
void main(){
  float ls = 0.0, ws = 0.0;
  for (int y = 0; y < 5; y++) for (int x = 0; x < 7; x++) {
    vec2 uv = (vec2(float(x), float(y)) + 0.5) / vec2(7.0, 5.0);
    vec2 c = uv - 0.5;
    float w = 1.0 - 0.75 * smoothstep(0.1, 0.55, length(c));       // centre-weighted metering
    float l = luma(texture2D(tLum, uv).rgb);
    ls += log(max(l, 1e-4)) * w; ws += w;
  }
  float avg = clamp(exp(ls / ws), 0.002, 40.0);
  float vis = 0.0;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + 0.5) / 12.0) * 0.011; float th = float(i) * 2.39996323;
    vec2 uv = uSunUv + vec2(cos(th) / uAspect, sin(th)) * r;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) vis += 1.0;
    else vis += step(0.99999, texture2D(tDepth, uv).r);
  }
  vis = vis / 12.0 * uSunOn;
  vec4 prev = texture2D(tPrev, vec2(0.5));
  float a = mix(prev.r, avg, uRate);
  if (!(a > 0.0) || a > 1e4) a = avg;                                 // NaN / first-frame guard
  float v = mix(prev.g, vis, uVisRate);
  if (!(v >= 0.0)) v = vis;
  gl_FragColor = vec4(a, v, 0.0, 1.0);
}`,
  ek = `${ao}
${tv}
uniform float uAspect;
void main(){
  vec2 p = vUv * vec2(uAspect, 1.0);
  float acc = 0.0;
  for (int i = 0; i < 70; i++) {
    float fi = float(i);
    vec2 c = vec2(hash12(vec2(fi, 1.7)), hash12(vec2(fi, 9.2))) * vec2(uAspect, 1.0);
    float sz = mix(0.012, 0.085, pow(hash12(vec2(fi, 4.4)), 3.0));
    float r = length(p - c) / sz;
    float disc = smoothstep(1.0, 0.86, r) * (0.35 + 0.65 * smoothstep(0.35, 0.98, r));
    acc += disc * mix(0.15, 0.7, hash12(vec2(fi, 6.1)));
  }
  float smudge = fbm5(vUv * vec2(5.0, 9.0) + 3.0) * fbm3(vUv * 2.3 + 9.0);
  float streaks = pow(n2(vec2(vUv.x * 90.0, vUv.y * 2.0)), 4.0) * 0.25;
  float v = acc * 0.55 + smudge * 0.9 + streaks;
  v *= 0.45 + 0.9 * smoothstep(0.15, 0.75, length(vUv - 0.5));
  gl_FragColor = vec4(vec3(v) * vec3(1.0, 0.96, 0.9), 1.0);
}`,
  lowHaze = `
uniform sampler2D tDepth; uniform mat4 uCamWorld; uniform vec3 uCamPos, uSunRad, uAmb; uniform vec2 uTanHalf;
uniform float uNear, uFar, uFarZ, uMaxDist, uSigma, uFarHaze;
${nv}
vec3 hazed(vec3 col){
  float d = texture2D(tDepth, vUv).r;
  if (d < ${sg}) return col;
  float z = (uNear * uFar) / (uFar - d * (uFar - uNear));
  vec3 vd = vec3((vUv * 2.0 - 1.0) * uTanHalf, -1.0), rd = normalize(mat3(uCamWorld) * vd);
  bool sky = z > uFarZ * 0.97;
  float dist = z * length(vd), near = min(dist, sky ? uMaxDist * 0.55 : uMaxDist);
  float h0 = max(uCamPos.y, 0.0), h1 = max(uCamPos.y + rd.y * near, 0.0), dh = h1 - h0;
  float air = abs(dh) < 0.05 ? exp(-h0 / 5.5) : 5.5 * (exp(-h0 / 5.5) - exp(-h1 / 5.5)) / dh;
  float T = exp(-uSigma * (0.30 + 0.70 * air) * near);
  float mu = dot(rd, uSunDir), a = 1.6084 - 1.56 * mu, b = 1.0625 - 0.5 * mu;
  float ph = min(0.0171 / (a * sqrt(a)) + 0.0336 / (b * sqrt(b)), 0.62);
  col = col * T + (uSunRad * (ph * mix(1.15, 0.5, smoothstep(8.0, 120.0, near))) + uAmb * 0.8) * (1.0 - T);
  if (!sky && dist > uMaxDist) {
    float Tf = exp(-uSigma * uFarHaze * (dist - uMaxDist) * 0.5);
    col = col * Tf + (horizonColor(rd) * 0.5 + uAmb * 0.6) * (1.0 - Tf);
  }
  return col;
}`,
  tk = `${ao}
uniform sampler2D tScene, tBloom, tBlur, tStreak, tDirt;
${sv}
uniform vec2 uSunUv;
uniform float uTime, uAspect, uBloom, uDirt, uStreak, uFlare, uCA, uVignette;
uniform vec3 uTint;
uniform float uDamage, uLowHealth, uAds, uFlash, uFade, uSaturation, uSunOn, uThunder, uAgxMix;
#ifdef LOW_LOOK
${lowHaze}
#else
uniform vec3 uSunCol;

// ---- AgX (Filament/Blender fit, as in three.js) ----
const mat3 SL_REC2020_TO_SRGB = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
const mat3 SL_SRGB_TO_REC2020 = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
vec3 slAgxContrast(vec3 x){ vec3 x2 = x * x; vec3 x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; }
vec3 slAgx(vec3 color){
  const mat3 inset = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
  const mat3 outset = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
  const float minEv = -12.47393, maxEv = 4.026069;
  color = inset * (SL_SRGB_TO_REC2020 * color);
  color = clamp((log2(max(color, 1e-10)) - minEv) / (maxEv - minEv), 0.0, 1.0);
  color = slAgxContrast(color);
  // "punchy"-style look: a little more contrast and chroma than the base AgX rendering
  float l = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = pow(max(color, vec3(0.0)), vec3(LOOK_POWER));
  color = l + (color - l) * LOOK_SAT;
  color = outset * color;
  color = pow(max(color, vec3(0.0)), vec3(2.2));
  return clamp(SL_REC2020_TO_SRGB * color, 0.0, 1.0);
}
#endif
vec3 slRRTODT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 slAces(vec3 c){
  const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  return clamp(outM * slRRTODT(inM * (c * 1.3)), 0.0, 1.0);
}
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }

vec3 flare(vec2 uv, vec2 sun, float vis){
  vec2 asp = vec2(uAspect, 1.0);
  vec2 p = (uv - 0.5) * asp, s = (sun - 0.5) * asp;
  vec2 dv = p - s; float r = length(dv);
  vec3 c = vec3(0.0);
  // veiling glare + a few soft diffraction spikes
  c += uSunCol * (0.020 / (r * r * 9.0 + 0.010) + 0.10 * exp(-r * 3.2));
#ifndef LOW_LOOK
  float ang = atan(dv.y, dv.x);
  float spikes = pow(abs(cos(ang * 3.0 + 0.4)), 24.0) + 0.6 * pow(abs(cos(ang * 4.0 - 1.1)), 40.0);
  c += uSunCol * spikes * 0.30 * exp(-r * 5.5);
  // ghosts along the sun -> centre axis
  vec3 g = vec3(0.0);
  float k0 = length(p + s * 0.38);  g += vec3(0.30, 0.75, 0.55) * smoothstep(0.085, 0.06, k0) * 0.050;
  float k1 = length(p + s * 0.82);  g += vec3(0.85, 0.45, 0.25) * smoothstep(0.045, 0.030, k1) * 0.075;
  float k2 = length(p + s * 1.35);  g += vec3(0.35, 0.50, 0.95) * smoothstep(0.17, 0.12, k2) * (0.4 + 0.6 * smoothstep(0.05, 0.16, k2)) * 0.040;
  float k3 = length(p - s * 0.45);  g += vec3(0.80, 0.70, 0.35) * smoothstep(0.030, 0.018, k3) * 0.060;
  // halo ring opposite the sun
  float hr = length(p + s * 0.15);
  g += vec3(0.45, 0.55, 0.85) * exp(-pow((hr - 0.52) * 16.0, 2.0)) * 0.035 * smoothstep(0.1, 0.5, length(s));
  c += g * uSunCol * 2.4;
#endif
  return c * vis;
}

void main(){
  vec2 c = vUv - 0.5;
  float r2 = dot(c * vec2(uAspect, 1.0), c * vec2(uAspect, 1.0)) / (0.25 * (uAspect * uAspect + 1.0));   // 0 centre .. 1 corner
  vec4 ad = texture2D(tAdapt, vec2(0.5));
#ifdef LOW_LOOK
  vec3 col = hazed(max(texture2D(tScene, vUv).rgb, vec3(0.0)));
#else
  // radial chromatic aberration (tiny; grows a little when hurt)
  vec2 off = c * r2 * (uCA + uDamage * 0.006);
  vec3 col = vec3(texture2D(tScene, vUv + off).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv - off).b);
#endif
  // ADS: soften the periphery
  vec3 soft = texture2D(tBlur, vUv).rgb;
  col = mix(col, soft, uAds * 0.75 * smoothstep(0.22, 0.85, r2));
  // bloom (energy conserving mix), lens dirt, anamorphic streak
  vec3 bloom = texture2D(tBloom, vUv).rgb;
  vec3 dirt = texture2D(tDirt, vUv).rgb;
  col = mix(col, bloom, uBloom);
  col += bloom * dirt * uDirt;
#ifndef LOW_LOOK
  col += texture2D(tStreak, vUv).rgb * vec3(0.45, 0.62, 1.0) * uStreak;
#endif
  // sun glare + flare (occlusion-tested)
  float vis = ad.g * uSunOn;
  if (vis > 0.002) { vec3 fl = flare(vUv, uSunUv, vis) * uFlare; col += fl * (1.0 + dirt * 1.5); }
  // exposure: manual * eye adaptation
  col *= slExposure();
  col += vec3(1.0, 0.97, 0.9) * uFlash * 2.5;
  // filmic curve: ACES (Hill fit) for punch and burning oranges, pulled toward AgX so highlights roll off to white
#ifdef LOW_LOOK
  col = slAces(col);
#else
  col = mix(slAces(col), slAgx(col), uAgxMix);
#endif

  // ---- grade (display-linear) ----
  float l = luma(col);
  // split tone: teal shadows, warm highlights
  vec3 sh = vec3(0.80, 1.01, 1.13), hi = vec3(1.07, 1.0, 0.90);
  col *= mix(sh, hi, smoothstep(0.03, 0.55, l));
  // gentle S-curve
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  // lifted, slightly teal blacks
  col = col * 0.988 + vec3(0.006, 0.0085, 0.011);
  // saturation (gameplay driven)
  float sat = uSaturation * (1.0 - 0.65 * uLowHealth) * (1.0 - 0.5 * uDamage);
  l = luma(col);
  col = mix(vec3(l), col, sat);
  col *= uTint;
  // vignette: base + low health + ADS tightening
  float vig = uVignette + uLowHealth * 0.55 + uAds * 0.22;
  float vr = smoothstep(0.15 - uAds * 0.08, 1.05, r2);
  col *= 1.0 - vig * vr * vr * (3.0 - 2.0 * vr) ;
  // damage: red-edged pulse
  float edge = smoothstep(0.18, 1.0, r2);
  col = mix(col, vec3(0.55, 0.02, 0.01) * (0.35 + l), clamp(uDamage * edge * 0.85 + uLowHealth * edge * edge * 0.25 * (0.75 + 0.25 * sin(uTime * 5.0)), 0.0, 1.0));
  col *= 1.0 - uFade;
  col = toSRGB(clamp(col, 0.0, 1.0));
  gl_FragColor = vec4(col, dot(col, vec3(0.299, 0.587, 0.114)));
}`,
  nk = `${ao}
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uTime, uGrain, uSharpen, uFxaa;
void main(){
  vec4 M = texture2D(tSrc, vUv);
  vec3 col = M.rgb;
  vec4 NW = texture2D(tSrc, vUv + vec2(-1.0, -1.0) * uTexel), NE = texture2D(tSrc, vUv + vec2(1.0, -1.0) * uTexel);
  vec4 SW = texture2D(tSrc, vUv + vec2(-1.0, 1.0) * uTexel), SE = texture2D(tSrc, vUv + vec2(1.0, 1.0) * uTexel);
  float lMin = min(M.a, min(min(NW.a, NE.a), min(SW.a, SE.a)));
  float lMax = max(M.a, max(max(NW.a, NE.a), max(SW.a, SE.a)));
  float contrast = lMax - lMin;
  if (uFxaa > 0.5 && contrast > max(0.0312, lMax * 0.10)) {
    vec2 dir = vec2(-((NW.a + NE.a) - (SW.a + SE.a)), (NW.a + SW.a) - (NE.a + SE.a));
    float dirReduce = max((NW.a + NE.a + SW.a + SE.a) * 0.03125, 0.0078125);
    float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uTexel;
    vec4 A = 0.5 * (texture2D(tSrc, vUv + dir * (1.0 / 3.0 - 0.5)) + texture2D(tSrc, vUv + dir * (2.0 / 3.0 - 0.5)));
    vec4 B = A * 0.5 + 0.25 * (texture2D(tSrc, vUv - dir * 0.5) + texture2D(tSrc, vUv + dir * 0.5));
    col = (B.a < lMin || B.a > lMax) ? A.rgb : B.rgb;
  }
#ifdef LOW_LOOK
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
#else
  // light unsharp mask, backed off on strong edges (those belong to FXAA)
  vec3 blur = (NW.rgb + NE.rgb + SW.rgb + SE.rgb) * 0.25;
  col += (M.rgb - blur) * uSharpen * (1.0 - smoothstep(0.04, 0.22, contrast));
  // animated, luminance-weighted film grain
  vec2 seed = gl_FragCoord.xy + fract(uTime * vec2(7.31, 3.17)) * vec2(311.7, 173.3);
  float g = hash12(seed) + hash12(seed + 57.3) - 1.0;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col += g * uGrain * mix(1.0, 0.30, smoothstep(0.25, 0.9, l)) * (0.35 + 0.65 * smoothstep(0.0, 0.08, l));
  // dither against banding in the sky gradients
  col += (hash12(gl_FragCoord.xy * 1.37 + 11.0) + hash12(gl_FragCoord.xy * 0.71 + 3.0) - 1.0) / 255.0;
#endif
  gl_FragColor = vec4(col, 1.0);
}`;
function t_(n, e, { noiseTex: t }) {
  let i = new pt();
  (i.setAttribute("position", new nt(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    i.setAttribute("uv", new nt(new Float32Array([0, 0, 2, 0, 0, 2]), 2)));
  let s = new ht(i, null);
  s.frustumCulled = !1;
  let o = new Mr(-1, 1, 1, -1, 0, 1),
    r = [],
    a = (me, ge, ce, P = {}) => {
      let D = new vn({
        name: "post-" + me,
        vertexShader: W9,
        fragmentShader: `${iv} ${me}
${ge}`,
        uniforms: ce,
        depthTest: !1,
        depthWrite: !1,
        blending: qo,
        toneMapped: !1,
        ...P,
      });
      return (r.push(D), D);
    };
  function l(me, ge) {
    ((s.material = me), n.setRenderTarget(ge), n.render(s, o));
  }
  let c = ro,
    u = wi,
    f = x0,
    h = Dn,
    p = (me = c, ge = f, ce = {}) => {
      let P = new Zn(4, 4, {
        type: me,
        format: $0,
        minFilter: ge,
        magFilter: ge,
        depthBuffer: !1,
        stencilBuffer: !1,
        generateMipmaps: !1,
        ...ce,
      });
      return ((P.texture.generateMipmaps = !1), P);
    },
    d = () => e.quality,
    m = () => ({
      uSunDir: { value: Z0.dir.clone() },
      uZen: { value: T0.zenith.clone() },
      uHor: { value: T0.horizon.clone() },
      uHorAway: { value: T0.horizonAway.clone() },
      uSunCol: { value: Z0.color.clone() },
    }),
    x = {
      volSunScale: 0.85,
      volAmbient: 0.2,
      volSigma: 0.0034,
      volMaxDist: 170,
      volFarHaze: 0.42,
      volInteriorDust: 6,
      aoRadius: 0.9,
      aoIntensity: 1.6,
      aoStrength: 0.95,
      bloom: 0.065,
      bloomMix: 0.62,
      dirt: 0.1,
      streak: 0.03,
      streakThreshold: 2.2,
      flare: 0.16,
      key: 0.12,
      minExposure: 0.6,
      maxExposure: 2,
      adaptTau: 1.5,
      agxMix: 0.25,
      ca: 0.0013,
      vignette: 0.3,
      grain: 0.02,
      sharpen: 0.3,
      lookPower: 1.18,
      lookSat: 1.22,
    },
    v = !1;
  try {
    v = !!n.extensions.has("EXT_color_buffer_float");
  } catch {
    v = !1;
  }
  let y = {
      scene: p(c, f),
      motion: p(c, f),
      ldr: p(u, f),
      depthHalf: v ? p(us, h, { format: Jc }) : p(c, h),
      aoA: p(u, h),
      aoB: p(u, h),
      volA: p(c, h),
      volB: p(c, h),
      down: [],
      up: [],
      streakA: p(c, f),
      streakB: p(c, f),
      adapt: [p(c, h), p(c, h)],
      dirt: p(u, f),
      depthCopy: null,
    },
    b = 6;
  for (let me = 0; me < b; me++) y.down.push(p(c, f));
  for (let me = 0; me < b - 1; me++) y.up.push(p(c, f));
  (y.adapt[0].setSize(1, 1), y.adapt[1].setSize(1, 1), y.dirt.setSize(512, 288));
  let g = 0,
    E = 0,
    M = !1,
    _ = { w: 4, h: 4, hw: 2, hh: 2 },
    T = {
      tAdapt: { value: null },
      uExposure: { value: 1 },
      uKey: { value: x.key },
      uMinE: { value: x.minExposure },
      uMaxE: { value: x.maxExposure },
      uAuto: { value: 1 },
    },
    w = a(
      "depthcopy",
      G9,
      { tDepth: { value: null } },
      { depthTest: !0, depthWrite: !0, depthFunc: Xc, colorWrite: !1 },
    ),
    S = a("depthhalf", q9, { tDepth: { value: null }, uNear: { value: 0.08 }, uFar: { value: 900 } }),
    R = a(
      "ao",
      X9,
      {
        tDepthHalf: { value: y.depthHalf.texture },
        uTanHalf: { value: new We() },
        uTexel: { value: new We() },
        uRadius: { value: x.aoRadius },
        uIntensity: { value: x.aoIntensity },
        uAspect: { value: 1 },
      },
      { defines: { AO_TAPS: 12 } },
    ),
    z = a(
      "vol",
      Y9,
      {
        tDepthHalf: { value: y.depthHalf.texture },
        tShadow: { value: null },
        uShadowMatrix: { value: new Je() },
        uCamWorld: { value: new Je() },
        uCamPos: { value: new K() },
        uSunRad: { value: new K() },
        uAmb: { value: new K() },
        uTanHalf: { value: new We() },
        uHasShadow: { value: 0 },
        uMaxDist: { value: x.volMaxDist },
        uSigma: { value: x.volSigma },
        uFarZ: { value: 900 },
        uFarHaze: { value: x.volFarHaze },
        uFlicker: { value: 0 },
        uBoxDust: { value: 0 },
        uBoxMin: { value: new K(1e6, 1e6, 1e6) },
        uBoxMax: { value: new K(-1e6, -1e6, -1e6) },
        ...m(),
      },
      { defines: { VOL_STEPS: 16 } },
    ),
    I = a(
      "blur-ao",
      QM,
      { tSrc: { value: null }, tDepthHalf: { value: y.depthHalf.texture }, uDir: { value: new We() } },
      { defines: { BLUR_TOL: "0.04" } },
    ),
    L = a(
      "blur-vol",
      QM,
      { tSrc: { value: null }, tDepthHalf: { value: y.depthHalf.texture }, uDir: { value: new We() } },
      { defines: { BLUR_TOL: "0.30" } },
    ),
    U = a("composite", $9, {
      tColor: { value: null },
      tDepth: { value: null },
      tDepthHalf: { value: y.depthHalf.texture },
      tAO: { value: y.aoA.texture },
      tVol: { value: y.volA.texture },
      uHalfRes: { value: new We() },
      uNear: { value: 0.08 },
      uFar: { value: 900 },
      uAoOn: { value: 1 },
      uVolOn: { value: 1 },
      uAoStrength: { value: x.aoStrength },
      ...T,
    }),
    k = a("motion", Z9, {
      tColor: { value: y.scene.texture },
      tDepth: { value: null },
      uInvViewProj: { value: new Je() },
      uPrevViewProj: { value: new Je() },
      uShutter: { value: 0.5 },
      uRes: { value: new We() },
    }),
    C = a("down", j9, { tSrc: { value: null }, uTexel: { value: new We() }, uFirst: { value: 0 } }),
    A = a("up", K9, {
      tLow: { value: null },
      tHigh: { value: null },
      uTexel: { value: new We() },
      uMix: { value: x.bloomMix },
    }),
    F = a("streak", J9, { tSrc: { value: null }, uDir: { value: new We() }, uThreshold: { value: 0 }, ...T }),
    H = a("adapt", Q9, {
      tPrev: { value: null },
      tLum: { value: null },
      tDepth: { value: null },
      uSunUv: { value: new We(0.5, 0.5) },
      uSunOn: { value: 0 },
      uRate: { value: 1 },
      uVisRate: { value: 1 },
      uAspect: { value: 1 },
    }),
    N = a("dirt", ek, { tNoise: { value: t }, uAspect: { value: 16 / 9 } }),
    Z = a(
      "grade",
      tk,
      {
        tScene: { value: null },
        tBloom: { value: y.up[0].texture },
        tBlur: { value: y.down[1].texture },
        tStreak: { value: y.streakB.texture },
        tDirt: { value: y.dirt.texture },
        ...T,
        uSunCol: { value: Z0.color.clone() },
        uSunUv: { value: new We(0.5, 0.5) },
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uBloom: { value: x.bloom },
        uDirt: { value: x.dirt },
        uStreak: { value: x.streak },
        uFlare: { value: x.flare },
        uCA: { value: x.ca },
        uVignette: { value: x.vignette },
        uDamage: { value: 0 },
        uLowHealth: { value: 0 },
        uAds: { value: 0 },
        uFlash: { value: 0 },
        uFade: { value: 0 },
        uSaturation: { value: 1 },
        uTint: { value: [1, 1, 1] },
        uSunOn: { value: 0 },
        uThunder: { value: 0 },
        uAgxMix: { value: x.agxMix },
      },
      { defines: { LOOK_POWER: x.lookPower.toFixed(3), LOOK_SAT: x.lookSat.toFixed(3) } },
    ),
    Q = a("final", nk, {
      tSrc: { value: y.ldr.texture },
      uTexel: { value: new We() },
      uTime: { value: 0 },
      uGrain: { value: x.grain },
      uSharpen: { value: x.sharpen },
      uFxaa: { value: 1 },
    }),
    lowGrade = a(
      "low-grade",
      tk,
      { ...U.uniforms, ...z.uniforms, ...Z.uniforms, tBloom: { value: y.up[1].texture } },
      { defines: { LOW_LOOK: "" } },
    ),
    lowFinal = a("low-final", nk, Q.uniforms, { defines: { LOW_LOOK: "" } }),
    W = new Je(),
    J = new Je(),
    G = new Je(),
    te = new K(),
    oe = new K(),
    ee = !1;
  function le() {
    let me = Math.max(6, d().volSteps | 0),
      ge = d().name === "test" ? 8 : d().name === "ultra" ? 16 : 12;
    (z.defines.VOL_STEPS !== me && ((z.defines.VOL_STEPS = me), (z.needsUpdate = !0)),
      R.defines.AO_TAPS !== ge && ((R.defines.AO_TAPS = ge), (R.needsUpdate = !0)));
  }
  function xe(me, ge) {
    if (
      ((me = Math.max(8, me | 0)),
      (ge = Math.max(8, ge | 0)),
      (_.w = me),
      (_.h = ge),
      (_.hw = Math.max(4, Math.ceil(me / 2))),
      (_.hh = Math.max(4, Math.ceil(ge / 2))),
      y.scene.setSize(me, ge),
      y.motion.setSize(me, ge),
      y.ldr.setSize(me, ge),
      y.depthCopy)
    ) {
      y.depthCopy.setSize(me, ge);
      let D = y.depthCopy.depthTexture.image;
      (D.width !== me || D.height !== ge) &&
        ((D.width = me), (D.height = ge), (y.depthCopy.depthTexture.needsUpdate = !0));
    }
    for (let D of [y.depthHalf, y.aoA, y.aoB, y.volA, y.volB]) D.setSize(_.hw, _.hh);
    let ce = _.hw,
      P = _.hh;
    for (let D = 0; D < b; D++)
      (y.down[D].setSize(ce, P),
        D < b - 1 && y.up[D].setSize(ce, P),
        (ce = Math.max(2, ce >> 1)),
        (P = Math.max(2, P >> 1)));
    (y.streakA.setSize(y.down[2].width, y.down[2].height),
      y.streakB.setSize(y.down[2].width, y.down[2].height),
      (ee = !1),
      le());
  }
  function j() {
    if (!y.depthCopy) {
      let me = new Xr(_.w, _.h);
      ((me.type = oo),
        (me.minFilter = me.magFilter = h),
        (y.depthCopy = new Zn(_.w, _.h, {
          type: u,
          format: $0,
          minFilter: h,
          magFilter: h,
          depthBuffer: !0,
          stencilBuffer: !1,
          depthTexture: me,
          generateMipmaps: !1,
        })),
        n.setRenderTarget(y.depthCopy),
        n.setClearColor(0, 1),
        n.clear(!0, !0, !1),
        n.setRenderTarget(null));
    }
    return y.depthCopy.depthTexture;
  }
  function O(me) {
    y.depthCopy && ((w.uniforms.tDepth.value = me), l(w, y.depthCopy));
  }
  function q({ hdr: me, camera: ge, sun: ce, dt: P, post: D, exposure: B, time: X, fast: re, thunder: Y, low }) {
    let he = d(),
      V = ge.projectionMatrix.elements,
      ne = 1 / V[0],
      ye = 1 / V[5],
      Te = ne / ye,
      Re = me.depthTexture;
    ((T.tAdapt.value = y.adapt[g].texture),
      (T.uExposure.value = B),
      (T.uAuto.value = fe.autoExposure ? 1 : 0),
      (T.uKey.value = x.key),
      (T.uMinE.value = x.minExposure),
      (T.uMaxE.value = x.maxExposure),
      M || ((N.uniforms.uAspect.value = 16 / 9), l(N, y.dirt), (M = !0)),
      (S.uniforms.tDepth.value = Re),
      (S.uniforms.uNear.value = ge.near),
      (S.uniforms.uFar.value = ge.far),
      low || l(S, y.depthHalf));
    let Ue = 1 / _.hw,
      Ve = 1 / _.hh,
      ze = !low && !!he.ao;
    ze &&
      (R.uniforms.uTanHalf.value.set(ne, ye),
      R.uniforms.uTexel.value.set(Ue, Ve),
      (R.uniforms.uAspect.value = Te),
      l(R, y.aoA),
      (I.uniforms.tSrc.value = y.aoA.texture),
      I.uniforms.uDir.value.set(Ue, 0),
      l(I, y.aoB),
      (I.uniforms.tSrc.value = y.aoB.texture),
      I.uniforms.uDir.value.set(0, Ve),
      l(I, y.aoA));
    let Ge = !low && (he.volSteps | 0) > 0,
      air = z.uniforms,
      Ke = ce.intensity * x.volSunScale,
      Bt = x.volAmbient * (1 + Y * 1.5);
    (air.uCamWorld.value.copy(ge.matrixWorld),
      air.uCamPos.value.setFromMatrixPosition(ge.matrixWorld),
      air.uTanHalf.value.set(ne, ye),
      (air.uFarZ.value = ge.far),
      air.uSunRad.value.set(ce.color.r * Ke, ce.color.g * Ke, ce.color.b * Ke),
      air.uAmb.value.set(T0.fog.r * Bt, T0.fog.g * Bt, T0.fog.b * Bt));
    if (Ge) {
      let Oe = air,
        mt = e.level && e.level.interiorBoxes && e.level.interiorBoxes[0];
      mt
        ? (Oe.uBoxMin.value.copy(mt.min), Oe.uBoxMax.value.copy(mt.max), (Oe.uBoxDust.value = x.volInteriorDust))
        : (Oe.uBoxDust.value = 0);
      let $e = ce.shadow && ce.shadow.map ? ce.shadow.map.texture : null;
      ((Oe.tShadow.value = $e),
        (Oe.uHasShadow.value = $e ? 1 : 0),
        $e && Oe.uShadowMatrix.value.copy(ce.shadow.matrix),
        l(z, y.volA),
        (L.uniforms.tSrc.value = y.volA.texture),
        L.uniforms.uDir.value.set(Ue, 0),
        l(L, y.volB),
        (L.uniforms.tSrc.value = y.volB.texture),
        L.uniforms.uDir.value.set(0, Ve),
        l(L, y.volA));
    }
    {
      let Oe = U.uniforms;
      ((Oe.tColor.value = me.texture),
        (Oe.tDepth.value = Re),
        Oe.uHalfRes.value.set(_.hw, _.hh),
        (Oe.uNear.value = ge.near),
        (Oe.uFar.value = ge.far),
        (Oe.uAoOn.value = ze ? 1 : 0),
        (Oe.uVolOn.value = Ge ? 1 : 0),
        low || l(U, y.scene));
    }
    let _e = low ? me.texture : y.scene.texture;
    if ((W.multiplyMatrices(ge.projectionMatrix, ge.matrixWorldInverse), !low && he.motionBlur && ee && P > 0)) {
      let Oe = k.uniforms;
      ((Oe.tDepth.value = Re),
        Oe.uInvViewProj.value.copy(G.copy(W).invert()),
        Oe.uPrevViewProj.value.copy(J),
        (Oe.uShutter.value = Math.min(0.5, 1 / 190 / Math.max(P, 0.001))),
        Oe.uRes.value.set(_.w, _.h),
        l(k, y.motion),
        (_e = y.motion.texture));
    }
    if ((J.copy(W), (ee = !0), he.bloom)) {
      let first = low ? 1 : 0,
        Oe = _e,
        mt = _.w >> first,
        $e = _.h >> first;
      for (let Gt = first; Gt < b; Gt++)
        ((C.uniforms.tSrc.value = Oe),
          C.uniforms.uTexel.value.set(1 / mt, 1 / $e),
          (C.uniforms.uFirst.value = Gt === first ? 1 : 0),
          l(C, y.down[Gt]),
          (Oe = y.down[Gt].texture),
          (mt = y.down[Gt].width),
          ($e = y.down[Gt].height));
      let Ke = y.down[b - 1];
      for (let Gt = b - 2; Gt >= first; Gt--)
        ((A.uniforms.tLow.value = Ke.texture),
          (A.uniforms.tHigh.value = y.down[Gt].texture),
          A.uniforms.uTexel.value.set(1 / Ke.width, 1 / Ke.height),
          l(A, y.up[Gt]),
          (Ke = y.up[Gt]));
      let Bt = 1 / y.streakA.width;
      low ||
        ((F.uniforms.tSrc.value = y.down[2].texture),
        F.uniforms.uDir.value.set(Bt * 1.5, 0),
        (F.uniforms.uThreshold.value = x.streakThreshold),
        l(F, y.streakA),
        (F.uniforms.tSrc.value = y.streakA.texture),
        F.uniforms.uDir.value.set(Bt * 5, 0),
        (F.uniforms.uThreshold.value = 0),
        l(F, y.streakB));
    }
    (te.copy(Z0.dir).multiplyScalar(500).add(oe.setFromMatrixPosition(ge.matrixWorld)).project(ge),
      ge.getWorldDirection(oe));
    let Ne = oe.dot(Z0.dir) > 0.05,
      ke = Math.max(Math.abs(te.x), Math.abs(te.y)),
      je = Ne ? 1 - Math.min(1, Math.max(0, (ke - 1) / 0.3)) : 0,
      Ze = te.x * 0.5 + 0.5,
      qe = te.y * 0.5 + 0.5;
    {
      let Oe = H.uniforms,
        mt = y.adapt[g],
        $e = y.adapt[1 - g];
      ((Oe.tPrev.value = mt.texture),
        (Oe.tLum.value = he.bloom ? y.down[b - 1].texture : _e),
        (Oe.tDepth.value = Re),
        Oe.uSunUv.value.set(Ze, qe),
        (Oe.uSunOn.value = je),
        (Oe.uAspect.value = Te));
      let Ke = E < 2 || re;
      ((Oe.uRate.value = Ke ? (E < 2 ? 1 : 0.6) : 1 - Math.exp(-P / x.adaptTau)),
        (Oe.uVisRate.value = Ke ? 1 : 1 - Math.exp(-P / 0.12)),
        l(H, $e),
        (g = 1 - g),
        E++);
    }
    {
      let Oe = Z.uniforms;
      ((Oe.tScene.value = _e),
        (T.tAdapt.value = y.adapt[g].texture),
        Oe.uSunUv.value.set(Ze, qe),
        (Oe.uSunOn.value = je),
        (Oe.uAspect.value = Te),
        (Oe.uTime.value = X),
        (Oe.uBloom.value = he.bloom ? x.bloom : 0),
        (Oe.uDirt.value = he.bloom ? x.dirt : 0),
        (Oe.uStreak.value = he.bloom ? x.streak : 0),
        (Oe.uFlare.value = x.flare),
        (Oe.uAgxMix.value = x.agxMix),
        (Oe.uCA.value = x.ca),
        (Oe.uVignette.value = x.vignette),
        (Oe.uDamage.value = ue(D.damage)),
        (Oe.uLowHealth.value = ue(D.lowHealth)),
        (Oe.uAds.value = ue(D.ads)),
        (Oe.uFlash.value = ue(D.flash)),
        (Oe.uFade.value = ue(D.fade)),
        (Oe.uSaturation.value = Number.isFinite(D.saturation) ? D.saturation : 1),
        (Oe.uTint.value = D.tint),
        l(low ? lowGrade : Z, y.ldr));
    }
    {
      let Oe = Q.uniforms;
      (Oe.uTexel.value.set(1 / _.w, 1 / _.h),
        (Oe.uTime.value = X),
        (Oe.uGrain.value = x.grain),
        (Oe.uSharpen.value = x.sharpen),
        l(low ? lowFinal : Q, null));
    }
  }
  let ue = (me) => (me > 0 ? (me < 1 ? me : 1) : 0);
  function de() {
    for (let ge of r) ge.dispose();
    let me = [
      y.scene,
      y.motion,
      y.ldr,
      y.depthHalf,
      y.aoA,
      y.aoB,
      y.volA,
      y.volB,
      y.streakA,
      y.streakB,
      y.dirt,
      ...y.down,
      ...y.up,
      ...y.adapt,
    ];
    y.depthCopy && me.push(y.depthCopy);
    for (let ge of me) ge.dispose();
  }
  let $ = new Uint16Array(4);
  function se() {
    try {
      n.readRenderTargetPixels(y.adapt[g], 0, 0, 1, 1, $);
      let me = Ic.fromHalfFloat($[0]),
        ge = Math.min(x.maxExposure, Math.max(x.minExposure, Math.pow(x.key / Math.max(me, 1e-4), 0.85)));
      return { lum: +me.toFixed(4), auto: +ge.toFixed(3), sunVis: +Ic.fromHalfFloat($[1]).toFixed(2) };
    } catch {
      return null;
    }
  }
  let fe = {
    readAdapt: se,
    adaptAtOnce: () => (E = 1),
    run: q,
    resize: xe,
    copyDepth: O,
    ensureDepthCopy: j,
    applyQuality: le,
    dispose: de,
    materials: r,
    rt: y,
    size: _,
    TUNE: x,
    autoExposure: !0,
    pass: l,
    quad: s,
    fsCam: o,
  };
  return fe;
}
var n_ = 2,
  i_ = 1;
const SKY_LIGHT = { color: 0x9fb4c8, ground: 0x5a4c3c, intensity: 4.2 };
const ROOM_LIGHT = { color: 0xc9b498, ground: 0x6a5a48, intensity: 3.1 };
const FIXED_SHADOWS = ["level", "backdrop", "explosives", "quay"];
async function ov(n) {
  let e = n.params || {},
    t = document.getElementById("view"),
    i = new Qp({ canvas: t, antialias: !1, powerPreference: "high-performance", alpha: !1, depth: !0, stencil: !1 });
  ((i.outputColorSpace = In),
    (i.toneMapping = Cs),
    (i.toneMappingExposure = 1),
    (i.shadowMap.enabled = !0),
    (i.shadowMap.type = Bf),
    (i.shadowMap.autoUpdate = !1),
    (i.autoClear = !1),
    (i.info.autoReset = !1),
    i.setClearColor(0, 1));
  let s = i.getContext(),
    o = { post: !1, shadow: !1, sky: !1, other: 0 };
  i.debug.onShaderError = (G, te, oe, ee) => {
    let le = "",
      xe = "";
    try {
      ((le = G.getShaderSource(ee) || ""),
        (xe =
          (G.getShaderInfoLog(ee) || "") +
          " " +
          (G.getShaderInfoLog(oe) || "") +
          " " +
          (G.getProgramInfoLog(te) || "")));
    } catch {}
    let j = "material";
    (le.includes(iv)
      ? ((o.post = !0), (j = "post pass " + (le.match(/SALTLINE_POST (\S+)/) || [])[1]))
      : le.includes("SALTLINE_SKY")
        ? ((o.sky = !0), (j = "sky"))
        : le.includes(JM)
          ? ((o.shadow = !0), (j = "material (soft shadow chunk active)"))
          : o.other++,
      console.error(`[render] shader error in ${j}: ${xe.trim().slice(0, 700)}`));
  };
  let r = new mr(),
    a = new zn(zi.fov, 16 / 9, 0.08, 900);
  (a.layers.set(Ia), (a.rotation.order = "YXZ"), r.add(a));
  let l = new zn(zi.viewFov, 16 / 9, 0.01, 10);
  l.layers.set(Ro);
  const gunScene = Object.create(r);
  let c = qM(),
    u = XM(c);
  r.add(u.mesh);
  let f = new Il(Z0.color, Z0.intensity);
  ((f.name = "sun"), (f.castShadow = !0));
  let h = ZM(f, new K(-41, -0.2, -33), new K(37, 32, 31), new K(-41, -3, -64), new K(72, 36, 34)),
    p = () => Math.min(n.quality.shadow || 2048, i.capabilities.maxTextureSize);
  (f.shadow.mapSize.set(p(), p()),
    (f.shadow.bias = -12e-5),
    (f.shadow.normalBias = 0.02),
    (f.shadow.radius = 1),
    (f.shadow.autoUpdate = !0),
    r.add(f, f.target),
    f.layers.enable(Ro));
  const sunHome = f.position.clone(),
    targetHome = f.target.position.clone(),
    lightDir = sunHome.clone().sub(targetHome).normalize(),
    lightRight = new K(0, 1, 0).cross(lightDir).normalize(),
    lightUp = lightDir.clone().cross(lightRight),
    upAcross = new K(lightUp.x, 0, lightUp.z),
    shadowShift = new K(),
    nextShift = new K();
  const LOW_SHADOW_STEP = 6;
  let following = !1;
  function placeSun(shift) {
    shadowShift.copy(shift);
    f.position.copy(sunHome).add(shift);
    f.target.position.copy(targetHome).add(shift);
  }
  function followShadow(on) {
    following = on;
    placeSun(nextShift.set(0, 0, 0));
    i.shadowMap.needsUpdate = !0;
  }
  function moveShadow() {
    if (!following) return;
    const camera = f.shadow.camera,
      pixelRight = (camera.right - camera.left) / f.shadow.mapSize.x,
      pixelUp = (camera.top - camera.bottom) / f.shadow.mapSize.y;
    nextShift.set(n.camera.position.x - targetHome.x, 0, n.camera.position.z - targetHome.z);
    const right = Math.round(nextShift.dot(lightRight) / pixelRight) * pixelRight,
      up = Math.round(nextShift.dot(lightUp) / pixelUp) * pixelUp;
    nextShift.copy(lightRight).multiplyScalar(right).addScaledVector(upAcross, up / upAcross.lengthSq());
    const least = low ? LOW_SHADOW_STEP : 1e-4;
    if (nextShift.distanceToSquared(shadowShift) <= least * least) return;
    placeSun(nextShift);
    staleShadows = !0;
  }
  let d = !1;
  try {
    d = jM(h, { taps: 16, searchTaps: 8 });
  } catch (G) {
    console.warn("[render] soft shadows unavailable: " + G);
  }
  Yt.lights_fragment_begin = Yt.lights_fragment_begin.replace(
    /#pragma unroll_loop_start(\s+for \( int i = 0; i < NUM_POINT_LIGHTS[^#]+)#if[^#]+#endif\s+RE_Direct([^#]+)#pragma unroll_loop_end/,
    "$1if ( directLight.visible ) RE_Direct$2",
  );
  SLLowLook.install();
  const skyLight = new ut.HemisphereLight();
  ((skyLight.name = "sky-light"), (skyLight.visible = !1), skyLight.layers.enable(Ro), r.add(skyLight));
  setSkyLight(SKY_LIGHT);
  function setSkyLight({ color, ground, intensity }) {
    skyLight.color.set(color);
    skyLight.groundColor.set(ground);
    skyLight.intensity = intensity;
  }
  let m = 6,
    x = [];
  for (let G = 0; G < m; G++) {
    let te = new Aa(16777215, 0, 12, 2);
    ((te.userData = { busy: !1, ttl: 0, dur: 0, peak: 0, persistent: !1 }),
      te.layers.enable(Ro),
      r.add(te),
      x.push(te));
  }
  let v = {
      flash(G, te = 16763008, oe = 30, ee = 10, le = 0.06) {
        let xe =
          x.find((j) => !j.userData.busy) ||
          x.filter((j) => !j.userData.persistent).sort((j, O) => j.userData.ttl - O.userData.ttl)[0];
        xe &&
          (xe.position.copy(G),
          xe.color.set(te),
          (xe.distance = ee),
          (xe.intensity = oe),
          Object.assign(xe.userData, { busy: !0, ttl: le, dur: le, peak: oe, persistent: !1 }));
      },
      acquire() {
        let G = x.find((te) => !te.userData.busy);
        return G
          ? ((G.userData.busy = !0),
            (G.userData.persistent = !0),
            (G.intensity = 0),
            {
              light: G,
              release() {
                ((G.userData.busy = !1), (G.userData.persistent = !1), (G.intensity = 0));
              },
            })
          : null;
      },
      update(G) {
        for (let te of x) {
          let oe = te.userData;
          oe.busy &&
            !oe.persistent &&
            ((oe.ttl -= G),
            oe.ttl <= 0 ? ((oe.busy = !1), (te.intensity = 0)) : (te.intensity = oe.peak * (oe.ttl / oe.dur)));
        }
      },
    },
    y = null;
  r.environmentIntensity = n_;
  function skyReflections() {
    try {
      y ||= YM(i, u);
    } catch (G) {
      console.error("[render] environment capture failed: " + ((G && G.stack) || G));
    }
    return y && y.texture;
  }
  let b = new Xr(4, 4);
  ((b.type = oo), (b.minFilter = b.magFilter = Dn));
  let g = new Zn(4, 4, {
      type: ro,
      format: $0,
      minFilter: x0,
      magFilter: x0,
      depthBuffer: !0,
      stencilBuffer: !1,
      depthTexture: b,
      samples: n.quality.msaa | 0,
      generateMipmaps: !1,
    }),
    E = null,
    M = e.post !== "0";
  if (
    (e.ao === "0" && (n.quality.ao = !1),
    e.vol === "0" && (n.quality.volSteps = 0),
    e.bloom === "0" && (n.quality.bloom = !1),
    e.mb === "1" && (n.quality.motionBlur = !0),
    M)
  )
    try {
      E = t_(i, n, { noiseTex: c });
    } catch (G) {
      ((M = !1),
        console.error("[render] post chain failed to initialise, using forward fallback: " + ((G && G.stack) || G)));
    }
  let _ = !!(e.shot || e.show),
    T = !1,
    w = { t: 99, power: 0, value: 0 };
  n.events &&
    n.events.on &&
    n.events.on("thunder", (G) => {
      ((w.t = 0), (w.power = Math.min(1, (G && G.intensity) || 0.6)));
      let te = Math.PI * (0.55 + Math.random() * 0.9);
      u.material.uniforms.uFlashDir.value
        .set(Math.cos(te), 0.35 + Math.random() * 0.3, Math.sin(te) * (Math.random() < 0.5 ? -1 : 1))
        .normalize();
    });
  let S = SLGovernor.create({ enabled: !(e.shot || e.show || e.dynres === "0") });
  function R(G) {
    if (!M) return;
    let te = S.frame(G, n.quality.name);
    if (!te) return;
    if (te.drop) {
      console.log("[render] frame time " + te.avg.toFixed(0) + " ms at minimum scale: dropping quality to " + te.drop);
      try {
        (Q.setQuality({ ...jr[te.drop] }, !0), n.events.emit("quality:auto", { name: te.drop }));
      } catch {}
      return;
    }
    Q.resize();
  }
  let z = [],
    I = {},
    L = (G, te) => {
      I[G] || ((I[G] = 1), console.error(te));
    },
    U = { calls: 0, tris: 0 },
    k = 0,
    C = 0;
  function A() {
    (r.updateMatrixWorld(),
      (l.matrixAutoUpdate = !1),
      (l.matrixWorldAutoUpdate = !1),
      l.matrixWorld.copy(a.matrixWorld),
      l.matrixWorldInverse.copy(l.matrixWorld).invert());
  }
  const wantsLow = () => n.quality.name === "low";
  const ready = new Set();
  const tested = new Set();
  const roomReflections = new WeakMap();
  const nowhere = new zn(1, 1, 0.1, 1);
  const pixel = new Zn(1, 1, { depthBuffer: !1 });
  let low = !1;
  let busy = !1;
  let staleShadows = !0;
  nowhere.position.y = -5e3;
  for (const change of ["explosive:blast", "explosive:reset", "shadows:stale"]) n.events.on(change, () => (staleShadows = !0));

  function hide(objects) {
    const hidden = objects.filter((o) => o.visible && !o.isLight);
    hidden.forEach((o) => (o.visible = !1));
    return () => hidden.forEach((o) => (o.visible = !0));
  }

  function drawFixedShadows() {
    staleShadows = !1;
    SLLevelCells.showAll();
    const restore = hide(r.children.filter((o) => o !== a && !FIXED_SHADOWS.includes(o.name)));
    const target = i.getRenderTarget();
    try {
      i.shadowMap.needsUpdate = !0;
      i.setRenderTarget(pixel);
      i.render(r, nowhere);
    } finally {
      restore();
      i.setRenderTarget(target);
    }
  }

  function showLook(next) {
    low = next;
    skyLight.visible = low;
    u.mesh.renderOrder = low ? 500 : -1e3;
    r.environment = low ? null : skyReflections();
    r.traverse((o) => {
      if (o.isPointLight) o.visible = !low;
      for (const m of [o.material].flat()) if (m && m.userData.interior === !0) reflectRoom(m);
    });
    SLLevelCells.showAll();
    staleShadows = !0;
    E && E.adaptAtOnce();
  }

  function reflectRoom(material) {
    if (!low) return void (material.envMap = roomReflections.get(material) || material.envMap);
    if (!material.envMap) return;
    roomReflections.set(material, material.envMap);
    material.envMap = null;
  }

  async function prepareLook(next) {
    showLook(next);
    tested.has(next) || selfTest();
    if (!next)
      try {
        const probe = probeCamera();
        if (probe) {
          compileFor(probe);
          await SLWarmup.programsReady(i);
        }
        J();
      } catch (G) {
        console.error("[render] interior probe failed: " + ((G && G.stack) || G));
      }
    await warmUp();
    ready.add(next);
    staleShadows = !0;
  }

  async function changeLook() {
    if (!ready.size || busy) return;
    if (ready.has(wantsLow())) return showLook(wantsLow());
    busy = !0;
    bootCover(!0);
    try {
      await fa("Changing the graphics", 0.3);
      while (!ready.has(wantsLow())) await prepareLook(wantsLow());
      low === wantsLow() || showLook(wantsLow());
    } finally {
      busy = !1;
      (i.setRenderTarget(null), S.restart(), bootCover(!1));
    }
  }

  function F() {
    (i.toneMapping !== Of && (i.toneMapping = Of),
      (i.toneMappingExposure = 0.6 * Q.exposure * (1 - Math.min(1, Math.max(0, Q.post.fade)))),
      i.setRenderTarget(null),
      i.clear(),
      low || (i.shadowMap.needsUpdate = !0),
      i.render(r, a),
      i.clearDepth(),
      i.render(gunScene, l));
  }
  let H = new Il(new Qe(0.78, 0.86, 1), 0.9);
  ((H.name = "viewmodel-key"),
    (H.castShadow = !1),
    H.layers.set(Ro),
    H.position.set(-0.55, 0.75, 0.6),
    H.target.position.set(0.1, -0.1, -0.4),
    a.add(H, H.target));
  let N = () => {
    let G = (low || Q.interiorEnv) && n.level && n.level.interiorBoxes && n.level.interiorBoxes[0];
    return !!(
      G &&
      G.min &&
      a.position.x > G.min.x &&
      a.position.x < G.max.x &&
      a.position.z > G.min.z &&
      a.position.z < G.max.z &&
      a.position.y < G.max.y
    );
  };
  function Z(G) {
    (i.toneMapping !== Cs && (i.toneMapping = Cs),
      (i.toneMappingExposure = 1),
      i.setRenderTarget(g),
      i.clear(!0, !0, !1),
      low ||
        (SLDepthFirst.draw(i, r, a, gunScene, l, s),
        (e.shot || (k & 1) === 0 || !f.shadow.map) && (i.shadowMap.needsUpdate = !0)),
      i.render(r, a),
      T && !low && (E.copyDepth(b), i.setRenderTarget(g)),
      s.depthRange(0, 0.05));
    let te = r.environmentIntensity,
      oe = r.environment;
    const inside = N();
    H.intensity = (Q.viewKey == null ? 0.9 : Q.viewKey) * (inside ? 0.55 : 1);
    setSkyLight(inside ? ROOM_LIGHT : SKY_LIGHT);
    (inside && !low && (r.environment = Q.interiorEnv),
      (r.environmentIntensity = te * (inside ? i_ / n_ : 1) * (Q.viewFill || 1.1)));
    try {
      i.render(gunScene, l);
    } finally {
      (s.depthRange(0, 1), (r.environmentIntensity = te), (r.environment = oe), setSkyLight(SKY_LIGHT));
    }
    if (
      (E.run({
        hdr: g,
        camera: a,
        sun: f,
        dt: G,
        post: Q.post,
        exposure: Q.exposure,
        time: n.time ? n.time.t : k / 60,
        fast: _,
        thunder: w.value,
        low,
      }),
      i.setRenderTarget(null),
      o.post)
    )
      throw new Error("a post shader failed to compile");
  }
  function compileFor(camera, environment = r.environment) {
    const before = r.environment;
    const drawn = { traverse: (visit) => r.traverse((o) => o.layers.test(camera.layers) && visit(o)), traverseVisible() {} };
    r.environment = environment;
    i.setRenderTarget(M ? g : null);
    try {
      i.compile(drawn, camera, r);
    } finally {
      r.environment = before;
      i.setRenderTarget(null);
    }
  }
  async function compileWorld() {
    compileFor(a);
    compileFor(l);
    !low && Q.interiorEnv && compileFor(l, Q.interiorEnv);
    await SLWarmup.programsReady(i);
  }
  async function warmUp() {
    if (!M) return compileWorld();
    const copiedDepth = T;
    try {
      E.adaptAtOnce();
      (low || ((T = !0), E.ensureDepthCopy()),
        A(),
        await SLWarmup.run(r, compileWorld, () => {
          (low ? drawFixedShadows() : (i.shadowMap.needsUpdate = !0), Z(0.016));
        }));
    } catch (G) {
      console.error("[render] warm-up failed: " + ((G && G.stack) || G));
    } finally {
      T = copiedDepth;
    }
  }
  let Q = {
      renderer: i,
      scene: r,
      camera: a,
      viewCamera: l,
      sun: f,
      sky: u.mesh,
      sunDir: Z0.dir.clone(),
      followShadow,
      lightPool: v,
      post: { damage: 0, lowHealth: 0, ads: 0, flash: 0, fade: 0, saturation: 1, tint: [1, 1, 1], focusDist: 0, shake: 0, wet: 1 },
      exposure: 1,
      interiorEnv: null,
      resolution: new We(4, 4),
      depthTextureIsLive: !1,
      tune: E ? E.TUNE : {},
      get advanced() {
        return M;
      },
      get busy() {
        return busy;
      },
      get autoExposure() {
        return E ? E.autoExposure : !1;
      },
      set autoExposure(G) {
        E && (E.autoExposure = !!G);
      },
      get depthTexture() {
        if (!E || low) return null;
        T = !0;
        try {
          return E.ensureDepthCopy();
        } catch {
          return null;
        }
      },
      addPrePass(G) {
        z.push(G);
      },
      renderWorld(G, te) {
        let oe = i.getRenderTarget(),
          ee = i.shadowMap.needsUpdate,
          le = i.toneMapping,
          xe = i.toneMappingExposure,
          j = G.layers.mask;
        (G.layers.disable(Ro), (i.shadowMap.needsUpdate = !1), (i.toneMapping = Cs), (i.toneMappingExposure = 1));
        try {
          (i.setRenderTarget(te), i.clear(), i.render(r, G));
        } finally {
          ((G.layers.mask = j),
            i.setRenderTarget(oe),
            (i.shadowMap.needsUpdate = ee),
            (i.toneMapping = le),
            (i.toneMappingExposure = xe));
        }
      },
      async onLevelReady() {
        SLLowLook.lightRoom(n.level);
        SLLevelCells.build(n.level, i);
        SLDepthFirst.mark(n.level, r);
        await this.warmAgain();
      },
      async warmAgain() {
        ready.clear();
        wantsLow() || (await prepareLook(!0));
        await prepareLook(wantsLow());
        SLWarmup.searchPath(n);
        (i.setRenderTarget(null), S.restart());
      },
      adaptAtOnce: () => E && E.adaptAtOnce(),
      setQuality(G, auto = !1) {
        n.quality = G;
        auto || S.restart(2);
        let te = p();
        f.shadow.mapSize.x !== te &&
          (f.shadow.mapSize.set(te, te), f.shadow.map && (f.shadow.map.dispose(), (f.shadow.map = null)));
        let oe = G.msaa | 0;
        (g.samples !== oe && ((g.samples = oe), g.dispose()), E && E.applyQuality(), low === wantsLow() || changeLook(), Q.resize());
      },
      resize() {
        let G = Math.max(2, t.clientWidth || window.innerWidth),
          te = Math.max(2, t.clientHeight || window.innerHeight),
          oe = Math.min(window.devicePixelRatio || 1, n.quality.name === "ultra" ? 3 : 2),
          ee = n.quality.scale || 1;
        if (M) {
          const pixels = { low: 1e6, medium: 15e5, high: 23e5, ultra: 37e5 }[n.quality.name] || 23e5;
          const most = Math.sqrt(pixels / (G * te));
          (i.setPixelRatio(wantsLow() ? Math.min(oe * ee, most) : oe), i.setSize(G, te, !1));
          const [width, height, scene] = wantsLow() ? [t.width, t.height, S.scale] : [G, te, Math.min(oe * ee * S.scale, most)];
          let O = Math.max(16, Math.round(width * scene)),
            q = Math.max(16, Math.round(height * scene));
          (g.setSize(O, q),
            (b.image.width !== O || b.image.height !== q) &&
              ((b.image.width = O), (b.image.height = q), (b.needsUpdate = !0)),
            E && E.resize(O, q),
            Q.resolution.set(O, q));
        } else
          (i.setPixelRatio(oe * ee),
            i.setSize(G, te, !1),
            Q.resolution.set(Math.round(G * oe * ee), Math.round(te * oe * ee)));
        ((a.aspect = l.aspect = G / te), a.updateProjectionMatrix(), l.updateProjectionMatrix());
      },
      frame(G) {
        moveShadow();
        let te = performance.now();
        (C && R(te - C), (C = te), k++, i.info.reset(), v.update(G));
        let oe = n.time ? n.time.t : k / 60;
        ((u.material.uniforms.uTime.value = oe),
          (w.t += G),
          (w.value =
            w.t < 0.9
              ? w.power * Math.exp(-w.t * 5) * (0.55 + 0.45 * Math.sin(w.t * 47) * Math.sin(w.t * 13 + 1)) * 0.35
              : 0),
          (u.material.uniforms.uFlash.value = Math.max(0, w.value)),
          A(),
          (r.matrixWorldAutoUpdate = !1));
        low && (staleShadows && drawFixedShadows(), SLLevelCells.showInView(a));
        for (let ee of z)
          try {
            ee(i, r, a, k);
          } catch (le) {
            L("pre", "[render] pre-pass threw: " + ((le && le.stack) || le));
          }
        if (M)
          try {
            Z(G);
          } catch (ee) {
            M = !1;
            try {
              (s.depthRange(0, 1), i.setRenderTarget(null));
            } catch {}
            (console.error(
              "[render] advanced pipeline disabled, falling back to forward rendering: " + ((ee && ee.stack) || ee),
            ),
              Q.resize());
          }
        (M || F(),
          (r.matrixWorldAutoUpdate = !0),
          (U = { calls: i.info.render.calls, tris: i.info.render.triangles }));
      },
      stats() {
        let G = i.info;
        return {
          calls: U.calls,
          tris: U.tris,
          geos: G.memory.geometries,
          tex: G.memory.textures,
          programs: G.programs ? G.programs.length : 0,
          res: [Q.resolution.x, Q.resolution.y],
          scale: S.scale,
          advanced: M,
          softShadows: d,
          adapt: E && e.shot ? E.readAdapt() : void 0,
        };
      },
    },
    W = null;
  function probeCamera() {
    if (!n.level || !n.level.interiorBoxes || !n.level.interiorBoxes.length) return null;
    if (!W) {
      let q = new Lc(128, { type: ro, generateMipmaps: !1 });
      ((W = { cubeRT: q, cam: new Dc(0.15, 300, q), pmrem: new Pa(i), out: null }), W.cam.layers.set(Ia));
    }
    return W.cam.children[0];
  }
  function J() {
    if (!probeCamera()) return;
    let G = n.level.interiorBoxes;
    let te = G[0],
      oe = (te.min.x + te.max.x) / 2,
      ee = (te.min.z + te.max.z) / 2,
      le = te.min.y + Math.min(2.4, (te.max.y - te.min.y) * 0.4);
    (W.cam.position.set(oe, le, ee), W.cam.updateMatrixWorld(!0));
    let xe = i.toneMapping;
    ((i.toneMapping = Cs), (u.material.uniforms.uEnv.value = 1), (i.shadowMap.needsUpdate = !0));
    try {
      W.cam.update(i, r);
    } finally {
      ((u.material.uniforms.uEnv.value = 0), (i.toneMapping = xe), i.setRenderTarget(null));
    }
    (W.out && W.out.dispose(), (W.out = W.pmrem.fromCubemap(W.cubeRT.texture)), (Q.interiorEnv = W.out.texture));
    let j = 0,
      O = new Set();
    (r.traverse((q) => {
      let ue = q.material ? (Array.isArray(q.material) ? q.material : [q.material]) : null;
      if (ue)
        for (let de of ue)
          !de ||
            O.has(de) ||
            !de.userData ||
            de.userData.interior !== !0 ||
            !("envMap" in de) ||
            (O.add(de),
            (de.envMap = Q.interiorEnv),
            de.userData.keepEnvIntensity || (de.envMapIntensity = i_),
            (de.needsUpdate = !0),
            j++);
    }),
      j && console.log(`[render] interior probe assigned to ${j} material(s)`));
  }
  ((Q.captureInteriorProbe = J), Q.resize(), window.addEventListener("resize", () => Q.resize()));
  function selfTest() {
    tested.add(low);
    const restore = hide([...r.children, ...a.children].filter((o) => o !== a && o !== u.mesh));
    try {
      drawTestBox();
    } catch (G) {
      console.error("[render] self test threw: " + ((G && G.stack) || G));
    } finally {
      restore();
    }
  }
  function drawTestBox() {
    let G = new L0({ color: 8421504 }),
      te = new ht(new R0(1, 1, 1), G);
    ((te.castShadow = te.receiveShadow = !0), (te.frustumCulled = !1), te.position.set(0, 0.5, -3), r.add(te));
    let oe = () => {
      ((i.shadowMap.needsUpdate = !0), A(), M ? Z(0.016) : F());
    };
    try {
      oe();
    } catch (ee) {
      M &&
        ((M = !1),
        console.error(
          "[render] advanced pipeline failed its self test, using forward fallback: " + ((ee && ee.message) || ee),
        ));
    }
    if (o.shadow && d) {
      (KM(),
        (d = !1),
        (o.shadow = !1),
        (i.shadowMap.type = lp),
        (f.shadow.radius = 2),
        G.dispose(),
        (te.material = new L0({ color: 8421505 })),
        console.warn("[render] soft shadow chunk rejected by the driver, using stock PCF"));
      try {
        oe();
      } catch {
        M = !1;
      }
    }
    if (
      (o.sky && console.error("[render] sky shader failed to compile"),
      r.remove(te),
      te.geometry.dispose(),
      G.dispose(),
      te.material.dispose(),
      !M)
    ) {
      try {
        (s.depthRange(0, 1), i.setRenderTarget(null));
      } catch {}
      Q.resize();
    }
    k = 0;
  }
  showLook(wantsLow());
  selfTest();
  return Q;
}
function ik(n) {
  let e = new At();
  e.name = "render-showcase";
  let t = (f) => (e.add(f), f),
    i = new Gi(0.42, 48, 24);
  for (let f = 0; f < 2; f++)
    for (let h = 0; h < 7; h++) {
      let p = new L0({ color: f ? 12170408 : 8006172, roughness: 0.06 + h * 0.15, metalness: f ? 1 : 0 }),
        d = new ht(i, p);
      (d.position.set(-3.6 + h * 1.2, 0.42 + f * 1.05, f * -1.1), (d.castShadow = d.receiveShadow = !0), t(d));
    }
  let s = [
    ["paint_orange", -5.2, 1.4, 1.3, 1.2, 2.2],
    ["steel_worn", 4.6, 1, 0.9, 1, 1.6],
    ["paint_teal", 5.6, 0.6, 2.4, 0.9, 3.6],
    ["concrete", -2.2, 0.5, 0.5, 2.6, 3.2],
  ];
  for (let [f, h, p, d, m, x] of s) {
    let v = ns(Ei(p, d, m, 0.03, "bottom"), n.mats.get(f));
    (v.position.set(h, 0, x), (v.rotation.y = h * 0.2), t(v));
  }
  for (let f = 0; f < 5; f++) {
    let h = ns(Ei(0.5, 0.5, 0.5, 0.02, "bottom"), n.mats.get("wood_pallet"));
    (h.position.set(0.5 + f * 0.52, 0, 3.4 + (f % 2) * 0.04), t(h));
  }
  {
    let f = ns(Ei(0.5, 0.5, 0.5, 0.02, "bottom"), n.mats.get("wood_pallet"));
    (f.position.set(1.3, 0.5, 3.42), (f.rotation.y = 0.3), t(f));
  }
  let o = n.mats.get("concrete_dirty"),
    r = 9,
    a = 7.5,
    l = [
      [-14, -5.2],
      [-4.7, -1.6],
      [-1.1, 1.9],
      [2.4, 5.6],
      [6.3, 14],
    ];
  for (let [f, h] of l) {
    let p = ns(ot(0.4, a, h - f, "bottom"), o);
    (p.position.set(r, 0, (f + h) / 2), t(p));
  }
  {
    let f = ns(ot(0.4, 1.2, 28, "bottom"), o);
    (f.position.set(r, a, 0), t(f));
  }
  let c = [
    [-12, 0, -9, 6, 4, 0.3],
    [-12, 0, -3, 6, 4, 0.3],
    [-15, 0, -6, 0.3, 4, 6.3],
    [-12, 4, -6, 6.6, 0.3, 6.6],
  ];
  for (let [f, h, p, d, m, x] of c) {
    let v = ns(ot(d, m, x, "bottom"), n.mats.get("steel_dark"));
    (v.position.set(f, h, p), t(v));
  }
  {
    let f = new ht(ot(2.4, 0.06, 0.06), n.mats.emissive(16756832, 14));
    (f.position.set(-12, 3.6, -6), t(f));
  }
  {
    let f = new ht(new Gi(0.06, 12, 8), n.mats.emissive(16726560, 30));
    (f.position.set(4.6, 1.02, 1.6), t(f));
  }
  return (
    n.scene.add(e),
    {
      cam: [-8.5, 1.7, 4.2],
      target: [3, 1.5, 0.4],
      update: () => {
        let f = n.render.post,
          h = Math.round(n.camera.position.y * 1e3) % 10;
        ((f.damage = h === 1 ? 0.8 : 0),
          (f.lowHealth = h === 2 ? 0.85 : 0),
          (f.ads = h === 3 ? 1 : 0),
          (f.flash = h === 4 ? 0.35 : 0),
          (f.fade = h === 5 ? 0.5 : 0));
      },
    }
  );
}
var cv = {};
ar(cv, { applyPatch: () => g_, create: () => lv, showcase: () => _k });
var s_ = `
in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  o_ = `
precision highp float; precision highp int;
uniform vec4 uP; uniform float uSeed; uniform float uTexel;
in vec2 vUv;
uniform int uOut; out vec4 o;
#define TAU 6.28318530718
#define sat(x) clamp(x, 0.0, 1.0)
#define OV(D, k) { float k_ = sat(k); nt = mix(nt, D, k_); ta = mix(ta, 0.0, k_); }
vec3 L(float r, float g, float b){ return pow(vec3(r, g, b), vec3(2.2)); }
uvec3 pcg3(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 h3(vec2 c, vec2 per, float s){ c = mod(c, per); return vec3(pcg3(uvec3(uint(c.x + 0.5), uint(c.y + 0.5), uint(s + uSeed)))) * (1.0 / 4294967296.0); }
float gn(vec2 p, vec2 per, float s){
  vec2 i = floor(p), f = p - i; vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(h3(i, per, s).xy * 2.0 - 1.0, f);
  float b = dot(h3(i + vec2(1.0, 0.0), per, s).xy * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(h3(i + vec2(0.0, 1.0), per, s).xy * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(h3(i + vec2(1.0, 1.0), per, s).xy * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// fractal noise, ~0..1 centred on 0.5 (std ~0.18)
float fbm(vec2 uv, vec2 f, int oct, float s){
  float a = 0.5, v = 0.0, t = 0.0;
  for (int i = 0; i < oct; i++){ v += a * gn(uv * f, f, s + float(i) * 7.0); t += a; a *= 0.5; f *= 2.0; }
  return sat(v / t * 1.8 + 0.5);
}
// voronoi: x = F1, y = F2, z = cell random, w = second cell random
vec4 vor(vec2 p, vec2 per, float s){
  vec2 i = floor(p), f = p - i; float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 o = vec2(float(x), float(y)); vec3 r = h3(i + o, per, s); vec2 d = o + r.xy - f; float dd = dot(d, d);
    if (dd < d1){ d2 = d1; d1 = dd; id = vec2(r.z, fract(r.z * 37.0 + r.x * 11.0)); } else if (dd < d2) d2 = dd;
  }
  return vec4(sqrt(d1), sqrt(d2), id);
}
// scattered straight scratches: f cells per tile, w half-width (cells), base angle + spread, density 0..1
float scr(vec2 uv, float f, float s, float w, float ang, float spread, float dens){
  vec2 p = uv * f; vec2 i = floor(p); vec2 fr = p - i; float m = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 o = vec2(float(x), float(y)); vec3 r = h3(i + o, vec2(f), s); vec3 r2 = h3(i + o, vec2(f), s + 31.0);
    vec2 c = o + r.xy - fr; float a = ang + (r.z - 0.5) * spread; vec2 dir = vec2(cos(a), sin(a));
    float al = dot(c, dir), ac = dot(c, vec2(-dir.y, dir.x)); float len = 0.15 + r2.x * 0.8;
    m = max(m, smoothstep(w, w * 0.3, abs(ac)) * smoothstep(len, len * 0.7, abs(al)) * step(r2.y, dens) * (0.35 + 0.65 * r2.z));
  }
  return m;
}
void emit(vec3 c, float a, float h, float ao, float r, float m){
  float hh = sat(h) * 255.0; float fl = floor(hh);
  o = uOut == 0 ? vec4(sqrt(clamp(c, 0.0, 1.0)), sat(a))
    : uOut == 1 ? vec4(sat(ao), clamp(r, 0.03, 1.0), sat(m), 1.0)
    : vec4(fl / 255.0, hh - fl, 0.0, 1.0);
}
// soft, grainy rust patch mask: f = patch frequency, th = threshold (higher = rarer)
float rustMask(vec2 uv, vec2 f, float th, float s){
  float n = fbm(uv, f, 5, s), g = fbm(uv, f * 14.0, 3, s + 50.0);
  return smoothstep(th, th + 0.14, n + (g - 0.5) * 0.3) * (0.5 + 0.5 * g);
}
// ---- shared paint damage model ----
float chipsF(vec2 uv, vec2 f, float s, float dens, float rmax){
  vec4 v = vor(uv * f, f, s); float e = fbm(uv, f * 3.0, 3, s + 3.0) - 0.5; float r = rmax * (0.25 + 0.75 * v.w);
  return step(v.z, dens) * smoothstep(r, r * 0.55, v.x + e * 0.6);
}
// chip: 0 = intact paint .. 1 = through to substrate; stain: thin oxide halo; run: rust run below damage (-V is down)
void paintDmg(vec2 uv, float amt, out float chip, out float stain, out float run){
  float wearN = fbm(uv, vec2(3.0), 6, 21.0);
  float zone = smoothstep(0.58, 0.82, fbm(uv, vec2(2.0), 3, 22.0));      // damage clusters; most of the panel is clean
  float dn = (0.012 + 0.085 * zone) * (0.5 + amt);
  float c1 = chipsF(uv, vec2(20.0, 11.0), 23.0, dn, 0.24);                // vertically stretched flakes
  float c2 = chipsF(uv, vec2(64.0, 40.0), 24.0, dn * 1.6, 0.34);
  float th = 0.925 - 0.06 * amt;
  float c3 = smoothstep(th, th + 0.03, wearN + (fbm(uv, vec2(40.0), 3, 25.0) - 0.5) * 0.12);
  float s1 = scr(uv, 5.0, 26.0, 0.0035, 0.0, 0.4, 0.2 + 0.25 * amt);
  float s2 = scr(uv, 16.0, 27.0, 0.009, 1.57, 0.5, 0.12 + 0.2 * amt);
  float sbreak = smoothstep(0.4, 0.65, fbm(uv, vec2(50.0), 2, 28.0));
  chip = sat(max(max(c1, c2), max(c3, max(s1, s2) * sbreak)));
  vec4 v = vor(uv * vec2(20.0, 11.0), vec2(20.0, 11.0), 23.0);
  float b1 = step(v.z, dn) * smoothstep(0.42, 0.14, v.x) * (0.3 + 0.7 * v.w);
  float bn = fbm(uv, vec2(36.0), 4, 29.0);
  stain = sat(max(b1 * smoothstep(0.4, 0.7, bn) * 0.8, smoothstep(th - 0.03, th + 0.02, wearN) * smoothstep(0.4, 0.7, bn) * 0.7));
  float streak = fbm(uv, vec2(120.0, 1.0), 3, 30.0);
  float rr = 0.0;
  for (int i = 1; i <= 4; i++){
    vec2 q = uv + vec2(0.0, float(i) * 0.034);
    float src = max(chipsF(q, vec2(20.0, 11.0), 23.0, dn, 0.24), smoothstep(th, th + 0.03, fbm(q, vec2(3.0), 6, 21.0)));
    rr = max(rr, src * (1.0 - float(i) / 5.0));
  }
  run = rr * smoothstep(0.5, 0.78, streak);
}
`,
  r_ = `
void main(){ surf(vUv); }`,
  cn = {};
cn.asphalt = `
void surf(vec2 uv){
  vec4 a = vor(uv * 110.0, vec2(110.0), 1.0);
  vec4 b = vor(uv * 230.0 + 3.0, vec2(230.0), 2.0);
  float big = fbm(uv, vec2(3.0), 4, 5.0), mid = fbm(uv, vec2(24.0), 4, 6.0), fine = fbm(uv, vec2(300.0), 2, 7.0);
  float jag = fbm(uv, vec2(420.0), 2, 8.0) - 0.5;
  float sa = smoothstep(0.46, 0.3, a.x + jag * 0.3 - (a.y - a.x) * 0.2 + (1.0 - a.w) * 0.12) * step(a.z, 0.62);
  float sb = smoothstep(0.46, 0.3, b.x + jag * 0.2 + (1.0 - b.w) * 0.15) * step(b.z, 0.85);
  float h = max(sa * (0.45 + 0.55 * a.w), sb * 0.5 * (0.5 + 0.5 * b.w));
  h = h * 0.6 + fine * 0.3 + mid * 0.1;
  float wearK = smoothstep(0.3, 0.7, big);
  float stone = sat(max(sa, sb * 0.8));
  vec3 stA = mix(L(0.28, 0.28, 0.29), L(0.45, 0.43, 0.41), a.w); stA = mix(stA, L(0.42, 0.35, 0.28), step(0.9, a.z * 0.5 + a.w * 0.6));
  vec3 stB = mix(L(0.26, 0.26, 0.28), L(0.44, 0.43, 0.42), b.w);
  vec3 col = L(0.13, 0.13, 0.135) * (0.8 + 0.4 * mid);
  col = mix(col, stB, sb * 0.7 * (0.45 + 0.55 * wearK));
  col = mix(col, stA, sa * (0.5 + 0.45 * wearK));
  col *= 0.8 + 0.4 * big;
  float cn = fbm(uv + vec2(0.13, 0.4), vec2(2.0), 3, 9.0);
  float band = smoothstep(0.016, 0.009, abs(cn - 0.5) + (fbm(uv, vec2(70.0), 2, 13.0) - 0.5) * 0.008) * smoothstep(0.4, 0.6, fbm(uv, vec2(2.0), 2, 12.0));
  col = mix(col, L(0.075, 0.075, 0.08), band * 0.93);
  h = mix(h, 0.74 + fine * 0.05 + sa * 0.04, band * 0.88);
  float r = mix(0.93, 0.74, stone * (0.4 + 0.6 * wearK)); r = mix(r, 0.36, band);
  float oil = smoothstep(0.72, 0.86, fbm(uv + 0.5, vec2(5.0), 4, 14.0)); col *= 1.0 - oil * 0.45; r = mix(r, 0.5, oil * 0.6);
  emit(col, 1.0, h, mix(0.55, 1.0, smoothstep(0.0, 0.6, h)), r, 0.0);
}`;
cn.concrete = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(2.0), 5, 1.0), mid = fbm(uv, vec2(12.0), 5, 2.0), fine = fbm(uv, vec2(180.0), 3, 3.0);
  float form = fbm(uv, vec2(2.0, 7.0), 5, 4.0);
  vec4 po = vor(uv * 70.0, vec2(70.0), 5.0); float pore = step(po.z, 0.35) * smoothstep(0.16 * po.w + 0.03, 0.02, po.x);
  vec4 po2 = vor(uv * 260.0, vec2(260.0), 6.0); float pore2 = step(po2.z, 0.5) * smoothstep(0.3 * po2.w, 0.05, po2.x);
  vec2 wu = uv + (vec2(fbm(uv, vec2(6.0), 3, 7.0), fbm(uv, vec2(6.0), 3, 8.0)) - 0.5) * 0.12 + (vec2(fbm(uv, vec2(48.0), 3, 17.0), fbm(uv, vec2(48.0), 3, 18.0)) - 0.5) * 0.022;
  vec4 cr = vor(wu * 3.0, vec2(3.0), 9.0);
  float crack = smoothstep(0.0045, 0.0012, cr.y - cr.x) * smoothstep(0.45, 0.6, fbm(uv, vec2(3.0), 2, 10.0));
  float chip = smoothstep(0.83, 0.87, fbm(uv, vec2(7.0), 4, 11.0) + (fine - 0.5) * 0.08 + (mid - 0.5) * 0.06);
  vec4 ag = vor(uv * 140.0, vec2(140.0), 12.0); float stone = smoothstep(0.5, 0.3, ag.x) * step(ag.z, 0.6);
  vec2 dj = min(uv, 1.0 - uv); float jd = min(dj.x, dj.y);
  float joint = smoothstep(0.0022, 0.0012, jd), jstain = smoothstep(0.07, 0.0, jd + (mid - 0.5) * 0.04);
  float h = 0.6 + (mid - 0.5) * 0.25 + (fine - 0.5) * 0.12 + (form - 0.5) * 0.06;
  h -= pore * 0.35 + pore2 * 0.08 + crack * 0.2; h = mix(h, 0.42 + stone * 0.12 + fine * 0.08, chip); h = mix(h, 0.05, joint);
  vec3 col = L(0.53, 0.52, 0.49) * (0.72 + 0.4 * big + 0.22 * (mid - 0.5) + 0.08 * (form - 0.5));
  col *= mix(vec3(1.04, 1.0, 0.94), vec3(0.95, 1.0, 1.05), fbm(uv, vec2(3.0), 3, 13.0));
  float st = smoothstep(0.55, 0.8, fbm(uv, vec2(4.0), 5, 14.0)); col *= 1.0 - st * 0.3;
  float ef = smoothstep(0.66, 0.85, fbm(uv, vec2(5.0), 4, 15.0)) * sat(fine * 1.6 - 0.2); col = mix(col, L(0.68, 0.67, 0.64), ef * 0.22);
  col *= 1.0 - pore * 0.5 - pore2 * 0.2 - crack * 0.6;
  vec3 agc = mix(L(0.38, 0.37, 0.35), L(0.54, 0.52, 0.47), ag.w); agc = mix(agc, L(0.46, 0.41, 0.34), step(0.45, ag.z));
  col = mix(col, mix(L(0.4, 0.39, 0.37) * (0.8 + 0.4 * fine), agc, stone * 0.8), chip);
  col *= 1.0 - jstain * 0.25; col = mix(col, L(0.1, 0.1, 0.1), joint);
  float r = 0.82 + (mid - 0.5) * 0.2 - (form - 0.5) * 0.15; r = mix(r, 0.95, chip); r = mix(r, 0.62, st * 0.3);
  float ao = 1.0 - pore * 0.5 - crack * 0.5 - joint * 0.6 - chip * 0.15;
  float pa = smoothstep(0.40, 0.47, fbm(uv, vec2(9.0), 5, 16.0) + (mid - 0.5) * 0.2) * (1.0 - chip) * (1.0 - crack) * (1.0 - pore);
  emit(col, pa, h, ao, r, 0.0);
}`;
cn.soil = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(3.0), 4, 1.0), clump = fbm(uv, vec2(13.0), 4, 2.0), fine = fbm(uv, vec2(70.0), 3, 3.0);
  vec4 v = vor(uv * 38.0, vec2(38.0), 4.0); float lump = smoothstep(0.75, 0.1, v.x + (fine - 0.5) * 0.5) * v.w;
  float h = sat(0.2 + 0.4 * clump + 0.25 * fine + 0.3 * lump);
  vec3 col = L(0.8, 0.8, 0.8) * (1.0 + 0.2 * (big - 0.5) + 0.5 * (clump - 0.5) + 0.4 * (fine - 0.5) + 0.2 * (lump - 0.2));
  emit(col, 1.0, h, mix(0.7, 1.0, smoothstep(0.2, 0.7, h)), 0.93 + (fine - 0.5) * 0.1, 0.0);
}`;
cn.brick = `
void surf(vec2 uv){
  float rows = 24.0, cols = 8.0; float y = uv.y * rows; float row = floor(y); float x = uv.x * cols + 0.5 * mod(row, 2.0); float cl = floor(x);
  vec2 f = vec2(fract(x), fract(y)); vec3 id = h3(vec2(cl, row), vec2(cols, rows), 1.0);
  float ed = fbm(uv, vec2(60.0), 3, 2.0);
  vec2 d = min(f, 1.0 - f) * vec2(225.0, 75.0);
  float mort = 5.0 + (ed - 0.5) * 5.0; float dm = min(d.x, d.y); float brick = smoothstep(mort, mort + 3.0, dm);
  float fine = fbm(uv, vec2(200.0), 3, 3.0), mid = fbm(uv, vec2(30.0), 4, 4.0);
  vec3 c = mix(L(0.52, 0.27, 0.2), L(0.42, 0.2, 0.15), id.x); c = mix(c, L(0.3, 0.17, 0.15), smoothstep(0.75, 1.0, id.y)); c = mix(c, L(0.58, 0.38, 0.26), smoothstep(0.85, 1.0, id.z));
  c *= (0.8 + 0.4 * mid) * (0.9 + 0.2 * fine);
  float pit = smoothstep(0.7, 0.8, fbm(uv, vec2(90.0), 3, 5.0)); c *= 1.0 - pit * 0.35;
  vec3 mc = L(0.5, 0.48, 0.44) * (0.75 + 0.5 * fine);
  float soot = smoothstep(0.5, 0.8, fbm(uv, vec2(3.0), 4, 6.0));
  vec3 col = mix(mc, c, brick) * (1.0 - soot * 0.35);
  float ef = smoothstep(0.7, 0.85, fbm(uv, vec2(5.0), 4, 7.0)) * brick; col = mix(col, L(0.7, 0.68, 0.64), ef * 0.3);
  float h = mix(0.25 + fine * 0.1, 0.7 + (mid - 0.5) * 0.15 + (fine - 0.5) * 0.1 - pit * 0.2 + (id.x - 0.5) * 0.12, brick);
  emit(col, 1.0, h, mix(0.6, 1.0, brick) * (1.0 - pit * 0.3), mix(0.95, 0.86 + (mid - 0.5) * 0.15, brick), 0.0);
}`;
cn.epoxy = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(3.0), 5, 1.0), mid = fbm(uv, vec2(20.0), 4, 2.0), fine = fbm(uv, vec2(250.0), 2, 3.0), mott = fbm(uv, vec2(9.0), 5, 11.0);
  vec3 col = L(0.41, 0.445, 0.435) * (0.78 + 0.3 * big + 0.22 * (mott - 0.5));
  col *= mix(vec3(1.03, 1.0, 0.97), vec3(0.95, 1.0, 1.03), fbm(uv, vec2(2.0), 3, 19.0));
  vec4 ag = vor(uv * 180.0, vec2(180.0), 12.0); col *= 1.0 + (ag.w - 0.5) * 0.14 * smoothstep(0.5, 0.2, ag.x);
  float gloss = smoothstep(0.35, 0.62, fbm(uv, vec2(5.0), 5, 4.0));          // sealer still intact
  float lane = smoothstep(0.35, 0.65, fbm(uv, vec2(1.0, 3.0), 3, 13.0));     // traffic lanes worn matt
  float worn = sat(1.0 - gloss * 0.85 + lane * 0.45 - 0.15);
  float sc1 = scr(uv, 14.0, 5.0, 0.012, 0.5, 6.3, 0.7), sc2 = scr(uv, 40.0, 6.0, 0.02, 0.0, 6.3, 0.5);
  float t1 = abs(uv.y - 0.31 - 0.06 * sin(uv.x * TAU)), t2 = abs(uv.x - 0.62 - 0.09 * sin(uv.y * TAU + 1.0));
  float t3 = abs(uv.y - 0.74 - 0.1 * sin(uv.x * TAU * 2.0 + 2.0)), t4 = abs(uv.x - 0.2 - 0.05 * sin(uv.y * TAU + 4.0));
  float tread = 0.6 + 0.4 * sin((uv.x + uv.y) * TAU * 90.0);
  float tm = smoothstep(0.022, 0.016, t1) * smoothstep(0.35, 0.6, fbm(uv, vec2(8.0), 3, 7.0)) + smoothstep(0.02, 0.014, t2) * smoothstep(0.4, 0.65, fbm(uv, vec2(6.0), 3, 8.0))
           + smoothstep(0.026, 0.018, t3) * smoothstep(0.45, 0.7, fbm(uv, vec2(5.0), 3, 14.0)) + smoothstep(0.018, 0.012, t4) * smoothstep(0.4, 0.65, fbm(uv, vec2(7.0), 3, 15.0));
  tm = sat(tm * tread);
  col = mix(col, L(0.1, 0.1, 0.105), tm * 0.75);
  col *= 1.0 - worn * 0.1; col = mix(col, col * 1.25, sc1 * 0.4);
  float dirt = smoothstep(0.55, 0.85, fbm(uv, vec2(2.0), 4, 9.0)); col = mix(col, L(0.3, 0.29, 0.26), dirt * 0.3);
  float r = mix(0.1, 0.52, worn) + sc1 * 0.2 + sc2 * 0.15 + tm * 0.3 + dirt * 0.2 + (mid - 0.5) * 0.12 + (mott - 0.5) * 0.1;
  float h = 0.5 + (fine - 0.5) * 0.05 + (mid - 0.5) * 0.06 - sc1 * 0.2 - sc2 * 0.08 + tm * 0.05 + (gloss - 0.5) * 0.03;
  float chip = smoothstep(0.87, 0.9, fbm(uv, vec2(14.0), 5, 10.0) + (fine - 0.5) * 0.06); col = mix(col, L(0.44, 0.44, 0.43) * (0.75 + 0.5 * fine), chip); h -= chip * 0.3; r = mix(r, 0.85, chip);
  emit(col, 1.0, h, 1.0 - chip * 0.2, r, 0.0);
}`;
var a_ = `
  float fine = fbm(uv, vec2(260.0), 2, 1.0), mid = fbm(uv, vec2(16.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float chalk = smoothstep(0.3, 0.8, fbm(uv, vec2(1.0, 2.0), 4, 4.0));
  float dirt = smoothstep(0.42, 0.85, fbm(uv, vec2(3.0, 2.0), 5, 5.0));
  float vs1 = fbm(uv, vec2(70.0, 1.0), 3, 6.0), vs2 = fbm(uv, vec2(22.0, 1.0), 3, 16.0), vs3 = fbm(uv, vec2(9.0, 2.0), 3, 17.0);
  float steel = smoothstep(0.55, 0.8, chip);
  float primer = smoothstep(0.15, 0.4, chip) * (1.0 - steel);
  float rustN = fbm(uv, vec2(60.0), 4, 7.0);
  float fresh = steel * smoothstep(0.78, 0.86, fbm(uv, vec2(25.0), 3, 8.0));
  vec3 rustC = mix(L(0.2, 0.135, 0.105), L(0.36, 0.23, 0.15), rustN);
  rustC = mix(rustC, L(0.5, 0.33, 0.18), smoothstep(0.7, 0.95, fbm(uv, vec2(120.0), 2, 9.0)) * 0.5);
  vec3 nt = vec3(0.0); float ta = shade * (0.9 + 0.2 * (mid - 0.5) + 0.2 * (big - 0.5));
  // dirt film: broad grime + fine and broad vertical wash streaks
  float df = sat(dirt * 0.3 + smoothstep(0.55, 0.85, vs1) * 0.3 * (0.4 + dirt) + smoothstep(0.55, 0.8, vs2) * 0.38 * (0.3 + dirt) + smoothstep(0.5, 0.8, vs3) * 0.2);
  float clean = smoothstep(0.6, 0.85, 1.0 - vs2) * 0.5;            // rain-washed lighter streaks
  float rs = sat(stain * 0.7 + run * 0.85);
  ta *= 1.0 + clean * 0.08 - chalk * 0.06;
  OV(vec3(0.72), chalk * 0.075 + clean * 0.02);
  OV(L(0.24, 0.22, 0.19), df * 0.42);
  OV(mix(L(0.3, 0.2, 0.14), L(0.44, 0.28, 0.16), rustN), rs * 0.5);
  OV(mix(L(0.5, 0.25, 0.2), L(0.55, 0.54, 0.5), 0.35), primer);
  OV(rustC, steel);
  OV(L(0.55, 0.55, 0.57), fresh);
  float h = 0.62 + (fine - 0.5) * 0.05 + (mid - 0.5) * 0.04;
  h = mix(h, 0.5, primer); h = mix(h, 0.36 + rustN * 0.14, steel); h += rs * 0.02 * rustN;
  float r = baseR + chalk * 0.26 + df * 0.3 - clean * 0.06 + (mid - 0.5) * 0.14 + (big - 0.5) * 0.1; r = mix(r, 0.75, primer); r = mix(r, 0.92, steel); r = mix(r, 0.35, fresh); r = mix(r, 0.72, rs * 0.6);
  float m = fresh * 0.95 + (steel - fresh) * 0.15;
  float ao = 1.0 - steel * 0.25 - primer * 0.1;
`;
cn.paint = `
void surf(vec2 uv){
  float chip, stain, run; paintDmg(uv, uP.x, chip, stain, run);
  float shade = 0.8, baseR = 0.40;
  ${a_}
  emit(nt, ta, h, ao, r, m);
}`;
cn.hazard = `
void surf(vec2 uv){
  float chip, stain, run; paintDmg(uv, 1.4, chip, stain, run);
  float shade = 1.0, baseR = 0.5;
  ${a_}
  float s = fract((uv.x + uv.y) * 5.0);
  float yel = smoothstep(0.244, 0.256, abs(s - 0.5) + (fbm(uv, vec2(80.0), 2, 41.0) - 0.5) * 0.02);
  vec3 pc = mix(L(0.1, 0.1, 0.11), L(0.86, 0.66, 0.1), yel);
  emit(nt + pc * ta, 1.0, h, ao, r, m);
}`;
cn.hull = `
void surf(vec2 uv){
  float ry = uv.y * 2.0; float row = floor(ry); float fy = fract(ry); float sx = fract(uv.x + 0.5 * mod(row, 2.0));
  float dh = min(fy, 1.0 - fy) * 2.0, dv = min(sx, 1.0 - sx) * 4.0; float dseam = min(dh, dv);
  float wn = fbm(uv, vec2(200.0), 2, 1.0);
  float bead = smoothstep(0.012, 0.004, dseam + (wn - 0.5) * 0.004);
  float ripple = 0.75 + 0.25 * sin((uv.x + uv.y) * TAU * 400.0);
  float dish = cos(uv.x * TAU * 8.0) * 0.5 + 0.5;
  float big = fbm(uv, vec2(2.0), 4, 2.0), mid = fbm(uv, vec2(14.0), 4, 3.0), fine = fbm(uv, vec2(220.0), 2, 4.0);
  float roller = fbm(uv, vec2(120.0, 30.0), 3, 5.0);
  float seamK = smoothstep(0.12, 0.0, dseam);
  float pit = fbm(uv, vec2(70.0), 4, 7.0);
  float rust = smoothstep(0.72, 0.79, fbm(uv, vec2(10.0), 5, 6.0) + seamK * 0.2);
  rust *= smoothstep(0.3, 0.5, pit + rust * 0.3);
  float streak = fbm(uv, vec2(110.0, 1.0), 3, 8.0);
  float wp = 0.0;
  for (int i = 1; i <= 4; i++){
    vec2 q = uv + vec2(0.0, float(i) * 0.03); float qy = fract(q.y * 2.0);
    float qs = smoothstep(0.02, 0.0, min(qy, 1.0 - qy) * 2.0); float qr = smoothstep(0.72, 0.79, fbm(q, vec2(10.0), 5, 6.0));
    wp = max(wp, max(qs * 0.7, qr) * (1.0 - float(i) / 5.0));
  }
  float weep = wp * smoothstep(0.4, 0.75, streak);
  float salt = smoothstep(0.6, 0.85, fbm(uv, vec2(3.0, 9.0), 4, 9.0));
  vec3 nt = vec3(0.0); float ta = 0.82 * (0.88 + 0.2 * (big - 0.5) + 0.14 * (mid - 0.5) + 0.08 * (roller - 0.5));
  OV(vec3(0.6), salt * 0.025 * (0.5 + roller));
  OV(L(0.45, 0.27, 0.14), weep * 0.7);
  OV(mix(L(0.25, 0.16, 0.11), L(0.5, 0.31, 0.17), pit), rust);
  float h = 0.5 + (roller - 0.5) * 0.05 + (fine - 0.5) * 0.03 + bead * 0.35 * ripple + (dish - 0.5) * 0.1 - rust * 0.08 * (1.0 - pit);
  float r = 0.5 + (mid - 0.5) * 0.15 + salt * 0.2; r = mix(r, 0.9, rust); r = mix(r, 0.7, weep * 0.5);
  emit(nt, ta, h, 1.0 - rust * 0.2 - smoothstep(0.03, 0.012, dseam) * (1.0 - bead) * 0.3, r, rust * 0.1);
}`;
cn.galv = `
void surf(vec2 uv){
  vec2 wu = uv + (vec2(fbm(uv, vec2(8.0), 2, 1.0), fbm(uv, vec2(8.0), 2, 2.0)) - 0.5) * 0.03;
  vec4 a = vor(wu * 22.0, vec2(22.0), 3.0); vec4 b = vor(wu * 50.0 + 1.5, vec2(50.0), 4.0);
  float sp = mix(a.w, b.w, 0.35);
  float edge = smoothstep(0.0, 0.08, a.y - a.x);
  float big = fbm(uv, vec2(2.0), 4, 5.0), fine = fbm(uv, vec2(200.0), 2, 6.0), mid = fbm(uv, vec2(20.0), 4, 7.0);
  vec3 col = vec3(0.56, 0.58, 0.6) * (0.72 + 0.4 * sp) * (0.92 + 0.16 * big);
  float wr = smoothstep(0.55, 0.85, fbm(uv, vec2(6.0), 5, 8.0)) * (0.4 + 0.6 * fbm(uv, vec2(90.0), 3, 10.0));
  col = mix(col, L(0.74, 0.74, 0.72), wr * 0.4);
  float rs = rustMask(uv, vec2(9.0), 0.8, 9.0);
  col = mix(col, L(0.42, 0.27, 0.16) * (0.7 + 0.6 * fine), rs);
  float r = 0.3 + 0.28 * sp + (mid - 0.5) * 0.15 + wr * 0.3; r = mix(r, 0.9, rs);
  float h = 0.5 + (sp - 0.5) * 0.08 * edge + (fine - 0.5) * 0.04 + wr * 0.05 * fine - (1.0 - edge) * 0.03;
  emit(col, 1.0, h, 1.0, r, 1.0 - wr * 0.45 - rs * 0.9);
}`;
cn.metal = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(2.0), 5, 1.0), mid = fbm(uv, vec2(18.0), 4, 2.0), fine = fbm(uv, vec2(240.0), 2, 3.0);
  float smudge = fbm(uv, vec2(5.0, 7.0), 5, 4.0);
  float s1 = scr(uv, 9.0, 5.0, 0.006, 0.2, 6.3, 0.6), s2 = scr(uv, 30.0, 6.0, 0.012, 1.0, 6.3, 0.5), s3 = scr(uv, 70.0, 7.0, 0.03, 2.0, 6.3, 0.4);
  float sc = sat(max(s1, max(s2 * 0.8, s3 * 0.5)));
  float rust = rustMask(uv, vec2(12.0), 0.74, 8.0) * uP.x;
  float scale_ = smoothstep(0.4, 0.7, fbm(uv, vec2(7.0), 4, 10.0));
  vec3 nt = vec3(0.0); float ta = 0.95 * (0.85 + 0.2 * (big - 0.5) + 0.16 * (mid - 0.5)) * (1.0 - scale_ * 0.18);
  OV(vec3(0.55, 0.56, 0.58), sc * 0.3);
  OV(mix(L(0.27, 0.17, 0.12), L(0.5, 0.31, 0.17), fbm(uv, vec2(90.0), 3, 11.0)), rust);
  float r = 0.42 + (smudge - 0.5) * 0.3 + (mid - 0.5) * 0.1 - sc * 0.15 + scale_ * 0.08; r = mix(r, 0.9, rust);
  float h = 0.5 + (fine - 0.5) * 0.04 + (mid - 0.5) * 0.04 - sc * 0.12 + rust * 0.08 * fine;
  emit(nt, ta, h, 1.0 - rust * 0.2, r, 1.0 - rust * 0.85);
}`;
cn.brushed = `
void surf(vec2 uv){
  float l1 = fbm(uv, vec2(2.0, 300.0), 3, 1.0), l2 = fbm(uv, vec2(6.0, 120.0), 3, 2.0), l3 = fbm(uv, vec2(1.0, 500.0), 2, 12.0);
  float big = fbm(uv, vec2(3.0), 4, 3.0), smudge = fbm(uv, vec2(6.0), 5, 4.0);
  float sc = scr(uv, 12.0, 5.0, 0.008, 0.6, 6.3, 0.4);
  float tar = smoothstep(0.45, 0.9, fbm(uv, vec2(5.0), 5, 6.0));
  vec3 nt = vec3(0.0); float ta = 0.95 * (0.82 + 0.16 * (l1 - 0.5) + 0.14 * (l2 - 0.5) + 0.1 * (big - 0.5)) * (1.0 - tar * 0.13);
  OV(vec3(0.7), sc * 0.2);
  float r = 0.3 + (l1 - 0.5) * 0.2 + (smudge - 0.5) * 0.2 + tar * 0.18 - sc * 0.08;
  float h = 0.5 + (l1 - 0.5) * 0.2 + (l3 - 0.5) * 0.2 + (l2 - 0.5) * 0.1 - sc * 0.2;
  emit(nt, ta, h, 1.0, r, 1.0);
}`;
cn.rust = `
void surf(vec2 uv){
  vec2 wu = uv + (vec2(fbm(uv, vec2(5.0), 3, 1.0), fbm(uv, vec2(5.0), 3, 2.0)) - 0.5) * 0.08;
  float n = fbm(wu, vec2(6.0), 7, 3.0);
  float fl = fbm(wu, vec2(11.0), 6, 4.0);
  float tf = fract(fl * 4.0); float layer = floor(fl * 4.0) / 4.0 + smoothstep(0.0, 0.45, tf) * 0.25;
  float flakeEdge = smoothstep(0.1, 0.0, tf) * smoothstep(0.4, 0.6, fbm(uv, vec2(9.0), 3, 14.0));
  vec4 pv = vor(uv * 70.0, vec2(70.0), 5.0); float pit = step(pv.z, 0.5) * smoothstep(0.35 * pv.w + 0.05, 0.03, pv.x);
  vec4 pv2 = vor(uv * 190.0, vec2(190.0), 15.0); float speck = smoothstep(0.35, 0.1, pv2.x) * step(pv2.z, 0.4);
  float grain = fbm(uv, vec2(220.0), 3, 6.0);
  float scaleI = smoothstep(0.75, 0.8, fbm(wu, vec2(4.0), 5, 7.0) + (grain - 0.5) * 0.1);
  float h = 0.25 + layer * 0.4 + (n - 0.5) * 0.3 + (grain - 0.5) * 0.14 - pit * 0.2 + speck * 0.04;
  h = mix(h, 0.8 + (grain - 0.5) * 0.04, scaleI);
  float t = sat(layer * 0.5 + n * 0.55 + (grain - 0.5) * 0.35);
  vec3 c = mix(L(0.26, 0.17, 0.13), L(0.4, 0.25, 0.16), smoothstep(0.25, 0.6, t));
  float bloom = smoothstep(0.55, 0.85, fbm(uv, vec2(7.0), 5, 8.0));
  c = mix(c, L(0.55, 0.34, 0.17), bloom * (0.35 + 0.65 * smoothstep(0.4, 0.7, t)));
  c = mix(c, L(0.62, 0.45, 0.25), smoothstep(0.7, 0.95, fbm(uv, vec2(34.0), 4, 18.0)) * 0.4);
  c = mix(c, L(0.2, 0.14, 0.12), sat(flakeEdge * 0.6 + pit * 0.7));
  c *= (0.8 + 0.4 * grain) * (0.9 + 0.2 * speck);
  float streak = fbm(uv, vec2(60.0, 2.0), 3, 9.0); c = mix(c, L(0.5, 0.31, 0.17), smoothstep(0.55, 0.8, streak) * 0.2);
  c = mix(c, L(0.3, 0.3, 0.33) * (0.8 + 0.4 * grain), scaleI);
  float r = 0.9 + (grain - 0.5) * 0.15 - bloom * 0.06; r = mix(r, 0.55, scaleI);
  emit(c, 1.0, h, 1.0 - pit * 0.4 - flakeEdge * 0.25, r, scaleI * 0.35);
}`;
cn.diamond = `
void surf(vec2 uv){
  vec2 p = uv * 12.0; vec2 i = floor(p); vec2 q = fract(p) - 0.5; float par = mod(i.x + i.y, 2.0);
  vec2 d = (par < 0.5 ? vec2(q.x + q.y, q.x - q.y) : vec2(q.x - q.y, q.x + q.y)) * 0.7071;
  float e = length(d * vec2(1.0 / 0.46, 1.0 / 0.13));
  float loz = smoothstep(1.0, 0.55, e), top = smoothstep(0.75, 0.4, e);
  float big = fbm(uv, vec2(2.0), 4, 1.0), mid = fbm(uv, vec2(16.0), 4, 2.0), fine = fbm(uv, vec2(200.0), 2, 3.0);
  float wear = smoothstep(0.3, 0.7, big);
  float grime = (1.0 - loz) * smoothstep(0.3, 0.65, fbm(uv, vec2(8.0), 4, 4.0));
  float sc = scr(uv, 20.0, 5.0, 0.02, 0.0, 6.3, 0.5);
  vec3 col = vec3(0.42, 0.43, 0.45) * (0.85 + 0.3 * (mid - 0.5));
  col = mix(col, vec3(0.68, 0.69, 0.7), top * (0.4 + 0.6 * wear));
  col = mix(col, L(0.22, 0.19, 0.16), grime * 0.8);
  float rust = smoothstep(0.7, 0.86, fbm(uv, vec2(10.0), 5, 6.0) + (fine - 0.5) * 0.12) * (1.0 - top) * (0.6 + 0.4 * fine); col = mix(col, L(0.42, 0.27, 0.16) * (0.7 + 0.6 * fine), rust);
  float r = 0.5 + (mid - 0.5) * 0.15; r = mix(r, 0.22, top * (0.4 + 0.6 * wear)); r = mix(r, 0.85, grime); r = mix(r, 0.9, rust); r -= sc * 0.1;
  float h = 0.2 + loz * 0.7 + (fine - 0.5) * 0.03 - sc * 0.03 * top;
  emit(col, 1.0, h, mix(1.0, 0.6, smoothstep(1.5, 1.0, e) * (1.0 - loz)), r, 1.0 - grime * 0.8 - rust * 0.9);
}`;
cn.corrugated = `
void surf(vec2 uv){
  float w = uv.x * 10.0; float cz = 0.5 + 0.5 * cos(w * TAU);
  float big = fbm(uv, vec2(2.0), 4, 1.0), fine = fbm(uv, vec2(160.0, 480.0), 2, 3.0);
  float streak = fbm(uv, vec2(40.0, 1.0), 3, 6.0), streak2 = fbm(uv, vec2(10.0, 1.0), 3, 16.0);
  float lapV = smoothstep(0.004, 0.0015, abs(uv.y - 0.012) * 2.286);
  float lapZone = smoothstep(0.32, 0.0, (uv.y - 0.012) * 2.286) * step(0.012, uv.y);       // drip end of the upper sheet
  float fi = floor(w + 0.5); float onC = step(mod(fi, 5.0), 0.5);
  float fd = length(vec2((w - fi) / 10.0 * 0.762, (uv.y - 0.5) * 2.286));
  float fast = onC * smoothstep(0.008, 0.006, fd), washer = onC * smoothstep(0.014, 0.011, fd) * (1.0 - fast);
  float rg = fbm(uv, vec2(90.0, 270.0), 3, 15.0);
  float which = smoothstep(0.45, 0.7, fbm(uv, vec2(3.0, 1.0), 3, 5.0));
  float rust = smoothstep(0.5, 0.95, lapZone * which * (0.55 + 0.9 * streak) + (rg - 0.5) * 0.22) * (0.5 + 0.5 * rg);
  vec3 col = vec3(0.43, 0.47, 0.52) * (0.9 + 0.2 * (big - 0.5)) * (0.95 + 0.1 * (streak2 - 0.5));
  col = mix(col, vec3(0.6, 0.62, 0.64), smoothstep(0.6, 0.9, streak) * 0.12);
  float dirtV = (1.0 - cz) * smoothstep(0.4, 0.75, fbm(uv, vec2(3.0, 2.0), 4, 7.0)) * 0.5;
  col = mix(col, L(0.25, 0.24, 0.22), dirtV * 0.6);
  col = mix(col, mix(L(0.24, 0.16, 0.12), L(0.42, 0.28, 0.17), rg), rust);
  col = mix(col, vec3(0.5, 0.52, 0.54), fast); col *= 1.0 - washer * 0.4;
  col *= 1.0 - lapV * 0.5;
  float h = cz * 0.9 + (fine - 0.5) * 0.008 + fast * 0.05 - lapV * 0.03;
  float r = 0.5 + (streak2 - 0.5) * 0.14 + (big - 0.5) * 0.12; r = mix(r, 0.8, dirtV); r = mix(r, 0.92, rust);
  emit(col, 1.0, h, mix(0.72, 1.0, smoothstep(0.0, 0.6, cz)) * (1.0 - lapV * 0.4), r, 0.72 * (1.0 - rust * 0.9) * (1.0 - dirtV * 0.6));
}`;
cn.chainlink = `
void surf(vec2 uv){
  float n = 7.0; float a = (uv.x + uv.y) * n, b = (uv.x - uv.y) * n;
  float da = abs(fract(a) - 0.5), db = abs(fract(b) - 0.5);
  float rw = 0.044;
  float over = mod(floor(a) + floor(b), 2.0) < 0.5 ? 1.0 : -1.0;
  float pa = sqrt(max(0.0, 1.0 - (da / rw) * (da / rw))), pb = sqrt(max(0.0, 1.0 - (db / rw) * (db / rw)));
  float za = over * cos((fract(b) - 0.5) * 3.14159), zb = -over * cos((fract(a) - 0.5) * 3.14159);
  float ha = da < rw ? 0.45 + 0.2 * za + 0.3 * pa : 0.0, hb = db < rw ? 0.45 + 0.2 * zb + 0.3 * pb : 0.0;
  float px = uTexel * n * 1.41421;
  float alpha = max(smoothstep(rw + px * 0.5, rw - px * 0.5, da), smoothstep(rw + px * 0.5, rw - px * 0.5, db));
  float fine = fbm(uv, vec2(120.0), 3, 1.0);
  vec3 col = vec3(0.6, 0.62, 0.64) * (0.8 + 0.3 * fine);
  float rust = smoothstep(0.62, 0.75, fbm(uv, vec2(9.0), 4, 3.0)); col = mix(col, L(0.42, 0.26, 0.15), rust * 0.8);
  emit(col, alpha, max(ha, hb), 1.0, mix(0.4 + 0.2 * fine, 0.9, rust), 1.0 - rust * 0.9);
}`;
cn.gunmetal = `
void surf(vec2 uv){
  float fine = fbm(uv, vec2(160.0), 3, 1.0), mid = fbm(uv, vec2(12.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  vec4 g = vor(uv * 200.0, vec2(200.0), 4.0);
  float wear = smoothstep(0.66, 0.92, fbm(uv, vec2(4.0), 5, 5.0) + (fine - 0.5) * 0.1) * uP.x;
  float s1 = scr(uv, 8.0, 6.0, 0.005, 0.3, 6.3, 0.3), s2 = scr(uv, 24.0, 7.0, 0.011, 1.2, 6.3, 0.32), s3 = scr(uv, 60.0, 8.0, 0.03, 0.0, 6.3, 0.3);
  float sc = sat(max(s1 * uP.x, max(s2 * 0.8, s3 * 0.6)));
  float bright = sat(wear * 0.22 + sc * (0.3 + 0.4 * uP.x));
  float oil = smoothstep(0.4, 0.75, fbm(uv, vec2(3.0, 5.0), 4, 9.0));
  vec3 nt = vec3(0.0); float ta = 0.9 * (0.8 + 0.25 * (mid - 0.5) + 0.2 * (g.w - 0.5) + 0.15 * (big - 0.5));
  OV(vec3(0.42, 0.42, 0.44), bright * 0.6);
  float r = 0.58 + (g.w - 0.5) * 0.12 + (mid - 0.5) * 0.1 - oil * 0.14 - wear * 0.14; r = mix(r, 0.3, bright * 0.8);
  float h = 0.5 + (g.x - 0.5) * 0.12 + (fine - 0.5) * 0.1 - sc * 0.25 - wear * 0.05;
  emit(nt, ta, h, 1.0 - sc * 0.1, r, mix(0.75, 1.0, bright));
}`;
cn.polymer = `
void surf(vec2 uv){
  vec4 g = vor(uv * 40.0, vec2(40.0), 1.0); vec4 g2 = vor(uv * 90.0 + 0.5, vec2(90.0), 2.0);
  float fine = fbm(uv, vec2(120.0), 2, 3.0), big = fbm(uv, vec2(3.0), 4, 4.0);
  float stip = smoothstep(0.6, 0.1, g.x) * (0.5 + 0.5 * g.w) * 0.7 + smoothstep(0.6, 0.1, g2.x) * 0.3;
  float scuff = smoothstep(0.62, 0.8, fbm(uv, vec2(4.0), 5, 5.0));
  float sc = scr(uv, 10.0, 6.0, 0.01, 0.5, 6.3, 0.4);
  vec3 nt = vec3(0.0); float ta = 0.92 * (0.9 + 0.12 * (big - 0.5) + 0.08 * (fine - 0.5));
  OV(vec3(0.45), sc * 0.25 + scuff * 0.06);
  float h = 0.3 + stip * 0.6 * (1.0 - scuff * 0.6) + (fine - 0.5) * 0.05 - sc * 0.2;
  float r = 0.62 + (stip - 0.5) * 0.1 + (big - 0.5) * 0.1 - scuff * 0.22 + sc * 0.1;
  emit(nt, ta, h, 0.8 + 0.2 * stip, r, 0.0);
}`;
cn.carbon = `
void surf(vec2 uv){
  vec2 p = uv * 12.0; vec2 i = floor(p), q = fract(p);
  float warpTop = step(mod(i.x - i.y + 400.0, 4.0), 1.5);
  float prof = warpTop > 0.5 ? sin(q.x * 3.14159) : sin(q.y * 3.14159);
  float fib = warpTop > 0.5 ? fbm(uv, vec2(240.0, 12.0), 2, 1.0) : fbm(uv, vec2(12.0, 240.0), 2, 5.0);
  float h = 0.35 + 0.5 * pow(prof, 0.6) + (fib - 0.5) * 0.12;
  vec3 col = vec3(0.035, 0.036, 0.04) * (0.7 + 0.6 * fib) * (warpTop > 0.5 ? 1.0 : 0.8);
  float big = fbm(uv, vec2(2.0), 3, 2.0);
  emit(col, 1.0, h, 0.6 + 0.4 * prof, 0.32 + (fib - 0.5) * 0.2 + (big - 0.5) * 0.1, 0.0);
}`;
cn.fabric = `
void surf(vec2 uv){
  float f = 36.0; vec2 p = uv * f; vec2 i = floor(p), q = fract(p);
  float top = mod(i.x + i.y, 2.0);
  float pw = sin(q.x * 3.14159), pf = sin(q.y * 3.14159);
  float h = top > 0.5 ? pw * (0.6 + 0.4 * pf) : pf * (0.6 + 0.4 * pw) * 0.85;
  float fz = fbm(uv, vec2(150.0), 3, 1.0), big = fbm(uv, vec2(2.0), 4, 2.0);
  float thr = h3(vec2(top > 0.5 ? i.x : i.y, top), vec2(f), 3.0).x;
  float ta = 0.9 * (0.55 + 0.45 * h) * (0.85 + 0.2 * (thr - 0.5) + 0.2 * (fz - 0.5) + 0.2 * (big - 0.5));
  emit(vec3(0.0), ta, 0.2 + h * 0.7 + (fz - 0.5) * 0.15, 0.5 + 0.5 * h, 0.92, 0.0);
}`;
cn.armor = `
void surf(vec2 uv){
  float chip, stain, run; paintDmg(uv, 0.5, chip, stain, run);
  float fine = fbm(uv, vec2(200.0), 2, 1.0), mid = fbm(uv, vec2(14.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float grime = smoothstep(0.45, 0.8, fbm(uv, vec2(3.0, 4.0), 5, 4.0)); float sc = scr(uv, 14.0, 5.0, 0.008, 0.4, 6.3, 0.5);
  float sub = smoothstep(0.5, 0.75, chip), prim = smoothstep(0.15, 0.4, chip) * (1.0 - sub);
  vec3 nt = vec3(0.0); float ta = 0.85 * (0.92 + 0.14 * (mid - 0.5) + 0.1 * (big - 0.5));
  OV(L(0.2, 0.18, 0.15), grime * 0.07 * (0.5 + fine));
  OV(vec3(0.55), sc * 0.3);
  OV(L(0.5, 0.5, 0.47), prim);
  float wv = fbm(uv, vec2(160.0, 8.0), 2, 6.0);
  OV(L(0.4, 0.38, 0.33) * (0.6 + 0.8 * wv), sub);
  float h = 0.6 + (fine - 0.5) * 0.04 + (mid - 0.5) * 0.03 - prim * 0.1 - sub * 0.25 - sc * 0.08;
  float r = 0.36 + (mid - 0.5) * 0.1 + grime * 0.1 + sc * 0.15; r = mix(r, 0.6, prim); r = mix(r, 0.75, sub);
  emit(nt, ta, h, 1.0 - sub * 0.2, r, 0.0);
}`;
cn.wood = `
void surf(vec2 uv){
  vec4 kv = vor(uv * vec2(2.0, 4.0), vec2(2.0, 4.0), 1.0); float isK = step(kv.z, 0.3);
  float knot = isK * smoothstep(0.2, 0.0, length((kv.x) * vec2(1.0))), core = isK * smoothstep(0.05, 0.03, kv.x);
  float wob = fbm(uv, vec2(1.0, 3.0), 3, 2.0);
  float ring = fract(uv.y * 44.0 + (wob - 0.5) * 2.4 + knot * knot * 4.0 + (fbm(uv, vec2(4.0, 30.0), 2, 12.0) - 0.5) * 0.35);
  float late = smoothstep(0.5, 0.92, ring) * (1.0 - smoothstep(0.92, 1.0, ring));
  float fib = fbm(uv, vec2(3.0, 260.0), 3, 3.0), fib2 = fbm(uv, vec2(8.0, 90.0), 3, 4.0);
  float saw = 0.5 + 0.5 * sin((uv.x + 0.02 * sin(uv.y * TAU * 2.0)) * TAU * 240.0);
  float sawK = smoothstep(0.35, 0.7, fbm(uv, vec2(3.0), 3, 5.0));
  float grey = smoothstep(0.2, 0.68, fbm(uv, vec2(2.0, 3.0), 5, 6.0));
  float crack = smoothstep(0.84, 0.87, fbm(uv, vec2(2.0, 110.0), 3, 7.0)) * smoothstep(0.45, 0.65, fbm(uv, vec2(5.0, 3.0), 3, 8.0));
  vec3 early = L(0.58, 0.49, 0.38), lateC = L(0.36, 0.28, 0.2);
  float bigv = fbm(uv, vec2(1.0, 2.0), 3, 21.0);
  vec3 col = mix(early, lateC, late * 0.9) * (0.85 + 0.6 * (fib - 0.5) + 0.4 * (fib2 - 0.5)) * (0.78 + 0.44 * bigv);
  col = mix(col, lateC * 0.8, knot * 0.5); col = mix(col, L(0.28, 0.17, 0.09), core);
  col = mix(col, L(0.47, 0.465, 0.45) * (0.7 + 0.6 * fib) * (1.0 - late * 0.3), grey * 0.82);
  float dirt = smoothstep(0.55, 0.85, fbm(uv, vec2(4.0), 5, 9.0)); col *= 1.0 - dirt * 0.35;
  col *= 1.0 - crack * 0.55;
  float h = 0.5 + (fib - 0.5) * 0.4 + (late - 0.5) * 0.2 - (saw - 0.5) * 0.12 * sawK + (fib2 - 0.5) * 0.15 - crack * 0.3 + core * 0.05;
  emit(col, 1.0, h, 1.0 - crack * 0.5, 0.82 + (fib - 0.5) * 0.15 + grey * 0.08 - core * 0.15, 0.0);
}`;
cn.plastic = `
void surf(vec2 uv){
  float fine = fbm(uv, vec2(220.0), 3, 1.0), mid = fbm(uv, vec2(14.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float scuff = smoothstep(0.55, 0.75, fbm(uv, vec2(5.0, 8.0), 5, 4.0));
  float s1 = scr(uv, 7.0, 5.0, 0.005, 0.2, 6.3, 0.35), s2 = scr(uv, 22.0, 6.0, 0.012, 1.0, 6.3, 0.3), s3 = scr(uv, 50.0, 7.0, 0.03, 2.0, 6.3, 0.25);
  float sc = sat(max(s1, max(s2 * 0.8, s3 * 0.5)));
  float dirt = smoothstep(0.5, 0.85, fbm(uv, vec2(3.0), 5, 8.0));
  vec3 nt = vec3(0.0); float ta = 0.9 * (0.92 + 0.1 * (mid - 0.5) + 0.1 * (big - 0.5));
  OV(vec3(0.6), sc * 0.22 + scuff * 0.03 * fine);
  OV(L(0.25, 0.22, 0.18), dirt * 0.4);
  float h = 0.5 + (fine - 0.5) * 0.12 + (mid - 0.5) * 0.04 - sc * 0.25;
  emit(nt, ta, h, 1.0, 0.42 + (fine - 0.5) * 0.08 + scuff * 0.2 + sc * 0.2 + dirt * 0.2, 0.0);
}`;
cn.tarp = `
void surf(vec2 uv){
  vec2 wu = uv + (vec2(fbm(uv, vec2(2.0), 3, 1.0), fbm(uv, vec2(2.0), 3, 2.0)) - 0.5) * 0.12;
  float f1 = 1.0 - abs(gn(wu * vec2(2.0, 7.0), vec2(2.0, 7.0), 3.0)) * 2.4;        // long drape folds
  float f2 = 1.0 - abs(gn(wu * vec2(5.0, 13.0) + 2.0, vec2(5.0, 13.0), 4.0)) * 2.4; // finer wrinkles
  f1 = smoothstep(0.0, 1.0, sat(f1)); f2 = smoothstep(0.2, 1.0, sat(f2));
  float bill = fbm(wu, vec2(2.0, 3.0), 3, 5.0);
  float scrim = max(smoothstep(0.42, 0.5, abs(fract(uv.x * 200.0) - 0.5)), smoothstep(0.42, 0.5, abs(fract(uv.y * 200.0) - 0.5)));
  float fine = fbm(uv, vec2(240.0), 2, 6.0), mid = fbm(uv, vec2(14.0), 4, 7.0);
  float h = 0.25 + bill * 0.35 + f1 * 0.22 + f2 * 0.07 + scrim * 0.02 + (fine - 0.5) * 0.012;
  float dirt = smoothstep(0.5, 0.85, fbm(uv, vec2(4.0), 5, 8.0) + (0.5 - f1) * 0.08);
  vec3 nt = vec3(0.0); float ta = 0.9 * (0.88 + 0.14 * (mid - 0.5)) * (1.0 - scrim * 0.06);
  OV(vec3(0.5), smoothstep(0.85, 1.0, f1) * 0.03);
  OV(L(0.3, 0.27, 0.22), dirt * 0.3);
  emit(nt, ta, h, 0.9 + 0.1 * smoothstep(0.1, 0.7, f1), 0.48 + (mid - 0.5) * 0.15 + dirt * 0.25, 0.0);
}`;
cn.cardboard = `
void surf(vec2 uv){
  float fl = 0.5 + 0.5 * cos(uv.y * TAU * 140.0);
  float fib = fbm(uv, vec2(40.0, 160.0), 3, 1.0), fine = fbm(uv, vec2(250.0), 2, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float sn = fbm(uv, vec2(3.0), 5, 4.0); float damp = smoothstep(0.62, 0.72, sn); float tide = smoothstep(0.61, 0.64, sn) * (1.0 - smoothstep(0.64, 0.7, sn));
  float crease = smoothstep(0.012, 0.004, abs(fbm(uv, vec2(2.0), 2, 5.0) - 0.5)) * smoothstep(0.5, 0.7, fbm(uv, vec2(3.0), 2, 6.0));
  vec3 col = L(0.66, 0.52, 0.36) * (0.85 + 0.2 * (fib - 0.5) + 0.12 * (fine - 0.5) + 0.2 * (big - 0.5)) * (0.97 + 0.06 * fl);
  col *= (1.0 - damp * 0.3) * (1.0 - tide * 0.18); col = mix(col, col * 1.25, crease * 0.5);
  col *= 1.0 - smoothstep(0.8, 0.9, fbm(uv, vec2(120.0), 2, 7.0)) * 0.2;
  float h = 0.5 + (fl - 0.5) * 0.12 + (fib - 0.5) * 0.15 + (fine - 0.5) * 0.08 - crease * 0.3 + damp * 0.2 * (fbm(uv, vec2(20.0), 3, 8.0) - 0.5);
  emit(col, 1.0, h, 1.0 - crease * 0.3, 0.9 - damp * 0.2 + (fib - 0.5) * 0.1, 0.0);
}`;
cn.rope = `
void surf(vec2 uv){
  float a = (uv.x + uv.y) * 4.0; float prof = sin(fract(a) * 3.14159);
  float fib = fbm(uv, vec2(60.0), 3, 1.0);
  float yarn = 0.5 + 0.5 * sin((uv.x - uv.y) * 4.0 * TAU * 5.0 + 2.0 * sin(a * TAU));
  float h = pow(prof, 0.7) * 0.8 + yarn * 0.1 + (fib - 0.5) * 0.15;
  vec3 col = L(0.66, 0.6, 0.46) * (0.6 + 0.4 * prof) * (0.85 + 0.3 * (fib - 0.5)) * (0.92 + 0.16 * yarn);
  float dirt = smoothstep(0.4, 0.8, fbm(uv, vec2(3.0), 4, 2.0)); col = mix(col, L(0.25, 0.22, 0.18), dirt * 0.5 * (1.0 - prof * 0.5));
  emit(col, 1.0, h, 0.45 + 0.55 * prof, 0.95, 0.0);
}`;
cn.tire = `
void surf(vec2 uv){
  float sv = fract(uv.y + 0.5) - 0.5; float v = abs(sv) * 2.0; float u = uv.x;
  float zig = 0.03 * abs(fract(u * 10.0) - 0.5) * 2.0;
  float g1 = smoothstep(0.035, 0.02, abs(v - 0.36 - zig)), g0 = smoothstep(0.03, 0.018, abs(v - zig * 0.5));
  float lat = smoothstep(0.06, 0.03, abs(fract(u * 10.0 + v * 1.2 * sign(sv)) - 0.5)) * step(0.4, v) * step(v, 0.8);
  float sipe = smoothstep(0.012, 0.005, abs(fract(u * 20.0 + v * 0.8) - 0.5)) * step(0.05, v) * step(v, 0.33);
  float groove = sat(max(max(g0, g1), max(lat, sipe * 0.6)));
  float side = smoothstep(0.84, 0.9, v);
  float rib = (0.5 + 0.5 * cos(v * TAU * 14.0)) * side;
  float fine = fbm(uv, vec2(200.0, 120.0), 3, 1.0), mid = fbm(uv, vec2(10.0, 6.0), 4, 2.0);
  float h = (1.0 - groove) * (1.0 - side) * 0.8 + side * (0.35 + rib * 0.1) + (fine - 0.5) * 0.04;
  float dust = smoothstep(0.4, 0.75, fbm(uv, vec2(4.0, 3.0), 5, 3.0));
  vec3 col = vec3(0.022) * (0.8 + 0.5 * (mid - 0.5)); col = mix(col, L(0.22, 0.2, 0.17), dust * 0.25 + groove * (1.0 - side) * 0.2);
  emit(col, 1.0, h, 1.0 - groove * 0.5 * (1.0 - side), 0.85 + (fine - 0.5) * 0.1 - side * 0.1, 0.0);
}`;
cn.glass = `
void surf(vec2 uv){
  float d = uP.x;
  float big = fbm(uv, vec2(2.0), 5, 1.0), mid = fbm(uv, vec2(12.0), 4, 2.0), fine = fbm(uv, vec2(200.0), 2, 3.0);
  float dust = sat(smoothstep(0.75 - 0.45 * d, 0.95 - 0.3 * d, big * 0.7 + mid * 0.3) + fine * 0.15 * d);
  float st2 = fbm(uv, vec2(120.0, 3.0), 2, 5.0);
  float trail = smoothstep(0.62, 0.72, fbm(uv, vec2(50.0, 1.0), 2, 4.0)) * smoothstep(0.3, 0.6, fbm(uv, vec2(50.0, 2.0), 2, 6.0));
  vec4 dv = vor(uv * 60.0, vec2(60.0), 7.0); float drop = step(dv.z, 0.45) * smoothstep(0.32 * dv.w + 0.06, 0.0, dv.x);
  vec4 dv2 = vor(uv * 150.0, vec2(150.0), 8.0); float drop2 = step(dv2.z, 0.5) * smoothstep(0.3 * dv2.w + 0.05, 0.0, dv2.x);
  dust *= 1.0 - trail * 0.7;
  vec3 col = mix(L(0.5, 0.6, 0.62) * 0.25, L(0.5, 0.47, 0.4), dust);
  float alpha = mix(0.16, 0.55 + 0.35 * d, dust) + drop * 0.08 + (st2 - 0.5) * 0.05 * d;
  float h = 0.3 + drop * 0.5 + drop2 * 0.15 + trail * 0.06 * st2;
  float r = mix(0.03, 0.55, dust); r = mix(r, 0.03, sat(drop * 2.0));
  emit(col, alpha, h, 1.0, r, 0.0);
}`;
cn.water = `
void surf(vec2 uv){
  float a = fbm(uv, vec2(6.0, 10.0), 4, 1.0), b = fbm(uv + 0.3, vec2(20.0, 30.0), 3, 2.0);
  emit(L(0.1, 0.16, 0.18) * 0.5, 1.0, 0.5 + (a - 0.5) * 0.6 + (b - 0.5) * 0.2, 1.0, 0.06, 0.0);
}`;
var l_ = `
precision highp float;
uniform sampler2D tH; uniform vec2 uK; uniform float uTexel; in vec2 vUv; out vec4 o;
float H(vec2 uv){ vec4 t = texture(tH, uv); return t.r + t.g / 255.0; }
void main(){
  vec2 e = vec2(uTexel, 0.0);
  float l = H(vUv - e.xy), r = H(vUv + e.xy), d = H(vUv - e.yx), u = H(vUv + e.yx);
  float ld = H(vUv - e.xx), rd = H(vUv + vec2(e.x, -e.x)), lu = H(vUv + vec2(-e.x, e.x)), ru = H(vUv + e.xx);
  float gx = (r - l) * 0.5 + (ru + rd - lu - ld) * 0.25, gy = (u - d) * 0.5 + (ru + lu - rd - ld) * 0.25;
  vec3 n = normalize(vec3(-gx * uK.x, -gy * uK.y, 1.0));
  o = vec4(n * 0.5 + 0.5, 1.0);
}`,
  c_ = `
precision highp float;
uniform sampler2D tA; uniform float uSq; in vec2 vUv; out vec4 o;
void main(){ vec4 t = texture(tA, vUv); o = uSq > 0.5 ? vec4(t.rgb * t.rgb, t.a) : t; }`;
var u_ = '"Big Shoulders Display", "Barlow Condensed", "Arial Narrow", Impact, "Helvetica Neue", Arial, sans-serif',
  f_ = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif',
  sk = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace',
  i0 = {
    white: [226, 223, 213],
    black: [24, 24, 26],
    yellow: [222, 172, 30],
    red: [168, 36, 28],
    navy: [24, 38, 58],
    orange: [206, 100, 30],
  },
  un = (n, e = 1) => `rgba(${n[0]},${n[1]},${n[2]},${e})`,
  ok = new Set(["I", "1", " ", "-", ".", "/", ":", ",", "'", "!", "\xB7"]);
function rk(n) {
  let e = n >>> 0;
  return () => {
    ((e |= 0), (e = (e + 1831565813) | 0));
    let t = Math.imul(e ^ (e >>> 15), 1 | e);
    return ((t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t), ((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}
function ak(n) {
  let e = 2166136261;
  for (let t = 0; t < n.length; t++) ((e ^= n.charCodeAt(t)), (e = Math.imul(e, 16777619)));
  return e >>> 0;
}
function av(n, e) {
  let t = document.createElement("canvas");
  return ((t.width = n), (t.height = e), t);
}
function Da(n, e, t, i, s, o = 0.35, r = 9) {
  n.beginPath();
  for (let a = 0; a < r; a++) {
    let l = (a / r) * Math.PI * 2,
      c = i * (1 - o + s() * o * 2),
      u = e + Math.cos(l) * c,
      f = t + Math.sin(l) * c;
    a ? n.lineTo(u, f) : n.moveTo(u, f);
  }
  n.closePath();
}
function lo(n, e, t, i, s) {
  if (i <= 0) return;
  (n.save(), (n.globalCompositeOperation = "destination-out"));
  let o = Math.floor((i * e * t) / 700);
  for (let r = 0; r < o; r++) {
    let a = Math.pow(s(), 3) * t * 0.09 + 0.6;
    ((n.globalAlpha = 0.45 + s() * 0.55), Da(n, s() * e, s() * t, a, s, 0.5, 7), n.fill());
  }
  n.lineCap = "round";
  for (let r = 0; r < i * 16; r++) {
    let a = s() * e,
      l = s() * t,
      c = (s() - 0.5) * 0.7,
      u = (0.1 + s() * 0.5) * e;
    ((n.globalAlpha = 0.5 + s() * 0.5),
      (n.lineWidth = 0.5 + s() * s() * 3),
      n.beginPath(),
      n.moveTo(a, l),
      n.lineTo(a + Math.cos(c) * u, l + Math.sin(c) * u),
      n.stroke());
  }
  n.globalAlpha = 0.8;
  for (let r = 0; r < (i * e * t) / 60; r++) n.fillRect(s() * e, s() * t, 1 + s(), 1 + s());
  for (let r = 0; r < i * 6; r++) {
    let a = s() * e,
      l = s() * t,
      c = (0.1 + s() * 0.25) * t,
      u = n.createRadialGradient(a, l, 0, a, l, c);
    (u.addColorStop(0, "rgba(0,0,0," + (0.25 + s() * 0.4) + ")"),
      u.addColorStop(1, "rgba(0,0,0,0)"),
      (n.globalAlpha = 1),
      (n.fillStyle = u),
      n.fillRect(a - c, l - c, c * 2, c * 2));
  }
  n.restore();
}
function h_(n, e, t, i, s, o) {
  n.font = `${s} ${t}px ${i}`;
  let r = 0;
  for (let a of e) r += n.measureText(a).width + o;
  return r - o;
}
function zl(n, e, t, i, s, o, r = {}) {
  let a = r.font === "sans" ? f_ : r.font === "mono" ? sk : u_,
    l = r.weight || 700,
    c = r.spacing !== void 0 ? r.spacing : s * 0.06,
    u = r.font !== "sans" && r.font !== "mono" && r.bridges !== !1,
    f = h_(n, e, s, a, l, c),
    h = r.maxW && f > r.maxW ? r.maxW / f : r.fitW ? r.fitW / f : 1,
    p = av(Math.ceil(f * h) + 8, Math.ceil(s * 1.4)),
    d = p.getContext("2d");
  ((d.font = `${l} ${s}px ${a}`), (d.textBaseline = "alphabetic"), (d.fillStyle = o), d.scale(h, 1));
  let m = 4 / h,
    x = s * 1.08;
  for (let y of e) {
    let b = d.measureText(y).width;
    (d.fillText(y, m, x),
      u &&
        !ok.has(y) &&
        (d.save(),
        (d.globalCompositeOperation = "destination-out"),
        d.fillRect(m + b * 0.5 - s * 0.032, 0, s * 0.064, s * 1.4),
        d.restore()),
      (m += b + c));
  }
  let v = r.align === "center" ? t - (f * h) / 2 : r.align === "right" ? t - f * h : t;
  return (n.drawImage(p, v - 4, i - x), f * h);
}

