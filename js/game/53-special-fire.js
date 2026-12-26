const SLSpecialFire = (() => {
  const STEP = 1 / 120;
  const NUDGE = 1e-3;
  const MAX_TURNS = 4;
  const BIG_ENEMY = 6;
  const fires = new Map();
  const each = (hook, arg) => fires.forEach((f) => f[hook] && f[hook](arg));
  let n = null;

  function nearest(p, dir, reach) {
    const wall = n.physics.raycast(p.pos, dir, reach);
    const limit = wall ? wall.dist : reach;
    const found = n.enemies.raycast(p.pos, dir, limit + BIG_ENEMY, p.skip);
    const enemy = found && found.dist <= limit ? found : null;
    const mine = SLVariants.mineHit(p.pos, dir, enemy ? enemy.dist : limit);
    let contact = null;
    if (mine) contact = { kind: "mine", hit: { ...mine, point: p.pos.clone().addScaledVector(dir, mine.dist) } };
    else if (enemy) contact = { kind: "enemy", hit: enemy };
    else if (wall) contact = { kind: wall.surface === "water" ? "water" : "wall", hit: wall };
    const { seaY, groundAt } = n.physics.area;
    const end = p.pos.clone().addScaledVector(dir, reach);
    if (end.y > seaY || groundAt(end.x, end.z)) return contact;
    const dist = p.pos.y > seaY ? ((p.pos.y - seaY) / (p.pos.y - end.y)) * reach : 0;
    if (contact && contact.hit.dist <= dist) return contact;
    return { kind: "water", hit: { dist, point: p.pos.clone().addScaledVector(dir, dist), surface: "water" } };
  }

  function fly(p, dt, onContact) {
    for (let left = dt; left > 1e-9; left -= STEP) {
      const h = Math.min(left, STEP);
      const move = p.vel.clone().multiplyScalar(h);
      move.y -= 0.5 * p.gravity * h * h;
      p.vel.y -= p.gravity * h;
      let reach = move.length();
      if (!reach) continue;
      const dir = move.divideScalar(reach);
      let time = h;
      let turns = 0;
      while (reach > 0) {
        const contact = nearest(p, dir, reach);
        if (!contact) {
          p.pos.addScaledVector(dir, reach);
          break;
        }
        const { dist, point } = contact.hit;
        const short = p.pos.clone().addScaledVector(dir, Math.max(0, dist - NUDGE));
        p.pos.copy(point);
        const answer = onContact(contact);
        if (answer === "stop") return;
        if (answer === "redirect") {
          time *= Math.max(0, 1 - dist / reach);
          p.pos.copy(short);
          reach = turns++ < MAX_TURNS ? p.vel.length() * time : 0;
          reach > 0 && dir.copy(p.vel).normalize();
          continue;
        }
        time *= Math.max(0, 1 - (dist + NUDGE) / reach);
        p.pos.addScaledVector(dir, NUDGE);
        reach -= dist + NUDGE;
      }
    }
  }

  return {
    register: (name, handlers) => fires.set(name, handlers),
    init: (game) => {
      n = game;
      each("init", game);
    },
    fire: (name, shot) => fires.get(name).fire(shot),
    fly,
    update: (dt) => each("update", dt),
    clear: () => each("clear"),
  };
})();
