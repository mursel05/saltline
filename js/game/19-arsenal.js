var SLArsenal = (() => {
  const GUNS = [
    {
      id: "pac9",
      slot: "primary",
      rig: "rifle",
      name: "PAC-9 Longshore",
      kind: "Carbine",
      blurb: "Balanced 5.56 carbine. Does everything well.",
      unlock: 0,
      def: { spread: { moveHip: 0.007 } },
    },
    {
      id: "vx7",
      slot: "primary",
      rig: "rifle",
      name: "VX-7 Wasp",
      kind: "Suppressed SMG",
      blurb: "Very fast, quiet, short range. Shreds Gulls up close.",
      unlock: 1,
      model: "smg",
      quiet: !0,
      def: {
        magSize: 40,
        reserve: 240,
        rpm: 950,
        damage: 18,
        range: 150,
        auto: !0,
        adsTime: 0.13,
        flashLight: 14,
        flashScale: 0.45,
        spread: { hip: 0.015, ads: 0.0032, moveHip: 0.006, moveAds: 0.004, bloomHip: 0.006, bloomAds: 0.0026, shot: 0.12, decay: 2.2 },
      },
      recoilMul: 0.62,
      pitch: 1.32,
      gain: 0.62,
      mats: {
        ano: { c: [0.012, 0.012, 0.013], r: 0.55, m: 0.3 },
        poly: { c: [0.105, 0.08, 0.05], r: 0.66 },
        mag: { c: [0.016, 0.016, 0.017], r: 0.6 },
      },
    },
    {
      id: "breaker",
      slot: "primary",
      rig: "rifle",
      name: "Breaker-12",
      kind: "Combat Shotgun",
      blurb: "Nine pellets per shell. Ends Hounds at arm's length.",
      unlock: 2,
      model: "shotgun",
      def: {
        magSize: 8,
        reserve: 48,
        rpm: 140,
        damage: 20,
        range: 60,
        auto: !1,
        adsTime: 0.2,
        flashLight: 60,
        flashScale: 1.5,
        pellets: 9,
        falloff: [8, 30, 0.25],
        spread: { hip: 0.06, ads: 0.042, moveHip: 0.01, moveAds: 0.006, bloomHip: 0.01, bloomAds: 0.006, shot: 0.35, decay: 2 },
      },
      recoilMul: 2.3,
      pitch: 0.68,
      gain: 1.25,
      mats: {
        ano: { c: [0.01, 0.01, 0.011], r: 0.5, m: 0.5 },
        poly: { c: [0.07, 0.033, 0.014], r: 0.55 },
        accent: { c: [0.55, 0.05, 0.03], r: 0.45 },
        mag: { c: [0.012, 0.012, 0.013], r: 0.6 },
      },
      shell: !0,
    },
    {
      id: "lr3",
      slot: "primary",
      rig: "rifle",
      name: "LR-3 Longreach",
      kind: "Marksman Rifle",
      blurb: "Semi-auto 7.62. One shot drops a Gull. A weak-point hit drops a Hound.",
      unlock: 3,
      model: "dmr",
      def: {
        zoom: 2,
        magSize: 12,
        reserve: 72,
        rpm: 300,
        damage: 75,
        weak: 3,
        range: 450,
        auto: !1,
        adsTime: 0.24,
        flashLight: 55,
        flashScale: 1.25,
        spread: { hip: 0.022, ads: 0.0004, moveHip: 0.016, moveAds: 0.006, bloomHip: 0.012, bloomAds: 0.0012, shot: 0.4, decay: 1.6 },
      },
      recoilMul: 1.75,
      pitch: 0.8,
      gain: 1.18,
      mats: {
        ano: { c: [0.018, 0.022, 0.011], r: 0.62, m: 0.25 },
        poly: { c: [0.026, 0.03, 0.016], r: 0.7 },
        accent: { c: [0.02, 0.05, 0.085], r: 0.08, m: 0.9 },
        mag: { c: [0.012, 0.012, 0.013], r: 0.55 },
      },
    },
    {
      id: "sr6",
      slot: "primary",
      rig: "rifle",
      name: "SR-6 Fathom",
      kind: "Sniper Rifle",
      blurb: "Heavy .338 for long sight lines. One body hit drops a Hound. Five rounds, slow to fire.",
      unlock: 4,
      model: "scoped",
      def: {
        zoom: 3,
        magSize: 5,
        reserve: 40,
        rpm: 70,
        damage: 210,
        weak: 2,
        range: 500,
        auto: !1,
        adsTime: 0.3,
        flashLight: 75,
        flashScale: 1.5,
        spread: { hip: 0.034, ads: 0.0002, moveHip: 0.022, moveAds: 0.005, bloomHip: 0.014, bloomAds: 0.0008, shot: 0.5, decay: 1.4 },
      },
      recoilMul: 3.4,
      pitch: 0.66,
      gain: 1.28,
      mats: {
        ano: { c: [0.012, 0.013, 0.015], r: 0.5, m: 0.5 },
        poly: { c: [0.075, 0.062, 0.042], r: 0.68 },
        accent: { c: [0.02, 0.05, 0.085], r: 0.08, m: 0.9 },
        mag: { c: [0.012, 0.012, 0.013], r: 0.55 },
      },
    },
    {
      id: "tr3",
      slot: "primary",
      rig: "rifle",
      name: "TR-3 Tri-Line",
      kind: "Burst Rifle",
      blurb: "Three-round bursts, tight grouping. Rewards rhythm.",
      unlock: 5,
      model: "burst",
      def: {
        magSize: 30,
        reserve: 180,
        rpm: 1050,
        damage: 31,
        range: 320,
        auto: !1,
        burst: 3,
        burstGap: 0.26,
        adsTime: 0.17,
        flashLight: 40,
        flashScale: 0.9,
        spread: { hip: 0.011, ads: 0.0009, moveHip: 0.008, moveAds: 0.0035, bloomHip: 0.005, bloomAds: 0.0016, shot: 0.12, decay: 1.9 },
      },
      recoilMul: 0.8,
      pitch: 1.08,
      gain: 0.95,
      mats: {
        ano: { c: [0.01, 0.011, 0.014], r: 0.45, m: 0.5 },
        poly: { c: [0.16, 0.17, 0.18], r: 0.55 },
        accent: { c: [0.62, 0.17, 0.02], r: 0.45 },
        mag: { c: [0.03, 0.032, 0.036], r: 0.5 },
      },
    },
    {
      id: "b90",
      slot: "primary",
      rig: "rifle",
      name: "B-90 Bulwark",
      kind: "Light Machine Gun",
      blurb: "60-round drum. Hard to out-shoot, slow to aim, wild on the move.",
      unlock: 6,
      model: "lmg",
      def: {
        magSize: 60,
        reserve: 180,
        rpm: 640,
        damage: 26,
        range: 320,
        auto: !0,
        adsTime: 0.38,
        flashLight: 50,
        flashScale: 1.15,
        spread: { hip: 0.017, ads: 0.0028, moveHip: 0.016, moveAds: 0.006, bloomHip: 0.007, bloomAds: 0.003, shot: 0.16, decay: 1.2 },
      },
      recoilMul: 1.12,
      pitch: 0.9,
      gain: 1.1,
      mats: {
        ano: { c: [0.02, 0.021, 0.023], r: 0.5, m: 0.6 },
        poly: { c: [0.011, 0.011, 0.012], r: 0.7 },
        mag: { c: [0.03, 0.031, 0.026], r: 0.55, m: 0.5 },
      },
    },
    {
      id: "hp1",
      slot: "primary",
      rig: "rifle",
      name: "HP-1 Gaff",
      kind: "Harpoon Gun",
      blurb: "One heavy bolt that goes through four enemies and any shield. Walk over it to take it back.",
      unlockAfter: "three-short",
      model: "harpoon",
      def: {
        fire: "harpoon",
        magSize: 1,
        reserve: 12,
        carry: { max: 12, box: 2 },
        rpm: 60,
        damage: 260,
        weak: 1.5,
        range: 160,
        auto: !1,
        adsTime: 0.24,
        reloadTime: 2.4,
        flashLight: 10,
        flashScale: 0.3,
        spread: { hip: 0.02, ads: 0.0008, moveHip: 0.012, moveAds: 0.003 },
      },
      recoilMul: 2.6,
      pitch: 0.55,
      gain: 1.1,
      mats: {
        ano: { c: [0.02, 0.032, 0.036], r: 0.52, m: 0.5 },
        poly: { c: [0.014, 0.014, 0.015], r: 0.72 },
        accent: { c: [0.62, 0.17, 0.02], r: 0.45 },
        mag: { c: [0.2, 0.22, 0.23], r: 0.34, m: 0.85 },
        slide: { c: [0.55, 0.57, 0.6], r: 0.28, m: 0.9 },
      },
    },
    {
      id: "gl4",
      slot: "primary",
      rig: "rifle",
      name: "GL-4 Depth Charge",
      kind: "Grenade Launcher",
      blurb: "Four grenades that bounce once. Clears what hides behind cover, and hurts you too.",
      unlockAfter: "landfall",
      model: "launcher",
      def: {
        fire: "grenade",
        magSize: 4,
        reserve: 12,
        carry: { max: 12, box: 4 },
        rpm: 75,
        damage: 130,
        range: 80,
        auto: !1,
        adsTime: 0.22,
        flashLight: 12,
        flashScale: 0.4,
        spread: { hip: 0.02, ads: 0.004 },
      },
      recoilMul: 1.8,
      pitch: 0.5,
      gain: 1,
      mats: {
        ano: { c: [0.034, 0.038, 0.03], r: 0.55, m: 0.45 },
        poly: { c: [0.014, 0.014, 0.015], r: 0.72 },
        accent: { c: [0.62, 0.17, 0.02], r: 0.45 },
        mag: { c: [0.06, 0.064, 0.068], r: 0.4, m: 0.8 },
      },
    },
    {
      id: "ac2",
      slot: "primary",
      rig: "rifle",
      name: "AC-2 Livewire",
      kind: "Arc Coil",
      blurb: "A short arc that jumps between enemies and freezes them. Needs no ammo, but overheats.",
      unlockAfter: "proving-ground",
      model: "arc",
      def: {
        fire: "arc",
        magSize: 30,
        reserve: 1 / 0,
        rpm: 600,
        damage: 11,
        weak: 1,
        range: 9,
        auto: !0,
        adsTime: 0.16,
        flashLight: 0,
        flashScale: 0,
        sound: !1,
        hitSparks: 0.15,
        charge: { cooldown: 2.5, refill: 12, delay: 0.5 },
        spread: { hip: 0, ads: 0, moveHip: 0, moveAds: 0, bloomHip: 0, bloomAds: 0, air: 0, crouch: 0, shot: 0, decay: 0 },
      },
      recoilMul: 0.12,
      mats: {
        ano: { c: [0.02, 0.024, 0.03], r: 0.5, m: 0.6 },
        poly: { c: [0.03, 0.034, 0.036], r: 0.68 },
        accent: { c: [0.55, 0.2, 0.07], r: 0.34, m: 0.9 },
        mag: { c: [0.05, 0.075, 0.09], r: 0.5 },
      },
    },
    {
      id: "pac4",
      slot: "sidearm",
      rig: "pistol",
      name: "PAC-4 Bosun",
      kind: "Suppressed Pistol",
      blurb: "Suppressed 9 mm. Never runs dry. One hit to the head drops an unaware Hound.",
      unlock: 0,
      quiet: !0,
      suppressor: !0,
      pitch: 1.3,
      gain: 0.42,
      def: { flashLight: 6, flashScale: 0.22 },
    },
    {
      id: "skiff",
      slot: "sidearm",
      rig: "pistol",
      name: "Skiff MP",
      kind: "Machine Pistol",
      blurb: "Full-auto sidearm with a 30-round mag. Panic button.",
      unlock: 1,
      model: "machinePistol",
      def: {
        magSize: 30,
        reserve: 1 / 0,
        rpm: 1000,
        damage: 17,
        range: 90,
        auto: !0,
        adsTime: 0.13,
        flashLight: 20,
        flashScale: 0.5,
        spread: { hip: 0.017, ads: 0.006, moveHip: 0.005, moveAds: 0.004, bloomHip: 0.009, bloomAds: 0.004, shot: 0.12, decay: 2.6 },
      },
      recoilMul: 0.55,
      pitch: 1.22,
      gain: 0.85,
      mats: {
        poly: { c: [0.03, 0.036, 0.034], r: 0.66 },
        accent: { c: [0.62, 0.17, 0.02], r: 0.45 },
        mag: { c: [0.014, 0.014, 0.015], r: 0.6 },
      },
    },
    {
      id: "harbor44",
      slot: "sidearm",
      rig: "pistol",
      name: "Harbor .44",
      kind: "Hand Cannon",
      blurb: "Seven rounds of .44. A weak-point hit drops a Hound.",
      unlock: 4,
      model: "magnum",
      def: {
        magSize: 7,
        reserve: 1 / 0,
        rpm: 170,
        damage: 88,
        weak: 2.6,
        range: 180,
        auto: !1,
        adsTime: 0.17,
        flashLight: 60,
        flashScale: 1.2,
        spread: { hip: 0.012, ads: 0.0012, moveHip: 0.008, moveAds: 0.004, bloomHip: 0.016, bloomAds: 0.004, shot: 0.6, decay: 2 },
      },
      recoilMul: 2.1,
      pitch: 0.72,
      gain: 1.3,
      mats: {
        slide: { c: [0.32, 0.32, 0.33], r: 0.24, m: 0.95 },
        ano: { c: [0.012, 0.012, 0.013], r: 0.5, m: 0.6 },
        poly: { c: [0.03, 0.016, 0.009], r: 0.5 },
        mag: { c: [0.02, 0.02, 0.021], r: 0.5, m: 0.6 },
      },
    },
  ];
  const byId = Object.fromEntries(GUNS.map((g) => [g.id, g]));
  let ready = null;

  function cloneMat(src, spec) {
    const m = src.clone();
    m.onBeforeCompile = src.onBeforeCompile;
    if (src.customProgramCacheKey !== Object.getPrototypeOf(src).customProgramCacheKey)
      m.customProgramCacheKey = src.customProgramCacheKey;
    if (spec) {
      spec.c && m.color.setRGB(spec.c[0], spec.c[1], spec.c[2]);
      spec.r != null && (m.roughness = spec.r);
      spec.m != null && (m.metalness = spec.m);
    }
    m.name = src.name + "_sl";
    return m;
  }

  function findMat(root, name) {
    let out = null;
    root.traverse((o) => {
      !out && o.isMesh && o.material && o.material.name === name && (out = o.material);
    });
    return out;
  }

  const VIEW_LAYER = 1;

  function mesh(geo, mat) {
    const m = new ht(geo, mat);
    m.layers.set(VIEW_LAYER);
    m.castShadow = !1;
    m.receiveShadow = !0;
    m.frustumCulled = !1;
    return m;
  }

  function init(weapon) {
    if (ready) return ready;
    const rifle = weapon.rigs.rifle;
    const pistol = weapon.rigs.pistol;
    const base = {
      ano: findMat(rifle.root, "pac9_anodised"),
      steel: findMat(rifle.root, "pac9_phosphate"),
      poly: findMat(rifle.root, "pac9_polymer"),
      plain: findMat(rifle.root, "pac9_matte"),
      mag: findMat(rifle.root, "pac9_polymer_tan"),
      brass: findMat(rifle.root, "brass"),
      slide: findMat(pistol.root, "pac4_nitride"),
    };
    const rc = rifle.root.children;
    const pc = pistol.root.children;
    const rigInfo = {
      rifle: {
        rig: rifle,
        body: [rc[0], rc[1], rc[2], rc[3], rc[6], rc[4]],
        magGroup: rc[5],
        magOrig: rc[5].children.slice(),
        dotSight: rc[7],
        flash: rifle.flash,
        muzzle: rifle.muzzle.slice(),
        def: JSON.parse(JSON.stringify(rifle.def)),
        name: rifle.slot.name,
      },
      pistol: {
        rig: pistol,
        body: [pc[0], pc[1], pc[2], pc[5], pc[7]],
        barrelGroup: pc[3],
        barrelOrig: pc[3].children.slice(),
        slideGroup: pc[4],
        slideOrig: pc[4].children.slice(),
        magGroup: pc[6],
        magOrig: pc[6].children.slice(),
        flash: pistol.flash,
        muzzle: pistol.muzzle.slice(),
        def: JSON.parse(JSON.stringify(pistol.def)),
        name: pistol.slot.name,
      },
    };
    const can = SLGeo.merge([
      SLGeo.cylZ(0.0135, -0.118, -0.262, 0, 0, { seg: 20 }),
      SLGeo.cylZ(0.0105, -0.104, -0.12, 0, 0, { seg: 16 }),
      SLGeo.cylZ(0.0142, -0.132, -0.138, 0, 0, { seg: 20 }),
      SLGeo.cylZ(0.0142, -0.246, -0.252, 0, 0, { seg: 20 }),
    ]);
    const suppressor = mesh(can, cloneMat(base.ano || base.steel, { c: [0.012, 0.012, 0.013], r: 0.62, m: 0.35 }));
    suppressor.visible = !1;
    rigInfo.pistol.rig.root.add(suppressor);
    rigInfo.pistol.suppressor = suppressor;
    for (const k of ["rifle", "pistol"]) {
      const ri = rigInfo[k];
      ri.def.reserve = ri.rig.def.reserve;
    }
    ready = { base, rigInfo, built: {} };
    return ready;
  }

  function materialsFor(gun) {
    const b = ready.base;
    const s = gun.mats || {};
    return {
      ano: cloneMat(b.ano, s.ano),
      steel: cloneMat(b.steel, s.steel),
      poly: cloneMat(b.poly, s.poly),
      plain: cloneMat(b.plain, s.plain || { c: [0.022, 0.022, 0.024], r: 0.8 }),
      accent: cloneMat(b.plain, s.accent || { c: [0.02, 0.02, 0.021] }),
      mag: cloneMat(b.mag, s.mag),
      magPlain: cloneMat(b.plain, s.magPlain || { c: [0.02, 0.02, 0.022], r: 0.75 }),
      slide: cloneMat(b.slide || b.ano, s.slide),
      brass: b.brass,
    };
  }

  function build(gun) {
    if (ready.built[gun.id]) return ready.built[gun.id];
    const ri = ready.rigInfo[gun.rig];
    const spec = SLGunModels[gun.model]();
    const M = materialsFor(gun);
    const B = spec.B;
    const out = { spec, groups: [], glow: spec.glow ? M[spec.glow] : null };
    const add = (parent, list, mat) => {
      const g = SLGeo.merge(list || []);
      if (!g) return;
      const m = mesh(g, mat);
      m.visible = !1;
      parent.add(m);
      out.groups.push(m);
      return m;
    };
    const root = ri.rig.root;
    for (const k of ["ano", "steel", "poly", "plain", "accent"]) add(root, B[k], M[k]);
    out.tip = add(root, B.tip, M.slide);
    out.tip && (out.tip.name = gun.id + "-tip");
    add(ri.magGroup, B.mag, M.mag);
    add(ri.magGroup, B.magPlain, M.magPlain);
    if (spec.shell) add(ri.magGroup, B.magRound, M.accent);
    if (gun.rig === "pistol") {
      add(ri.slideGroup, B.slide, M.slide);
      add(ri.slideGroup, B.slideDark, M.ano);
      add(ri.slideGroup, B.slideSight, M.plain);
      add(ri.barrelGroup, B.barrel, M.steel);
      if (spec.keepFrame) {
        for (const o of ri.body.slice(0, 3)) {
          const nm = o.material && o.material.name;
          const mat = nm === "pac9_polymer" ? M.poly : nm === "pac9_phosphate" ? M.steel : M.plain;
          const c = mesh(o.geometry, mat);
          c.position.copy(o.position);
          c.visible = !1;
          root.add(c);
          out.groups.push(c);
        }
      }
    }
    ready.built[gun.id] = out;
    return out;
  }

  function showTip(id, visible) {
    const built = ready && ready.built[id];
    built && built.tip && (built.tip.visible = visible);
  }

  function setVisible(list, v) {
    for (const o of list) o.visible = v;
  }

  function equipModel(gun) {
    const ri = ready.rigInfo[gun.rig];
    for (const g of GUNS) {
      if (g.rig !== gun.rig || !ready.built[g.id]) continue;
      setVisible(ready.built[g.id].groups, !1);
    }
    ri.suppressor && (ri.suppressor.visible = !!gun.suppressor);
    ri.dotSight && (ri.dotSight.visible = !0);
    if (!gun.model) {
      setVisible(ri.body, !0);
      setVisible(ri.magOrig, !0);
      ri.slideOrig && setVisible(ri.slideOrig, !0);
      ri.barrelOrig && setVisible(ri.barrelOrig, !0);
      setMuzzle(ri, gun.suppressor ? [ri.muzzle[0], ri.muzzle[1], -0.264] : ri.muzzle);
      return;
    }
    const b = build(gun);
    const spec = b.spec;
    setVisible(b.groups, !0);
    if (gun.rig === "rifle") {
      setVisible(ri.body, !1);
      ri.magOrig[0].visible = !1;
      ri.magOrig[1].visible = spec.magRound !== !1;
      ri.dotSight.visible = !spec.ownSight;
    } else {
      setVisible(ri.body, !1);
      setVisible(ri.slideOrig, !!spec.keepSlide);
      setVisible(ri.barrelOrig, !!spec.keepSlide);
      setVisible(ri.magOrig, !1);
      if (spec.keepFrame) setVisible(ri.body.slice(3), !0);
    }
    setMuzzle(ri, spec.muzzle);
  }

  function setMuzzle(ri, m) {
    ri.rig.muzzle[0] = m[0];
    ri.rig.muzzle[1] = m[1];
    ri.rig.muzzle[2] = m[2];
    ri.flash && ri.flash.position.set(m[0], m[1], m[2]);
  }

  function applyStats(gun) {
    const ri = ready.rigInfo[gun.rig];
    const rig = ri.rig;
    const def = JSON.parse(JSON.stringify(ri.def));
    def.reserve = ri.def.reserve;
    const o = gun.def || {};
    for (const k in o) k === "spread" ? Object.assign(def.spread, o.spread) : (def[k] = o[k]);
    def.recoilMul = gun.recoilMul || 1;
    def.pitch = gun.pitch || 1;
    def.gain = gun.gain || 1;
    def.quiet = !!gun.quiet;
    def.gunId = gun.id;
    for (const k of Object.keys(rig.def)) delete rig.def[k];
    Object.assign(rig.def, def);
    rig.slot.name = gun.model ? gun.name : ri.name;
    rig.slot.magSize = def.magSize;
    rig.slot.ammo = def.magSize;
    rig.slot.reserve = def.reserve;
    rig.slot.gunId = gun.id;
    rig.slot.resupplyScale = Number.isFinite(def.reserve) ? def.reserve / 150 : 1;
    rig.slot.carry = def.carry || null;
  }

  function equip(n, primaryId, sidearmId) {
    if (!n.weapon || !n.weapon.rigs) return;
    init(n.weapon);
    const p = byId[primaryId] && byId[primaryId].slot === "primary" ? byId[primaryId] : byId.pac9;
    const s = byId[sidearmId] && byId[sidearmId].slot === "sidearm" ? byId[sidearmId] : byId.pac4;
    for (const g of [p, s]) {
      try {
        equipModel(g);
      } catch (e) {
        console.error("[arsenal] model failed for " + g.id, e);
        equipModel(byId[g.rig === "rifle" ? "pac9" : "pac4"]);
      }
      applyStats(g);
    }
    return { primary: p.id, sidearm: s.id };
  }

  const glowOf = (id) => (ready && ready.built[id] && ready.built[id].glow) || null;

  function statLine(g) {
    const d = { ...(g.rig === "rifle" ? { rpm: 720, damage: 26, magSize: 30, auto: !0 } : { rpm: 420, damage: 34, magSize: 15 }), ...(g.def || {}) };
    const mode = d.burst ? d.burst + "-round burst" : d.auto ? "Full auto" : "Semi auto";
    const dmg = d.pellets ? `${d.pellets}\xD7${d.damage}` : String(d.damage);
    return `${g.kind} \xB7 ${mode} \xB7 ${dmg} dmg${d.weak > 1 ? ` \xB7 ${d.weak}\xD7 weak point` : ""} \xB7 ${d.rpm} rpm \xB7 ${d.charge ? "No ammo" : d.magSize + " rd"}`;
  }

  return { GUNS, byId, equip, init, statLine, showTip, glowOf };
})();
