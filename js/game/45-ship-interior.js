const SLShipInterior = (() => {
  const { minX, maxX, halfZ, roof, corridor: CORRIDOR, midX: MID_X } = SLShip.CREW;
  const DECK = 2.9;
  const BRIDGE = 5.8;
  const SKIN = 0.08;
  const HEAD = 2.2;
  const DOOR = 2.2;
  const RADIO_X = -24.4;
  const CAPTAIN_Z = -0.74;
  const WING = 13;
  const SILL = 0.95;
  const STAIR = { foot: -19.9, top: -23.2, z: 9.36, width: 1 };
  const WELL = { minX: -23.2, maxX: -20.9, minZ: 8.82, maxZ: halfZ };
  const OUTSIDE = { foot: -19.2, top: -25.5, z: 10.5, width: 1, openFrom: -22.6 };
  const LAMP_COLOR = 16761994;
  const NECK = 5.4;
  const LANDING = { foot: -19.5, top: -23.6, z: 7.75 };

  function levels() {
    const inside = [minX, maxX, -halfZ, halfZ];
    const well = [WELL.minX, WELL.maxX, WELL.minZ, WELL.maxZ];
    const edge = OUTSIDE.z + OUTSIDE.width / 2;
    const both = (near, far, x0, x1) => [[x0, x1, near, far], [x0, x1, -far, -near]];
    const { foot, top, z } = STAIR;
    const flight = (base, floors, neck) => ({
      floors,
      room: [LANDING.top - 0.7, maxX - SKIN, neck - 0.3, halfZ],
      line: [
        ...(neck < LANDING.z ? [[foot - 0.35, base, neck]] : []),
        [foot - 0.35, base, LANDING.z],
        [LANDING.foot, base, LANDING.z + 0.7],
        [LANDING.foot, base, z - 0.3],
        [foot, base, z],
        [top, base + DECK, z],
        [LANDING.top, base + DECK, z - 0.3],
        [LANDING.top, base + DECK, LANDING.z + 0.7],
        [top - 0.05, base + DECK, LANDING.z + 0.4],
      ],
    });
    const outside = (side) => ({
      floors: [0, 2],
      room: [OUTSIDE.top - 0.8, OUTSIDE.foot + 1, ...[side * halfZ, side * (edge + 0.5)].sort((a, b) => a - b)],
      line: [
        [OUTSIDE.foot + 0.9, 0, side * (edge + 0.1)],
        [OUTSIDE.foot + 0.3, 0, side * OUTSIDE.z],
        [OUTSIDE.foot, 0, side * OUTSIDE.z],
        [OUTSIDE.top, BRIDGE, side * OUTSIDE.z],
        [OUTSIDE.top - 0.4, BRIDGE, side * (OUTSIDE.z + 0.15)],
        [OUTSIDE.top - 0.6, BRIDGE, side * (edge + 0.15)],
      ],
    });
    return {
      floors: [
        { y: DECK, rects: [inside], holes: [well] },
        { y: BRIDGE, rects: [inside, ...both(halfZ, WING, minX, maxX)], holes: [well, ...both(halfZ, edge, OUTSIDE.top, OUTSIDE.openFrom)] },
      ],
      stairs: [flight(0, [0, 1], NECK), flight(DECK, [1, 2], LANDING.z), outside(-1), outside(1)],
    };
  }
  Object.assign(SLShip.shape, levels());

  const door = (centre) => ({ from: centre - DOOR / 2, to: centre + DOOR / 2, y0: 0, y1: HEAD });
  const windowGap = (from, to) => ({ from, to, y0: SILL, y1: 2.45, window: true });
  const DOORS = {
    stern: door(0),
    front: door(0),
    mess: door(-26.5),
    galley: door(-21.5),
    cabins: door(-28),
    control: door(-21.5),
    messGalley: door(-6.5),
    cabinsControl: door(5),
    galleyOut: door(-6),
    controlOut: door(5.5),
    captain: door(-21.5),
    radio: door(5),
    wing: door(-27.5),
  };

  function plate(t, floor, ceiling, y, rect, hole) {
    const pieces = !hole
      ? [rect]
      : [
          { ...rect, maxX: hole.minX },
          { ...rect, minX: hole.maxX },
          { minX: hole.minX, maxX: hole.maxX, minZ: rect.minZ, maxZ: hole.minZ },
          { minX: hole.minX, maxX: hole.maxX, minZ: hole.maxZ, maxZ: rect.maxZ },
        ].filter((p) => p.maxX - p.minX > 0.01 && p.maxZ - p.minZ > 0.01);
    for (const p of pieces) {
      t.slab(floor, p.minX, y - 0.06, p.minZ, p.maxX, y, p.maxZ);
      t.slab(ceiling, p.minX, y - 0.16, p.minZ, p.maxX, y - 0.06, p.maxZ);
      t.col(p.minX, y - 0.16, p.minZ, p.maxX, y, p.maxZ, "metal");
    }
  }

  function wall(t, { axis, at, from, to, y0, y1, gaps = [], out = 0 }) {
    const inner = t.MI("paint_white");
    const skins = out
      ? [
          ["paint_white", at, at + out * SKIN],
          [inner, at - out * SKIN, at],
        ]
      : [[inner, at - SKIN, at + SKIN]];
    const piece = (a, b, low, high) => {
      if (b - a < 0.01 || high - low < 0.01) return;
      const corners = (p, q) => (axis === "x" ? [a, low, p, b, high, q] : [p, low, a, q, high, b]);
      for (const [material, p, q] of skins) t.slab(material, ...corners(p, q));
      t.col(...corners(at - SKIN, at + SKIN), "metal");
    };
    let cursor = from;
    for (const gap of [...gaps].sort((a, b) => a.from - b.from)) {
      piece(cursor, gap.from, y0, y1);
      piece(gap.from, gap.to, y0, y0 + gap.y0);
      piece(gap.from, gap.to, y0 + gap.y1, y1);
      frame(t, axis, at, gap, y0);
      cursor = gap.to;
    }
    piece(cursor, to, y0, y1);
  }

  function frame(t, axis, at, gap, y0) {
    const depth = SKIN + 0.03;
    const trim = (a, b, low, high) => t.slab("steel_dark", ...(axis === "x" ? [a, low, at - depth, b, high, at + depth] : [at - depth, low, a, at + depth, high, b]), { cast: false });
    const [low, high] = [y0 + gap.y0, y0 + gap.y1];
    trim(gap.from - 0.06, gap.from, low, high + 0.06);
    trim(gap.to, gap.to + 0.06, low, high + 0.06);
    trim(gap.from, gap.to, high, high + 0.06);
    if (!gap.window) return;
    trim(gap.from, gap.to, low - 0.06, low);
    const panes = Math.max(1, Math.round((gap.to - gap.from) / 1.9));
    for (let i = 1; i < panes; i++) {
      const m = gap.from + ((gap.to - gap.from) * i) / panes;
      trim(m - 0.04, m + 0.04, low, high);
    }
    const pane = axis === "x" ? [gap.from, low, at - SKIN, gap.to, high, at + SKIN] : [at - SKIN, low, gap.from, at + SKIN, high, gap.to];
    t.col(...pane, "glass", { playerOnly: true, noNav: true });
  }

  function shell(t) {
    const floors = [
      { y0: 0, y1: DECK - 0.16, front: [DOORS.galleyOut, DOORS.front, DOORS.controlOut], back: [DOORS.stern], sides: [] },
      { y0: DECK, y1: BRIDGE - 0.16, front: [], back: [], sides: [] },
      { y0: BRIDGE, y1: roof, front: [windowGap(-9.4, 9.4)], back: [], sides: [DOORS.wing, windowGap(-25, -19.6)] },
    ];
    for (const { y0, y1, front, back, sides } of floors) {
      wall(t, { axis: "z", at: maxX, from: -halfZ, to: halfZ, y0, y1, gaps: front, out: 1 });
      wall(t, { axis: "z", at: minX, from: -halfZ, to: halfZ, y0, y1, gaps: back, out: -1 });
      for (const s of [-1, 1]) wall(t, { axis: "x", at: s * halfZ, from: minX, to: maxX, y0, y1, gaps: sides, out: s });
    }
    const floor = t.MI("floor_epoxy");
    const ceiling = t.MI("paint_white");
    const inside = { minX, maxX, minZ: -halfZ, maxZ: halfZ };
    t.slab(floor, minX, 0.002, -halfZ, maxX, 0.02, halfZ, { cast: false });
    plate(t, floor, ceiling, DECK, inside, WELL);
    plate(t, floor, ceiling, BRIDGE, inside, WELL);
    t.slab("steel_dark", minX - 0.3, roof, -halfZ - 0.3, maxX + 0.3, roof + 0.12, halfZ + 0.3);
    t.col(minX - 0.3, roof, -halfZ - 0.3, maxX + 0.3, roof + 0.12, halfZ + 0.3, "metal");
    t.slab(ceiling, minX, roof - 0.06, -halfZ, maxX, roof, halfZ, { cast: false });
  }

  function partitions(t) {
    const ground = { y0: 0, y1: DECK - 0.16 };
    const first = { y0: DECK, y1: BRIDGE - 0.16 };
    wall(t, { axis: "x", at: -CORRIDOR, from: minX, to: maxX, ...ground, gaps: [DOORS.mess, DOORS.galley] });
    wall(t, { axis: "x", at: CORRIDOR, from: minX, to: maxX, ...ground, gaps: [DOORS.cabins, DOORS.control] });
    wall(t, { axis: "z", at: MID_X, from: -halfZ, to: -CORRIDOR, ...ground, gaps: [DOORS.messGalley] });
    wall(t, { axis: "z", at: MID_X, from: CORRIDOR, to: halfZ, ...ground, gaps: [DOORS.cabinsControl] });
    wall(t, { axis: "x", at: CAPTAIN_Z, from: minX, to: maxX, ...first, gaps: [DOORS.captain] });
    wall(t, { axis: "z", at: RADIO_X, from: CAPTAIN_Z, to: halfZ, ...first, gaps: [DOORS.radio] });
  }

  function stairs(t) {
    for (const base of [0, DECK]) {
      SLShip.flight(t, { from: [STAIR.foot, base, STAIR.z], to: [STAIR.top, base + DECK, STAIR.z], width: STAIR.width, material: t.MI("diamond_plate"), rails: [-1] });
      SLShip.guardRail(t, [[WELL.minX + 1, WELL.minZ], [WELL.maxX, WELL.minZ], [WELL.maxX, WELL.maxZ - SKIN]], base + DECK);
    }
  }

  function wings(t) {
    const { foot, top, z, width, openFrom } = OUTSIDE;
    const edge = z + width / 2;
    const plank = (x0, z0, x1, z1) => {
      t.slab("diamond_plate", x0, BRIDGE - 0.1, z0, x1, BRIDGE, z1);
      t.col(x0, BRIDGE - 0.1, Math.min(z0, z1), x1, BRIDGE, Math.max(z0, z1), "metal");
    };
    for (const s of [-1, 1]) {
      plank(minX, s * edge, maxX, s * WING);
      plank(openFrom, s * halfZ, maxX, s * edge);
      plank(minX, s * halfZ, top, s * edge);
      SLShip.flight(t, { from: [foot, 0, s * z], to: [top, BRIDGE, s * z], width, rails: [s] });
      SLShip.guardRail(t, [[top + 0.8, s * edge], [openFrom, s * edge], [openFrom, s * halfZ]], BRIDGE);
      SLShip.guardRail(t, [[maxX - 0.06, s * halfZ], [maxX - 0.06, s * (WING - 0.12)], [minX + 0.06, s * (WING - 0.12)], [minX + 0.06, s * halfZ]], BRIDGE);
    }
  }

  function furniture(t) {
    const steel = t.MI("steel_galv");
    const dark = t.MI("steel_dark");
    const wood = t.MI("wood_dark");
    const grey = t.MI("paint_grey");
    const fabric = t.MI("tarp");
    const block = (x0, y0, z0, x1, y1, z1, surface = "metal") => t.col(x0, y0, z0, x1, y1, z1, surface);

    const messTable = (x, z) => {
      t.slab(wood, x - 1.5, 0.7, z - 0.4, x + 1.5, 0.76, z + 0.4);
      for (const s of [-1, 1]) {
        t.slab(dark, x + s * 1.2 - 0.05, 0, z - 0.3, x + s * 1.2 + 0.05, 0.7, z + 0.3);
        t.slab(wood, x - 1.5, 0.4, z + s * 0.78 - 0.16, x + 1.5, 0.45, z + s * 0.78 + 0.16);
        for (const e of [-1, 1]) t.slab(dark, x + e * 1.3 - 0.04, 0, z + s * 0.78 - 0.1, x + e * 1.3 + 0.04, 0.4, z + s * 0.78 + 0.1);
      }
      block(x - 1.5, 0, z - 0.94, x + 1.5, 0.76, z + 0.94, "wood");
    };
    messTable(-29.35, -8.7);
    messTable(-29.35, -4);

    const counter = (x0, z0, x1, z1, top = 0.92) => {
      t.slab(grey, x0 + 0.05, 0.08, z0 + 0.05, x1 - 0.05, top - 0.05, z1 - 0.05);
      t.slab(steel, x0, top - 0.05, z0, x1, top, z1);
      block(x0, 0, z0, x1, top, z1);
    };
    counter(-22.8, -7.5, -21.2, -4.2);
    counter(-24.7, -9.9, -19.8, -9.2);
    t.slab(steel, -23.6, 1.9, -9.9, -21, 2.3, -9.1);
    t.slab(dark, -23, 0.93, -9.8, -21.6, 0.96, -9.3);
    t.slab(steel, -24.9, 0, -2.6, -24.1, 1.95, -1.75);
    block(-24.9, 0, -2.6, -24.1, 1.95, -1.75);
    for (const [x, z] of [[-22.4, -6.6], [-21.8, -5.2]]) t.cyl(dark, 0.17, 0.22, x, 1.03, z, { seg: 14 });

    const bunk = (x0, z0, x1, z1) => {
      for (const y of [0.35, 1.35]) {
        t.slab(dark, x0, y, z0, x1, y + 0.06, z1);
        t.slab(fabric, x0 + 0.04, y + 0.06, z0 + 0.04, x1 - 0.04, y + 0.2, z1 - 0.04);
      }
      for (const x of [x0, x1 - 0.06]) for (const z of [z0, z1 - 0.06]) t.slab(dark, x, 0, z, x + 0.06, 1.9, z + 0.06);
      block(x0, 0, z0, x1, 1.6, z1);
    };
    bunk(-30.9, 4.2, -28.9, 5.1);
    bunk(-30.9, 7.2, -28.9, 8.1);
    bunk(-27.6, 9, -25.6, 9.9);
    for (let i = 0; i < 3; i++) t.slab(grey, -25.6, 0, 6.9 + i * 0.5, -25.1, 1.85, 7.37 + i * 0.5);
    block(-25.6, 0, 6.9, -25.1, 1.85, 8.4);

    const cabinet = (x0, z0, x1, z1, y = 0, lit = "x+") => {
      t.slab(grey, x0, y, z0, x1, y + 2, z1);
      block(x0, y, z0, x1, y + 2, z1);
      const face = lit === "x+" ? x1 + 0.006 : x0 - 0.006;
      for (let i = 0; i < 4; i++) t.box(t.G.mats.emissive([5308240, 16757864, 16733525, 5308240][i], 3), 0.012, 0.05, 0.12, face, y + 1.5, z0 + ((i + 0.5) * (z1 - z0)) / 4, { cast: false, recv: false });
    };
    cabinet(-24.9, 1.9, -24.3, 3.6);
    cabinet(-24.9, 6.5, -24.3, 8.5);
    counter(-23.1, 5.9, -21.3, 6.7, 0.98);
    t.box(t.G.mats.emissive(5295034, 1.6), 0.6, 0.02, 0.34, -22.2, 0.995, 6.3, { cast: false, recv: false });

    const desk = (x0, z0, x1, z1, floor, height = 0.78) => {
      const top = floor + height;
      t.slab(wood, x0, top - 0.05, z0, x1, top, z1);
      for (const x of [x0 + 0.05, x1 - 0.5]) {
        t.slab(grey, x, floor, z0 + 0.05, x + 0.45, top - 0.05, z1 - 0.05);
        for (const y of [0.18, 0.4, 0.62]) t.slab(steel, x + 0.14, floor + y, z1 - 0.05, x + 0.31, floor + y + 0.025, z1 - 0.03, { cast: false });
      }
      t.slab(grey, x0 + 0.5, floor + 0.2, z0 + 0.05, x1 - 0.5, top - 0.05, z0 + 0.08);
      block(x0, floor, z0, x1, top, z1, "wood");
    };
    const paper = t.MI("paint_white");
    const upstairs = (x0, z0, x1, z1, height, material, floor = DECK) => {
      t.slab(material, x0, floor, z0, x1, floor + height, z1);
      block(x0, floor, z0, x1, floor + height, z1);
    };
    upstairs(-22.6, -9.9, -20.4, -8, 0.3, wood);
    t.slab(paper, -22.54, DECK + 0.3, -9.84, -20.46, DECK + 0.48, -8.06);
    t.slab(fabric, -22.56, DECK + 0.3, -9.86, -21, DECK + 0.5, -8.04);
    desk(-29.6, -8.2, -26.8, -7.2, DECK);
    t.slab(paper, -28.5, DECK + 0.78, -7.9, -28, DECK + 0.79, -7.5, { cast: false });
    upstairs(-30.9, -5, -30.1, -2.2, 0.42, fabric);
    upstairs(-30.92, -5, -30.7, -2.2, 0.9, fabric);
    cabinet(-30.9, 1.8, -30.2, 6.2, DECK);
    desk(-28.6, 8.9, -25.6, 9.7, DECK);
    for (const x of [-28, -27, -26.2]) t.box(dark, 0.5, 0.42, 0.3, x, DECK + 0.99, 9.5);

    upstairs(-20.3, -2.6, -19.5, 2.4, 0.9, grey, BRIDGE);
    for (const z of [-1.9, -0.7, 0.7, 1.8]) t.box(t.G.mats.emissive(z > 0 ? 5295034 : 16757864, 1.4), 0.3, 0.02, 0.5, -19.95, BRIDGE + 0.915, z, { cast: false, recv: false });
    desk(-28.6, -4.6, -26.6, -3, BRIDGE, 0.92);
    t.slab(paper, -28.4, BRIDGE + 0.92, -4.4, -26.9, BRIDGE + 0.93, -3.2, { cast: false });
    t.cyl(dark, 0.09, 0.9, -21.1, BRIDGE + 0.45, 0, { seg: 10 });
    t.add(new t.THREE.TorusGeometry(0.34, 0.025, 8, 24), wood, { p: [-21, BRIDGE + 1.05, 0], r: [0, Math.PI / 2, 0] });
    block(-21.2, BRIDGE, -0.12, -20.98, BRIDGE + 1.2, 0.12);
  }

  function lamps(t) {
    const tube = t.G.mats.emissive(16773328, 3);
    const fixture = (x, y, z, along = 0) => t.slab(tube, x - (along ? 0.07 : 0.55), y - 0.05, z - (along ? 0.55 : 0.07), x + (along ? 0.07 : 0.55), y, z + (along ? 0.55 : 0.07), { cast: false, recv: false });
    const under = (y) => y - 0.16;
    for (const [x, z] of [[-28, -6.3], [-22, -6], [-28.4, 0], [-21.6, 0], [-28, 6], [-22, 4.6]]) fixture(x, under(DECK), z);
    for (const [x, z] of [[-26, -5.2], [-27.8, 4.6], [-21.8, 4.6]]) fixture(x, under(BRIDGE), z);
    for (const z of [-5, 5]) fixture(-26, roof - 0.06, z, 1);
    return [
      [MID_X, 1.75, -4.6, 30],
      [MID_X, 1.75, 4.6, 30],
      [RADIO_X, DECK + 1.7, CAPTAIN_Z, 34],
      [MID_X, BRIDGE + 1.7, 0, 18],
    ].map(([x, y, z, power]) => {
      const lamp = new t.THREE.PointLight(LAMP_COLOR, power, 13, 2);
      lamp.position.set(x, y, z);
      lamp.castShadow = false;
      lamp.layers.enable(1);
      t.dynRoot.add(lamp);
      return lamp;
    });
  }

  function outsideDressing(t) {
    const glow = t.G.mats.emissive(16757864, 1.5);
    for (const [i, z] of [-8, -5, -2, 2, 5, 8].entries()) {
      t.slab("steel_dark", maxX + SKIN, DECK + 1.05, z - 0.48, maxX + SKIN + 0.03, DECK + 1.95, z + 0.48);
      t.slab(i % 3 ? "glass" : glow, maxX + SKIN + 0.03, DECK + 1.12, z - 0.41, maxX + SKIN + 0.035, DECK + 1.88, z + 0.41, { cast: false });
    }
    const name = t.G.mats.label("KITTIWAKE", { color: "black", distress: 0.3 });
    name && name.material && t.quad(name.material, 0.5 * (name.aspect || 4), 0.5, maxX + SKIN + 0.012, DECK + 2.42, 0, "x+");
    for (const s of [-1, 1]) t.add(new t.THREE.TorusGeometry(0.34, 0.09, 8, 20), "paint_orange", { p: [minX - SKIN - 0.1, 1.5, s * 2.6], r: [0, Math.PI / 2, 0] });
  }

  function roomList() {
    const width = ({ from, to }) => to - from;
    const onX = (d, z) => ({ x: (d.from + d.to) / 2, z, width: width(d) });
    const onZ = (d, x) => ({ x, z: (d.from + d.to) / 2, width: width(d) });
    const room = (x, z, bounds, doors) => ({ x, z, bounds, doors });
    const west = { minX, maxX: MID_X };
    const east = { minX: MID_X, maxX };
    const north = { minZ: -halfZ, maxZ: -CORRIDOR };
    const south = { minZ: CORRIDOR, maxZ: halfZ };
    return {
      mess: room(-26.5, -4.4, { ...west, ...north }, [onX(DOORS.mess, -CORRIDOR), onZ(DOORS.messGalley, MID_X)]),
      galley: room(-23.9, -5.8, { ...east, ...north }, [onX(DOORS.galley, -CORRIDOR), onZ(DOORS.messGalley, MID_X), onZ(DOORS.galleyOut, maxX)]),
      cabins: room(-27.2, 5, { ...west, ...south }, [onX(DOORS.cabins, CORRIDOR), onZ(DOORS.cabinsControl, MID_X)]),
      control: room(-21.4, 4, { ...east, ...south }, [onX(DOORS.control, CORRIDOR), onZ(DOORS.cabinsControl, MID_X), onZ(DOORS.controlOut, maxX)]),
    };
  }

  function build(t) {
    shell(t);
    partitions(t);
    stairs(t);
    wings(t);
    furniture(t);
    outsideDressing(t);
    const { THREE } = t;
    return {
      box: { min: new THREE.Vector3(minX, 0, -halfZ), max: new THREE.Vector3(maxX, roof, halfZ) },
      shelters: [-1, 1].map((s) => ({
        min: new THREE.Vector3(minX, 0, Math.min(s * halfZ, s * WING)),
        max: new THREE.Vector3(maxX, BRIDGE - 0.4, Math.max(s * halfZ, s * WING)),
      })),
      rooms: roomList(),
      lights: lamps(t),
    };
  }

  return { build };
})();
