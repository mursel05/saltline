const SLBriefing = (() => {
  const YARD_VIEW = { x: -41, z: -31, w: 76, h: 62 };
  const SHIP_VIEW = { x: -45, z: -22, w: 92, h: 44 };
  const ISLAND_VIEW = { x: -66, z: -44, w: 130, h: 86 };
  const ISLAND_MIN_WALL = 0.6;
  const QUAY_X = 30.5;
  const MIN_AREA = 1.2;
  const SHIP_LABEL_Z = 18.6;

  const maps = {};
  const relays = new Map();

  const round = (v) => Math.round(v * 10) / 10;
  const rect = (r) => `<rect x="${round(r.x)}" y="${round(r.z)}" width="${round(r.w)}" height="${round(r.h)}"/>`;
  const centred = ({ x, z, w, h }) => rect({ x: x - w / 2, z: z - h / 2, w, h });
  const polygon = (kind, points) => `<polygon${kind ? ` class="${kind}"` : ""} points="${points.map(([x, z]) => `${round(x)},${round(z)}`).join(" ")}"/>`;

  function footprint(box) {
    const x0 = Math.max(box.min.x, YARD_VIEW.x);
    const x1 = Math.min(box.max.x, QUAY_X);
    const z0 = Math.max(box.min.z, YARD_VIEW.z);
    const z1 = Math.min(box.max.z, YARD_VIEW.z + YARD_VIEW.h);
    return { x: x0, z: z0, w: x1 - x0, h: z1 - z0 };
  }

  function isWall(box) {
    return !box.tag && box.min.y < 1.2 && box.max.y - box.min.y > SLFulmar.MAP_WALL_HEIGHT;
  }

  function yardMap(game) {
    const { level } = game;
    const flat = ({ pos }) => ({ x: pos.x, z: pos.z });
    const walls = game.physics.boxes
      .filter(isWall)
      .map(footprint)
      .filter((r) => r.w > 0 && r.h > 0 && r.w * r.h > MIN_AREA);
    const start = flat(level.playerStart);
    const boat = flat(level.extraction);
    return {
      view: YARD_VIEW,
      about: "Map of the yard, north up. Start in the west, boat on the south-east quay.",
      ground: `<rect class="sl-map-ground" x="${YARD_VIEW.x}" y="${YARD_VIEW.z}" width="${QUAY_X - YARD_VIEW.x}" height="${YARD_VIEW.h}"/>`,
      walls: walls.map(rect).join(""),
      start,
      startLabel: { x: start.x, z: start.z + 5.6 },
      boat: { x: boat.x + 1.9, z: boat.z - 3, w: 2.6, h: 6 },
      exitLabel: { x: boat.x + 1.5, z: boat.z + 6.6 },
    };
  }

  function shipMap() {
    const { walls, hull } = SLShip.outline();
    const { START, LADDER } = SLShip;
    return {
      view: SHIP_VIEW,
      about: "Map of the ship, north up, the bow points east. Start at the stern, bow ladder in the east.",
      ground: polygon("sl-map-ground", hull),
      walls: walls.map(centred).join(""),
      start: START,
      startLabel: { x: START.x, z: SHIP_LABEL_Z },
      boat: { x: LADDER.x - 3, z: LADDER.z + 5.2, w: 6, h: 2.6 },
      exitLabel: { x: LADDER.x, z: SHIP_LABEL_Z },
    };
  }

  function islandMap() {
    const { walls, shore } = SLFulmar.outline();
    const { START, EXIT, BOAT, JETTY, HEADLAND, ridge, runs } = SLFulmar;
    const jetty = { x: JETTY.minX, z: JETTY.minZ, w: JETTY.maxX - JETTY.minX, h: JETTY.maxZ - JETTY.minZ };
    const cliffs = runs(ridge).map(([x0, z0, x1, z1]) => rect({ x: x0, z: z0, w: x1 - x0, h: z1 - z0 }));
    const thick = ({ x, z, w, h }) => centred({ x, z, w: Math.max(w, ISLAND_MIN_WALL), h: Math.max(h, ISLAND_MIN_WALL) });
    return {
      view: ISLAND_VIEW,
      about: "Map of Fulmar Island, north up. Start and boat at the western jetty, the headland in the north-east.",
      ground:
        polygon("sl-map-ground", shore) +
        `<g class="sl-map-jetty">${rect(jetty)}</g>` +
        `<g class="sl-map-cliff">${cliffs.join("")}${polygon("", HEADLAND)}</g>`,
      walls: walls.map(thick).join(""),
      start: START,
      startLabel: { x: START.x, z: START.z - 4.6 },
      boat: { x: BOAT.x - 3, z: BOAT.z - 1.3, w: 6, h: 2.6 },
      exitLabel: { x: EXIT.x + 1, z: JETTY.maxZ + 7 },
    };
  }

  function init(game) {
    if (!game.level || !game.level.relaysAll || !game.physics) return;
    maps.yard = yardMap(game);
    maps.ship = shipMap();
    maps.island = islandMap();
    for (const { id, pos } of game.level.relaysAll) relays.set(id, { x: pos.x, z: pos.z });
    for (const { id, x, z } of SLOperations.RELAYS) relays.set(id, { x, z });
  }

  const spots = {
    relays: (t) => t.ids.filter((id) => relays.has(id)).map((id) => ({ ...relays.get(id), text: id.slice(-1).toUpperCase() })),
    fuel: (t) => t.cans.map(([x, z]) => ({ x, z })),
    hostage: (t) => [{ x: t.pos[0], z: t.pos[1] }],
    uplink: (t) => [{ x: t.pos[0], z: t.pos[1], radius: t.radius }],
    charges: (t) => t.targets.map(([x, z]) => ({ x, z })),
    boss: (t) => [{ x: t.pos[0], z: t.pos[1], boss: !0 }],
    elim: (t) => [{ x: t.pos[0], z: t.pos[1], radius: t.radius }],
    hunt: (t) => t.targets.map(([x, z]) => ({ x, z, radius: t.roam })),
    nests: (t) => t.sites.map(([x, z]) => ({ x, z })),
    defuse: (t) => t.bombs.map(([x, z]) => ({ x, z })),
    recon: (t) => t.targets.map(([x, z]) => ({ x, z })),
    payload: (t) => [
      { x: t.from[0], z: t.from[1], to: t.core || t.to },
      { x: (t.core || t.to)[0], z: (t.core || t.to)[1] },
    ],
    escape: (t, { area }) => {
      const { x, z } = area === "island" ? SLFulmar.EXIT : SLShip.LADDER;
      return [{ x, z, to: t.pos }];
    },
  };

  function pins(op) {
    return SLOperations.tasksOf(op).flatMap((task, i) => (spots[task.type] ? spots[task.type](task, op) : []).map((s) => ({ text: String(i + 1), type: task.type, ...s })));
  }

  function pinMarkup(p) {
    const area = p.radius ? `<circle class="sl-map-area" cx="${p.x}" cy="${p.z}" r="${p.radius}"/>` : "";
    const route = p.to ? `<line class="sl-map-route" x1="${p.x}" y1="${p.z}" x2="${p.to[0]}" y2="${p.to[1]}"/>` : "";
    return `${area}${route}<g class="sl-map-pin${p.boss ? " boss" : ""}" transform="translate(${p.x} ${p.z})"><circle r="2.7"/><text y="1.25">${p.text}</text></g>`;
  }

  function markup(op) {
    const map = maps[op.area];
    if (!map) return "";
    const { view, start, boat } = map;
    const marks = pins(op);
    const label = (at, text) => `<text class="sl-map-label" x="${at.x}" y="${at.z}">${text}</text>`;
    return (
      `<svg viewBox="${view.x} ${view.z} ${view.w} ${view.h}" role="img" aria-label="${map.about} ${marks.length} objective pins.">` +
      map.ground +
      `<g class="sl-map-yard">${map.walls}</g>` +
      `<path class="sl-map-start" d="M${start.x - 1.8} ${start.z - 2.2} l4.6 2.2 l-4.6 2.2 z"/>` +
      label(map.startLabel, "Start") +
      `<rect class="sl-map-boat" x="${boat.x}" y="${boat.z}" width="${boat.w}" height="${boat.h}" rx="1.3"/>` +
      label(map.exitLabel, SLAreas.exit(op.area).label) +
      label({ x: view.x + 3.4, z: view.z + 4.2 }, "N ↑") +
      marks.map(pinMarkup).join("") +
      `</svg>`
    );
  }

  return { init, pins, markup };
})();
