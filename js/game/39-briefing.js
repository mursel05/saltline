const SLBriefing = (() => {
  const VIEW = { x: -41, z: -31, w: 76, h: 62 };
  const QUAY_X = 30.5;
  const WALL_HEIGHT = 1.6;
  const MIN_AREA = 1.2;

  let yard = null;

  const round = (v) => Math.round(v * 10) / 10;

  function footprint(box) {
    const x0 = Math.max(box.min.x, VIEW.x);
    const x1 = Math.min(box.max.x, QUAY_X);
    const z0 = Math.max(box.min.z, VIEW.z);
    const z1 = Math.min(box.max.z, VIEW.z + VIEW.h);
    return { x: x0, z: z0, w: x1 - x0, h: z1 - z0 };
  }

  function isWall(box) {
    return !box.tag && box.min.y < 1.2 && box.max.y - box.min.y > WALL_HEIGHT;
  }

  function init(game) {
    const { level } = game;
    if (!level || !level.relaysAll || !game.physics) return;
    const flat = ({ pos }) => ({ x: pos.x, z: pos.z });
    const walls = game.physics.boxes
      .filter(isWall)
      .map(footprint)
      .filter((r) => r.w > 0 && r.h > 0 && r.w * r.h > MIN_AREA)
      .map((r) => `<rect x="${round(r.x)}" y="${round(r.z)}" width="${round(r.w)}" height="${round(r.h)}"/>`)
      .join("");
    yard = { walls, start: flat(level.playerStart), boat: flat(level.extraction), relays: level.relaysAll.map((r) => ({ id: r.id, ...flat(r) })) };
  }

  const spots = {
    relays: (t) => t.ids.map((id) => yard.relays.find((r) => r.id === id)).filter(Boolean).map((r) => ({ x: r.x, z: r.z, text: r.id.slice(-1).toUpperCase() })),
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
      { x: t.from[0], z: t.from[1], to: t.to },
      { x: t.to[0], z: t.to[1] },
    ],
  };

  function pins(op) {
    return SLOperations.tasksOf(op).flatMap((task, i) => (spots[task.type] ? spots[task.type](task) : []).map((s) => ({ text: String(i + 1), type: task.type, ...s })));
  }

  function pinMarkup(p) {
    const area = p.radius ? `<circle class="sl-map-area" cx="${p.x}" cy="${p.z}" r="${p.radius}"/>` : "";
    const route = p.to ? `<line class="sl-map-route" x1="${p.x}" y1="${p.z}" x2="${p.to[0]}" y2="${p.to[1]}"/>` : "";
    return `${area}${route}<g class="sl-map-pin${p.boss ? " boss" : ""}" transform="translate(${p.x} ${p.z})"><circle r="2.7"/><text y="1.25">${p.text}</text></g>`;
  }

  function markup(op) {
    if (!yard) return "";
    const { start, boat } = yard;
    const marks = pins(op);
    return (
      `<svg viewBox="${VIEW.x} ${VIEW.z} ${VIEW.w} ${VIEW.h}" role="img" aria-label="Map of the yard, north up. ${marks.length} objective pins, start in the west, boat on the south-east quay.">` +
      `<rect class="sl-map-ground" x="${VIEW.x}" y="${VIEW.z}" width="${QUAY_X - VIEW.x}" height="${VIEW.h}"/>` +
      `<g class="sl-map-yard">${yard.walls}</g>` +
      `<path class="sl-map-start" d="M${start.x - 1.8} ${start.z - 2.2} l4.6 2.2 l-4.6 2.2 z"/>` +
      `<text class="sl-map-label" x="${start.x}" y="${start.z + 5.6}">Start</text>` +
      `<rect class="sl-map-boat" x="${boat.x + 1.9}" y="${boat.z - 3}" width="2.6" height="6" rx="1.3"/>` +
      `<text class="sl-map-label" x="${boat.x + 1.5}" y="${boat.z + 6.6}">Boat</text>` +
      `<text class="sl-map-label" x="${VIEW.x + 3.4}" y="${VIEW.z + 4.2}">N ↑</text>` +
      marks.map(pinMarkup).join("") +
      `</svg>`
    );
  }

  return { init, pins, markup };
})();
