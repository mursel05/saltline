var SLBossModels = (() => {
  let n = null;
  let T = null;

  function bind(game) {
    n = game;
    T = n.THREE;
  }

  function mat(name, fallback, opts = {}) {
    try {
      const m = n.mats.get(name, { triplanar: !0, ...opts });
      if (m) return m;
    } catch {}
    return new T.MeshStandardMaterial({ color: fallback, metalness: 0.5, roughness: 0.5 });
  }

  function glow(hex, k) {
    try {
      const m = n.mats.emissive(hex, k);
      if (m) return m.clone();
    } catch {}
    return new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k) });
  }

  function mesh(geo, material, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = !0) {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = shadow;
    m.receiveShadow = !0;
    parent && parent.add(m);
    return m;
  }

  const box = (w, h, d, material, parent, x, y, z, rx, ry, rz) => mesh(new T.BoxGeometry(w, h, d), material, parent, x, y, z, rx, ry, rz);

  function cylX(r, len, material, parent, x, y, z, seg = 16) {
    return mesh(new T.CylinderGeometry(r, r, len, seg), material, parent, x, y, z, 0, 0, Math.PI / 2);
  }

  function cylZ(r0, r1, len, material, parent, x, y, z, seg = 16) {
    return mesh(new T.CylinderGeometry(r0, r1, len, seg), material, parent, x, y, z, Math.PI / 2, 0, 0);
  }

  function cylY(r0, r1, len, material, parent, x, y, z, seg = 16) {
    return mesh(new T.CylinderGeometry(r0, r1, len, seg), material, parent, x, y, z);
  }

  function prism(profile, width, material, parent, x = 0, y = 0, z = 0, bevel = 0.035) {
    const s = new T.Shape();
    profile.forEach(([pz, py], i) => (i ? s.lineTo(pz, py) : s.moveTo(pz, py)));
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, width - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 4 });
    geo.rotateY(-Math.PI / 2);
    geo.translate(width / 2 - bevel, 0, 0);
    return mesh(geo, material, parent, x, y, z);
  }

  function plate(outline, thickness, material, parent, y = 0) {
    const s = new T.Shape();
    outline.forEach(([px, pz], i) => (i ? s.lineTo(px, pz) : s.moveTo(px, pz)));
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: !0, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, y + thickness / 2, 0);
    return mesh(geo, material, parent);
  }

  function tube(points, r, material, parent) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], p[1], p[2])));
    return mesh(new T.TubeGeometry(curve, 20, r, 8, !1), material, parent);
  }

  function label(text, w, parent, x, y, z, ry, color = "black") {
    try {
      const l = n.mats.label(text, { color, font: "stencil", distress: 0.35 });
      if (!l || !l.material) return null;
      const h = w / (l.aspect || 4);
      const m = mesh(new T.PlaneGeometry(w, h), l.material, parent, x, y, z, 0, ry, 0, !1);
      return m;
    } catch {
      return null;
    }
  }

  function bolts(parent, material, x, y, zs) {
    for (const z of zs) {
      const b = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.04, 6), material);
      b.rotation.set(0, 0, Math.PI / 2);
      b.position.set(x, y, z);
      parent.add(b);
    }
  }

  function mastiff(g) {
    const orange = mat("armor_orange", 0xc1661a);
    const gun = mat("gunmetal", 0x2a2d31);
    const dark = mat("steel_dark", 0x3d4146);
    const stripes = mat("hazard_stripes", 0xd29a17);
    const rubber = mat("rubber", 0x101010);
    const bare = mat("steel_bare", 0xb4b8bb);
    const lamp = glow(0xfff1d0, 7);
    const parts = { legs: [], barrels: [] };

    const body = new T.Group();
    body.position.y = 1.5;
    g.add(body);
    parts.body = body;

    prism(
      [
        [-1.5, -0.45],
        [-1.5, 0.32],
        [-1.05, 0.58],
        [0.85, 0.58],
        [1.5, -0.05],
        [1.32, -0.45],
      ],
      1.7,
      dark,
      body,
    );
    for (const sx of [-1, 1]) {
      prism(
        [
          [-1.35, -0.42],
          [-1.35, 0.26],
          [-0.95, 0.46],
          [0.8, 0.46],
          [1.28, -0.02],
          [1.15, -0.42],
        ],
        0.14,
        orange,
        body,
        sx * 0.92,
      );
      for (let i = 0; i < 4; i++) box(0.05, 0.62, 0.05, gun, body, sx * 1.0, 0.0, -0.95 + i * 0.6);
      bolts(body, bare, sx * 1.0, 0.36, [-0.9, -0.3, 0.3, 0.8]);
      label("MASTIFF", 1.1, body, sx * 1.002, 0.02, 0.05, sx * (Math.PI / 2), "black");
      label("HM-01", 0.42, body, sx * 1.002, -0.26, -0.95, sx * (Math.PI / 2), "white");
    }
    box(1.55, 0.06, 2.0, gun, body, 0, 0.62, -0.15);
    for (let i = 0; i < 6; i++) box(1.6, 0.03, 0.06, bare, body, 0, 0.66, -1.0 + i * 0.32);
    const glacis = box(1.75, 0.1, 0.95, stripes, body, 0, 0.27, 1.2, -0.84);
    glacis.castShadow = !0;
    box(1.4, 0.32, 0.08, gun, body, 0, -0.22, 1.42);
    for (let i = 0; i < 5; i++) box(1.25, 0.03, 0.05, bare, body, 0, -0.32 + i * 0.05, 1.47);
    for (const sx of [-0.62, 0.62]) {
      box(0.26, 0.14, 0.08, gun, body, sx, 0.05, 1.5);
      box(0.2, 0.08, 0.02, lamp, body, sx, 0.05, 1.545);
    }
    const tail = glow(0xff1a10, 6);
    box(1.72, 0.5, 0.1, orange, body, 0, -0.1, -1.54);
    box(1.74, 0.12, 0.11, stripes, body, 0, 0.22, -1.545);
    for (let i = 0; i < 6; i++) box(0.9, 0.03, 0.04, gun, body, 0, -0.28 + i * 0.06, -1.6);
    for (const sx of [-0.68, 0.68]) {
      box(0.24, 0.1, 0.04, gun, body, sx, -0.02, -1.6);
      box(0.18, 0.06, 0.02, tail, body, sx, -0.02, -1.625);
    }
    label("KEEP CLEAR", 0.8, body, 0, -0.32, -1.62, Math.PI, "black");
    for (const sx of [-0.72, 0.72]) {
      cylY(0.1, 0.12, 0.7, gun, body, sx, 0.9, -0.95, 12);
      cylY(0.13, 0.13, 0.06, bare, body, sx, 1.24, -0.95, 12);
    }

    const cage = new T.Group();
    cage.position.set(0, 0.85, -1.15);
    body.add(cage);
    cylY(0.55, 0.6, 0.12, gun, cage, 0, -0.32, 0, 20);
    cylY(0.5, 0.5, 0.08, gun, cage, 0, 0.34, 0, 20);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      box(0.06, 0.62, 0.06, dark, cage, Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46);
    }
    const coreMat = glow(0xff7a1a, 7);
    parts.coreMat = coreMat;
    parts.core = mesh(new T.SphereGeometry(0.36, 20, 14), coreMat, cage, 0, 0, 0, 0, 0, 0, !1);
    mesh(new T.TorusGeometry(0.42, 0.03, 6, 24), coreMat, cage, 0, 0, 0, Math.PI / 2, 0, 0, !1);
    for (const sx of [-1, 1]) {
      tube(
        [
          [sx * 0.45, 0.6, -1.15],
          [sx * 0.75, 0.55, -0.9],
          [sx * 0.82, 0.25, -0.4],
          [sx * 0.86, 0.1, 0.2],
        ],
        0.05,
        rubber,
        body,
      );
    }

    const head = new T.Group();
    head.position.set(0, 0.45, 1.45);
    body.add(head);
    parts.head = head;
    prism(
      [
        [-0.5, -0.3],
        [-0.5, 0.3],
        [0.15, 0.38],
        [0.58, 0.14],
        [0.58, -0.22],
        [0.32, -0.34],
      ],
      1.15,
      orange,
      head,
    );
    box(1.2, 0.14, 0.12, gun, head, 0, 0.12, 0.56);
    const eyeMat = glow(0xff2a12, 9);
    parts.eyeMat = eyeMat;
    box(0.86, 0.045, 0.02, eyeMat, head, 0, 0.12, 0.625);
    for (const x of [-0.32, 0.32]) mesh(new T.SphereGeometry(0.055, 10, 8), eyeMat, head, x, 0.12, 0.63, 0, 0, 0, !1);
    box(0.5, 0.12, 0.4, gun, head, 0, 0.42, -0.15);
    cylY(0.02, 0.02, 0.7, bare, head, 0.38, 0.7, -0.3, 6);
    box(0.08, 0.05, 0.12, gun, head, 0.38, 1.04, -0.3);
    label("DANGER", 0.5, head, 0, -0.05, 0.6, 0, "black");
    for (const x of [-0.42, 0.42]) {
      const br = new T.Group();
      br.position.set(x, -0.12, 0.85);
      head.add(br);
      cylZ(0.085, 0.1, 1.3, gun, br, 0, 0, 0, 12);
      cylZ(0.13, 0.13, 0.42, dark, br, 0, 0, -0.38, 12);
      box(0.2, 0.12, 0.16, gun, br, 0, 0, 0.62);
      for (const s of [-1, 1]) box(0.03, 0.08, 0.1, dark, br, s * 0.11, 0, 0.62);
      tube(
        [
          [0, -0.12, -0.5],
          [x > 0 ? -0.1 : 0.1, -0.3, -0.75],
          [x > 0 ? -0.3 : 0.3, -0.25, -1.05],
        ],
        0.035,
        bare,
        br,
      );
      parts.barrels.push(br);
    }

    const pod = new T.Group();
    pod.position.set(0, 0.75, -0.25);
    body.add(pod);
    parts.pod = pod;
    box(1.15, 0.42, 0.85, gun, pod, 0, 0.1, 0);
    for (const sx of [-1, 1]) box(0.08, 0.5, 0.9, orange, pod, sx * 0.6, 0.12, 0);
    for (let i = 0; i < 6; i++) {
      const tx = -0.36 + (i % 3) * 0.36;
      const tz = -0.17 + Math.floor(i / 3) * 0.34;
      cylY(0.1, 0.1, 0.3, dark, pod, tx, 0.42, tz, 12);
      cylY(0.07, 0.07, 0.02, rubber, pod, tx, 0.58, tz, 10);
    }
    label("MORTAR", 0.5, pod, 0, 0.1, 0.43, 0, "white");

    for (const [sx, sz] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const hip = new T.Group();
      hip.position.set(sx * 1.08, 1.35, sz * 1.0);
      g.add(hip);
      cylX(0.22, 0.42, gun, hip, 0, 0, 0, 16);
      cylX(0.24, 0.06, bare, hip, sx * 0.22, 0, 0, 16);
      prism(
        [
          [-0.22, 0.05],
          [0.24, 0.05],
          [0.18, -0.72],
          [-0.16, -0.72],
        ],
        0.34,
        orange,
        hip,
      );
      cylY(0.04, 0.04, 0.62, bare, hip, 0, -0.38, sz * 0.27, 8);
      cylY(0.065, 0.065, 0.3, gun, hip, 0, -0.2, sz * 0.27, 8);
      const knee = new T.Group();
      knee.position.set(0, -0.78, 0);
      hip.add(knee);
      cylX(0.16, 0.38, gun, knee, 0, 0, 0, 14);
      box(0.28, 0.62, 0.3, dark, knee, 0, -0.32, 0);
      box(0.32, 0.46, 0.08, orange, knee, 0, -0.26, sz * 0.18);
      box(0.6, 0.12, 0.64, rubber, knee, 0, -0.66, 0.04);
      for (const tx of [-0.2, 0, 0.2]) box(0.12, 0.1, 0.22, gun, knee, tx, -0.66, 0.42);
      hip.userData = { knee, sz, phase: sx * sz > 0 ? 0 : Math.PI };
      parts.legs.push(hip);
    }

    g.traverse((o) => o.isMesh && (o.frustumCulled = !1));
    parts.zones = { weak: [0, 2.35, -1.15, 0.5], armor: [0, 1.95, 1.6, 0.66], body: [[0, 1.5, -1.3], [0, 1.5, 1.15], 0.95] };
    return parts;
  }

  function wing(sx, white, red, parent) {
    const pts = [
      [0.55, 0.9],
      [3.55, -0.55],
      [3.75, -0.95],
      [3.6, -1.5],
      [0.55, -1.25],
    ].map(([x, z]) => [sx * x, z]);
    const tipPts = [
      [3.15, -0.35],
      [3.55, -0.55],
      [3.75, -0.95],
      [3.6, -1.5],
      [3.2, -1.45],
    ].map(([x, z]) => [sx * x, z]);
    return [plate(pts, 0.12, white, parent, -0.04), plate(tipPts, 0.13, red, parent, -0.035)];
  }

  function ductedFan(parent, x, y, z, radius, white, dark, bare) {
    const ring = mesh(new T.TorusGeometry(radius, radius * 0.12, 10, 32), white, parent, x, y, z, Math.PI / 2, 0, 0);
    mesh(new T.CylinderGeometry(radius * 1.02, radius * 1.02, radius * 0.22, 32, 1, !0), dark, parent, x, y, z);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      box(radius * 0.92, 0.04, 0.05, bare, parent, x + Math.cos(a) * radius * 0.46, y - radius * 0.05, z + Math.sin(a) * radius * 0.46, 0, -a, 0);
    }
    const rot = new T.Group();
    rot.position.set(x, y + 0.02, z);
    parent.add(rot);
    cylY(radius * 0.18, radius * 0.18, radius * 0.25, dark, rot, 0, 0, 0, 12);
    for (let i = 0; i < 5; i++) {
      const bl = box(radius * 0.9, 0.025, radius * 0.17, dark, rot, 0, 0, 0, 0.18, (i / 5) * Math.PI * 2, 0);
      bl.geometry.translate(radius * 0.45, 0, 0);
    }
    return { ring, rot };
  }

  function albatross(g) {
    const white = mat("armor_white", 0xe8e6e0);
    const red = mat("paint_red", 0xcf3b1c);
    const gun = mat("gunmetal", 0x24272b);
    const dark = mat("anodized_black", 0x121416);
    const bare = mat("steel_bare", 0xb4b8bb);
    const carbon = mat("carbon", 0x1a1a1a);
    const glass = mat("glass", 0x0d1418);
    const parts = { rotors: [] };

    const lathe = new T.LatheGeometry(
      [
        [0.0, -2.75],
        [0.3, -2.55],
        [0.55, -1.8],
        [0.82, -0.7],
        [0.9, 0.3],
        [0.82, 1.3],
        [0.58, 2.1],
        [0.3, 2.55],
        [0.0, 2.7],
      ].map(([r, y]) => new T.Vector2(r, y)),
      28,
    );
    lathe.rotateX(Math.PI / 2);
    lathe.scale(1.15, 0.72, 1);
    mesh(lathe, white, g);
    box(0.5, 0.18, 3.6, gun, g, 0, 0.66, -0.2);
    box(0.08, 0.3, 1.2, carbon, g, 0, 0.84, -0.6);
    for (const sx of [-1, 1]) {
      box(0.04, 0.16, 2.6, red, g, sx * 1.01, 0.12, 0.1, 0, sx * 0.02, 0);
      label("ALBATROSS", 1.5, g, sx * 1.04, -0.08, -0.1, sx * (Math.PI / 2), "black");
      label("PA-0", 0.5, g, sx * 0.86, 0.15, 1.45, sx * (Math.PI / 2 - 0.25), "black");
    }

    const dome = mesh(new T.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass, g, 0, -0.18, 2.05, Math.PI, 0, 0);
    dome.scale.set(1, 0.7, 1.1);
    const eyeMat = glow(0xff3a18, 10);
    parts.eyeMat = eyeMat;
    mesh(new T.SphereGeometry(0.13, 12, 10), eyeMat, g, 0, -0.32, 2.25, 0, 0, 0, !1);
    const chin = new T.Group();
    chin.position.set(0, -0.12, 2.25);
    g.add(chin);
    mesh(new T.SphereGeometry(0.2, 14, 10), gun, chin);
    cylZ(0.05, 0.06, 0.6, dark, chin, 0, 0.12, 0.3, 10);
    parts.chin = chin;

    for (const sx of [-1, 1]) {
      wing(sx, white, red, g);
      const tip = ductedFan(g, sx * 3.85, 0.12, -1.0, 0.9, white, dark, bare);
      parts.rotors.push(tip.rot);
      box(0.18, 0.22, 0.5, gun, g, sx * 3.2, 0.06, -1.0);
      box(1.25, 0.08, 0.5, white, g, sx * 1.3, 0.12, 1.65, 0, sx * 0.25, 0);
      const fore = ductedFan(g, sx * 2.05, 0.14, 1.85, 0.55, white, dark, bare);
      parts.rotors.push(fore.rot);
      const pylon = box(0.12, 0.3, 0.7, gun, g, sx * 1.35, -0.22, 0.25);
      pylon.castShadow = !0;
      cylZ(0.24, 0.24, 1.35, dark, g, sx * 1.35, -0.45, 0.25, 14);
      cylZ(0.26, 0.2, 0.18, red, g, sx * 1.35, -0.45, 0.95, 14);
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i === 6 ? 0 : 0.13;
        cylZ(0.04, 0.04, 0.04, carbon, g, sx * 1.35 + Math.cos(a) * r, -0.45 + Math.sin(a) * r, 1.05, 8);
      }
      const fin = prism(
        [
          [-2.6, 0.2],
          [-2.05, 0.2],
          [-2.45, 1.25],
          [-2.85, 1.25],
        ],
        0.08,
        white,
        g,
        0,
        0,
        0,
        0.02,
      );
      fin.rotation.z = sx * -0.62;
      fin.position.set(sx * 0.18, 0.2, 0);
      const nav = glow(sx > 0 ? 0x30ff60 : 0xff2a20, 9);
      mesh(new T.SphereGeometry(0.07, 8, 6), nav, g, sx * 3.75, 0.0, -1.95, 0, 0, 0, !1);
    }
    const strobe = glow(0xffffff, 1);
    parts.strobe = strobe;
    mesh(new T.SphereGeometry(0.08, 8, 6), strobe, g, 0, 0.95, -1.15, 0, 0, 0, !1);

    cylY(0.75, 0.62, 0.32, gun, g, 0, -0.72, -0.2, 22);
    const coreMat = glow(0x4fd4ff, 5);
    parts.coreMat = coreMat;
    parts.core = mesh(new T.SphereGeometry(0.5, 20, 14), coreMat, g, 0, -0.95, -0.2, 0, 0, 0, !1);
    parts.vents = [];
    for (const sx of [-1, 1]) {
      const pivot = new T.Group();
      pivot.position.set(sx * 0.72, -0.82, -0.2);
      g.add(pivot);
      box(0.78, 0.07, 1.15, gun, pivot, -sx * 0.36, -0.28, 0, 0, 0, sx * 0.62);
      box(0.6, 0.02, 0.9, red, pivot, -sx * 0.36, -0.32, 0, 0, 0, sx * 0.62);
      pivot.userData.open = sx * 1.15;
      parts.vents.push(pivot);
    }

    g.traverse((o) => o.isMesh && (o.frustumCulled = !1));
    parts.shieldR = 4.9;
    parts.zones = { weak: [0, -0.95, -0.2, 0.62], body: [[0, 0, -2.5], [0, 0, 2.5], 0.95], wings: [[-3.7, 0.05, -0.75], [3.7, 0.05, -0.75], 0.45] };
    return parts;
  }

  return { bind, mastiff, albatross, parts: { mat, glow, mesh, box, cylX, cylY, cylZ, prism, plate, tube, label, bolts } };
})();
