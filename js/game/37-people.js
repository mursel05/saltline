const SLPeople = (() => {
  const LOOKS = {
    Mara: { skin: 0xc68d6b, lips: 0xa04f48, hair: 0x2b1a12, brow: 0x24160f, iris: 0x4a6b3a, jaw: 0.36, long: true, stubble: 0 },
    Ilya: { skin: 0xd2a182, lips: 0xa0645a, hair: 0x4a3524, brow: 0x3b2a1d, iris: 0x4b6f8c, jaw: 0.24, long: false, stubble: 0.42 },
    Edda: { skin: 0xe0b496, lips: 0xa85f58, hair: 0x8a5a34, brow: 0x5c3b22, iris: 0x5d7d86, jaw: 0.31, long: true, stubble: 0 },
    Noor: { skin: 0xa9744f, lips: 0x8c4a40, hair: 0x15100e, brow: 0x120d0b, iris: 0x3d2a1c, jaw: 0.33, long: false, stubble: 0, jacket: 0x1d2a44 },
  };
  const HEAD = { x: 0.077, y: 0.116, z: 0.096 };
  const EYE = { x: 0.0305, y: 0.012, r: 0.0128 };
  const bump = (d, s) => Math.exp(-(d * d) / (2 * s * s));
  const ramp = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  function surface(look, ux, uy, uz) {
    const low = ramp(0, -1, uy);
    const front = ramp(0.15, 0.6, uz);
    let x = ux * HEAD.x * (1 - look.jaw * low);
    const y = uy * HEAD.y;
    let z = uz * HEAD.z * (uz > 0 ? 1 - 0.1 * low : 1 - 0.34 * low);
    const ax = Math.abs(x);
    const noseSpan = ramp(0.024, 0.004, y) * ramp(-0.036, -0.024, y);
    const noseRise = ramp(0.026, -0.022, y);
    z -= front * 0.011 * bump(ax - EYE.x, 0.013) * bump(y - EYE.y, 0.0105);
    z += front * 0.004 * bump(y - 0.034, 0.009) * bump(ax - 0.028, 0.022);
    z += front * 0.004 * bump(ax - 0.046, 0.014) * bump(y + 0.014, 0.014);
    z += front * (0.005 + 0.016 * noseRise) * noseSpan * bump(x, 0.0065 + 0.004 * noseRise);
    z += front * 0.006 * bump(ax - 0.011, 0.005) * bump(y + 0.025, 0.006);
    z += front * 0.0045 * bump(x, 0.018) * (bump(y + 0.047, 0.0045) + 1.1 * bump(y + 0.058, 0.0055));
    z -= front * 0.004 * bump(x, 0.02) * bump(y + 0.07, 0.006);
    z += front * 0.008 * bump(x, 0.02) * bump(y + 0.092, 0.013);
    x += Math.sign(x) * 0.002 * bump(y + 0.06, 0.02) * (1 - look.jaw);
    return { x, y, z, front };
  }

  function paintSkin(T, look) {
    const W = 640;
    const H = 400;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext("2d");
    const img = g.createImageData(W, H);
    const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
    const skin = rgb(look.skin);
    const lips = rgb(look.lips);
    const hair = rgb(look.hair);
    const flush = skin.map((v, i) => v + ([192, 80, 60][i] - v) * 0.3);
    const shade = skin.map((v) => v * 0.6);
    const dark = skin.map((v) => v * 0.32);
    const c = [0, 0, 0];
    const mix = (to, k) => {
      const t = Math.min(1, Math.max(0, k));
      for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * t;
    };
    for (let j = 0; j < H; j++) {
      const th = ((j + 0.5) / H) * Math.PI;
      const uy = Math.cos(th);
      const r = Math.sin(th);
      for (let i = 0; i < W; i++) {
        const phi = ((i + 0.5) / W) * Math.PI * 2;
        const uz = Math.sin(phi) * r;
        const { x, y, front } = surface(look, -Math.cos(phi) * r, uy, uz);
        const ax = Math.abs(x);
        for (let k = 0; k < 3; k++) c[k] = skin[k];
        if (front > 0) {
          mix(flush, front * 0.55 * (bump(ax - 0.043, 0.016) * bump(y + 0.02, 0.014) + 0.8 * bump(x, 0.012) * bump(y + 0.02, 0.009)));
          mix(shade, front * 0.5 * bump(ax - EYE.x, 0.017) * bump(y - EYE.y, 0.01));
        }
        look.stubble && mix(hair, look.stubble * ramp(-0.3, 0.15, uz) * Math.max(ramp(-0.026, -0.05, y), 0) * (0.75 + 0.25 * Math.sin(i * 12.9 + j * 78.2)));
        if (front > 0) {
          const line = -0.0525 + 0.0022 * (ax / 0.023) ** 2;
          const width = ramp(0.0255, 0.0215, ax);
          const thin = Math.sqrt(Math.max(0, 1 - (ax / 0.025) ** 2));
          const top = line + (0.0078 - 0.0022 * bump(x, 0.003)) * thin;
          const bottom = line - 0.0096 * thin;
          mix(lips, 0.9 * width * ramp(bottom - 0.0012, bottom + 0.001, y) * ramp(top + 0.0012, top - 0.001, y));
          mix(dark, 0.9 * width * bump(y - line, 0.0008));
          mix(dark, 0.75 * bump(ax - 0.0078, 0.0022) * bump(y + 0.0345, 0.0018));
        }
        const o = (j * W + i) * 4;
        for (let k = 0; k < 3; k++) img.data[o + k] = c[k];
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function coarse(T) {
    const fewer = (count) => Math.max(6, Math.round(count * 0.6));
    const Sphere = class extends T.SphereGeometry {
      constructor(radius, around, up, ...rest) {
        super(radius, fewer(around), fewer(up), ...rest);
      }
    };
    const Capsule = class extends T.CapsuleGeometry {
      constructor(radius, length, cap, around) {
        super(radius, length, 3, fewer(around));
      }
    };
    return Object.create(T, { SphereGeometry: { value: Sphere }, CapsuleGeometry: { value: Capsule } });
  }

  function sculpt(T, look) {
    const geo = new T.SphereGeometry(1, 96, 72);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const p = surface(look, pos.getX(i), pos.getY(i), pos.getZ(i));
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const maps = new Map();

  function skinMap(T, name, look) {
    maps.has(name) || maps.set(name, paintSkin(T, look));
    return maps.get(name);
  }

  function buildHead(T, name) {
    const look = LOOKS[name] || LOOKS.Ilya;
    const head = new T.Group();
    const std = (color, roughness, extra) => new T.MeshStandardMaterial({ color, roughness, ...extra });
    const add = (geo, mat, x = 0, y = 0, z = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = !0;
      head.add(m);
      return m;
    };
    const skin = std(look.skin, 0.62);
    const inner = std(new T.Color(look.skin).multiplyScalar(0.62), 0.8);
    const hair = std(look.hair, 0.8);
    const brow = std(look.brow, 0.9);
    const white = std(0xe9e4dc, 0.25);
    const iris = std(look.iris, 0.2);
    const pupil = std(0x070707, 0.1);
    const shell = std(0xf2d21a, 0.4);
    const band = std(0x1a1a18, 0.8);

    add(sculpt(T, look), std(0xffffff, 0.62, { map: skinMap(T, name, look) })).name = "face";
    add(new T.CylinderGeometry(0.047, 0.055, 0.12, 20), skin, 0, -0.125, -0.014);

    for (const s of [-1, 1]) {
      const eye = new T.Group();
      eye.name = "eye";
      eye.position.set(s * EYE.x, EYE.y, 0.0705);
      eye.rotation.y = s * 0.1;
      const part = (geo, mat) => {
        const m = new T.Mesh(geo, mat);
        eye.add(m);
        return m;
      };
      part(new T.SphereGeometry(EYE.r, 20, 14), white);
      const cap = (r, a, mat) => (part(new T.SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, a), mat).rotation.x = Math.PI / 2);
      cap(EYE.r * 1.015, 0.5, iris);
      cap(EYE.r * 1.03, 0.24, pupil);
      const upper = part(new T.SphereGeometry(EYE.r * 1.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin);
      upper.rotation.x = -0.3;
      const lower = part(new T.SphereGeometry(EYE.r * 1.07, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skin);
      lower.rotation.x = 0.42;
      const lash = part(new T.TorusGeometry(EYE.r * 1.11, 0.0009, 5, 18, Math.PI), brow);
      lash.rotation.x = Math.PI / 2 - 0.3;
      head.add(eye);

      const b = add(new T.CapsuleGeometry(0.0026, 0.021, 3, 8), brow, s * 0.031, 0.034, 0.0885);
      b.rotation.set(0, s * 0.32, Math.PI / 2 - s * 0.14);
      b.scale.set(1.25, 1, 0.8);

      const ear = add(new T.SphereGeometry(0.021, 14, 10), skin, s * 0.077, -0.002, -0.008);
      ear.scale.set(0.36, 1.2, 0.8);
      ear.rotation.y = s * 0.35;
      const hollow = add(new T.SphereGeometry(0.0125, 12, 8), inner, s * 0.0815, 0, -0.004);
      hollow.scale.set(0.34, 1.2, 0.7);
      hollow.rotation.y = s * 0.35;
    }

    const cut = add(new T.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, look.long ? 1.95 : 1.72), hair, 0, 0.006, -0.012);
    if (look.jacket) cut.scale.set(HEAD.x * 1.08, HEAD.y * 1.08, HEAD.z * 1.2);
    else cut.scale.set(HEAD.x * 1.05, HEAD.y * 1.03, HEAD.z * 1.02);
    cut.rotation.x = look.jacket ? -0.74 : -0.5;
    if (look.long) {
      const tail = add(new T.CapsuleGeometry(0.024, 0.1, 5, 12), hair, 0, -0.06, -0.108);
      tail.rotation.x = 0.16;
    }

    if (look.jacket) return head;

    const hat = new T.Group();
    hat.name = "hat";
    hat.position.set(0, 0.052, -0.006);
    hat.rotation.x = -0.07;
    const wear = (geo, mat, x, y, z) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = !0;
      hat.add(m);
      return m;
    };
    wear(new T.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), shell, 0, 0, 0).scale.set(0.094, 0.083, 0.114);
    wear(new T.CylinderGeometry(1, 1, 0.006, 36), shell, 0, 0.001, 0.008).scale.set(0.1, 1, 0.129);
    const ridge = wear(new T.TorusGeometry(1, 0.06, 6, 24, Math.PI), shell, 0, 0.001, 0);
    ridge.rotation.y = Math.PI / 2;
    ridge.scale.set(0.113, 0.083, 0.11);
    wear(new T.CylinderGeometry(1, 1, 0.012, 32), band, 0, -0.008, -0.002).scale.set(0.085, 1, 0.105);
    head.add(hat);
    return head;
  }

  function build(T, name, { far = false } = {}) {
    if (far) T = coarse(T);
    const look = LOOKS[name] || LOOKS.Ilya;
    const std = (color, roughness, extra) => new T.MeshStandardMaterial({ color, roughness, ...extra });
    const skin = std(look.skin, 0.65);
    const shirt = std(look.jacket || 0x33404f, 0.92);
    const trousers = std(0x262c35, 0.95);
    const vest = look.jacket ? shirt : std(0xff7a12, 0.6, { emissive: 0x401800, emissiveIntensity: 0.4 });
    const tape = std(0xd9dcd2, 0.35, { emissive: 0x3a3c38, emissiveIntensity: 0.6 });
    const boots = std(0x1b1712, 0.8);
    const belt = std(0x120f0c, 0.7);
    const put = (parent, geo, mat, x = 0, y = 0, z = 0, scale = null) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      scale && m.scale.set(...scale);
      m.castShadow = !0;
      parent.add(m);
      return m;
    };
    const turned = (points) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 28);
    const limb = (r, len) => new T.CapsuleGeometry(r, len, 5, 14);
    const DEPTH = 0.66;

    const g = new T.Group();
    const legs = [];
    for (const s of [-1, 1]) {
      const hip = new T.Group();
      hip.position.set(s * 0.095, 0.9, 0);
      put(hip, limb(0.078, 0.34), trousers, 0, -0.22, 0);
      const knee = new T.Group();
      knee.position.set(0, -0.45, 0);
      put(knee, limb(0.06, 0.28), trousers, 0, -0.17, -0.005);
      put(knee, limb(0.057, 0.09), boots, 0, -0.34, 0);
      put(knee, limb(0.05, 0.13), boots, 0, -0.4, 0.05, [1, 1, 0.9]).rotation.x = Math.PI / 2;
      hip.add(knee);
      hip.userData.knee = knee;
      legs.push(hip);
      g.add(hip);
    }

    const torso = new T.Group();
    torso.position.y = 0.92;
    const flat = [1, 1, DEPTH];
    put(torso, turned([[0.001, -0.1], [0.12, -0.085], [0.168, -0.02], [0.163, 0.06], [0.155, 0.12]]), trousers, 0, 0, 0, flat);
    put(torso, new T.CylinderGeometry(0.163, 0.166, 0.035, 28), belt, 0, 0.045, 0, flat);
    put(torso, turned([[0.158, 0.05], [0.16, 0.14], [0.182, 0.28], [0.196, 0.4], [0.19, 0.47], [0.155, 0.525], [0.09, 0.556], [0.06, 0.575]]), shirt, 0, 0, 0, flat);
    put(torso, turned([[0.172, 0.1], [0.175, 0.15], [0.194, 0.28], [0.207, 0.4], [0.198, 0.475], [0.155, 0.538], [0.1, 0.562]]), vest, 0, 0, 0, flat);
    look.jacket || put(torso, new T.CylinderGeometry(0.1895, 0.1815, 0.036, 28, 1, !0), tape, 0, 0.212, 0, flat);
    for (const s of look.jacket ? [] : [-1, 1]) {
      const strap = put(torso, new T.TorusGeometry(0.15, 0.016, 5, 20, Math.PI), tape, s * 0.105, 0.39, 0, [0.95, 1.04, 1.5]);
      strap.rotation.y = Math.PI / 2;
    }
    put(torso, new T.TorusGeometry(0.062, 0.014, 8, 22), shirt, 0, 0.572, -0.004, [1, 0.9, 1]).rotation.x = Math.PI / 2 + 0.12;

    const head = buildHead(T, name);
    head.position.set(0, 0.712, 0.012);
    head.scale.setScalar(1.1);
    torso.add(head);

    const arms = [];
    for (const s of [-1, 1]) {
      const shoulder = new T.Group();
      shoulder.position.set(s * 0.212, 0.475, 0);
      put(shoulder, new T.SphereGeometry(0.066, 18, 12), shirt, 0, 0, 0);
      put(shoulder, limb(0.051, 0.2), shirt, s * 0.012, -0.13, 0);
      const elbow = new T.Group();
      elbow.position.set(s * 0.014, -0.27, 0);
      elbow.rotation.x = -0.32;
      put(elbow, limb(0.043, 0.17), shirt, 0, -0.1, 0);
      put(elbow, new T.CylinderGeometry(0.029, 0.032, 0.05, 14), skin, 0, -0.215, 0);
      put(elbow, new T.SphereGeometry(0.04, 14, 10), skin, 0, -0.262, 0.004, [0.55, 1.05, 0.95]);
      for (let f = 0; f < 4; f++) put(elbow, limb(0.0095, 0.045), skin, 0, -0.315 + Math.abs(f - 1.4) * 0.004, 0.028 - f * 0.018).rotation.x = -0.12;
      put(elbow, limb(0.0105, 0.035), skin, 0, -0.268, 0.043).rotation.x = -0.6;
      shoulder.add(elbow);
      arms.push(shoulder);
      torso.add(shoulder);
    }
    g.add(torso);
    g.userData = { legs, arms, torso, head };
    return g;
  }

  return { build };
})();
